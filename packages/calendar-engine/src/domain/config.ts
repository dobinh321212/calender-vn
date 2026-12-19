/**
 * Immutable CalendarConfig defaults and strict factory (S02 / S03 / C01).
 *
 * Target MVP solar range is 1901–2100 (ADR-006 Option A).
 * `verifiedSolarRange` MUST remain `null` until independent 3-layer
 * verification passes in C03–C05 & Q01.
 */

import { err, ok, type Result } from "./errors";
import type { CalendarConfig, SupportedYearRange } from "./types";

export const SUPPORTED_TIMEZONE = "Asia/Ho_Chi_Minh" as const;
export const SUPPORTED_UTC_OFFSET_MINUTES = 420 as const;
export const DEFAULT_WEEK_STARTS_ON = 1 as const;
export const DEFAULT_MIN_SOLAR_YEAR = 1901 as const;
export const DEFAULT_MAX_SOLAR_YEAR = 2100 as const;
export const ASTRONOMICAL_BUFFER_YEARS = 2 as const;
export const ENGINE_VERSION = "0.1.0" as const;
export const DEFAULT_RULES_VERSION = "v2026.1" as const;

const MIN_CONFIGURABLE_YEAR = 1;
const MAX_CONFIGURABLE_YEAR = 9999;

export const DEFAULT_CALENDAR_CONFIG: Readonly<CalendarConfig> = Object.freeze({
  timezone: SUPPORTED_TIMEZONE,
  utcOffsetMinutes: SUPPORTED_UTC_OFFSET_MINUTES,
  weekStartsOn: DEFAULT_WEEK_STARTS_ON,
  minSolarYear: DEFAULT_MIN_SOLAR_YEAR,
  maxSolarYear: DEFAULT_MAX_SOLAR_YEAR,
  astronomicalBufferYears: ASTRONOMICAL_BUFFER_YEARS,
  verifiedSolarRange: null,
  engineVersion: ENGINE_VERSION,
  rulesVersion: DEFAULT_RULES_VERSION,
});

export interface CalendarConfigOverrides {
  readonly timezone?: string;
  readonly utcOffsetMinutes?: number;
  readonly weekStartsOn?: number;
  readonly minSolarYear?: number;
  readonly maxSolarYear?: number;
  readonly astronomicalBufferYears?: number;
  readonly verifiedSolarRange?: SupportedYearRange | null;
  readonly engineVersion?: string;
  readonly rulesVersion?: string;
}

function isValidConfigurableYear(value: unknown): value is number {
  return (
    Number.isSafeInteger(value) &&
    (value as number) >= MIN_CONFIGURABLE_YEAR &&
    (value as number) <= MAX_CONFIGURABLE_YEAR
  );
}

