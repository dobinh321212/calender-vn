/**
 * Pure Vietnamese 12 Auspicious / Inauspicious Hours (12 Giờ Hoàng đạo / Hắc đạo)
 * module for @lich-viet/calendar-engine (S04 §4 / ADR-008 Option H1 / ADR-016 / C09).
 *
 * Invariants:
 * - Pure TypeScript (ES2022): zero framework, React, Next.js, Prisma, MySQL,
 *   Node fs/process, DOM, network, or JS `Date` / system timezone access.
 * - Approved MVP convention (`ADR-008` — Option H1 `H1-civil-day`):
 *   - Civil day `[0, 1440)` minutes in `Asia/Ho_Chi_Minh` (`UTC+7`) is partitioned
 *     into exactly 13 non-overlapping, gap-free `HourRange` segments:
 *     `Tý (00:00–01:00)` (`after-midnight`), 11 full 120-minute branches (`Sửu..Hợi`),
 *     and `Tý (23:00–24:00)` (`before-midnight`), both Tý segments sharing
 *     `hourGroupKey: "ty"`.
 *   - Both Tý segments and all 11 full branches are classified using the day's
 *     Earthly Branch (`chiIndex` from `getDayCanChiIndices(solar)`) and the
 *     traditional 12-Spirit cycle starting from Thanh Long (`+0`).
 * - Cultural reference only (never scientific prediction): `resolveAuspiciousHours`
 *   strictly enforces `CULTURAL_DISCLAIMER_VI`, `H1-civil-day`, published lifecycle
 *   status, and published provenance `sourceIds`, returning `{ status: "unavailable", reason }`
 *   whenever any gate condition fails.
 */

import { getDayCanChiIndices } from "../can-chi";
import { CULTURAL_DISCLAIMER_VI } from "../data";
import type { RuleSnapshot, RuleSourceRecord } from "../data";
import { culturalUnavailable, culturalVerified, isFiniteInteger } from "../domain";
import type {
  CulturalInfo,
  HourChiName,
  HourGroupKey,
  HourRange,
  HourRangeType,
  HourSegmentRole,
  SolarDate,
} from "../domain";

/** Approved MVP midnight convention identifier (`ADR-008` — H1 Civil-day Lookup). */
export const SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID = "H1-civil-day" as const;

/** Version identifier for the traditional 12-Spirit lookup table (`S04` §4.2). */
export const AUSPICIOUS_HOURS_RULE_TABLE_VERSION = "vn-hoang-dao-12-than-sat-h1-v1" as const;

/** Metadata for each position (`+0..+11`) in the 12-Spirit Hoàng đạo / Hắc đạo cycle. */
export interface TwelveSpiritDefinition {
  readonly offset: number;
  readonly name: string;
  readonly type: HourRangeType;
}

/** Immutable template for each of the 13 civil-day hour segments (`[0, 1440)` minutes). */
export interface CivilDayHourSegmentTemplate {
  readonly chiIndex: number;
  readonly chiName: HourChiName;
  readonly hourGroupKey: HourGroupKey;
  readonly segmentRole: HourSegmentRole;
  readonly startMinute: number;
  readonly endMinuteExclusive: number;
  readonly label: string;
}

/**
 * Canonical 12-Spirit cycle (`S04` §4.2) ordered clockwise from Thanh Long (`+0`):
 * - Hoàng đạo (`"good"`, 6 spirits): `+0` Thanh Long, `+1` Minh Đường, `+4` Kim Quỹ,
 *   `+5` Thiên Đức, `+7` Ngọc Đường, `+10` Tư Mệnh.
 * - Hắc đạo (`"other"`, 6 spirits): `+2` Thiên Hình, `+3` Chu Tước, `+6` Bạch Hổ,
 *   `+8` Thiên Lao, `+9` Huyền Vũ, `+11` Câu Trần.
 */
