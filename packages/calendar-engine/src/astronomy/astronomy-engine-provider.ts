/**
 * Pure TypeScript AstronomyProvider adapter wrapping `astronomy-engine@2.1.19`
 * (MIT License, ADR-007 Option 4B) and pure UT <-> UTC+7 civil-date math helpers.
 *
 * Invariants:
 * - Zero JS `Date` calls (`new Date()`, `Date.now()`, `Date()`), zero `process`,
 *   zero browser/Node globals. Uses `AstroTime.ut` (UT floating-point days since
 *   J2000.0 = 2000-01-01T12:00:00 UT, JD 2451545.0) exclusively.
 * - Completely invariant to host machine timezone (`TZ=UTC`, `Asia/Ho_Chi_Minh`,
 *   `America/Los_Angeles`, etc.).
 * - Apparent geocentric ecliptic longitude of date via `SunPosition` /
 *   `SearchSunLongitude`, and New Moon conjunctions via `SearchMoonPhase(0, ...)`.
 */

import { MakeTime, SearchMoonPhase, SearchSunLongitude, SunPosition } from "astronomy-engine";
import {
  SUPPORTED_UTC_OFFSET_MINUTES,
  type AstronomicalInstant,
  type AstronomyProvider,
  type SolarDate,
  type SolarTermEvent,
} from "../domain";
import { JDN_EPOCH_2000_01_01, formatSolarDateIso, jdnToSolar } from "../solar";

export const ASTRONOMY_ENGINE_PROVIDER_ID = "astronomy-engine-2.1.19" as const;

const MINUTES_PER_DAY = 1440;
const MILLISECONDS_PER_DAY = 86_400_000;
const BOUNDARY_LEAD_DAYS = 0.01;
const NEW_MOON_SEARCH_WINDOW_DAYS = 40;
const NEW_MOON_ADVANCE_DAYS = 20;
const MAJOR_SOLAR_TERM_SEARCH_WINDOW_DAYS = 40;
const MAJOR_SOLAR_TERM_ADVANCE_DAYS = 15;
const SOLAR_TERM_SEARCH_WINDOW_DAYS = 25;
const SOLAR_TERM_ADVANCE_DAYS = 5;

export interface Utc7Clock {
  readonly jdn: number;
  readonly solar: Readonly<SolarDate>;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
  readonly millisecond: number;
  readonly isoUtc7: string;
}

function assertFiniteNumber(value: number, label: string): void {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new RangeError(`${label} phải là số thực hữu hạn.`);
  }
}

function normalizeDegrees(angleDeg: number): number {
  return ((angleDeg % 360) + 360) % 360;
}

function formatOffsetSuffix(utcOffsetMinutes: number): string {
  const sign = utcOffsetMinutes >= 0 ? "+" : "-";
  const absMinutes = Math.abs(Math.trunc(utcOffsetMinutes));
  const hh = String(Math.floor(absMinutes / 60)).padStart(2, "0");
  const mm = String(absMinutes % 60).padStart(2, "0");
  return `${sign}${hh}:${mm}`;
}

/** Converts Julian Date (UT) to floating-point UT days since J2000.0 (JD 2451545.0). */
export function jdUtToUtDaysFromJ2000(jdUt: number): number {
  assertFiniteNumber(jdUt, "jdUt");
  return jdUt - JDN_EPOCH_2000_01_01;
}

/** Converts floating-point UT days since J2000.0 (AstroTime.ut) to Julian Date (UT). */
export function utDaysFromJ2000ToJdUt(utDays: number): number {
  assertFiniteNumber(utDays, "utDays");
  return utDays + JDN_EPOCH_2000_01_01;
}

/**
 * Converts floating-point UT days since J2000.0 to civil Julian Day Number (JDN)
 * in the target fixed UTC offset (default: UTC+7 = 420 minutes, Asia/Ho_Chi_Minh).
 *
 * Derivation:
 * - J2000.0 (`utDays = 0`) is 2000-01-01 12:00:00 UT = 2000-01-01 19:00:00 UTC+7.
 * - Midnight 00:00:00 UTC+7 of civil `jdn` occurs at `utDays = (jdn - 2451545) - 0.5 - 7/24`.
 * - Therefore `jdnUtc7 = Math.floor(utDays + 0.5 + utcOffsetMinutes / 1440) + 2451545`.
 */
export function utDaysFromJ2000ToUtc7Jdn(
  utDays: number,
  utcOffsetMinutes: number = SUPPORTED_UTC_OFFSET_MINUTES,
): number {
  assertFiniteNumber(utDays, "utDays");
  assertFiniteNumber(utcOffsetMinutes, "utcOffsetMinutes");
  return Math.floor(utDays + 0.5 + utcOffsetMinutes / MINUTES_PER_DAY) + JDN_EPOCH_2000_01_01;
}

