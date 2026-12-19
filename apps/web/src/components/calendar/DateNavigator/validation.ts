import {
  buildDayNavigationState,
  buildDayPath,
  buildHolidaysPath,
  buildMonthNavigationState,
  buildMonthPath,
  buildYearNavigationState,
  buildYearPath,
  DEFAULT_SOLAR_YEAR_BOUNDS,
  getGregorianDaysInMonth,
  type CivilSolarDate,
  type DateNavigationState,
  type DateNavigationTarget,
  type SolarYearBounds,
} from "@/lib/date";
import type { DateNavigatorHrefInput, DateNavigatorProps } from "./types";

export interface MonthOption {
  readonly value: number;
  readonly label: string;
}

export const PICKER_MONTH_OPTIONS: readonly MonthOption[] = Array.from(
  { length: 12 },
  (_, index) => {
    const month = index + 1;
    return { value: month, label: `Tháng ${month}` };
  },
);

export type PickerValidationField = "day" | "month" | "year" | "form";

export type PickerValidationResult =
  | {
      readonly ok: true;
      readonly target: DateNavigationTarget;
    }
  | {
      readonly ok: false;
      readonly field: PickerValidationField;
      readonly message: string;
    };

export interface PickerKeyEventLike {
  readonly key: string;
  preventDefault(): void;
}

const STRICT_DIGITS_REGEX = /^\d+$/;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function pad4(value: number): string {
  return String(value).padStart(4, "0");
}

function parseStrictNonNegativeInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!STRICT_DIGITS_REGEX.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function resolveTargetHref(
  input: DateNavigatorHrefInput,
  customBuildHref?: (input: DateNavigatorHrefInput) => string,
): string {
  if (customBuildHref) {
    return customBuildHref(input);
  }

  switch (input.mode) {
    case "day":
      return buildDayPath({
        year: input.year,
        month: input.month ?? 1,
        day: input.day ?? 1,
      });
    case "month":
      return buildMonthPath(input.year, input.month ?? 1);
    case "holidays":
      return buildHolidaysPath(input.year);
    case "year":
    default:
      return buildYearPath(input.year);
  }
}

/**
 * Validates day/month/year input from `mode="day"` DatePicker strictly without
 * silently normalizing invalid Gregorian dates (e.g. `29/02/2026`, `31/04/2026`).
 */
export function validateDayPickerInput(
  rawDay: string,
  rawMonth: string,
  rawYear: string,
  range: SolarYearBounds = DEFAULT_SOLAR_YEAR_BOUNDS,
  customBuildHref?: (input: DateNavigatorHrefInput) => string,
): PickerValidationResult {
  const day = parseStrictNonNegativeInt(rawDay);
  const month = parseStrictNonNegativeInt(rawMonth);
  const year = parseStrictNonNegativeInt(rawYear);

  if (year === null) {
    return {
      ok: false,
      field: "year",
      message: `Vui lòng nhập năm hợp lệ (${range.minSolarYear}–${range.maxSolarYear}).`,
    };
  }

  if (year < range.minSolarYear || year > range.maxSolarYear) {
    return {
      ok: false,
      field: "year",
      message: `Chỉ hỗ trợ từ năm ${range.minSolarYear} đến năm ${range.maxSolarYear}.`,
    };
  }

  if (month === null || month < 1 || month > 12) {
    return {
      ok: false,
      field: "month",
      message: "Tháng dương lịch phải nằm trong khoảng từ 1 đến 12.",
    };
  }

  const maxDays = getGregorianDaysInMonth(year, month);
  if (day === null || day < 1) {
    return {
      ok: false,
      field: "day",
      message: "Vui lòng nhập ngày dương lịch hợp lệ (từ 1 trở lên).",
    };
  }

  if (maxDays === null || day > maxDays) {
    return {
      ok: false,
      field: "day",
      message: `Ngày ${pad2(day)}/${pad2(month)}/${pad4(year)} không tồn tại trên lịch Dương (tháng ${month}/${year} chỉ có ${maxDays ?? 31} ngày).`,
    };
  }

  const date: CivilSolarDate = { year, month, day };
  const href = resolveTargetHref({ mode: "day", year, month, day }, customBuildHref);

  return {
    ok: true,
    target: {
      mode: "day",
      date,
      href,
    },
  };
}

/**
 * Validates month/year input from `mode="month"` picker.
 */