export const TWELVE_SPIRITS: readonly Readonly<TwelveSpiritDefinition>[] = Object.freeze([
  Object.freeze({ offset: 0, name: "Thanh Long", type: "good" }),
  Object.freeze({ offset: 1, name: "Minh Đường", type: "good" }),
  Object.freeze({ offset: 2, name: "Thiên Hình", type: "other" }),
  Object.freeze({ offset: 3, name: "Chu Tước", type: "other" }),
  Object.freeze({ offset: 4, name: "Kim Quỹ", type: "good" }),
  Object.freeze({ offset: 5, name: "Thiên Đức", type: "good" }),
  Object.freeze({ offset: 6, name: "Bạch Hổ", type: "other" }),
  Object.freeze({ offset: 7, name: "Ngọc Đường", type: "good" }),
  Object.freeze({ offset: 8, name: "Thiên Lao", type: "other" }),
  Object.freeze({ offset: 9, name: "Huyền Vũ", type: "other" }),
  Object.freeze({ offset: 10, name: "Tư Mệnh", type: "good" }),
  Object.freeze({ offset: 11, name: "Câu Trần", type: "other" }),
]);

/**
 * Maps day Earthly Branch index (`0` = Tý .. `11` = Hợi) to the starting hour
 * branch index (`0..11`) of Thanh Long (`+0`) (`S04` §4.2):
 * - Tý/Ngọ (`0`/`6`) -> Thân (`8`)
 * - Sửu/Mùi (`1`/`7`) -> Tuất (`10`)
 * - Dần/Thân (`2`/`8`) -> Tý (`0`)
 * - Mão/Dậu (`3`/`9`) -> Dần (`2`)
 * - Thìn/Tuất (`4`/`10`) -> Thìn (`4`)
 * - Tỵ/Hợi (`5`/`11`) -> Ngọ (`6`)
 */
export const THANH_LONG_START_CHI_BY_DAY_CHI: readonly number[] = Object.freeze([
  8, 10, 0, 2, 4, 6, 8, 10, 0, 2, 4, 6,
]);

/**
 * Canonical 13 civil-day segments covering `[0, 1440)` minutes without gaps or
 * overlaps (`S04` §4.3 / `ADR-008` Option H1).
 */
export const CIVIL_DAY_HOUR_SEGMENTS: readonly Readonly<CivilDayHourSegmentTemplate>[] =
  Object.freeze([
    Object.freeze({
      chiIndex: 0,
      chiName: "Tý",
      hourGroupKey: "ty",
      segmentRole: "after-midnight",
      startMinute: 0,
      endMinuteExclusive: 60,
      label: "Tý (00:00–01:00)",
    }),
    Object.freeze({
      chiIndex: 1,
      chiName: "Sửu",
      hourGroupKey: "suu",
      segmentRole: "full",
      startMinute: 60,
      endMinuteExclusive: 180,
      label: "Sửu (01:00–03:00)",
    }),
    Object.freeze({
      chiIndex: 2,
      chiName: "Dần",
      hourGroupKey: "dan",
      segmentRole: "full",
      startMinute: 180,
      endMinuteExclusive: 300,
      label: "Dần (03:00–05:00)",
    }),
    Object.freeze({
      chiIndex: 3,
      chiName: "Mão",
      hourGroupKey: "mao",
      segmentRole: "full",
      startMinute: 300,
      endMinuteExclusive: 420,
      label: "Mão (05:00–07:00)",
    }),
    Object.freeze({
      chiIndex: 4,
      chiName: "Thìn",
      hourGroupKey: "thin",
      segmentRole: "full",
      startMinute: 420,
      endMinuteExclusive: 540,
      label: "Thìn (07:00–09:00)",
    }),
    Object.freeze({
      chiIndex: 5,
      chiName: "Tỵ",
      hourGroupKey: "ti",
      segmentRole: "full",
      startMinute: 540,
      endMinuteExclusive: 660,
      label: "Tỵ (09:00–11:00)",
    }),
    Object.freeze({
      chiIndex: 6,
      chiName: "Ngọ",
      hourGroupKey: "ngo",
      segmentRole: "full",
      startMinute: 660,
      endMinuteExclusive: 780,
      label: "Ngọ (11:00–13:00)",
    }),
    Object.freeze({
      chiIndex: 7,
      chiName: "Mùi",
      hourGroupKey: "mui",
      segmentRole: "full",
      startMinute: 780,
      endMinuteExclusive: 900,
      label: "Mùi (13:00–15:00)",
    }),
    Object.freeze({
      chiIndex: 8,
      chiName: "Thân",
      hourGroupKey: "than",
      segmentRole: "full",
      startMinute: 900,
      endMinuteExclusive: 1020,
      label: "Thân (15:00–17:00)",
    }),
    Object.freeze({
      chiIndex: 9,
      chiName: "Dậu",
      hourGroupKey: "dau",
      segmentRole: "full",
      startMinute: 1020,
      endMinuteExclusive: 1140,
      label: "Dậu (17:00–19:00)",
    }),
    Object.freeze({
      chiIndex: 10,
      chiName: "Tuất",
      hourGroupKey: "tuat",
      segmentRole: "full",
      startMinute: 1140,
      endMinuteExclusive: 1260,
      label: "Tuất (19:00–21:00)",
    }),
    Object.freeze({
      chiIndex: 11,
      chiName: "Hợi",
      hourGroupKey: "hoi",
      segmentRole: "full",
      startMinute: 1260,
      endMinuteExclusive: 1380,
      label: "Hợi (21:00–23:00)",
    }),
    Object.freeze({
      chiIndex: 0,
      chiName: "Tý",
      hourGroupKey: "ty",
      segmentRole: "before-midnight",
      startMinute: 1380,
      endMinuteExclusive: 1440,
      label: "Tý (23:00–24:00)",
    }),
  ]);

