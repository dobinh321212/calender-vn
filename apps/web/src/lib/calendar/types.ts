/**
 * Pure TypeScript UI DTO contracts for Lịch Việt Web (`apps/web/src/lib/calendar`).
 *
 * Architecture Boundary (`eslint.config.mjs` Boundary Rule 2):
 * - Zero imports from `@lich-viet/calendar-engine`, `@prisma/*`, or `src/server/**`.
 * - Structurally 100% compatible with `DayInfo`, `MonthGrid`, `YearOverview`,
 *   `HolidayOccurrence`, `RuleSourceRecord`, `DayViewDto`, and `CalendarMetaDto`
 *   returned by `@lich-viet/calendar-engine` and `CalendarService`.
 * - Leap lunar months strictly use `isLeapMonth: boolean` (`month = 13` is forbidden).
 */

/** Gregorian civil date DTO (`Asia/Ho_Chi_Minh`, no timestamp). */
export interface SolarDateDto {
  readonly year: number;
  readonly month: number; // Integer 1..12
  readonly day: number; // Integer 1..daysInSolarMonth(year, month)
}

/** Vietnamese lunar civil date DTO; `month = 13` is strictly forbidden. */
export interface LunarDateDto {
  readonly year: number;
  readonly month: number; // Integer 1..12
  readonly day: number; // Integer 1..29 or 1..30
  readonly isLeapMonth: boolean;
}

/** ISO weekday convention: Monday = 1 .. Sunday = 7. */
export type WeekdayDto = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface SolarRangeDto {
  readonly minSolarYear: number;
  readonly maxSolarYear: number;
}

export type DataStatusDto = "verified" | "unavailable";

export interface VerifiedCulturalInfoDto<T> {
  readonly status: "verified";
  readonly value: T;
  readonly sourceIds: readonly string[];
  readonly rulesVersion: string;
}

export interface UnavailableCulturalInfoDto {
  readonly status: "unavailable";
  readonly reason: string;
}

export type CulturalInfoDto<T> = VerifiedCulturalInfoDto<T> | UnavailableCulturalInfoDto;

export type CanChiConventionIdDto = "vn-canchi-tet-lunar-v1" | "vn-canchi-tietkhi-v1";

export interface CanChiDto {
  readonly year: string;
  readonly month: string;
  readonly day: string;
  readonly conventionId: CanChiConventionIdDto;
}

export interface SolarTermInfoDto {
  readonly name: string;
  readonly isTransitionDay: boolean;
  readonly transitionAt?: string;
  readonly previousTermName?: string;
  readonly startedOn?: SolarDateDto;
}

export type HourChiNameDto =
  "Tý" | "Sửu" | "Dần" | "Mão" | "Thìn" | "Tỵ" | "Ngọ" | "Mùi" | "Thân" | "Dậu" | "Tuất" | "Hợi";

export type HourGroupKeyDto =
  "ty" | "suu" | "dan" | "mao" | "thin" | "ti" | "ngo" | "mui" | "than" | "dau" | "tuat" | "hoi";

export type HourSegmentRoleDto = "after-midnight" | "before-midnight" | "full";
export type HourRangeTypeDto = "good" | "other";

/** Civil-day hour segment `[0..1440)` minutes (`H1-civil-day` 13 segments). */
export interface HourRangeDto {
  readonly startMinute: number;
  readonly endMinuteExclusive: number;
  readonly chiName: HourChiNameDto;
  readonly label: string;
  readonly type: HourRangeTypeDto;
  readonly hourGroupKey?: HourGroupKeyDto;
  readonly segmentRole?: HourSegmentRoleDto;
}

export type HolidayCategoryDto = "public-holiday" | "commemoration" | "tradition";
export type HolidayBasisDto = "solar" | "lunar" | "official-announcement";
export type HolidaySignificanceDto = "major" | "standard" | "monthly-observance";
export type OfficialDayOffScopeDto = "all" | "public-sector" | "note-enterprise";

export interface HolidayOccurrenceDto {
  readonly id: string;
  readonly ruleKey: string;
  readonly title: string;
  readonly shortNote?: string;
  readonly solarDate: SolarDateDto;
  readonly lunarDate: LunarDateDto;
  readonly category: HolidayCategoryDto;
  readonly dateBasis: HolidayBasisDto;
  readonly significance: HolidaySignificanceDto;
  readonly isOfficialDayOff: boolean;
  readonly appliesTo?: OfficialDayOffScopeDto;
  readonly announcementRef?: string;
  readonly isLeapMonthOccurrence: boolean;
  readonly sourceIds: readonly string[];
  readonly rulesVersion: string;
}

