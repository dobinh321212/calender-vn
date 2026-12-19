/**
 * Lunar-to-Solar conversion, strict lunar date validation, and lunar month
 * options for @lich-viet/calendar-engine (S02 / S03 / S11 / C05).
 *
 * Invariants:
 * - Strict non-normalizing validation: malformed shapes, `month = 13`, missing
 *   `isLeapMonth`, non-existent leap months (`INVALID_LEAP_MONTH`), and day 30
 *   in 29-day lunar months (`INVALID_LUNAR_DAY`) are always rejected explicitly.
 * - Solar-Bounded Range (`ADR-006`): `lunarYear` is accepted in
 *   `[minSolarYear - 1 .. maxSolarYear]`, and bounded `validateLunarDate` /
 *   `lunarToSolar` verify that the resulting Gregorian civil date lies inside
 *   `[minSolarYear-01-01 .. maxSolarYear-12-31]` (`OUT_OF_SUPPORTED_RANGE` otherwise).
 * - Pure ES2022 deterministic math: zero JS `Date`, zero system clock/timezone.
 */

import { DEFAULT_ASTRONOMY_PROVIDER } from "../astronomy";
import {
  DEFAULT_CALENDAR_CONFIG,
  SUPPORTED_UTC_OFFSET_MINUTES,
  err,
  ok,
  validateLunarDateShape,
  validateLunarYearRange,
  type AstronomyProvider,
  type CalendarConfig,
  type LunarDate,
  type LunarMonthOption,
  type RangeCoverage,
  type Result,
  type SolarDate,
} from "../domain";
import { jdnToSolar, solarToJdn } from "../solar";
import { getLunarYearMonths } from "./lunar-structure";
import { formatLunarMonthLabelVi } from "./solar-to-lunar";

interface ResolvedLunarDate {
  readonly lunar: Readonly<LunarDate>;
  readonly solarJdn: number;
  readonly solarDate: Readonly<SolarDate>;
}

function getSupportedSolarJdnBounds(
  config: Pick<CalendarConfig, "minSolarYear" | "maxSolarYear">,
): { readonly minSolarJdn: number; readonly maxSolarJdn: number } {
  return {
    minSolarJdn: solarToJdn({ year: config.minSolarYear, month: 1, day: 1 }),
    maxSolarJdn: solarToJdn({ year: config.maxSolarYear, month: 12, day: 31 }),
  };
}

function computeRangeCoverage(
  startJdn: number,
  endJdn: number,
  minSolarJdn: number,
  maxSolarJdn: number,
): RangeCoverage {
  if (startJdn >= minSolarJdn && endJdn <= maxSolarJdn) {
    return "full-in-range";
  }

  if (endJdn < minSolarJdn || startJdn > maxSolarJdn) {
    return "out-of-range";
  }

  return "partial-in-range";
}

