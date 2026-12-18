import {
  CalendarRuleSetType,
  HolidayCategory as PrismaHolidayCategory,
  HolidayOverrideType as PrismaHolidayOverrideType,
  HolidayRecurrence as PrismaHolidayRecurrence,
  HolidayRuleBasis as PrismaHolidayRuleBasis,
  HolidaySignificance as PrismaHolidaySignificance,
  LeapMonthPolicy as PrismaLeapMonthPolicy,
  OfficialDayOffScope as PrismaOfficialDayOffScope,
  Prisma,
  RuleLifecycleStatus as PrismaRuleLifecycleStatus,
  RuleSourceType as PrismaRuleSourceType,
  type PrismaClient,
} from "@prisma/client";
import type {
  CulturalRuleSetRecord,
  HolidayCategory,
  HolidayOverrideAction,
  HolidayOverrideRecord,
  HolidayRecurrence,
  HolidayRuleBasis,
  HolidayRuleRecord,
  HolidaySignificance,
  LeapMonthPolicy,
  OfficialDayOffScope,
  Result,
  RuleLifecycleStatus,
  RuleRepository,
  RuleRepositoryHealth,
  RuleSnapshot,
  RuleSourceRecord,
  RuleSourceType,
  RuleVersionSummary,
  SolarDate,
} from "@lich-viet/calendar-engine";
import {
  canonicalizeCulturalRuleSet,
  canonicalizeHolidayOverride,
  canonicalizeHolidayRule,
  canonicalizeRuleSource,
  canonicalizeRuleVersionSummary,
  normalizeIsoUtc,
} from "./calendar-data-validator";
import { getRuntimePrismaClient } from "./prisma";

function formatDateOnlyUtc(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toSolarDateUtc(date: Date): SolarDate {
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

function fromPrismaStatus(value: PrismaRuleLifecycleStatus): RuleLifecycleStatus {
  switch (value) {
    case PrismaRuleLifecycleStatus.draft:
      return "draft";
    case PrismaRuleLifecycleStatus.published:
      return "published";
    case PrismaRuleLifecycleStatus.retired:
      return "retired";
  }
}

function fromPrismaSourceType(value: PrismaRuleSourceType): RuleSourceType {
  switch (value) {
    case PrismaRuleSourceType.legal_statute:
      return "legal-statute";
    case PrismaRuleSourceType.gov_announcement:
      return "gov-announcement";
    case PrismaRuleSourceType.astronomical_ephemeris:
      return "astronomical-ephemeris";
    case PrismaRuleSourceType.editorial_reference:
      return "editorial-reference";
  }
}

function fromPrismaBasis(value: PrismaHolidayRuleBasis): HolidayRuleBasis {
  switch (value) {
    case PrismaHolidayRuleBasis.solar:
      return "solar";
    case PrismaHolidayRuleBasis.lunar:
      return "lunar";
  }
}

function fromPrismaRecurrence(value: PrismaHolidayRecurrence): HolidayRecurrence {
  switch (value) {
    case PrismaHolidayRecurrence.annual:
      return "annual";
    case PrismaHolidayRecurrence.lunar_monthly:
      return "lunar-monthly";
  }
}

function fromPrismaCategory(value: PrismaHolidayCategory): HolidayCategory {
  switch (value) {
    case PrismaHolidayCategory.public_holiday:
      return "public-holiday";
    case PrismaHolidayCategory.commemoration:
      return "commemoration";
    case PrismaHolidayCategory.tradition:
      return "tradition";
  }
}

function fromPrismaLeapMonthPolicy(value: PrismaLeapMonthPolicy): LeapMonthPolicy {
  switch (value) {
    case PrismaLeapMonthPolicy.regular_only:
      return "regular-only";
    case PrismaLeapMonthPolicy.leap_only:
      return "leap-only";
    case PrismaLeapMonthPolicy.both:
      return "both";
  }
}

function fromPrismaSignificance(value: PrismaHolidaySignificance): HolidaySignificance {
  switch (value) {
    case PrismaHolidaySignificance.major:
      return "major";
    case PrismaHolidaySignificance.standard:
      return "standard";
    case PrismaHolidaySignificance.monthly_observance:
      return "monthly-observance";
  }
}

function fromPrismaOverrideType(value: PrismaHolidayOverrideType): HolidayOverrideAction {
  switch (value) {
    case PrismaHolidayOverrideType.add_day_off:
      return "add-day-off";
    case PrismaHolidayOverrideType.replace_rule:
      return "replace-rule";
    case PrismaHolidayOverrideType.cancel:
      return "cancel";
    case PrismaHolidayOverrideType.annotate_swap:
      return "annotate-swap";
  }
}

function fromPrismaAppliesTo(
  value: PrismaOfficialDayOffScope | null,
): OfficialDayOffScope | undefined {
  if (value === null) {
    return undefined;
  }
  switch (value) {
    case PrismaOfficialDayOffScope.all:
      return "all";
    case PrismaOfficialDayOffScope.public_sector:
      return "public-sector";
    case PrismaOfficialDayOffScope.note_enterprise:
      return "note-enterprise";
  }
}

function parseStringArrayJson(value: Prisma.JsonValue): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

function parseFilesManifestJson(value: Prisma.JsonValue): Record<string, string> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === "string") {
      out[k] = v;
    }
  }
  return out;
}

