/**
 * Pure Vietnamese Sexagenary Cycle (Can Chi — Lục Thập Hoa Giáp) module for
 * @lich-viet/calendar-engine (S04 / ADR-008 / ADR-016 / C07).
 *
 * Invariants:
 * - Pure TypeScript (ES2022): zero framework, React, Next.js, Prisma, MySQL,
 *   Node fs/process, DOM, network, or JS `Date` / system timezone access.
 * - Approved MVP convention (`ADR-008` — System A `vn-canchi-tet-lunar-v1`):
 *   - Day Can Chi runs continuously by proleptic Gregorian JDN (`00:00 UTC+7`):
 *     `canIndex = mod(jdn + 9, 10)`, `chiIndex = mod(jdn + 1, 12)`.
 *   - Year Can Chi changes at `00:00 UTC+7` on Lunar New Year's Day (`lunar.year`):
 *     `canIndex = mod(lunarYear + 6, 10)`, `chiIndex = mod(lunarYear + 8, 12)`.
 *   - Month Can Chi follows Ngũ Hổ Độn (`lunar.month` `1..12`), and leap lunar
 *     months (`isLeapMonth: true`) retain the exact Can Chi of their preceding
 *     regular month (never `month = 13`, never mixed with System B Tiết khí).
 * - Strict `FR-07` Gate & Provenance (`ADR-008` / `ADR-016`): `resolveCanChi`
 *   returns `{ status: "unavailable", reason }` whenever the snapshot,
 *   cultural rule set, feature flag, availability status, convention ID, or
 *   published source catalog fails validation.
 */

import type { RuleSnapshot, RuleSourceRecord } from "../data";
import {
  culturalUnavailable,
  culturalVerified,
  isFiniteInteger,
  validateLunarDateShape,
  type CanChi,
  type CulturalInfo,
  type LunarDate,
  type SolarDate,
} from "../domain";
import { solarToJdn } from "../solar";

/** Canonical 10 Heavenly Stems (Thiên Can), 0-based (`S04` §2.1). */
export const HEAVENLY_STEMS = Object.freeze([
  "Giáp",
  "Ất",
  "Bính",
  "Đinh",
  "Mậu",
  "Kỷ",
  "Canh",
  "Tân",
  "Nhâm",
  "Quý",
] as const);

/** Canonical 12 Earthly Branches (Địa Chi), 0-based (`S04` §2.1). */
export const EARTHLY_BRANCHES = Object.freeze([
  "Tý",
  "Sửu",
  "Dần",
  "Mão",
  "Thìn",
  "Tỵ",
  "Ngọ",
  "Mùi",
  "Thân",
  "Dậu",
  "Tuất",
  "Hợi",
] as const);

/** Approved MVP Can Chi convention identifier (`ADR-008` — System A). */
export const SUPPORTED_CAN_CHI_CONVENTION_ID = "vn-canchi-tet-lunar-v1" as const;

export type HeavenlyStem = (typeof HEAVENLY_STEMS)[number];
export type EarthlyBranch = (typeof EARTHLY_BRANCHES)[number];

/** Zero-based sexagenary indices (`canIndex: 0..9`, `chiIndex: 0..11`, `cycleIndex: 0..59`). */
export interface SexagenaryIndices {
  readonly canIndex: number;
  readonly chiIndex: number;
  readonly cycleIndex: number;
}

function positiveMod(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}

/**
 * Computes the 0-based sexagenary cycle index (`0` = Giáp Tý .. `59` = Quý Hợi)
 * for any valid same-parity `(canIndex, chiIndex)` pair via CRT:
 * `k ≡ canIndex (mod 10)` and `k ≡ chiIndex (mod 12)` => `k = (6*can - 5*chi) mod 60`.
 */
function computeCycleIndex(canIndex: number, chiIndex: number): number {
  return positiveMod(6 * canIndex - 5 * chiIndex, 60);
}

/**
 * Formats a `(canIndex, chiIndex)` pair into the canonical Vietnamese
 * sexagenary string `"<Can> <Chi>"`, safely normalizing negative or large
 * integer indices modulo `10` and `12`.
 * Throws `RangeError` if either index is not a finite safe integer.
 */
export function formatSexagenaryPair(canIndex: number, chiIndex: number): string {
  if (!isFiniteInteger(canIndex) || !isFiniteInteger(chiIndex)) {
    throw new RangeError("Chỉ số Thiên Can và Địa Chi phải là số nguyên hữu hạn.");
  }

  const normalizedCan = positiveMod(canIndex, 10);
  const normalizedChi = positiveMod(chiIndex, 12);

  return `${HEAVENLY_STEMS[normalizedCan]!} ${EARTHLY_BRANCHES[normalizedChi]!}`;
}

/**
 * Computes the continuous 60-day sexagenary indices for a Gregorian civil date
 * based on its Julian Day Number (`S04` §2.2):
 * - `canIndex = mod(jdn + 9, 10)`
 * - `chiIndex = mod(jdn + 1, 12)`
 *
 * Reused directly by `C09` (`auspiciousHours`) to obtain `chiIndex` (`0..11`).
 * Throws `RangeError` if `solar` is not a valid Gregorian civil date.
 */
