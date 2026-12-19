/**
 * Pure `YearOverview` aggregate for @lich-viet/calendar-engine
 * (S03 §3.5, §5.2 / S05 §2.3 / U07 `SCR-04` / C11).
 *
 * Invariants:
 * - Pure TypeScript (ES2022): zero React, Next.js, Prisma, MySQL, Node
 *   fs/process, DOM, network, or JS `Date` / system timezone access.
 * - Zero N+1 execution: computes only the 12 Gregorian `YearMonthSummary` entries
 *   (`firstWeekday`, `daysInMonth`, `holidayDates`) plus year-level `majorHolidays`
 *   from a single `getHolidaysForSolarYear` call. NEVER invokes `getDayInfo`,
 *   Can Chi, Solar Terms, or Auspicious Hours across 365/366 days.
 * - `majorHolidays` strictly separates major/official holidays from monthly
 *   observances (`Mùng 1` / `Rằm`) and non-day-off workday swaps (`annotate-swap`).
 */

import { DEFAULT_ASTRONOMY_PROVIDER } from "../astronomy";
import type { RuleSnapshot } from "../data";
import {
  err,
  isFiniteInteger,
  ok,
  validateSolarYearRange,
  type AstronomyProvider,
  type CalendarConfig,
  type HolidayOccurrence,
  type Result,
  type SolarDate,
  type YearMonthSummary,
  type YearOverview,
} from "../domain";
import {
  getHolidaysForSolarYear,
  resolveEffectiveCalendarConfig,
  resolvePublishedSnapshotWithConfig,
  type GetHolidaysOptions,
} from "../holidays";
import {
  formatSolarDateIso,
  getDaysInSolarMonth,
  getSolarWeekdayUnbounded,
  isLeapSolarYear,
} from "../solar";

export interface GetYearOverviewOptions {
  readonly config?: CalendarConfig;
  readonly provider?: AstronomyProvider;
  readonly holidayOptions?: GetHolidaysOptions;
}

const MONTHS_IN_YEAR = 12;

function isMajorOverviewHoliday(occurrence: Readonly<HolidayOccurrence>): boolean {
  if (occurrence.significance === "monthly-observance") {
    return false;
  }

  return (
    occurrence.significance === "major" ||
    (occurrence.category === "public-holiday" && occurrence.isOfficialDayOff)
  );
}

/**
 * Builds the lightweight 12-month overview (`YearOverview`) for a Gregorian
 * `year` within `[minSolarYear..maxSolarYear]`.
 *
 * Validation order:
 * 1. Explicit `options.config` shape/range (`DATA_UNAVAILABLE`).
 * 2. `year` finite integer (`INVALID_DATE`) and supported range (`OUT_OF_SUPPORTED_RANGE`).
 * 3. Published `RuleSnapshot` & `rulesVersion` match (`DATA_UNAVAILABLE`).
 */
export function getYearOverview(
  year: number,
  snapshot: RuleSnapshot,
  options?: GetYearOverviewOptions,
): Result<Readonly<YearOverview>> {
  const configResult = resolveEffectiveCalendarConfig(snapshot, options?.config);
  if (!configResult.ok) {
    return configResult;
  }
  const effectiveConfig = configResult.data;

  if (!isFiniteInteger(year)) {
    return err("INVALID_DATE", "Năm dương lịch phải là số nguyên hợp lệ.", "year");
  }

  const validYearResult = validateSolarYearRange(year, effectiveConfig);
  if (!validYearResult.ok) {
    return validYearResult;
  }
  const targetYear = validYearResult.data;

  const resolvedSnapshotResult = resolvePublishedSnapshotWithConfig(snapshot, options?.config);
  if (!resolvedSnapshotResult.ok) {
    return resolvedSnapshotResult;
  }
  const resolvedSnapshot = resolvedSnapshotResult.data;

  const provider = options?.provider ?? DEFAULT_ASTRONOMY_PROVIDER;

  // Exclude monthly observances (Mùng 1 / Rằm) by default so 12 mini-calendars
  // stay clean unless explicitly requested via `holidayOptions.includeMonthlyObservances`.
  const effectiveHolidayOptions: GetHolidaysOptions = {
    ...options?.holidayOptions,
    includeMonthlyObservances: options?.holidayOptions?.includeMonthlyObservances ?? false,
  };

  const yearHolidaysResult = getHolidaysForSolarYear(
    targetYear,
    snapshot,
    effectiveHolidayOptions,
    effectiveConfig,
    provider,
  );
  if (!yearHolidaysResult.ok) {
    return yearHolidaysResult;
  }

  const holidayDatesByMonth: Readonly<SolarDate>[][] = Array.from(
    { length: MONTHS_IN_YEAR },
    () => [],
  );
  const seenDateKeysByMonth: Set<string>[] = Array.from(
    { length: MONTHS_IN_YEAR },
    () => new Set<string>(),
  );

  const majorHolidays: Readonly<HolidayOccurrence>[] = [];

  for (const occ of yearHolidaysResult.data) {
    const monthIndex = occ.solarDate.month - 1;
    const monthBucket = holidayDatesByMonth[monthIndex]!;
    const seenKeys = seenDateKeysByMonth[monthIndex]!;
    const isoDate = formatSolarDateIso(occ.solarDate);
    if (!seenKeys.has(isoDate)) {
      seenKeys.add(isoDate);
      monthBucket.push(occ.solarDate);
    }

    if (isMajorOverviewHoliday(occ)) {
      majorHolidays.push(occ);
    }
  }

  const months: Readonly<YearMonthSummary>[] = [];
  for (let month = 1; month <= MONTHS_IN_YEAR; month += 1) {
    const firstWeekday = getSolarWeekdayUnbounded({ year: targetYear, month, day: 1 });
    const daysInMonth = getDaysInSolarMonth(targetYear, month)!;
    const holidayDates = Object.freeze(holidayDatesByMonth[month - 1]!);

    months.push(
      Object.freeze<YearMonthSummary>({
        month,
        firstWeekday,
        daysInMonth,
        holidayDates,
      }),
    );
  }

  return ok(
    Object.freeze<YearOverview>({
      year: targetYear,
      isSolarLeapYear: isLeapSolarYear(targetYear),
      months: Object.freeze(months),
      majorHolidays: Object.freeze(majorHolidays),
      rulesVersion: resolvedSnapshot.rulesVersion,
    }),
  );
}
