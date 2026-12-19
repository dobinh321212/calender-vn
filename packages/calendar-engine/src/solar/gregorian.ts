/**
 * Pure Gregorian civil-date arithmetic, JDN conversion, strict validation,
 * weekday calculation, and ISO/Vietnamese formatting for
 * @lich-viet/calendar-engine (S02 / S03 / C02).
 *
 * Invariants:
 * - Pure ES2022 integer math only: zero JS `Date`, zero system clock/timezone,
 *   zero framework/DB/DOM/Node dependencies.
 * - Strict non-normalizing validation: invalid dates (e.g. 2026-02-31,
 *   1900-02-29, 2026-04-31) are rejected with `INVALID_DATE` before checking
 *   supported year bounds (`OUT_OF_SUPPORTED_RANGE`, D-S03-02).
 * - Proleptic Gregorian JDN epochs: 2000-01-01 = 2451545, 1970-01-01 = 2440588.
 * - ISO weekday convention (A01): Monday = 1 .. Sunday = 7.
 */

import {
  DEFAULT_CALENDAR_CONFIG,
  err,
  isFiniteInteger,
  ok,
  validateSolarDateShape,
  validateSolarYearRange,
  type CalendarConfig,
  type Result,
  type SolarDate,
  type Weekday,
} from "../domain";

export type SolarMonthDays = 28 | 29 | 30 | 31;
export type SolarRangeConfig = Pick<CalendarConfig, "minSolarYear" | "maxSolarYear">;

/** Astronomical JDN reference epoch for 2000-01-01 (Gregorian civil date). */
export const JDN_EPOCH_2000_01_01 = 2451545 as const;

/** Astronomical JDN reference epoch for 1970-01-01 (Gregorian civil date). */
export const JDN_EPOCH_1970_01_01 = 2440588 as const;

/** Canonical Vietnamese weekday labels indexed by ISO Weekday (1 = Monday .. 7 = Sunday). */
export const WEEKDAY_LABELS_VI: Readonly<Record<Weekday, string>> = Object.freeze({
  1: "Thứ Hai",
  2: "Thứ Ba",
  3: "Thứ Tư",
  4: "Thứ Năm",
  5: "Thứ Sáu",
  6: "Thứ Bảy",
  7: "Chủ Nhật",
});

const ISO_SOLAR_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MIN_FOUR_DIGIT_YEAR = 0;
const MAX_FOUR_DIGIT_YEAR = 9999;

/**
 * Returns true if `year` is a leap year in the proleptic Gregorian calendar:
 * divisible by 400, or divisible by 4 and not by 100.
 * Returns false for non-finite or non-integer inputs.
 */
