import { describe, expect, it } from "vitest";
import {
  DEFAULT_CALENDAR_CONFIG,
  DEFAULT_CULTURAL_UNAVAILABLE_REASON,
  culturalUnavailable,
  culturalVerified,
  isErr,
  isFiniteInteger,
  isOk,
  validateLunarDateShape,
  validateLunarYearRange,
  validateSolarDateShape,
  validateSolarYearRange,
  type AstronomyProvider,
  type CanChi,
  type DayInfo,
  type HourRange,
  type LunarDate,
  type MonthGrid,
  type SolarDate,
  type SolarTermInfo,
  type WeekStartsOn,
  type Weekday,
  type YearOverview,
} from "../../../src/domain";

describe("domain/validators — isFiniteInteger", () => {
  it("accepts safe finite integers", () => {
    expect(isFiniteInteger(0)).toBe(true);
    expect(isFiniteInteger(1)).toBe(true);
    expect(isFiniteInteger(-1)).toBe(true);
    expect(isFiniteInteger(1901)).toBe(true);
    expect(isFiniteInteger(2100)).toBe(true);
    expect(isFiniteInteger(Number.MAX_SAFE_INTEGER)).toBe(true);
    expect(isFiniteInteger(Number.MIN_SAFE_INTEGER)).toBe(true);
  });

  it("rejects floats, NaN, Infinity, unsafe integers, and non-numbers", () => {
    expect(isFiniteInteger(Number.NaN)).toBe(false);
    expect(isFiniteInteger(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isFiniteInteger(Number.NEGATIVE_INFINITY)).toBe(false);
    expect(isFiniteInteger(2026.5)).toBe(false);
    expect(isFiniteInteger(Number.MAX_SAFE_INTEGER + 1)).toBe(false);
    expect(isFiniteInteger("2026")).toBe(false);
    expect(isFiniteInteger(null)).toBe(false);
    expect(isFiniteInteger(undefined)).toBe(false);
    expect(isFiniteInteger(true)).toBe(false);
    expect(isFiniteInteger({})).toBe(false);
    expect(isFiniteInteger([])).toBe(false);
  });
});

describe("domain/validators — validateSolarDateShape", () => {
  it("accepts valid solar date shapes and returns a frozen immutable copy", () => {
    const input = { year: 2026, month: 2, day: 17 };
    const result = validateSolarDateShape(input);
    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.data).toEqual({ year: 2026, month: 2, day: 17 });
      expect(result.data).not.toBe(input);
      expect(Object.isFrozen(result.data)).toBe(true);
    }

    expect(isOk(validateSolarDateShape({ year: 1901, month: 1, day: 1 }))).toBe(true);
    expect(isOk(validateSolarDateShape({ year: 2100, month: 12, day: 31 }))).toBe(true);
  });

  it("rejects non-object inputs with INVALID_DATE on field 'date'", () => {
    for (const invalid of [null, undefined, "2026-02-17", 20260217, true, [2026, 2, 17]]) {
      const result = validateSolarDateShape(invalid);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.code).toBe("INVALID_DATE");
        expect(result.field).toBe("date");
      }
    }
  });

  it("rejects invalid year, month, and day types and out-of-bound values", () => {
    for (const badYear of [undefined, null, "2026", 2026.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = validateSolarDateShape({ year: badYear, month: 1, day: 1 });
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.code).toBe("INVALID_DATE");
        expect(result.field).toBe("year");
      }
    }

    for (const badMonth of [
      undefined,
      null,
      "2",
      2.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      0,
      -1,
      13,
      99,
    ]) {
      const result = validateSolarDateShape({ year: 2026, month: badMonth, day: 1 });
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.code).toBe("INVALID_DATE");
        expect(result.field).toBe("month");
      }
    }

    for (const badDay of [
      undefined,
      null,
      "15",
      15.1,
      Number.NaN,
      Number.NEGATIVE_INFINITY,
      0,
      -5,
      32,
      100,
    ]) {
      const result = validateSolarDateShape({ year: 2026, month: 1, day: badDay });
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.code).toBe("INVALID_DATE");
        expect(result.field).toBe("day");
      }
    }
  });
});

