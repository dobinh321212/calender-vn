/**
 * Stateful-configuration `CalendarEngine` factory binding a validated,
 * published `RuleSnapshot`, `CalendarConfig`, and `AstronomyProvider` into
 * the 9-method public engine contract (S03 §5.1 / S11 §2.2 / C12).
 *
 * Pure ES2022 only: zero React, Next.js, Prisma, MySQL, Node fs/process, DOM,
 * network, or JS `Date` / system timezone access.
 */

import { DEFAULT_ASTRONOMY_PROVIDER } from "./astronomy";
import type { RuleSnapshot } from "./data";
import { getDayInfo } from "./day";
import {
  ENGINE_VERSION,
  createCalendarConfig,
  err,
  ok,
  type AstronomyProvider,
  type CalendarConfig,
  type CalendarEngine,
  type DayInfo,
  type HolidayOccurrence,
  type LunarDate,
  type LunarMonthOption,
  type MonthGrid,
  type Result,
  type SolarDate,
  type SupportedYearRange,
  type YearOverview,
} from "./domain";
import {
  getHolidaysForSolarYear,
  isValidSupportedSolarRange,
  resolvePublishedSnapshotWithConfig,
  type GetHolidaysOptions,
} from "./holidays";
import { getLunarMonthOptions, lunarToSolar, solarToLunar, validateLunarDate } from "./lunar";
import { getMonthGrid, type GetMonthGridOptions } from "./month";
import { validateSolarDate } from "./solar";
import { getYearOverview } from "./year";

