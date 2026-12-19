/**
 * Pure `DayInfo` aggregate and Vietnamese day summary formatters for
 * @lich-viet/calendar-engine (S03 §3.5, §5.2 / S04 §5.3 / S11 / C10).
 *
 * Invariants:
 * - Pure TypeScript (ES2022): zero React, Next.js, Prisma, MySQL, Node
 *   fs/process, DOM, network, or JS `Date` / system timezone access.
 * - Strict core error propagation: invalid Gregorian civil dates (`INVALID_DATE`),
 *   dates outside the configured supported range (`OUT_OF_SUPPORTED_RANGE`),
 *   and missing/non-published/mismatched `RuleSnapshot` (`DATA_UNAVAILABLE`)
 *   return typed `Result` errors and NEVER synthesize fallback core data.
 * - Strict `FR-07` isolation (`ADR-008` / `ADR-016`): `canChi`, `solarTerm`, and
 *   `auspiciousHours` are each evaluated independently as `CulturalInfo<T>`.
 *   Disabling, unverified availability, missing/draft sources, convention or
 *   disclaimer mismatches, or evaluation failures turn ONLY that cultural
 *   field into `{ status: "unavailable", reason }` without failing `getDayInfo`.
 * - Consistent `rulesVersion` across `DayInfo`, `holidays`, and verified
 *   cultural fields; leap lunar months strictly use `isLeapMonth: boolean`
 *   (never `month = 13`).
 */

import { DEFAULT_ASTRONOMY_PROVIDER } from "../astronomy";
import { resolveCanChi } from "../can-chi";
import { resolveAuspiciousHours } from "../culture";
import type { RuleSnapshot } from "../data";
import {
  culturalUnavailable,
  ok,
  type AstronomyProvider,
  type CalendarConfig,
  type CulturalInfo,
  type DataStatus,
  type DayInfo,
  type Result,
  type SolarDate,
} from "../domain";
import {
  getHolidaysForSolarDate,
  resolveEffectiveCalendarConfig,
  resolvePublishedSnapshotWithConfig,
  type GetHolidaysOptions,
} from "../holidays";
import { formatLunarDateVi, solarToLunar } from "../lunar";
import {
  formatSolarDateVi,
  getSolarWeekdayUnbounded,
  getWeekdayLabelVi,
  validateSolarDate,
} from "../solar";
import { resolveSolarTerm } from "../solar-terms";

export interface GetDayInfoOptions {
  readonly config?: CalendarConfig;
  readonly provider?: AstronomyProvider;
  readonly holidayOptions?: GetHolidaysOptions;
}

export interface CulturalAvailabilitySummary {
  readonly canChi: DataStatus;
  readonly solarTerm: DataStatus;
  readonly auspiciousHours: DataStatus;
}

/**
 * Aggregates complete daily calendar information (`DayInfo`) for a Gregorian
 * civil date (`SolarDate`) against a published `RuleSnapshot`.
 *
 * Execution & error precedence:
 * 1. Validates `options.config` (if supplied), then validates `input` via
 *    `validateSolarDate` (`INVALID_DATE` before `OUT_OF_SUPPORTED_RANGE`).
 * 2. Validates `snapshot` via `resolvePublishedSnapshotWithConfig`, checks
 *    `snapshot.supportedSolarRange`, and ensures `options.config.rulesVersion`
 *    (when supplied) matches `snapshot.rulesVersion` (`DATA_UNAVAILABLE`).
 * 3. Computes core fields (`solarToLunar`, `getSolarWeekday`, `getHolidaysForSolarDate`);
 *    any core error fails cleanly without fabricating output.
 * 4. Evaluates `canChi`, `solarTerm`, and `auspiciousHours` independently via
 *    `CulturalInfo<T>`, isolating any cultural gate failure or evaluation error
 *    to `{ status: "unavailable", reason }` on that specific field only.
 * 5. Leaves `isToday` unset (`CalendarService` sets it via `ClockAdapter`).
 */
