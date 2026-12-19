/**
 * Strict ISO route parameter parsers, query validators, and canonical URL builders
 * for Lịch Việt Web routes (`S11` §5.1, `S12` §2–§3, `DEF-G02-05`).
 *
 * Pure TypeScript only: zero imports from `@lich-viet/calendar-engine` or
 * `src/server/**` (enforced by `eslint.config.mjs` Boundary Rule 2).
 * Never silently normalizes invalid dates (e.g. `2026-02-29` or `2026-02-30`).
 */

import type { CivilSolarDate } from "./clock";

export interface SolarYearBounds {
  readonly minSolarYear: number;
  readonly maxSolarYear: number;
}

export const DEFAULT_SOLAR_YEAR_BOUNDS: Readonly<SolarYearBounds> = Object.freeze({
  minSolarYear: 1901,
  maxSolarYear: 2100,
});

export type RouteParseFailureReason = "malformed" | "invalid-date" | "out-of-range";

export type IsoDayParseResult =
  | {
      readonly ok: true;
      readonly date: CivilSolarDate;
      readonly canonicalPath: string;
    }
  | {
      readonly ok: false;
      readonly reason: RouteParseFailureReason;
      readonly message: string;
      readonly canonicalInput?: string;
    };

export type MonthRouteParseResult =
  | {
      readonly ok: true;
      readonly year: number;
      readonly month: number;
      readonly needsCanonicalPadding: boolean;
      readonly canonicalPath: string;
    }
  | {
      readonly ok: false;
      readonly reason: RouteParseFailureReason;
      readonly message: string;
      readonly canonicalInput?: string;
    };

export type YearRouteParseResult =
  | {
      readonly ok: true;
      readonly year: number;
      readonly canonicalPath: string;
    }
  | {
      readonly ok: false;
      readonly reason: Exclude<RouteParseFailureReason, "invalid-date">;
      readonly message: string;
      readonly canonicalInput?: string;
    };

export type MonthDayQueryParseResult =
  | {
      readonly status: "missing";
      readonly day: null;
      readonly invalidDayQuery: false;
      readonly needsCanonicalPadding: false;
    }
  | {
      readonly status: "valid";
      readonly day: number;
      readonly canonicalDay: string;
      readonly invalidDayQuery: false;
      readonly needsCanonicalPadding: boolean;
    }
  | {
      readonly status: "invalid";
      readonly day: null;
      readonly invalidDayQuery: true;
      readonly reason: "invalid-day-query" | "invalid-month";
      readonly message: string;
    };

const STRICT_ISO_DAY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const STRICT_FOUR_DIGIT_YEAR_REGEX = /^(\d{4})$/;
const MONTH_PARAM_REGEX = /^(\d{1,2})$/;
const QUERY_DAY_REGEX = /^(\d{1,2})$/;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function pad4(value: number): string {
  return String(value).padStart(4, "0");
}

function assertValidRange(range: SolarYearBounds): SolarYearBounds {
  if (
    !Number.isSafeInteger(range.minSolarYear) ||
    !Number.isSafeInteger(range.maxSolarYear) ||
    range.minSolarYear < 1 ||
    range.maxSolarYear > 9999 ||
    range.minSolarYear > range.maxSolarYear
  ) {
    throw new RangeError("Phạm vi năm dương lịch hỗ trợ không hợp lệ.");
  }
  return range;
}

/**
 * Returns `true` if `year` is a leap year in the proleptic Gregorian calendar.
 */
