/**
 * Shared snapshot & CalendarConfig validation helpers for aggregate modules
 * (`day`, `month`, `year`) in @lich-viet/calendar-engine.
 *
 * Pure ES2022 only: zero framework, I/O, or system clock dependencies.
 */

import type { RuleSnapshot } from "../data";
import {
  DEFAULT_CALENDAR_CONFIG,
  SUPPORTED_TIMEZONE,
  SUPPORTED_UTC_OFFSET_MINUTES,
  err,
  isFiniteInteger,
  ok,
  type CalendarConfig,
  type Result,
} from "../domain";
import { resolvePublishedRuleSnapshot } from "./resolver";

export function isValidSupportedSolarRange(range: unknown): range is {
  readonly minSolarYear: number;
  readonly maxSolarYear: number;
} {
  if (typeof range !== "object" || range === null || Array.isArray(range)) {
    return false;
  }

  const record = range as Record<string, unknown>;
  return (
    isFiniteInteger(record.minSolarYear) &&
    isFiniteInteger(record.maxSolarYear) &&
    record.minSolarYear >= 1 &&
    record.maxSolarYear <= 9999 &&
    record.minSolarYear <= record.maxSolarYear
  );
}

/**
 * Resolves the effective `CalendarConfig` for aggregate queries (`getDayInfo`,
 * `getMonthGrid`, `getYearOverview`), validating any explicit config first
 * (`DATA_UNAVAILABLE`) before civil-date range checks run.
 */
export function resolveEffectiveCalendarConfig(
  snapshot: RuleSnapshot,
  explicitConfig?: CalendarConfig,
): Result<Readonly<CalendarConfig>> {
  if (explicitConfig !== undefined) {
    if (
      typeof explicitConfig !== "object" ||
      explicitConfig === null ||
      Array.isArray(explicitConfig)
    ) {
      return err("DATA_UNAVAILABLE", "Cấu hình CalendarConfig không hợp lệ.");
    }

    if (
      explicitConfig.timezone !== SUPPORTED_TIMEZONE ||
      explicitConfig.utcOffsetMinutes !== SUPPORTED_UTC_OFFSET_MINUTES ||
      explicitConfig.weekStartsOn !== 1
    ) {
      return err(
        "DATA_UNAVAILABLE",
        "Cấu hình lịch không khớp chuẩn Asia/Ho_Chi_Minh (UTC+7, Thứ Hai đầu tuần).",
      );
    }

    if (
      !isFiniteInteger(explicitConfig.minSolarYear) ||
      !isFiniteInteger(explicitConfig.maxSolarYear) ||
      explicitConfig.minSolarYear < 1 ||
      explicitConfig.maxSolarYear > 9999 ||
      explicitConfig.minSolarYear > explicitConfig.maxSolarYear
    ) {
      return err("DATA_UNAVAILABLE", "Phạm vi năm hỗ trợ trong CalendarConfig không hợp lệ.");
    }

    if (
      typeof explicitConfig.rulesVersion !== "string" ||
      explicitConfig.rulesVersion.trim().length === 0
    ) {
      return err("DATA_UNAVAILABLE", "Thiếu mã phiên bản rulesVersion trong CalendarConfig.");
    }

    return ok(explicitConfig);
  }

  if (
    typeof snapshot === "object" &&
    snapshot !== null &&
    isValidSupportedSolarRange(snapshot.supportedSolarRange)
  ) {
    return ok(
      Object.freeze({
        ...DEFAULT_CALENDAR_CONFIG,
        minSolarYear: snapshot.supportedSolarRange.minSolarYear,
        maxSolarYear: snapshot.supportedSolarRange.maxSolarYear,
      }),
    );
  }

  return ok(DEFAULT_CALENDAR_CONFIG);
}

/**
 * Validates that `snapshot` is a published, structurally valid `RuleSnapshot`
 * with a valid `supportedSolarRange` and (when `explicitConfig` is supplied)
 * a matching `rulesVersion`.
 */
export function resolvePublishedSnapshotWithConfig(
  snapshot: RuleSnapshot,
  explicitConfig?: CalendarConfig,
): Result<Readonly<RuleSnapshot>> {
  const resolvedSnapshotResult = resolvePublishedRuleSnapshot(snapshot);
  if (!resolvedSnapshotResult.ok) {
    return resolvedSnapshotResult;
  }
  const resolvedSnapshot = resolvedSnapshotResult.data;

  if (!isValidSupportedSolarRange(resolvedSnapshot.supportedSolarRange)) {
    return err(
      "DATA_UNAVAILABLE",
      "Phạm vi năm hỗ trợ (supportedSolarRange) trong RuleSnapshot không hợp lệ.",
    );
  }

  if (explicitConfig !== undefined) {
    const configRulesVersion = explicitConfig.rulesVersion.trim();
    if (configRulesVersion !== resolvedSnapshot.rulesVersion) {
      return err(
        "DATA_UNAVAILABLE",
        `Phiên bản quy tắc CalendarConfig ("${configRulesVersion}") không khớp với RuleSnapshot ("${resolvedSnapshot.rulesVersion}").`,
        undefined,
        {
          configRulesVersion,
          snapshotRulesVersion: resolvedSnapshot.rulesVersion,
        },
      );
    }
  }

  return ok(resolvedSnapshot);
}
