import type {
  HolidayCategoryCountsDto,
  HolidayCategoryFilterDto,
  HolidayOccurrenceDto,
} from "@/lib/calendar";

export interface HolidaysFilterOption {
  readonly value: HolidayCategoryFilterDto;
  readonly label: string;
}

export const HOLIDAY_CATEGORY_FILTERS: readonly HolidaysFilterOption[] = Object.freeze([
  { value: "all", label: "Tất cả" },
  { value: "public-holiday", label: "Ngày lễ" },
  { value: "commemoration", label: "Kỷ niệm" },
  { value: "tradition", label: "Truyền thống" },
]);

export interface ParsedHolidaysFilterQuery {
  readonly category: HolidayCategoryFilterDto;
  readonly includeMonthly: boolean;
  readonly hasFilterQuery: boolean;
  readonly invalidFilterQuery: boolean;
}

export interface HolidaysMonthGroup {
  readonly month: number;
  readonly label: string;
  readonly items: readonly HolidayOccurrenceDto[];
}

function pad4(value: number): string {
  return String(value).padStart(4, "0");
}

function compareSolarAsc(a: HolidayOccurrenceDto, b: HolidayOccurrenceDto): number {
  if (a.solarDate.year !== b.solarDate.year) {
    return a.solarDate.year - b.solarDate.year;
  }
  if (a.solarDate.month !== b.solarDate.month) {
    return a.solarDate.month - b.solarDate.month;
  }
  return a.solarDate.day - b.solarDate.day;
}

/**
 * Strictly parses URL query parameters `?category=` and `?includeMonthly=` for `SCR-06` (`/ngay-le/YYYY`).
 * Never throws on malformed values; falls back safely to defaults and flags `invalidFilterQuery`.
 */
export function parseHolidaysFilterQuery(searchParams?: {
  readonly category?: string | string[];
  readonly includeMonthly?: string | string[];
}): ParsedHolidaysFilterQuery {
  const rawCategory = searchParams?.category;
  const rawIncludeMonthly = searchParams?.includeMonthly;
  const hasFilterQuery = rawCategory !== undefined || rawIncludeMonthly !== undefined;

  let category: HolidayCategoryFilterDto = "all";
  let invalidCategory = false;

  if (rawCategory !== undefined) {
    if (Array.isArray(rawCategory)) {
      invalidCategory = true;
    } else {
      const normalized = rawCategory.trim().toLowerCase();
      if (
        normalized === "all" ||
        normalized === "public-holiday" ||
        normalized === "commemoration" ||
        normalized === "tradition"
      ) {
        category = normalized;
      } else {
        invalidCategory = true;
      }
    }
  }

  let includeMonthly = false;
  let invalidIncludeMonthly = false;

  if (rawIncludeMonthly !== undefined) {
    if (Array.isArray(rawIncludeMonthly)) {
      invalidIncludeMonthly = true;
    } else {
      const normalized = rawIncludeMonthly.trim().toLowerCase();
      if (normalized === "1" || normalized === "true") {
        includeMonthly = true;
      } else if (normalized === "0" || normalized === "false") {
        includeMonthly = false;
      } else {
        invalidIncludeMonthly = true;
      }
    }
  }

  return {
    category,
    includeMonthly,
    hasFilterQuery,
    invalidFilterQuery: invalidCategory || invalidIncludeMonthly,
  };
}

/**
 * Builds canonical or filtered `/ngay-le/YYYY` path omitting default `category=all`
 * and `includeMonthly=false` values.
 */
export function buildHolidaysFilterPath(
  year: number,
  options: {
    readonly category?: HolidayCategoryFilterDto;
    readonly includeMonthly?: boolean;
  } = {},
): string {
  const basePath = `/ngay-le/${pad4(year)}`;
  const params = new URLSearchParams();

  if (options.category && options.category !== "all") {
    params.set("category", options.category);
  }

  if (options.includeMonthly === true) {
    params.set("includeMonthly", "1");
  }

  const query = params.toString();
  return query.length > 0 ? `${basePath}?${query}` : basePath;
}

/**
 * Filters `HolidayOccurrenceDto[]` by `category` and `includeMonthly` without mutating input.
 */
export function filterHolidayOccurrences(
  items: readonly HolidayOccurrenceDto[],
  options: {
    readonly category: HolidayCategoryFilterDto;
    readonly includeMonthly: boolean;
  },
): readonly HolidayOccurrenceDto[] {
  return items.filter((occ) => {
    if (!options.includeMonthly && occ.significance === "monthly-observance") {
      return false;
    }
    if (options.category !== "all" && occ.category !== options.category) {
      return false;
    }
    return true;
  });
}

/**
 * Counts holiday occurrences per category respecting `includeMonthly`.
 */
export function countHolidaysByCategory(
  items: readonly HolidayOccurrenceDto[],
  includeMonthly: boolean,
): HolidayCategoryCountsDto {
  let all = 0;
  let publicHoliday = 0;
  let commemoration = 0;
  let tradition = 0;

  for (const occ of items) {
    if (!includeMonthly && occ.significance === "monthly-observance") {
      continue;
    }
    all += 1;
    if (occ.category === "public-holiday") {
      publicHoliday += 1;
    } else if (occ.category === "commemoration") {
      commemoration += 1;
    } else if (occ.category === "tradition") {
      tradition += 1;
    }
  }

  return {
    all,
    "public-holiday": publicHoliday,
    commemoration,
    tradition,
  };
}

/**
 * Groups `HolidayOccurrenceDto[]` into ascending solar months (`1..12`),
 * sorting items ascending by `solarDate` while keeping engine order on same-day ties.
 */
export function groupHolidaysByMonth(
  items: readonly HolidayOccurrenceDto[],
): readonly HolidaysMonthGroup[] {
  if (items.length === 0) {
    return [];
  }

  const sorted = items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const cmp = compareSolarAsc(a.item, b.item);
      return cmp !== 0 ? cmp : a.index - b.index;
    })
    .map((entry) => entry.item);

  const buckets = new Map<number, HolidayOccurrenceDto[]>();
  for (const occ of sorted) {
    const month = occ.solarDate.month;
    let bucket = buckets.get(month);
    if (!bucket) {
      bucket = [];
      buckets.set(month, bucket);
    }
    bucket.push(occ);
  }

  const groups: HolidaysMonthGroup[] = [];
  for (let month = 1; month <= 12; month += 1) {
    const bucket = buckets.get(month);
    if (bucket && bucket.length > 0) {
      groups.push({
        month,
        label: `THÁNG ${month}`,
        items: bucket,
      });
    }
  }

  return groups;
}
