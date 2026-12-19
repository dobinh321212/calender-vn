/**
 * Pure Vietnamese 24 Solar Terms (24 Tiết khí) module for
 * @lich-viet/calendar-engine (S04 §3 / ADR-008 Option B1 / ADR-016 / C08).
 *
 * Invariants:
 * - Pure TypeScript (ES2022): zero framework, React, Next.js, Prisma, MySQL,
 *   Node fs/process, DOM, network, or JS `Date` / system timezone access.
 * - Astronomical apparent geocentric solar longitude multiples of 15° (`0°..345°`)
 *   via `AstronomyProvider.findSolarTerms`, converted to fixed `Asia/Ho_Chi_Minh`
 *   civil dates (`UTC+7`, `+420` minutes) using `jdUtToUtc7Clock`.
 * - Civil-day mapping (`ADR-008` Option B1):
 *   - Transition day (`event.jdn === targetJdn`): `isTransitionDay = true`,
 *     `name` = new solar term, `transitionAt` = `YYYY-MM-DDTHH:mm:ss+07:00`,
 *     `previousTermName` = preceding term effective from `00:00` until `transitionAt`,
 *     `startedOn` = `event.solar`.
 *   - Non-transition day (`latestEvent.jdn < targetJdn`): `isTransitionDay = false`,
 *     `name` = latest term started prior to target day, `startedOn` = `latestEvent.solar`,
 *     with `transitionAt` and `previousTermName` omitted.
 * - Strict `FR-07` Gate & Provenance (`S04` §1.2, §5.3 / `ADR-008` / `ADR-016`):
 *   `resolveSolarTerm` returns `{ status: "unavailable", reason }` whenever
 *   snapshot, cultural rule set, feature flag, availability, astronomy provider
 *   capability/ID, or published source catalog fails validation.
 */

import { DEFAULT_ASTRONOMY_PROVIDER, jdUtToUtc7Clock, utc7MidnightToJdUt } from "../astronomy";
import type { RuleSnapshot, RuleSourceRecord } from "../data";
import {
  SUPPORTED_UTC_OFFSET_MINUTES,
  culturalUnavailable,
  culturalVerified,
  isFiniteInteger,
  type AstronomyProvider,
  type CulturalInfo,
  type SolarDate,
  type SolarTermInfo,
} from "../domain";
import { solarToJdn } from "../solar";

/** Canonical 24 Vietnamese Solar Term names (`S04` §3.2, `termIndex: 0..23`, `0°..345°` step `15°`). */
export const SOLAR_TERM_NAMES = Object.freeze([
  "Xuân phân",
  "Thanh minh",
  "Cốc vũ",
  "Lập hạ",
  "Tiểu mãn",
  "Mang chủng",
  "Hạ chí",
  "Tiểu thử",
  "Đại thử",
  "Lập thu",
  "Xử thử",
  "Bạch lộ",
  "Thu phân",
  "Hàn lộ",
  "Sương giáng",
  "Lập đông",
  "Tiểu tuyết",
  "Đại tuyết",
  "Đông chí",
  "Tiểu hàn",
  "Đại hàn",
  "Lập xuân",
  "Vũ thủy",
  "Kinh trập",
] as const);

export type SolarTermName = (typeof SOLAR_TERM_NAMES)[number];

/** Canonical immutable definition for each of the 24 Solar Terms (`S04` §3.2). */
export interface SolarTermDefinition {
  readonly termIndex: number; // 0..23
  readonly longitudeDeg: number; // 0, 15, ..., 345
  readonly name: SolarTermName;
  readonly isMajorTerm: boolean; // true = Trung khí (even index), false = Tiết khí (odd index)
}

/** Frozen 24-element table matching `S04` §3.2 (`0°` Xuân phân .. `345°` Kinh trập). */
export const SOLAR_TERM_DEFINITIONS: readonly Readonly<SolarTermDefinition>[] = Object.freeze(
  SOLAR_TERM_NAMES.map((name, termIndex) =>
    Object.freeze<SolarTermDefinition>({
      termIndex,
      longitudeDeg: termIndex * 15,
      name,
      isMajorTerm: termIndex % 2 === 0,
    }),
  ),
);

