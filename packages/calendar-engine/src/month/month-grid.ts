/**
 * Pure `MonthGrid` aggregate for @lich-viet/calendar-engine
 * (S03 §3.5, §5.2 / U06 `SCR-03` / DEF-G02-05 / C11).
 *
 * Invariants:
 * - Pure TypeScript (ES2022): zero React, Next.js, Prisma, MySQL, Node
 *   fs/process, DOM, network, or JS `Date` / system timezone access.
 * - Fixed Monday start (`weekStartsOn = 1`) and default 6-week x 7-column
 *   (42 cells) grid layout per `SCR-03` & `DEF-G02-05`, with `fixedSixWeeks: false`
 *   available for minimal 4–6 week bounding (`S03` §5.2).
 * - Adjacent cells outside `[minSolarYear..maxSolarYear]` are safely marked
 *   `isInSupportedRange: false`, `isBoundaryDisabled: true`, `lunar: null`,
 *   `holidays: []`, `hasHoliday: false` without failing the month grid or
 *   fabricating lunar/holiday data.
 * - Batch-resolves holidays at most once per in-range solar year covered by
 *   the grid (1–2 years max) and indexes by ISO civil date (zero N+1).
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
  type MonthCell,
  type MonthGrid,
  type Result,
  type Weekday,
} from "../domain";
import {
  getHolidaysForSolarYear,
  resolveEffectiveCalendarConfig,
  resolvePublishedSnapshotWithConfig,
  type GetHolidaysOptions,
} from "../holidays";
import { solarToLunar } from "../lunar";
import {
  formatSolarDateIso,
  getDaysInSolarMonth,
  getSolarWeekdayUnbounded,
  jdnToSolar,
  solarToJdn,
} from "../solar";

export interface GetMonthGridOptions {
  readonly config?: CalendarConfig;
  readonly provider?: AstronomyProvider;
  readonly holidayOptions?: GetHolidaysOptions;
  /**
   * Fixed 6-week (42-cell) layout approved for `SCR-03` (`U06` / `DEF-G02-05`).
   * Defaults to `true`. Set `false` for minimal 4–6 week bounding (`S03` §5.2).
   */
  readonly fixedSixWeeks?: boolean;
}

const DAYS_PER_WEEK = 7;
const FIXED_GRID_WEEKS = 6;
const EMPTY_OCCURRENCES: readonly Readonly<HolidayOccurrence>[] = Object.freeze([]);

function buildHolidayDateMapForYears(
  years: ReadonlySet<number>,
  snapshot: RuleSnapshot,
  holidayOptions: GetHolidaysOptions | undefined,
  effectiveConfig: Readonly<CalendarConfig>,
  provider: AstronomyProvider,
): Result<ReadonlyMap<string, readonly Readonly<HolidayOccurrence>[]>> {
  const byIso = new Map<string, Readonly<HolidayOccurrence>[]>();

  for (const solarYear of years) {
    const yearHolidays = getHolidaysForSolarYear(
      solarYear,
      snapshot,
      holidayOptions,
      effectiveConfig,
      provider,
    );
    if (!yearHolidays.ok) {
      return yearHolidays;
    }

    for (const occ of yearHolidays.data) {
      const iso = formatSolarDateIso(occ.solarDate);
      let bucket = byIso.get(iso);
      if (bucket === undefined) {
        bucket = [];
        byIso.set(iso, bucket);
      }
      bucket.push(occ);
    }
  }

  const frozenMap = new Map<string, readonly Readonly<HolidayOccurrence>[]>();
  for (const [iso, list] of byIso.entries()) {
    frozenMap.set(iso, Object.freeze(list));
  }
  return ok(frozenMap);
}

/**
 * Builds the 7-column (`weekStartsOn = 1`, Monday..Sunday) month calendar grid
 * for `(year, month)`.
 *
 * Validation order (`D-S03-02`):
 * 1. Explicit `options.config` shape/range (`DATA_UNAVAILABLE`).
 * 2. `(year, month)` integer & month `1..12` check (`INVALID_DATE`, including `month = 0` or `13`).
 * 3. `year` within `[minSolarYear..maxSolarYear]` (`OUT_OF_SUPPORTED_RANGE`).
 * 4. Published `RuleSnapshot` & `rulesVersion` match (`DATA_UNAVAILABLE`).
 */