/** Converts Julian Date (UT) directly to civil JDN in UTC+7 (default +420 minutes). */
export function jdUtToUtc7Jdn(
  jdUt: number,
  utcOffsetMinutes: number = SUPPORTED_UTC_OFFSET_MINUTES,
): number {
  assertFiniteNumber(jdUt, "jdUt");
  assertFiniteNumber(utcOffsetMinutes, "utcOffsetMinutes");
  return Math.floor(jdUt + 0.5 + utcOffsetMinutes / MINUTES_PER_DAY);
}

/**
 * Converts a civil JDN (at 00:00:00 in the target fixed UTC offset, default UTC+7)
 * into floating-point UT days since J2000.0 (`AstroTime.ut`).
 */
export function utc7MidnightToUtDaysFromJ2000(
  jdnUtc7: number,
  utcOffsetMinutes: number = SUPPORTED_UTC_OFFSET_MINUTES,
): number {
  assertFiniteNumber(jdnUtc7, "jdnUtc7");
  assertFiniteNumber(utcOffsetMinutes, "utcOffsetMinutes");
  return jdnUtc7 - JDN_EPOCH_2000_01_01 - 0.5 - utcOffsetMinutes / MINUTES_PER_DAY;
}

/**
 * Converts a civil JDN (at 00:00:00 in the target fixed UTC offset, default UTC+7)
 * into Julian Date (UT).
 */
export function utc7MidnightToJdUt(
  jdnUtc7: number,
  utcOffsetMinutes: number = SUPPORTED_UTC_OFFSET_MINUTES,
): number {
  assertFiniteNumber(jdnUtc7, "jdnUtc7");
  assertFiniteNumber(utcOffsetMinutes, "utcOffsetMinutes");
  return jdnUtc7 - 0.5 - utcOffsetMinutes / MINUTES_PER_DAY;
}

/**
 * Converts floating-point UT days since J2000.0 to civil date + wall-clock
 * breakdown in the target fixed UTC offset (default UTC+7), without using JS `Date`.
 * Guarantees `clock.jdn === utDaysFromJ2000ToUtc7Jdn(utDays, utcOffsetMinutes)`.
 */
export function utDaysFromJ2000ToUtc7Clock(
  utDays: number,
  utcOffsetMinutes: number = SUPPORTED_UTC_OFFSET_MINUTES,
): Readonly<Utc7Clock> {
  assertFiniteNumber(utDays, "utDays");
  assertFiniteNumber(utcOffsetMinutes, "utcOffsetMinutes");

  const shifted = utDays + 0.5 + utcOffsetMinutes / MINUTES_PER_DAY;
  const dayFloor = Math.floor(shifted);
  const jdn = dayFloor + JDN_EPOCH_2000_01_01;
  const solar = jdnToSolar(jdn);

  const dayFraction = shifted - dayFloor;
  const clampedMs = Math.min(
    MILLISECONDS_PER_DAY - 1,
    Math.max(0, Math.round(dayFraction * MILLISECONDS_PER_DAY)),
  );
  const totalSeconds = Math.floor(clampedMs / 1000);
  const millisecond = clampedMs % 1000;
  const hour = Math.floor(totalSeconds / 3600);
  const minute = Math.floor((totalSeconds % 3600) / 60);
  const second = totalSeconds % 60;

  const isoDate = formatSolarDateIso(solar);
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  const ss = String(second).padStart(2, "0");
  const isoUtc7 = `${isoDate}T${hh}:${mm}:${ss}${formatOffsetSuffix(utcOffsetMinutes)}`;

  return Object.freeze({
    jdn,
    solar,
    hour,
    minute,
    second,
    millisecond,
    isoUtc7,
  });
}

/** Converts Julian Date (UT) to civil date + wall-clock breakdown in UTC+7. */
export function jdUtToUtc7Clock(
  jdUt: number,
  utcOffsetMinutes: number = SUPPORTED_UTC_OFFSET_MINUTES,
): Readonly<Utc7Clock> {
  return utDaysFromJ2000ToUtc7Clock(jdUtToUtDaysFromJ2000(jdUt), utcOffsetMinutes);
}

/**
 * Creates an immutable `AstronomyProvider` backed by `astronomy-engine@2.1.19`
 * (VSOP87 + Espenak/Meeus ΔT polynomial, MIT License).
 */
