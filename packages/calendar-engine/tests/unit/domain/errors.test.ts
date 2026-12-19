import { describe, expect, it } from "vitest";
import {
  CALENDAR_ERROR_CODES,
  DEFAULT_CALENDAR_ERROR_MESSAGES,
  calendarError,
  err,
  isErr,
  isOk,
  ok,
  type CalendarErrorCode,
  type Result,
} from "../../../src/domain";

describe("domain/errors", () => {
  it("exposes all 5 canonical CalendarErrorCode values as a frozen tuple", () => {
    expect(CALENDAR_ERROR_CODES).toEqual([
      "INVALID_DATE",
      "OUT_OF_SUPPORTED_RANGE",
      "INVALID_LEAP_MONTH",
      "INVALID_LUNAR_DAY",
      "DATA_UNAVAILABLE",
    ]);
    expect(Object.isFrozen(CALENDAR_ERROR_CODES)).toBe(true);
    expect(Object.isFrozen(DEFAULT_CALENDAR_ERROR_MESSAGES)).toBe(true);

    for (const code of CALENDAR_ERROR_CODES) {
      expect(DEFAULT_CALENDAR_ERROR_MESSAGES[code].length).toBeGreaterThan(0);
    }
  });

  it("creates frozen ok Result objects and narrows with isOk / isErr", () => {
    const result: Result<number> = ok(2026);
    expect(isOk(result)).toBe(true);
    expect(isErr(result)).toBe(false);
    expect(Object.isFrozen(result)).toBe(true);

    if (isOk(result)) {
      expect(result.data).toBe(2026);
    }
  });

  it("creates frozen CalendarError objects with custom message, field, and details", () => {
    const errorResult = err("INVALID_DATE", "  Ngày 31/02 không tồn tại.  ", "day", {
      day: 31,
      month: 2,
      valid: false,
    });

    expect(isOk(errorResult)).toBe(false);
    expect(isErr(errorResult)).toBe(true);
    expect(Object.isFrozen(errorResult)).toBe(true);
    expect(Object.isFrozen(errorResult.details)).toBe(true);
    expect(errorResult).toEqual({
      ok: false,
      code: "INVALID_DATE",
      message: "Ngày 31/02 không tồn tại.",
      field: "day",
      details: { day: 31, month: 2, valid: false },
    });
  });

  it("falls back to safe Vietnamese default message when message is omitted or blank", () => {
    const codes: readonly CalendarErrorCode[] = CALENDAR_ERROR_CODES;
    for (const code of codes) {
      const fromUndefined = calendarError(code);
      const fromWhitespace = err(code, "   ");

      expect(fromUndefined.ok).toBe(false);
      expect(fromUndefined.code).toBe(code);
      expect(fromUndefined.message).toBe(DEFAULT_CALENDAR_ERROR_MESSAGES[code]);
      expect("field" in fromUndefined).toBe(false);
      expect("details" in fromUndefined).toBe(false);

      expect(fromWhitespace.message).toBe(DEFAULT_CALENDAR_ERROR_MESSAGES[code]);
    }
  });

  it("supports optional field without details and optional details without field", () => {
    const withFieldOnly = calendarError(
      "INVALID_LEAP_MONTH",
      "Không có tháng nhuận.",
      "isLeapMonth",
    );
    expect(withFieldOnly.field).toBe("isLeapMonth");
    expect("details" in withFieldOnly).toBe(false);

    const withDetailsOnly = calendarError("DATA_UNAVAILABLE", "Snapshot thiếu.", undefined, {
      retryable: true,
    });
    expect("field" in withDetailsOnly).toBe(false);
    expect(withDetailsOnly.details).toEqual({ retryable: true });
  });
});
