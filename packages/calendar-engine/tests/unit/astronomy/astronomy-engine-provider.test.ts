import { describe, expect, it } from "vitest";
import {
  ASTRONOMY_ENGINE_PROVIDER_ID,
  DEFAULT_ASTRONOMY_PROVIDER,
  JDN_EPOCH_2000_01_01,
  createAstronomyEngineProvider,
  jdUtToUtDaysFromJ2000,
  jdUtToUtc7Clock,
  jdUtToUtc7Jdn,
  solarToJdn,
  utDaysFromJ2000ToJdUt,
  utDaysFromJ2000ToUtc7Clock,
  utDaysFromJ2000ToUtc7Jdn,
  utc7MidnightToJdUt,
  utc7MidnightToUtDaysFromJ2000,
} from "../../../src";

import lunarMidnightDeltaTRaw from "../../fixtures/lunar-midnight-delta-t.json?raw";

interface DeltaTCase {
  readonly id: string;
  readonly input: { readonly year: number; readonly month: number; readonly day: number };
  readonly astronomicalMetadata: {
    readonly nasaNewMoonUt: string;
    readonly nasaNewMoonUtc7: string;
    readonly minutesFromUtc7Midnight: number;
    readonly deltaTSensitivity: string;
  };
}

interface DeltaTFixtureFile {
  readonly cases: readonly DeltaTCase[];
}

function parseIsoUtcToJdUt(isoUtc: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/.exec(isoUtc);
  if (match === null) {
    throw new Error(`Unexpected ISO UTC format: ${isoUtc}`);
  }
  const jdn = solarToJdn({
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  });
  const hh = Number(match[4]);
  const mm = Number(match[5]);
  const ss = Number(match[6]);
  return jdn - 0.5 + (hh * 3600 + mm * 60 + ss) / 86400;
}

