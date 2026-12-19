/**
 * Pure Gregorian civil-date navigation arithmetic and state builders for UI
 * components (`DateNavigator`, `DatePicker`, `CompactMonthGrid`).
 *
 * Pure TypeScript only: zero imports from `@lich-viet/calendar-engine` or
 * `src/server/**` (enforced by `eslint.config.mjs` Boundary Rule 2), and zero
 * reliance on `Date` / host system timezone.
 */

import type { CivilSolarDate } from "./clock";
import {
  buildDayPath,
  buildHolidaysPath,
  buildMonthPath,
  buildYearPath,
  DEFAULT_SOLAR_YEAR_BOUNDS,
  getGregorianDaysInMonth,
  type SolarYearBounds,
} from "./route-parser";

export type DateNavigatorMode = "day" | "month" | "year" | "holidays";

export type DateNavigationTarget =
  | {
      readonly mode: "day";
      readonly date: CivilSolarDate;
      readonly href: string;
    }
  | {
      readonly mode: "month";
      readonly year: number;
      readonly month: number;
      readonly href: string;
    }
  | {
      readonly mode: "year" | "holidays";
      readonly year: number;
      readonly href: string;
    };

export interface DateNavigationState {
  readonly mode: DateNavigatorMode;
  readonly currentLabel: string;
  readonly compactLabel: string;
  readonly prevLabel: string;
  readonly nextLabel: string;
  readonly todayLabel: "Hôm nay" | "Tháng này" | "Năm nay";
  readonly prevHref: string | null;
  readonly nextHref: string | null;
  readonly todayHref: string;
  readonly prevTarget: DateNavigationTarget | null;
  readonly nextTarget: DateNavigationTarget | null;
  readonly todayTarget: DateNavigationTarget;
  readonly isPrevDisabled: boolean;
  readonly isNextDisabled: boolean;
  readonly isTodayActive: boolean;
}

export interface DayNavigationOptions {
  readonly buildHref?: (date: CivilSolarDate) => string;
  readonly buildTodayHref?: (vnToday: CivilSolarDate) => string;
}

export interface MonthNavigationOptions {
  readonly includeTodayDayQuery?: boolean;
  readonly todayButtonLabel?: "Hôm nay" | "Tháng này";
  readonly buildHref?: (year: number, month: number) => string;
  readonly buildTodayHref?: (vnToday: CivilSolarDate) => string;
}

export interface YearNavigationOptions {
  readonly mode?: "year" | "holidays";
  readonly buildHref?: (year: number) => string;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function pad4(value: number): string {
  return String(value).padStart(4, "0");
}

function isValidBounds(range: SolarYearBounds): boolean {
  return (
    Number.isSafeInteger(range.minSolarYear) &&
    Number.isSafeInteger(range.maxSolarYear) &&
    range.minSolarYear >= 1 &&
    range.maxSolarYear <= 9999 &&
    range.minSolarYear <= range.maxSolarYear
  );
}

function isValidCivilSolarDate(date: CivilSolarDate): boolean {
  const maxDays = getGregorianDaysInMonth(date.year, date.month);
  return (
    maxDays !== null &&
    date.year >= 1 &&
    date.year <= 9999 &&
    Number.isSafeInteger(date.day) &&
    date.day >= 1 &&
    date.day <= maxDays
  );
}

/**
 * Converts a valid proleptic Gregorian civil date to an integer day count
 * relative to 1970-01-01 using Howard Hinnant's civil-from-days algorithm.
 * Never touches `Date` or host timezone.
 */
function daysFromCivil(year: number, month: number, day: number): number {
  const y = year - (month <= 2 ? 1 : 0);
  const era = Math.floor(y >= 0 ? y / 400 : (y - 399) / 400);
  const yoe = y - era * 400; // [0, 399]
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1; // [0, 365]
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy; // [0, 146096]
  return era * 146097 + doe - 719468;
}

/**
 * Converts an integer day count relative to 1970-01-01 back to a proleptic
 * Gregorian civil date (`{ year, month, day }`).
 */
function civilFromDays(z: number): CivilSolarDate {
  const shifted = z + 719468;
  const era = Math.floor(shifted >= 0 ? shifted / 146097 : (shifted - 146096) / 146097);
  const doe = shifted - era * 146097; // [0, 146096]
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  ); // [0, 399]
  const y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100)); // [0, 365]
  const mp = Math.floor((5 * doy + 2) / 153); // [0, 11]
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1; // [1, 31]
  const month = mp + (mp < 10 ? 3 : -9); // [1, 12]
  const year = y + (month <= 2 ? 1 : 0);
  return Object.freeze({ year, month, day });
}

