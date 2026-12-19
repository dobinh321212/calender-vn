import { describe, expect, it } from "vitest";
import {
  buildDayNavigationState,
  buildDayPath,
  buildHolidaysPath,
  buildMonthNavigationState,
  buildMonthPath,
  buildYearNavigationState,
  buildYearPath,
  computeSafeEdgeTtlSeconds,
  createVietnamClockAdapter,
  DEFAULT_SOLAR_YEAR_BOUNDS,
  getGregorianDaysInMonth,
  getSafeEdgeTtlUntilVietnamMidnight,
  getSecondsUntilVietnamMidnight,
  getVietnamClockSnapshot,
  getVietnamToday,
  isGregorianLeapYear,
  parseIsoDayRouteParam,
  parseMonthDayQueryParam,
  parseMonthRouteParams,
  parseYearRouteParam,
  shiftSolarDay,
  shiftSolarMonth,
  shiftSolarYear,
  VIETNAM_TIMEZONE,
} from "@/lib/date";

describe("Vietnam ClockAdapter (Asia/Ho_Chi_Minh, UTC+7)", () => {
  it("resolves exact civil date across midnight UTC+7 regardless of host TZ (16:59:59Z vs 17:00:00Z)", () => {
    const beforeMidnightVn = new Date("2026-12-18T16:59:59.000Z"); // 23:59:59+07:00
    const atMidnightVn = new Date("2026-12-18T17:00:00.000Z"); // 00:00:00+07:00

    expect(getVietnamToday(beforeMidnightVn)).toEqual({ year: 2026, month: 12, day: 18 });
    expect(getVietnamToday(atMidnightVn)).toEqual({ year: 2026, month: 12, day: 19 });

    const beforeSnap = getVietnamClockSnapshot(beforeMidnightVn);
    expect(beforeSnap.isoString).toBe("2026-12-18T23:59:59+07:00");
    expect(beforeSnap.secondsUntilMidnight).toBe(1);
    expect(beforeSnap.safeEdgeTtlSeconds).toBe(0);
    expect(beforeSnap.nextMidnightUtcMs).toBe(Date.parse("2026-12-18T17:00:00.000Z"));

    const afterSnap = getVietnamClockSnapshot(atMidnightVn);
    expect(afterSnap.isoString).toBe("2026-12-19T00:00:00+07:00");
    expect(afterSnap.secondsUntilMidnight).toBe(86_400);
    expect(afterSnap.safeEdgeTtlSeconds).toBe(300);
    expect(afterSnap.nextMidnightUtcMs).toBe(Date.parse("2026-12-19T17:00:00.000Z"));
  });

  it("handles year rollover accurately at 2026-12-31T16:59:59Z -> 2026-12-31T17:00:00Z", () => {
    expect(getVietnamToday(new Date("2026-12-31T16:59:59.999Z"))).toEqual({
      year: 2026,
      month: 12,
      day: 31,
    });
    expect(getVietnamToday(new Date("2026-12-31T17:00:00.000Z"))).toEqual({
      year: 2027,
      month: 1,
      day: 1,
    });
  });

  it("computes secondsUntilMidnight and safeEdgeTtlSeconds with 2s margin and 5s cutoff", () => {
    // 23:59:55+07:00 -> 5s remaining -> safeEdgeTtl = 0
    const fiveSecondsLeft = new Date("2026-12-18T16:59:55.000Z");
    expect(getSecondsUntilVietnamMidnight(fiveSecondsLeft)).toBe(5);
    expect(getSafeEdgeTtlUntilVietnamMidnight(fiveSecondsLeft)).toBe(0);

    // 23:59:54+07:00 -> 6s remaining -> safeEdgeTtl = 4s
    const sixSecondsLeft = new Date("2026-12-18T16:59:54.000Z");
    expect(getSecondsUntilVietnamMidnight(sixSecondsLeft)).toBe(6);
    expect(getSafeEdgeTtlUntilVietnamMidnight(sixSecondsLeft)).toBe(4);

    // Sub-second timestamp alignment
    const subSecond = new Date("2026-12-18T16:59:50.750Z"); // 23:59:50.750+07:00
    const snap = getVietnamClockSnapshot(subSecond, 600);
    expect(snap.secondsUntilMidnight).toBe(10);
    expect(snap.safeEdgeTtlSeconds).toBe(8);
    expect(snap.nextMidnightUtcMs).toBe(Date.parse("2026-12-18T17:00:00.000Z"));

    expect(computeSafeEdgeTtlSeconds(0, 300)).toBe(0);
    expect(computeSafeEdgeTtlSeconds(100, 0)).toBe(0);
    expect(computeSafeEdgeTtlSeconds(100, 50)).toBe(50);
  });

  it("supports injectable nowProvider in createVietnamClockAdapter and rejects invalid Date", () => {
    let current = new Date("2026-06-15T10:00:00.000Z"); // 17:00:00+07:00
    const adapter = createVietnamClockAdapter(() => current);

    expect(VIETNAM_TIMEZONE).toBe("Asia/Ho_Chi_Minh");
    expect(adapter.getTodaySolar()).toEqual({ year: 2026, month: 6, day: 15 });
    expect(adapter.getNowIsoVn()).toBe("2026-06-15T17:00:00+07:00");
    expect(adapter.getSecondsUntilVnMidnight()).toBe(7 * 3600);

    current = new Date("2026-06-15T17:00:05.000Z"); // 00:00:05+07:00 next day
    expect(adapter.getTodaySolar()).toEqual({ year: 2026, month: 6, day: 16 });
    expect(adapter.getClockSnapshot().isoString).toBe("2026-06-16T00:00:05+07:00");

    expect(() => getVietnamToday(new Date("invalid"))).toThrow(RangeError);
  });
});

