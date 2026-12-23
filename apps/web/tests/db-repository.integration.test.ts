import { Prisma, type PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCalendarService } from "@/server/calendar";
import {
  buildMysqlUrlForUser,
  buildRootMysqlUrlFromEnv,
  computeSha256,
  createPrismaClient,
  createRuleRepository,
  FileRuleRepository,
  getMigratorDatabaseUrl,
  importCalendarVersionFromDisk,
  importValidatedVersionToMySql,
  P0_DATA_REF_TABLES,
  PrismaMySqlRuleRepository,
  publishCalendarVersion,
  resolveDefaultCalendarDataDir,
  rollbackCalendarVersion,
  runBackupRestoreDrill,
  setupLeastPrivilegeRoles,
  validateCalendarDataDirectory,
  type ValidatedVersionData,
} from "@/server/db";

let migratorPrisma: PrismaClient;
let roPrisma: PrismaClient;

function extractErrorText(error: unknown): string {
  if (error instanceof Error) {
    return `${error.name}: ${error.message}`;
  }
  return String(error);
}

beforeAll(async () => {
  await setupLeastPrivilegeRoles();
  migratorPrisma = createPrismaClient(getMigratorDatabaseUrl());

  const roUser = process.env.MYSQL_RO_USER ?? "lichviet_ro";
  const roPassword =
    process.env.MYSQL_RO_PASSWORD ?? process.env.MYSQL_PASSWORD ?? "CHANGE_ME_LOCAL_RO_ONLY";
  roPrisma = createPrismaClient(buildMysqlUrlForUser(roUser, roPassword));

  await importCalendarVersionFromDisk(migratorPrisma, {
    version: "v2026.1",
    publish: false,
    activatedBy: "test:setup",
  });
  await importCalendarVersionFromDisk(migratorPrisma, {
    version: "v2026.2",
    publish: true,
    activatedBy: "test:setup",
  });
});

afterAll(async () => {
  await Promise.all([migratorPrisma.$disconnect(), roPrisma.$disconnect()]);
});