/** Resolved civil-day solar term transition in target fixed UTC offset (default `UTC+7`). */
export interface ResolvedSolarTermTransition {
  readonly termIndex: number;
  readonly longitudeDeg: number;
  readonly name: SolarTermName;
  readonly isMajorTerm: boolean;
  readonly jdn: number;
  readonly solar: Readonly<SolarDate>;
  readonly transitionAt: string; // ISO-8601 YYYY-MM-DDTHH:mm:ss+07:00
  readonly jdUt: number;
}

export interface ResolveSolarTermOptions {
  readonly provider?: AstronomyProvider;
  readonly utcOffsetMinutes?: number;
}

const YEAR_BOUNDARY_PAD_DAYS = 1;

/**
 * Per-provider immutable cache keyed by `${solarYear}:${utcOffsetMinutes}`.
 * WeakMap guarantees custom test providers are garbage-collected cleanly.
 */
const solarTermsYearCache = new WeakMap<
  AstronomyProvider,
  Map<string, readonly ResolvedSolarTermTransition[]>
>();

function assertValidUtcOffsetMinutes(utcOffsetMinutes: number): void {
  if (typeof utcOffsetMinutes !== "number" || !Number.isFinite(utcOffsetMinutes)) {
    throw new RangeError("utcOffsetMinutes phải là số thực hữu hạn.");
  }
}

function getOrCreateProviderCache(
  provider: AstronomyProvider,
): Map<string, readonly ResolvedSolarTermTransition[]> {
  let cache = solarTermsYearCache.get(provider);
  if (cache === undefined) {
    cache = new Map<string, readonly ResolvedSolarTermTransition[]>();
    solarTermsYearCache.set(provider, cache);
  }
  return cache;
}

/**
 * Resolves all solar term transitions whose civil date in `utcOffsetMinutes`
 * (default `UTC+7`, `Asia/Ho_Chi_Minh`) falls inside `solarYear`, sorted
 * strictly ascending by `jdUt`.
 *
 * Uses padded `utc7MidnightToJdUt` bounds and exact `clock.solar.year === solarYear`
 * filtering so transitions near `00:00` on Jan 1 or `23:59` on Dec 31 are never
 * dropped or double-counted across adjacent years.
 *
 * Throws `RangeError` for non-integer `solarYear` / non-finite `utcOffsetMinutes`
 * or malformed `termIndex`, and throws `Error` if `provider.findSolarTerms` is absent.
 */