export function getMonthGrid(
  year: number,
  month: number,
  snapshot: RuleSnapshot,
  options?: GetMonthGridOptions,
): Result<Readonly<MonthGrid>> {
  const configResult = resolveEffectiveCalendarConfig(snapshot, options?.config);
  if (!configResult.ok) {
    return configResult;
  }
  const effectiveConfig = configResult.data;

  if (!isFiniteInteger(year)) {
    return err("INVALID_DATE", "Năm dương lịch phải là số nguyên hợp lệ.", "year");
  }

  if (!isFiniteInteger(month) || month < 1 || month > 12) {
    return err("INVALID_DATE", "Tháng dương lịch phải là số nguyên từ 1 đến 12.", "month", {
      month,
    });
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
  const fixedSixWeeks = options?.fixedSixWeeks ?? true;

  const firstSolar = Object.freeze({ year: targetYear, month, day: 1 });
  const firstJdn = solarToJdn(firstSolar);
  const firstWeekday = getSolarWeekdayUnbounded(firstSolar);
  const leadingOffset = firstWeekday - 1;
  const daysInTargetMonth = getDaysInSolarMonth(targetYear, month)!;

  const totalWeeks = fixedSixWeeks
    ? FIXED_GRID_WEEKS
    : Math.ceil((leadingOffset + daysInTargetMonth) / DAYS_PER_WEEK);
  const totalCells = totalWeeks * DAYS_PER_WEEK;
  const gridStartJdn = firstJdn - leadingOffset;

  const cellSolars = Array.from({ length: totalCells }, (_, index) =>
    jdnToSolar(gridStartJdn + index),
  );

  const inRangeYears = new Set<number>();
  for (const cellSolar of cellSolars) {
    if (
      cellSolar.year >= effectiveConfig.minSolarYear &&
      cellSolar.year <= effectiveConfig.maxSolarYear
    ) {
      inRangeYears.add(cellSolar.year);
    }
  }

  const holidayMapResult = buildHolidayDateMapForYears(
    inRangeYears,
    snapshot,
    options?.holidayOptions,
    effectiveConfig,
    provider,
  );
  if (!holidayMapResult.ok) {
    return holidayMapResult;
  }
  const holidayByIsoDate = holidayMapResult.data;

  const cells: Readonly<MonthCell>[] = [];
  for (let index = 0; index < totalCells; index += 1) {
    const cellSolar = cellSolars[index]!;
    const weekday = ((index % DAYS_PER_WEEK) + 1) as Weekday;
    const isCurrentMonth = cellSolar.year === targetYear && cellSolar.month === month;
    const isInSupportedRange =
      cellSolar.year >= effectiveConfig.minSolarYear &&
      cellSolar.year <= effectiveConfig.maxSolarYear;

    if (!isInSupportedRange) {
      cells.push(
        Object.freeze<MonthCell>({
          solar: cellSolar,
          lunar: null,
          weekday,
          isCurrentMonth,
          isInSupportedRange: false,
          isBoundaryDisabled: true,
          holidays: EMPTY_OCCURRENCES,
          hasHoliday: false,
        }),
      );
      continue;
    }

    const lunarResult = solarToLunar(cellSolar, effectiveConfig, provider);
    if (!lunarResult.ok) {
      return lunarResult;
    }

    const holidays = holidayByIsoDate.get(formatSolarDateIso(cellSolar)) ?? EMPTY_OCCURRENCES;

    cells.push(
      Object.freeze<MonthCell>({
        solar: cellSolar,
        lunar: lunarResult.data,
        weekday,
        isCurrentMonth,
        isInSupportedRange: true,
        isBoundaryDisabled: false,
        holidays,
        hasHoliday: holidays.length > 0,
      }),
    );
  }

  const weeks: (readonly Readonly<MonthCell>[])[] = [];
  for (let weekIndex = 0; weekIndex < totalWeeks; weekIndex += 1) {
    const start = weekIndex * DAYS_PER_WEEK;
    weeks.push(Object.freeze(cells.slice(start, start + DAYS_PER_WEEK)));
  }

  return ok(
    Object.freeze<MonthGrid>({
      year: targetYear,
      month,
      weekStartsOn: 1,
      weeks: Object.freeze(weeks),
      rulesVersion: resolvedSnapshot.rulesVersion,
    }),
  );
}
