import { describe, expect, it } from "vitest";
import {
  DEFAULT_ASTRONOMY_PROVIDER,
  DEFAULT_CALENDAR_CONFIG,
  createCalendarConfig,
  formatLunarDateVi,
  formatLunarMonthLabelVi,
  getLunarYearMonths,
  getSuiStructure,
  jdnToSolar,
  solarToJdn,
  solarToLunar,
  solarToLunarUnbounded,
  type AstronomyProvider,
  type LunarDate,
  type SolarDate,
} from "../../../src";

import lunarBoundaryRaw from "../../fixtures/lunar-boundary.json?raw";
import lunarHistoricalTzRaw from "../../fixtures/lunar-historical-tz.json?raw";
import lunarLeapMonthsRaw from "../../fixtures/lunar-leap-months.json?raw";
import lunarMidnightDeltaTRaw from "../../fixtures/lunar-midnight-delta-t.json?raw";
import lunarVnVsCnRaw from "../../fixtures/lunar-vn-vs-cn.json?raw";

interface SolarToLunarFixtureCase {
  readonly id: string;
  readonly operation: string;
  readonly input: Record<string, unknown>;
  readonly expected: Record<string, unknown>;
  readonly astronomicalMetadata?: Readonly<Record<string, unknown>>;
}

interface FixtureFile {
  readonly cases: readonly SolarToLunarFixtureCase[];
}

function loadCases(raw: string): readonly SolarToLunarFixtureCase[] {
  return (JSON.parse(raw) as FixtureFile).cases;
}