describe("Gregorian helpers & Strict ISO Route Parsers", () => {
  it("evaluates Gregorian century leap years accurately (1900, 2000, 2100, 2024, 2026)", () => {
    expect(isGregorianLeapYear(1900)).toBe(false);
    expect(isGregorianLeapYear(2000)).toBe(true);
    expect(isGregorianLeapYear(2100)).toBe(false);
    expect(isGregorianLeapYear(2024)).toBe(true);
    expect(isGregorianLeapYear(2026)).toBe(false);

    expect(getGregorianDaysInMonth(1900, 2)).toBe(28);
    expect(getGregorianDaysInMonth(2000, 2)).toBe(29);
    expect(getGregorianDaysInMonth(2100, 2)).toBe(28);
    expect(getGregorianDaysInMonth(2026, 4)).toBe(30);
    expect(getGregorianDaysInMonth(2026, 13)).toBeNull();
  });

  it("parses valid strict YYYY-MM-DD routes and never shifts fixed dates across midnight", () => {
    expect(parseIsoDayRouteParam("2026-12-18")).toEqual({
      ok: true,
      date: { year: 2026, month: 12, day: 18 },
      canonicalPath: "/lich-ngay/2026-12-18",
    });
    expect(parseIsoDayRouteParam("2000-02-29")).toEqual({
      ok: true,
      date: { year: 2000, month: 2, day: 29 },
      canonicalPath: "/lich-ngay/2000-02-29",
    });
    expect(parseIsoDayRouteParam("1901-01-01")).toEqual({
      ok: true,
      date: { year: 1901, month: 1, day: 1 },
      canonicalPath: "/lich-ngay/1901-01-01",
    });
    expect(parseIsoDayRouteParam("2100-12-31")).toEqual({
      ok: true,
      date: { year: 2100, month: 12, day: 31 },
      canonicalPath: "/lich-ngay/2100-12-31",
    });
  });

  it("distinguishes malformed, invalid-date (never normalizing), and out-of-range day routes", () => {
    // Malformed
    for (const malformed of ["2026-2-5", "2026/02/05", " 2026-02-05", "26-02-05", "abc", ""]) {
      const res = parseIsoDayRouteParam(malformed);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.reason).toBe("malformed");
      }
    }

    // Invalid Gregorian dates (never normalized to March or next month)
    for (const invalid of [
      "2026-02-29",
      "2026-02-30",
      "2026-02-31",
      "1900-02-29",
      "2100-02-29",
      "2026-04-31",
      "2026-13-01",
      "2026-00-10",
      "2026-01-00",
    ]) {
      const res = parseIsoDayRouteParam(invalid);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.reason).toBe("invalid-date");
      }
    }

    // Out of range (valid Gregorian, outside 1901..2100)
    for (const outOfRange of ["1900-12-31", "2101-01-01", "1850-05-01"]) {
      const res = parseIsoDayRouteParam(outOfRange, DEFAULT_SOLAR_YEAR_BOUNDS);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.reason).toBe("out-of-range");
        expect(res.canonicalInput).toBe(outOfRange);
      }
    }
  });

  it("parses month route params with canonical padding flag and rejects month 00/13/malformed", () => {
    expect(parseMonthRouteParams("2026", "03")).toEqual({
      ok: true,
      year: 2026,
      month: 3,
      needsCanonicalPadding: false,
      canonicalPath: "/lich-thang/2026/03",
    });

    expect(parseMonthRouteParams("2026", "3")).toEqual({
      ok: true,
      year: 2026,
      month: 3,
      needsCanonicalPadding: true,
      canonicalPath: "/lich-thang/2026/03",
    });

    expect(parseMonthRouteParams("2026", "13")).toMatchObject({
      ok: false,
      reason: "invalid-date",
    });
    expect(parseMonthRouteParams("2026", "00")).toMatchObject({
      ok: false,
      reason: "invalid-date",
    });
    expect(parseMonthRouteParams("26", "03")).toMatchObject({
      ok: false,
      reason: "malformed",
    });
    expect(parseMonthRouteParams("2026", "003")).toMatchObject({
      ok: false,
      reason: "malformed",
    });
    expect(parseMonthRouteParams("1900", "01")).toMatchObject({
      ok: false,
      reason: "out-of-range",
      canonicalInput: "1900/01",
    });
  });

  it("parses year route params strictly", () => {
    expect(parseYearRouteParam("2026")).toEqual({
      ok: true,
      year: 2026,
      canonicalPath: "/lich-nam/2026",
    });
    expect(parseYearRouteParam("26")).toMatchObject({ ok: false, reason: "malformed" });
    expect(parseYearRouteParam("abcd")).toMatchObject({ ok: false, reason: "malformed" });
    expect(parseYearRouteParam("1900")).toMatchObject({
      ok: false,
      reason: "out-of-range",
      canonicalInput: "1900",
    });
    expect(parseYearRouteParam("2101")).toMatchObject({
      ok: false,
      reason: "out-of-range",
      canonicalInput: "2101",
    });
  });

  it("parses ?day=DD query param on SCR-03 safely without crashing or clamping", () => {
    expect(parseMonthDayQueryParam(undefined, 2026, 12)).toEqual({
      status: "missing",
      day: null,
      invalidDayQuery: false,
      needsCanonicalPadding: false,
    });

    expect(parseMonthDayQueryParam("18", 2026, 12)).toEqual({
      status: "valid",
      day: 18,
      canonicalDay: "18",
      invalidDayQuery: false,
      needsCanonicalPadding: false,
    });

    expect(parseMonthDayQueryParam("5", 2026, 12)).toEqual({
      status: "valid",
      day: 5,
      canonicalDay: "05",
      invalidDayQuery: false,
      needsCanonicalPadding: true,
    });

    expect(parseMonthDayQueryParam("29", 2024, 2)).toMatchObject({
      status: "valid",
      day: 29,
      invalidDayQuery: false,
    });

    // Invalid day queries (never clamped to 28 or 30)
    for (const bad of ["29", "30", "31"]) {
      expect(parseMonthDayQueryParam(bad, 2026, 2)).toMatchObject({
        status: "invalid",
        day: null,
        invalidDayQuery: true,
      });
    }

    for (const bad of ["31", "0", "00", "-1", "abc", "", ["1", "2"]]) {
      expect(parseMonthDayQueryParam(bad, 2026, 4)).toMatchObject({
        status: "invalid",
        day: null,
        invalidDayQuery: true,
      });
    }

    expect(parseMonthDayQueryParam("10", 2026, 13)).toMatchObject({
      status: "invalid",
      day: null,
      invalidDayQuery: true,
      reason: "invalid-month",
    });
  });

  it("builds canonical relative URL paths without hardcoded domains", () => {
    expect(buildDayPath({ year: 2026, month: 2, day: 5 })).toBe("/lich-ngay/2026-02-05");
    expect(buildMonthPath(2026, 3)).toBe("/lich-thang/2026/03");
    expect(buildMonthPath(2026, 3, 5)).toBe("/lich-thang/2026/03?day=05");
    expect(buildYearPath(2026)).toBe("/lich-nam/2026");
    expect(buildHolidaysPath()).toBe("/ngay-le");
    expect(buildHolidaysPath(2026)).toBe("/ngay-le/2026");
    expect(buildHolidaysPath(2026, "public-holiday")).toBe("/ngay-le/2026?category=public-holiday");

    expect(() => buildDayPath({ year: 2026, month: 2, day: 29 })).toThrow(RangeError);
    expect(() => buildMonthPath(2026, 13)).toThrow(RangeError);
    expect(() => buildMonthPath(2026, 2, 30)).toThrow(RangeError);
    expect(() => buildYearPath(10000)).toThrow(RangeError);
  });
});

