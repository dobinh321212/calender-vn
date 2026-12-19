/**
 * Vietnamese holiday & versioned content rule resolver for
 * @lich-viet/calendar-engine (S03 / S05 / S11 / ADR-014 / C06).
 *
 * Invariants:
 * - Pure TypeScript (ES2022): zero framework, React, Next.js, Prisma, MySQL,
 *   Node fs/process, DOM, network, or JS `Date` / system timezone access.
 * - Strict provenance & publication gate: `draft` / `retired` snapshots, rules,
 *   overrides, or records referencing missing/non-published `sourceIds` are
 *   never emitted in public results.
 * - Legal day-off separation (`ADR-014`): ONLY `category === "public-holiday"`
 *   may carry `isOfficialDayOff: true`; `commemoration`, `tradition`,
 *   `monthly-observance`, and `annotate-swap` ALWAYS have `isOfficialDayOff: false`.
 * - Single Calendar Engine truth: all lunar holiday rules are resolved via
 *   `getLunarYearMonths` / `jdnToSolar` and solar/override dates receive their
 *   Vietnamese `LunarDate` via `solarToLunarUnbounded` in `UTC+7`.
 * - Leap months are always encoded via `isLeapMonth: boolean` (`month = 13` forbidden).
 */

import { DEFAULT_ASTRONOMY_PROVIDER } from "../astronomy";
import type {
  HolidayOverrideRecord,
  HolidayRuleRecord,
  RuleSnapshot,
  RuleSourceRecord,
} from "../data";
import {
  DEFAULT_CALENDAR_CONFIG,
  err,
  isFiniteInteger,
  ok,
  validateSolarYearRange,
  type AstronomyProvider,
  type CalendarConfig,
  type HolidayBasis,
  type HolidayCategory,
  type HolidayOccurrence,
  type HolidaySignificance,
  type LeapMonthPolicy,
  type LunarDate,
  type OfficialDayOffScope,
  type Result,
  type SolarDate,
} from "../domain";
import { getLunarYearMonths, solarToLunarUnbounded, type LunarMonthRecord } from "../lunar";
import {
  compareSolarDates,
  formatSolarDateIso,
  jdnToSolar,
  validateSolarDate,
  validateSolarDateUnbounded,
} from "../solar";

export interface GetHolidaysOptions {
  /** Optional category filter (`public-holiday`, `commemoration`, or `tradition`). */
  readonly category?: HolidayCategory;
  /**
   * Whether to include `significance === "monthly-observance"` occurrences
   * (e.g. Mùng 1 & Rằm âm lịch hằng tháng).
   *
   * Defaults to `true` (matching `S05` §4.1, `S11` §3.2, and OpenAPI `includeMonthly="1"`),
   * so `getDayInfo` and API callers receive full published occurrences while
   * `SCR-06` / `YearOverview` can pass `false` to exclude monthly observances.
   */
  readonly includeMonthlyObservances?: boolean;
}

interface MutableHolidayOccurrence {
  ruleKey: string;
  title: string;
  shortNote?: string;
  solarDate: Readonly<SolarDate>;
  lunarDate: Readonly<LunarDate>;
  category: HolidayCategory;
  dateBasis: HolidayBasis;
  significance: HolidaySignificance;
  isOfficialDayOff: boolean;
  appliesTo?: OfficialDayOffScope;
  announcementRef?: string;
  isLeapMonthOccurrence: boolean;
  sourceIds: readonly string[];
  rulesVersion: string;
}

interface CachedYearHolidays {
  readonly all: readonly Readonly<HolidayOccurrence>[];
  readonly byIsoDate: ReadonlyMap<string, readonly Readonly<HolidayOccurrence>[]>;
}

const EMPTY_OCCURRENCES: readonly Readonly<HolidayOccurrence>[] = Object.freeze([]);

const CATEGORY_PRIORITY: Readonly<Record<HolidayCategory, number>> = Object.freeze({
  "public-holiday": 0,
  commemoration: 1,
  tradition: 2,
});

const SIGNIFICANCE_PRIORITY: Readonly<Record<HolidaySignificance, number>> = Object.freeze({
  major: 0,
  standard: 1,
  "monthly-observance": 2,
});

