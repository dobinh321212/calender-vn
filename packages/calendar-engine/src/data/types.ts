/**
 * Pure TypeScript reference data & repository contracts for Lich Viet (F03 / C01).
 *
 * Strictly framework-independent: zero imports from React, Next.js, Prisma,
 * MySQL/MariaDB, Node.js fs/process, DOM, or system clocks.
 *
 * Reuses core domain types (`SolarDate`, `Result`, `CalendarErrorCode`, etc.)
 * from `../domain` to maintain a single source of truth without duplication.
 */

import type {
  CalendarError,
  CalendarErrorCode,
  CalendarInputField,
  CanChiConventionId,
  DataStatus,
  HolidayCategory,
  HolidaySignificance,
  LeapMonthPolicy,
  OfficialDayOffScope,
  Result,
  SolarDate,
  SolarYearRange,
} from "../domain";

export type {
  CalendarError,
  CalendarErrorCode,
  CalendarInputField,
  CanChiConventionId,
  HolidayCategory,
  HolidaySignificance,
  LeapMonthPolicy,
  OfficialDayOffScope,
  Result,
  SolarDate,
  SolarYearRange,
};

export type RuleLifecycleStatus = "draft" | "published" | "retired";

export type RuleSourceType =
  "legal-statute" | "gov-announcement" | "astronomical-ephemeris" | "editorial-reference";

export interface RuleSourceRecord {
  readonly id: string;
  readonly sourceKey: string;
  readonly title: string;
  readonly publisher: string;
  readonly sourceType: RuleSourceType;
  readonly version: string;
  readonly license: string;
  readonly referenceUrl?: string;
  readonly accessedAt: string;
  readonly reviewedAt?: string;
  readonly reviewedBy?: string;
  readonly status: RuleLifecycleStatus;
}

export type HolidayRuleBasis = "solar" | "lunar";

export type HolidayRecurrence = "annual" | "lunar-monthly";

export interface HolidayRuleRecord {
  readonly id: string;
  readonly ruleKey: string;
  readonly title: string;
  readonly shortNote?: string;
  readonly basis: HolidayRuleBasis;
  readonly recurrence: HolidayRecurrence;
  readonly month: number | null;
  readonly day: number;
  readonly category: HolidayCategory;
  readonly leapMonthPolicy: LeapMonthPolicy;
  readonly significance: HolidaySignificance;
  readonly isOfficialDayOff: boolean;
  readonly effectiveFromYear?: number;
  readonly effectiveToYear?: number;
  readonly sourceIds: readonly string[];
  readonly status: RuleLifecycleStatus;
}

export type HolidayOverrideAction = "add-day-off" | "replace-rule" | "cancel" | "annotate-swap";

export type HolidayOverrideType = HolidayOverrideAction;

export interface HolidayOverrideRecord {
  readonly id: string;
  readonly overrideKey: string;
  readonly targetYear: number;
  readonly overrideType: HolidayOverrideAction;
  readonly targetRuleKey?: string;
  readonly title: string;
  readonly solarDate: SolarDate;
  readonly category: HolidayCategory;
  readonly significance: HolidaySignificance;
  readonly isOfficialDayOff: boolean;
  readonly appliesTo?: OfficialDayOffScope;
  readonly announcementRef: string;
  readonly sourceIds: readonly string[];
  readonly status: RuleLifecycleStatus;
}

export type CulturalRuleDomain = "can-chi" | "solar-terms" | "auspicious-hours";

export type CulturalAvailabilityStatus = DataStatus;

export type AuspiciousHoursMidnightConvention = "H1-civil-day" | "H2-next-day-da-ty";

export const CULTURAL_DISCLAIMER_VI =
  "Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo." as const;

export interface CanChiRuleConfig {
  readonly domain: "can-chi";
  readonly enabled: boolean;
  readonly availability: CulturalAvailabilityStatus;
  readonly conventionId: CanChiConventionId | null;
  readonly sourceIds: readonly string[];
  readonly reason?: string;
}

export interface SolarTermRuleConfig {
  readonly domain: "solar-terms";
  readonly enabled: boolean;
  readonly availability: CulturalAvailabilityStatus;
  readonly astronomyProviderId: string;
  readonly sourceIds: readonly string[];
  readonly reason?: string;
}

export interface AuspiciousHoursRuleConfig {
  readonly domain: "auspicious-hours";
  readonly enabled: boolean;
  readonly availability: CulturalAvailabilityStatus;
  readonly midnightConvention: AuspiciousHoursMidnightConvention | null;
  readonly disclaimer: string;
  readonly sourceIds: readonly string[];
  readonly reason?: string;
}

export interface CulturalRuleSetRecord {
  readonly version: string;
  readonly status: RuleLifecycleStatus;
  readonly canChi: CanChiRuleConfig;
  readonly solarTerm: SolarTermRuleConfig;
  readonly auspiciousHours: AuspiciousHoursRuleConfig;
}

export interface RuleVersionSummary {
  readonly version: string;
  readonly schemaVersion: string;
  readonly engineCompatibility: string;
  readonly status: RuleLifecycleStatus;
  readonly checksum: string;
  readonly files: Readonly<Record<string, string>>;
  readonly supportedSolarRange: SolarYearRange;
  readonly verifiedSolarRange: SolarYearRange | null;
  readonly publishedAt?: string;
  readonly retiredAt?: string;
  readonly changelog: string;
  readonly sourceIds: readonly string[];
}

export interface ReleaseManifestRecord {
  readonly schemaVersion: string;
  readonly activeVersion: string;
  readonly updatedAt: string;
  readonly versions: readonly RuleVersionSummary[];
}

export interface RuleSnapshot {
  readonly rulesVersion: string;
  readonly schemaVersion: string;
  readonly engineCompatibility: string;
  readonly status?: RuleLifecycleStatus;
  readonly checksum: string;
  readonly publishedAt?: string;
  readonly supportedSolarRange: SolarYearRange;
  readonly verifiedSolarRange: SolarYearRange | null;
  readonly sources: readonly RuleSourceRecord[];
  readonly holidayRules: readonly HolidayRuleRecord[];
  readonly holidayOverrides: readonly HolidayOverrideRecord[];
  readonly culturalRuleSet: CulturalRuleSetRecord;
}

export type RuleRepositoryMode = "mysql" | "file";

export interface RuleRepositoryHealth {
  readonly ok: boolean;
  readonly mode: RuleRepositoryMode;
  readonly activeVersion?: string;
  readonly errorCode?: CalendarErrorCode;
}

export interface RuleRepository {
  getActivePublishedSnapshot(): Promise<Result<RuleSnapshot>>;
  getSnapshotByVersion(version: string): Promise<Result<RuleSnapshot>>;
  listPublishedVersions(): Promise<Result<readonly RuleVersionSummary[]>>;
  healthCheck(): Promise<RuleRepositoryHealth>;
}