export function getSolarTermsForYear(
  solarYear: number,
  provider: AstronomyProvider = DEFAULT_ASTRONOMY_PROVIDER,
  utcOffsetMinutes: number = SUPPORTED_UTC_OFFSET_MINUTES,
): readonly ResolvedSolarTermTransition[] {
  if (!isFiniteInteger(solarYear)) {
    throw new RangeError("Năm dương lịch phải là số nguyên hữu hạn.");
  }
  assertValidUtcOffsetMinutes(utcOffsetMinutes);

  if (!provider || typeof provider.findSolarTerms !== "function") {
    throw new Error(
      "AstronomyProvider không hỗ trợ phương thức findSolarTerms để tính 24 Tiết khí.",
    );
  }

  const providerCache = getOrCreateProviderCache(provider);
  const cacheKey = `${solarYear}:${utcOffsetMinutes}`;
  const cached = providerCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  const jan1Jdn = solarToJdn({ year: solarYear, month: 1, day: 1 });
  const nextJan1Jdn = solarToJdn({ year: solarYear + 1, month: 1, day: 1 });
  const startJdUt = utc7MidnightToJdUt(jan1Jdn, utcOffsetMinutes) - YEAR_BOUNDARY_PAD_DAYS;
  const endJdUt = utc7MidnightToJdUt(nextJan1Jdn, utcOffsetMinutes) + YEAR_BOUNDARY_PAD_DAYS;

  const rawEvents = provider.findSolarTerms(startJdUt, endJdUt);
  const resolved: ResolvedSolarTermTransition[] = [];

  for (const event of rawEvents) {
    if (
      !isFiniteInteger(event.termIndex) ||
      event.termIndex < 0 ||
      event.termIndex >= SOLAR_TERM_DEFINITIONS.length
    ) {
      throw new RangeError(
        `Chỉ số tiết khí termIndex không hợp lệ (${String(event.termIndex)}); phải thuộc 0..23.`,
      );
    }

    const definition = SOLAR_TERM_DEFINITIONS[event.termIndex]!;
    const clock = jdUtToUtc7Clock(event.instant.jdUt, utcOffsetMinutes);
    if (clock.solar.year !== solarYear) {
      continue;
    }

    resolved.push(
      Object.freeze<ResolvedSolarTermTransition>({
        termIndex: definition.termIndex,
        longitudeDeg: definition.longitudeDeg,
        name: definition.name,
        isMajorTerm: definition.isMajorTerm,
        jdn: clock.jdn,
        solar: clock.solar,
        transitionAt: clock.isoUtc7,
        jdUt: event.instant.jdUt,
      }),
    );
  }

  resolved.sort((a, b) => a.jdUt - b.jdUt);
  const frozen = Object.freeze(resolved);
  providerCache.set(cacheKey, frozen);
  return frozen;
}

/**
 * Computes the civil-day `SolarTermInfo` DTO (`ADR-008` Option B1 / `S04` §3.3)
 * for a Gregorian `SolarDate` in `utcOffsetMinutes` (default `UTC+7`).
 *
 * - Transition day (`event.jdn === targetJdn`): returns new term name,
 *   `isTransitionDay: true`, `transitionAt` (`YYYY-MM-DDTHH:mm:ss+07:00`),
 *   `previousTermName`, and `startedOn: event.solar`.
 * - Non-transition day: returns latest term started before `solar`,
 *   `isTransitionDay: false`, and `startedOn: latestEvent.solar` (automatically
 *   resolving `Đông chí` from `solar.year - 1` for early January dates before `Tiểu hàn`).
 *
 * Throws `RangeError` if `solar` is not a valid Gregorian civil date.
 */