describe("domain/validators — validateSolarYearRange & validateLunarYearRange", () => {
  it("accepts years inside [minSolarYear..maxSolarYear] and rejects outside with OUT_OF_SUPPORTED_RANGE", () => {
    expect(isOk(validateSolarYearRange(1901))).toBe(true);
    expect(isOk(validateSolarYearRange(2026))).toBe(true);
    expect(isOk(validateSolarYearRange(2100))).toBe(true);

    const below = validateSolarYearRange(1900);
    expect(isErr(below)).toBe(true);
    if (isErr(below)) {
      expect(below.code).toBe("OUT_OF_SUPPORTED_RANGE");
      expect(below.field).toBe("year");
      expect(below.details).toEqual({ year: 1900, minSolarYear: 1901, maxSolarYear: 2100 });
    }

    const above = validateSolarYearRange(2101);
    expect(isErr(above)).toBe(true);
    if (isErr(above)) {
      expect(above.code).toBe("OUT_OF_SUPPORTED_RANGE");
      expect(above.field).toBe("year");
    }

    const custom = validateSolarYearRange(2025, { minSolarYear: 2020, maxSolarYear: 2030 });
    expect(isOk(custom)).toBe(true);
    const customOut = validateSolarYearRange(2019, { minSolarYear: 2020, maxSolarYear: 2030 });
    expect(isErr(customOut) && customOut.code).toBe("OUT_OF_SUPPORTED_RANGE");
  });

  it("prioritizes INVALID_DATE before OUT_OF_SUPPORTED_RANGE for non-integer solar/lunar years", () => {
    for (const invalidYear of [
      Number.NaN,
      Number.POSITIVE_INFINITY,
      2026.5,
      "2026" as unknown as number,
    ]) {
      const solarRes = validateSolarYearRange(invalidYear);
      expect(isErr(solarRes) && solarRes.code).toBe("INVALID_DATE");

      const lunarRes = validateLunarYearRange(invalidYear);
      expect(isErr(lunarRes) && lunarRes.code).toBe("INVALID_DATE");
    }
  });

  it("enforces Solar-Bounded lunar year range [minSolarYear - 1 .. maxSolarYear]", () => {
    expect(isOk(validateLunarYearRange(1900))).toBe(true);
    expect(isOk(validateLunarYearRange(1901))).toBe(true);
    expect(isOk(validateLunarYearRange(2100))).toBe(true);

    const below = validateLunarYearRange(1899);
    expect(isErr(below)).toBe(true);
    if (isErr(below)) {
      expect(below.code).toBe("OUT_OF_SUPPORTED_RANGE");
      expect(below.field).toBe("year");
      expect(below.details).toEqual({
        lunarYear: 1899,
        minLunarYear: 1900,
        maxLunarYear: 2100,
      });
    }

    const above = validateLunarYearRange(2101);
    expect(isErr(above) && above.code).toBe("OUT_OF_SUPPORTED_RANGE");
  });
});