export function isLeapSolarYear(year: number): boolean {
  if (!isFiniteInteger(year)) {
    return false;
  }

  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function getDaysInValidSolarMonth(year: number, month: number): SolarMonthDays {
  switch (month) {
    case 2:
      return isLeapSolarYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

/**
 * Returns the exact number of civil days (28, 29, 30, or 31) in a Gregorian
 * `(year, month)` pair, or `null` if `year` is not a finite integer or `month`
 * is not an integer in 1..12.
 */
export function getDaysInSolarMonth(year: number, month: number): SolarMonthDays | null {
  if (!isFiniteInteger(year) || !isFiniteInteger(month) || month < 1 || month > 12) {
    return null;
  }

  return getDaysInValidSolarMonth(year, month);
}

/**
 * Strictly validates that `input` is an existing Gregorian civil date without
 * applying supported release year bounds. Useful for internal astronomical
 * buffer calculations (`±2` years around `[minSolarYear..maxSolarYear]`).
 * Never normalizes invalid dates.
 */
export function validateSolarDateUnbounded(input: unknown): Result<Readonly<SolarDate>> {
  const shapeResult = validateSolarDateShape(input);
  if (!shapeResult.ok) {
    return shapeResult;
  }

  const { year, month, day } = shapeResult.data;
  const maxDays = getDaysInValidSolarMonth(year, month);

  if (day > maxDays) {
    return err(
      "INVALID_DATE",
      `Tháng ${month} năm ${year} chỉ có ${maxDays} ngày, không tồn tại ngày ${day}.`,
      "day",
      { year, month, day, maxDays },
    );
  }

  return shapeResult;
}

/**
 * Strictly validates a Gregorian civil date and enforces the configured
 * supported solar year range `[minSolarYear..maxSolarYear]`.
 *
 * Error precedence (D-S03-02): `INVALID_DATE` is always checked before
 * `OUT_OF_SUPPORTED_RANGE` (e.g. `1800-02-31` -> `INVALID_DATE`, whereas
 * `1800-01-01` -> `OUT_OF_SUPPORTED_RANGE`). Never normalizes invalid dates.
 */
export function validateSolarDate(
  input: unknown,
  config: SolarRangeConfig = DEFAULT_CALENDAR_CONFIG,
): Result<Readonly<SolarDate>> {
  const unboundedResult = validateSolarDateUnbounded(input);
  if (!unboundedResult.ok) {
    return unboundedResult;
  }

  const rangeResult = validateSolarYearRange(unboundedResult.data.year, config);
  if (!rangeResult.ok) {
    return rangeResult;
  }

  return unboundedResult;
}

function solarToJdnUnchecked(date: Readonly<SolarDate>): number {
  const a = Math.floor((14 - date.month) / 12);
  const y = date.year + 4800 - a;
  const m = date.month + 12 * a - 3;

  return (
    date.day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/**
 * Converts a valid proleptic Gregorian civil date to its integer Julian Day
 * Number (JDN) using exact integer arithmetic (Richards / Fliegel–Van Flandern).
 * Throws `RangeError` if `date` is not a valid Gregorian civil date.
 */
export function solarToJdn(date: SolarDate): number {
  const validated = validateSolarDateUnbounded(date);
  if (!validated.ok) {
    throw new RangeError(validated.message);
  }

  return solarToJdnUnchecked(validated.data);
}

/**
 * Converts an integer Julian Day Number (JDN) back to a frozen proleptic
 * Gregorian civil date `{ year, month, day }`.
 * Throws `RangeError` if `jdn` is not a finite safe integer.
 */
export function jdnToSolar(jdn: number): Readonly<SolarDate> {
  if (!isFiniteInteger(jdn)) {
    throw new RangeError("Chỉ số JDN phải là số nguyên hữu hạn.");
  }

  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);

  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);

  return Object.freeze({ year, month, day });
}

function weekdayFromJdn(jdn: number): Weekday {
  return ((((jdn % 7) + 7) % 7) + 1) as Weekday;
}

/**
 * Computes ISO weekday (`1 = Monday .. 7 = Sunday`) for any valid proleptic
 * Gregorian civil date without range bounds.
 * Throws `RangeError` if `date` is not a valid Gregorian civil date.
 */
export function getSolarWeekdayUnbounded(date: SolarDate): Weekday {
  return weekdayFromJdn(solarToJdn(date));
}

/**
 * Strictly validates `date` within `config` range and returns its ISO weekday
 * (`1 = Monday .. 7 = Sunday`).
 */
export function getSolarWeekday(
  date: SolarDate,
  config: SolarRangeConfig = DEFAULT_CALENDAR_CONFIG,
): Result<Weekday> {
  const validated = validateSolarDate(date, config);
  if (!validated.ok) {
    return validated;
  }

  return ok(weekdayFromJdn(solarToJdnUnchecked(validated.data)));
}

/**
 * Compares two valid Gregorian civil dates chronologically.
 * Returns `-1` if `a < b`, `0` if `a === b`, or `1` if `a > b`.
 * Throws `RangeError` if either date is invalid.
 */
export function compareSolarDates(a: SolarDate, b: SolarDate): -1 | 0 | 1 {
  const validA = validateSolarDateUnbounded(a);
  if (!validA.ok) {
    throw new RangeError(validA.message);
  }

  const validB = validateSolarDateUnbounded(b);
  if (!validB.ok) {
    throw new RangeError(validB.message);
  }

  if (validA.data.year !== validB.data.year) {
    return validA.data.year < validB.data.year ? -1 : 1;
  }

  if (validA.data.month !== validB.data.month) {
    return validA.data.month < validB.data.month ? -1 : 1;
  }

  if (validA.data.day !== validB.data.day) {
    return validA.data.day < validB.data.day ? -1 : 1;
  }

  return 0;
}

/**
 * Returns the exact civil day difference `a - b` computed via integer JDN.
 * Strictly validates both dates (unbounded Gregorian) and returns `INVALID_DATE`
 * if either date is invalid.
 */
export function diffSolarDays(a: SolarDate, b: SolarDate): Result<number> {
  const validA = validateSolarDateUnbounded(a);
  if (!validA.ok) {
    return validA;
  }

  const validB = validateSolarDateUnbounded(b);
  if (!validB.ok) {
    return validB;
  }

  return ok(solarToJdnUnchecked(validA.data) - solarToJdnUnchecked(validB.data));
}

/**
 * Adds `deltaDays` (positive, zero, or negative finite integer) to a valid
 * civil date via JDN arithmetic and enforces the configured supported year
 * range `[minSolarYear..maxSolarYear]` on both input and output dates.
 */
export function addSolarDays(
  date: SolarDate,
  deltaDays: number,
  config: SolarRangeConfig = DEFAULT_CALENDAR_CONFIG,
): Result<Readonly<SolarDate>> {
  const validated = validateSolarDate(date, config);
  if (!validated.ok) {
    return validated;
  }

  if (!isFiniteInteger(deltaDays)) {
    return err("INVALID_DATE", "Số ngày cộng/trừ phải là số nguyên hữu hạn.", "day");
  }

  const targetJdn = solarToJdnUnchecked(validated.data) + deltaDays;
  if (!isFiniteInteger(targetJdn)) {
    return err(
      "OUT_OF_SUPPORTED_RANGE",
      `Ngày kết quả vượt quá phạm vi năm hỗ trợ (${config.minSolarYear}–${config.maxSolarYear}).`,
      "range",
      { minSolarYear: config.minSolarYear, maxSolarYear: config.maxSolarYear },
    );
  }

  const targetDate = jdnToSolar(targetJdn);
  const rangeResult = validateSolarYearRange(targetDate.year, config);
  if (!rangeResult.ok) {
    return rangeResult;
  }

  return ok(targetDate);
}

function validateFourDigitSolarDate(date: SolarDate): Readonly<SolarDate> {
  const validated = validateSolarDateUnbounded(date);
  if (!validated.ok) {
    throw new RangeError(validated.message);
  }

  if (validated.data.year < MIN_FOUR_DIGIT_YEAR || validated.data.year > MAX_FOUR_DIGIT_YEAR) {
    throw new RangeError(
      `Năm dương lịch ${validated.data.year} phải nằm trong khoảng 0000–9999 để định dạng 4 chữ số.`,
    );
  }

  return validated.data;
}

/**
 * Formats a valid Gregorian civil date as strict ISO-8601 `YYYY-MM-DD`
 * (zero-padded 4-2-2). Throws `RangeError` if `date` is invalid or year is
 * outside 0..9999.
 */
export function formatSolarDateIso(date: SolarDate): string {
  const { year, month, day } = validateFourDigitSolarDate(date);
  const yyyy = String(year).padStart(4, "0");
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Strictly parses an ISO-8601 civil date string matching `/^\d{4}-\d{2}-\d{2}$/`
 * and validates both Gregorian calendar existence (`INVALID_DATE`) and
 * configured supported range (`OUT_OF_SUPPORTED_RANGE`).
 */
export function parseSolarDateIso(
  iso: string,
  config: SolarRangeConfig = DEFAULT_CALENDAR_CONFIG,
): Result<Readonly<SolarDate>> {
  if (typeof iso !== "string") {
    return err("INVALID_DATE", "Chuỗi ngày dương lịch phải đúng định dạng YYYY-MM-DD.", "date");
  }

  const match = ISO_SOLAR_DATE_REGEX.exec(iso);
  if (match === null) {
    return err("INVALID_DATE", "Chuỗi ngày dương lịch phải đúng định dạng YYYY-MM-DD.", "date");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  return validateSolarDate({ year, month, day }, config);
}

/**
 * Formats a valid Gregorian civil date in standard Vietnamese numeric format
 * `DD/MM/YYYY` (e.g. `"16/02/2026"`). Throws `RangeError` if `date` is invalid
 * or year is outside 0..9999.
 */
export function formatSolarDateVi(date: SolarDate): string {
  const { year, month, day } = validateFourDigitSolarDate(date);
  const dd = String(day).padStart(2, "0");
  const mm = String(month).padStart(2, "0");
  const yyyy = String(year).padStart(4, "0");
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Returns the canonical Vietnamese weekday label (`"Thứ Hai"` .. `"Chủ Nhật"`)
 * for an ISO weekday `1..7`. Throws `RangeError` if `weekday` is invalid.
 */
export function getWeekdayLabelVi(weekday: Weekday): string {
  if (!isFiniteInteger(weekday) || weekday < 1 || weekday > 7) {
    throw new RangeError("Thứ trong tuần phải là số nguyên từ 1 (Thứ Hai) đến 7 (Chủ Nhật).");
  }

  return WEEKDAY_LABELS_VI[weekday as Weekday];
}
