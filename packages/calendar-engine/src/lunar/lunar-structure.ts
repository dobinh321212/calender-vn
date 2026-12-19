/**
 * Vietnamese lunar year & suì (Winter Solstice-to-Winter Solstice) structure
 * builder (S02 §4.2 / S03 §4.3 / C04).
 *
 * Vietnamese Lunar Calendar Rules (UTC+7, Asia/Ho_Chi_Minh):
 * 1. Every lunar month starts on the UTC+7 civil day containing the New Moon
 *    (Sóc, Moon-Sun ecliptic longitude difference = 0°).
 * 2. The lunar month containing the Winter Solstice (Đông chí, Sun apparent
 *    geocentric ecliptic longitude = 270° in UTC+7) is always Month 11.
 * 3. Between two consecutive Winter Solstice Month 11s (`suì`):
 *    - 12 months => no leap month (`11, 12, 1, 2, ..., 10`).
 *    - 13 months => the FIRST month after the opening Month 11 that contains
 *      NO Major Solar Term (Trung khí, Sun longitude multiple of 30° in UTC+7)
 *      is designated the leap month (`isLeapMonth: true`), carrying the same
 *      month number and lunar year as its immediately preceding month.
 * 4. Leap months are ALWAYS represented via `isLeapMonth: boolean`;
 *    `month = 13` is strictly forbidden.
 *
 * Caching:
 * - Pure deterministic memoization keyed by `(AstronomyProvider, utcOffsetMinutes, suiYear)`
 *   inside a `WeakMap<AstronomyProvider, ...>` so different providers or offsets
 *   never collide and mock providers are garbage-collected automatically.
 */

import { DEFAULT_ASTRONOMY_PROVIDER, jdUtToUtc7Jdn, utc7MidnightToJdUt } from "../astronomy";
import {
  SUPPORTED_UTC_OFFSET_MINUTES,
  err,
  isFiniteInteger,
  ok,
  type AstronomyProvider,
  type Result,
} from "../domain";
import { solarToJdn } from "../solar";

const WINTER_SOLSTICE_LON_DEG = 270;
const WINTER_SOLSTICE_TOLERANCE_DEG = 1;
const NEW_MOON_SEARCH_PADDING_DAYS = 35;
const SOLAR_TERM_SEARCH_PADDING_DAYS = 1;

export interface LunarMonthRecord {
  readonly lunarYear: number;
  readonly month: number; // Strictly 1..12 (never 13)
  readonly isLeapMonth: boolean;
  readonly startJdn: number; // Civil JDN (UTC+7) of mùng 1
  readonly endJdn: number; // Civil JDN (UTC+7) of last day (29th or 30th)
  readonly daysInMonth: 29 | 30;
  readonly containsMajorSolarTerm: boolean;
}

export interface SuiStructure {
  /** Solar year of the ending Winter Solstice (opening Winter Solstice is `suiYear - 1`). */
  readonly suiYear: number;
  readonly startSolsticeJdn: number;
  readonly endSolsticeJdn: number;
  readonly startJdn: number;
  readonly nextSuiStartJdn: number;
  readonly hasLeapMonth: boolean;
  readonly months: readonly LunarMonthRecord[];
}

const suiCacheByProvider = new WeakMap<AstronomyProvider, Map<string, Readonly<SuiStructure>>>();

function getProviderCache(provider: AstronomyProvider): Map<string, Readonly<SuiStructure>> {
  let cache = suiCacheByProvider.get(provider);
  if (cache === undefined) {
    cache = new Map<string, Readonly<SuiStructure>>();
    suiCacheByProvider.set(provider, cache);
  }
  return cache;
}

function angularDistanceDeg(a: number, b: number): number {
  const diff = Math.abs(((((a - b) % 360) + 540) % 360) - 180);
  return diff;
}

function findWinterSolsticeJdn(
  solsticeYear: number,
  provider: AstronomyProvider,
  utcOffsetMinutes: number,
): number | null {
  const searchStartJdn = solarToJdn({ year: solsticeYear, month: 12, day: 18 });
  const searchEndJdn = solarToJdn({ year: solsticeYear, month: 12, day: 26 });

  const majorTerms = provider.findMajorSolarTerms(
    utc7MidnightToJdUt(searchStartJdn, utcOffsetMinutes),
    utc7MidnightToJdUt(searchEndJdn, utcOffsetMinutes),
  );

  let bestInstantJdUt: number | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const instant of majorTerms) {
    const lon = provider.getSunEclipticLongitude(instant);
    const distance = angularDistanceDeg(lon, WINTER_SOLSTICE_LON_DEG);
    if (distance < WINTER_SOLSTICE_TOLERANCE_DEG && distance < bestDistance) {
      bestDistance = distance;
      bestInstantJdUt = instant.jdUt;
    }
  }

  if (bestInstantJdUt === null) {
    return null;
  }

  return jdUtToUtc7Jdn(bestInstantJdUt, utcOffsetMinutes);
}