function formatIsoSolarForError(solar: SolarDate): string {
  const yyyy = String(solar.year).padStart(4, "0");
  const mm = String(solar.month).padStart(2, "0");
  const dd = String(solar.day).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function resolveValidatedLunarDate(
  lunar: Readonly<LunarDate>,
  provider: AstronomyProvider,
  utcOffsetMinutes: number,
): Result<ResolvedLunarDate> {
  const monthsResult = getLunarYearMonths(lunar.year, provider, utcOffsetMinutes);
  if (!monthsResult.ok) {
    return monthsResult;
  }

  const targetMonth = monthsResult.data.find(
    (record) => record.month === lunar.month && record.isLeapMonth === lunar.isLeapMonth,
  );

  if (targetMonth === undefined) {
    return err(
      "INVALID_LEAP_MONTH",
      `Năm âm lịch ${lunar.year} không có tháng ${lunar.month} nhuận.`,
      "isLeapMonth",
      {
        year: lunar.year,
        month: lunar.month,
        isLeapMonth: lunar.isLeapMonth,
      },
    );
  }

  if (lunar.day > targetMonth.daysInMonth) {
    const monthLabel = formatLunarMonthLabelVi(lunar.month, lunar.isLeapMonth);
    return err(
      "INVALID_LUNAR_DAY",
      `${monthLabel} năm âm lịch ${lunar.year} chỉ có ${targetMonth.daysInMonth} ngày, không tồn tại ngày ${lunar.day}.`,
      "day",
      {
        year: lunar.year,
        month: lunar.month,
        isLeapMonth: lunar.isLeapMonth,
        day: lunar.day,
        daysInMonth: targetMonth.daysInMonth,
      },
    );
  }

  const solarJdn = targetMonth.startJdn + (lunar.day - 1);
  const solarDate = Object.freeze(jdnToSolar(solarJdn));

  return ok({
    lunar,
    solarJdn,
    solarDate,
  });
}

function resolveLunarToSolarInternal(
  input: unknown,
  config: CalendarConfig,
  provider: AstronomyProvider,
): Result<ResolvedLunarDate> {
  // Step 1: Shape validation first (INVALID_DATE / INVALID_LEAP_MONTH / INVALID_LUNAR_DAY)
  const shapeResult = validateLunarDateShape(input);
  if (!shapeResult.ok) {
    return shapeResult;
  }

  const lunar = shapeResult.data;

  // Step 2: Solar-Bounded lunarYear pre-check [minSolarYear - 1 .. maxSolarYear]
  const yearRangeResult = validateLunarYearRange(lunar.year, config);
  if (!yearRangeResult.ok) {
    return yearRangeResult;
  }

  // Step 3: Verify leap month existence, month length (29 vs 30), and compute solar JDN
  const resolvedResult = resolveValidatedLunarDate(lunar, provider, config.utcOffsetMinutes);
  if (!resolvedResult.ok) {
    return resolvedResult;
  }

  // Step 4: Verify resulting Gregorian date falls within [minSolarYear-01-01 .. maxSolarYear-12-31]
  const { minSolarJdn, maxSolarJdn } = getSupportedSolarJdnBounds(config);
  const { solarJdn, solarDate } = resolvedResult.data;

  if (solarJdn < minSolarJdn || solarJdn > maxSolarJdn) {
    return err(
      "OUT_OF_SUPPORTED_RANGE",
      `Ngày âm lịch tương ứng ngày dương ${formatIsoSolarForError(solarDate)}, nằm ngoài phạm vi hỗ trợ (${config.minSolarYear}–${config.maxSolarYear}).`,
      "date",
      {
        year: lunar.year,
        month: lunar.month,
        day: lunar.day,
        isLeapMonth: lunar.isLeapMonth,
        minSolarYear: config.minSolarYear,
        maxSolarYear: config.maxSolarYear,
      },
    );
  }

  return resolvedResult;
}

/**
 * Returns the chronological list of 12 or 13 lunar months belonging to
 * `lunarYear` (`[config.minSolarYear - 1 .. config.maxSolarYear]`), with exact
 * length (`29 | 30`), Vietnamese label (`"Tháng M"` or `"Tháng M nhuận"`),
 * Gregorian start/end dates, and `rangeCoverage` relative to
 * `[config.minSolarYear-01-01 .. config.maxSolarYear-12-31]`.
 */
export function getLunarMonthOptions(
  lunarYear: number,
  config: CalendarConfig = DEFAULT_CALENDAR_CONFIG,
  provider: AstronomyProvider = DEFAULT_ASTRONOMY_PROVIDER,
): Result<readonly Readonly<LunarMonthOption>[]> {
  const validYearResult = validateLunarYearRange(lunarYear, config);
  if (!validYearResult.ok) {
    return validYearResult;
  }

  const monthsResult = getLunarYearMonths(validYearResult.data, provider, config.utcOffsetMinutes);
  if (!monthsResult.ok) {
    return monthsResult;
  }

  const { minSolarJdn, maxSolarJdn } = getSupportedSolarJdnBounds(config);
  const options: Readonly<LunarMonthOption>[] = monthsResult.data.map((record) =>
    Object.freeze({
      lunarYear: record.lunarYear,
      month: record.month,
      isLeapMonth: record.isLeapMonth,
      daysInMonth: record.daysInMonth,
      label: formatLunarMonthLabelVi(record.month, record.isLeapMonth),
      solarStart: Object.freeze(jdnToSolar(record.startJdn)),
      solarEnd: Object.freeze(jdnToSolar(record.endJdn)),
      rangeCoverage: computeRangeCoverage(record.startJdn, record.endJdn, minSolarJdn, maxSolarJdn),
    }),
  );

  return ok(Object.freeze(options));
}

/**
 * Strictly validates a Vietnamese `LunarDate` against shape, leap-month
 * existence, actual month length (`29 | 30`), and Solar-Bounded Range
 * `[config.minSolarYear-01-01 .. config.maxSolarYear-12-31]`.
 */
export function validateLunarDate(
  input: unknown,
  config: CalendarConfig = DEFAULT_CALENDAR_CONFIG,
  provider: AstronomyProvider = DEFAULT_ASTRONOMY_PROVIDER,
): Result<Readonly<LunarDate>> {
  const resolved = resolveLunarToSolarInternal(input, config, provider);
  if (!resolved.ok) {
    return resolved;
  }

  return ok(resolved.data.lunar);
}

/**
 * Converts a validated Vietnamese `LunarDate` to its Gregorian `SolarDate`
 * within `[config.minSolarYear-01-01 .. config.maxSolarYear-12-31]`.
 *
 * Uses the exact same validation pipeline as `validateLunarDate` so error codes
 * and messages are 100% consistent.
 */
export function lunarToSolar(
  input: unknown,
  config: CalendarConfig = DEFAULT_CALENDAR_CONFIG,
  provider: AstronomyProvider = DEFAULT_ASTRONOMY_PROVIDER,
): Result<Readonly<SolarDate>> {
  const resolved = resolveLunarToSolarInternal(input, config, provider);
  if (!resolved.ok) {
    return resolved;
  }

  return ok(resolved.data.solarDate);
}

/**
 * Internal/buffer lunar-to-solar conversion without applying the release solar
 * year bounds `[minSolarYear..maxSolarYear]`. Still enforces strict shape,
 * leap-month existence (`INVALID_LEAP_MONTH`), and month-length (`INVALID_LUNAR_DAY`)
 * validation. Useful for `C06` holiday resolution across lunar/solar year boundaries.
 */
export function lunarToSolarUnbounded(
  input: unknown,
  provider: AstronomyProvider = DEFAULT_ASTRONOMY_PROVIDER,
  utcOffsetMinutes: number = SUPPORTED_UTC_OFFSET_MINUTES,
): Result<Readonly<SolarDate>> {
  const shapeResult = validateLunarDateShape(input);
  if (!shapeResult.ok) {
    return shapeResult;
  }

  const resolved = resolveValidatedLunarDate(shapeResult.data, provider, utcOffsetMinutes);
  if (!resolved.ok) {
    return resolved;
  }

  return ok(resolved.data.solarDate);
}
