import { describe, expect, it } from "vitest";
import {
  DEFAULT_CALENDAR_CONFIG,
  JDN_EPOCH_1970_01_01,
  JDN_EPOCH_2000_01_01,
  WEEKDAY_LABELS_VI,
  addSolarDays,
  compareSolarDates,
  diffSolarDays,
  formatSolarDateIso,
  formatSolarDateVi,
  getDaysInSolarMonth,
  getSolarWeekday,
  getSolarWeekdayUnbounded,
  getWeekdayLabelVi,
  isErr,
  isLeapSolarYear,
  isOk,
  jdnToSolar,
  parseSolarDateIso,
  solarToJdn,
  validateSolarDate,
  validateSolarDateUnbounded,
  type SolarDate,
  type Weekday,
} from "../../../src/index";

describe("solar/gregorian — isLeapSolarYear", () => {
  it("identifies regular leap years, century non-leap years, and 400-year leap years", () => {
    expect(isLeapSolarYear(1904)).toBe(true);
    expect(isLeapSolarYear(1996)).toBe(true);
    expect(isLeapSolarYear(2000)).toBe(true);
    expect(isLeapSolarYear(2024)).toBe(true);
    expect(isLeapSolarYear(2400)).toBe(true);

    expect(isLeapSolarYear(1800)).toBe(false);
    expect(isLeapSolarYear(1900)).toBe(false);
    expect(isLeapSolarYear(1901)).toBe(false);
    expect(isLeapSolarYear(2025)).toBe(false);
    expect(isLeapSolarYear(2026)).toBe(false);
    expect(isLeapSolarYear(2100)).toBe(false);
    expect(isLeapSolarYear(2200)).toBe(false);
  });

  it("returns false for non-finite or non-integer inputs", () => {
    expect(isLeapSolarYear(Number.NaN)).toBe(false);
    expect(isLeapSolarYear(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isLeapSolarYear(Number.NEGATIVE_INFINITY)).toBe(false);
    expect(isLeapSolarYear(2024.5)).toBe(false);
    expect(isLeapSolarYear(Number.MAX_SAFE_INTEGER + 1)).toBe(false);
    expect(isLeapSolarYear("2024" as unknown as number)).toBe(false);
  });
});

describe("solar/gregorian — getDaysInSolarMonth", () => {
  it("returns exact 28/29/30/31 day counts for all 12 months across common, leap, and century years", () => {
    const commonYearMonths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const leapYearMonths = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

    for (let month = 1; month <= 12; month += 1) {
      expect(getDaysInSolarMonth(2025, month)).toBe(commonYearMonths[month - 1]);
      expect(getDaysInSolarMonth(2024, month)).toBe(leapYearMonths[month - 1]);
    }

    expect(getDaysInSolarMonth(1900, 2)).toBe(28);
    expect(getDaysInSolarMonth(2000, 2)).toBe(29);
    expect(getDaysInSolarMonth(2100, 2)).toBe(28);
    expect(getDaysInSolarMonth(2400, 2)).toBe(29);
  });

  it("returns null for invalid years or out-of-bound months", () => {
    expect(getDaysInSolarMonth(2026, 0)).toBeNull();
    expect(getDaysInSolarMonth(2026, -1)).toBeNull();
    expect(getDaysInSolarMonth(2026, 13)).toBeNull();
    expect(getDaysInSolarMonth(2026, 2.5)).toBeNull();
    expect(getDaysInSolarMonth(2026, Number.NaN)).toBeNull();
    expect(getDaysInSolarMonth(Number.NaN, 2)).toBeNull();
    expect(getDaysInSolarMonth(2026.5, 2)).toBeNull();
    expect(getDaysInSolarMonth(Number.POSITIVE_INFINITY, 1)).toBeNull();
  });
});

describe("solar/gregorian — validateSolarDate & validateSolarDateUnbounded", () => {
  it("accepts valid Gregorian dates within [1901..2100] and returns frozen copies", () => {
    const validDates: readonly SolarDate[] = [
      { year: 1901, month: 1, day: 1 },
      { year: 2000, month: 2, day: 29 },
      { year: 2024, month: 2, day: 29 },
      { year: 2026, month: 2, day: 28 },
      { year: 2026, month: 4, day: 30 },
      { year: 2100, month: 2, day: 28 },
      { year: 2100, month: 12, day: 31 },
    ];

    for (const date of validDates) {
      const result = validateSolarDate(date);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.data).toEqual(date);
        expect(Object.isFrozen(result.data)).toBe(true);
      }
    }
  });

  it("never silently normalizes invalid Gregorian dates (returns INVALID_DATE)", () => {
    const invalidCalendarDates: readonly { date: SolarDate; maxDays: number }[] = [
      { date: { year: 2026, month: 2, day: 29 }, maxDays: 28 },
      { date: { year: 2026, month: 2, day: 31 }, maxDays: 28 },
      { date: { year: 1900, month: 2, day: 29 }, maxDays: 28 },
      { date: { year: 2100, month: 2, day: 29 }, maxDays: 28 },
      { date: { year: 2026, month: 4, day: 31 }, maxDays: 30 },
      { date: { year: 2026, month: 6, day: 31 }, maxDays: 30 },
      { date: { year: 2026, month: 9, day: 31 }, maxDays: 30 },
      { date: { year: 2026, month: 11, day: 31 }, maxDays: 30 },
      { date: { year: 2024, month: 2, day: 30 }, maxDays: 29 },
    ];

    for (const { date, maxDays } of invalidCalendarDates) {
      const bounded = validateSolarDate(date);
      expect(isErr(bounded)).toBe(true);
      if (isErr(bounded)) {
        expect(bounded.code).toBe("INVALID_DATE");
        expect(bounded.field).toBe("day");
        expect(bounded.details).toEqual({
          year: date.year,
          month: date.month,
          day: date.day,
          maxDays,
        });
      }

      const unbounded = validateSolarDateUnbounded(date);
      expect(isErr(unbounded) && unbounded.code).toBe("INVALID_DATE");
    }
  });

  it("enforces D-S03-02 precedence: INVALID_DATE before OUT_OF_SUPPORTED_RANGE", () => {
    const badOutOfRange = validateSolarDate({ year: 1800, month: 2, day: 31 });
    expect(isErr(badOutOfRange)).toBe(true);
    if (isErr(badOutOfRange)) {
      expect(badOutOfRange.code).toBe("INVALID_DATE");
      expect(badOutOfRange.field).toBe("day");
    }

    const badCenturyOutOfRange = validateSolarDate({ year: 1900, month: 2, day: 29 });
    expect(isErr(badCenturyOutOfRange) && badCenturyOutOfRange.code).toBe("INVALID_DATE");

    const badShapeOutOfRange = validateSolarDate({ year: 1800, month: 13, day: 1 });
    expect(isErr(badShapeOutOfRange) && badShapeOutOfRange.code).toBe("INVALID_DATE");

    const validBelowRange = validateSolarDate({ year: 1800, month: 1, day: 1 });
    expect(isErr(validBelowRange)).toBe(true);
    if (isErr(validBelowRange)) {
      expect(validBelowRange.code).toBe("OUT_OF_SUPPORTED_RANGE");
      expect(validBelowRange.field).toBe("year");
    }

    const valid1900 = validateSolarDate({ year: 1900, month: 2, day: 28 });
    expect(isErr(valid1900) && valid1900.code).toBe("OUT_OF_SUPPORTED_RANGE");

    const validAboveRange = validateSolarDate({ year: 2101, month: 1, day: 1 });
    expect(isErr(validAboveRange) && validAboveRange.code).toBe("OUT_OF_SUPPORTED_RANGE");
  });

  it("allows astronomical buffer dates in validateSolarDateUnbounded and respects custom config ranges", () => {
    const bufferDates: readonly SolarDate[] = [
      { year: 1899, month: 1, day: 1 },
      { year: 1900, month: 12, day: 31 },
      { year: 2101, month: 1, day: 15 },
      { year: 2102, month: 12, day: 31 },
    ];

    for (const date of bufferDates) {
      expect(isOk(validateSolarDateUnbounded(date))).toBe(true);
      const bounded = validateSolarDate(date);
      expect(isErr(bounded) && bounded.code).toBe("OUT_OF_SUPPORTED_RANGE");
    }

    const narrowConfig = { minSolarYear: 2020, maxSolarYear: 2030 };
    expect(isOk(validateSolarDate({ year: 2025, month: 6, day: 15 }, narrowConfig))).toBe(true);
    const outOfNarrow = validateSolarDate({ year: 2019, month: 12, day: 31 }, narrowConfig);
    expect(isErr(outOfNarrow) && outOfNarrow.code).toBe("OUT_OF_SUPPORTED_RANGE");
  });

  it("rejects malformed shapes with INVALID_DATE", () => {
    for (const input of [null, undefined, "2026-02-17", 20260217, [], { year: 2026, month: 1 }]) {
      const res = validateSolarDate(input);
      expect(isErr(res) && res.code).toBe("INVALID_DATE");
    }
  });
});

