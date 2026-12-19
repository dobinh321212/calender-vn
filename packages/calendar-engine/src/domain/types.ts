/**
 * Pure immutable domain value objects, DTOs, and port contracts for
 * @lich-viet/calendar-engine (S02 / S03 / S04 / S05 / S11 / C01).
 *
 * Invariants:
 * - Civil dates only (never Unix timestamps or local machine Date instances).
 * - Lunar leap months are represented exclusively via `isLeapMonth: boolean`;
 *   `month = 13` is strictly forbidden.
 * - Cultural fields (`FR-07`) are always wrapped in `CulturalInfo<T>` and
 *   default to `unavailable` until verified by independent fixtures (`C07`–`C09`).
 */

import type { Result } from "./errors";

/** Gregorian civil date (no timestamp, no machine timezone). */
export interface SolarDate {
  readonly year: number;
  readonly month: number; // Integer 1..12
  readonly day: number; // Integer 1..daysInSolarMonth(year, month)
}

/** Vietnamese lunar civil date; month = 13 is strictly forbidden. */
export interface LunarDate {
  readonly year: number; // May equal minSolarYear - 1 for early solar year days
  readonly month: number; // Integer 1..12
  readonly day: number; // Integer 1..29 or 1..30
  readonly isLeapMonth: boolean;
}

/** ISO weekday convention (A01 / ADR-005): Monday = 1 .. Sunday = 7. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Supported week start options (default and MVP fixed value: 1 = Monday). */
export type WeekStartsOn = 1 | 7;

export type SupportedTimezone = "Asia/Ho_Chi_Minh";
export type UtcOffsetMinutes = 420;

export interface SupportedYearRange {
  readonly minSolarYear: number;
  readonly maxSolarYear: number;
}

/** Alias kept for parity with F03 data contracts and S11 interfaces. */
export type SolarYearRange = SupportedYearRange;
export type SolarRange = SupportedYearRange;

export interface CalendarConfig {
  readonly timezone: SupportedTimezone;
  readonly utcOffsetMinutes: UtcOffsetMinutes;
  readonly weekStartsOn: 1;
  readonly minSolarYear: number;
  readonly maxSolarYear: number;
  readonly astronomicalBufferYears: 2;
  readonly verifiedSolarRange: SupportedYearRange | null;
  readonly engineVersion: string;
  readonly rulesVersion: string;
}

export type DataStatus = "verified" | "unavailable";

export interface VerifiedCulturalInfo<T> {
  readonly status: "verified";
  readonly value: T;
  readonly sourceIds: readonly string[];
  readonly rulesVersion: string;
}

export interface UnavailableCulturalInfo {
  readonly status: "unavailable";
  readonly reason: string;
}

export type CulturalInfo<T> = VerifiedCulturalInfo<T> | UnavailableCulturalInfo;

export type CanChiConventionId = "vn-canchi-tet-lunar-v1" | "vn-canchi-tietkhi-v1";

export interface CanChi {
  readonly year: string;
  readonly month: string;
  readonly day: string;
  readonly conventionId: CanChiConventionId;
}

export interface SolarTermInfo {
  readonly name: string;
  readonly isTransitionDay: boolean;
  readonly transitionAt?: string; // ISO-8601 with +07:00 offset when isTransitionDay === true
  readonly previousTermName?: string; // S04: solar term effective from 00:00 until transitionAt
  readonly startedOn?: SolarDate; // S04: civil date when current solar term started
}

export type HourChiName =
  "Tý" | "Sửu" | "Dần" | "Mão" | "Thìn" | "Tỵ" | "Ngọ" | "Mùi" | "Thân" | "Dậu" | "Tuất" | "Hợi";

export type HourGroupKey =
  "ty" | "suu" | "dan" | "mao" | "thin" | "ti" | "ngo" | "mui" | "than" | "dau" | "tuat" | "hoi";

export type HourSegmentRole = "after-midnight" | "before-midnight" | "full";
export type HourRangeType = "good" | "other";

/** Civil-day hour segment [0..1440) minutes (13 segments/day under H1 convention, S04). */
export interface HourRange {
  readonly startMinute: number; // 0..1439
  readonly endMinuteExclusive: number; // 1..1440
  readonly chiName: HourChiName;
  readonly label: string;
  readonly type: HourRangeType;
  readonly hourGroupKey?: HourGroupKey;
  readonly segmentRole?: HourSegmentRole;
}

export type HolidayCategory = "public-holiday" | "commemoration" | "tradition";
export type HolidayBasis = "solar" | "lunar" | "official-announcement";
export type LeapMonthPolicy = "regular-only" | "leap-only" | "both";
export type HolidaySignificance = "major" | "standard" | "monthly-observance";
export type OfficialDayOffScope = "all" | "public-sector" | "note-enterprise";

