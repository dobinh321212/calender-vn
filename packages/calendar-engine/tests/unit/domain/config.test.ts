import { describe, expect, it } from "vitest";
import {
  ASTRONOMICAL_BUFFER_YEARS,
  DEFAULT_CALENDAR_CONFIG,
  DEFAULT_MAX_SOLAR_YEAR,
  DEFAULT_MIN_SOLAR_YEAR,
  DEFAULT_RULES_VERSION,
  DEFAULT_WEEK_STARTS_ON,
  ENGINE_VERSION,
  SUPPORTED_TIMEZONE,
  SUPPORTED_UTC_OFFSET_MINUTES,
  createCalendarConfig,
  isErr,
  isOk,
  type CalendarConfigOverrides,
} from "../../../src/domain";

describe("domain/config", () => {
  it("provides an immutable DEFAULT_CALENDAR_CONFIG with target range 1901–2100 and null verifiedSolarRange", () => {
    expect(DEFAULT_CALENDAR_CONFIG).toEqual({
      timezone: SUPPORTED_TIMEZONE,
      utcOffsetMinutes: SUPPORTED_UTC_OFFSET_MINUTES,
      weekStartsOn: DEFAULT_WEEK_STARTS_ON,
      minSolarYear: DEFAULT_MIN_SOLAR_YEAR,
      maxSolarYear: DEFAULT_MAX_SOLAR_YEAR,
      astronomicalBufferYears: ASTRONOMICAL_BUFFER_YEARS,
      verifiedSolarRange: null,
      engineVersion: ENGINE_VERSION,
      rulesVersion: DEFAULT_RULES_VERSION,
    });

    expect(DEFAULT_CALENDAR_CONFIG.timezone).toBe("Asia/Ho_Chi_Minh");
    expect(DEFAULT_CALENDAR_CONFIG.utcOffsetMinutes).toBe(420);
    expect(DEFAULT_CALENDAR_CONFIG.weekStartsOn).toBe(1);
    expect(DEFAULT_CALENDAR_CONFIG.minSolarYear).toBe(1901);
    expect(DEFAULT_CALENDAR_CONFIG.maxSolarYear).toBe(2100);
    expect(DEFAULT_CALENDAR_CONFIG.verifiedSolarRange).toBeNull();
    expect(Object.isFrozen(DEFAULT_CALENDAR_CONFIG)).toBe(true);

    expect(() => {
      (DEFAULT_CALENDAR_CONFIG as { minSolarYear: number }).minSolarYear = 1800;
    }).toThrow(TypeError);
  });

  it("returns DEFAULT_CALENDAR_CONFIG when createCalendarConfig is called without overrides", () => {
    const result = createCalendarConfig();
    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.data).toBe(DEFAULT_CALENDAR_CONFIG);
      expect(Object.isFrozen(result.data)).toBe(true);
    }
  });

  it("creates a frozen custom CalendarConfig for valid overrides including verifiedSolarRange", () => {
    const result = createCalendarConfig({
      timezone: "Asia/Ho_Chi_Minh",
      utcOffsetMinutes: 420,
      weekStartsOn: 1,
      astronomicalBufferYears: 2,
      minSolarYear: 1950,
      maxSolarYear: 2050,
      verifiedSolarRange: { minSolarYear: 1976, maxSolarYear: 2035 },
      engineVersion: " 1.0.0 ",
      rulesVersion: " v2026.2 ",
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.data).toEqual({
        timezone: "Asia/Ho_Chi_Minh",
        utcOffsetMinutes: 420,
        weekStartsOn: 1,
        minSolarYear: 1950,
        maxSolarYear: 2050,
        astronomicalBufferYears: 2,
        verifiedSolarRange: { minSolarYear: 1976, maxSolarYear: 2035 },
        engineVersion: "1.0.0",
        rulesVersion: "v2026.2",
      });
      expect(Object.isFrozen(result.data)).toBe(true);
      expect(Object.isFrozen(result.data.verifiedSolarRange)).toBe(true);
    }
  });

  it("accepts single-year range and explicit verifiedSolarRange: null", () => {
    const result = createCalendarConfig({
      minSolarYear: 2026,
      maxSolarYear: 2026,
      verifiedSolarRange: null,
    });
    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.data.minSolarYear).toBe(2026);
      expect(result.data.maxSolarYear).toBe(2026);
      expect(result.data.verifiedSolarRange).toBeNull();
    }
  });

  it("rejects non-object overrides (null, primitive, array)", () => {
    for (const invalid of [null, "Asia/Ho_Chi_Minh", 123, []]) {
      const result = createCalendarConfig(invalid as unknown as CalendarConfigOverrides);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.code).toBe("INVALID_DATE");
      }
    }
  });

  it("rejects unsupported timezone, utcOffsetMinutes, weekStartsOn, and astronomicalBufferYears", () => {
    const badTz = createCalendarConfig({ timezone: "UTC" });
    expect(isErr(badTz) && badTz.code).toBe("INVALID_DATE");

    const badTzChina = createCalendarConfig({ timezone: "Asia/Shanghai" });
    expect(isErr(badTzChina) && badTzChina.code).toBe("INVALID_DATE");

    const badOffset = createCalendarConfig({ utcOffsetMinutes: 480 });
    expect(isErr(badOffset) && badOffset.code).toBe("INVALID_DATE");

    const badWeekStart = createCalendarConfig({ weekStartsOn: 7 });
    expect(isErr(badWeekStart) && badWeekStart.code).toBe("INVALID_DATE");

    const badBuffer = createCalendarConfig({ astronomicalBufferYears: 1 });
    expect(isErr(badBuffer) && badBuffer.code).toBe("INVALID_DATE");
  });

  it("rejects invalid minSolarYear / maxSolarYear types, bounds, and inverted range", () => {
    const badMinValues: unknown[] = [
      0,
      -1900,
      10000,
      1901.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      "1901",
    ];
    for (const val of badMinValues) {
      const res = createCalendarConfig({ minSolarYear: val as number });
      expect(isErr(res)).toBe(true);
      if (isErr(res)) {
        expect(res.code).toBe("INVALID_DATE");
        expect(res.field).toBe("range");
      }
    }

    const badMaxValues: unknown[] = [
      0,
      -1,
      10000,
      2100.1,
      Number.NaN,
      Number.NEGATIVE_INFINITY,
      "2100",
    ];
    for (const val of badMaxValues) {
      const res = createCalendarConfig({ maxSolarYear: val as number });
      expect(isErr(res)).toBe(true);
      if (isErr(res)) {
        expect(res.code).toBe("INVALID_DATE");
        expect(res.field).toBe("range");
      }
    }

    const inverted = createCalendarConfig({ minSolarYear: 2100, maxSolarYear: 1901 });
    expect(isErr(inverted)).toBe(true);
    if (isErr(inverted)) {
      expect(inverted.code).toBe("INVALID_DATE");
      expect(inverted.field).toBe("range");
      expect(inverted.details).toEqual({ minSolarYear: 2100, maxSolarYear: 1901 });
    }
  });

  it("validates verifiedSolarRange shape, ordering, and subset constraint", () => {
    const nonObject = createCalendarConfig({
      verifiedSolarRange: "1901-2100" as unknown as null,
    });
    expect(isErr(nonObject) && nonObject.code).toBe("INVALID_DATE");

    const arrayRange = createCalendarConfig({
      verifiedSolarRange: [1901, 2100] as unknown as null,
    });
    expect(isErr(arrayRange) && arrayRange.code).toBe("INVALID_DATE");

    const invalidBounds = createCalendarConfig({
      verifiedSolarRange: { minSolarYear: Number.NaN, maxSolarYear: 2050 },
    });
    expect(isErr(invalidBounds) && invalidBounds.code).toBe("INVALID_DATE");

    const invertedVerified = createCalendarConfig({
      verifiedSolarRange: { minSolarYear: 2050, maxSolarYear: 2000 },
    });
    expect(isErr(invertedVerified) && invertedVerified.code).toBe("INVALID_DATE");

    const lowerOutside = createCalendarConfig({
      minSolarYear: 1901,
      maxSolarYear: 2100,
      verifiedSolarRange: { minSolarYear: 1900, maxSolarYear: 2100 },
    });
    expect(isErr(lowerOutside)).toBe(true);
    if (isErr(lowerOutside)) {
      expect(lowerOutside.code).toBe("OUT_OF_SUPPORTED_RANGE");
      expect(lowerOutside.field).toBe("range");
    }

    const upperOutside = createCalendarConfig({
      minSolarYear: 1901,
      maxSolarYear: 2100,
      verifiedSolarRange: { minSolarYear: 1901, maxSolarYear: 2101 },
    });
    expect(isErr(upperOutside) && upperOutside.code).toBe("OUT_OF_SUPPORTED_RANGE");
  });

  it("rejects empty or non-string engineVersion and rulesVersion", () => {
    for (const bad of ["", "   ", 123 as unknown as string]) {
      const badEngine = createCalendarConfig({ engineVersion: bad });
      expect(isErr(badEngine) && badEngine.code).toBe("INVALID_DATE");

      const badRules = createCalendarConfig({ rulesVersion: bad });
      expect(isErr(badRules) && badRules.code).toBe("INVALID_DATE");
    }
  });
});