describe("lunar/solar-to-lunar", () => {
  describe("C03 Golden Fixtures — Nhóm B (lunar-boundary.json)", () => {
    const cases = loadCases(lunarBoundaryRaw);

    it("passes 100% of solarToLunar boundary cases (1901-01-01 .. 2100-12-31)", () => {
      const solarToLunarCases = cases.filter((c) => c.operation === "solarToLunar");
      expect(solarToLunarCases.length).toBeGreaterThanOrEqual(4);

      for (const item of solarToLunarCases) {
        const res = solarToLunar(item.input);
        expect(res, item.id).toEqual(item.expected);
      }
    });

    it("verifies boundary lunar year month structures (1900 & 2100) via ±2 astronomical buffer", () => {
      const months1900 = getLunarYearMonths(1900);
      expect(months1900.ok).toBe(true);
      if (months1900.ok) {
        const m11 = months1900.data.find((m) => m.month === 11 && !m.isLeapMonth);
        const m12 = months1900.data.find((m) => m.month === 12 && !m.isLeapMonth);
        expect(m11).toBeDefined();
        expect(m12).toBeDefined();
        if (m11 !== undefined && m12 !== undefined) {
          expect(jdnToSolar(m11.startJdn)).toEqual({ year: 1900, month: 12, day: 22 });
          expect(jdnToSolar(m11.endJdn)).toEqual({ year: 1901, month: 1, day: 19 });
          expect(m11.daysInMonth).toBe(29);
          expect(jdnToSolar(m12.startJdn)).toEqual({ year: 1901, month: 1, day: 20 });
          expect(jdnToSolar(m12.endJdn)).toEqual({ year: 1901, month: 2, day: 18 });
          expect(m12.daysInMonth).toBe(30);
        }
      }

      const months2100 = getLunarYearMonths(2100);
      expect(months2100.ok).toBe(true);
      if (months2100.ok) {
        expect(months2100.data).toHaveLength(12);
        expect(months2100.data.some((m) => m.isLeapMonth)).toBe(false);
        const m12 = months2100.data.find((m) => m.month === 12 && !m.isLeapMonth);
        expect(m12).toBeDefined();
        if (m12 !== undefined) {
          expect(jdnToSolar(m12.startJdn)).toEqual({ year: 2100, month: 12, day: 31 });
          expect(jdnToSolar(m12.endJdn)).toEqual({ year: 2101, month: 1, day: 28 });
          expect(m12.daysInMonth).toBe(29);
        }
      }
    });
  });

  describe("C03 Golden Fixtures — Nhóm C (lunar-vn-vs-cn.json)", () => {
    const cases = loadCases(lunarVnVsCnRaw);

    it("passes 100% of explicit VN vs CN solarToLunar milestones (1968, 1984-1985, 2007, 2030, 2053)", () => {
      const solarToLunarCases = cases.filter((c) => c.operation === "solarToLunar");
      expect(solarToLunarCases).toHaveLength(9);

      for (const item of solarToLunarCases) {
        const res = solarToLunar(item.input);
        expect(res, item.id).toEqual(item.expected);
      }

      // Confirm 1984 has NO leap month 10 in Vietnam UTC+7, and 1985 has leap month 2
      const months1984 = getLunarYearMonths(1984);
      expect(months1984.ok).toBe(true);
      if (months1984.ok) {
        expect(months1984.data).toHaveLength(12);
        expect(months1984.data.some((m) => m.isLeapMonth)).toBe(false);
      }

      const months1985 = getLunarYearMonths(1985);
      expect(months1985.ok).toBe(true);
      if (months1985.ok) {
        expect(months1985.data).toHaveLength(13);
        const leap = months1985.data.find((m) => m.isLeapMonth);
        expect(leap?.month).toBe(2);
      }
    });

    it("passes 100% of all 82 New Moons in 23:00–23:59 UTC+7 window (lunarDay=1, prev=29|30, next=2)", () => {
      const nmCases = cases.filter((c) => c.operation === "solarToLunarNewMoonDay");
      expect(nmCases).toHaveLength(82);

      for (const item of nmCases) {
        const input = item.input as unknown as SolarDate;
        const jdn = solarToJdn(input);
        const res = solarToLunar(input);
        expect(res.ok, item.id).toBe(true);
        if (res.ok) {
          expect(res.data.day, item.id).toBe(1);
        }

        const prevRes = solarToLunarUnbounded(jdnToSolar(jdn - 1));
        expect(prevRes.ok, `${item.id} prev`).toBe(true);
        if (prevRes.ok) {
          expect([29, 30], `${item.id} prev day`).toContain(prevRes.data.day);
        }

        const nextRes = solarToLunarUnbounded(jdnToSolar(jdn + 1));
        expect(nextRes.ok, `${item.id} next`).toBe(true);
        if (nextRes.ok) {
          expect(nextRes.data.day, `${item.id} next day`).toBe(2);
        }
      }
    });
  });

  describe("C03 Golden Fixtures — Nhóm D (lunar-midnight-delta-t.json)", () => {
    const cases = loadCases(lunarMidnightDeltaTRaw);

    it("passes 100% of all 34 midnight ΔT cases (23:50–00:10 UTC+7, including all 7 critical-2m cases)", () => {
      expect(cases).toHaveLength(34);

      for (const item of cases) {
        const input = item.input as unknown as SolarDate;
        const jdn = solarToJdn(input);
        const res = solarToLunar(input);
        expect(res.ok, item.id).toBe(true);
        if (res.ok) {
          expect(res.data.day, item.id).toBe(1);
        }

        const prevRes = solarToLunarUnbounded(jdnToSolar(jdn - 1));
        expect(prevRes.ok, `${item.id} prev`).toBe(true);
        if (prevRes.ok) {
          expect([29, 30], `${item.id} prev day`).toContain(prevRes.data.day);
        }
      }
    });
  });

  describe("C03 Golden Fixtures — Nhóm E (lunar-leap-months.json)", () => {
    const cases = loadCases(lunarLeapMonthsRaw);

    it("passes 100% of solarToLunar cases (2033-2034 leap month 11 & Giao thừa/Tết 2024-2026)", () => {
      const solarToLunarCases = cases.filter((c) => c.operation === "solarToLunar");
      expect(solarToLunarCases).toHaveLength(11);

      for (const item of solarToLunarCases) {
        const res = solarToLunar(item.input);
        expect(res, item.id).toEqual(item.expected);
      }
    });

    it("cross-verifies all 16 additional leap years (regular + leap months) via solarToLunar", () => {
      const okLunarToSolarCases = cases.filter(
        (c) => c.operation === "lunarToSolar" && c.expected.ok === true,
      );
      expect(okLunarToSolarCases.length).toBeGreaterThanOrEqual(34);

      for (const item of okLunarToSolarCases) {
        const solarDate = item.expected.data as SolarDate;
        const expectedLunar = item.input as unknown as LunarDate;
        const res = solarToLunar(solarDate);
        expect(res, `${item.id} reverse via solarToLunar`).toEqual({
          ok: true,
          data: expectedLunar,
        });
      }
    });
  });

  describe("C03 Golden Fixtures — Nhóm F (lunar-historical-tz.json)", () => {
    const cases = loadCases(lunarHistoricalTzRaw);

    it("passes 100% of historical UTC+7 retrospective cases (1961–1975, including 13/06/1975)", () => {
      expect(cases).toHaveLength(12);

      for (const item of cases) {
        if (item.operation === "solarToLunar") {
          const res = solarToLunar(item.input);
          expect(res, item.id).toEqual(item.expected);
        } else if (item.operation === "solarToLunarNewMoonDay") {
          const input = item.input as unknown as SolarDate;
          const jdn = solarToJdn(input);
          const res = solarToLunar(input);
          expect(res.ok, item.id).toBe(true);
          if (res.ok) {
            expect(res.data.day, item.id).toBe(1);
          }
          const prevRes = solarToLunarUnbounded(jdnToSolar(jdn - 1));
          expect(prevRes.ok).toBe(true);
          if (prevRes.ok) {
            expect([29, 30]).toContain(prevRes.data.day);
          }
          const nextRes = solarToLunarUnbounded(jdnToSolar(jdn + 1));
          expect(nextRes.ok).toBe(true);
          if (nextRes.ok) {
            expect(nextRes.data.day).toBe(2);
          }
        }
      }
    });
  });

  describe("strict validation, error precedence & no fabricated out-of-range results", () => {
    it("rejects out-of-range valid Gregorian dates with OUT_OF_SUPPORTED_RANGE", () => {
      const low = solarToLunar({ year: 1900, month: 12, day: 31 });
      expect(low.ok).toBe(false);
      if (!low.ok) {
        expect(low.code).toBe("OUT_OF_SUPPORTED_RANGE");
      }

      const high = solarToLunar({ year: 2101, month: 1, day: 1 });
      expect(high.ok).toBe(false);
      if (!high.ok) {
        expect(high.code).toBe("OUT_OF_SUPPORTED_RANGE");
      }
    });

    it("enforces INVALID_DATE precedence before OUT_OF_SUPPORTED_RANGE (D-S03-02)", () => {
      const impossibleOor = solarToLunar({ year: 1800, month: 2, day: 31 });
      expect(impossibleOor.ok).toBe(false);
      if (!impossibleOor.ok) {
        expect(impossibleOor.code).toBe("INVALID_DATE");
      }

      const nonLeap1900 = solarToLunar({ year: 1900, month: 2, day: 29 });
      expect(nonLeap1900.ok).toBe(false);
      if (!nonLeap1900.ok) {
        expect(nonLeap1900.code).toBe("INVALID_DATE");
      }

      const nonLeap2100 = solarToLunar({ year: 2100, month: 2, day: 29 });
      expect(nonLeap2100.ok).toBe(false);
      if (!nonLeap2100.ok) {
        expect(nonLeap2100.code).toBe("INVALID_DATE");
      }

      const feb31 = solarToLunar({ year: 2026, month: 2, day: 31 });
      expect(feb31.ok).toBe(false);
      if (!feb31.ok) {
        expect(feb31.code).toBe("INVALID_DATE");
      }

      const nanInput = solarToLunar({ year: Number.NaN, month: 1, day: 1 });
      expect(nanInput.ok).toBe(false);
      if (!nanInput.ok) {
        expect(nanInput.code).toBe("INVALID_DATE");
      }

      const nullInput = solarToLunar(null);
      expect(nullInput.ok).toBe(false);
      if (!nullInput.ok) {
        expect(nullInput.code).toBe("INVALID_DATE");
      }
    });

    it("respects custom CalendarConfig supported year bounds", () => {
      const cfgRes = createCalendarConfig({ minSolarYear: 2020, maxSolarYear: 2030 });
      expect(cfgRes.ok).toBe(true);
      if (cfgRes.ok) {
        expect(solarToLunar({ year: 2019, month: 12, day: 31 }, cfgRes.data).ok).toBe(false);
        expect(solarToLunar({ year: 2031, month: 1, day: 1 }, cfgRes.data).ok).toBe(false);
        expect(solarToLunar({ year: 2026, month: 2, day: 17 }, cfgRes.data).ok).toBe(true);
      }
    });

    it("supports internal ±2 astronomical buffer via solarToLunarUnbounded", () => {
      const r1900 = solarToLunarUnbounded({ year: 1900, month: 12, day: 31 });
      expect(r1900).toEqual({
        ok: true,
        data: { year: 1900, month: 11, day: 10, isLeapMonth: false },
      });

      const r2101 = solarToLunarUnbounded({ year: 2101, month: 1, day: 1 });
      expect(r2101).toEqual({
        ok: true,
        data: { year: 2100, month: 12, day: 2, isLeapMonth: false },
      });

      const invalidUnbounded = solarToLunarUnbounded({ year: 2026, month: 2, day: 30 });
      expect(invalidUnbounded.ok).toBe(false);
      if (!invalidUnbounded.ok) {
        expect(invalidUnbounded.code).toBe("INVALID_DATE");
      }
    });
  });

  describe("Vietnamese lunar formatting (never uses Tháng 13)", () => {
    it("formats regular and leap months clearly with 'Tháng {M} nhuận'", () => {
      expect(formatLunarMonthLabelVi(1, false)).toBe("Tháng 1");
      expect(formatLunarMonthLabelVi(11, true)).toBe("Tháng 11 nhuận");

      expect(formatLunarDateVi({ year: 2026, month: 1, day: 1, isLeapMonth: false })).toBe(
        "Ngày 01 Tháng 1 năm 2026",
      );

      expect(formatLunarDateVi({ year: 2033, month: 11, day: 1, isLeapMonth: true })).toBe(
        "Ngày 01 Tháng 11 nhuận năm 2033",
      );

      expect(formatLunarDateVi({ year: 2033, month: 11, day: 29, isLeapMonth: true })).toBe(
        "Ngày 29 Tháng 11 nhuận năm 2033",
      );
    });

    it("strictly rejects month = 13 and invalid shapes", () => {
      expect(() => formatLunarMonthLabelVi(13, false)).toThrow(RangeError);
      expect(() => formatLunarMonthLabelVi(0, false)).toThrow(RangeError);
      expect(() => formatLunarMonthLabelVi(6, "true" as unknown as boolean)).toThrow(RangeError);
      expect(() =>
        formatLunarDateVi({ year: 2033, month: 13, day: 1, isLeapMonth: false }),
      ).toThrow(RangeError);
    });
  });

  describe("fault tolerance & defensive error branches", () => {
    it("returns INVALID_DATE for invalid suiYear / lunarYear / utcOffsetMinutes", () => {
      const badSui = getSuiStructure(Number.NaN);
      expect(badSui.ok).toBe(false);
      if (!badSui.ok) {
        expect(badSui.code).toBe("INVALID_DATE");
      }

      const badOffset = getSuiStructure(2026, DEFAULT_ASTRONOMY_PROVIDER, Number.NaN);
      expect(badOffset.ok).toBe(false);
      if (!badOffset.ok) {
        expect(badOffset.code).toBe("INVALID_DATE");
      }

      const badYear = getLunarYearMonths(2026.5);
      expect(badYear.ok).toBe(false);
      if (!badYear.ok) {
        expect(badYear.code).toBe("INVALID_DATE");
      }
    });

    it("returns DATA_UNAVAILABLE when AstronomyProvider throws or returns corrupted data", () => {
      const throwingSolsticeProvider: AstronomyProvider = {
        providerId: "mock-throw-solstice",
        findNewMoons: () => [],
        findMajorSolarTerms: () => {
          throw new Error("ephemeris unavailable");
        },
        getSunEclipticLongitude: () => 270,
      };
      const r1 = solarToLunar(
        { year: 2026, month: 6, day: 1 },
        DEFAULT_CALENDAR_CONFIG,
        throwingSolsticeProvider,
      );
      expect(r1.ok).toBe(false);
      if (!r1.ok) {
        expect(r1.code).toBe("DATA_UNAVAILABLE");
      }

      const emptySolsticeProvider: AstronomyProvider = {
        providerId: "mock-empty-solstice",
        findNewMoons: () => [],
        findMajorSolarTerms: () => [],
        getSunEclipticLongitude: () => 270,
      };
      const r2 = getSuiStructure(2026, emptySolsticeProvider);
      expect(r2.ok).toBe(false);
      if (!r2.ok) {
        expect(r2.code).toBe("DATA_UNAVAILABLE");
      }

      const throwingNewMoonProvider: AstronomyProvider = {
        providerId: "mock-throw-nm",
        findNewMoons: () => {
          throw new Error("new moon failure");
        },
        findMajorSolarTerms: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(s, e),
        getSunEclipticLongitude: (i) => DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(i),
      };
      const r3 = getSuiStructure(2026, throwingNewMoonProvider);
      expect(r3.ok).toBe(false);
      if (!r3.ok) {
        expect(r3.code).toBe("DATA_UNAVAILABLE");
      }

      const badCountProvider: AstronomyProvider = {
        providerId: "mock-bad-month-count",
        findNewMoons: () => [],
        findMajorSolarTerms: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(s, e),
        getSunEclipticLongitude: (i) => DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(i),
      };
      const r4 = getLunarYearMonths(2026, badCountProvider);
      expect(r4.ok).toBe(false);
      if (!r4.ok) {
        expect(r4.code).toBe("DATA_UNAVAILABLE");
      }

      const badLengthProvider: AstronomyProvider = {
        providerId: "mock-bad-month-length",
        findNewMoons: (s, e) => {
          const real = DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(s, e);
          return real.map((inst, idx) => (idx === 2 ? { jdUt: inst.jdUt + 5 } : inst));
        },
        findMajorSolarTerms: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(s, e),
        getSunEclipticLongitude: (i) => DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(i),
      };
      const r5 = getSuiStructure(2026, badLengthProvider);
      expect(r5.ok).toBe(false);
      if (!r5.ok) {
        expect(r5.code).toBe("DATA_UNAVAILABLE");
      }

      let termCalls = 0;
      const throwingSecondMajorTermProvider: AstronomyProvider = {
        providerId: "mock-throw-second-terms",
        findNewMoons: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(s, e),
        findMajorSolarTerms: (s, e) => {
          termCalls += 1;
          if (termCalls >= 3) {
            throw new Error("mid-sui term failure");
          }
          return DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(s, e);
        },
        getSunEclipticLongitude: (i) => DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(i),
      };
      const r6 = getSuiStructure(2026, throwingSecondMajorTermProvider);
      expect(r6.ok).toBe(false);
      if (!r6.ok) {
        expect(r6.code).toBe("DATA_UNAVAILABLE");
      }

      // 13-month sui where every month artificially contains a major solar term -> DATA_UNAVAILABLE
      const allTermsIn13MonthsProvider: AstronomyProvider = {
        providerId: "mock-13m-no-leap-slot",
        findNewMoons: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(s, e),
        findMajorSolarTerms: (s, e) => {
          const real = DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(s, e);
          if (e - s > 20) {
            // Flood every 15 days so no month lacks a major term
            const synthetic: { readonly jdUt: number }[] = [];
            for (let jd = s; jd <= e; jd += 10) {
              synthetic.push({ jdUt: jd });
            }
            return synthetic;
          }
          return real;
        },
        getSunEclipticLongitude: (i) => DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(i),
      };
      // suiYear 2025 has 13 months (leap month 6 in 2025)
      const r7 = getSuiStructure(2025, allTermsIn13MonthsProvider);
      expect(r7.ok).toBe(false);
      if (!r7.ok) {
        expect(r7.code).toBe("DATA_UNAVAILABLE");
      }

      // Adjacent sui failure when solar date falls in December after WS Month 11 start
      let decCallCount = 0;
      const failNextSuiProvider: AstronomyProvider = {
        providerId: "mock-fail-next-sui",
        findNewMoons: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(s, e),
        findMajorSolarTerms: (s, e) => {
          decCallCount += 1;
          if (decCallCount > 3) {
            return [];
          }
          return DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(s, e);
        },
        getSunEclipticLongitude: (i) => DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(i),
      };
      const r8 = solarToLunarUnbounded({ year: 2026, month: 12, day: 25 }, failNextSuiProvider);
      expect(r8.ok).toBe(false);
      if (!r8.ok) {
        expect(r8.code).toBe("DATA_UNAVAILABLE");
      }

      // getLunarYearMonths fails cleanly when sui(lunarYear + 1) fails
      let nextYearTermCalls = 0;
      const failSuiNextForLunarYearProvider: AstronomyProvider = {
        providerId: "mock-fail-lunar-year-next-sui",
        findNewMoons: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(s, e),
        findMajorSolarTerms: (s, e) => {
          nextYearTermCalls += 1;
          if (nextYearTermCalls > 3) {
            return [];
          }
          return DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(s, e);
        },
        getSunEclipticLongitude: (i) => DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(i),
      };
      const r9 = getLunarYearMonths(2026, failSuiNextForLunarYearProvider);
      expect(r9.ok).toBe(false);
      if (!r9.ok) {
        expect(r9.code).toBe("DATA_UNAVAILABLE");
      }
    });
  });

  describe("exhaustive monotonicity & invariants across all 73,049 days (1901-01-01 .. 2100-12-31)", () => {
    it("verifies strict monotonicity, valid ranges, month lengths 29|30, and zero month=13 across 200 years", () => {
      const startJdn = solarToJdn({ year: 1901, month: 1, day: 1 });
      const endJdn = solarToJdn({ year: 2100, month: 12, day: 31 });
      const totalDays = endJdn - startJdn + 1;
      expect(totalDays).toBe(73049);

      let prev: Readonly<LunarDate> | null = null;
      let newMoonTransitions = 0;
      let leapMonthDays = 0;

      for (let jdn = startJdn; jdn <= endJdn; jdn += 1) {
        const solar = jdnToSolar(jdn);
        const res = solarToLunar(solar);
        if (!res.ok) {
          throw new Error(
            `solarToLunar failed at ${solar.year}-${solar.month}-${solar.day}: ${res.code}`,
          );
        }

        const curr = res.data;
        if (curr.month < 1 || curr.month > 12 || curr.month === 13) {
          throw new Error(
            `Invalid lunar month ${curr.month} at ${solar.year}-${solar.month}-${solar.day}`,
          );
        }
        if (curr.day < 1 || curr.day > 30) {
          throw new Error(
            `Invalid lunar day ${curr.day} at ${solar.year}-${solar.month}-${solar.day}`,
          );
        }
        if (typeof curr.isLeapMonth !== "boolean") {
          throw new Error(`Non-boolean isLeapMonth at ${solar.year}-${solar.month}-${solar.day}`);
        }

        if (curr.isLeapMonth) {
          leapMonthDays += 1;
        }

        if (curr.day === 1) {
          newMoonTransitions += 1;
        }

        if (prev !== null) {
          if (curr.day === 1) {
            if (prev.day !== 29 && prev.day !== 30) {
              throw new Error(
                `Invalid month end day ${prev.day} before ${solar.year}-${solar.month}-${solar.day}`,
              );
            }

            if (curr.isLeapMonth) {
              if (prev.isLeapMonth || curr.month !== prev.month || curr.year !== prev.year) {
                throw new Error(
                  `Invalid leap transition at ${solar.year}-${solar.month}-${solar.day}`,
                );
              }
            } else if (prev.month === 12) {
              if (curr.month !== 1 || curr.year !== prev.year + 1) {
                throw new Error(
                  `Invalid year rollover at ${solar.year}-${solar.month}-${solar.day}`,
                );
              }
            } else if (curr.month !== prev.month + 1 || curr.year !== prev.year) {
              throw new Error(
                `Invalid month increment at ${solar.year}-${solar.month}-${solar.day}`,
              );
            }
          } else if (
            curr.day !== prev.day + 1 ||
            curr.month !== prev.month ||
            curr.year !== prev.year ||
            curr.isLeapMonth !== prev.isLeapMonth
          ) {
            throw new Error(`Non-monotonic step at ${solar.year}-${solar.month}-${solar.day}`);
          }
        }

        prev = curr;
      }

      // Total New Moon days inside 1901-01-01..2100-12-31 must equal 2,474 (NASA C03 scan)
      expect(newMoonTransitions).toBe(2474);
      expect(leapMonthDays).toBeGreaterThan(2000);
    }, 30_000);
  });
});