export interface DayInfoDto {
  readonly solar: SolarDateDto;
  readonly lunar: LunarDateDto;
  readonly weekday: WeekdayDto;
  readonly isToday?: boolean;
  readonly canChi: CulturalInfoDto<CanChiDto>;
  readonly solarTerm: CulturalInfoDto<SolarTermInfoDto>;
  readonly auspiciousHours: CulturalInfoDto<readonly HourRangeDto[]>;
  readonly holidays: readonly HolidayOccurrenceDto[];
  readonly rulesVersion: string;
}

export interface MonthCellDto {
  readonly solar: SolarDateDto;
  readonly lunar: LunarDateDto | null;
  readonly weekday: WeekdayDto;
  readonly isCurrentMonth: boolean;
  readonly isInSupportedRange: boolean;
  readonly isBoundaryDisabled: boolean;
  readonly holidays: readonly HolidayOccurrenceDto[];
  readonly hasHoliday: boolean;
  readonly isToday?: boolean;
}

export interface MonthGridDto {
  readonly year: number;
  readonly month: number;
  readonly weekStartsOn: 1;
  readonly weeks: readonly (readonly MonthCellDto[])[];
  readonly rulesVersion: string;
  readonly todaySolar?: SolarDateDto;
}

export interface YearMonthSummaryDto {
  readonly month: number;
  readonly firstWeekday: WeekdayDto;
  readonly daysInMonth: 28 | 29 | 30 | 31;
  readonly holidayDates: readonly SolarDateDto[];
}

export interface YearOverviewDto {
  readonly year: number;
  readonly isSolarLeapYear: boolean;
  readonly months: readonly YearMonthSummaryDto[];
  readonly majorHolidays: readonly HolidayOccurrenceDto[];
  readonly rulesVersion: string;
  readonly todaySolar?: SolarDateDto;
  readonly isCurrentYear?: boolean;
}

export interface YearViewDto {
  readonly overview: YearOverviewDto;
  readonly vnToday: SolarDateDto;
  readonly supportedRange: SolarRangeDto;
  readonly meta: CalendarMetaDto;
}

export type HolidayCategoryFilterDto = "all" | HolidayCategoryDto;

export interface HolidayCategoryCountsDto {
  readonly all: number;
  readonly "public-holiday": number;
  readonly commemoration: number;
  readonly tradition: number;
}

export interface HolidaysViewDto {
  readonly year: number;
  readonly items: readonly HolidayOccurrenceDto[];
  readonly hasOfficialOverrides: boolean;
  readonly sources: readonly RuleSourceDto[];
  readonly counts: HolidayCategoryCountsDto;
  readonly vnToday: SolarDateDto;
  readonly supportedRange: SolarRangeDto;
  readonly meta: CalendarMetaDto;
}

export type RuleLifecycleStatusDto = "draft" | "published" | "retired";

export type RuleSourceTypeDto =
  "legal-statute" | "gov-announcement" | "astronomical-ephemeris" | "editorial-reference";

export interface RuleSourceDto {
  readonly id: string;
  readonly sourceKey: string;
  readonly title: string;
  readonly publisher: string;
  readonly sourceType: RuleSourceTypeDto;
  readonly version: string;
  readonly license: string;
  readonly referenceUrl?: string;
  readonly accessedAt: string;
  readonly reviewedAt?: string;
  readonly reviewedBy?: string;
  readonly status: RuleLifecycleStatusDto;
}

export interface CalendarMetaDto {
  readonly timezone: "Asia/Ho_Chi_Minh";
  readonly utcOffsetMinutes: 420;
  readonly weekStartsOn: 1;
  readonly engineVersion: string;
  readonly rulesVersion: string;
  readonly supportedSolarRange: SolarRangeDto;
  readonly verifiedSolarRange: SolarRangeDto | null;
  readonly culturalAvailability: {
    readonly canChi: DataStatusDto;
    readonly solarTerm: DataStatusDto;
    readonly auspiciousHours: DataStatusDto;
    readonly disclaimer: string;
  };
  readonly sources: readonly RuleSourceDto[];
}

export interface DayNavigationLinksDto {
  readonly prevDate: SolarDateDto | null;
  readonly nextDate: SolarDateDto | null;
  readonly monthPath: string;
}

export interface DayViewDto {
  readonly dayInfo: DayInfoDto;
  readonly navigation: DayNavigationLinksDto;
}

export interface MonthNavigationLinksDto {
  readonly prevMonth: { readonly year: number; readonly month: number } | null;
  readonly nextMonth: { readonly year: number; readonly month: number } | null;
  readonly yearPath: string;
}