describe("solar/gregorian — solarToJdn & jdnToSolar", () => {
  it("matches canonical astronomical JDN epochs and range boundaries", () => {
    expect(solarToJdn({ year: 2000, month: 1, day: 1 })).toBe(JDN_EPOCH_2000_01_01);
    expect(solarToJdn({ year: 2000, month: 1, day: 1 })).toBe(2451545);
    expect(jdnToSolar(2451545)).toEqual({ year: 2000, month: 1, day: 1 });

    expect(solarToJdn({ year: 1970, month: 1, day: 1 })).toBe(JDN_EPOCH_1970_01_01);
    expect(solarToJdn({ year: 1970, month: 1, day: 1 })).toBe(2440588);
    expect(jdnToSolar(2440588)).toEqual({ year: 1970, month: 1, day: 1 });

    const startJdn = solarToJdn({ year: 1901, month: 1, day: 1 });
    const endJdn = solarToJdn({ year: 2100, month: 12, day: 31 });
    expect(startJdn).toBe(2415386);
    expect(endJdn).toBe(2488434);
    expect(endJdn - startJdn + 1).toBe(73_049);
    expect(jdnToSolar(startJdn)).toEqual({ year: 1901, month: 1, day: 1 });
    expect(jdnToSolar(endJdn)).toEqual({ year: 2100, month: 12, day: 31 });
  });

  it("satisfies exhaustive round-trip, strict monotonicity, and weekday continuity for all 73,049 days in 1901..2100", () => {
    let expectedJdn = solarToJdn({
      year: DEFAULT_CALENDAR_CONFIG.minSolarYear,
      month: 1,
      day: 1,
    });
    let expectedWeekday: Weekday = getSolarWeekdayUnbounded({
      year: DEFAULT_CALENDAR_CONFIG.minSolarYear,
      month: 1,
      day: 1,
    });
    let totalDays = 0;

    for (
      let year = DEFAULT_CALENDAR_CONFIG.minSolarYear;
      year <= DEFAULT_CALENDAR_CONFIG.maxSolarYear;
      year += 1
    ) {
      for (let month = 1; month <= 12; month += 1) {
        const daysInMonth = getDaysInSolarMonth(year, month);
        expect(daysInMonth).not.toBeNull();
        const maxDay = daysInMonth as number;

        for (let day = 1; day <= maxDay; day += 1) {
          const date: SolarDate = { year, month, day };
          const jdn = solarToJdn(date);
          if (jdn !== expectedJdn) {
            expect(jdn).toBe(expectedJdn);
          }

          const roundTrip = jdnToSolar(jdn);
          if (
            roundTrip.year !== year ||
            roundTrip.month !== month ||
            roundTrip.day !== day ||
            !Object.isFrozen(roundTrip)
          ) {
            expect(roundTrip).toEqual(date);
            expect(Object.isFrozen(roundTrip)).toBe(true);
          }

          const weekday = getSolarWeekdayUnbounded(date);
          if (weekday !== expectedWeekday) {
            expect(weekday).toBe(expectedWeekday);
          }

          expectedJdn += 1;
          expectedWeekday = ((expectedWeekday % 7) + 1) as Weekday;
          totalDays += 1;
        }
      }
    }

    expect(totalDays).toBe(73_049);
  });

  it("throws RangeError on invalid dates or non-integer JDN inputs", () => {
    expect(() => solarToJdn({ year: 2026, month: 2, day: 31 })).toThrow(RangeError);
    expect(() => solarToJdn({ year: 1900, month: 2, day: 29 })).toThrow(RangeError);
    expect(() => jdnToSolar(Number.NaN)).toThrow(RangeError);
    expect(() => jdnToSolar(2451545.5)).toThrow(RangeError);
    expect(() => jdnToSolar(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe("solar/gregorian — weekday calculations & Vietnamese labels", () => {
  it("computes ISO weekday (Mon=1..Sun=7) accurately across reference dates, week cycles, leap days, and year transitions", () => {
    const knownWeekdays: readonly { date: SolarDate; weekday: Weekday; label: string }[] = [
      { date: { year: 2000, month: 1, day: 1 }, weekday: 6, label: "Thứ Bảy" },
      { date: { year: 1970, month: 1, day: 1 }, weekday: 4, label: "Thứ Năm" },
      { date: { year: 2026, month: 2, day: 16 }, weekday: 1, label: "Thứ Hai" },
      { date: { year: 2026, month: 2, day: 17 }, weekday: 2, label: "Thứ Ba" },
      { date: { year: 2026, month: 2, day: 18 }, weekday: 3, label: "Thứ Tư" },
      { date: { year: 2026, month: 2, day: 19 }, weekday: 4, label: "Thứ Năm" },
      { date: { year: 2026, month: 2, day: 20 }, weekday: 5, label: "Thứ Sáu" },
      { date: { year: 2026, month: 2, day: 21 }, weekday: 6, label: "Thứ Bảy" },
      { date: { year: 2026, month: 2, day: 22 }, weekday: 7, label: "Chủ Nhật" },
      { date: { year: 2026, month: 12, day: 17 }, weekday: 4, label: "Thứ Năm" },
      { date: { year: 2026, month: 12, day: 18 }, weekday: 5, label: "Thứ Sáu" },
      { date: { year: 2024, month: 2, day: 29 }, weekday: 4, label: "Thứ Năm" },
      { date: { year: 2025, month: 12, day: 31 }, weekday: 3, label: "Thứ Tư" },
      { date: { year: 2026, month: 1, day: 1 }, weekday: 4, label: "Thứ Năm" },
    ];

    for (const { date, weekday, label } of knownWeekdays) {
      expect(getSolarWeekdayUnbounded(date)).toBe(weekday);
      const bounded = getSolarWeekday(date);
      expect(isOk(bounded)).toBe(true);
      if (isOk(bounded)) {
        expect(bounded.data).toBe(weekday);
        expect(getWeekdayLabelVi(bounded.data)).toBe(label);
      }
    }

    expect(getSolarWeekdayUnbounded({ year: 1900, month: 1, day: 1 })).toBe(1);
    expect(Object.isFrozen(WEEKDAY_LABELS_VI)).toBe(true);
  });

  it("rejects invalid or out-of-range dates in getSolarWeekday and invalid weekdays in getWeekdayLabelVi", () => {
    const invalid = getSolarWeekday({ year: 2026, month: 2, day: 31 });
    expect(isErr(invalid) && invalid.code).toBe("INVALID_DATE");

    const outOfRange = getSolarWeekday({ year: 1900, month: 1, day: 1 });
    expect(isErr(outOfRange) && outOfRange.code).toBe("OUT_OF_SUPPORTED_RANGE");

    expect(() => getSolarWeekdayUnbounded({ year: 2026, month: 2, day: 29 })).toThrow(RangeError);
    expect(() => getWeekdayLabelVi(0 as Weekday)).toThrow(RangeError);
    expect(() => getWeekdayLabelVi(8 as Weekday)).toThrow(RangeError);
    expect(() => getWeekdayLabelVi(1.5 as Weekday)).toThrow(RangeError);
    expect(() => getWeekdayLabelVi(Number.NaN as Weekday)).toThrow(RangeError);
  });
});

describe("solar/gregorian — compareSolarDates, diffSolarDays & addSolarDays", () => {
  it("compares dates chronologically by year, month, and day", () => {
    expect(
      compareSolarDates({ year: 2025, month: 12, day: 31 }, { year: 2026, month: 1, day: 1 }),
    ).toBe(-1);
    expect(
      compareSolarDates({ year: 2026, month: 1, day: 1 }, { year: 2025, month: 12, day: 31 }),
    ).toBe(1);
    expect(
      compareSolarDates({ year: 2026, month: 2, day: 28 }, { year: 2026, month: 3, day: 1 }),
    ).toBe(-1);
    expect(
      compareSolarDates({ year: 2026, month: 3, day: 1 }, { year: 2026, month: 2, day: 28 }),
    ).toBe(1);
    expect(
      compareSolarDates({ year: 2026, month: 2, day: 16 }, { year: 2026, month: 2, day: 17 }),
    ).toBe(-1);
    expect(
      compareSolarDates({ year: 2026, month: 2, day: 17 }, { year: 2026, month: 2, day: 16 }),
    ).toBe(1);
    expect(
      compareSolarDates({ year: 2026, month: 2, day: 17 }, { year: 2026, month: 2, day: 17 }),
    ).toBe(0);

    const unsorted: SolarDate[] = [
      { year: 2026, month: 12, day: 18 },
      { year: 1901, month: 1, day: 1 },
      { year: 2026, month: 2, day: 16 },
      { year: 2024, month: 2, day: 29 },
    ];
    expect([...unsorted].sort(compareSolarDates)).toEqual([
      { year: 1901, month: 1, day: 1 },
      { year: 2024, month: 2, day: 29 },
      { year: 2026, month: 2, day: 16 },
      { year: 2026, month: 12, day: 18 },
    ]);

    expect(() =>
      compareSolarDates({ year: 2026, month: 2, day: 31 }, { year: 2026, month: 3, day: 1 }),
    ).toThrow(RangeError);
    expect(() =>
      compareSolarDates({ year: 2026, month: 3, day: 1 }, { year: 2026, month: 2, day: 31 }),
    ).toThrow(RangeError);
  });

  it("computes civil day differences via JDN without timestamp math", () => {
    expect(
      diffSolarDays({ year: 2024, month: 3, day: 1 }, { year: 2024, month: 2, day: 28 }),
    ).toEqual({
      ok: true,
      data: 2,
    });
    expect(
      diffSolarDays({ year: 2025, month: 3, day: 1 }, { year: 2025, month: 2, day: 28 }),
    ).toEqual({
      ok: true,
      data: 1,
    });
    expect(
      diffSolarDays({ year: 2025, month: 2, day: 28 }, { year: 2025, month: 3, day: 1 }),
    ).toEqual({
      ok: true,
      data: -1,
    });
    expect(
      diffSolarDays({ year: 2026, month: 2, day: 17 }, { year: 2026, month: 2, day: 17 }),
    ).toEqual({
      ok: true,
      data: 0,
    });
    expect(
      diffSolarDays({ year: 2100, month: 12, day: 31 }, { year: 1901, month: 1, day: 1 }),
    ).toEqual({
      ok: true,
      data: 73_048,
    });
    expect(
      diffSolarDays({ year: 1901, month: 1, day: 1 }, { year: 1900, month: 12, day: 31 }),
    ).toEqual({
      ok: true,
      data: 1,
    });

    const badA = diffSolarDays({ year: 2026, month: 2, day: 31 }, { year: 2026, month: 3, day: 1 });
    expect(isErr(badA) && badA.code).toBe("INVALID_DATE");

    const badB = diffSolarDays({ year: 2026, month: 3, day: 1 }, { year: 1900, month: 2, day: 29 });
    expect(isErr(badB) && badB.code).toBe("INVALID_DATE");
  });

  it("adds and subtracts days across month, leap day, year transitions, and enforces supported boundaries", () => {
    expect(addSolarDays({ year: 2024, month: 2, day: 28 }, 1)).toEqual({
      ok: true,
      data: { year: 2024, month: 2, day: 29 },
    });
    expect(addSolarDays({ year: 2024, month: 2, day: 29 }, 1)).toEqual({
      ok: true,
      data: { year: 2024, month: 3, day: 1 },
    });
    expect(addSolarDays({ year: 2024, month: 3, day: 1 }, -1)).toEqual({
      ok: true,
      data: { year: 2024, month: 2, day: 29 },
    });
    expect(addSolarDays({ year: 2025, month: 2, day: 28 }, 1)).toEqual({
      ok: true,
      data: { year: 2025, month: 3, day: 1 },
    });
    expect(addSolarDays({ year: 2025, month: 3, day: 1 }, -1)).toEqual({
      ok: true,
      data: { year: 2025, month: 2, day: 28 },
    });
    expect(addSolarDays({ year: 2025, month: 12, day: 31 }, 1)).toEqual({
      ok: true,
      data: { year: 2026, month: 1, day: 1 },
    });
    expect(addSolarDays({ year: 2026, month: 1, day: 1 }, -1)).toEqual({
      ok: true,
      data: { year: 2025, month: 12, day: 31 },
    });
    expect(addSolarDays({ year: 1901, month: 1, day: 1 }, 0)).toEqual({
      ok: true,
      data: { year: 1901, month: 1, day: 1 },
    });
    expect(addSolarDays({ year: 1901, month: 1, day: 1 }, 73_048)).toEqual({
      ok: true,
      data: { year: 2100, month: 12, day: 31 },
    });
    expect(addSolarDays({ year: 2100, month: 12, day: 31 }, -73_048)).toEqual({
      ok: true,
      data: { year: 1901, month: 1, day: 1 },
    });

    const belowMin = addSolarDays({ year: 1901, month: 1, day: 1 }, -1);
    expect(isErr(belowMin) && belowMin.code).toBe("OUT_OF_SUPPORTED_RANGE");

    const aboveMax = addSolarDays({ year: 2100, month: 12, day: 31 }, 1);
    expect(isErr(aboveMax) && aboveMax.code).toBe("OUT_OF_SUPPORTED_RANGE");

    const invalidDate = addSolarDays({ year: 2026, month: 2, day: 31 }, 1);
    expect(isErr(invalidDate) && invalidDate.code).toBe("INVALID_DATE");

    const invalidDelta = addSolarDays({ year: 2026, month: 2, day: 16 }, 1.5);
    expect(isErr(invalidDelta)).toBe(true);
    if (isErr(invalidDelta)) {
      expect(invalidDelta.code).toBe("INVALID_DATE");
      expect(invalidDelta.field).toBe("day");
    }

    const nanDelta = addSolarDays({ year: 2026, month: 2, day: 16 }, Number.NaN);
    expect(isErr(nanDelta) && nanDelta.code).toBe("INVALID_DATE");

    const overflowDelta = addSolarDays({ year: 2026, month: 2, day: 16 }, Number.MAX_SAFE_INTEGER);
    expect(isErr(overflowDelta)).toBe(true);
    if (isErr(overflowDelta)) {
      expect(overflowDelta.code).toBe("OUT_OF_SUPPORTED_RANGE");
      expect(overflowDelta.field).toBe("range");
    }
  });
});

describe("solar/gregorian — ISO & Vietnamese formatting and strict parsing", () => {
  it("formats valid Gregorian dates to ISO YYYY-MM-DD and Vietnamese DD/MM/YYYY", () => {
    expect(formatSolarDateIso({ year: 2026, month: 2, day: 5 })).toBe("2026-02-05");
    expect(formatSolarDateIso({ year: 1901, month: 1, day: 1 })).toBe("1901-01-01");
    expect(formatSolarDateIso({ year: 2100, month: 12, day: 31 })).toBe("2100-12-31");
    expect(formatSolarDateIso({ year: 5, month: 1, day: 9 })).toBe("0005-01-09");

    expect(formatSolarDateVi({ year: 2026, month: 2, day: 16 })).toBe("16/02/2026");
    expect(formatSolarDateVi({ year: 1901, month: 1, day: 5 })).toBe("05/01/1901");
    expect(formatSolarDateVi({ year: 2100, month: 12, day: 31 })).toBe("31/12/2100");

    expect(() => formatSolarDateIso({ year: 2026, month: 2, day: 31 })).toThrow(RangeError);
    expect(() => formatSolarDateIso({ year: -1, month: 1, day: 1 })).toThrow(RangeError);
    expect(() => formatSolarDateIso({ year: 10000, month: 1, day: 1 })).toThrow(RangeError);
    expect(() => formatSolarDateVi({ year: 1900, month: 2, day: 29 })).toThrow(RangeError);
    expect(() => formatSolarDateVi({ year: 10000, month: 1, day: 1 })).toThrow(RangeError);
  });

  it("strictly parses ISO YYYY-MM-DD strings without normalization and enforces range bounds", () => {
    const parsed = parseSolarDateIso("2026-02-16");
    expect(isOk(parsed)).toBe(true);
    if (isOk(parsed)) {
      expect(parsed.data).toEqual({ year: 2026, month: 2, day: 16 });
      expect(Object.isFrozen(parsed.data)).toBe(true);
    }

    expect(parseSolarDateIso("2000-02-29")).toEqual({
      ok: true,
      data: { year: 2000, month: 2, day: 29 },
    });

    const malformedInputs: readonly unknown[] = [
      null,
      undefined,
      20260216,
      "",
      "2026-2-5",
      "2026-2-1",
      "2026-02-5",
      "26-02-05",
      " 2026-02-05",
      "2026-02-05 ",
      "2026/02/05",
      "2026-02-05T00:00:00Z",
      "abcd-02-05",
    ];
    for (const raw of malformedInputs) {
      const res = parseSolarDateIso(raw as string);
      expect(isErr(res)).toBe(true);
      if (isErr(res)) {
        expect(res.code).toBe("INVALID_DATE");
        expect(res.field).toBe("date");
      }
    }

    const nonexistentIsoDates = [
      "2026-02-31",
      "2026-02-29",
      "1900-02-29",
      "2100-02-29",
      "2026-04-31",
      "1800-02-31",
      "2026-00-10",
      "2026-13-10",
    ];
    for (const iso of nonexistentIsoDates) {
      const res = parseSolarDateIso(iso);
      expect(isErr(res) && res.code).toBe("INVALID_DATE");
    }

    const outOfRangeIsoDates = ["1899-12-31", "1900-02-28", "2101-01-01"];
    for (const iso of outOfRangeIsoDates) {
      const res = parseSolarDateIso(iso);
      expect(isErr(res) && res.code).toBe("OUT_OF_SUPPORTED_RANGE");
    }

    const customRange = { minSolarYear: 2025, maxSolarYear: 2026 };
    expect(isOk(parseSolarDateIso("2026-02-16", customRange))).toBe(true);
    const customOut = parseSolarDateIso("2024-12-31", customRange);
    expect(isErr(customOut) && customOut.code).toBe("OUT_OF_SUPPORTED_RANGE");
  });
});
