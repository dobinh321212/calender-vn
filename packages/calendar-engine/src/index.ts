/**
 * @lich-viet/calendar-engine — Pure TypeScript Calendar Engine (F01 / F03 / C01).
 *
 * Calendar domain types, config, errors, validation helpers, reference data
 * contracts, Gregorian civil-date arithmetic, Vietnamese lunar algorithms,
 * holiday resolution, and verified cultural rules live in this package. It must
 * remain strictly independent of React, Next.js, Prisma, MySQL, DOM/browser
 * APIs, network, and system clock.
 */

export const ENGINE_PACKAGE_NAME = "@lich-viet/calendar-engine" as const;
export const ENGINE_SCHEMA_VERSION = "1.0.0" as const;

export * from "./domain";
export * from "./solar";
export * from "./astronomy";
export * from "./lunar";
export {
  compareHolidayOccurrences,
  getHolidaysForSolarDate,
  getHolidaysForSolarYear,
  hasOfficialOverridesForYear,
  resolvePublishedRuleSnapshot,
  type GetHolidaysOptions,
} from "./holidays";
export * from "./can-chi";
export * from "./solar-terms";
export * from "./culture";
export * from "./day";
export * from "./month";
export * from "./year";
export { createCalendarEngine, type CreateCalendarEngineOptions } from "./engine";

export {
  CULTURAL_DISCLAIMER_VI,
  type AuspiciousHoursMidnightConvention,
  type AuspiciousHoursRuleConfig,
  type CanChiRuleConfig,
  type CulturalAvailabilityStatus,
  type CulturalRuleDomain,
  type CulturalRuleSetRecord,
  type HolidayOverrideAction,
  type HolidayOverrideRecord,
  type HolidayOverrideType,
  type HolidayRecurrence,
  type HolidayRuleBasis,
  type HolidayRuleRecord,
  type ReleaseManifestRecord,
  type RuleLifecycleStatus,
  type RuleRepository,
  type RuleRepositoryHealth,
  type RuleRepositoryMode,
  type RuleSnapshot,
  type RuleSourceRecord,
  type RuleSourceType,
  type RuleVersionSummary,
  type SolarTermRuleConfig,
} from "./data";