const DATE_BASIS_PRIORITY: Readonly<Record<HolidayBasis, number>> = Object.freeze({
  "official-announcement": 3,
  lunar: 2,
  solar: 1,
});

const holidayCacheBySnapshot = new WeakMap<
  RuleSnapshot,
  WeakMap<AstronomyProvider, Map<string, CachedYearHolidays>>
>();

function getSnapshotProviderCache(
  snapshot: RuleSnapshot,
  provider: AstronomyProvider,
): Map<string, CachedYearHolidays> {
  let byProvider = holidayCacheBySnapshot.get(snapshot);
  if (byProvider === undefined) {
    byProvider = new WeakMap<AstronomyProvider, Map<string, CachedYearHolidays>>();
    holidayCacheBySnapshot.set(snapshot, byProvider);
  }

  let byYear = byProvider.get(provider);
  if (byYear === undefined) {
    byYear = new Map<string, CachedYearHolidays>();
    byProvider.set(provider, byYear);
  }

  return byYear;
}

function normalizeSourceIds(sourceIds: readonly string[]): readonly string[] {
  const normalized: string[] = [];
  const seen = new Set<string>();
  for (const rawId of sourceIds) {
    if (typeof rawId === "string") {
      const trimmed = rawId.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        normalized.push(trimmed);
      }
    }
  }
  return Object.freeze(normalized);
}

function hasValidPublishedSources(
  sourceIds: unknown,
  publishedSourceKeys: ReadonlySet<string>,
): sourceIds is readonly string[] {
  if (!Array.isArray(sourceIds) || sourceIds.length === 0) {
    return false;
  }

  for (const rawId of sourceIds) {
    if (typeof rawId !== "string") {
      return false;
    }
    const trimmed = rawId.trim();
    if (trimmed.length === 0 || !publishedSourceKeys.has(trimmed)) {
      return false;
    }
  }

  return true;
}

function sameSolarDate(a: SolarDate, b: SolarDate): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

function compareAscii(a: string, b: string): -1 | 0 | 1 {
  if (a < b) {
    return -1;
  }
  if (a > b) {
    return 1;
  }
  return 0;
}

function matchesLeapMonthPolicy(isLeapMonth: boolean, policy: LeapMonthPolicy): boolean {
  switch (policy) {
    case "regular-only":
      return !isLeapMonth;
    case "leap-only":
      return isLeapMonth;
    case "both":
      return true;
  }
}

function isRuleEffectiveInYear(rule: HolidayRuleRecord, solarYear: number): boolean {
  if (rule.effectiveFromYear !== undefined && solarYear < rule.effectiveFromYear) {
    return false;
  }
  if (rule.effectiveToYear !== undefined && solarYear > rule.effectiveToYear) {
    return false;
  }
  return true;
}

/**
 * Deterministic comparator for `HolidayOccurrence` (`S05` §4.1 Step 6):
 * 1. `solarDate` ascending (`01/01` -> `31/12`)
 * 2. `category`: `public-holiday` < `commemoration` < `tradition`
 * 3. `isOfficialDayOff`: `true` before `false`
 * 4. `significance`: `major` < `standard` < `monthly-observance`
 * 5. `ruleKey` ascending ASCII lexicographical order (locale-independent)
 * 6. `id` ascending ASCII tie-breaker
 */
export function compareHolidayOccurrences(
  a: Readonly<HolidayOccurrence>,
  b: Readonly<HolidayOccurrence>,
): -1 | 0 | 1 {
  const dateCmp = compareSolarDates(a.solarDate, b.solarDate);
  if (dateCmp !== 0) {
    return dateCmp;
  }

  const catDiff = CATEGORY_PRIORITY[a.category] - CATEGORY_PRIORITY[b.category];
  if (catDiff !== 0) {
    return catDiff < 0 ? -1 : 1;
  }

  if (a.isOfficialDayOff !== b.isOfficialDayOff) {
    return a.isOfficialDayOff ? -1 : 1;
  }

  const sigDiff = SIGNIFICANCE_PRIORITY[a.significance] - SIGNIFICANCE_PRIORITY[b.significance];
  if (sigDiff !== 0) {
    return sigDiff < 0 ? -1 : 1;
  }

  const ruleKeyCmp = compareAscii(a.ruleKey, b.ruleKey);
  if (ruleKeyCmp !== 0) {
    return ruleKeyCmp;
  }

  return compareAscii(a.id, b.id);
}

