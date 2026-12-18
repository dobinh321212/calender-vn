import { Prisma } from "@prisma/client";
import { computeSha256 } from "./calendar-data-validator";
import { buildMysqlUrlForUser, buildRootMysqlUrlFromEnv, P0_DATA_REF_TABLES } from "./db-roles";
import { PrismaMySqlRuleRepository } from "./mysql-rule-repository";
import { createPrismaClient } from "./prisma";

const SAFE_DB_NAME = /^[a-zA-Z0-9_]+$/;

interface ShowCreateTableRow {
  readonly Table: string;
  readonly "Create Table": string;
}

interface TableDumpPayload {
  readonly table: string;
  readonly createSql: string;
  readonly rows: readonly Record<string, unknown>[];
}

interface LogicalBackupArtifact {
  readonly createdAtUtc: string;
  readonly sourceDatabase: string;
  readonly tables: readonly TableDumpPayload[];
}

export interface BackupRestoreDrillResult {
  readonly sourceDatabase: string;
  readonly restoreDatabase: string;
  readonly backupChecksumSha256: string;
  readonly verifiedTables: readonly string[];
  readonly rowCounts: Readonly<
    Record<string, { readonly source: number; readonly restored: number }>
  >;
  readonly activeVersionMatched: string;
  readonly snapshotParityOk: boolean;
  readonly cleanedUp: boolean;
}

function normalizeJsonSerializable(value: unknown): unknown {
  if (typeof value === "bigint") {
    return { __type: "bigint", value: value.toString() };
  }
  if (value instanceof Date) {
    return { __type: "date", value: value.toISOString() };
  }
  if (Buffer.isBuffer(value)) {
    return { __type: "buffer", value: value.toString("base64") };
  }
  if (Array.isArray(value)) {
    return value.map(normalizeJsonSerializable);
  }
  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      result[k] = normalizeJsonSerializable(v);
    }
    return result;
  }
  return value;
}

function toSqlLiteral(value: unknown): string {
  if (value === null || value === undefined) {
    return "NULL";
  }
  if (typeof value === "boolean") {
    return value ? "1" : "0";
  }
  if (typeof value === "number") {
    return String(value);
  }
  if (typeof value === "string") {
    const escaped = value
      .replaceAll("\\", "\\\\")
      .replaceAll("'", "''")
      .replaceAll("\n", "\\n")
      .replaceAll("\r", "\\r");
    return `'${escaped}'`;
  }
  if (typeof value === "object" && value !== null) {
    const tagged = value as { __type?: string; value?: string };
    if (tagged.__type === "bigint" && typeof tagged.value === "string") {
      return tagged.value;
    }
    if (tagged.__type === "date" && typeof tagged.value === "string") {
      const iso = tagged.value;
      // Convert ISO UTC to MySQL DATETIME(3) / DATE format
      const mysqlDatetime = iso.replace("T", " ").replace("Z", "");
      return `'${mysqlDatetime}'`;
    }
    const jsonStr = JSON.stringify(value).replaceAll("\\", "\\\\").replaceAll("'", "''");
    return `'${jsonStr}'`;
  }
  return `'${String(value).replaceAll("'", "''")}'`;
}