describe("domain/validators — validateLunarDateShape", () => {
  it("accepts valid regular and leap lunar dates and freezes the output", () => {
    const regular = validateLunarDateShape({
      year: 2026,
      month: 1,
      day: 1,
      isLeapMonth: false,
    });
    expect(isOk(regular)).toBe(true);
    if (isOk(regular)) {
      expect(regular.data).toEqual({ year: 2026, month: 1, day: 1, isLeapMonth: false });
      expect(Object.isFrozen(regular.data)).toBe(true);
    }

    const leap = validateLunarDateShape({
      year: 2033,
      month: 11,
      day: 30,
      isLeapMonth: true,
    });
    expect(isOk(leap)).toBe(true);
    if (isOk(leap)) {
      expect(leap.data).toEqual({ year: 2033, month: 11, day: 30, isLeapMonth: true });
    }
  });

  it("rejects non-object inputs and invalid year", () => {
    for (const invalid of [null, undefined, "2026-01-01", 123, []]) {
      const res = validateLunarDateShape(invalid);
      expect(isErr(res) && res.code).toBe("INVALID_DATE");
      if (isErr(res)) {
        expect(res.field).toBe("date");
      }
    }

    for (const badYear of [undefined, "2026", 2026.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const res = validateLunarDateShape({
        year: badYear,
        month: 1,
        day: 1,
        isLeapMonth: false,
      });
      expect(isErr(res)).toBe(true);
      if (isErr(res)) {
        expect(res.code).toBe("INVALID_DATE");
        expect(res.field).toBe("year");
      }
    }
  });

  it("strictly forbids month = 13 and invalid lunar months", () => {
    const month13 = validateLunarDateShape({
      year: 2033,
      month: 13,
      day: 1,
      isLeapMonth: false,
    });
    expect(isErr(month13)).toBe(true);
    if (isErr(month13)) {
      expect(month13.code).toBe("INVALID_DATE");
      expect(month13.field).toBe("month");
      expect(month13.message).toContain("13");
      expect(month13.message).toContain("isLeapMonth");
      expect(month13.details).toEqual({ month: 13 });
    }

    for (const badMonth of [undefined, "6", 6.5, Number.NaN, 0, -1, 14]) {
      const res = validateLunarDateShape({
        year: 2026,
        month: badMonth,
        day: 1,
        isLeapMonth: false,
      });
      expect(isErr(res)).toBe(true);
      if (isErr(res)) {
        expect(res.code).toBe("INVALID_DATE");
        expect(res.field).toBe("month");
      }
    }
  });

  it("requires isLeapMonth to be a strict boolean and rejects missing/non-boolean with INVALID_LEAP_MONTH", () => {
    for (const badLeap of [undefined, null, "true", "false", "0", "1", 0, 1, {}]) {
      const res = validateLunarDateShape({
        year: 2026,
        month: 6,
        day: 15,
        isLeapMonth: badLeap,
      });
      expect(isErr(res)).toBe(true);
      if (isErr(res)) {
        expect(res.code).toBe("INVALID_LEAP_MONTH");
        expect(res.field).toBe("isLeapMonth");
      }
    }
  });

  it("rejects invalid lunar days (non-integer, < 1, > 30) with INVALID_LUNAR_DAY", () => {
    for (const badDay of [
      undefined,
      null,
      "15",
      15.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      0,
      -1,
      31,
      32,
    ]) {
      const res = validateLunarDateShape({
        year: 2026,
        month: 6,
        day: badDay,
        isLeapMonth: false,
      });
      expect(isErr(res)).toBe(true);
      if (isErr(res)) {
        expect(res.code).toBe("INVALID_LUNAR_DAY");
        expect(res.field).toBe("day");
      }
    }
  });
});

describe("domain/validators — culturalUnavailable & culturalVerified (FR-07 Gate)", () => {
  it("builds frozen unavailable cultural info with default or custom Vietnamese reason", () => {
    const defaultUnavailable = culturalUnavailable<CanChi>();
    expect(defaultUnavailable).toEqual({
      status: "unavailable",
      reason: DEFAULT_CULTURAL_UNAVAILABLE_REASON,
    });
    expect(Object.isFrozen(defaultUnavailable)).toBe(true);

    const blankReason = culturalUnavailable<SolarTermInfo>("   ");
    expect(blankReason).toEqual({
      status: "unavailable",
      reason: DEFAULT_CULTURAL_UNAVAILABLE_REASON,
    });

    const customUnavailable = culturalUnavailable<readonly HourRange[]>(
      "  Chờ kiểm chứng fixture C09.  ",
    );
    expect(customUnavailable).toEqual({
      status: "unavailable",
      reason: "Chờ kiểm chứng fixture C09.",
    });
  });

  it("builds frozen verified cultural info only when non-empty sourceIds and valid rulesVersion exist", () => {
    const verified = culturalVerified<SolarTermInfo>({ name: "Đông chí", isTransitionDay: false }, [
      " src-astronomy-engine ",
      "src-hko-solar-terms",
      "src-astronomy-engine",
      "   ",
    ]);

    expect(verified.status).toBe("verified");
    expect(Object.isFrozen(verified)).toBe(true);
    if (verified.status === "verified") {
      expect(verified.sourceIds).toEqual(["src-astronomy-engine", "src-hko-solar-terms"]);
      expect(Object.isFrozen(verified.sourceIds)).toBe(true);
      expect(verified.rulesVersion).toBe(DEFAULT_CALENDAR_CONFIG.rulesVersion);
    }

    const withCustomVersion = culturalVerified<CanChi>(
      {
        year: "Bính Ngọ",
        month: "Canh Dần",
        day: "Giáp Tý",
        conventionId: "vn-canchi-tet-lunar-v1",
      },
      ["src-le-thanh-lan"],
      " v2026.2 ",
    );
    expect(withCustomVersion.status).toBe("verified");
    if (withCustomVersion.status === "verified") {
      expect(withCustomVersion.rulesVersion).toBe("v2026.2");
    }
  });

  it("never returns verified when sourceIds are missing, empty, invalid, or rulesVersion is blank", () => {
    const emptySources = culturalVerified("test", []);
    expect(emptySources.status).toBe("unavailable");

    const blankSources = culturalVerified("test", ["", "   "]);
    expect(blankSources.status).toBe("unavailable");

    const nonArraySources = culturalVerified("test", null as unknown as readonly string[]);
    expect(nonArraySources.status).toBe("unavailable");

    const nonStringItem = culturalVerified("test", [123 as unknown as string]);
    expect(nonStringItem.status).toBe("unavailable");

    const blankVersion = culturalVerified("test", ["src-1"], "   ");
    expect(blankVersion.status).toBe("unavailable");
  });

  it("type-checks core domain DTOs and AstronomyProvider port contracts", () => {
    const solar: SolarDate = { year: 2026, month: 2, day: 17 };
    const lunar: LunarDate = { year: 2026, month: 1, day: 1, isLeapMonth: false };
    const weekday: Weekday = 2;
    const weekStartsOn: WeekStartsOn = 1;

    const dayInfo: DayInfo = {
      solar,
      lunar,
      weekday,
      canChi: culturalUnavailable(),
      solarTerm: culturalUnavailable(),
      auspiciousHours: culturalUnavailable(),
      holidays: [],
      rulesVersion: DEFAULT_CALENDAR_CONFIG.rulesVersion,
    };

    const grid: MonthGrid = {
      year: 2026,
      month: 2,
      weekStartsOn: 1,
      weeks: [],
      rulesVersion: DEFAULT_CALENDAR_CONFIG.rulesVersion,
    };

    const yearOverview: YearOverview = {
      year: 2026,
      isSolarLeapYear: false,
      months: [],
      majorHolidays: [],
      rulesVersion: DEFAULT_CALENDAR_CONFIG.rulesVersion,
    };

    const mockAstronomyProvider: AstronomyProvider = {
      providerId: "mock-provider",
      findNewMoons: () => [],
      findMajorSolarTerms: () => [],
      getSunEclipticLongitude: () => 0,
    };

    expect(weekStartsOn).toBe(1);
    expect(dayInfo.canChi.status).toBe("unavailable");
    expect(grid.weekStartsOn).toBe(1);
    expect(yearOverview.isSolarLeapYear).toBe(false);
    expect(mockAstronomyProvider.providerId).toBe("mock-provider");
  });
});