function parseCulturalPayload(
  value: Prisma.JsonValue,
  fallbackVersion: string,
): CulturalRuleSetRecord | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const obj = value as unknown as Partial<CulturalRuleSetRecord>;
  if (!obj.canChi || !obj.solarTerm || !obj.auspiciousHours || !obj.status) {
    return null;
  }
  return canonicalizeCulturalRuleSet({
    version: typeof obj.version === "string" ? obj.version : fallbackVersion,
    status: obj.status,
    canChi: obj.canChi,
    solarTerm: obj.solarTerm,
    auspiciousHours: obj.auspiciousHours,
  });
}

export class PrismaMySqlRuleRepository implements RuleRepository {
  private readonly prismaProvider: () => PrismaClient;

  constructor(prismaClient?: PrismaClient) {
    this.prismaProvider = prismaClient ? () => prismaClient : () => getRuntimePrismaClient();
  }

  private async loadSnapshotByRuleVersionId(
    tx: Prisma.TransactionClient,
    ruleVersionId: bigint,
  ): Promise<Result<RuleSnapshot>> {
    const versionRow = await tx.ruleVersion.findUnique({
      where: { id: ruleVersionId },
    });

    if (!versionRow || versionRow.status !== PrismaRuleLifecycleStatus.published) {
      return {
        ok: false,
        code: "DATA_UNAVAILABLE",
        message: "Không tìm thấy phiên bản quy tắc lịch đang công bố hợp lệ.",
      };
    }

    const [versionSources, ruleRows, overrideRows, culturalRow] = await Promise.all([
      tx.ruleVersionSource.findMany({
        where: {
          ruleVersionId: versionRow.id,
          ruleSource: { status: PrismaRuleLifecycleStatus.published },
        },
        include: { ruleSource: true },
      }),
      tx.holidayRule.findMany({
        where: {
          ruleVersionId: versionRow.id,
          status: PrismaRuleLifecycleStatus.published,
        },
        orderBy: { ruleKey: "asc" },
      }),
      tx.holidayOverride.findMany({
        where: {
          ruleVersionId: versionRow.id,
          status: PrismaRuleLifecycleStatus.published,
        },
        orderBy: { overrideKey: "asc" },
      }),
      tx.calendarRuleSet.findUnique({
        where: {
          ruleVersionId_ruleType: {
            ruleVersionId: versionRow.id,
            ruleType: CalendarRuleSetType.cultural_bundle,
          },
        },
      }),
    ]);

    if (!culturalRow || culturalRow.status !== PrismaRuleLifecycleStatus.published) {
      return {
        ok: false,
        code: "DATA_UNAVAILABLE",
        message: "Cấu hình quy tắc văn hóa của phiên bản đang công bố không khả dụng.",
      };
    }

    const culturalRuleSet = parseCulturalPayload(culturalRow.payloadJson, versionRow.version);
    if (!culturalRuleSet) {
      return {
        ok: false,
        code: "DATA_UNAVAILABLE",
        message: "Dữ liệu cấu hình quy tắc văn hóa không hợp lệ.",
      };
    }

    const sources: RuleSourceRecord[] = versionSources
      .map((vs) =>
        canonicalizeRuleSource({
          id: vs.ruleSource.sourceKey,
          sourceKey: vs.ruleSource.sourceKey,
          title: vs.ruleSource.title,
          publisher: vs.ruleSource.publisher,
          sourceType: fromPrismaSourceType(vs.ruleSource.sourceType),
          version: vs.ruleSource.version,
          license: vs.ruleSource.license,
          ...(vs.ruleSource.referenceUrl !== null
            ? { referenceUrl: vs.ruleSource.referenceUrl }
            : {}),
          accessedAt: formatDateOnlyUtc(vs.ruleSource.accessedOn),
          ...(vs.ruleSource.reviewedOn !== null
            ? { reviewedAt: formatDateOnlyUtc(vs.ruleSource.reviewedOn) }
            : {}),
          ...(vs.ruleSource.reviewedBy !== null ? { reviewedBy: vs.ruleSource.reviewedBy } : {}),
          status: fromPrismaStatus(vs.ruleSource.status),
        }),
      )
      .sort((a, b) => (a.sourceKey < b.sourceKey ? -1 : a.sourceKey > b.sourceKey ? 1 : 0));

    const publishedSourceKeys = new Set(sources.map((s) => s.sourceKey));

    const holidayRules: HolidayRuleRecord[] = ruleRows
      .map((row) => {
        const sourceIds = parseStringArrayJson(row.sourceKeysJson);
        return canonicalizeHolidayRule({
          id: row.ruleKey,
          ruleKey: row.ruleKey,
          title: row.title,
          ...(row.shortNote !== null ? { shortNote: row.shortNote } : {}),
          basis: fromPrismaBasis(row.basis),
          recurrence: fromPrismaRecurrence(row.recurrence),
          month: row.month,
          day: row.day,
          category: fromPrismaCategory(row.category),
          leapMonthPolicy: fromPrismaLeapMonthPolicy(row.leapMonthPolicy),
          significance: fromPrismaSignificance(row.significance),
          isOfficialDayOff: row.isOfficialDayOff,
          ...(row.effectiveFromYear !== null ? { effectiveFromYear: row.effectiveFromYear } : {}),
          ...(row.effectiveToYear !== null ? { effectiveToYear: row.effectiveToYear } : {}),
          sourceIds,
          status: fromPrismaStatus(row.status),
        });
      })
      .filter(
        (rule) =>
          rule.sourceIds.length > 0 && rule.sourceIds.every((id) => publishedSourceKeys.has(id)),
      )
      .sort((a, b) => (a.ruleKey < b.ruleKey ? -1 : a.ruleKey > b.ruleKey ? 1 : 0));

    const holidayOverrides: HolidayOverrideRecord[] = overrideRows
      .map((row) => {
        const sourceIds = parseStringArrayJson(row.sourceKeysJson);
        const appliesTo = fromPrismaAppliesTo(row.appliesTo);
        return canonicalizeHolidayOverride({
          id: row.overrideKey,
          overrideKey: row.overrideKey,
          targetYear: row.targetYear,
          overrideType: fromPrismaOverrideType(row.overrideType),
          ...(row.targetRuleKey !== null ? { targetRuleKey: row.targetRuleKey } : {}),
          title: row.title,
          solarDate: toSolarDateUtc(row.solarDate),
          category: fromPrismaCategory(row.category),
          significance: fromPrismaSignificance(row.significance),
          isOfficialDayOff: row.isOfficialDayOff,
          ...(appliesTo !== undefined ? { appliesTo } : {}),
          announcementRef: row.announcementRef,
          sourceIds,
          status: fromPrismaStatus(row.status),
        });
      })
      .filter(
        (ovr) =>
          ovr.sourceIds.length > 0 && ovr.sourceIds.every((id) => publishedSourceKeys.has(id)),
      )
      .sort((a, b) => (a.overrideKey < b.overrideKey ? -1 : a.overrideKey > b.overrideKey ? 1 : 0));

    const snapshot: RuleSnapshot = {
      rulesVersion: versionRow.version,
      schemaVersion: versionRow.schemaVersion,
      engineCompatibility: versionRow.engineCompatibility,
      checksum: versionRow.checksumSha256,
      ...(versionRow.publishedAt !== null
        ? { publishedAt: normalizeIsoUtc(versionRow.publishedAt) }
        : {}),
      supportedSolarRange: {
        minSolarYear: versionRow.minSolarYear,
        maxSolarYear: versionRow.maxSolarYear,
      },
      verifiedSolarRange:
        versionRow.verifiedMinSolarYear !== null && versionRow.verifiedMaxSolarYear !== null
          ? {
              minSolarYear: versionRow.verifiedMinSolarYear,
              maxSolarYear: versionRow.verifiedMaxSolarYear,
            }
          : null,
      sources,
      holidayRules,
      holidayOverrides,
      culturalRuleSet,
    };

    return { ok: true, data: snapshot };
  }