describe("MySQL 8.4 + Prisma 7 Integration Suite (T-DB-01 .. T-DB-07)", () => {
  it("T-DB-01: enforces exact 7 P0 DATA-REF tables, UTC/+00:00, utf8mb4_0900_ai_ci, and MySQL CHECK constraints (incl. month=13)", async () => {
    const tableRows = await migratorPrisma.$queryRaw<Array<Record<string, string>>>(
      Prisma.sql`SHOW TABLES`,
    );
    const allTables = tableRows
      .map((row) => Object.values(row)[0])
      .filter((t): t is string => typeof t === "string");

    const dataTables = allTables.filter((t) => t !== "_prisma_migrations").sort();
    expect(dataTables).toEqual([...P0_DATA_REF_TABLES].sort());

    // Zero P1/P2 tables created in MVP
    const forbiddenFutureTables = [
      "content_articles",
      "users",
      "user_settings",
      "reminders",
      "user_devices",
      "notifications",
      "audit_logs",
    ];
    for (const forbidden of forbiddenFutureTables) {
      expect(allTables).not.toContain(forbidden);
    }

    // Verify UTC session timezone & utf8mb4_0900_ai_ci collation on all 7 tables
    const tzRows = await migratorPrisma.$queryRaw<Array<{ tz: string }>>(
      Prisma.sql`SELECT @@session.time_zone AS tz`,
    );
    expect(tzRows[0]?.tz).toBe("+00:00");

    const statusRows = await migratorPrisma.$queryRaw<Array<{ Name: string; Collation: string }>>(
      Prisma.sql`SHOW TABLE STATUS`,
    );
    for (const table of P0_DATA_REF_TABLES) {
      const info = statusRows.find((r) => r.Name === table);
      expect(info?.Collation).toBe("utf8mb4_0900_ai_ci");
    }

    // Negative CHECK constraint tests (must be rejected with MySQL error 3819)
    const activeVersionRow = await migratorPrisma.ruleVersion.findUniqueOrThrow({
      where: { version: "v2026.2" },
    });
    const anySource = await migratorPrisma.ruleSource.findFirstOrThrow();

    // 1. month = 13 must be rejected
    let month13Error = "";
    try {
      await migratorPrisma.$executeRaw(
        Prisma.sql`
          INSERT INTO holiday_rules (
            rule_version_id, rule_key, title, basis, recurrence, month, day,
            category, leap_month_policy, significance, is_official_day_off,
            source_keys_json, status
          ) VALUES (
            ${activeVersionRow.id}, 'test-month-13', 'Invalid Month 13', 'lunar', 'annual', 13, 1,
            'tradition', 'regular-only', 'standard', 0,
            JSON_ARRAY('src-vn-editorial-commemorations'), 'draft'
          )
        `,
      );
    } catch (error) {
      month13Error = extractErrorText(error);
    }
    expect(month13Error).toMatch(/3819|Check constraint|chk_hr_no_month_13/i);

    // 2. lunar day = 31 must be rejected
    let lunarDay31Error = "";
    try {
      await migratorPrisma.$executeRaw(
        Prisma.sql`
          INSERT INTO holiday_rules (
            rule_version_id, rule_key, title, basis, recurrence, month, day,
            category, leap_month_policy, significance, is_official_day_off,
            source_keys_json, status
          ) VALUES (
            ${activeVersionRow.id}, 'test-lunar-day-31', 'Invalid Lunar Day 31', 'lunar', 'annual', 1, 31,
            'tradition', 'regular-only', 'standard', 0,
            JSON_ARRAY('src-vn-editorial-commemorations'), 'draft'
          )
        `,
      );
    } catch (error) {
      lunarDay31Error = extractErrorText(error);
    }
    expect(lunarDay31Error).toMatch(/3819|Check constraint|chk_hr_day_bounds/i);

    // 3. commemoration with is_official_day_off = 1 must be rejected
    let dayOffCategoryError = "";
    try {
      await migratorPrisma.$executeRaw(
        Prisma.sql`
          INSERT INTO holiday_rules (
            rule_version_id, rule_key, title, basis, recurrence, month, day,
            category, leap_month_policy, significance, is_official_day_off,
            source_keys_json, status
          ) VALUES (
            ${activeVersionRow.id}, 'test-bad-day-off', 'Bad Day Off', 'solar', 'annual', 11, 20,
            'commemoration', 'regular-only', 'standard', 1,
            JSON_ARRAY('src-vn-editorial-commemorations'), 'draft'
          )
        `,
      );
    } catch (error) {
      dayOffCategoryError = extractErrorText(error);
    }
    expect(dayOffCategoryError).toMatch(/3819|Check constraint|chk_hr_day_off_category/i);

    // 4. annotate-swap with is_official_day_off = 1 must be rejected
    let swapDayOffError = "";
    try {
      await migratorPrisma.$executeRaw(
        Prisma.sql`
          INSERT INTO holiday_overrides (
            rule_version_id, primary_source_id, override_key, target_year, override_type,
            title, solar_date, category, significance, is_official_day_off,
            announcement_ref, source_keys_json, status
          ) VALUES (
            ${activeVersionRow.id}, ${anySource.id}, 'test-bad-swap', 2026, 'annotate-swap',
            'Invalid Swap Day Off', '2026-08-22', 'public-holiday', 'standard', 1,
            'Thông báo 9441/TB-BNV', JSON_ARRAY('src-vn-bnv-2026-9441'), 'draft'
          )
        `,
      );
    } catch (error) {
      swapDayOffError = extractErrorText(error);
    }
    expect(swapDayOffError).toMatch(/3819|Check constraint|chk_ho_day_off_type/i);

    // 5. active_rule_version.singleton_key = 2 must be rejected
    let singletonError = "";
    try {
      await migratorPrisma.$executeRaw(
        Prisma.sql`
          INSERT INTO active_rule_version (singleton_key, rule_version_id, activated_by)
          VALUES (2, ${activeVersionRow.id}, 'test-invalid-singleton')
        `,
      );
    } catch (error) {
      singletonError = extractErrorText(error);
    }
    expect(singletonError).toMatch(/3819|Check constraint|chk_arv_singleton/i);
  });

  it("T-DB-02: supports idempotent re-import of v2026.2 without duplicating rows and blocks published overwrite", async () => {
    const firstCounts = {
      versions: await migratorPrisma.ruleVersion.count(),
      sources: await migratorPrisma.ruleSource.count(),
      rules: await migratorPrisma.holidayRule.count(),
      overrides: await migratorPrisma.holidayOverride.count(),
      ruleSets: await migratorPrisma.calendarRuleSet.count(),
    };

    const reimport = await importCalendarVersionFromDisk(migratorPrisma, {
      version: "v2026.2",
      publish: true,
      activatedBy: "test:t-db-02",
    });
    expect(reimport.action).toBe("idempotent-noop");

    const secondCounts = {
      versions: await migratorPrisma.ruleVersion.count(),
      sources: await migratorPrisma.ruleSource.count(),
      rules: await migratorPrisma.holidayRule.count(),
      overrides: await migratorPrisma.holidayOverride.count(),
      ruleSets: await migratorPrisma.calendarRuleSet.count(),
    };
    expect(secondCounts).toEqual(firstCounts);

    // Mutated checksum for an already published version must be rejected
    const report = validateCalendarDataDirectory(resolveDefaultCalendarDataDir());
    expect(report.ok).toBe(true);
    const v2026 = report.versions["v2026.2"];
    expect(v2026).toBeDefined();
    if (v2026) {
      const tampered: ValidatedVersionData = {
        ...v2026,
        summary: {
          ...v2026.summary,
          checksum: computeSha256("tampered-payload"),
        },
      };
      await expect(importValidatedVersionToMySql(migratorPrisma, tampered)).rejects.toThrow(
        /IMMUTABLE_VERSION_MISMATCH/,
      );
    }
  });

  it("T-DB-03: achieves 100% RuleSnapshot & listPublishedVersions parity between FileRuleRepository and PrismaMySqlRuleRepository", async () => {
    const fileRepo = new FileRuleRepository(resolveDefaultCalendarDataDir());
    const mysqlRepo = new PrismaMySqlRuleRepository(roPrisma);

    const [fileSnap, mysqlSnap] = await Promise.all([
      fileRepo.getActivePublishedSnapshot(),
      mysqlRepo.getActivePublishedSnapshot(),
    ]);

    expect(fileSnap.ok).toBe(true);
    expect(mysqlSnap.ok).toBe(true);
    if (fileSnap.ok && mysqlSnap.ok) {
      expect(mysqlSnap.data).toStrictEqual(fileSnap.data);
    }

    const [fileByVer, mysqlByVer] = await Promise.all([
      fileRepo.getSnapshotByVersion("v2026.2"),
      mysqlRepo.getSnapshotByVersion("v2026.2"),
    ]);
    expect(fileByVer.ok).toBe(true);
    expect(mysqlByVer.ok).toBe(true);
    if (fileByVer.ok && mysqlByVer.ok) {
      expect(mysqlByVer.data).toStrictEqual(fileByVer.data);
    }

    const [fileVersions, mysqlVersions] = await Promise.all([
      fileRepo.listPublishedVersions(),
      mysqlRepo.listPublishedVersions(),
    ]);
    expect(fileVersions.ok).toBe(true);
    expect(mysqlVersions.ok).toBe(true);
    if (fileVersions.ok && mysqlVersions.ok) {
      expect(mysqlVersions.data).toStrictEqual(fileVersions.data);
    }
  });

  it("T-DB-04: isolates draft versions from public reads and executes atomic publish & rollback cleanly", async () => {
    const report = validateCalendarDataDirectory(resolveDefaultCalendarDataDir());
    const baseData = report.versions["v2026.2"];
    expect(baseData).toBeDefined();
    if (!baseData) {
      return;
    }

    const draftVersionName = "v2026.1-draft-test";
    const v2VersionName = "v2026.1-test-rollback";

    const draftData: ValidatedVersionData = {
      ...baseData,
      summary: {
        ...baseData.summary,
        version: draftVersionName,
        status: "draft",
        publishedAt: undefined,
        checksum: computeSha256("draft-test-checksum"),
        changelog: "Draft version for T-DB-04 isolation test.",
      },
      culturalRuleSet: {
        ...baseData.culturalRuleSet,
        version: draftVersionName,
        status: "draft",
      },
    };

    const v2Data: ValidatedVersionData = {
      ...baseData,
      summary: {
        ...baseData.summary,
        version: v2VersionName,
        status: "published",
        publishedAt: "2026-12-18T12:00:00Z",
        checksum: computeSha256("v2-test-rollback-checksum"),
        changelog: "Published test version for T-DB-04 atomic publish & rollback.",
      },
      culturalRuleSet: {
        ...baseData.culturalRuleSet,
        version: v2VersionName,
        status: "published",
      },
    };

    const roRepo = new PrismaMySqlRuleRepository(roPrisma);

    try {
      // 1. Import draft version -> must NEVER leak into active snapshot, version lookup, or published list
      await importValidatedVersionToMySql(migratorPrisma, draftData, { publish: false });

      const activeWhileDraftExists = await roRepo.getActivePublishedSnapshot();
      expect(activeWhileDraftExists.ok).toBe(true);
      if (activeWhileDraftExists.ok) {
        expect(activeWhileDraftExists.data.rulesVersion).toBe("v2026.2");
      }

      const draftLookup = await roRepo.getSnapshotByVersion(draftVersionName);
      expect(draftLookup.ok).toBe(false);
      if (!draftLookup.ok) {
        expect(draftLookup.code).toBe("DATA_UNAVAILABLE");
      }

      const publishedBeforeV2 = await roRepo.listPublishedVersions();
      expect(publishedBeforeV2.ok).toBe(true);
      if (publishedBeforeV2.ok) {
        expect(publishedBeforeV2.data.some((v) => v.version === draftVersionName)).toBe(false);
      }

      // Attempting to publish a draft version must be rejected
      await expect(
        publishCalendarVersion(migratorPrisma, {
          version: draftVersionName,
          activatedBy: "test:t-db-04",
        }),
      ).rejects.toThrow(/draft/i);

      // 2. Import v2 published version & atomically publish
      await importValidatedVersionToMySql(migratorPrisma, v2Data, { publish: false });
      const pubRes = await publishCalendarVersion(migratorPrisma, {
        version: v2VersionName,
        expectedChecksum: v2Data.summary.checksum,
        activatedBy: "test:t-db-04-publish",
      });
      expect(pubRes.version).toBe(v2VersionName);
      expect(pubRes.previousVersion).toBe("v2026.2");

      const activeAfterPublish = await roRepo.getActivePublishedSnapshot();
      expect(activeAfterPublish.ok).toBe(true);
      if (activeAfterPublish.ok) {
        expect(activeAfterPublish.data.rulesVersion).toBe(v2VersionName);
      }

      // 3. Atomic rollback back to v2026.2 and retire test v2
      const rbRes = await rollbackCalendarVersion(migratorPrisma, {
        retireCurrent: true,
        activatedBy: "test:t-db-04-rollback",
      });
      expect(rbRes.rolledBackFrom).toBe(v2VersionName);
      expect(rbRes.activeVersion).toBe("v2026.2");
      expect(rbRes.retiredPreviousActive).toBe(true);

      const activeAfterRollback = await roRepo.getActivePublishedSnapshot();
      expect(activeAfterRollback.ok).toBe(true);
      if (activeAfterRollback.ok) {
        expect(activeAfterRollback.data.rulesVersion).toBe("v2026.2");
      }

      // Retired version must not appear in published list or version lookup
      const v2AfterRetire = await roRepo.getSnapshotByVersion(v2VersionName);
      expect(v2AfterRetire.ok).toBe(false);
    } finally {
      // Restore DB cleanly to v2026.2 active
      const activeTarget = await migratorPrisma.ruleVersion.findUnique({
        where: { version: "v2026.2" },
      });
      if (activeTarget) {
        await migratorPrisma.activeRuleVersion.upsert({
          where: { singletonKey: 1 },
          create: {
            singletonKey: 1,
            ruleVersionId: activeTarget.id,
            previousVersionId: null,
            activatedBy: "test:cleanup",
          },
          update: {
            ruleVersionId: activeTarget.id,
            previousVersionId: null,
            activatedBy: "test:cleanup",
          },
        });
      }

      for (const cleanupVer of [draftVersionName, v2VersionName]) {
        const found = await migratorPrisma.ruleVersion.findUnique({
          where: { version: cleanupVer },
        });
        if (found) {
          await migratorPrisma.holidayOverride.deleteMany({ where: { ruleVersionId: found.id } });
          await migratorPrisma.holidayRule.deleteMany({ where: { ruleVersionId: found.id } });
          await migratorPrisma.calendarRuleSet.deleteMany({ where: { ruleVersionId: found.id } });
          await migratorPrisma.ruleVersionSource.deleteMany({
            where: { ruleVersionId: found.id },
          });
          await migratorPrisma.ruleVersion.delete({ where: { id: found.id } });
        }
      }
    }
  });

  it("T-DB-05: supports RULE_REPO_MODE=file fallback without requiring MySQL", async () => {
    const fileRepo = createRuleRepository({
      mode: "file",
      dataDir: resolveDefaultCalendarDataDir(),
    });
    const health = await fileRepo.healthCheck();
    expect(health).toEqual({
      ok: true,
      mode: "file",
      activeVersion: "v2026.2",
    });

    const snap = await fileRepo.getActivePublishedSnapshot();
    expect(snap.ok).toBe(true);
    if (snap.ok) {
      expect(snap.data.rulesVersion).toBe("v2026.2");
      expect(snap.data.verifiedSolarRange).toEqual({ minSolarYear: 1901, maxSolarYear: 2100 });
      expect(snap.data.holidayRules.length).toBe(26);
    }
  });

  it("T-DB-06: enforces least-privilege lichviet_ro (SELECT allowed; INSERT/UPDATE/DELETE/DROP denied 1142) and sanitizes errors", async () => {
    const roRepo = new PrismaMySqlRuleRepository(roPrisma);
    const health = await roRepo.healthCheck();
    expect(health).toEqual({
      ok: true,
      mode: "mysql",
      activeVersion: "v2026.2",
    });

    const activeVer = await roPrisma.ruleVersion.findFirstOrThrow({
      where: { version: "v2026.2" },
    });

    // INSERT denied (1142)
    let insertErr = "";
    try {
      await roPrisma.$executeRaw(
        Prisma.sql`
          INSERT INTO holiday_rules (
            rule_version_id, rule_key, title, basis, recurrence, month, day,
            category, leap_month_policy, significance, is_official_day_off,
            source_keys_json, status
          ) VALUES (
            ${activeVer.id}, 'ro-write-attempt', 'Denied', 'solar', 'annual', 1, 1,
            'tradition', 'regular-only', 'standard', 0,
            JSON_ARRAY('src-vn-editorial-commemorations'), 'draft'
          )
        `,
      );
    } catch (error) {
      insertErr = extractErrorText(error);
    }
    expect(insertErr).toMatch(/1142|INSERT command denied/i);

    // UPDATE denied (1142)
    let updateErr = "";
    try {
      await roPrisma.$executeRaw(
        Prisma.sql`UPDATE holiday_rules SET title = 'Tampered' WHERE rule_key = 'vn-tet-duong-lich'`,
      );
    } catch (error) {
      updateErr = extractErrorText(error);
    }
    expect(updateErr).toMatch(/1142|UPDATE command denied/i);

    // DELETE denied (1142)
    let deleteErr = "";
    try {
      await roPrisma.$executeRaw(
        Prisma.sql`DELETE FROM holiday_rules WHERE rule_key = 'vn-tet-duong-lich'`,
      );
    } catch (error) {
      deleteErr = extractErrorText(error);
    }
    expect(deleteErr).toMatch(/1142|DELETE command denied/i);

    // DROP denied (1142)
    let dropErr = "";
    try {
      await roPrisma.$executeRaw(Prisma.sql`DROP TABLE holiday_rules`);
    } catch (error) {
      dropErr = extractErrorText(error);
    }
    expect(dropErr).toMatch(/1142|DROP command denied/i);

    // Sanitized error when DB is unreachable (no SQL / credential / host leak)
    const brokenPrisma = createPrismaClient("mysql://bad:secret_pw@127.0.0.1:1/lich_viet");
    try {
      const brokenRepo = new PrismaMySqlRuleRepository(brokenPrisma);
      const res = await brokenRepo.getActivePublishedSnapshot();
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("DATA_UNAVAILABLE");
        expect(res.message).not.toMatch(/secret_pw|SELECT|prisma|127\.0\.0\.1/i);
      }
    } finally {
      await brokenPrisma.$disconnect();
    }
  });

  it("T-DB-07: completes backup + SHA-256 + clean restore drill (lich_viet_restore_test) with 100% row & snapshot parity and cleans up", async () => {
    const drill = await runBackupRestoreDrill({
      adminUrl: buildRootMysqlUrlFromEnv(),
      restoreDatabase: "lich_viet_restore_test",
    });

    expect(drill.backupChecksumSha256).toMatch(/^sha256:[a-f0-9]{64}$/);
    expect(drill.verifiedTables).toEqual([...P0_DATA_REF_TABLES].sort());
    expect(drill.activeVersionMatched).toBe("v2026.2");
    expect(drill.snapshotParityOk).toBe(true);
    expect(drill.cleanedUp).toBe(true);

    for (const table of P0_DATA_REF_TABLES) {
      expect(drill.rowCounts[table]).toBeDefined();
      expect(drill.rowCounts[table]?.restored).toBe(drill.rowCounts[table]?.source);
      expect(drill.rowCounts[table]?.restored).toBeGreaterThanOrEqual(1);
    }

    // Verify temporary restore DB was cleanly dropped
    const rootPrisma = createPrismaClient(buildRootMysqlUrlFromEnv(), { useTextProtocol: true });
    try {
      const dbs = await rootPrisma.$queryRaw<Array<Record<string, string>>>(
        Prisma.sql`SHOW DATABASES LIKE 'lich_viet_restore_test'`,
      );
      expect(dbs.length).toBe(0);
    } finally {
      await rootPrisma.$disconnect();
    }
  });

  it("T-DB-08 (Q04): switches v2026.2 <-> v2026.1 with invalidateSnapshotCache() immediately and guarantees zero version mixing", async () => {
    const roRepo = new PrismaMySqlRuleRepository(roPrisma);
    let currentMs = Date.parse("2026-02-17T03:00:00.000Z"); // 2026-02-17 10:00:00 VN
    const service = createCalendarService({
      repository: roRepo,
      nowProvider: () => new Date(currentMs),
      snapshotProbeTtlMs: 30_000,
    });

    try {
      // 1. Warm L1 snapshot cache on v2026.2 (FR-07 verified)
      const warmHome = await service.getHomeView(new Date(currentMs));
      expect(warmHome.ok).toBe(true);
      if (!warmHome.ok) return;
      expect(warmHome.data.meta.rulesVersion).toBe("v2026.2");
      expect(warmHome.data.data.meta.rulesVersion).toBe("v2026.2");
      expect(warmHome.data.data.today.dayInfo.rulesVersion).toBe("v2026.2");
      expect(warmHome.data.data.monthGrid.rulesVersion).toBe("v2026.2");
      expect(warmHome.data.data.today.dayInfo.canChi.status).toBe("verified");
      for (const holiday of warmHome.data.data.upcomingHolidays) {
        expect(holiday.rulesVersion).toBe("v2026.2");
      }

      // 2. Atomically switch active_rule_version in MySQL from v2026.2 -> v2026.1
      const switchToV1 = await publishCalendarVersion(migratorPrisma, {
        version: "v2026.1",
        activatedBy: "test:q04-switch-v1",
      });
      expect(switchToV1.version).toBe("v2026.1");
      expect(switchToV1.previousVersion).toBe("v2026.2");

      // Within 30s probe window BEFORE invalidation: serves cohesive v2026.2 snapshot (zero mixing)
      currentMs += 5_000;
      const beforeInvalidate = await service.getHomeView(new Date(currentMs));
      expect(beforeInvalidate.ok).toBe(true);
      if (!beforeInvalidate.ok) return;
      expect(beforeInvalidate.data.meta.rulesVersion).toBe("v2026.2");
      expect(beforeInvalidate.data.data.today.dayInfo.rulesVersion).toBe("v2026.2");
      expect(beforeInvalidate.data.data.today.dayInfo.canChi.status).toBe("verified");

      // 3. Call invalidateSnapshotCache() (same mechanism as POST /api/internal/revalidate)
      service.invalidateSnapshotCache();

      // Immediately switches atomically to v2026.1 across meta, today, dayInfo, monthGrid, and holidays
      const afterInvalidateV1 = await service.getHomeView(new Date(currentMs));
      expect(afterInvalidateV1.ok).toBe(true);
      if (!afterInvalidateV1.ok) return;
      expect(afterInvalidateV1.data.meta.rulesVersion).toBe("v2026.1");
      expect(afterInvalidateV1.data.data.meta.rulesVersion).toBe("v2026.1");
      expect(afterInvalidateV1.data.data.today.dayInfo.rulesVersion).toBe("v2026.1");
      expect(afterInvalidateV1.data.data.monthGrid.rulesVersion).toBe("v2026.1");
      expect(afterInvalidateV1.data.data.today.dayInfo.canChi.status).toBe("unavailable");
      expect(afterInvalidateV1.data.data.today.dayInfo.solarTerm.status).toBe("unavailable");
      expect(afterInvalidateV1.data.data.today.dayInfo.auspiciousHours.status).toBe("unavailable");
      for (const holiday of afterInvalidateV1.data.data.upcomingHolidays) {
        expect(holiday.rulesVersion).toBe("v2026.1");
      }

      // 4. Atomic rollback back to v2026.2 (keeping v2026.1 published) + invalidateSnapshotCache()
      const rollbackToV2 = await rollbackCalendarVersion(migratorPrisma, {
        retireCurrent: false,
        activatedBy: "test:q04-rollback-v2",
      });
      expect(rollbackToV2.rolledBackFrom).toBe("v2026.1");
      expect(rollbackToV2.activeVersion).toBe("v2026.2");

      service.invalidateSnapshotCache();

      const afterRollbackV2 = await service.getHomeView(new Date(currentMs));
      expect(afterRollbackV2.ok).toBe(true);
      if (!afterRollbackV2.ok) return;
      expect(afterRollbackV2.data.meta.rulesVersion).toBe("v2026.2");
      expect(afterRollbackV2.data.data.meta.rulesVersion).toBe("v2026.2");
      expect(afterRollbackV2.data.data.today.dayInfo.rulesVersion).toBe("v2026.2");
      expect(afterRollbackV2.data.data.monthGrid.rulesVersion).toBe("v2026.2");
      expect(afterRollbackV2.data.data.today.dayInfo.canChi.status).toBe("verified");
      for (const holiday of afterRollbackV2.data.data.upcomingHolidays) {
        expect(holiday.rulesVersion).toBe("v2026.2");
      }
    } finally {
      // Always guarantee v2026.2 is active in MySQL after test completion
      const v2Row = await migratorPrisma.ruleVersion.findUniqueOrThrow({
        where: { version: "v2026.2" },
      });
      await migratorPrisma.activeRuleVersion.upsert({
        where: { singletonKey: 1 },
        create: {
          singletonKey: 1,
          ruleVersionId: v2Row.id,
          previousVersionId: null,
          activatedBy: "test:q04-cleanup",
        },
        update: {
          ruleVersionId: v2Row.id,
          previousVersionId: null,
          activatedBy: "test:q04-cleanup",
        },
      });
      const finalHealth = await roRepo.healthCheck();
      expect(finalHealth).toEqual({
        ok: true,
        mode: "mysql",
        activeVersion: "v2026.2",
      });
    }
  });
});