/**
 * Shifts a valid Gregorian civil date by `deltaDays`, returning `null` if the
 * input date is invalid or if the target falls outside `[minSolarYear..maxSolarYear]`.
 */
export function shiftSolarDay(
  date: CivilSolarDate,
  deltaDays: number,
  range: SolarYearBounds = DEFAULT_SOLAR_YEAR_BOUNDS,
): CivilSolarDate | null {
  if (!isValidBounds(range) || !Number.isSafeInteger(deltaDays) || !isValidCivilSolarDate(date)) {
    return null;
  }

  const shifted = civilFromDays(daysFromCivil(date.year, date.month, date.day) + deltaDays);
  if (shifted.year < range.minSolarYear || shifted.year > range.maxSolarYear) {
    return null;
  }

  return shifted;
}

/**
 * Shifts `(year, month)` by `deltaMonths`, returning `null` if invalid or if
 * the resulting year falls outside `[minSolarYear..maxSolarYear]`.
 */
export function shiftSolarMonth(
  year: number,
  month: number,
  deltaMonths: number,
  range: SolarYearBounds = DEFAULT_SOLAR_YEAR_BOUNDS,
): { readonly year: number; readonly month: number } | null {
  if (
    !isValidBounds(range) ||
    !Number.isSafeInteger(year) ||
    !Number.isSafeInteger(month) ||
    !Number.isSafeInteger(deltaMonths) ||
    month < 1 ||
    month > 12
  ) {
    return null;
  }

  const totalMonths = year * 12 + (month - 1) + deltaMonths;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (((totalMonths % 12) + 12) % 12) + 1;

  if (targetYear < range.minSolarYear || targetYear > range.maxSolarYear) {
    return null;
  }

  return Object.freeze({ year: targetYear, month: targetMonth });
}

/**
 * Shifts `year` by `deltaYears`, returning `null` if invalid or outside
 * `[minSolarYear..maxSolarYear]`.
 */
export function shiftSolarYear(
  year: number,
  deltaYears: number,
  range: SolarYearBounds = DEFAULT_SOLAR_YEAR_BOUNDS,
): number | null {
  if (!isValidBounds(range) || !Number.isSafeInteger(year) || !Number.isSafeInteger(deltaYears)) {
    return null;
  }

  const targetYear = year + deltaYears;
  if (targetYear < range.minSolarYear || targetYear > range.maxSolarYear) {
    return null;
  }

  return targetYear;
}

/**
 * Builds navigation state (prev/next/today hrefs, disabled boundaries, labels)
 * for `mode="day"` (`SCR-01` & `SCR-02`).
 */
export function buildDayNavigationState(
  date: CivilSolarDate,
  vnToday: CivilSolarDate,
  range: SolarYearBounds = DEFAULT_SOLAR_YEAR_BOUNDS,
  options: DayNavigationOptions = {},
): DateNavigationState {
  const resolveHref = options.buildHref ?? buildDayPath;
  const prevDate = shiftSolarDay(date, -1, range);
  const nextDate = shiftSolarDay(date, 1, range);

  const prevHref = prevDate ? resolveHref(prevDate) : null;
  const nextHref = nextDate ? resolveHref(nextDate) : null;
  const todayHref = options.buildTodayHref ? options.buildTodayHref(vnToday) : "/";

  const currentLabel = `${pad2(date.day)}/${pad2(date.month)}/${pad4(date.year)}`;
  const isTodayActive =
    date.year === vnToday.year && date.month === vnToday.month && date.day === vnToday.day;

  return {
    mode: "day",
    currentLabel,
    compactLabel: currentLabel,
    prevLabel: "Ngày trước",
    nextLabel: "Ngày sau",
    todayLabel: "Hôm nay",
    prevHref,
    nextHref,
    todayHref,
    prevTarget: prevDate && prevHref ? { mode: "day", date: prevDate, href: prevHref } : null,
    nextTarget: nextDate && nextHref ? { mode: "day", date: nextDate, href: nextHref } : null,
    todayTarget: { mode: "day", date: vnToday, href: todayHref },
    isPrevDisabled: prevHref === null,
    isNextDisabled: nextHref === null,
    isTodayActive,
  };
}