/**
 * Validates and sanitizes a `RuleSnapshot` for public runtime evaluation:
 * - Rejects `draft` or `retired` snapshots (or malformed objects) with `DATA_UNAVAILABLE`.
 * - Filters out any `RuleSourceRecord` whose `status !== "published"`.
 * - Filters out any `HolidayRuleRecord` or `HolidayOverrideRecord` whose
 *   `status !== "published"`, whose `sourceIds` is empty, or which references
 *   any source not present in the published source catalog.
 */
export function resolvePublishedRuleSnapshot(
  snapshot: RuleSnapshot,
): Result<Readonly<RuleSnapshot>> {
  if (typeof snapshot !== "object" || snapshot === null || Array.isArray(snapshot)) {
    return err("DATA_UNAVAILABLE", "Bộ quy tắc lịch (RuleSnapshot) không hợp lệ hoặc bị thiếu.");
  }

  if (typeof snapshot.rulesVersion !== "string" || snapshot.rulesVersion.trim().length === 0) {
    return err("DATA_UNAVAILABLE", "Thiếu mã phiên bản quy tắc lịch (rulesVersion).");
  }

  if (snapshot.status !== undefined && snapshot.status !== "published") {
    return err(
      "DATA_UNAVAILABLE",
      `Phiên bản quy tắc lịch "${snapshot.rulesVersion.trim()}" ở trạng thái "${snapshot.status}", không được phép công bố ra public.`,
      undefined,
      {
        rulesVersion: snapshot.rulesVersion.trim(),
        status: snapshot.status,
      },
    );
  }

  if (
    !Array.isArray(snapshot.sources) ||
    !Array.isArray(snapshot.holidayRules) ||
    !Array.isArray(snapshot.holidayOverrides)
  ) {
    return err(
      "DATA_UNAVAILABLE",
      "Cấu trúc nguồn dữ liệu, quy tắc ngày lễ hoặc override trong RuleSnapshot không hợp lệ.",
    );
  }

  const publishedSources: RuleSourceRecord[] = [];
  const publishedSourceKeys = new Set<string>();

  for (const src of snapshot.sources) {
    if (
      typeof src === "object" &&
      src !== null &&
      src.status === "published" &&
      typeof src.sourceKey === "string" &&
      src.sourceKey.trim().length > 0
    ) {
      publishedSources.push(src);
      publishedSourceKeys.add(src.sourceKey.trim());
    }
  }

  const publishedRules: HolidayRuleRecord[] = [];
  for (const rule of snapshot.holidayRules) {
    if (
      typeof rule === "object" &&
      rule !== null &&
      rule.status === "published" &&
      typeof rule.ruleKey === "string" &&
      rule.ruleKey.trim().length > 0 &&
      typeof rule.title === "string" &&
      rule.title.trim().length > 0 &&
      hasValidPublishedSources(rule.sourceIds, publishedSourceKeys)
    ) {
      publishedRules.push(rule);
    }
  }

  const publishedOverrides: HolidayOverrideRecord[] = [];
  for (const ovr of snapshot.holidayOverrides) {
    if (
      typeof ovr === "object" &&
      ovr !== null &&
      ovr.status === "published" &&
      typeof ovr.overrideKey === "string" &&
      ovr.overrideKey.trim().length > 0 &&
      typeof ovr.title === "string" &&
      ovr.title.trim().length > 0 &&
      hasValidPublishedSources(ovr.sourceIds, publishedSourceKeys)
    ) {
      publishedOverrides.push(ovr);
    }
  }

  const resolved: Readonly<RuleSnapshot> = Object.freeze({
    ...snapshot,
    rulesVersion: snapshot.rulesVersion.trim(),
    status: "published" as const,
    sources: Object.freeze(publishedSources),
    holidayRules: Object.freeze(publishedRules),
    holidayOverrides: Object.freeze(publishedOverrides),
  });

  return ok(resolved);
}

