/**
 * Strict shape, bounds, and cultural provenance validators (S02 / S03 / S04 / C01).
 *
 * No silent normalization: invalid dates, floats, NaN/Infinity, missing
 * `isLeapMonth`, or `month = 13` are always rejected with explicit error codes.
 */

import { DEFAULT_CALENDAR_CONFIG } from "./config";
import { err, ok, type Result } from "./errors";
import type { CalendarConfig, CulturalInfo, LunarDate, SolarDate } from "./types";

export const DEFAULT_CULTURAL_UNAVAILABLE_REASON =
  "Quy tắc hoặc nguồn dữ liệu mục này chưa được phê duyệt công bố trong phiên bản hiện tại." as const;

export function isFiniteInteger(value: unknown): value is number {
  return Number.isSafeInteger(value);
}

export function validateSolarDateShape(input: unknown): Result<SolarDate> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return err("INVALID_DATE", "Ngày dương lịch phải là một đối tượng hợp lệ.", "date");
  }

  const record = input as Record<string, unknown>;
  const { year, month, day } = record;

  if (!isFiniteInteger(year)) {
    return err("INVALID_DATE", "Năm dương lịch phải là số nguyên hợp lệ.", "year");
  }

  if (!isFiniteInteger(month)) {
    return err("INVALID_DATE", "Tháng dương lịch phải là số nguyên từ 1 đến 12.", "month");
  }

  if (month < 1 || month > 12) {
    return err("INVALID_DATE", "Tháng dương lịch phải nằm trong khoảng từ 1 đến 12.", "month", {
      month,
    });
  }

  if (!isFiniteInteger(day)) {
    return err("INVALID_DATE", "Ngày dương lịch phải là số nguyên từ 1 đến 31.", "day");
  }

  if (day < 1 || day > 31) {
    return err("INVALID_DATE", "Ngày dương lịch phải nằm trong khoảng từ 1 đến 31.", "day", {
      day,
    });
  }

  return ok(Object.freeze({ year, month, day }));
}

export function validateSolarYearRange(
  year: number,
  config: Pick<CalendarConfig, "minSolarYear" | "maxSolarYear"> = DEFAULT_CALENDAR_CONFIG,
): Result<number> {
  if (!isFiniteInteger(year)) {
    return err("INVALID_DATE", "Năm dương lịch phải là số nguyên hợp lệ.", "year");
  }

  if (year < config.minSolarYear || year > config.maxSolarYear) {
    return err(
      "OUT_OF_SUPPORTED_RANGE",
      `Năm dương lịch ${year} nằm ngoài phạm vi hỗ trợ (${config.minSolarYear}–${config.maxSolarYear}).`,
      "year",
      {
        year,
        minSolarYear: config.minSolarYear,
        maxSolarYear: config.maxSolarYear,
      },
    );
  }

  return ok(year);
}

export function validateLunarYearRange(
  lunarYear: number,
  config: Pick<CalendarConfig, "minSolarYear" | "maxSolarYear"> = DEFAULT_CALENDAR_CONFIG,
): Result<number> {
  if (!isFiniteInteger(lunarYear)) {
    return err("INVALID_DATE", "Năm âm lịch phải là số nguyên hợp lệ.", "year");
  }

  const minLunarYear = config.minSolarYear - 1;
  const maxLunarYear = config.maxSolarYear;

  if (lunarYear < minLunarYear || lunarYear > maxLunarYear) {
    return err(
      "OUT_OF_SUPPORTED_RANGE",
      `Năm âm lịch ${lunarYear} nằm ngoài phạm vi hỗ trợ (${minLunarYear}–${maxLunarYear}).`,
      "year",
      {
        lunarYear,
        minLunarYear,
        maxLunarYear,
      },
    );
  }

  return ok(lunarYear);
}

export function validateLunarDateShape(input: unknown): Result<LunarDate> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return err("INVALID_DATE", "Ngày âm lịch phải là một đối tượng hợp lệ.", "date");
  }

  const record = input as Record<string, unknown>;
  const { year, month, day, isLeapMonth } = record;

  if (!isFiniteInteger(year)) {
    return err("INVALID_DATE", "Năm âm lịch phải là số nguyên hợp lệ.", "year");
  }

  if (!isFiniteInteger(month)) {
    return err("INVALID_DATE", "Tháng âm lịch phải là số nguyên từ 1 đến 12.", "month");
  }

  if (month === 13) {
    return err(
      "INVALID_DATE",
      "Không dùng tháng 13 cho tháng nhuận âm lịch; vui lòng dùng tháng 1–12 kèm isLeapMonth.",
      "month",
      { month: 13 },
    );
  }

  if (month < 1 || month > 12) {
    return err("INVALID_DATE", "Tháng âm lịch phải nằm trong khoảng từ 1 đến 12.", "month", {
      month,
    });
  }

  if (typeof isLeapMonth !== "boolean") {
    return err(
      "INVALID_LEAP_MONTH",
      "Trường isLeapMonth bắt buộc phải có kiểu boolean (true hoặc false).",
      "isLeapMonth",
    );
  }

  if (!isFiniteInteger(day)) {
    return err("INVALID_LUNAR_DAY", "Ngày âm lịch phải là số nguyên từ 1 đến 30.", "day");
  }

  if (day < 1 || day > 30) {
    return err("INVALID_LUNAR_DAY", "Ngày âm lịch phải nằm trong khoảng từ 1 đến 30.", "day", {
      day,
    });
  }

  return ok(Object.freeze({ year, month, day, isLeapMonth }));
}

export function culturalUnavailable<T = never>(reason?: string): CulturalInfo<T> {
  const safeReason =
    typeof reason === "string" && reason.trim().length > 0
      ? reason.trim()
      : DEFAULT_CULTURAL_UNAVAILABLE_REASON;

  return Object.freeze({
    status: "unavailable" as const,
    reason: safeReason,
  });
}

export function culturalVerified<T>(
  value: T,
  sourceIds: readonly string[],
  rulesVersion: string = DEFAULT_CALENDAR_CONFIG.rulesVersion,
): CulturalInfo<T> {
  if (!Array.isArray(sourceIds)) {
    return culturalUnavailable(
      "Thiếu danh sách nguồn dữ liệu (sourceIds) hợp lệ nên không thể xác nhận verified.",
    );
  }

  const normalizedSourceIds: string[] = [];
  const seen = new Set<string>();
  for (const rawId of sourceIds) {
    if (typeof rawId === "string") {
      const trimmed = rawId.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        normalizedSourceIds.push(trimmed);
      }
    }
  }

  if (normalizedSourceIds.length === 0) {
    return culturalUnavailable(
      "Thiếu nguồn dữ liệu đã xác minh (sourceIds) nên không thể xác nhận verified.",
    );
  }

  if (typeof rulesVersion !== "string" || rulesVersion.trim().length === 0) {
    return culturalUnavailable(
      "Thiếu phiên bản quy tắc hợp lệ (rulesVersion) nên không thể xác nhận verified.",
    );
  }

  return Object.freeze({
    status: "verified" as const,
    value,
    sourceIds: Object.freeze(normalizedSourceIds),
    rulesVersion: rulesVersion.trim(),
  });
}