export function computeSolarTermInfo(
  solar: SolarDate,
  provider: AstronomyProvider = DEFAULT_ASTRONOMY_PROVIDER,
  utcOffsetMinutes: number = SUPPORTED_UTC_OFFSET_MINUTES,
): Readonly<SolarTermInfo> {
  const targetJdn = solarToJdn(solar);
  const currentYearTerms = getSolarTermsForYear(solar.year, provider, utcOffsetMinutes);

  let latestBefore: ResolvedSolarTermTransition | null = null;
  for (const transition of currentYearTerms) {
    if (transition.jdn === targetJdn) {
      const previousTermName = SOLAR_TERM_NAMES[(transition.termIndex + 23) % 24]!;
      return Object.freeze<SolarTermInfo>({
        name: transition.name,
        isTransitionDay: true,
        transitionAt: transition.transitionAt,
        previousTermName,
        startedOn: transition.solar,
      });
    }

    if (transition.jdn < targetJdn) {
      latestBefore = transition;
    }
  }

  if (latestBefore !== null) {
    return Object.freeze<SolarTermInfo>({
      name: latestBefore.name,
      isTransitionDay: false,
      startedOn: latestBefore.solar,
    });
  }

  const previousYearTerms = getSolarTermsForYear(solar.year - 1, provider, utcOffsetMinutes);
  let latestPreviousYear: ResolvedSolarTermTransition | null = null;
  for (const transition of previousYearTerms) {
    if (transition.jdn < targetJdn) {
      latestPreviousYear = transition;
    }
  }

  if (latestPreviousYear === null) {
    throw new Error(
      `Không tìm thấy tiết khí hiệu lực trước ngày ${solar.year}-${String(solar.month).padStart(2, "0")}-${String(solar.day).padStart(2, "0")}.`,
    );
  }

  return Object.freeze<SolarTermInfo>({
    name: latestPreviousYear.name,
    isTransitionDay: false,
    startedOn: latestPreviousYear.solar,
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
 * Evaluates 24 Solar Terms under the strict `FR-07` provenance & release gate
 * (`S04` §1.2, §5.3 / `ADR-008` / `ADR-016`):
 *
 * Returns `{ status: "unavailable", reason }` (never synthesizing unverified data)
 * if ANY of the following holds:
 * 1. `snapshot` is malformed, lacks `rulesVersion`, or has `status` `"draft"` / `"retired"`.
 * 2. `snapshot.culturalRuleSet` is missing or `status !== "published"`.
 * 3. `solarTerm.enabled !== true` or `solarTerm.availability !== "verified"`.
 * 4. `solarTerm.sourceIds` is empty or references any missing/non-published source.
 * 5. `provider.findSolarTerms` is missing, or `solarTerm.astronomyProviderId` is
 *    empty / does not match `provider.providerId`.
 */
export function resolveSolarTerm(
  solar: SolarDate,
  snapshot: RuleSnapshot,
  options?: ResolveSolarTermOptions,
): CulturalInfo<SolarTermInfo> {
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
      `Phiên bản quy tắc "${snapshot.rulesVersion.trim()}" ở trạng thái "${snapshot.status}", không được phép công bố Tiết khí.`,
    );
  }

  const culturalRuleSet = snapshot.culturalRuleSet;
  if (!culturalRuleSet || culturalRuleSet.status !== "published") {
    return culturalUnavailable(
      "Bộ quy tắc dữ liệu văn hóa (culturalRuleSet) chưa ở trạng thái phát hành (published).",
    );
  }

  const solarTermConfig = culturalRuleSet.solarTerm;
  if (
    !solarTermConfig ||
    solarTermConfig.enabled !== true ||
    solarTermConfig.availability !== "verified"
  ) {
    return culturalUnavailable(solarTermConfig?.reason);
  }

  const provider = options?.provider ?? DEFAULT_ASTRONOMY_PROVIDER;
  if (!provider || typeof provider.findSolarTerms !== "function") {
    return culturalUnavailable(
      "AstronomyProvider hiện tại không hỗ trợ phương thức findSolarTerms để tính 24 Tiết khí.",
    );
  }

  const expectedProviderId =
    typeof solarTermConfig.astronomyProviderId === "string"
      ? solarTermConfig.astronomyProviderId.trim()
      : "";
  const actualProviderId =
    typeof provider.providerId === "string" ? provider.providerId.trim() : "";

  if (
    expectedProviderId.length === 0 ||
    actualProviderId.length === 0 ||
    expectedProviderId !== actualProviderId
  ) {
    return culturalUnavailable(
      expectedProviderId.length === 0
        ? "Thiếu mã định danh astronomyProviderId trong cấu hình Tiết khí."
        : `AstronomyProvider "${actualProviderId}" không khớp với astronomyProviderId "${expectedProviderId}" đã kiểm duyệt.`,
    );
  }

  if (!Array.isArray(snapshot.sources)) {
    return culturalUnavailable("Thiếu danh mục nguồn tham chiếu đã phát hành trong RuleSnapshot.");
  }

  const publishedSourceKeys = collectPublishedSourceKeys(snapshot.sources);
  const verifiedSourceIds = resolveVerifiedSourceIds(
    solarTermConfig.sourceIds,
    publishedSourceKeys,
  );
  if (verifiedSourceIds === null) {
    return culturalUnavailable(
      "Thiếu nguồn dữ liệu Tiết khí (sourceIds) hợp lệ đã phát hành trong RuleSnapshot.",
    );
  }

  const value = computeSolarTermInfo(solar, provider, options?.utcOffsetMinutes);
  return culturalVerified(value, verifiedSourceIds, snapshot.rulesVersion.trim());
}