export function validateMonthPickerInput(
  rawMonth: string,
  rawYear: string,
  range: SolarYearBounds = DEFAULT_SOLAR_YEAR_BOUNDS,
  customBuildHref?: (input: DateNavigatorHrefInput) => string,
): PickerValidationResult {
  const month = parseStrictNonNegativeInt(rawMonth);
  const year = parseStrictNonNegativeInt(rawYear);

  if (year === null) {
    return {
      ok: false,
      field: "year",
      message: `Vui lòng nhập năm hợp lệ (${range.minSolarYear}–${range.maxSolarYear}).`,
    };
  }

  if (year < range.minSolarYear || year > range.maxSolarYear) {
    return {
      ok: false,
      field: "year",
      message: `Chỉ hỗ trợ từ năm ${range.minSolarYear} đến năm ${range.maxSolarYear}.`,
    };
  }

  if (month === null || month < 1 || month > 12) {
    return {
      ok: false,
      field: "month",
      message: "Tháng dương lịch phải nằm trong khoảng từ 1 đến 12.",
    };
  }

  const href = resolveTargetHref({ mode: "month", year, month }, customBuildHref);

  return {
    ok: true,
    target: {
      mode: "month",
      year,
      month,
      href,
    },
  };
}

/**
 * Validates year input from `mode="year"` or `mode="holidays"` picker.
 */
export function validateYearPickerInput(
  rawYear: string,
  mode: "year" | "holidays" = "year",
  range: SolarYearBounds = DEFAULT_SOLAR_YEAR_BOUNDS,
  customBuildHref?: (input: DateNavigatorHrefInput) => string,
): PickerValidationResult {
  const year = parseStrictNonNegativeInt(rawYear);

  if (year === null) {
    return {
      ok: false,
      field: "year",
      message: `Vui lòng nhập năm hợp lệ (${range.minSolarYear}–${range.maxSolarYear}).`,
    };
  }

  if (year < range.minSolarYear || year > range.maxSolarYear) {
    return {
      ok: false,
      field: "year",
      message: `Chỉ hỗ trợ từ năm ${range.minSolarYear} đến năm ${range.maxSolarYear}.`,
    };
  }

  const href = resolveTargetHref({ mode, year }, customBuildHref);

  return {
    ok: true,
    target: {
      mode,
      year,
      href,
    },
  };
}

/**
 * Handles Escape key closing the picker dialog so focus can return to the trigger button.
 */
export function handlePickerKeyDown(event: PickerKeyEventLike, onClose: () => void): boolean {
  if (event.key === "Escape") {
    event.preventDefault();
    onClose();
    return true;
  }
  return false;
}

/**
 * Resolves full navigation state (prev/next/today links, disabled boundaries,
 * active status, and Vietnamese labels) from `DateNavigatorProps`.
 */
export function resolveDateNavigatorState(props: DateNavigatorProps): DateNavigationState {
  const range = props.supportedRange ?? DEFAULT_SOLAR_YEAR_BOUNDS;
  const activeDate = props.selectedDate ?? props.vnToday;
  const activeYear = props.year ?? activeDate.year;
  const activeMonth = props.month ?? activeDate.month;

  let base: DateNavigationState;

  if (props.mode === "day") {
    base = buildDayNavigationState(activeDate, props.vnToday, range, {
      buildHref: props.buildHref
        ? (d) => props.buildHref!({ mode: "day", year: d.year, month: d.month, day: d.day })
        : undefined,
    });
  } else if (props.mode === "month") {
    base = buildMonthNavigationState(activeYear, activeMonth, props.vnToday, range, {
      includeTodayDayQuery: !props.compact,
      todayButtonLabel: props.todayButtonLabel === "Tháng này" ? "Tháng này" : "Hôm nay",
      buildHref: props.buildHref
        ? (y, m) => props.buildHref!({ mode: "month", year: y, month: m })
        : undefined,
    });
  } else {
    base = buildYearNavigationState(activeYear, props.vnToday, range, {
      mode: props.mode,
      buildHref: props.buildHref
        ? (y) => props.buildHref!({ mode: props.mode, year: y })
        : undefined,
    });
  }

  const prevHref = props.prevHref !== undefined ? props.prevHref : base.prevHref;
  const nextHref = props.nextHref !== undefined ? props.nextHref : base.nextHref;
  const todayHref = props.todayHref !== undefined ? props.todayHref : base.todayHref;

  return {
    ...base,
    currentLabel: props.currentLabel ?? base.currentLabel,
    todayLabel: props.todayButtonLabel ?? base.todayLabel,
    prevHref,
    nextHref,
    todayHref,
    isPrevDisabled: prevHref === null,
    isNextDisabled: nextHref === null,
  };
}