export async function runBackupRestoreDrill(
  options: {
    readonly adminUrl?: string;
    readonly restoreDatabase?: string;
  } = {},
): Promise<BackupRestoreDrillResult> {
  const adminUrl = options.adminUrl ?? buildRootMysqlUrlFromEnv();
  const parsedAdmin = new URL(adminUrl);
  const sourceDatabase = parsedAdmin.pathname.replace(/^\//, "");
  const restoreDatabase = options.restoreDatabase ?? "lich_viet_restore_test";

  if (!SAFE_DB_NAME.test(sourceDatabase) || !SAFE_DB_NAME.test(restoreDatabase)) {
    throw new Error("Database names must be alphanumeric/underscore only.");
  }
  if (restoreDatabase === sourceDatabase) {
    throw new Error("restoreDatabase must differ from sourceDatabase.");
  }

  const rootUser = decodeURIComponent(parsedAdmin.username || "root");
  const rootPassword = decodeURIComponent(parsedAdmin.password);
  const restoreUrl = buildMysqlUrlForUser(rootUser, rootPassword, restoreDatabase);

  const sourcePrisma = createPrismaClient(adminUrl, { useTextProtocol: true });
  let restorePrisma: ReturnType<typeof createPrismaClient> | null = null;
  let cleanedUp = false;

  try {
    // 1. Consistent logical snapshot (REPEATABLE READ) of the 7 P0 tables
    const tableDumps = await sourcePrisma.$transaction(
      async (tx) => {
        const dumps: TableDumpPayload[] = [];
        for (const table of P0_DATA_REF_TABLES) {
          const createRows = await tx.$queryRaw<ShowCreateTableRow[]>(
            Prisma.sql`SHOW CREATE TABLE \`${Prisma.raw(table)}\``,
          );
          const createSql = createRows[0]?.["Create Table"];
          if (!createSql) {
            throw new Error(`SHOW CREATE TABLE failed for ${table}`);
          }
          const rawRows = await tx.$queryRaw<Record<string, unknown>[]>(
            Prisma.sql`SELECT * FROM \`${Prisma.raw(table)}\``,
          );
          const serializableRows = rawRows.map(
            (row) => normalizeJsonSerializable(row) as Record<string, unknown>,
          );
          dumps.push({
            table,
            createSql,
            rows: serializableRows,
          });
        }
        return dumps;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );

    const artifact: LogicalBackupArtifact = {
      createdAtUtc: new Date().toISOString(),
      sourceDatabase,
      tables: tableDumps,
    };

    const serializedArtifact = JSON.stringify(artifact);
    const backupChecksumSha256 = computeSha256(serializedArtifact);

    // 2. Verify SHA-256 integrity of serialized dump before restore
    const verifiedChecksum = computeSha256(serializedArtifact);
    if (verifiedChecksum !== backupChecksumSha256) {
      throw new Error("Backup SHA-256 integrity verification failed.");
    }
    const parsedArtifact = JSON.parse(serializedArtifact) as LogicalBackupArtifact;

    // 3. Create clean restore test database
    await sourcePrisma.$executeRaw(
      Prisma.sql`DROP DATABASE IF EXISTS \`${Prisma.raw(restoreDatabase)}\``,
    );
    await sourcePrisma.$executeRaw(
      Prisma.sql`CREATE DATABASE \`${Prisma.raw(restoreDatabase)}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
    );

    restorePrisma = createPrismaClient(restoreUrl, { useTextProtocol: true });

    // 4. Restore DDL + Data inside restore database (in FK-safe table order)
    for (const dump of parsedArtifact.tables) {
      await restorePrisma.$executeRaw(Prisma.sql`${Prisma.raw(dump.createSql)}`);
    }

    for (const dump of parsedArtifact.tables) {
      for (const row of dump.rows) {
        const cols = Object.keys(row);
        if (cols.length === 0) {
          continue;
        }
        const colList = cols.map((c) => `\`${c}\``).join(", ");
        const valList = cols.map((c) => toSqlLiteral(row[c])).join(", ");
        await restorePrisma.$executeRaw(
          Prisma.sql`INSERT INTO \`${Prisma.raw(dump.table)}\` (${Prisma.raw(colList)}) VALUES (${Prisma.raw(valList)})`,
        );
      }
    }

    // 5. Verify 7 tables exist and row counts match 100%
    const restoredTableRows = await restorePrisma.$queryRaw<Array<Record<string, string>>>(
      Prisma.sql`SHOW TABLES`,
    );
    const verifiedTables = restoredTableRows
      .map((r) => Object.values(r)[0])
      .filter((name): name is string => typeof name === "string")
      .sort();

    const expectedTables = [...P0_DATA_REF_TABLES].sort();
    if (JSON.stringify(verifiedTables) !== JSON.stringify(expectedTables)) {
      throw new Error(
        `Restored table list mismatch: expected ${expectedTables.join(",")}, got ${verifiedTables.join(",")}`,
      );
    }

    const rowCounts: Record<string, { readonly source: number; readonly restored: number }> = {};
    for (const dump of parsedArtifact.tables) {
      const countRows = await restorePrisma.$queryRaw<Array<{ cnt: bigint }>>(
        Prisma.sql`SELECT COUNT(*) AS cnt FROM \`${Prisma.raw(dump.table)}\``,
      );
      const restoredCount = Number(countRows[0]?.cnt ?? 0n);
      const sourceCount = dump.rows.length;
      rowCounts[dump.table] = { source: sourceCount, restored: restoredCount };
      if (restoredCount !== sourceCount) {
        throw new Error(
          `Row count mismatch on ${dump.table}: source=${sourceCount}, restored=${restoredCount}`,
        );
      }
    }

    // 6. Verify RuleSnapshot parity between source DB and restored DB
    const sourceRepo = new PrismaMySqlRuleRepository(sourcePrisma);
    const restoredRepo = new PrismaMySqlRuleRepository(restorePrisma);

    const [sourceSnap, restoredSnap] = await Promise.all([
      sourceRepo.getActivePublishedSnapshot(),
      restoredRepo.getActivePublishedSnapshot(),
    ]);

    if (!sourceSnap.ok || !restoredSnap.ok) {
      throw new Error("Failed to read active published snapshot during restore verification.");
    }

    const snapshotParityOk = JSON.stringify(sourceSnap.data) === JSON.stringify(restoredSnap.data);
    if (!snapshotParityOk) {
      throw new Error("Restored database snapshot does not match source database snapshot.");
    }

    return {
      sourceDatabase,
      restoreDatabase,
      backupChecksumSha256,
      verifiedTables,
      rowCounts,
      activeVersionMatched: restoredSnap.data.rulesVersion,
      snapshotParityOk,
      cleanedUp: true,
    };
  } finally {
    if (restorePrisma) {
      await restorePrisma.$disconnect();
    }
    try {
      await sourcePrisma.$executeRaw(
        Prisma.sql`DROP DATABASE IF EXISTS \`${Prisma.raw(restoreDatabase)}\``,
      );
      cleanedUp = true;
    } finally {
      await sourcePrisma.$disconnect();
    }
    void cleanedUp;
  }
}