export function createAstronomyEngineProvider(): AstronomyProvider {
  const findNewMoons = (startJdUt: number, endJdUt: number): readonly AstronomicalInstant[] => {
    assertFiniteNumber(startJdUt, "startJdUt");
    assertFiniteNumber(endJdUt, "endJdUt");

    if (startJdUt > endJdUt) {
      return Object.freeze([]);
    }

    const startUt = jdUtToUtDaysFromJ2000(startJdUt);
    const endUt = jdUtToUtDaysFromJ2000(endJdUt);
    const results: AstronomicalInstant[] = [];

    let cursorUt = startUt - BOUNDARY_LEAD_DAYS;
    while (cursorUt <= endUt) {
      const found = SearchMoonPhase(0, MakeTime(cursorUt), NEW_MOON_SEARCH_WINDOW_DAYS);
      if (found === null) {
        break;
      }

      const jdUt = utDaysFromJ2000ToJdUt(found.ut);
      if (jdUt > endJdUt) {
        break;
      }

      if (jdUt >= startJdUt) {
        results.push(Object.freeze({ jdUt }));
      }

      cursorUt = found.ut + NEW_MOON_ADVANCE_DAYS;
    }

    return Object.freeze(results);
  };

  const searchSolarLongitudeEvents = (
    startJdUt: number,
    endJdUt: number,
    stepDegrees: 15 | 30,
    searchWindowDays: number,
    advanceDays: number,
  ): readonly SolarTermEvent[] => {
    assertFiniteNumber(startJdUt, "startJdUt");
    assertFiniteNumber(endJdUt, "endJdUt");

    if (startJdUt > endJdUt) {
      return Object.freeze([]);
    }

    const startUt = jdUtToUtDaysFromJ2000(startJdUt);
    const endUt = jdUtToUtDaysFromJ2000(endJdUt);
    const totalSteps = 360 / stepDegrees;
    const results: SolarTermEvent[] = [];

    let cursorUt = startUt - BOUNDARY_LEAD_DAYS;
    const initialLon = normalizeDegrees(SunPosition(MakeTime(cursorUt)).elon);
    let nextStepIndex = (Math.floor(initialLon / stepDegrees) + 1) % totalSteps;

    while (cursorUt <= endUt) {
      const targetLon = nextStepIndex * stepDegrees;
      const found = SearchSunLongitude(targetLon, MakeTime(cursorUt), searchWindowDays);
      if (found === null) {
        break;
      }

      const jdUt = utDaysFromJ2000ToJdUt(found.ut);
      if (jdUt > endJdUt) {
        break;
      }

      if (jdUt >= startJdUt) {
        results.push(
          Object.freeze({
            termIndex: stepDegrees === 15 ? nextStepIndex : nextStepIndex * 2,
            longitudeDeg: targetLon,
            instant: Object.freeze({ jdUt }),
          }),
        );
      }

      nextStepIndex = (nextStepIndex + 1) % totalSteps;
      cursorUt = found.ut + advanceDays;
    }

    return Object.freeze(results);
  };

  const findMajorSolarTerms = (
    startJdUt: number,
    endJdUt: number,
  ): readonly AstronomicalInstant[] => {
    const events = searchSolarLongitudeEvents(
      startJdUt,
      endJdUt,
      30,
      MAJOR_SOLAR_TERM_SEARCH_WINDOW_DAYS,
      MAJOR_SOLAR_TERM_ADVANCE_DAYS,
    );
    return Object.freeze(events.map((event) => event.instant));
  };

  const findSolarTerms = (startJdUt: number, endJdUt: number): readonly SolarTermEvent[] =>
    searchSolarLongitudeEvents(
      startJdUt,
      endJdUt,
      15,
      SOLAR_TERM_SEARCH_WINDOW_DAYS,
      SOLAR_TERM_ADVANCE_DAYS,
    );

  const getSunEclipticLongitude = (instant: AstronomicalInstant): number => {
    assertFiniteNumber(instant.jdUt, "instant.jdUt");
    const utDays = jdUtToUtDaysFromJ2000(instant.jdUt);
    return normalizeDegrees(SunPosition(MakeTime(utDays)).elon);
  };

  return Object.freeze({
    providerId: ASTRONOMY_ENGINE_PROVIDER_ID,
    findNewMoons,
    findMajorSolarTerms,
    findSolarTerms,
    getSunEclipticLongitude,
  });
}

/** Default singleton immutable AstronomyProvider (`astronomy-engine@2.1.19`). */
export const DEFAULT_ASTRONOMY_PROVIDER: AstronomyProvider = createAstronomyEngineProvider();