export interface CreateCalendarEngineOptions {
  readonly config?: CalendarConfig;
  readonly provider?: AstronomyProvider;
  readonly holidayOptions?: GetHolidaysOptions;
  readonly monthGridOptions?: Pick<GetMonthGridOptions, "fixedSixWeeks">;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidAstronomyProvider(provider: unknown): provider is AstronomyProvider {
  if (!isPlainObject(provider)) {
    return false;
  }

  return (
    typeof provider.providerId === "string" &&
    provider.providerId.trim().length > 0 &&
    typeof provider.findNewMoons === "function" &&
    typeof provider.findMajorSolarTerms === "function" &&
    typeof provider.getSunEclipticLongitude === "function"
  );
}

function validateVerifiedRangeWithin(
  range: SupportedYearRange | null | undefined,
  bounds: SupportedYearRange,
  label: string,
): Result<SupportedYearRange | null> {
  if (range === undefined || range === null) {
    return ok(null);
  }

  if (!isValidSupportedSolarRange(range)) {
    return err("DATA_UNAVAILABLE", `Phạm vi ${label} không hợp lệ.`, "range");
  }

  if (range.minSolarYear < bounds.minSolarYear || range.maxSolarYear > bounds.maxSolarYear) {
    return err(
      "DATA_UNAVAILABLE",
      `Phạm vi ${label} (${range.minSolarYear}–${range.maxSolarYear}) vượt ngoài giới hạn hỗ trợ (${bounds.minSolarYear}–${bounds.maxSolarYear}).`,
      "range",
      {
        verifiedMin: range.minSolarYear,
        verifiedMax: range.maxSolarYear,
        minSolarYear: bounds.minSolarYear,
        maxSolarYear: bounds.maxSolarYear,
      },
    );
  }

  return ok(
    Object.freeze({
      minSolarYear: range.minSolarYear,
      maxSolarYear: range.maxSolarYear,
    }),
  );
}

/**
 * Validates `RuleSnapshot` (published status, valid `supportedSolarRange`,
 * valid optional `verifiedSolarRange`, and consistent `rulesVersion`) plus
 * optional `config` / `provider` overrides, returning a bound `CalendarEngine`
 * instance implementing all 9 core and aggregate methods (`S03` §5.1 / `S11` §2.2).
 */
export function createCalendarEngine(
  snapshot: RuleSnapshot,
  options?: CreateCalendarEngineOptions,
): Result<Readonly<CalendarEngine>> {
  if (options !== undefined && !isPlainObject(options)) {
    return err("DATA_UNAVAILABLE", "Tùy chọn khởi tạo CalendarEngine không hợp lệ.");
  }

  let validatedOverrideConfig: Readonly<CalendarConfig> | undefined;
  if (options?.config !== undefined) {
    if (!isPlainObject(options.config)) {
      return err("DATA_UNAVAILABLE", "Cấu hình CalendarConfig trong options không hợp lệ.");
    }

    const configResult = createCalendarConfig(options.config);
    if (!configResult.ok) {
      return err("DATA_UNAVAILABLE", configResult.message, undefined, configResult.details);
    }
    validatedOverrideConfig = configResult.data;
  }

  const resolvedSnapshotResult = resolvePublishedSnapshotWithConfig(
    snapshot,
    validatedOverrideConfig,
  );
  if (!resolvedSnapshotResult.ok) {
    return resolvedSnapshotResult;
  }
  const resolvedSnapshot = resolvedSnapshotResult.data;

  const snapshotVerifiedResult = validateVerifiedRangeWithin(
    resolvedSnapshot.verifiedSolarRange,
    resolvedSnapshot.supportedSolarRange,
    "verifiedSolarRange trong RuleSnapshot",
  );
  if (!snapshotVerifiedResult.ok) {
    return snapshotVerifiedResult;
  }

  let effectiveConfig: Readonly<CalendarConfig>;
  if (validatedOverrideConfig !== undefined) {
    const overrideVerified =
      options?.config?.verifiedSolarRange !== undefined
        ? validatedOverrideConfig.verifiedSolarRange
        : snapshotVerifiedResult.data;

    const effectiveVerifiedResult = validateVerifiedRangeWithin(
      overrideVerified,
      validatedOverrideConfig,
      "verifiedSolarRange",
    );
    if (!effectiveVerifiedResult.ok) {
      return effectiveVerifiedResult;
    }

    effectiveConfig = Object.freeze({
      ...validatedOverrideConfig,
      verifiedSolarRange: effectiveVerifiedResult.data,
    });
  } else {
    const builtConfig = createCalendarConfig({
      minSolarYear: resolvedSnapshot.supportedSolarRange.minSolarYear,
      maxSolarYear: resolvedSnapshot.supportedSolarRange.maxSolarYear,
      verifiedSolarRange: snapshotVerifiedResult.data,
      engineVersion: ENGINE_VERSION,
      rulesVersion: resolvedSnapshot.rulesVersion,
    });
    /* c8 ignore next 3 */
    if (!builtConfig.ok) {
      return err("DATA_UNAVAILABLE", builtConfig.message, undefined, builtConfig.details);
    }
    effectiveConfig = builtConfig.data;
  }

  const provider = options?.provider ?? DEFAULT_ASTRONOMY_PROVIDER;
  if (!isValidAstronomyProvider(provider)) {
    return err("DATA_UNAVAILABLE", "AstronomyProvider không hợp lệ.");
  }

  if (options?.holidayOptions !== undefined && !isPlainObject(options.holidayOptions)) {
    return err("DATA_UNAVAILABLE", "Tùy chọn holidayOptions không hợp lệ.");
  }

  let boundFixedSixWeeks: boolean | undefined;
  if (options?.monthGridOptions !== undefined) {
    if (!isPlainObject(options.monthGridOptions)) {
      return err("DATA_UNAVAILABLE", "Tùy chọn monthGridOptions không hợp lệ.");
    }
    const rawFixedSixWeeks = (options.monthGridOptions as { readonly fixedSixWeeks?: unknown })
      .fixedSixWeeks;
    if (rawFixedSixWeeks !== undefined && typeof rawFixedSixWeeks !== "boolean") {
      return err("DATA_UNAVAILABLE", "Tùy chọn monthGridOptions không hợp lệ.");
    }
    boundFixedSixWeeks = rawFixedSixWeeks;
  }

  const boundHolidayOptions = options?.holidayOptions
    ? Object.freeze({ ...options.holidayOptions })
    : undefined;

  const engine: Readonly<CalendarEngine> = Object.freeze({
    config: effectiveConfig,
    rulesVersion: resolvedSnapshot.rulesVersion,

    validateSolarDate(input: SolarDate): Result<SolarDate> {
      return validateSolarDate(input, effectiveConfig);
    },

    validateLunarDate(input: LunarDate): Result<LunarDate> {
      return validateLunarDate(input, effectiveConfig, provider);
    },

    solarToLunar(input: SolarDate): Result<LunarDate> {
      return solarToLunar(input, effectiveConfig, provider);
    },

    lunarToSolar(input: LunarDate): Result<SolarDate> {
      return lunarToSolar(input, effectiveConfig, provider);
    },

    getLunarMonthOptions(lunarYear: number): Result<readonly LunarMonthOption[]> {
      return getLunarMonthOptions(lunarYear, effectiveConfig, provider);
    },

    getDayInfo(input: SolarDate): Result<DayInfo> {
      return getDayInfo(input, resolvedSnapshot, {
        config: effectiveConfig,
        provider,
        holidayOptions: boundHolidayOptions,
      });
    },

    getMonthGrid(year: number, month: number): Result<MonthGrid> {
      return getMonthGrid(year, month, resolvedSnapshot, {
        config: effectiveConfig,
        provider,
        holidayOptions: boundHolidayOptions,
        fixedSixWeeks: boundFixedSixWeeks,
      });
    },

    getYearOverview(year: number): Result<YearOverview> {
      return getYearOverview(year, resolvedSnapshot, {
        config: effectiveConfig,
        provider,
        holidayOptions: boundHolidayOptions,
      });
    },

    getHolidays(solarYear: number): Result<readonly HolidayOccurrence[]> {
      return getHolidaysForSolarYear(
        solarYear,
        resolvedSnapshot,
        boundHolidayOptions,
        effectiveConfig,
        provider,
      );
    },
  });

  return ok(engine);
}