function assertValidBranchIndex(index: number, label: string): number {
  if (!isFiniteInteger(index) || index < 0 || index > 11) {
    throw new RangeError(`${label} phải là số nguyên từ 0 đến 11.`);
  }
  return index;
}

/**
 * Returns the starting hour Earthly Branch index (`0..11`) of Thanh Long (`+0`)
 * for a given day Earthly Branch index (`0..11`). Throws `RangeError` if out of `0..11`.
 */
export function getThanhLongStartChiIndex(dayChiIndex: number): number {
  const validDayChi = assertValidBranchIndex(dayChiIndex, "Chỉ số Địa Chi ngày");
  return THANH_LONG_START_CHI_BY_DAY_CHI[validDayChi]!;
}

/**
 * Returns the 12-Spirit definition (`Thanh Long`..`Câu Trần`, `"good"` vs `"other"`)
 * for a specific `(dayChiIndex, hourChiIndex)` pair (`0..11`).
 * Throws `RangeError` if either index is not an integer in `0..11`.
 */
export function getSpiritForHourBranch(
  dayChiIndex: number,
  hourChiIndex: number,
): Readonly<TwelveSpiritDefinition> {
  const thanhLongStart = getThanhLongStartChiIndex(dayChiIndex);
  const validHourChi = assertValidBranchIndex(hourChiIndex, "Chỉ số Địa Chi giờ");
  const spiritOffset = (((validHourChi - thanhLongStart) % 12) + 12) % 12;
  return TWELVE_SPIRITS[spiritOffset]!;
}

const PRECOMPUTED_H1_TABLES: readonly (readonly Readonly<HourRange>[])[] = Object.freeze(
  Array.from({ length: 12 }, (_, dayChiIndex) =>
    Object.freeze(
      CIVIL_DAY_HOUR_SEGMENTS.map((segment) => {
        const spirit = getSpiritForHourBranch(dayChiIndex, segment.chiIndex);
        return Object.freeze<HourRange>({
          startMinute: segment.startMinute,
          endMinuteExclusive: segment.endMinuteExclusive,
          chiName: segment.chiName,
          label: segment.label,
          type: spirit.type,
          hourGroupKey: segment.hourGroupKey,
          segmentRole: segment.segmentRole,
        });
      }),
    ),
  ),
);

/**
 * Computes the frozen 13-segment `HourRange[]` array under `H1-civil-day` for a
 * day Earthly Branch index (`0..11`). Throws `RangeError` if invalid.
 */
export function computeAuspiciousHoursByDayChiH1(
  dayChiIndex: number,
): readonly Readonly<HourRange>[] {
  const validDayChi = assertValidBranchIndex(dayChiIndex, "Chỉ số Địa Chi ngày");
  return PRECOMPUTED_H1_TABLES[validDayChi]!;
}