function freezeOccurrence(
  solarYear: number,
  draft: MutableHolidayOccurrence,
): Readonly<HolidayOccurrence> {
  const isoDate = formatSolarDateIso(draft.solarDate);
  const id = draft.isLeapMonthOccurrence
    ? `occ-${solarYear}-${draft.ruleKey}-${isoDate}-leap`
    : `occ-${solarYear}-${draft.ruleKey}-${isoDate}`;

  const record: {
    id: string;
    ruleKey: string;
    title: string;
    shortNote?: string;
    solarDate: Readonly<SolarDate>;
    lunarDate: Readonly<LunarDate>;
    category: HolidayCategory;
    dateBasis: HolidayBasis;
    significance: HolidaySignificance;
    isOfficialDayOff: boolean;
    appliesTo?: OfficialDayOffScope;
    announcementRef?: string;
    isLeapMonthOccurrence: boolean;
    sourceIds: readonly string[];
    rulesVersion: string;
  } = {
    id,
    ruleKey: draft.ruleKey,
    title: draft.title,
    solarDate: Object.freeze({
      year: draft.solarDate.year,
      month: draft.solarDate.month,
      day: draft.solarDate.day,
    }),
    lunarDate: Object.freeze({
      year: draft.lunarDate.year,
      month: draft.lunarDate.month,
      day: draft.lunarDate.day,
      isLeapMonth: draft.lunarDate.isLeapMonth,
    }),
    category: draft.category,
    dateBasis: draft.dateBasis,
    significance: draft.significance,
    isOfficialDayOff: draft.isOfficialDayOff,
    isLeapMonthOccurrence: draft.isLeapMonthOccurrence,
    sourceIds: normalizeSourceIds(draft.sourceIds),
    rulesVersion: draft.rulesVersion,
  };

  if (draft.shortNote !== undefined && draft.shortNote.trim().length > 0) {
    record.shortNote = draft.shortNote;
  }

  if (draft.appliesTo !== undefined) {
    record.appliesTo = draft.appliesTo;
  }

  if (draft.announcementRef !== undefined && draft.announcementRef.trim().length > 0) {
    record.announcementRef = draft.announcementRef;
  }

  return Object.freeze(record);
}