export function createCalendarConfig(
  overrides?: CalendarConfigOverrides,
): Result<Readonly<CalendarConfig>> {
  if (overrides === undefined) {
    return ok(DEFAULT_CALENDAR_CONFIG);
  }

  if (typeof overrides !== "object" || overrides === null || Array.isArray(overrides)) {
    return err("INVALID_DATE", "Cấu hình lịch phải là một đối tượng hợp lệ.");
  }

  if (overrides.timezone !== undefined && overrides.timezone !== SUPPORTED_TIMEZONE) {
    return err(
      "INVALID_DATE",
      "Múi giờ không được hỗ trợ; Lịch Việt chỉ chấp nhận Asia/Ho_Chi_Minh (UTC+7).",
    );
  }

  if (
    overrides.utcOffsetMinutes !== undefined &&
    overrides.utcOffsetMinutes !== SUPPORTED_UTC_OFFSET_MINUTES
  ) {
    return err("INVALID_DATE", "Độ lệch múi giờ phải cố định là 420 phút (UTC+7).");
  }

  if (overrides.weekStartsOn !== undefined && overrides.weekStartsOn !== DEFAULT_WEEK_STARTS_ON) {
    return err("INVALID_DATE", "Tuần Lịch Việt phải bắt đầu từ Thứ Hai (weekStartsOn = 1).");
  }

  if (
    overrides.astronomicalBufferYears !== undefined &&
    overrides.astronomicalBufferYears !== ASTRONOMICAL_BUFFER_YEARS
  ) {
    return err("INVALID_DATE", "Vùng đệm thiên văn nội bộ phải cố định là 2 năm.");
  }

  const minSolarYear = overrides.minSolarYear ?? DEFAULT_CALENDAR_CONFIG.minSolarYear;
  const maxSolarYear = overrides.maxSolarYear ?? DEFAULT_CALENDAR_CONFIG.maxSolarYear;

  if (!isValidConfigurableYear(minSolarYear)) {
    return err(
      "INVALID_DATE",
      "minSolarYear phải là số nguyên dương hợp lệ trong khoảng 1–9999.",
      "range",
    );
  }

  if (!isValidConfigurableYear(maxSolarYear)) {
    return err(
      "INVALID_DATE",
      "maxSolarYear phải là số nguyên dương hợp lệ trong khoảng 1–9999.",
      "range",
    );
  }

  if (minSolarYear > maxSolarYear) {
    return err("INVALID_DATE", "minSolarYear không được lớn hơn maxSolarYear.", "range", {
      minSolarYear,
      maxSolarYear,
    });
  }

  let verifiedSolarRange: SupportedYearRange | null = null;
  if (overrides.verifiedSolarRange !== undefined && overrides.verifiedSolarRange !== null) {
    const candidate = overrides.verifiedSolarRange as unknown;
    if (typeof candidate !== "object" || candidate === null || Array.isArray(candidate)) {
      return err("INVALID_DATE", "verifiedSolarRange phải là đối tượng hợp lệ hoặc null.", "range");
    }

    const { minSolarYear: verifiedMin, maxSolarYear: verifiedMax } = candidate as Record<
      string,
      unknown
    >;

    if (!isValidConfigurableYear(verifiedMin) || !isValidConfigurableYear(verifiedMax)) {
      return err(
        "INVALID_DATE",
        "verifiedSolarRange phải chứa minSolarYear và maxSolarYear là số nguyên hợp lệ.",
        "range",
      );
    }

    if (verifiedMin > verifiedMax) {
      return err(
        "INVALID_DATE",
        "verifiedSolarRange.minSolarYear không được lớn hơn verifiedSolarRange.maxSolarYear.",
        "range",
      );
    }

    if (verifiedMin < minSolarYear || verifiedMax > maxSolarYear) {
      return err(
        "OUT_OF_SUPPORTED_RANGE",
        "verifiedSolarRange phải nằm trọn trong phạm vi [minSolarYear..maxSolarYear].",
        "range",
        { verifiedMin, verifiedMax, minSolarYear, maxSolarYear },
      );
    }

    verifiedSolarRange = Object.freeze({
      minSolarYear: verifiedMin,
      maxSolarYear: verifiedMax,
    });
  }

  const engineVersion = overrides.engineVersion ?? DEFAULT_CALENDAR_CONFIG.engineVersion;
  if (typeof engineVersion !== "string" || engineVersion.trim().length === 0) {
    return err("INVALID_DATE", "engineVersion phải là chuỗi không rỗng.");
  }

  const rulesVersion = overrides.rulesVersion ?? DEFAULT_CALENDAR_CONFIG.rulesVersion;
  if (typeof rulesVersion !== "string" || rulesVersion.trim().length === 0) {
    return err("INVALID_DATE", "rulesVersion phải là chuỗi không rỗng.");
  }

  return ok(
    Object.freeze({
      timezone: SUPPORTED_TIMEZONE,
      utcOffsetMinutes: SUPPORTED_UTC_OFFSET_MINUTES,
      weekStartsOn: DEFAULT_WEEK_STARTS_ON,
      minSolarYear,
      maxSolarYear,
      astronomicalBufferYears: ASTRONOMICAL_BUFFER_YEARS,
      verifiedSolarRange,
      engineVersion: engineVersion.trim(),
      rulesVersion: rulesVersion.trim(),
    }),
  );
}