describe("Pure Solar Navigation Arithmetic (shiftSolarDay / Month / Year)", () => {
  it("shifts days across month transitions, leap Feb 29, non-leap century years, and year boundaries", () => {
    // Non-leap Feb 28 -> Mar 1
    expect(shiftSolarDay({ year: 2026, month: 2, day: 28 }, 1)).toEqual({
      year: 2026,
      month: 3,
      day: 1,
    });
    expect(shiftSolarDay({ year: 2026, month: 3, day: 1 }, -1)).toEqual({
      year: 2026,
      month: 2,
      day: 28,
    });

    // Leap year 2024 Feb 28 -> Feb 29 -> Mar 1
    expect(shiftSolarDay({ year: 2024, month: 2, day: 28 }, 1)).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    });
    expect(shiftSolarDay({ year: 2024, month: 2, day: 29 }, 1)).toEqual({
      year: 2024,
      month: 3,
      day: 1,
    });
    expect(shiftSolarDay({ year: 2024, month: 3, day: 1 }, -1)).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    });

    // Century leap rules (1900 non-leap, 2000 leap, 2100 non-leap)
    const wideRange = { minSolarYear: 1900, maxSolarYear: 2100 };
    expect(shiftSolarDay({ year: 1900, month: 2, day: 28 }, 1, wideRange)).toEqual({
      year: 1900,
      month: 3,
      day: 1,
    });
    expect(shiftSolarDay({ year: 2000, month: 2, day: 28 }, 1, wideRange)).toEqual({
      year: 2000,
      month: 2,
      day: 29,
    });
    expect(shiftSolarDay({ year: 2100, month: 2, day: 28 }, 1, wideRange)).toEqual({
      year: 2100,
      month: 3,
      day: 1,
    });

    // Year boundary
    expect(shiftSolarDay({ year: 2026, month: 12, day: 31 }, 1)).toEqual({
      year: 2027,
      month: 1,
      day: 1,
    });
    expect(shiftSolarDay({ year: 2027, month: 1, day: 1 }, -1)).toEqual({
      year: 2026,
      month: 12,
      day: 31,
    });

    // Range boundaries (1901-01-01 and 2100-12-31)
    expect(shiftSolarDay({ year: 1901, month: 1, day: 1 }, -1)).toBeNull();
    expect(shiftSolarDay({ year: 2100, month: 12, day: 31 }, 1)).toBeNull();

    // Never normalizes invalid input dates
    expect(shiftSolarDay({ year: 2026, month: 2, day: 29 }, 1)).toBeNull();
    expect(shiftSolarDay({ year: 2026, month: 4, day: 31 }, 0)).toBeNull();
  });

  it("shifts months across year boundaries and enforces solar year range", () => {
    expect(shiftSolarMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftSolarMonth(2027, 1, -1)).toEqual({ year: 2026, month: 12 });
    expect(shiftSolarMonth(1901, 1, -1)).toBeNull();
    expect(shiftSolarMonth(2100, 12, 1)).toBeNull();
    expect(shiftSolarMonth(2026, 13, 1)).toBeNull();
    expect(shiftSolarMonth(2026, 0, 1)).toBeNull();
  });

  it("shifts years and enforces solar year range", () => {
    expect(shiftSolarYear(2026, -1)).toBe(2025);
    expect(shiftSolarYear(2026, 1)).toBe(2027);
    expect(shiftSolarYear(1901, -1)).toBeNull();
    expect(shiftSolarYear(2100, 1)).toBeNull();
  });

  it("builds navigation states for day, month, year, and holidays modes", () => {
    const vnToday = { year: 2026, month: 12, day: 18 };

    const dayState = buildDayNavigationState({ year: 2026, month: 12, day: 31 }, vnToday);
    expect(dayState.prevHref).toBe("/lich-ngay/2026-12-30");
    expect(dayState.nextHref).toBe("/lich-ngay/2027-01-01");
    expect(dayState.todayHref).toBe("/");
    expect(dayState.isTodayActive).toBe(false);

    const monthState = buildMonthNavigationState(2026, 12, vnToday);
    expect(monthState.prevHref).toBe("/lich-thang/2026/11");
    expect(monthState.nextHref).toBe("/lich-thang/2027/01");
    expect(monthState.todayHref).toBe("/lich-thang/2026/12?day=18");
    expect(monthState.isTodayActive).toBe(true);
    expect(monthState.currentLabel).toBe("Tháng 12 năm 2026");

    const yearState = buildYearNavigationState(2026, vnToday, DEFAULT_SOLAR_YEAR_BOUNDS, {
      mode: "year",
    });
    expect(yearState.prevHref).toBe("/lich-nam/2025");
    expect(yearState.nextHref).toBe("/lich-nam/2027");
    expect(yearState.todayHref).toBe("/lich-nam/2026");
    expect(yearState.todayLabel).toBe("Năm nay");

    const holidayState = buildYearNavigationState(2026, vnToday, DEFAULT_SOLAR_YEAR_BOUNDS, {
      mode: "holidays",
    });
    expect(holidayState.prevHref).toBe("/ngay-le/2025");
    expect(holidayState.nextHref).toBe("/ngay-le/2027");
    expect(holidayState.todayHref).toBe("/ngay-le/2026");
  });
});