function computeYearHolidays(
  solarYear: number,
  resolvedSnapshot: Readonly<RuleSnapshot>,
  utcOffsetMinutes: number,
  provider: AstronomyProvider,
): Result<CachedYearHolidays> {
  const rulesVersion = resolvedSnapshot.rulesVersion;
  const working: MutableHolidayOccurrence[] = [];

  // Pre-fetch lunar months covering solarYear only if at least one lunar rule is active.
  let combinedLunarMonths: readonly LunarMonthRecord[] | null = null;
  const hasLunarRule = resolvedSnapshot.holidayRules.some(
    (rule) => rule.basis === "lunar" && isRuleEffectiveInYear(rule, solarYear),
  );

  if (hasLunarRule) {
    const prevMonthsResult = getLunarYearMonths(solarYear - 1, provider, utcOffsetMinutes);
    if (!prevMonthsResult.ok) {
      return prevMonthsResult;
    }

    const currMonthsResult = getLunarYearMonths(solarYear, provider, utcOffsetMinutes);
    if (!currMonthsResult.ok) {
      return currMonthsResult;
    }

    combinedLunarMonths = [...prevMonthsResult.data, ...currMonthsResult.data];
  }

  // Step 1: Resolve published base HolidayRule records
  for (const rule of resolvedSnapshot.holidayRules) {
    if (!isRuleEffectiveInYear(rule, solarYear)) {
      continue;
    }

    // Legal guardrail (ADR-014): only annual non-monthly public-holiday rules may be marked isOfficialDayOff = true
    const effectiveIsOfficialDayOff =
      rule.category === "public-holiday" &&
      rule.significance !== "monthly-observance" &&
      rule.recurrence !== "lunar-monthly" &&
      rule.isOfficialDayOff === true;

    if (rule.basis === "solar") {
      if (
        rule.recurrence !== "annual" ||
        rule.month === null ||
        !isFiniteInteger(rule.month) ||
        !isFiniteInteger(rule.day)
      ) {
        continue;
      }

      const validSolar = validateSolarDateUnbounded({
        year: solarYear,
        month: rule.month,
        day: rule.day,
      });
      if (!validSolar.ok) {
        // E.g. Feb 29 on a non-leap solar year: skip without silent normalization
        continue;
      }

      const lunarResult = solarToLunarUnbounded(validSolar.data, provider, utcOffsetMinutes);
      if (!lunarResult.ok) {
        return lunarResult;
      }

      const occurrence: MutableHolidayOccurrence = {
        ruleKey: rule.ruleKey.trim(),
        title: rule.title,
        solarDate: validSolar.data,
        lunarDate: lunarResult.data,
        category: rule.category,
        dateBasis: "solar",
        significance: rule.significance,
        isOfficialDayOff: effectiveIsOfficialDayOff,
        isLeapMonthOccurrence: lunarResult.data.isLeapMonth,
        sourceIds: rule.sourceIds,
        rulesVersion,
      };
      if (rule.shortNote !== undefined) {
        occurrence.shortNote = rule.shortNote;
      }
      working.push(occurrence);
      continue;
    }

    // Lunar rule (`annual` or `lunar-monthly`)
    if (combinedLunarMonths === null || !isFiniteInteger(rule.day) || rule.day < 1) {
      continue;
    }

    for (const monthRecord of combinedLunarMonths) {
      if (rule.recurrence === "annual") {
        if (rule.month === null || monthRecord.month !== rule.month) {
          continue;
        }
      }

      if (!matchesLeapMonthPolicy(monthRecord.isLeapMonth, rule.leapMonthPolicy)) {
        continue;
      }

      // Strict month-length check: e.g. day 30 is skipped in a 29-day hollow month
      if (rule.day > monthRecord.daysInMonth) {
        continue;
      }

      const solarJdn = monthRecord.startJdn + (rule.day - 1);
      const solarDate = jdnToSolar(solarJdn);
      if (solarDate.year !== solarYear) {
        continue;
      }

      const lunarDate: Readonly<LunarDate> = Object.freeze({
        year: monthRecord.lunarYear,
        month: monthRecord.month,
        day: rule.day,
        isLeapMonth: monthRecord.isLeapMonth,
      });

      const occurrence: MutableHolidayOccurrence = {
        ruleKey: rule.ruleKey.trim(),
        title: rule.title,
        solarDate,
        lunarDate,
        category: rule.category,
        dateBasis: "lunar",
        significance: rule.significance,
        isOfficialDayOff: effectiveIsOfficialDayOff,
        isLeapMonthOccurrence: monthRecord.isLeapMonth,
        sourceIds: rule.sourceIds,
        rulesVersion,
      };
      if (rule.shortNote !== undefined) {
        occurrence.shortNote = rule.shortNote;
      }
      working.push(occurrence);
    }
  }

  // Step 2: Apply published HolidayOverride records for `targetYear === solarYear`
  // Ordered strictly: cancel -> replace-rule -> add-day-off -> annotate-swap (S05 §4.1)
  const yearOverrides = resolvedSnapshot.holidayOverrides.filter((ovr) => {
    if (ovr.targetYear !== solarYear) {
      return false;
    }
    const validSolar = validateSolarDateUnbounded(ovr.solarDate);
    return validSolar.ok && validSolar.data.year === solarYear;
  });

  const cancelOverrides = yearOverrides.filter((ovr) => ovr.overrideType === "cancel");
  const replaceOverrides = yearOverrides.filter((ovr) => ovr.overrideType === "replace-rule");
  const addDayOffOverrides = yearOverrides.filter((ovr) => ovr.overrideType === "add-day-off");
  const swapOverrides = yearOverrides.filter((ovr) => ovr.overrideType === "annotate-swap");

  // 2a. `cancel`
  for (const ovr of cancelOverrides) {
    const targetKey = ovr.targetRuleKey?.trim();
    if (!targetKey) {
      continue;
    }

    const hasExactDateMatch = working.some(
      (occ) => occ.ruleKey === targetKey && sameSolarDate(occ.solarDate, ovr.solarDate),
    );

    for (let i = working.length - 1; i >= 0; i -= 1) {
      const occ = working[i]!;
      const shouldRemove = hasExactDateMatch
        ? occ.ruleKey === targetKey && sameSolarDate(occ.solarDate, ovr.solarDate)
        : occ.ruleKey === targetKey;
      if (shouldRemove) {
        working.splice(i, 1);
      }
    }
  }

  // 2b. `replace-rule`
  for (const ovr of replaceOverrides) {
    const targetKey = ovr.targetRuleKey?.trim();
    if (!targetKey) {
      continue;
    }

    const hasExactDateMatch = working.some(
      (occ) => occ.ruleKey === targetKey && sameSolarDate(occ.solarDate, ovr.solarDate),
    );

    let inheritedShortNote: string | undefined;
    for (let i = working.length - 1; i >= 0; i -= 1) {
      const occ = working[i]!;
      const shouldReplace = hasExactDateMatch
        ? occ.ruleKey === targetKey && sameSolarDate(occ.solarDate, ovr.solarDate)
        : occ.ruleKey === targetKey;
      if (shouldReplace) {
        if (inheritedShortNote === undefined && occ.shortNote !== undefined) {
          inheritedShortNote = occ.shortNote;
        }
        working.splice(i, 1);
      }
    }

    const lunarResult = solarToLunarUnbounded(ovr.solarDate, provider, utcOffsetMinutes);
    if (!lunarResult.ok) {
      return lunarResult;
    }

    const effectiveIsOfficialDayOff =
      ovr.category === "public-holiday" &&
      ovr.significance !== "monthly-observance" &&
      ovr.isOfficialDayOff === true;

    const replaced: MutableHolidayOccurrence = {
      ruleKey: targetKey,
      title: ovr.title,
      solarDate: Object.freeze({
        year: ovr.solarDate.year,
        month: ovr.solarDate.month,
        day: ovr.solarDate.day,
      }),
      lunarDate: lunarResult.data,
      category: ovr.category,
      dateBasis: "official-announcement",
      significance: ovr.significance,
      isOfficialDayOff: effectiveIsOfficialDayOff,
      announcementRef: ovr.announcementRef,
      isLeapMonthOccurrence: lunarResult.data.isLeapMonth,
      sourceIds: ovr.sourceIds,
      rulesVersion,
    };
    if (inheritedShortNote !== undefined) {
      replaced.shortNote = inheritedShortNote;
    }
    if (ovr.appliesTo !== undefined) {
      replaced.appliesTo = ovr.appliesTo;
    }
    working.push(replaced);
  }

  // 2c. `add-day-off`
  for (const ovr of addDayOffOverrides) {
    const lunarResult = solarToLunarUnbounded(ovr.solarDate, provider, utcOffsetMinutes);
    if (!lunarResult.ok) {
      return lunarResult;
    }

    const resolvedRuleKey = ovr.targetRuleKey?.trim() || ovr.overrideKey.trim();
    const effectiveIsOfficialDayOff =
      ovr.category === "public-holiday" &&
      ovr.significance !== "monthly-observance" &&
      ovr.isOfficialDayOff === true;

    const added: MutableHolidayOccurrence = {
      ruleKey: resolvedRuleKey,
      title: ovr.title,
      solarDate: Object.freeze({
        year: ovr.solarDate.year,
        month: ovr.solarDate.month,
        day: ovr.solarDate.day,
      }),
      lunarDate: lunarResult.data,
      category: ovr.category,
      dateBasis: "official-announcement",
      significance: ovr.significance,
      isOfficialDayOff: effectiveIsOfficialDayOff,
      announcementRef: ovr.announcementRef,
      isLeapMonthOccurrence: lunarResult.data.isLeapMonth,
      sourceIds: ovr.sourceIds,
      rulesVersion,
    };
    if (ovr.appliesTo !== undefined) {
      added.appliesTo = ovr.appliesTo;
    }
    working.push(added);
  }

  // 2d. `annotate-swap` (ALWAYS `isOfficialDayOff: false` per ADR-014)
  for (const ovr of swapOverrides) {
    const lunarResult = solarToLunarUnbounded(ovr.solarDate, provider, utcOffsetMinutes);
    if (!lunarResult.ok) {
      return lunarResult;
    }

    const resolvedRuleKey = ovr.targetRuleKey?.trim() || ovr.overrideKey.trim();

    const swapNote: MutableHolidayOccurrence = {
      ruleKey: resolvedRuleKey,
      title: ovr.title,
      solarDate: Object.freeze({
        year: ovr.solarDate.year,
        month: ovr.solarDate.month,
        day: ovr.solarDate.day,
      }),
      lunarDate: lunarResult.data,
      category: ovr.category,
      dateBasis: "official-announcement",
      significance: ovr.significance,
      isOfficialDayOff: false,
      announcementRef: ovr.announcementRef,
      isLeapMonthOccurrence: lunarResult.data.isLeapMonth,
      sourceIds: ovr.sourceIds,
      rulesVersion,
    };
    if (ovr.appliesTo !== undefined) {
      swapNote.appliesTo = ovr.appliesTo;
    }
    working.push(swapNote);
  }

  // Step 3: Deduplicate strictly on `(ruleKey, solarDate)` while preserving
  // multiple distinct events (`ruleKey`) falling on the same solar date.
  const dedupMap = new Map<string, MutableHolidayOccurrence>();
  for (const candidate of working) {
    const dedupKey = `${candidate.ruleKey}::${formatSolarDateIso(candidate.solarDate)}`;
    const existing = dedupMap.get(dedupKey);
    if (existing === undefined) {
      dedupMap.set(dedupKey, candidate);
      continue;
    }

    const existingPriority = DATE_BASIS_PRIORITY[existing.dateBasis];
    const candidatePriority = DATE_BASIS_PRIORITY[candidate.dateBasis];

    const candidateWins =
      candidatePriority > existingPriority ||
      (candidatePriority === existingPriority &&
        candidate.isOfficialDayOff &&
        !existing.isOfficialDayOff);

    if (candidateWins) {
      if (candidate.shortNote === undefined && existing.shortNote !== undefined) {
        candidate.shortNote = existing.shortNote;
      }
      dedupMap.set(dedupKey, candidate);
    } else if (existing.shortNote === undefined && candidate.shortNote !== undefined) {
      existing.shortNote = candidate.shortNote;
    }
  }

  // Step 4: Freeze occurrences, apply deterministic sort, and build O(1) date index
  const sorted = Array.from(dedupMap.values(), (draft) => freezeOccurrence(solarYear, draft)).sort(
    compareHolidayOccurrences,
  );

  const frozenAll = Object.freeze(sorted);
  const byIsoDateMutable = new Map<string, Readonly<HolidayOccurrence>[]>();

  for (const occurrence of frozenAll) {
    const isoDate = formatSolarDateIso(occurrence.solarDate);
    let bucket = byIsoDateMutable.get(isoDate);
    if (bucket === undefined) {
      bucket = [];
      byIsoDateMutable.set(isoDate, bucket);
    }
    bucket.push(occurrence);
  }

  const byIsoDate = new Map<string, readonly Readonly<HolidayOccurrence>[]>();
  for (const [isoDate, list] of byIsoDateMutable.entries()) {
    byIsoDate.set(isoDate, Object.freeze(list));
  }

  return ok(
    Object.freeze({
      all: frozenAll,
      byIsoDate,
    }),
  );
}