export interface MonthViewDto {
  readonly grid: MonthGridDto;
  readonly todaySolar: SolarDateDto;
  readonly selectedDay: number;
  readonly selectedDayInfo: DayInfoDto;
  readonly selectedDayView: DayViewDto;
  readonly monthHolidays: readonly HolidayOccurrenceDto[];
  readonly monthEvents: readonly HolidayOccurrenceDto[];
  readonly navigation: MonthNavigationLinksDto;
  readonly meta: CalendarMetaDto;
}

export type UpcomingHolidayDto = HolidayOccurrenceDto;

export interface HomeViewDto {
  readonly todaySolar: SolarDateDto;
  readonly nextVnMidnightUtcMs: number;
  readonly today: DayViewDto;
  readonly monthGrid: MonthGridDto;
  readonly upcomingHolidays: readonly UpcomingHolidayDto[];
  readonly meta: CalendarMetaDto;
}

export type HolidayBadgeVariant =
  | "official-day-off"
  | "annotate-swap"
  | "public-holiday"
  | "commemoration"
  | "monthly-observance"
  | "tradition";

export interface HolidayBadgeMeta {
  readonly variant: HolidayBadgeVariant;
  readonly label: string;
  readonly description: string;
}

export type CalendarCellVisualState =
  | "boundary-disabled"
  | "outside-month"
  | "today-selected"
  | "today"
  | "selected"
  | "holiday"
  | "default";

export interface CellHolidayMarkerMeta {
  readonly variant: HolidayBadgeVariant;
  readonly primaryHoliday: HolidayOccurrenceDto;
  readonly totalCount: number;
  readonly extraCount: number;
  readonly badgeLabel: string;
  readonly compactText: string;
  readonly ariaSummary: string;
  readonly hasOfficialDayOff: boolean;
  readonly hasAnnotateSwap: boolean;
}

export type LunarRangeCoverageDto = "full-in-range" | "partial-in-range" | "out-of-range";

/** Lunar month entry for a given lunar year (`month = 1..12` + `isLeapMonth`). */
export interface LunarMonthOptionDto {
  readonly lunarYear: number;
  readonly month: number; // Integer 1..12 (never 13)
  readonly isLeapMonth: boolean;
  readonly daysInMonth: 29 | 30;
  readonly label: string;
  readonly solarStart: SolarDateDto;
  readonly solarEnd: SolarDateDto;
  readonly rangeCoverage: LunarRangeCoverageDto;
}

export interface LunarMonthsDto {
  readonly lunarYear: number;
  readonly months: readonly LunarMonthOptionDto[];
}

export interface SolarToLunarResultDto {
  readonly solar: SolarDateDto;
  readonly lunar: LunarDateDto;
  readonly weekday: WeekdayDto;
  readonly isToday?: boolean;
  readonly lunarLabelVi: string;
  readonly canChi: CulturalInfoDto<CanChiDto>;
  readonly holidays: readonly HolidayOccurrenceDto[];
  readonly dayDetailPath: string;
  readonly rulesVersion: string;
}

export interface LunarToSolarResultDto {
  readonly lunar: LunarDateDto;
  readonly solar: SolarDateDto;
  readonly weekday: WeekdayDto;
  readonly isToday?: boolean;
  readonly lunarLabelVi: string;
  readonly canChi: CulturalInfoDto<CanChiDto>;
  readonly holidays: readonly HolidayOccurrenceDto[];
  readonly dayDetailPath: string;
  readonly rulesVersion: string;
}

export type ApiErrorCodeDto =
  | "INVALID_DATE"
  | "OUT_OF_SUPPORTED_RANGE"
  | "INVALID_LEAP_MONTH"
  | "INVALID_LUNAR_DAY"
  | "DATA_UNAVAILABLE"
  | "INVALID_QUERY_PARAM"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export interface ApiResponseMetaDto {
  readonly rulesVersion: string;
  readonly engineVersion: string;
  readonly timezone: "Asia/Ho_Chi_Minh";
  readonly supportedRange: SolarRangeDto;
  readonly verifiedRange: SolarRangeDto | null;
  readonly requestId: string;
}

export interface ApiErrorResponseDto {
  readonly error: {
    readonly code: ApiErrorCodeDto;
    readonly message: string;
    readonly fields?: Readonly<Record<string, string>>;
  };
  readonly meta: {
    readonly requestId: string;
  };
}

export interface ApiSuccessResponseDto<T> {
  readonly data: T;
  readonly meta: ApiResponseMetaDto;
}