function findLastIndexAtOrBefore(sortedValues: readonly number[], target: number): number {
  let result = -1;
  for (let i = 0; i < sortedValues.length; i += 1) {
    const value = sortedValues[i];
    if (value !== undefined && value <= target) {
      result = i;
    } else {
      break;
    }
  }
  return result;
}

function buildSuiStructure(
  suiYear: number,
  provider: AstronomyProvider,
  utcOffsetMinutes: number,
): Result<Readonly<SuiStructure>> {
  let startSolsticeJdn: number | null;
  let endSolsticeJdn: number | null;

  try {
    startSolsticeJdn = findWinterSolsticeJdn(suiYear - 1, provider, utcOffsetMinutes);
    endSolsticeJdn = findWinterSolsticeJdn(suiYear, provider, utcOffsetMinutes);
  } catch {
    return err(
      "DATA_UNAVAILABLE",
      "Không thể tính điểm Đông chí từ nguồn thiên văn hiện tại.",
      "date",
    );
  }

  if (startSolsticeJdn === null || endSolsticeJdn === null || endSolsticeJdn <= startSolsticeJdn) {
    return err(
      "DATA_UNAVAILABLE",
      `Không tìm thấy cặp điểm Đông chí hợp lệ cho chu kỳ âm lịch ${suiYear - 1}–${suiYear}.`,
      "date",
    );
  }

  let newMoonInstants: readonly { readonly jdUt: number }[];
  try {
    newMoonInstants = provider.findNewMoons(
      utc7MidnightToJdUt(startSolsticeJdn - NEW_MOON_SEARCH_PADDING_DAYS, utcOffsetMinutes),
      utc7MidnightToJdUt(endSolsticeJdn + NEW_MOON_SEARCH_PADDING_DAYS, utcOffsetMinutes),
    );
  } catch {
    return err(
      "DATA_UNAVAILABLE",
      "Không thể tính chuỗi thời điểm Sóc từ nguồn thiên văn hiện tại.",
      "date",
    );
  }

  const newMoonJdns: number[] = [];
  for (const instant of newMoonInstants) {
    const jdn = jdUtToUtc7Jdn(instant.jdUt, utcOffsetMinutes);
    const prev = newMoonJdns[newMoonJdns.length - 1];
    if (prev === undefined || jdn > prev) {
      newMoonJdns.push(jdn);
    }
  }

  const startMonthIdx = findLastIndexAtOrBefore(newMoonJdns, startSolsticeJdn);
  const endMonthIdx = findLastIndexAtOrBefore(newMoonJdns, endSolsticeJdn);
  const monthCount = endMonthIdx - startMonthIdx;
  const firstMonthStartJdn = newMoonJdns[startMonthIdx];
  const nextSuiStartJdn = newMoonJdns[endMonthIdx];

  if (
    startMonthIdx < 0 ||
    endMonthIdx < 0 ||
    (monthCount !== 12 && monthCount !== 13) ||
    firstMonthStartJdn === undefined ||
    nextSuiStartJdn === undefined
  ) {
    return err(
      "DATA_UNAVAILABLE",
      `Cấu trúc số tháng âm lịch giữa hai Đông chí (${suiYear - 1}–${suiYear}) không hợp lệ.`,
      "date",
    );
  }

  const monthStarts = newMoonJdns.slice(startMonthIdx, endMonthIdx + 1);

  let majorTermInstants: readonly { readonly jdUt: number }[];
  try {
    majorTermInstants = provider.findMajorSolarTerms(
      utc7MidnightToJdUt(firstMonthStartJdn - SOLAR_TERM_SEARCH_PADDING_DAYS, utcOffsetMinutes),
      utc7MidnightToJdUt(nextSuiStartJdn + SOLAR_TERM_SEARCH_PADDING_DAYS, utcOffsetMinutes),
    );
  } catch {
    return err(
      "DATA_UNAVAILABLE",
      "Không thể tính danh sách Trung khí từ nguồn thiên văn hiện tại.",
      "date",
    );
  }

  const majorTermJdns = majorTermInstants.map((instant) =>
    jdUtToUtc7Jdn(instant.jdUt, utcOffsetMinutes),
  );

  const monthSpans: {
    readonly startJdn: number;
    readonly endJdn: number;
    readonly daysInMonth: 29 | 30;
    readonly containsMajorSolarTerm: boolean;
  }[] = [];

  for (let i = 0; i < monthCount; i += 1) {
    const startJdn = monthStarts[i] as number;
    const nextStartJdn = monthStarts[i + 1] as number;
    const length = nextStartJdn - startJdn;
    if (length !== 29 && length !== 30) {
      return err(
        "DATA_UNAVAILABLE",
        `Độ dài tháng âm lịch tính được (${length} ngày) nằm ngoài chuẩn 29–30 ngày.`,
        "date",
      );
    }

    const endJdn = nextStartJdn - 1;
    const containsMajorSolarTerm = majorTermJdns.some(
      (termJdn) => termJdn >= startJdn && termJdn <= endJdn,
    );

    monthSpans.push({
      startJdn,
      endJdn,
      daysInMonth: length,
      containsMajorSolarTerm,
    });
  }

  let leapMonthIndex = -1;
  if (monthCount === 13) {
    // Vietnamese rule (Hoàng Xuân Hãn / S02 §4.2): first month after opening Month 11
    // that contains no Major Solar Term is the leap month.
    for (let i = 1; i < monthSpans.length; i += 1) {
      const span = monthSpans[i]!;
      if (!span.containsMajorSolarTerm) {
        leapMonthIndex = i;
        break;
      }
    }

    if (leapMonthIndex === -1) {
      return err(
        "DATA_UNAVAILABLE",
        `Chu kỳ 13 tháng (${suiYear - 1}–${suiYear}) không tìm thấy tháng thiếu Trung khí để gán tháng nhuận.`,
        "date",
      );
    }
  }

  const months: LunarMonthRecord[] = [];
  let currentLunarYear = suiYear - 1;
  let currentMonth = 11;

  for (const [i, span] of monthSpans.entries()) {
    let isLeapMonth = false;
    if (i > 0) {
      if (i === leapMonthIndex) {
        isLeapMonth = true;
      } else if (currentMonth === 12) {
        currentMonth = 1;
        currentLunarYear += 1;
      } else {
        currentMonth += 1;
      }
    }

    months.push(
      Object.freeze({
        lunarYear: currentLunarYear,
        month: currentMonth,
        isLeapMonth,
        startJdn: span.startJdn,
        endJdn: span.endJdn,
        daysInMonth: span.daysInMonth,
        containsMajorSolarTerm: span.containsMajorSolarTerm,
      }),
    );
  }

  const structure: Readonly<SuiStructure> = Object.freeze({
    suiYear,
    startSolsticeJdn,
    endSolsticeJdn,
    startJdn: firstMonthStartJdn,
    nextSuiStartJdn,
    hasLeapMonth: leapMonthIndex !== -1,
    months: Object.freeze(months),
  });

  return ok(structure);
}