  async getActivePublishedSnapshot(): Promise<Result<RuleSnapshot>> {
    try {
      const prisma = this.prismaProvider();
      return await prisma.$transaction(
        async (tx) => {
          const pointer = await tx.activeRuleVersion.findUnique({
            where: { singletonKey: 1 },
          });
          if (!pointer) {
            return {
              ok: false,
              code: "DATA_UNAVAILABLE",
              message: "Chưa có phiên bản quy tắc lịch nào được kích hoạt.",
            };
          }
          return this.loadSnapshotByRuleVersionId(tx, pointer.ruleVersionId);
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
      );
    } catch {
      return {
        ok: false,
        code: "DATA_UNAVAILABLE",
        message: "Dữ liệu quy tắc lịch tạm thời không khả dụng.",
      };
    }
  }

  async getSnapshotByVersion(version: string): Promise<Result<RuleSnapshot>> {
    try {
      const prisma = this.prismaProvider();
      return await prisma.$transaction(
        async (tx) => {
          const versionRow = await tx.ruleVersion.findUnique({
            where: { version },
            select: { id: true, status: true },
          });
          if (!versionRow || versionRow.status !== PrismaRuleLifecycleStatus.published) {
            return {
              ok: false,
              code: "DATA_UNAVAILABLE",
              message: "Phiên bản quy tắc lịch yêu cầu không tồn tại hoặc chưa được công bố.",
            };
          }
          return this.loadSnapshotByRuleVersionId(tx, versionRow.id);
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
      );
    } catch {
      return {
        ok: false,
        code: "DATA_UNAVAILABLE",
        message: "Dữ liệu quy tắc lịch tạm thời không khả dụng.",
      };
    }
  }

  async listPublishedVersions(): Promise<Result<readonly RuleVersionSummary[]>> {
    try {
      const prisma = this.prismaProvider();
      const rows = await prisma.ruleVersion.findMany({
        where: { status: PrismaRuleLifecycleStatus.published },
        include: {
          versionSources: {
            where: {
              isPrimary: true,
              ruleSource: { status: PrismaRuleLifecycleStatus.published },
            },
            include: { ruleSource: { select: { sourceKey: true } } },
          },
        },
        orderBy: [{ publishedAt: "desc" }, { version: "asc" }],
      });

      const summaries = rows.map((row) =>
        canonicalizeRuleVersionSummary({
          version: row.version,
          schemaVersion: row.schemaVersion,
          engineCompatibility: row.engineCompatibility,
          status: fromPrismaStatus(row.status),
          checksum: row.checksumSha256,
          files: parseFilesManifestJson(row.filesManifestJson),
          supportedSolarRange: {
            minSolarYear: row.minSolarYear,
            maxSolarYear: row.maxSolarYear,
          },
          verifiedSolarRange:
            row.verifiedMinSolarYear !== null && row.verifiedMaxSolarYear !== null
              ? {
                  minSolarYear: row.verifiedMinSolarYear,
                  maxSolarYear: row.verifiedMaxSolarYear,
                }
              : null,
          ...(row.publishedAt !== null ? { publishedAt: normalizeIsoUtc(row.publishedAt) } : {}),
          ...(row.retiredAt !== null ? { retiredAt: normalizeIsoUtc(row.retiredAt) } : {}),
          changelog: row.changelog,
          sourceIds: row.versionSources.map((vs) => vs.ruleSource.sourceKey),
        }),
      );

      return { ok: true, data: summaries };
    } catch {
      return {
        ok: false,
        code: "DATA_UNAVAILABLE",
        message: "Không thể truy vấn danh sách phiên bản quy tắc lịch.",
      };
    }
  }

  async healthCheck(): Promise<RuleRepositoryHealth> {
    try {
      const prisma = this.prismaProvider();
      const pointer = await prisma.activeRuleVersion.findUnique({
        where: { singletonKey: 1 },
        include: { ruleVersion: { select: { version: true, status: true } } },
      });
      if (!pointer || pointer.ruleVersion.status !== PrismaRuleLifecycleStatus.published) {
        return {
          ok: false,
          mode: "mysql",
          errorCode: "DATA_UNAVAILABLE",
        };
      }
      return {
        ok: true,
        mode: "mysql",
        activeVersion: pointer.ruleVersion.version,
      };
    } catch {
      return {
        ok: false,
        mode: "mysql",
        errorCode: "DATA_UNAVAILABLE",
      };
    }
  }
}