function getOrComputeYearHolidays(
  solarYear: number,
  rawSnapshot: RuleSnapshot,
  config: CalendarConfig,
  provider: AstronomyProvider,
): Result<CachedYearHolidays> {
  const validYear = validateSolarYearRange(solarYear, config);
  if (!validYear.ok) {
    return validYear;
  }

  const resolvedSnapshotResult = resolvePublishedRuleSnapshot(rawSnapshot);
  if (!resolvedSnapshotResult.ok) {
    return resolvedSnapshotResult;
  }

  const cache = getSnapshotProviderCache(rawSnapshot, provider);
  const cacheKey = `${config.utcOffsetMinutes}:${validYear.data}`;
  const cached = cache.get(cacheKey);
  if (cached !== undefined) {
    return ok(cached);
  }

  const computed = computeYearHolidays(
    validYear.data,
    resolvedSnapshotResult.data,
    config.utcOffsetMinutes,
    provider,
  );
  if (!computed.ok) {
    return computed;
  }

  cache.set(cacheKey, computed.data);
  return computed;
}

function applyHolidayOptions(
  occurrences: readonly Readonly<HolidayOccurrence>[],
  options?: GetHolidaysOptions,
): readonly Readonly<HolidayOccurrence>[] {
  if (options === undefined) {
    return occurrences;
  }

  const categoryFilter = options.category;
  const includeMonthly = options.includeMonthlyObservances ?? true;

  if (categoryFilter === undefined && includeMonthly) {
    return occurrences;
  }

  const filtered = occurrences.filter((occ) => {
    if (categoryFilter !== undefined && occ.category !== categoryFilter) {
      return false;
    }
    if (!includeMonthly && occ.significance === "monthly-observance") {
      return false;
    }
    return true;
  });

  return Object.freeze(filtered);
}