describe("astronomy/astronomy-engine-provider", () => {
  describe("pure UT <-> UTC+7 JDN and clock conversions", () => {
    it("round-trips JD(UT) and J2000 UT days cleanly", () => {
      expect(jdUtToUtDaysFromJ2000(JDN_EPOCH_2000_01_01)).toBe(0);
      expect(utDaysFromJ2000ToJdUt(0)).toBe(JDN_EPOCH_2000_01_01);
      expect(utDaysFromJ2000ToJdUt(jdUtToUtDaysFromJ2000(2460000.25))).toBeCloseTo(2460000.25, 12);
    });

    it("converts J2000.0 (2000-01-01T12:00:00Z = 19:00:00+07:00) without JS Date", () => {
      const jdn2000 = solarToJdn({ year: 2000, month: 1, day: 1 });
      expect(utDaysFromJ2000ToUtc7Jdn(0)).toBe(jdn2000);
      expect(jdUtToUtc7Jdn(JDN_EPOCH_2000_01_01)).toBe(jdn2000);

      const clock = utDaysFromJ2000ToUtc7Clock(0);
      expect(clock.jdn).toBe(jdn2000);
      expect(clock.solar).toEqual({ year: 2000, month: 1, day: 1 });
      expect(clock.hour).toBe(19);
      expect(clock.minute).toBe(0);
      expect(clock.second).toBe(0);
      expect(clock.millisecond).toBe(0);
      expect(clock.isoUtc7).toBe("2000-01-01T19:00:00+07:00");
    });

    it("maps exact 00:00:00 UTC+7 midnight boundaries and negative offsets accurately", () => {
      const jdn = solarToJdn({ year: 2026, month: 2, day: 17 });
      const utAtMidnight = utc7MidnightToUtDaysFromJ2000(jdn);
      const jdAtMidnight = utc7MidnightToJdUt(jdn);

      expect(utDaysFromJ2000ToJdUt(utAtMidnight)).toBeCloseTo(jdAtMidnight, 12);
      expect(utDaysFromJ2000ToUtc7Jdn(utAtMidnight)).toBe(jdn);
      expect(jdUtToUtc7Jdn(jdAtMidnight)).toBe(jdn);
      expect(utDaysFromJ2000ToUtc7Jdn(utAtMidnight - 1e-6)).toBe(jdn - 1);

      const clock = jdUtToUtc7Clock(jdAtMidnight);
      expect(clock.isoUtc7).toBe("2026-02-17T00:00:00+07:00");

      const negOffsetClock = utDaysFromJ2000ToUtc7Clock(0, -300);
      expect(negOffsetClock.isoUtc7).toBe("2000-01-01T07:00:00-05:00");
    });

    it("throws RangeError on non-finite inputs", () => {
      expect(() => jdUtToUtDaysFromJ2000(Number.NaN)).toThrow(RangeError);
      expect(() => utDaysFromJ2000ToJdUt(Number.POSITIVE_INFINITY)).toThrow(RangeError);
      expect(() => utDaysFromJ2000ToUtc7Jdn(Number.NaN)).toThrow(RangeError);
      expect(() => utDaysFromJ2000ToUtc7Jdn(0, Number.NaN)).toThrow(RangeError);
      expect(() => jdUtToUtc7Jdn(Number.NEGATIVE_INFINITY)).toThrow(RangeError);
      expect(() => utc7MidnightToUtDaysFromJ2000(Number.NaN)).toThrow(RangeError);
      expect(() => utc7MidnightToJdUt(Number.NaN)).toThrow(RangeError);
      expect(() => utDaysFromJ2000ToUtc7Clock(Number.NaN)).toThrow(RangeError);
    });
  });

  describe("createAstronomyEngineProvider & DEFAULT_ASTRONOMY_PROVIDER", () => {
    it("exposes immutable provider metadata", () => {
      const provider = createAstronomyEngineProvider();
      expect(provider.providerId).toBe(ASTRONOMY_ENGINE_PROVIDER_ID);
      expect(DEFAULT_ASTRONOMY_PROVIDER.providerId).toBe("astronomy-engine-2.1.19");
      expect(Object.isFrozen(provider)).toBe(true);
    });

    it("returns empty arrays for inverted intervals and throws on non-finite bounds", () => {
      expect(DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(2460000, 2459999)).toEqual([]);
      expect(DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(2460000, 2459999)).toEqual([]);
      expect(DEFAULT_ASTRONOMY_PROVIDER.findSolarTerms?.(2460000, 2459999)).toEqual([]);

      expect(() => DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(Number.NaN, 2460000)).toThrow(
        RangeError,
      );
      expect(() => DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(2460000, Number.NaN)).toThrow(
        RangeError,
      );
      expect(() => DEFAULT_ASTRONOMY_PROVIDER.findSolarTerms?.(Number.NaN, 2460000)).toThrow(
        RangeError,
      );
      expect(() =>
        DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude({ jdUt: Number.POSITIVE_INFINITY }),
      ).toThrow(RangeError);
    });

    it("finds consistent major solar terms (12/year) matching findSolarTerms even indices and SunPosition.elon", () => {
      const startJd = utc7MidnightToJdUt(solarToJdn({ year: 2026, month: 1, day: 1 }));
      const endJd = utc7MidnightToJdUt(solarToJdn({ year: 2027, month: 1, day: 1 }));

      const majorTerms = DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(startJd, endJd);
      const allTerms = DEFAULT_ASTRONOMY_PROVIDER.findSolarTerms?.(startJd, endJd) ?? [];

      expect(majorTerms).toHaveLength(12);
      expect(allTerms).toHaveLength(24);

      const evenTerms = allTerms.filter((t) => t.termIndex % 2 === 0);
      expect(evenTerms).toHaveLength(12);

      for (let i = 0; i < 12; i += 1) {
        const major = majorTerms[i];
        const even = evenTerms[i];
        expect(major).toBeDefined();
        expect(even).toBeDefined();
        if (major !== undefined && even !== undefined) {
          expect(major.jdUt).toBeCloseTo(even.instant.jdUt, 10);
          const lon = DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(major);
          const diff = Math.abs(((((lon - even.longitudeDeg) % 360) + 540) % 360) - 180);
          expect(diff).toBeLessThan(1e-5);
        }
      }

      // Exact boundary inclusion test: querying [term.jdUt, term.jdUt] must return that exact term
      const ws2026 = evenTerms.find((t) => t.longitudeDeg === 270);
      expect(ws2026).toBeDefined();
      if (ws2026 !== undefined) {
        const exactMajor = DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(
          ws2026.instant.jdUt,
          ws2026.instant.jdUt,
        );
        expect(exactMajor).toHaveLength(1);
        expect(exactMajor[0]?.jdUt).toBeCloseTo(ws2026.instant.jdUt, 10);
      }
    });

    it("finds exactly 2474 New Moons in 1901-01-01..2100-12-31 UTC+7 matching NASA C03 oracle count", () => {
      const startJd = utc7MidnightToJdUt(solarToJdn({ year: 1901, month: 1, day: 1 }));
      const endJd = utc7MidnightToJdUt(solarToJdn({ year: 2101, month: 1, day: 1 }));

      const newMoons = DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(startJd, endJd);
      const inRange = newMoons.filter((nm) => {
        const jdn = jdUtToUtc7Jdn(nm.jdUt);
        return (
          jdn >= solarToJdn({ year: 1901, month: 1, day: 1 }) &&
          jdn <= solarToJdn({ year: 2100, month: 12, day: 31 })
        );
      });

      expect(inRange).toHaveLength(2474);
    });

    it("matches NASA Espenak UTC+7 civil day on all 34 ΔT midnight-sensitive New Moons within < 90s", () => {
      const fixtureFile = JSON.parse(lunarMidnightDeltaTRaw) as DeltaTFixtureFile;
      expect(fixtureFile.cases).toHaveLength(34);

      for (const item of fixtureFile.cases) {
        const expectedJdn = solarToJdn(item.input);
        const searchStart = utc7MidnightToJdUt(expectedJdn - 5);
        const searchEnd = utc7MidnightToJdUt(expectedJdn + 5);
        const moons = DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(searchStart, searchEnd);
        expect(moons).toHaveLength(1);

        const nm = moons[0];
        expect(nm).toBeDefined();
        if (nm !== undefined) {
          const actualJdn = jdUtToUtc7Jdn(nm.jdUt);
          expect(actualJdn, `${item.id} (${item.astronomicalMetadata.deltaTSensitivity})`).toBe(
            expectedJdn,
          );

          const nasaJdUt = parseIsoUtcToJdUt(item.astronomicalMetadata.nasaNewMoonUt);
          const diffSeconds = (nm.jdUt - nasaJdUt) * 86400;
          expect(Math.abs(diffSeconds), `${item.id} Δt=${diffSeconds.toFixed(1)}s`).toBeLessThan(
            90,
          );
        }
      }
    });
  });
});
