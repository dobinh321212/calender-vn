/**
 * Standardized error codes, error objects, and Result<T> helpers for
 * @lich-viet/calendar-engine (S03 / S11 / C01).
 *
 * Pure TypeScript only: zero framework, I/O, or system clock dependencies.
 */

export const CALENDAR_ERROR_CODES = Object.freeze([
  "INVALID_DATE",
  "OUT_OF_SUPPORTED_RANGE",
  "INVALID_LEAP_MONTH",
  "INVALID_LUNAR_DAY",
  "DATA_UNAVAILABLE",
] as const);

export type CalendarErrorCode = (typeof CALENDAR_ERROR_CODES)[number];

export type CalendarInputField = "year" | "month" | "day" | "isLeapMonth" | "date" | "range";

export type CalendarErrorDetails = Readonly<Record<string, string | number | boolean>>;

export interface CalendarError {
  readonly ok: false;
  readonly code: CalendarErrorCode;
  readonly message: string;
  readonly field?: CalendarInputField;
  readonly details?: CalendarErrorDetails;
}

export interface CalendarSuccess<T> {
  readonly ok: true;
  readonly data: T;
}

export type Result<T> = CalendarSuccess<T> | CalendarError;

export const DEFAULT_CALENDAR_ERROR_MESSAGES: Readonly<Record<CalendarErrorCode, string>> =
  Object.freeze({
    INVALID_DATE: "Ngày lịch không hợp lệ.",
    OUT_OF_SUPPORTED_RANGE: "Ngày nằm ngoài phạm vi năm hỗ trợ.",
    INVALID_LEAP_MONTH: "Tháng nhuận âm lịch không hợp lệ.",
    INVALID_LUNAR_DAY: "Ngày âm lịch không hợp lệ.",
    DATA_UNAVAILABLE: "Dữ liệu lịch hiện chưa sẵn sàng.",
  });

export function ok<T>(data: T): Result<T> {
  return Object.freeze({ ok: true as const, data });
}

export function calendarError(
  code: CalendarErrorCode,
  message?: string,
  field?: CalendarInputField,
  details?: CalendarErrorDetails,
): CalendarError {
  const safeMessage =
    typeof message === "string" && message.trim().length > 0
      ? message.trim()
      : DEFAULT_CALENDAR_ERROR_MESSAGES[code];

  const errorObject: {
    ok: false;
    code: CalendarErrorCode;
    message: string;
    field?: CalendarInputField;
    details?: CalendarErrorDetails;
  } = {
    ok: false,
    code,
    message: safeMessage,
  };

  if (field !== undefined) {
    errorObject.field = field;
  }

  if (details !== undefined) {
    errorObject.details = Object.freeze({ ...details });
  }

  return Object.freeze(errorObject);
}

export function err(
  code: CalendarErrorCode,
  message?: string,
  field?: CalendarInputField,
  details?: CalendarErrorDetails,
): CalendarError {
  return calendarError(code, message, field, details);
}

export function isOk<T>(result: Result<T>): result is CalendarSuccess<T> {
  return result.ok === true;
}

export function isErr<T>(result: Result<T>): result is CalendarError {
  return result.ok === false;
}
