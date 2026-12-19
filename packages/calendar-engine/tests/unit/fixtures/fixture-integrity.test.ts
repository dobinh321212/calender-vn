import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_CALENDAR_CONFIG,
  addSolarDays,
  getSolarWeekday,
  solarToJdn,
  validateSolarDate,
  type SolarDate,
} from "../../../src";

import manifestRaw from "../../fixtures/manifest.json?raw";
import solarBoundaryRaw from "../../fixtures/solar-boundary.json?raw";
import lunarBoundaryRaw from "../../fixtures/lunar-boundary.json?raw";
import lunarVnVsCnRaw from "../../fixtures/lunar-vn-vs-cn.json?raw";
import lunarMidnightDeltaTRaw from "../../fixtures/lunar-midnight-delta-t.json?raw";
import lunarLeapMonthsRaw from "../../fixtures/lunar-leap-months.json?raw";
import lunarHistoricalTzRaw from "../../fixtures/lunar-historical-tz.json?raw";
import gridYearClockRaw from "../../fixtures/grid-year-clock.json?raw";
import fr07UnavailableRaw from "../../fixtures/fr07-unavailable.json?raw";

interface FixtureSource {
  readonly id: string;
  readonly title: string;
  readonly publisher: string;
  readonly version: string;
  readonly url: string | null;
  readonly reference?: string;
  readonly license: string;
  readonly accessedAt: string;
  readonly role: string;
}

interface ManifestFileEntry {
  readonly file: string;
  readonly group: string;
  readonly title: string;
  readonly caseCount: number;
  readonly sha256: string;
}

interface FixtureManifest {
  readonly schemaVersion: string;
  readonly fixtureSetVersion: string;
  readonly generatedAt: string;
  readonly targetSolarRange: { readonly minSolarYear: number; readonly maxSolarYear: number };
  readonly astronomicalBufferRange: {
    readonly minSolarYear: number;
    readonly maxSolarYear: number;
  };
  readonly timezone: string;
  readonly utcOffsetMinutes: number;
  readonly status: string;
  readonly reviewedBy: string;
  readonly reviewedAt: string;
  readonly oracleScanSummary: {
    readonly nasaTotalNewMoonsInBuffer: number;
    readonly nasaTotalNewMoonsIn1901To2100Utc7: number;
    readonly nasaContinuityBadGaps: number;
    readonly window2300To2359Utc7Count: number;
    readonly window2350To0010Utc7DeltaTCount: number;
    readonly hkoDaysAudited1901To2100: number;
    readonly hkoMonthsAudited1901To2100: number;
    readonly totalFixtureFiles: number;
    readonly totalFixtureCases: number;
  };
  readonly sources: readonly FixtureSource[];
  readonly files: readonly ManifestFileEntry[];
}

interface FixtureRecord {
  readonly id: string;
  readonly group: string;
  readonly operation: string;
  readonly requirementIds: readonly string[];
  readonly input: Record<string, unknown>;
  readonly expected: Record<string, unknown>;
  readonly sourceIds: readonly string[];
  readonly oracleNote: string;
  readonly status: string;
  readonly reviewedBy: string;
  readonly reviewedAt: string;
  readonly astronomicalMetadata?: Record<string, unknown>;
}

interface FixtureFile {
  readonly schemaVersion: string;
  readonly group: string;
  readonly title: string;
  readonly description: string;
  readonly targetSolarRange: { readonly minSolarYear: number; readonly maxSolarYear: number };
  readonly timezone: string;
  readonly cases: readonly FixtureRecord[];
}

const RAW_FIXTURE_FILES: Readonly<Record<string, string>> = {
  "solar-boundary.json": solarBoundaryRaw,
  "lunar-boundary.json": lunarBoundaryRaw,
  "lunar-vn-vs-cn.json": lunarVnVsCnRaw,
  "lunar-midnight-delta-t.json": lunarMidnightDeltaTRaw,
  "lunar-leap-months.json": lunarLeapMonthsRaw,
  "lunar-historical-tz.json": lunarHistoricalTzRaw,
  "grid-year-clock.json": gridYearClockRaw,
  "fr07-unavailable.json": fr07UnavailableRaw,
};

const manifest = JSON.parse(manifestRaw) as FixtureManifest;
const parsedFiles: Readonly<Record<string, FixtureFile>> = Object.fromEntries(
  Object.entries(RAW_FIXTURE_FILES).map(([name, raw]) => [name, JSON.parse(raw) as FixtureFile]),
);