export function isGregorianLeapYear(year: number): boolean {
  if (!Number.isSafeInteger(year)) {
    return false;
  }
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns the exact number of days in `(year, month)` on the Gregorian calendar,
 * or `null` if `year` is not a safe integer or `month` is outside `1..12`.
 */
export function getGregorianDaysInMonth(year: number, month: number): 28 | 29 | 30 | 31 | null {
  if (!Number.isSafeInteger(year) || !Number.isSafeInteger(month) || month < 1 || month > 12) {
    return null;
  }

  switch (month) {
    case 2:
      return isGregorianLeapYear(year) ? 29 : 28;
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
 * Strictly parses `/lich-ngay/[date]` matching `^\d{4}-\d{2}-\d{2}$`.
 * Rejects unpadded inputs (`malformed`), impossible Gregorian dates like
 * `2026-02-29` / `1900-02-29` / `2026-02-30` (`invalid-date`), and out-of-range
 * years (`out-of-range`), without ever normalizing invalid dates.
 */
export function parseIsoDayRouteParam(
  raw: string,
  range: SolarYearBounds = DEFAULT_SOLAR_YEAR_BOUNDS,
): IsoDayParseResult {
  const bounds = assertValidRange(range);

  if (typeof raw !== "string") {
    return {
      ok: false,
      reason: "malformed",
      message: "Đường dẫn ngày phải có định dạng YYYY-MM-DD.",
    };
  }

  const match = STRICT_ISO_DAY_REGEX.exec(raw);
  if (match === null) {
    return {
      ok: false,
      reason: "malformed",
      message: "Đường dẫn ngày phải đúng định dạng 4-2-2 (YYYY-MM-DD).",
    };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const maxDays = getGregorianDaysInMonth(year, month);
  if (maxDays === null || day < 1 || day > maxDays) {
    return {
      ok: false,
      reason: "invalid-date",
      message: "Ngày dương lịch không tồn tại trên lịch Gregorian.",
    };
  }

  if (year < bounds.minSolarYear || year > bounds.maxSolarYear) {
    return {
      ok: false,
      reason: "out-of-range",
      message: `Ngày nằm ngoài phạm vi hỗ trợ (${bounds.minSolarYear}–${bounds.maxSolarYear}).`,
      canonicalInput: `${pad4(year)}-${pad2(month)}-${pad2(day)}`,
    };
  }

  const date: CivilSolarDate = Object.freeze({ year, month, day });
  return {
    ok: true,
    date,
    canonicalPath: buildDayPath(date),
  };
}

/**
 * Strictly parses `/lich-thang/[year]/[month]`.
 * Allows 1-digit months `"1".."9"` with `needsCanonicalPadding: true` so the
 * route handler can issue a `308` redirect to `/lich-thang/YYYY/0M` (`S12`).
 */
export function parseMonthRouteParams(
  rawYear: string,
  rawMonth: string,
  range: SolarYearBounds = DEFAULT_SOLAR_YEAR_BOUNDS,
): MonthRouteParseResult {
  const bounds = assertValidRange(range);

  if (typeof rawYear !== "string" || typeof rawMonth !== "string") {
    return {
      ok: false,
      reason: "malformed",
      message: "Đường dẫn năm/tháng không đúng định dạng.",
    };
  }

  const yearMatch = STRICT_FOUR_DIGIT_YEAR_REGEX.exec(rawYear);
  const monthMatch = MONTH_PARAM_REGEX.exec(rawMonth);
  if (yearMatch === null || monthMatch === null) {
    return {
      ok: false,
      reason: "malformed",
      message: "Đường dẫn tháng phải có dạng /lich-thang/YYYY/MM.",
    };
  }

  const year = Number(yearMatch[1]);
  const month = Number(monthMatch[1]);

  if (month < 1 || month > 12) {
    return {
      ok: false,
      reason: "invalid-date",
      message: "Tháng dương lịch phải nằm trong khoảng 01–12.",
    };
  }

  if (year < bounds.minSolarYear || year > bounds.maxSolarYear) {
    return {
      ok: false,
      reason: "out-of-range",
      message: `Năm nằm ngoài phạm vi hỗ trợ (${bounds.minSolarYear}–${bounds.maxSolarYear}).`,
      canonicalInput: `${pad4(year)}/${pad2(month)}`,
    };
  }

  const needsCanonicalPadding = rawMonth.length === 1;
  return {
    ok: true,
    year,
    month,
    needsCanonicalPadding,
    canonicalPath: buildMonthPath(year, month),
  };
}

/**
 * Strictly parses `/lich-nam/[year]` and `/ngay-le/[year]` matching `^\d{4}$`.
 */
export function parseYearRouteParam(
  rawYear: string,
  range: SolarYearBounds = DEFAULT_SOLAR_YEAR_BOUNDS,
): YearRouteParseResult {
  const bounds = assertValidRange(range);

  if (typeof rawYear !== "string") {
    return {
      ok: false,
      reason: "malformed",
      message: "Năm dương lịch phải gồm đúng 4 chữ số.",
    };
  }

  const match = STRICT_FOUR_DIGIT_YEAR_REGEX.exec(rawYear);
  if (match === null) {
    return {
      ok: false,
      reason: "malformed",
      message: "Năm dương lịch phải gồm đúng 4 chữ số (YYYY).",
    };
  }

  const year = Number(match[1]);
  if (year < bounds.minSolarYear || year > bounds.maxSolarYear) {
    return {
      ok: false,
      reason: "out-of-range",
      message: `Năm nằm ngoài phạm vi hỗ trợ (${bounds.minSolarYear}–${bounds.maxSolarYear}).`,
      canonicalInput: pad4(year),
    };
  }

  return {
    ok: true,
    year,
    canonicalPath: buildYearPath(year),
  };
}

/**
 * Parses `?day=DD` query parameter on `SCR-03` (`/lich-thang/YYYY/MM`) per `S12` §3.3 & `DEF-G02-05`.
 * Never crashes or clamps invalid days (e.g. `?day=31` in a 30-day month returns `invalidDayQuery: true`).
 */
export function parseMonthDayQueryParam(
  rawDay: unknown,
  year: number,
  month: number,
): MonthDayQueryParseResult {
  const maxDays = getGregorianDaysInMonth(year, month);
  if (maxDays === null) {
    return {
      status: "invalid",
      day: null,
      invalidDayQuery: true,
      reason: "invalid-month",
      message: "Tháng hoặc năm dương lịch không hợp lệ.",
    };
  }

  if (rawDay === undefined) {
    return {
      status: "missing",
      day: null,
      invalidDayQuery: false,
      needsCanonicalPadding: false,
    };
  }

  if (typeof rawDay !== "string") {
    return {
      status: "invalid",
      day: null,
      invalidDayQuery: true,
      reason: "invalid-day-query",
      message: "Tham số ngày trên liên kết không hợp lệ; đang hiển thị ngày mặc định.",
    };
  }

  const match = QUERY_DAY_REGEX.exec(rawDay);
  if (match === null) {
    return {
      status: "invalid",
      day: null,
      invalidDayQuery: true,
      reason: "invalid-day-query",
      message: "Tham số ngày trên liên kết không hợp lệ; đang hiển thị ngày mặc định.",
    };
  }

  const day = Number(match[1]);
  if (day < 1 || day > maxDays) {
    return {
      status: "invalid",
      day: null,
      invalidDayQuery: true,
      reason: "invalid-day-query",
      message: "Ngày trên liên kết không tồn tại trong tháng này; đang hiển thị ngày mặc định.",
    };
  }

  const canonicalDay = pad2(day);
  return {
    status: "valid",
    day,
    canonicalDay,
    invalidDayQuery: false,
    needsCanonicalPadding: rawDay !== canonicalDay,
  };
}

/**
 * Builds canonical relative path `/lich-ngay/YYYY-MM-DD` (no hardcoded domain).
 */
export function buildDayPath(date: CivilSolarDate): string {
  const maxDays = getGregorianDaysInMonth(date.year, date.month);
  if (
    maxDays === null ||
    date.year < 1 ||
    date.year > 9999 ||
    !Number.isSafeInteger(date.day) ||
    date.day < 1 ||
    date.day > maxDays
  ) {
    throw new RangeError("Ngày dương lịch không hợp lệ để tạo đường dẫn /lich-ngay.");
  }

  return `/lich-ngay/${pad4(date.year)}-${pad2(date.month)}-${pad2(date.day)}`;
}

/**
 * Builds canonical relative path `/lich-thang/YYYY/MM` (with optional `?day=DD`).
 */
export function buildMonthPath(year: number, month: number, day?: number | null): string {
  const maxDays = getGregorianDaysInMonth(year, month);
  if (maxDays === null || year < 1 || year > 9999) {
    throw new RangeError("Năm/tháng dương lịch không hợp lệ để tạo đường dẫn /lich-thang.");
  }

  const basePath = `/lich-thang/${pad4(year)}/${pad2(month)}`;
  if (day === undefined || day === null) {
    return basePath;
  }

  if (!Number.isSafeInteger(day) || day < 1 || day > maxDays) {
    throw new RangeError("Ngày dương lịch không hợp lệ cho tham số ?day trên /lich-thang.");
  }

  return `${basePath}?day=${pad2(day)}`;
}

/**
 * Builds canonical relative path `/lich-nam/YYYY` (no hardcoded domain).
 */
export function buildYearPath(year: number): string {
  if (!Number.isSafeInteger(year) || year < 1 || year > 9999) {
    throw new RangeError("Năm dương lịch không hợp lệ để tạo đường dẫn /lich-nam.");
  }
  return `/lich-nam/${pad4(year)}`;
}

/**
 * Builds canonical relative path `/ngay-le` or `/ngay-le/YYYY` (with optional `?category=...`).
 */
export function buildHolidaysPath(year?: number | null, category?: string | null): string {
  let basePath = "/ngay-le";
  if (year !== undefined && year !== null) {
    if (!Number.isSafeInteger(year) || year < 1 || year > 9999) {
      throw new RangeError("Năm dương lịch không hợp lệ để tạo đường dẫn /ngay-le.");
    }
    basePath = `/ngay-le/${pad4(year)}`;
  }

  const normalizedCategory = typeof category === "string" ? category.trim() : "";
  if (normalizedCategory.length > 0) {
    return `${basePath}?category=${encodeURIComponent(normalizedCategory)}`;
  }

  return basePath;
}