/**
 * Computes (with pure per-provider memoization) the immutable `SuiStructure`
 * spanning from Winter Solstice of `suiYear - 1` (Month 11) through the month
 * immediately preceding Winter Solstice of `suiYear` (Month 10 or leap Month 10).
 */
export function getSuiStructure(
  suiYear: number,
  provider: AstronomyProvider = DEFAULT_ASTRONOMY_PROVIDER,
  utcOffsetMinutes: number = SUPPORTED_UTC_OFFSET_MINUTES,
): Result<Readonly<SuiStructure>> {
  if (!isFiniteInteger(suiYear)) {
    return err("INVALID_DATE", "Năm chu kỳ Đông chí phải là số nguyên hợp lệ.", "year");
  }

  if (typeof utcOffsetMinutes !== "number" || !Number.isFinite(utcOffsetMinutes)) {
    return err("INVALID_DATE", "Độ lệch múi giờ phải là số thực hữu hạn.");
  }

  const cache = getProviderCache(provider);
  const cacheKey = `${utcOffsetMinutes}:${suiYear}`;
  const cached = cache.get(cacheKey);
  if (cached !== undefined) {
    return ok(cached);
  }

  const built = buildSuiStructure(suiYear, provider, utcOffsetMinutes);
  if (!built.ok) {
    return built;
  }

  cache.set(cacheKey, built.data);
  return built;
}

/**
 * Returns all 12 or 13 chronological `LunarMonthRecord` entries belonging to
 * a given `lunarYear` (Months 1..10 [+ leap] from `suì(lunarYear)` and
 * Months 11..12 [+ leap] from `suì(lunarYear + 1)`).
 */
export function getLunarYearMonths(
  lunarYear: number,
  provider: AstronomyProvider = DEFAULT_ASTRONOMY_PROVIDER,
  utcOffsetMinutes: number = SUPPORTED_UTC_OFFSET_MINUTES,
): Result<readonly LunarMonthRecord[]> {
  if (!isFiniteInteger(lunarYear)) {
    return err("INVALID_DATE", "Năm âm lịch phải là số nguyên hợp lệ.", "year");
  }

  const suiCurrent = getSuiStructure(lunarYear, provider, utcOffsetMinutes);
  if (!suiCurrent.ok) {
    return suiCurrent;
  }

  const suiNext = getSuiStructure(lunarYear + 1, provider, utcOffsetMinutes);
  if (!suiNext.ok) {
    return suiNext;
  }

  const months = [
    ...suiCurrent.data.months.filter((record) => record.lunarYear === lunarYear),
    ...suiNext.data.months.filter((record) => record.lunarYear === lunarYear),
  ];

  return ok(Object.freeze(months));
}