export interface HolidayOccurrence {
  readonly id: string;
  readonly ruleKey: string;
  readonly title: string;
  readonly shortNote?: string;
  readonly solarDate: SolarDate;
  readonly lunarDate: LunarDate;
  readonly category: HolidayCategory;
  readonly dateBasis: HolidayBasis;
  readonly significance: HolidaySignificance;
  readonly isOfficialDayOff: boolean;
  readonly appliesTo?: OfficialDayOffScope;
  readonly announcementRef?: string;
  readonly isLeapMonthOccurrence: boolean;
  readonly sourceIds: readonly string[];
  readonly rulesVersion: string;
}

export type RangeCoverage = "full-in-range" | "partial-in-range" | "out-of-range";

export interface LunarMonthOption {
  readonly lunarYear: number;
  readonly month: number; // 1..12
  readonly isLeapMonth: boolean;
  readonly daysInMonth: 29 | 30;
  readonly label: string;
  readonly solarStart: SolarDate;
  readonly solarEnd: SolarDate;
  readonly rangeCoverage: RangeCoverage;
}

export interface DayInfo {
  readonly solar: SolarDate;
  readonly lunar: LunarDate;
  readonly weekday: Weekday;
  readonly isToday?: boolean;
  readonly canChi: CulturalInfo<CanChi>;
  readonly solarTerm: CulturalInfo<SolarTermInfo>;
  readonly auspiciousHours: CulturalInfo<readonly HourRange[]>;
  readonly holidays: readonly HolidayOccurrence[];
  readonly rulesVersion: string;
}

export interface MonthCell {
  readonly solar: SolarDate;
  readonly lunar: LunarDate | null;
  readonly weekday: Weekday;
  readonly isCurrentMonth: boolean;
  readonly isInSupportedRange: boolean;
  readonly isBoundaryDisabled: boolean;
  readonly holidays: readonly HolidayOccurrence[];
  readonly hasHoliday: boolean;
}

export interface MonthGrid {
  readonly year: number;
  readonly month: number; // 1..12
  readonly weekStartsOn: 1;
  readonly weeks: readonly (readonly MonthCell[])[];
  readonly rulesVersion: string;
}

export interface YearMonthSummary {
  readonly month: number; // 1..12
  readonly firstWeekday: Weekday;
  readonly daysInMonth: 28 | 29 | 30 | 31;
  readonly holidayDates: readonly SolarDate[];
}

export interface YearOverview {
  readonly year: number;
  readonly isSolarLeapYear: boolean;
  readonly months: readonly YearMonthSummary[];
  readonly majorHolidays: readonly HolidayOccurrence[];
  readonly rulesVersion: string;
}

/** Absolute astronomical instant in Julian Date (Universal Time), internal to astronomy/lunar/solar-terms. */
export interface AstronomicalInstant {
  readonly jdUt: number;
}

export interface SolarTermEvent {
  readonly termIndex: number; // 0..23; 0 = Xuân phân (0°), 18 = Đông chí (270°)
  readonly longitudeDeg: number;
  readonly instant: AstronomicalInstant;
}

/** Port isolating the astronomy calculation backend (`astronomy-engine` MIT, ADR-007). */
export interface AstronomyProvider {
  readonly providerId: string;
  findNewMoons(startJdUt: number, endJdUt: number): readonly AstronomicalInstant[];
  findMajorSolarTerms(startJdUt: number, endJdUt: number): readonly AstronomicalInstant[];
  findSolarTerms?(startJdUt: number, endJdUt: number): readonly SolarTermEvent[];
  getSunEclipticLongitude(instant: AstronomicalInstant): number;
}

/** Core CalendarEngine contract (S03 §5.1 / S11 §2.2). */
export interface CalendarEngine {
  readonly config: CalendarConfig;
  readonly rulesVersion: string;
  validateSolarDate(input: SolarDate): Result<SolarDate>;
  validateLunarDate(input: LunarDate): Result<LunarDate>;
  solarToLunar(input: SolarDate): Result<LunarDate>;
  lunarToSolar(input: LunarDate): Result<SolarDate>;
  getLunarMonthOptions(lunarYear: number): Result<readonly LunarMonthOption[]>;
  getDayInfo(input: SolarDate): Result<DayInfo>;
  getMonthGrid(year: number, month: number): Result<MonthGrid>;
  getYearOverview(year: number): Result<YearOverview>;
  getHolidays(solarYear: number): Result<readonly HolidayOccurrence[]>;
}