/**
 * Computes the 13 civil-day `HourRange` segments under `H1-civil-day` (`ADR-008`)
 * for a Gregorian `SolarDate` by deriving `dayChiIndex` from `getDayCanChiIndices(solar)`.
 * Throws `RangeError` if `solar` is not a valid Gregorian civil date.
 */
export function computeAuspiciousHoursH1(solar: SolarDate): readonly Readonly<HourRange>[] {
  const { chiIndex } = getDayCanChiIndices(solar);
  return computeAuspiciousHoursByDayChiH1(chiIndex);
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
 * Evaluates 12 Auspicious / Inauspicious Hours under the strict `FR-07` provenance,
 * cultural disclaimer, and release gate (`S04` §1.2, §4, §5.3 / `ADR-008` / `ADR-016`):
 *
 * Returns `{ status: "unavailable", reason }` (never synthesizing fake cultural hours)
 * if ANY of the following holds:
 * 1. `snapshot` is malformed, lacks `rulesVersion`, or has `status` `"draft"` / `"retired"`.
 * 2. `snapshot.culturalRuleSet` is missing or `status !== "published"`.
 * 3. `auspiciousHours.enabled !== true` or `auspiciousHours.availability !== "verified"`.
 * 4. `auspiciousHours.midnightConvention !== "H1-civil-day"` (no silent fallback
 *    or mixing with `"H2-next-day-da-ty"`).
 * 5. `auspiciousHours.disclaimer` is missing, blank, or differs from `CULTURAL_DISCLAIMER_VI`
 *    (mandatory cultural-reference-only framing, never scientific prediction).
 * 6. `auspiciousHours.sourceIds` is empty or references any missing/non-published source.
 */
export function resolveAuspiciousHours(
  solar: SolarDate,
  snapshot: RuleSnapshot,
): CulturalInfo<readonly HourRange[]> {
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
      `Phiên bản quy tắc "${snapshot.rulesVersion.trim()}" ở trạng thái "${snapshot.status}", không được phép công bố Giờ Hoàng đạo/Hắc đạo.`,
    );
  }

  const culturalRuleSet = snapshot.culturalRuleSet;
  if (!culturalRuleSet || culturalRuleSet.status !== "published") {
    return culturalUnavailable(
      "Bộ quy tắc dữ liệu văn hóa (culturalRuleSet) chưa ở trạng thái phát hành (published).",
    );
  }

  const hoursConfig = culturalRuleSet.auspiciousHours;
  if (!hoursConfig || hoursConfig.enabled !== true || hoursConfig.availability !== "verified") {
    return culturalUnavailable(hoursConfig?.reason);
  }

  if (hoursConfig.midnightConvention !== SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID) {
    return culturalUnavailable(
      hoursConfig.midnightConvention === null
        ? "Thiếu mã quy ước giờ Tý qua nửa đêm (midnightConvention) đã được phê duyệt."
        : `Quy ước giờ Tý "${hoursConfig.midnightConvention}" chưa được hỗ trợ trong phiên bản hiện tại.`,
    );
  }

  if (
    typeof hoursConfig.disclaimer !== "string" ||
    hoursConfig.disclaimer.trim() !== CULTURAL_DISCLAIMER_VI
  ) {
    return culturalUnavailable(
      "Thiếu hoặc sai tuyên bố miễn trừ tham khảo văn hóa dân gian bắt buộc (CULTURAL_DISCLAIMER_VI).",
    );
  }

  if (!Array.isArray(snapshot.sources)) {
    return culturalUnavailable("Thiếu danh mục nguồn tham chiếu đã phát hành trong RuleSnapshot.");
  }

  const publishedSourceKeys = collectPublishedSourceKeys(snapshot.sources);
  const verifiedSourceIds = resolveVerifiedSourceIds(hoursConfig.sourceIds, publishedSourceKeys);
  if (verifiedSourceIds === null) {
    return culturalUnavailable(
      "Thiếu nguồn dữ liệu Giờ Hoàng đạo/Hắc đạo (sourceIds) hợp lệ đã phát hành trong RuleSnapshot.",
    );
  }

  const value = computeAuspiciousHoursH1(solar);
  return culturalVerified(value, verifiedSourceIds, snapshot.rulesVersion.trim());
}