/**
 * Resolves all published Vietnamese holidays, commemorations, traditions,
 * monthly lunar observances, and official government overrides for a given
 * Gregorian `solarYear` within `[config.minSolarYear .. config.maxSolarYear]`.
 */
export function getHolidaysForSolarYear(
  solarYear: number,
  snapshot: RuleSnapshot,
  options?: GetHolidaysOptions,
  config: CalendarConfig = DEFAULT_CALENDAR_CONFIG,
  provider: AstronomyProvider = DEFAULT_ASTRONOMY_PROVIDER,
): Result<readonly Readonly<HolidayOccurrence>[]> {
  const yearResult = getOrComputeYearHolidays(solarYear, snapshot, config, provider);
  if (!yearResult.ok) {
    return yearResult;
  }

  return ok(applyHolidayOptions(yearResult.data.all, options));
}

/**
 * Resolves all published holiday occurrences falling on an exact Gregorian
 * `SolarDate` in $O(1)$ amortized time by reusing the per-snapshot yearly index.
 */
export function getHolidaysForSolarDate(
  date: SolarDate,
  snapshot: RuleSnapshot,
  options?: GetHolidaysOptions,
  config: CalendarConfig = DEFAULT_CALENDAR_CONFIG,
  provider: AstronomyProvider = DEFAULT_ASTRONOMY_PROVIDER,
): Result<readonly Readonly<HolidayOccurrence>[]> {
  const validDate = validateSolarDate(date, config);
  if (!validDate.ok) {
    return validDate;
  }

  const yearResult = getOrComputeYearHolidays(validDate.data.year, snapshot, config, provider);
  if (!yearResult.ok) {
    return yearResult;
  }

  const isoDate = formatSolarDateIso(validDate.data);
  const forDate = yearResult.data.byIsoDate.get(isoDate) ?? EMPTY_OCCURRENCES;
  return ok(applyHolidayOptions(forDate, options));
}

/**
 * Returns `true` iff the published `snapshot` contains at least one published,
 * valid-sourced `HolidayOverrideRecord` targeting `solarYear` (`S11` §3.2).
 */
export function hasOfficialOverridesForYear(
  solarYear: number,
  snapshot: RuleSnapshot,
  config: CalendarConfig = DEFAULT_CALENDAR_CONFIG,
): Result<boolean> {
  const validYear = validateSolarYearRange(solarYear, config);
  if (!validYear.ok) {
    return validYear;
  }

  const resolvedSnapshotResult = resolvePublishedRuleSnapshot(snapshot);
  if (!resolvedSnapshotResult.ok) {
    return resolvedSnapshotResult;
  }

  const hasOverrides = resolvedSnapshotResult.data.holidayOverrides.some((ovr) => {
    if (ovr.targetYear !== validYear.data) {
      return false;
    }
    const validSolar = validateSolarDateUnbounded(ovr.solarDate);
    return validSolar.ok && validSolar.data.year === validYear.data;
  });

  return ok(hasOverrides);
}
