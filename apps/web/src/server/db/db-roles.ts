import { Prisma } from "@prisma/client";
import { createPrismaClient } from "./prisma";

export const P0_DATA_REF_TABLES = [
  "rule_versions",
  "rule_sources",
  "rule_version_sources",
  "holiday_rules",
  "holiday_overrides",
  "calendar_rule_sets",
  "active_rule_version",
] as const;

const SAFE_SQL_IDENT = /^[a-zA-Z0-9_]+$/;

function assertSafeIdentifier(value: string, label: string): string {
  if (!SAFE_SQL_IDENT.test(value)) {
    throw new Error(`Invalid SQL identifier for ${label}: must match /^[a-zA-Z0-9_]+$/.`);
  }
  return value;
}

function escapeSqlStringLiteral(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("'", "''");
}

export function buildRootMysqlUrlFromEnv(): string {
  const baseUrl = process.env.MIGRATOR_DATABASE_URL ?? process.env.DATABASE_URL;
  const parsed = baseUrl ? new URL(baseUrl) : new URL("mysql://mysql:3306/lich_viet");
  const rootPassword = process.env.MYSQL_ROOT_PASSWORD ?? decodeURIComponent(parsed.password);
  const database = process.env.MYSQL_DATABASE ?? parsed.pathname.replace(/^\//, "");
  if (!rootPassword) {
    throw new Error("MYSQL_ROOT_PASSWORD is required to configure MySQL roles.");
  }
  const host = parsed.hostname || "mysql";
  const port = parsed.port || "3306";
  return `mysql://root:${encodeURIComponent(rootPassword)}@${host}:${port}/${database}`;
}

export function buildMysqlUrlForUser(
  username: string,
  password: string,
  databaseOverride?: string,
): string {
  const baseUrl = process.env.MIGRATOR_DATABASE_URL ?? process.env.DATABASE_URL;
  const parsed = baseUrl ? new URL(baseUrl) : new URL("mysql://mysql:3306/lich_viet");
  const host = parsed.hostname || "mysql";
  const port = parsed.port || "3306";
  const database =
    databaseOverride ?? process.env.MYSQL_DATABASE ?? parsed.pathname.replace(/^\//, "");
  return `mysql://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}:${port}/${database}`;
}

export interface SetupRolesOptions {
  readonly adminUrl?: string;
  readonly database?: string;
  readonly roUser?: string;
  readonly roPassword?: string;
  readonly migratorUser?: string;
  readonly migratorPassword?: string;
}

export interface SetupRolesResult {
  readonly database: string;
  readonly roUser: string;
  readonly migratorUser: string;
  readonly roTables: readonly string[];
}

export async function setupLeastPrivilegeRoles(
  options: SetupRolesOptions = {},
): Promise<SetupRolesResult> {
  const adminUrl = options.adminUrl ?? buildRootMysqlUrlFromEnv();
  const parsedAdmin = new URL(adminUrl);
  const database = assertSafeIdentifier(
    options.database ?? process.env.MYSQL_DATABASE ?? parsedAdmin.pathname.replace(/^\//, ""),
    "database",
  );
  const roUser = assertSafeIdentifier(
    options.roUser ?? process.env.MYSQL_RO_USER ?? "lichviet_ro",
    "roUser",
  );
  const migratorUser = assertSafeIdentifier(
    options.migratorUser ?? process.env.MYSQL_MIGRATOR_USER ?? "lichviet_migrator",
    "migratorUser",
  );

  const roPassword =
    options.roPassword ??
    process.env.MYSQL_RO_PASSWORD ??
    process.env.MYSQL_PASSWORD ??
    "CHANGE_ME_LOCAL_RO_ONLY";
  const migratorPassword =
    options.migratorPassword ??
    process.env.MYSQL_MIGRATOR_PASSWORD ??
    process.env.MYSQL_ROOT_PASSWORD ??
    "CHANGE_ME_LOCAL_MIGRATOR_ONLY";

  const prisma = createPrismaClient(adminUrl, { useTextProtocol: true });

  try {
    const escapedRoPw = escapeSqlStringLiteral(roPassword);
    const escapedMigPw = escapeSqlStringLiteral(migratorPassword);

    await prisma.$executeRaw(
      Prisma.sql`CREATE USER IF NOT EXISTS '${Prisma.raw(roUser)}'@'%' IDENTIFIED BY '${Prisma.raw(escapedRoPw)}'`,
    );
    await prisma.$executeRaw(
      Prisma.sql`ALTER USER '${Prisma.raw(roUser)}'@'%' IDENTIFIED BY '${Prisma.raw(escapedRoPw)}'`,
    );
    await prisma.$executeRaw(
      Prisma.sql`REVOKE ALL PRIVILEGES, GRANT OPTION FROM '${Prisma.raw(roUser)}'@'%'`,
    );

    for (const table of P0_DATA_REF_TABLES) {
      await prisma.$executeRaw(
        Prisma.sql`GRANT SELECT ON \`${Prisma.raw(database)}\`.\`${Prisma.raw(table)}\` TO '${Prisma.raw(roUser)}'@'%'`,
      );
    }

    await prisma.$executeRaw(
      Prisma.sql`CREATE USER IF NOT EXISTS '${Prisma.raw(migratorUser)}'@'%' IDENTIFIED BY '${Prisma.raw(escapedMigPw)}'`,
    );
    await prisma.$executeRaw(
      Prisma.sql`ALTER USER '${Prisma.raw(migratorUser)}'@'%' IDENTIFIED BY '${Prisma.raw(escapedMigPw)}'`,
    );
    await prisma.$executeRaw(
      Prisma.sql`GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES ON \`${Prisma.raw(database)}\`.* TO '${Prisma.raw(migratorUser)}'@'%'`,
    );

    await prisma.$executeRaw(Prisma.sql`FLUSH PRIVILEGES`);

    return {
      database,
      roUser,
      migratorUser,
      roTables: P0_DATA_REF_TABLES,
    };
  } finally {
    await prisma.$disconnect();
  }
}
