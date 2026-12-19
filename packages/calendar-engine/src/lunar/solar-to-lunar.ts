/**
 * Solar-to-Lunar conversion and Vietnamese lunar date formatting for
 * @lich-viet/calendar-engine (S02 / S03 / C04).
 *
 * Invariants:
 * - Strict input validation via `validateSolarDate` (`INVALID_DATE` before
 *   `OUT_OF_SUPPORTED_RANGE`, D-S03-02); never fabricates results outside
 *   `[minSolarYear..maxSolarYear]`.
 * - Leap months are always encoded via `isLeapMonth: boolean` and formatted as
 *   `"Tháng {M} nhuận"` — `month = 13` is strictly forbidden.
 * - Pure ES2022 deterministic math: zero JS `Date`, zero system clock/timezone.
 */

import { DEFAULT_ASTRONOMY_PROVIDER } from "../astronomy";
import {
  DEFAULT_CALENDAR_CONFIG,
  SUPPORTED_UTC_OFFSET_MINUTES,
  err,
  isFiniteInteger,
  ok,
  validateLunarDateShape,
  type AstronomyProvider,
  type CalendarConfig,
  type LunarDate,
  type Result,
  type SolarDate,
} from "../domain";
import { solarToJdn, validateSolarDate, validateSolarDateUnbounded } from "../solar";
import { getSuiStructure, type SuiStructure } from "./lunar-structure";

function findMonthInSui(sui: Readonly<SuiStructure>, jdn: number): Readonly<LunarDate> | null {
  for (const monthRecord of sui.months) {
    if (jdn >= monthRecord.startJdn && jdn <= monthRecord.endJdn) {
      return Object.freeze({
        year: monthRecord.lunarYear,
        month: monthRecord.month,
        day: jdn - monthRecord.startJdn + 1,
        isLeapMonth: monthRecord.isLeapMonth,
      });
    }
  }
  return null;
}

/**
 * Internal/buffer solar-to-lunar conversion without applying the release year
 * bounds `[minSolarYear..maxSolarYear]`. Still enforces strict Gregorian date
 * validation (`INVALID_DATE`). Used internally by C05/C06/C11 for ±2 year
 * astronomical buffer calculations.
 */
export function solarToLunarUnbounded(
  input: unknown,
  provider: AstronomyProvider = DEFAULT_ASTRONOMY_PROVIDER,
  utcOffsetMinutes: number = SUPPORTED_UTC_OFFSET_MINUTES,
): Result<Readonly<LunarDate>> {
  const validSolarResult = validateSolarDateUnbounded(input);
  if (!validSolarResult.ok) {
    return validSolarResult;
  }

  const validSolar: Readonly<SolarDate> = validSolarResult.data;
  const jdn = solarToJdn(validSolar);

  const primarySuiResult = getSuiStructure(validSolar.year, provider, utcOffsetMinutes);
  if (!primarySuiResult.ok) {
    return primarySuiResult;
  }

  const primarySui = primarySuiResult.data;
  const foundInPrimary = findMonthInSui(primarySui, jdn);
  if (foundInPrimary !== null) {
    return ok(foundInPrimary);
  }

  const adjacentSuiYear =
    jdn >= primarySui.nextSuiStartJdn ? validSolar.year + 1 : validSolar.year - 1;
  const adjacentSuiResult = getSuiStructure(adjacentSuiYear, provider, utcOffsetMinutes);
  if (!adjacentSuiResult.ok) {
    return adjacentSuiResult;
  }

  const foundInAdjacent = findMonthInSui(adjacentSuiResult.data, jdn);
  if (foundInAdjacent === null) {
    return err(
      "DATA_UNAVAILABLE",
      "Không tìm thấy tháng âm lịch tương ứng cho ngày dương lịch đã cho.",
      "date",
    );
  }

  return ok(foundInAdjacent);
}

/**
 * Converts a Gregorian civil `SolarDate` within `[config.minSolarYear..config.maxSolarYear]`
 * to its Vietnamese `LunarDate` (`UTC+7`, `Asia/Ho_Chi_Minh`).
 *
 * Validation order (D-S03-02):
 * 1. `INVALID_DATE` (malformed object, non-integer, impossible Gregorian date).
 * 2. `OUT_OF_SUPPORTED_RANGE` (valid Gregorian date outside `[minSolarYear..maxSolarYear]`).
 * Never returns fabricated results outside the configured supported range.
 */
export function solarToLunar(
  input: unknown,
  config: CalendarConfig = DEFAULT_CALENDAR_CONFIG,
  provider: AstronomyProvider = DEFAULT_ASTRONOMY_PROVIDER,
): Result<Readonly<LunarDate>> {
  const validatedSolar = validateSolarDate(input, config);
  if (!validatedSolar.ok) {
    return validatedSolar;
  }

  return solarToLunarUnbounded(validatedSolar.data, provider, config.utcOffsetMinutes);
}

/**
 * Formats a Vietnamese lunar month label (`"Tháng 6"` or `"Tháng 6 nhuận"`).
 * Strictly rejects `month = 13` or invalid month numbers.
 */
export function formatLunarMonthLabelVi(month: number, isLeapMonth: boolean): string {
  if (!isFiniteInteger(month) || month < 1 || month > 12) {
    throw new RangeError("Tháng âm lịch phải là số nguyên từ 1 đến 12 (không được dùng tháng 13).");
  }

  if (typeof isLeapMonth !== "boolean") {
    throw new RangeError("Trường isLeapMonth bắt buộc phải có kiểu boolean.");
  }

  return isLeapMonth ? `Tháng ${month} nhuận` : `Tháng ${month}`;
}

/**
 * Formats a `LunarDate` in canonical Vietnamese prose:
 * - Regular month: `"Ngày 01 Tháng 1 năm 2026"`
 * - Leap month:    `"Ngày 01 Tháng 11 nhuận năm 2033"` (never `"Tháng 13"`)
 *
 * Throws `RangeError` if `lunar` violates `LunarDate` shape invariants.
 */
export function formatLunarDateVi(lunar: LunarDate): string {
  const validated = validateLunarDateShape(lunar);
  if (!validated.ok) {
    throw new RangeError(validated.message);
  }

  const { year, month, day, isLeapMonth } = validated.data;
  const dd = String(day).padStart(2, "0");
  const monthLabel = formatLunarMonthLabelVi(month, isLeapMonth);
  return `Ngày ${dd} ${monthLabel} năm ${year}`;
}