export function getDayCanChiIndices(solar: SolarDate): Readonly<SexagenaryIndices> {
  const jdn = solarToJdn(solar);
  const canIndex = positiveMod(jdn + 9, 10);
  const chiIndex = positiveMod(jdn + 1, 12);
  const cycleIndex = computeCycleIndex(canIndex, chiIndex);

  return Object.freeze({ canIndex, chiIndex, cycleIndex });
}

/**
 * Returns the canonical Vietnamese day Can Chi string (e.g. `"Mậu Ngọ"` for
 * `2000-01-01`). Throws `RangeError` if `solar` is invalid.
 */
export function getDayCanChi(solar: SolarDate): string {
  const { canIndex, chiIndex } = getDayCanChiIndices(solar);
  return formatSexagenaryPair(canIndex, chiIndex);
}

/**
 * Computes the sexagenary indices for a lunar year (`S04` §2.3):
 * - `canIndex = mod(lunarYear + 6, 10)`
 * - `chiIndex = mod(lunarYear + 8, 12)`
 *
 * Throws `RangeError` if `lunarYear` is not a finite safe integer.
 */
export function getLunarYearCanChiIndices(lunarYear: number): Readonly<SexagenaryIndices> {
  if (!isFiniteInteger(lunarYear)) {
    throw new RangeError("Năm âm lịch phải là số nguyên hữu hạn.");
  }

  const canIndex = positiveMod(lunarYear + 6, 10);
  const chiIndex = positiveMod(lunarYear + 8, 12);
  const cycleIndex = computeCycleIndex(canIndex, chiIndex);

  return Object.freeze({ canIndex, chiIndex, cycleIndex });
}

/**
 * Returns the canonical Vietnamese lunar year Can Chi string (e.g. `"Bính Ngọ"`
 * for `2026`). Throws `RangeError` if `lunarYear` is not a finite integer.
 */
export function getLunarYearCanChi(lunarYear: number): string {
  const { canIndex, chiIndex } = getLunarYearCanChiIndices(lunarYear);
  return formatSexagenaryPair(canIndex, chiIndex);
}

/**
 * Computes the sexagenary indices for a lunar month (`1..12`) in `lunarYear`
 * according to Ngũ Hổ Độn (`S04` §2.3 & §2.4 System A):
 * - `monthOffset = lunarMonth - 1` (`0` = tháng Giêng/Dần .. `11` = tháng Chạp/Sửu)
 * - `canIndex = ((yearCanIndex % 5) * 2 + 2 + monthOffset) % 10`
 * - `chiIndex = (2 + monthOffset) % 12`
 *
 * Under System A (`vn-canchi-tet-lunar-v1`), leap months (`isLeapMonth: true`)
 * share the exact Can Chi of their preceding regular month (`1..12`); passing
 * `lunarMonth = 13` is strictly rejected with `RangeError`.
 */
export function getLunarMonthCanChiIndices(
  lunarYear: number,
  lunarMonth: number,
): Readonly<SexagenaryIndices> {
  const { canIndex: yearCanIndex } = getLunarYearCanChiIndices(lunarYear);

  if (!isFiniteInteger(lunarMonth) || lunarMonth < 1 || lunarMonth > 12) {
    throw new RangeError(
      lunarMonth === 13
        ? "Không dùng tháng 13 cho tháng nhuận âm lịch; vui lòng dùng tháng 1–12 kèm isLeapMonth."
        : "Tháng âm lịch phải là số nguyên từ 1 đến 12.",
    );
  }

  const monthOffset = lunarMonth - 1;
  const canIndex = ((yearCanIndex % 5) * 2 + 2 + monthOffset) % 10;
  const chiIndex = (2 + monthOffset) % 12;
  const cycleIndex = computeCycleIndex(canIndex, chiIndex);

  return Object.freeze({ canIndex, chiIndex, cycleIndex });
}

/**
 * Returns the canonical Vietnamese lunar month Can Chi string (e.g. `"Canh Dần"`
 * for month 1 of `2026`). Throws `RangeError` on invalid `lunarYear`/`lunarMonth`.
 */
export function getLunarMonthCanChi(lunarYear: number, lunarMonth: number): string {
  const { canIndex, chiIndex } = getLunarMonthCanChiIndices(lunarYear, lunarMonth);
  return formatSexagenaryPair(canIndex, chiIndex);
}

/**
 * Computes the complete System A (`vn-canchi-tet-lunar-v1`) `CanChi` DTO for a
 * `(solar, lunar)` civil date pair (`S04` §2.4 / `ADR-008`):
 * - `year`: Can Chi of `lunar.year` (transitions at `00:00 UTC+7` on Mùng 1 Tết).
 * - `month`: Ngũ Hổ Độn Can Chi of `(lunar.year, lunar.month)` (leap month
 *   `isLeapMonth: true` retains the regular month's Can Chi).
 * - `day`: Continuous JDN Can Chi of `solar` (`00:00 UTC+7`).
 *
 * Throws `RangeError` if `solar` or `lunar` fails strict shape/date validation.
 */