function sha256Hex(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

function assertNoMonth13AndValidLunarObjects(value: unknown, path: string): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoMonth13AndValidLunarObjects(item, `${path}[${index}]`));
    return;
  }

  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if ("month" in record) {
      expect(record.month, `${path}.month must never be 13`).not.toBe(13);
    }
    if ("isLeapMonth" in record) {
      expect(typeof record.isLeapMonth, `${path}.isLeapMonth must be boolean`).toBe("boolean");
      if (typeof record.month === "number") {
        expect(record.month, `${path}.month must be in 1..12`).toBeGreaterThanOrEqual(1);
        expect(record.month, `${path}.month must be in 1..12`).toBeLessThanOrEqual(12);
      }
      if (typeof record.day === "number") {
        expect(record.day, `${path}.day must be in 1..30`).toBeGreaterThanOrEqual(1);
        expect(record.day, `${path}.day must be in 1..30`).toBeLessThanOrEqual(30);
      }
    }
    for (const [key, nested] of Object.entries(record)) {
      assertNoMonth13AndValidLunarObjects(nested, `${path}.${key}`);
    }
  }
}

describe("C03 independent calendar fixture manifest & integrity", () => {
  it("lists all 8 required fixture files with exact SHA-256 checksums and case counts", () => {
    const expectedFiles = Object.keys(RAW_FIXTURE_FILES).sort();
    const manifestFileNames = manifest.files.map((entry) => entry.file).sort();

    expect(manifest.files).toHaveLength(8);
    expect(manifestFileNames).toEqual(expectedFiles);
    expect(manifest.targetSolarRange).toEqual({ minSolarYear: 1901, maxSolarYear: 2100 });
    expect(manifest.timezone).toBe("Asia/Ho_Chi_Minh");
    expect(manifest.utcOffsetMinutes).toBe(420);
    expect(manifest.status).toBe("verified");

    let totalCases = 0;
    for (const entry of manifest.files) {
      const raw = RAW_FIXTURE_FILES[entry.file];
      expect(raw, `Missing raw content for ${entry.file}`).toBeDefined();
      const actualSha = sha256Hex(raw as string);
      expect(actualSha, `SHA-256 mismatch for ${entry.file}`).toBe(entry.sha256);

      const parsed = parsedFiles[entry.file] as FixtureFile;
      expect(parsed.group).toBe(entry.group);
      expect(parsed.cases.length).toBe(entry.caseCount);
      totalCases += parsed.cases.length;
    }

    expect(manifest.oracleScanSummary.totalFixtureFiles).toBe(8);
    expect(manifest.oracleScanSummary.totalFixtureCases).toBe(totalCases);
    expect(manifest.oracleScanSummary.nasaContinuityBadGaps).toBe(0);
    expect(manifest.oracleScanSummary.nasaTotalNewMoonsIn1901To2100Utc7).toBe(2474);
    expect(manifest.oracleScanSummary.hkoDaysAudited1901To2100).toBe(73049);
    expect(manifest.oracleScanSummary.hkoMonthsAudited1901To2100).toBe(2474);
  });

  it("contains zero pending-verification or TBD_AT_C03 placeholders across manifest and all 8 fixture files", () => {
    const allRawTexts = [
      ["manifest.json", manifestRaw],
      ...Object.entries(RAW_FIXTURE_FILES),
    ] as const;

    for (const [filename, raw] of allRawTexts) {
      expect(raw, `${filename} must not contain pending-verification`).not.toContain(
        "pending-verification",
      );
      expect(raw, `${filename} must not contain TBD_AT_C03`).not.toContain("TBD_AT_C03");
      expect(raw, `${filename} must not contain pending-c03`).not.toContain("pending-c03");
    }
  });

  it("enforces unique IDs, valid manifest sourceIds, non-empty oracleNote, and forbids month=13 everywhere", () => {
    const validSourceIds = new Set(manifest.sources.map((s) => s.id));
    expect(validSourceIds.size).toBe(manifest.sources.length);

    for (const source of manifest.sources) {
      expect(source.title.trim().length).toBeGreaterThan(0);
      expect(source.license.trim().length).toBeGreaterThan(0);
      expect(source.accessedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    const seenIds = new Set<string>();

    for (const [filename, file] of Object.entries(parsedFiles)) {
      expect(file.cases.length, `${filename} must not be empty`).toBeGreaterThan(0);

      for (const record of file.cases) {
        expect(seenIds.has(record.id), `Duplicate fixture ID: ${record.id}`).toBe(false);
        seenIds.add(record.id);

        expect(record.group).toBe(file.group);
        expect(record.operation.trim().length).toBeGreaterThan(0);
        expect(record.requirementIds.length).toBeGreaterThan(0);
        expect(record.sourceIds.length, `${record.id} must cite >= 1 source`).toBeGreaterThan(0);
        for (const sourceId of record.sourceIds) {
          expect(
            validSourceIds.has(sourceId),
            `${record.id} references unknown sourceId '${sourceId}'`,
          ).toBe(true);
        }

        expect(record.oracleNote.trim().length, `${record.id} oracleNote is empty`).toBeGreaterThan(
          10,
        );
        expect(record.status).toBe("verified");
        expect(record.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);

        assertNoMonth13AndValidLunarObjects(record.input, `${record.id}.input`);
        assertNoMonth13AndValidLunarObjects(record.expected, `${record.id}.expected`);
      }
    }
  });

  it("covers all required C03 fixture groups, NASA scan windows, and leap-month/historical milestones", () => {
    const vnCnCases = (parsedFiles["lunar-vn-vs-cn.json"] as FixtureFile).cases;
    const vnCnNewMoonCases = vnCnCases.filter((c) => c.id.startsWith("FIX-VNCN-NM-"));
    expect(vnCnNewMoonCases).toHaveLength(82);
    expect(vnCnCases.some((c) => c.id === "FIX-VNCN-1985-TET")).toBe(true);
    expect(vnCnCases.some((c) => c.id === "FIX-VNCN-2007-TET")).toBe(true);

    const midnightCases = (parsedFiles["lunar-midnight-delta-t.json"] as FixtureFile).cases;
    expect(midnightCases).toHaveLength(34);
    for (const c of midnightCases) {
      const meta = c.astronomicalMetadata as {
        nasaNewMoonUt?: string;
        nasaNewMoonUtc7?: string;
        minutesFromUtc7Midnight?: number;
      };
      expect(meta.nasaNewMoonUt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00Z$/);
      expect(meta.nasaNewMoonUtc7).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\+07:00$/);
      expect(Math.abs(meta.minutesFromUtc7Midnight ?? 999)).toBeLessThanOrEqual(10);
    }

    const leapCases = (parsedFiles["lunar-leap-months.json"] as FixtureFile).cases;
    const leapYearsCovered = new Set<number>();
    const leapMonthsCovered = new Set<number>();
    for (const c of leapCases) {
      if (
        c.operation === "lunarToSolar" &&
        c.expected.ok === true &&
        c.input.isLeapMonth === true &&
        typeof c.input.year === "number" &&
        typeof c.input.month === "number"
      ) {
        leapYearsCovered.add(c.input.year);
        leapMonthsCovered.add(c.input.month);
      }
    }
    expect(leapYearsCovered.size).toBeGreaterThanOrEqual(12);
    expect(leapYearsCovered.has(2033)).toBe(true);
    for (const m of [2, 3, 4, 5, 6, 7, 8, 9, 11]) {
      expect(leapMonthsCovered.has(m), `Missing leap month ${m}`).toBe(true);
    }

    const histCases = (parsedFiles["lunar-historical-tz.json"] as FixtureFile).cases;
    expect(histCases.some((c) => c.id === "FIX-HIST-1967-TET")).toBe(true);
    expect(histCases.some((c) => c.id === "FIX-HIST-1968-TET")).toBe(true);
    expect(histCases.some((c) => c.id === "FIX-HIST-1975-UNIFY-TZ")).toBe(true);

    const fr07Cases = (parsedFiles["fr07-unavailable.json"] as FixtureFile).cases;
    for (const c of fr07Cases) {
      const culturalStatus = c.expected.culturalStatus as Record<string, string>;
      expect(culturalStatus).toEqual({
        canChi: "unavailable",
        solarTerm: "unavailable",
        auspiciousHours: "unavailable",
      });
    }
  });
});

describe("C03 Group A live verification against packages/calendar-engine/src/solar", () => {
  const solarFixture = parsedFiles["solar-boundary.json"] as FixtureFile;

  for (const record of solarFixture.cases) {
    it(`${record.id} (${record.operation})`, () => {
      switch (record.operation) {
        case "validateSolarDate": {
          const result = validateSolarDate(record.input, DEFAULT_CALENDAR_CONFIG);
          if (record.expected.ok === true) {
            expect(result).toEqual({ ok: true, data: record.expected.data });
          } else {
            expect(result.ok).toBe(false);
            if (!result.ok) {
              expect(result.code).toBe(record.expected.code);
            }
          }
          break;
        }
        case "addSolarDays": {
          const { date, deltaDays } = record.input as { date: SolarDate; deltaDays: number };
          const result = addSolarDays(date, deltaDays, DEFAULT_CALENDAR_CONFIG);
          if (record.expected.ok === true) {
            expect(result).toEqual({ ok: true, data: record.expected.data });
          } else {
            expect(result.ok).toBe(false);
            if (!result.ok) {
              expect(result.code).toBe(record.expected.code);
            }
          }
          break;
        }
        case "getSolarWeekday": {
          const result = getSolarWeekday(
            record.input as unknown as SolarDate,
            DEFAULT_CALENDAR_CONFIG,
          );
          expect(result).toEqual({ ok: true, data: record.expected.data });
          break;
        }
        case "solarToJdn": {
          const jdn = solarToJdn(record.input as unknown as SolarDate);
          expect(jdn).toBe(record.expected.data);
          break;
        }
        default:
          throw new Error(`Unsupported solar fixture operation: ${record.operation}`);
      }
    });
  }
});