/**
 * Builds navigation state for `mode="month"` (`SCR-03` & `SCR-01` compact grid).
 */
export function buildMonthNavigationState(
  year: number,
  month: number,
  vnToday: CivilSolarDate,
  range: SolarYearBounds = DEFAULT_SOLAR_YEAR_BOUNDS,
  options: MonthNavigationOptions = {},
): DateNavigationState {
  const resolveHref = options.buildHref ?? ((y: number, m: number) => buildMonthPath(y, m));
  const includeTodayDayQuery = options.includeTodayDayQuery ?? true;

  const prevMonth = shiftSolarMonth(year, month, -1, range);
  const nextMonth = shiftSolarMonth(year, month, 1, range);

  const prevHref = prevMonth ? resolveHref(prevMonth.year, prevMonth.month) : null;
  const nextHref = nextMonth ? resolveHref(nextMonth.year, nextMonth.month) : null;

  const defaultTodayHref = includeTodayDayQuery
    ? buildMonthPath(vnToday.year, vnToday.month, vnToday.day)
    : buildMonthPath(vnToday.year, vnToday.month);
  const todayHref = options.buildTodayHref ? options.buildTodayHref(vnToday) : defaultTodayHref;

  const isTodayActive = year === vnToday.year && month === vnToday.month;

  return {
    mode: "month",
    currentLabel: `Tháng ${month} năm ${pad4(year)}`,
    compactLabel: `Tháng ${pad2(month)}/${pad4(year)}`,
    prevLabel: "Tháng trước",
    nextLabel: "Tháng sau",
    todayLabel: options.todayButtonLabel ?? "Hôm nay",
    prevHref,
    nextHref,
    todayHref,
    prevTarget:
      prevMonth && prevHref
        ? { mode: "month", year: prevMonth.year, month: prevMonth.month, href: prevHref }
        : null,
    nextTarget:
      nextMonth && nextHref
        ? { mode: "month", year: nextMonth.year, month: nextMonth.month, href: nextHref }
        : null,
    todayTarget: {
      mode: "month",
      year: vnToday.year,
      month: vnToday.month,
      href: todayHref,
    },
    isPrevDisabled: prevHref === null,
    isNextDisabled: nextHref === null,
    isTodayActive,
  };
}

/**
 * Builds navigation state for `mode="year"` (`SCR-04`) and `mode="holidays"` (`SCR-06`).
 */
export function buildYearNavigationState(
  year: number,
  vnToday: CivilSolarDate,
  range: SolarYearBounds = DEFAULT_SOLAR_YEAR_BOUNDS,
  options: YearNavigationOptions = {},
): DateNavigationState {
  const mode = options.mode ?? "year";
  const resolveHref =
    options.buildHref ??
    (mode === "holidays" ? (y: number) => buildHolidaysPath(y) : (y: number) => buildYearPath(y));

  const prevYear = shiftSolarYear(year, -1, range);
  const nextYear = shiftSolarYear(year, 1, range);

  const prevHref = prevYear !== null ? resolveHref(prevYear) : null;
  const nextHref = nextYear !== null ? resolveHref(nextYear) : null;
  const todayHref = resolveHref(vnToday.year);

  const isTodayActive = year === vnToday.year;

  return {
    mode,
    currentLabel: `Năm ${pad4(year)}`,
    compactLabel: pad4(year),
    prevLabel: "Năm trước",
    nextLabel: "Năm sau",
    todayLabel: "Năm nay",
    prevHref,
    nextHref,
    todayHref,
    prevTarget: prevYear !== null && prevHref ? { mode, year: prevYear, href: prevHref } : null,
    nextTarget: nextYear !== null && nextHref ? { mode, year: nextYear, href: nextHref } : null,
    todayTarget: { mode, year: vnToday.year, href: todayHref },
    isPrevDisabled: prevHref === null,
    isNextDisabled: nextHref === null,
    isTodayActive,
  };
}