export function computeCanChiSystemA(solar: SolarDate, lunar: LunarDate): Readonly<CanChi> {
  const lunarShape = validateLunarDateShape(lunar);
  if (!lunarShape.ok) {
    throw new RangeError(lunarShape.message);
  }

  const day = getDayCanChi(solar);
  const year = getLunarYearCanChi(lunarShape.data.year);
  const month = getLunarMonthCanChi(lunarShape.data.year, lunarShape.data.month);

  return Object.freeze({
    year,
    month,
    day,
    conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
  });
}

function collectPublishedSourceKeys(sources: readonly RuleSourceRecord[]): ReadonlySet<string> {
  const published = new Set<string>();
  for (const src of sources) {
    if (src.status === "published" && typeof src.sourceKey === "string") {
      const key = src.sourceKey.trim();
      if (key.length > 0) {
        published.add(key);
      }
    }
  }
  return published;
}

function resolveVerifiedSourceIds(
  sourceIds: readonly string[],
  publishedSourceKeys: ReadonlySet<string>,
): readonly string[] | null {
  if (!Array.isArray(sourceIds) || sourceIds.length === 0) {
    return null;
  }

  const resolved: string[] = [];
  const seen = new Set<string>();

  for (const rawId of sourceIds) {
    if (typeof rawId !== "string") {
      return null;
    }

    const trimmed = rawId.trim();
    if (trimmed.length === 0 || !publishedSourceKeys.has(trimmed)) {
      return null;
    }

    if (!seen.has(trimmed)) {
      seen.add(trimmed);
      resolved.push(trimmed);
    }
  }

  return Object.freeze(resolved);
}

/**
 * Evaluates Can Chi under the strict `FR-07` provenance & release gate
 * (`S04` §1.2, §5.3 / `ADR-008` / `ADR-016`):
 *
 * Returns `{ status: "unavailable", reason }` (never synthesizing fake Can Chi)
 * if ANY of the following holds:
 * 1. `snapshot` is malformed, lacks `rulesVersion`, or has `status` `"draft"` / `"retired"`.
 * 2. `snapshot.culturalRuleSet.status !== "published"`.
 * 3. `canChi.enabled !== true` or `canChi.availability !== "verified"`.
 * 4. `canChi.conventionId !== "vn-canchi-tet-lunar-v1"` (no silent fallback or
 *    mixing with `"vn-canchi-tietkhi-v1"`).
 * 5. `canChi.sourceIds` is empty or references any missing/non-published source.
 */
export function resolveCanChi(
  solar: SolarDate,
  lunar: LunarDate,
  snapshot: RuleSnapshot,
): CulturalInfo<CanChi> {
  if (
    typeof snapshot !== "object" ||
    snapshot === null ||
    typeof snapshot.rulesVersion !== "string" ||
    snapshot.rulesVersion.trim().length === 0
  ) {
    return culturalUnavailable(
      "Bộ quy tắc lịch (RuleSnapshot) không hợp lệ hoặc thiếu mã phiên bản rulesVersion.",
    );
  }

  if (snapshot.status !== undefined && snapshot.status !== "published") {
    return culturalUnavailable(
      `Phiên bản quy tắc "${snapshot.rulesVersion.trim()}" ở trạng thái "${snapshot.status}", không được phép công bố Can Chi.`,
    );
  }

  const culturalRuleSet = snapshot.culturalRuleSet;
  if (!culturalRuleSet || culturalRuleSet.status !== "published") {
    return culturalUnavailable(
      "Bộ quy tắc dữ liệu văn hóa (culturalRuleSet) chưa ở trạng thái phát hành (published).",
    );
  }

  const canChiConfig = culturalRuleSet.canChi;
  if (!canChiConfig || canChiConfig.enabled !== true || canChiConfig.availability !== "verified") {
    return culturalUnavailable(canChiConfig?.reason);
  }

  if (canChiConfig.conventionId !== SUPPORTED_CAN_CHI_CONVENTION_ID) {
    return culturalUnavailable(
      canChiConfig.conventionId === null
        ? "Thiếu mã quy ước Can Chi (conventionId) đã được phê duyệt."
        : `Quy ước Can Chi "${canChiConfig.conventionId}" chưa được hỗ trợ trong phiên bản hiện tại.`,
    );
  }

  if (!Array.isArray(snapshot.sources)) {
    return culturalUnavailable("Thiếu danh mục nguồn tham chiếu đã phát hành trong RuleSnapshot.");
  }

  const publishedSourceKeys = collectPublishedSourceKeys(snapshot.sources);
  const verifiedSourceIds = resolveVerifiedSourceIds(canChiConfig.sourceIds, publishedSourceKeys);
  if (verifiedSourceIds === null) {
    return culturalUnavailable(
      "Thiếu nguồn dữ liệu Can Chi (sourceIds) hợp lệ đã phát hành trong RuleSnapshot.",
    );
  }

  const value = computeCanChiSystemA(solar, lunar);
  return culturalVerified(value, verifiedSourceIds, snapshot.rulesVersion.trim());
}