export function getDayInfo(
  input: SolarDate,
  snapshot: RuleSnapshot,
  options?: GetDayInfoOptions,
): Result<Readonly<DayInfo>> {
  const configResult = resolveEffectiveCalendarConfig(snapshot, options?.config);
  if (!configResult.ok) {
    return configResult;
  }
  const effectiveConfig = configResult.data;

  const validSolar = validateSolarDate(input, effectiveConfig);
  if (!validSolar.ok) {
    return validSolar;
  }

  const resolvedSnapshotResult = resolvePublishedSnapshotWithConfig(snapshot, options?.config);
  if (!resolvedSnapshotResult.ok) {
    return resolvedSnapshotResult;
  }
  const resolvedSnapshot = resolvedSnapshotResult.data;

  const provider = options?.provider ?? DEFAULT_ASTRONOMY_PROVIDER;

  const lunarResult = solarToLunar(validSolar.data, effectiveConfig, provider);
  if (!lunarResult.ok) {
    return lunarResult;
  }

  const weekday = getSolarWeekdayUnbounded(validSolar.data);

  // Pass the caller's original `snapshot` reference so `holidays` reuses its WeakMap cache.
  const holidaysResult = getHolidaysForSolarDate(
    validSolar.data,
    snapshot,
    options?.holidayOptions,
    effectiveConfig,
    provider,
  );
  if (!holidaysResult.ok) {
    return holidaysResult;
  }

  const canChi = evaluateCulturalSafely(
    () => resolveCanChi(validSolar.data, lunarResult.data, resolvedSnapshot),
    "Không thể xác định thông tin Can Chi cho ngày đã chọn.",
  );

  const solarTerm = evaluateCulturalSafely(
    () =>
      resolveSolarTerm(validSolar.data, resolvedSnapshot, {
        provider,
        utcOffsetMinutes: effectiveConfig.utcOffsetMinutes,
      }),
    "Không thể xác định thông tin Tiết khí cho ngày đã chọn.",
  );

  const auspiciousHours = evaluateCulturalSafely(
    () => resolveAuspiciousHours(validSolar.data, resolvedSnapshot),
    "Không thể xác định thông tin Giờ Hoàng đạo/Hắc đạo cho ngày đã chọn.",
  );

  return ok(
    Object.freeze<DayInfo>({
      solar: validSolar.data,
      lunar: lunarResult.data,
      weekday,
      canChi,
      solarTerm,
      auspiciousHours,
      holidays: holidaysResult.data,
      rulesVersion: resolvedSnapshot.rulesVersion,
    }),
  );
}

function evaluateCulturalSafely<T>(
  evaluate: () => CulturalInfo<T>,
  fallbackMessage: string,
): CulturalInfo<T> {
  try {
    return evaluate();
  } catch {
    return culturalUnavailable(fallbackMessage);
  }
}

/**
 * Returns the independent availability status (`"verified"` vs `"unavailable"`)
 * of all three `FR-07` cultural domains on a `DayInfo` DTO.
 */
export function getCulturalAvailabilitySummary(
  dayInfo: DayInfo,
): Readonly<CulturalAvailabilitySummary> {
  return Object.freeze<CulturalAvailabilitySummary>({
    canChi: dayInfo.canChi.status,
    solarTerm: dayInfo.solarTerm.status,
    auspiciousHours: dayInfo.auspiciousHours.status,
  });
}

/**
 * Formats a concise Vietnamese civil-date headline from a `DayInfo` DTO,
 * preserving explicit leap-month wording (`"nhuận"`, never `"Tháng 13"`).
 */
export function formatDayInfoHeadlineVi(dayInfo: DayInfo): string {
  const weekdayLabel = getWeekdayLabelVi(dayInfo.weekday);
  const solarLabel = formatSolarDateVi(dayInfo.solar);
  const lunarLabel = formatLunarDateVi(dayInfo.lunar);
  return `${weekdayLabel}, ${solarLabel} — ${lunarLabel}`;
}
