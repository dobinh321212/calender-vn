import { describe, expect, it, vi } from "vitest";
import {
  ASTRONOMY_ENGINE_PROVIDER_ID,
  DEFAULT_ASTRONOMY_PROVIDER,
  DEFAULT_CULTURAL_UNAVAILABLE_REASON,
  SOLAR_TERM_DEFINITIONS,
  SOLAR_TERM_NAMES,
  computeSolarTermInfo,
  formatSolarDateIso,
  getSolarTermsForYear,
  jdnToSolar,
  resolveSolarTerm,
  solarToJdn,
  utc7MidnightToJdUt,
  type AstronomyProvider,
  type CulturalRuleSetRecord,
  type RuleSnapshot,
  type RuleSourceRecord,
  type SolarDate,
  type SolarTermEvent,
  type SolarTermRuleConfig,
} from "../../../src";
import { V2026_1_CULTURAL_RULES, createV2026Snapshot } from "../holidays/v2026-snapshot";

const TEST_PUBLISHED_SOLAR_TERM_SOURCES: readonly RuleSourceRecord[] = Object.freeze([
  {
    id: "src-astronomy-engine",
    sourceKey: "src-astronomy-engine",
    title: "astronomy-engine v2.1.19 (Don Cross / cosinekitty)",
    publisher: "Don Cross",
    sourceType: "astronomical-ephemeris",
    version: "2.1.19",
    license: "MIT License",
    referenceUrl: "https://github.com/cosinekitty/astronomy",
    accessedAt: "2026-12-17",
    reviewedAt: "2026-12-19",
    reviewedBy: "C08",
    status: "published",
  },
  {
    id: "src-hko-solar-terms",
    sourceKey: "src-hko-solar-terms",
    title: "Hong Kong Observatory (HKO) — 24 Solar Terms (1901–2100)",
    publisher: "Hong Kong Observatory (HKSARG)",
    sourceType: "astronomical-ephemeris",
    version: "1901-2100",
    license: "HKSARG Open Data Terms",
    referenceUrl: "https://www.hko.gov.hk/en/gts/time/24solarterms.htm",
    accessedAt: "2026-12-17",
    reviewedAt: "2026-12-19",
    reviewedBy: "C08",
    status: "published",
  },
  {
    id: "src-draft-solarterm",
    sourceKey: "src-draft-solarterm",
    title: "Nguồn bản nháp chưa duyệt",
    publisher: "Internal Draft",
    sourceType: "editorial-reference",
    version: "0.1-draft",
    license: "Internal",
    accessedAt: "2026-12-19",
    status: "draft",
  },
  {
    id: "src-retired-solarterm",
    sourceKey: "src-retired-solarterm",
    title: "Nguồn cũ đã thu hồi",
    publisher: "Internal Archive",
    sourceType: "editorial-reference",
    version: "0.0-retired",
    license: "Internal",
    accessedAt: "2026-12-19",
    status: "retired",
  },
]);

function createVerifiedSolarTermSnapshot(
  solarTermOverrides?: Partial<SolarTermRuleConfig>,
  snapshotOverrides?: Partial<RuleSnapshot>,
  culturalRuleSetOverrides?: Partial<CulturalRuleSetRecord>,
): RuleSnapshot {
  const base = createV2026Snapshot();
  const solarTerm: SolarTermRuleConfig = {
    ...V2026_1_CULTURAL_RULES.solarTerm,
    enabled: true,
    availability: "verified",
    astronomyProviderId: ASTRONOMY_ENGINE_PROVIDER_ID,
    sourceIds: ["src-astronomy-engine", "src-hko-solar-terms"],
    reason: undefined,
    ...solarTermOverrides,
  };

  return createV2026Snapshot({
    status: "published",
    sources: [...base.sources, ...TEST_PUBLISHED_SOLAR_TERM_SOURCES],
    culturalRuleSet: {
      ...V2026_1_CULTURAL_RULES,
      status: "published",
      solarTerm,
      ...culturalRuleSetOverrides,
    },
    ...snapshotOverrides,
  });
}

function createMockProvider(
  events: readonly SolarTermEvent[],
  providerId: string = ASTRONOMY_ENGINE_PROVIDER_ID,
): AstronomyProvider {
  return {
    providerId,
    findNewMoons: () => [],
    findMajorSolarTerms: () => [],
    findSolarTerms: (startJdUt, endJdUt) =>
      events.filter((e) => e.instant.jdUt >= startJdUt && e.instant.jdUt <= endJdUt),
    getSunEclipticLongitude: () => 0,
  };
}

describe("solar-terms constants & definitions (S04 §3.2)", () => {
  it("exports frozen canonical 24 Vietnamese Solar Term names in exact 0°..345° order", () => {
    expect(SOLAR_TERM_NAMES).toEqual([
      "Xuân phân",
      "Thanh minh",
      "Cốc vũ",
      "Lập hạ",
      "Tiểu mãn",
      "Mang chủng",
      "Hạ chí",
      "Tiểu thử",
      "Đại thử",
      "Lập thu",
      "Xử thử",
      "Bạch lộ",
      "Thu phân",
      "Hàn lộ",
      "Sương giáng",
      "Lập đông",
      "Tiểu tuyết",
      "Đại tuyết",
      "Đông chí",
      "Tiểu hàn",
      "Đại hàn",
      "Lập xuân",
      "Vũ thủy",
      "Kinh trập",
    ]);
    expect(SOLAR_TERM_NAMES).toHaveLength(24);
    expect(Object.isFrozen(SOLAR_TERM_NAMES)).toBe(true);
  });

  it("exports deeply frozen SOLAR_TERM_DEFINITIONS with accurate longitudes and Trung khí / Tiết khí classification", () => {
    expect(SOLAR_TERM_DEFINITIONS).toHaveLength(24);
    expect(Object.isFrozen(SOLAR_TERM_DEFINITIONS)).toBe(true);

    let majorCount = 0;
    let minorCount = 0;

    for (let i = 0; i < 24; i += 1) {
      const def = SOLAR_TERM_DEFINITIONS[i]!;
      expect(Object.isFrozen(def)).toBe(true);
      expect(def.termIndex).toBe(i);
      expect(def.longitudeDeg).toBe(i * 15);
      expect(def.name).toBe(SOLAR_TERM_NAMES[i]);
      expect(def.isMajorTerm).toBe(i % 2 === 0);

      if (def.isMajorTerm) {
        majorCount += 1;
      } else {
        minorCount += 1;
      }
    }

    expect(majorCount).toBe(12);
    expect(minorCount).toBe(12);
    expect(SOLAR_TERM_DEFINITIONS[0]).toEqual({
      termIndex: 0,
      longitudeDeg: 0,
      name: "Xuân phân",
      isMajorTerm: true,
    });
    expect(SOLAR_TERM_DEFINITIONS[18]).toEqual({
      termIndex: 18,
      longitudeDeg: 270,
      name: "Đông chí",
      isMajorTerm: true,
    });
    expect(SOLAR_TERM_DEFINITIONS[21]).toEqual({
      termIndex: 21,
      longitudeDeg: 315,
      name: "Lập xuân",
      isMajorTerm: false,
    });
  });
});

describe("solar-terms independent oracle fixtures (HKO T{YYYY}e.txt 1901–2100 UTC+8 & VN UTC+7)", () => {
  /**
   * Verified directly against Hong Kong Observatory `T2026e.txt` (UTC+8, 24/24 exact)
   * and astronomy-engine@2.1.19 (UTC+7 `Asia/Ho_Chi_Minh`).
   */
  const year2026Fixtures: ReadonlyArray<{
    readonly termIndex: number;
    readonly name: string;
    readonly hkoUtc8Date: string;
    readonly expectedVnTransitionAt: string;
  }> = [
    {
      termIndex: 19,
      name: "Tiểu hàn",
      hkoUtc8Date: "2026-01-05",
      expectedVnTransitionAt: "2026-01-05T15:23:03+07:00",
    },
    {
      termIndex: 20,
      name: "Đại hàn",
      hkoUtc8Date: "2026-01-20",
      expectedVnTransitionAt: "2026-01-20T08:44:42+07:00",
    },
    {
      termIndex: 21,
      name: "Lập xuân",
      hkoUtc8Date: "2026-02-04",
      expectedVnTransitionAt: "2026-02-04T03:01:54+07:00",
    },
    {
      termIndex: 22,
      name: "Vũ thủy",
      hkoUtc8Date: "2026-02-18",
      expectedVnTransitionAt: "2026-02-18T22:51:32+07:00",
    },
    {
      termIndex: 23,
      name: "Kinh trập",
      hkoUtc8Date: "2026-03-05",
      expectedVnTransitionAt: "2026-03-05T20:58:43+07:00",
    },
    {
      termIndex: 0,
      name: "Xuân phân",
      hkoUtc8Date: "2026-03-20",
      expectedVnTransitionAt: "2026-03-20T21:45:36+07:00",
    },
    {
      termIndex: 1,
      name: "Thanh minh",
      hkoUtc8Date: "2026-04-05",
      expectedVnTransitionAt: "2026-04-05T01:39:59+07:00",
    },
    {
      termIndex: 2,
      name: "Cốc vũ",
      hkoUtc8Date: "2026-04-20",
      expectedVnTransitionAt: "2026-04-20T08:39:09+07:00",
    },
    {
      termIndex: 3,
      name: "Lập hạ",
      hkoUtc8Date: "2026-05-05",
      expectedVnTransitionAt: "2026-05-05T18:49:09+07:00",
    },
    {
      termIndex: 4,
      name: "Tiểu mãn",
      hkoUtc8Date: "2026-05-21",
      expectedVnTransitionAt: "2026-05-21T07:37:16+07:00",
    },
    {
      termIndex: 5,
      name: "Mang chủng",
      hkoUtc8Date: "2026-06-05",
      expectedVnTransitionAt: "2026-06-05T22:48:59+07:00",
    },
    {
      termIndex: 6,
      name: "Hạ chí",
      hkoUtc8Date: "2026-06-21",
      expectedVnTransitionAt: "2026-06-21T15:25:00+07:00",
    },
    {
      termIndex: 7,
      name: "Tiểu thử",
      hkoUtc8Date: "2026-07-07",
      expectedVnTransitionAt: "2026-07-07T08:57:22+07:00",
    },
    {
      termIndex: 8,
      name: "Đại thử",
      hkoUtc8Date: "2026-07-23",
      expectedVnTransitionAt: "2026-07-23T02:13:18+07:00",
    },
    {
      termIndex: 9,
      name: "Lập thu",
      hkoUtc8Date: "2026-08-07",
      expectedVnTransitionAt: "2026-08-07T18:42:56+07:00",
    },
    {
      termIndex: 10,
      name: "Xử thử",
      hkoUtc8Date: "2026-08-23",
      expectedVnTransitionAt: "2026-08-23T09:18:58+07:00",
    },
    {
      termIndex: 11,
      name: "Bạch lộ",
      hkoUtc8Date: "2026-09-07",
      expectedVnTransitionAt: "2026-09-07T21:41:44+07:00",
    },
    {
      termIndex: 12,
      name: "Thu phân",
      hkoUtc8Date: "2026-09-23",
      expectedVnTransitionAt: "2026-09-23T07:05:38+07:00",
    },
    {
      termIndex: 13,
      name: "Hàn lộ",
      hkoUtc8Date: "2026-10-08",
      expectedVnTransitionAt: "2026-10-08T13:29:58+07:00",
    },
    {
      termIndex: 14,
      name: "Sương giáng",
      hkoUtc8Date: "2026-10-23",
      expectedVnTransitionAt: "2026-10-23T16:38:24+07:00",
    },
    {
      termIndex: 15,
      name: "Lập đông",
      hkoUtc8Date: "2026-11-07",
      expectedVnTransitionAt: "2026-11-07T16:52:33+07:00",
    },
    {
      termIndex: 16,
      name: "Tiểu tuyết",
      hkoUtc8Date: "2026-11-22",
      expectedVnTransitionAt: "2026-11-22T14:23:34+07:00",
    },
    {
      termIndex: 17,
      name: "Đại tuyết",
      hkoUtc8Date: "2026-12-07",
      expectedVnTransitionAt: "2026-12-07T09:52:47+07:00",
    },
    {
      termIndex: 18,
      name: "Đông chí",
      hkoUtc8Date: "2026-12-22",
      expectedVnTransitionAt: "2026-12-22T03:50:22+07:00",
    },
  ];

  it("matches all 24 solar terms of 2026 against HKO T2026e.txt (UTC+8) and VN UTC+7 transitionAt", () => {
    const termsUtc7 = getSolarTermsForYear(2026);
    const termsUtc8 = getSolarTermsForYear(2026, DEFAULT_ASTRONOMY_PROVIDER, 480);

    expect(termsUtc7).toHaveLength(24);
    expect(termsUtc8).toHaveLength(24);

    for (let i = 0; i < 24; i += 1) {
      const expected = year2026Fixtures[i]!;
      const actual7 = termsUtc7[i]!;
      const actual8 = termsUtc8[i]!;

      expect(actual7.termIndex).toBe(expected.termIndex);
      expect(actual7.name).toBe(expected.name);
      expect(actual7.longitudeDeg).toBe(expected.termIndex * 15);
      expect(actual7.transitionAt).toBe(expected.expectedVnTransitionAt);
      expect(formatSolarDateIso(actual8.solar)).toBe(expected.hkoUtc8Date);
    }
  });

  /**
   * Verified directly against HKO `T1901e.txt`, `T2000e.txt`, `T2024e.txt`, `T2100e.txt`
   * (100% exact 24/24 civil-day match at `UTC+8`).
   */
  const hkoFullYearUtc8Fixtures: ReadonlyArray<{
    readonly year: number;
    readonly sourceFile: string;
    readonly datesUtc8: readonly string[];
  }> = [
    {
      year: 1901,
      sourceFile: "T1901e.txt",
      datesUtc8: [
        "1901-01-06",
        "1901-01-21",
        "1901-02-04",
        "1901-02-19",
        "1901-03-06",
        "1901-03-21",
        "1901-04-05",
        "1901-04-21",
        "1901-05-06",
        "1901-05-22",
        "1901-06-06",
        "1901-06-22",
        "1901-07-08",
        "1901-07-23",
        "1901-08-08",
        "1901-08-24",
        "1901-09-08",
        "1901-09-24",
        "1901-10-09",
        "1901-10-24",
        "1901-11-08",
        "1901-11-23",
        "1901-12-08",
        "1901-12-22",
      ],
    },
    {
      year: 2000,
      sourceFile: "T2000e.txt",
      datesUtc8: [
        "2000-01-06",
        "2000-01-21",
        "2000-02-04",
        "2000-02-19",
        "2000-03-05",
        "2000-03-20",
        "2000-04-04",
        "2000-04-20",
        "2000-05-05",
        "2000-05-21",
        "2000-06-05",
        "2000-06-21",
        "2000-07-07",
        "2000-07-22",
        "2000-08-07",
        "2000-08-23",
        "2000-09-07",
        "2000-09-23",
        "2000-10-08",
        "2000-10-23",
        "2000-11-07",
        "2000-11-22",
        "2000-12-07",
        "2000-12-21",
      ],
    },
    {
      year: 2024,
      sourceFile: "T2024e.txt (leap solar year)",
      datesUtc8: [
        "2024-01-06",
        "2024-01-20",
        "2024-02-04",
        "2024-02-19",
        "2024-03-05",
        "2024-03-20",
        "2024-04-04",
        "2024-04-19",
        "2024-05-05",
        "2024-05-20",
        "2024-06-05",
        "2024-06-21",
        "2024-07-06",
        "2024-07-22",
        "2024-08-07",
        "2024-08-22",
        "2024-09-07",
        "2024-09-22",
        "2024-10-08",
        "2024-10-23",
        "2024-11-07",
        "2024-11-22",
        "2024-12-06",
        "2024-12-21",
      ],
    },
    {
      year: 2100,
      sourceFile: "T2100e.txt",
      datesUtc8: [
        "2100-01-05",
        "2100-01-20",
        "2100-02-04",
        "2100-02-18",
        "2100-03-05",
        "2100-03-20",
        "2100-04-05",
        "2100-04-20",
        "2100-05-05",
        "2100-05-21",
        "2100-06-05",
        "2100-06-21",
        "2100-07-07",
        "2100-07-23",
        "2100-08-07",
        "2100-08-23",
        "2100-09-07",
        "2100-09-23",
        "2100-10-08",
        "2100-10-23",
        "2100-11-07",
        "2100-11-22",
        "2100-12-07",
        "2100-12-22",
      ],
    },
  ];

  it.each(hkoFullYearUtc8Fixtures)(
    "matches all 24 HKO UTC+8 solar term dates for $year ($sourceFile)",
    ({ year, datesUtc8 }) => {
      const termsUtc8 = getSolarTermsForYear(year, DEFAULT_ASTRONOMY_PROVIDER, 480);
      expect(termsUtc8.map((t) => formatSolarDateIso(t.solar))).toEqual(datesUtc8);
    },
  );
});

describe("solar-terms VN (UTC+7) vs HKO (UTC+8) shifted days & midnight ΔT boundaries (S04 §3.3 / §6.2)", () => {
  /**
   * Real transitions falling in 23:00–23:59 UTC+7 (= 00:00–00:59 UTC+8 next day in HKO).
   * Cross-checked against HKO `T1985e`, `T2007e`, `T2020e`, `T2022e`, `T2023e`, `T2033e`, `T2100e`.
   */
  const vnHkoShiftedFixtures: ReadonlyArray<{
    readonly label: string;
    readonly termName: string;
    readonly previousTermName: string;
    readonly vnDate: SolarDate;
    readonly hkoDate: SolarDate;
    readonly expectedVnTransitionAt: string;
  }> = [
    {
      label: "1985 Xuân phân (VN 1985-03-20 23:13 +07 vs HKO 1985-03-21 +08)",
      termName: "Xuân phân",
      previousTermName: "Kinh trập",
      vnDate: { year: 1985, month: 3, day: 20 },
      hkoDate: { year: 1985, month: 3, day: 21 },
      expectedVnTransitionAt: "1985-03-20T23:13:54+07:00",
    },
    {
      label: "1985 Bạch lộ (VN 1985-09-07 23:53 +07 vs HKO 1985-09-08 +08)",
      termName: "Bạch lộ",
      previousTermName: "Xử thử",
      vnDate: { year: 1985, month: 9, day: 7 },
      hkoDate: { year: 1985, month: 9, day: 8 },
      expectedVnTransitionAt: "1985-09-07T23:53:05+07:00",
    },
    {
      label: "2007 Hàn lộ (VN 2007-10-08 23:11 +07 vs HKO 2007-10-09 +08)",
      termName: "Hàn lộ",
      previousTermName: "Thu phân",
      vnDate: { year: 2007, month: 10, day: 8 },
      hkoDate: { year: 2007, month: 10, day: 9 },
      expectedVnTransitionAt: "2007-10-08T23:11:39+07:00",
    },
    {
      label: "2007 Tiểu tuyết (VN 2007-11-22 23:49 +07 vs HKO 2007-11-23 +08)",
      termName: "Tiểu tuyết",
      previousTermName: "Lập đông",
      vnDate: { year: 2007, month: 11, day: 22 },
      hkoDate: { year: 2007, month: 11, day: 23 },
      expectedVnTransitionAt: "2007-11-22T23:49:59+07:00",
    },
    {
      label: "2020 Đại tuyết (VN 2020-12-06 23:09 +07 vs HKO 2020-12-07 +08)",
      termName: "Đại tuyết",
      previousTermName: "Tiểu tuyết",
      vnDate: { year: 2020, month: 12, day: 6 },
      hkoDate: { year: 2020, month: 12, day: 7 },
      expectedVnTransitionAt: "2020-12-06T23:09:40+07:00",
    },
    {
      label: "2022 Vũ thủy (VN 2022-02-18 23:42 +07 vs HKO 2022-02-19 +08)",
      termName: "Vũ thủy",
      previousTermName: "Lập xuân",
      vnDate: { year: 2022, month: 2, day: 18 },
      hkoDate: { year: 2022, month: 2, day: 19 },
      expectedVnTransitionAt: "2022-02-18T23:42:52+07:00",
    },
    {
      label: "2023 Lập đông (VN 2023-11-07 23:35 +07 vs HKO 2023-11-08 +08)",
      termName: "Lập đông",
      previousTermName: "Sương giáng",
      vnDate: { year: 2023, month: 11, day: 7 },
      hkoDate: { year: 2023, month: 11, day: 8 },
      expectedVnTransitionAt: "2023-11-07T23:35:57+07:00",
    },
    {
      label: "2033 Thu phân (VN 2033-09-22 23:51 +07 vs HKO 2033-09-23 +08)",
      termName: "Thu phân",
      previousTermName: "Bạch lộ",
      vnDate: { year: 2033, month: 9, day: 22 },
      hkoDate: { year: 2033, month: 9, day: 23 },
      expectedVnTransitionAt: "2033-09-22T23:51:43+07:00",
    },
    {
      label: "2100 Thanh minh (VN 2100-04-04 23:43 +07 vs HKO 2100-04-05 +08)",
      termName: "Thanh minh",
      previousTermName: "Xuân phân",
      vnDate: { year: 2100, month: 4, day: 4 },
      hkoDate: { year: 2100, month: 4, day: 5 },
      expectedVnTransitionAt: "2100-04-04T23:43:23+07:00",
    },
    {
      label: "2100 Đại thử (VN 2100-07-22 23:23 +07 vs HKO 2100-07-23 +08)",
      termName: "Đại thử",
      previousTermName: "Tiểu thử",
      vnDate: { year: 2100, month: 7, day: 22 },
      hkoDate: { year: 2100, month: 7, day: 23 },
      expectedVnTransitionAt: "2100-07-22T23:23:35+07:00",
    },
  ];

  it.each(vnHkoShiftedFixtures)(
    "maps transition day strictly to VN UTC+7 date (not HKO UTC+8 date) for $label",
    ({ termName, previousTermName, vnDate, hkoDate, expectedVnTransitionAt }) => {
      const vnInfo = computeSolarTermInfo(vnDate);
      const hkoDateInVn = computeSolarTermInfo(hkoDate);
      const hkoInfoUtc8 = computeSolarTermInfo(hkoDate, DEFAULT_ASTRONOMY_PROVIDER, 480);

      expect(vnInfo).toEqual({
        name: termName,
        isTransitionDay: true,
        transitionAt: expectedVnTransitionAt,
        previousTermName,
        startedOn: vnDate,
      });

      // On the next civil day (HKO's transition date), VN is already past the transition.
      expect(hkoDateInVn).toEqual({
        name: termName,
        isTransitionDay: false,
        startedOn: vnDate,
      });
      expect(hkoDateInVn.transitionAt).toBeUndefined();
      expect(hkoDateInVn.previousTermName).toBeUndefined();

      // Confirming at UTC+8 it falls on HKO's date.
      expect(hkoInfoUtc8.isTransitionDay).toBe(true);
      expect(hkoInfoUtc8.name).toBe(termName);
    },
  );

  /**
   * Real midnight-sensitive ΔT cases in the 23:55–00:05 UTC+7 window extracted
   * across 1901–2100 (cross-checked with HKO T{YYYY}e.txt).
   */
  const midnightSensitiveFixtures: ReadonlyArray<{
    readonly label: string;
    readonly termName: string;
    readonly previousTermName: string;
    readonly transitionDate: SolarDate;
    readonly expectedTransitionAt: string;
  }> = [
    {
      label: "1938 Thu phân (+00:00:01 after midnight UTC+7)",
      termName: "Thu phân",
      previousTermName: "Bạch lộ",
      transitionDate: { year: 1938, month: 9, day: 24 },
      expectedTransitionAt: "1938-09-24T00:00:01+07:00",
    },
    {
      label: "1946 Đại tuyết (23:59:57 before midnight UTC+7)",
      termName: "Đại tuyết",
      previousTermName: "Tiểu tuyết",
      transitionDate: { year: 1946, month: 12, day: 7 },
      expectedTransitionAt: "1946-12-07T23:59:57+07:00",
    },
    {
      label: "1980 Đông chí (23:56:09 before midnight UTC+7)",
      termName: "Đông chí",
      previousTermName: "Đại tuyết",
      transitionDate: { year: 1980, month: 12, day: 21 },
      expectedTransitionAt: "1980-12-21T23:56:09+07:00",
    },
    {
      label: "2003 Hàn lộ (00:00:30 after midnight UTC+7)",
      termName: "Hàn lộ",
      previousTermName: "Thu phân",
      transitionDate: { year: 2003, month: 10, day: 9 },
      expectedTransitionAt: "2003-10-09T00:00:30+07:00",
    },
    {
      label: "2004 Tiểu mãn (23:59:00 before midnight UTC+7)",
      termName: "Tiểu mãn",
      previousTermName: "Lập hạ",
      transitionDate: { year: 2004, month: 5, day: 20 },
      expectedTransitionAt: "2004-05-20T23:59:00+07:00",
    },
    {
      label: "2014 Xuân phân (23:56:50 before midnight UTC+7)",
      termName: "Xuân phân",
      previousTermName: "Kinh trập",
      transitionDate: { year: 2014, month: 3, day: 20 },
      expectedTransitionAt: "2014-03-20T23:56:50+07:00",
    },
    {
      label: "2014 Bạch lộ (00:01:27 after midnight UTC+7)",
      termName: "Bạch lộ",
      previousTermName: "Xử thử",
      transitionDate: { year: 2014, month: 9, day: 8 },
      expectedTransitionAt: "2014-09-08T00:01:27+07:00",
    },
    {
      label: "2038 Đại thử (23:59:54 before midnight UTC+7)",
      termName: "Đại thử",
      previousTermName: "Tiểu thử",
      transitionDate: { year: 2038, month: 7, day: 22 },
      expectedTransitionAt: "2038-07-22T23:59:54+07:00",
    },
    {
      label: "2074 Xử thử (00:00:13 after midnight UTC+7)",
      termName: "Xử thử",
      previousTermName: "Lập thu",
      transitionDate: { year: 2074, month: 8, day: 23 },
      expectedTransitionAt: "2074-08-23T00:00:13+07:00",
    },
    {
      label: "2076 Kinh trập (00:00:40 after midnight UTC+7)",
      termName: "Kinh trập",
      previousTermName: "Vũ thủy",
      transitionDate: { year: 2076, month: 3, day: 5 },
      expectedTransitionAt: "2076-03-05T00:00:40+07:00",
    },
  ];

  it.each(midnightSensitiveFixtures)(
    "preserves exact D-1 / D / D+1 transition boundary for $label",
    ({ termName, previousTermName, transitionDate, expectedTransitionAt }) => {
      const targetJdn = solarToJdn(transitionDate);
      const dayBefore = jdnToSolar(targetJdn - 1);
      const dayAfter = jdnToSolar(targetJdn + 1);

      const beforeInfo = computeSolarTermInfo(dayBefore);
      const onDayInfo = computeSolarTermInfo(transitionDate);
      const afterInfo = computeSolarTermInfo(dayAfter);

      expect(beforeInfo.isTransitionDay).toBe(false);
      expect(beforeInfo.name).toBe(previousTermName);
      expect(beforeInfo.transitionAt).toBeUndefined();
      expect(beforeInfo.previousTermName).toBeUndefined();

      expect(onDayInfo).toEqual({
        name: termName,
        isTransitionDay: true,
        transitionAt: expectedTransitionAt,
        previousTermName,
        startedOn: transitionDate,
      });

      expect(afterInfo).toEqual({
        name: termName,
        isTransitionDay: false,
        startedOn: transitionDate,
      });
    },
  );
});

describe("solar-terms D-1 -> D -> D+1 continuity, wraparound & year boundaries", () => {
  it("resolves D-1, D, D+1 accurately across Kinh trập (23) -> Xuân phân (0) wraparound in 2026", () => {
    const dayBefore = computeSolarTermInfo({ year: 2026, month: 3, day: 19 });
    const transitionDay = computeSolarTermInfo({ year: 2026, month: 3, day: 20 });
    const dayAfter = computeSolarTermInfo({ year: 2026, month: 3, day: 21 });

    expect(dayBefore).toEqual({
      name: "Kinh trập",
      isTransitionDay: false,
      startedOn: { year: 2026, month: 3, day: 5 },
    });
    expect("transitionAt" in dayBefore).toBe(false);
    expect("previousTermName" in dayBefore).toBe(false);
    expect(Object.isFrozen(dayBefore)).toBe(true);

    expect(transitionDay).toEqual({
      name: "Xuân phân",
      isTransitionDay: true,
      transitionAt: "2026-03-20T21:45:36+07:00",
      previousTermName: "Kinh trập",
      startedOn: { year: 2026, month: 3, day: 20 },
    });
    expect(Object.isFrozen(transitionDay)).toBe(true);

    expect(dayAfter).toEqual({
      name: "Xuân phân",
      isTransitionDay: false,
      startedOn: { year: 2026, month: 3, day: 20 },
    });
    expect("transitionAt" in dayAfter).toBe(false);
    expect("previousTermName" in dayAfter).toBe(false);
    expect(Object.isFrozen(dayAfter)).toBe(true);
  });

  it("carries previous year's Đông chí across Jan 1 until Tiểu hàn and handles Dec 31 cleanly", () => {
    // 2026-01-01..04 are before Tiểu hàn (2026-01-05) -> Đông chí started on 2025-12-21
    const jan1_2026 = computeSolarTermInfo({ year: 2026, month: 1, day: 1 });
    const jan4_2026 = computeSolarTermInfo({ year: 2026, month: 1, day: 4 });
    const jan5_2026 = computeSolarTermInfo({ year: 2026, month: 1, day: 5 });
    const dec31_2026 = computeSolarTermInfo({ year: 2026, month: 12, day: 31 });

    expect(jan1_2026).toEqual({
      name: "Đông chí",
      isTransitionDay: false,
      startedOn: { year: 2025, month: 12, day: 21 },
    });
    expect(jan4_2026).toEqual({
      name: "Đông chí",
      isTransitionDay: false,
      startedOn: { year: 2025, month: 12, day: 21 },
    });
    expect(jan5_2026).toEqual({
      name: "Tiểu hàn",
      isTransitionDay: true,
      transitionAt: "2026-01-05T15:23:03+07:00",
      previousTermName: "Đông chí",
      startedOn: { year: 2026, month: 1, day: 5 },
    });
    expect(dec31_2026).toEqual({
      name: "Đông chí",
      isTransitionDay: false,
      startedOn: { year: 2026, month: 12, day: 22 },
    });

    // minSolarYear (1901-01-01) pulls Đông chí from 1900-12-22
    expect(computeSolarTermInfo({ year: 1901, month: 1, day: 1 })).toEqual({
      name: "Đông chí",
      isTransitionDay: false,
      startedOn: { year: 1900, month: 12, day: 22 },
    });

    // maxSolarYear (2100-12-31) stays in Đông chí started on 2100-12-22
    expect(computeSolarTermInfo({ year: 2100, month: 12, day: 31 })).toEqual({
      name: "Đông chí",
      isTransitionDay: false,
      startedOn: { year: 2100, month: 12, day: 22 },
    });
  });

  it("filters exact 00:00:00 Jan 1 and 23:59:59 Dec 31 UTC+7 transitions into the right civil year", () => {
    const dec31_2025_235959 =
      utc7MidnightToJdUt(solarToJdn({ year: 2026, month: 1, day: 1 })) - 1 / 86400;
    const jan1_2026_000000 = utc7MidnightToJdUt(solarToJdn({ year: 2026, month: 1, day: 1 }));
    const dec31_2026_235959 =
      utc7MidnightToJdUt(solarToJdn({ year: 2027, month: 1, day: 1 })) - 1 / 86400;
    const jan1_2027_000000 = utc7MidnightToJdUt(solarToJdn({ year: 2027, month: 1, day: 1 }));

    const mockProvider = createMockProvider([
      { termIndex: 18, longitudeDeg: 270, instant: { jdUt: dec31_2025_235959 } },
      { termIndex: 19, longitudeDeg: 285, instant: { jdUt: jan1_2026_000000 } },
      { termIndex: 18, longitudeDeg: 270, instant: { jdUt: dec31_2026_235959 } },
      { termIndex: 19, longitudeDeg: 285, instant: { jdUt: jan1_2027_000000 } },
    ]);

    const year2026 = getSolarTermsForYear(2026, mockProvider);
    expect(year2026).toHaveLength(2);
    expect(year2026[0]?.transitionAt).toBe("2026-01-01T00:00:00+07:00");
    expect(year2026[1]?.transitionAt).toBe("2026-12-31T23:59:59+07:00");
  });
});

describe("solar-terms caching, immutability & strict validation", () => {
  it("caches per (provider, solarYear, utcOffsetMinutes) and returns frozen arrays", () => {
    const findSolarTermsSpy = vi.fn((startJdUt: number, endJdUt: number) =>
      DEFAULT_ASTRONOMY_PROVIDER.findSolarTerms!(startJdUt, endJdUt),
    );
    const spyProvider: AstronomyProvider = {
      providerId: ASTRONOMY_ENGINE_PROVIDER_ID,
      findNewMoons: () => [],
      findMajorSolarTerms: () => [],
      findSolarTerms: findSolarTermsSpy,
      getSunEclipticLongitude: () => 0,
    };

    const first = getSolarTermsForYear(2026, spyProvider, 420);
    const second = getSolarTermsForYear(2026, spyProvider, 420);
    const utc8 = getSolarTermsForYear(2026, spyProvider, 480);

    expect(first).toBe(second);
    expect(first).not.toBe(utc8);
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first[0])).toBe(true);
    expect(findSolarTermsSpy).toHaveBeenCalledTimes(2);
  });

  it("throws clear errors on invalid inputs, missing findSolarTerms, malformed termIndex, or empty provider", () => {
    expect(() => getSolarTermsForYear(2026.5)).toThrow(RangeError);
    expect(() => getSolarTermsForYear(Number.NaN)).toThrow(RangeError);
    expect(() =>
      getSolarTermsForYear(2026, DEFAULT_ASTRONOMY_PROVIDER, Number.POSITIVE_INFINITY),
    ).toThrow(RangeError);
    expect(() => computeSolarTermInfo({ year: 2026, month: 2, day: 30 })).toThrow(RangeError);
    expect(() => computeSolarTermInfo({ year: 2025, month: 2, day: 29 })).toThrow(RangeError);

    const providerWithoutSolarTerms: AstronomyProvider = {
      providerId: "no-solar-terms-provider",
      findNewMoons: () => [],
      findMajorSolarTerms: () => [],
      getSunEclipticLongitude: () => 0,
    };
    expect(() => getSolarTermsForYear(2026, providerWithoutSolarTerms)).toThrow(/findSolarTerms/);

    const malformedTermIndexProvider = createMockProvider([
      {
        termIndex: 24,
        longitudeDeg: 360,
        instant: { jdUt: utc7MidnightToJdUt(solarToJdn({ year: 2026, month: 3, day: 20 })) },
      },
    ]);
    expect(() => getSolarTermsForYear(2026, malformedTermIndexProvider)).toThrow(RangeError);

    const emptyProvider = createMockProvider([]);
    expect(() => computeSolarTermInfo({ year: 2026, month: 1, day: 2 }, emptyProvider)).toThrow(
      /Không tìm thấy tiết khí/,
    );
  });
});

describe("solar-terms full-range property tests across 1901–2100 (4,800 transitions)", () => {
  const EXPECTED_ANNUAL_TERM_ORDER = [
    19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18,
  ] as const;

  it("produces exactly 24 ordered transitions every year with 14–17 day intervals and valid ISO +07:00 timestamps", () => {
    let totalTransitions = 0;
    let previousTransition: { jdn: number; jdUt: number; termIndex: number } | null = null;
    const isoUtc7Regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+07:00$/;

    for (let year = 1901; year <= 2100; year += 1) {
      const terms = getSolarTermsForYear(year);
      expect(terms).toHaveLength(24);

      for (let i = 0; i < 24; i += 1) {
        const current = terms[i]!;
        expect(current.termIndex).toBe(EXPECTED_ANNUAL_TERM_ORDER[i]);
        expect(current.solar.year).toBe(year);
        expect(current.transitionAt).toMatch(isoUtc7Regex);
        expect(current.transitionAt.startsWith(formatSolarDateIso(current.solar))).toBe(true);

        if (previousTransition !== null) {
          const dayGap = current.jdn - previousTransition.jdn;
          const jdGap = current.jdUt - previousTransition.jdUt;
          expect(current.jdUt).toBeGreaterThan(previousTransition.jdUt);
          expect(current.termIndex).toBe((previousTransition.termIndex + 1) % 24);
          expect(dayGap).toBeGreaterThanOrEqual(14);
          expect(dayGap).toBeLessThanOrEqual(17);
          expect(jdGap).toBeGreaterThan(14.5);
          expect(jdGap).toBeLessThan(16.0);
        }

        previousTransition = current;
        totalTransitions += 1;
      }
    }

    expect(totalTransitions).toBe(4800);
  });
});

describe("resolveSolarTerm FR-07 Gate & Provenance guards (S04 §1.2, §5.3 / ADR-008 / ADR-016)", () => {
  const sampleTransitionDay: SolarDate = { year: 2026, month: 3, day: 20 };
  const sampleRegularDay: SolarDate = { year: 2026, month: 1, day: 1 };

  it("returns unavailable on the real v2026.1 snapshot without synthesizing solar terms", () => {
    const v2026 = createV2026Snapshot();
    const result = resolveSolarTerm(sampleTransitionDay, v2026);

    expect(result).toEqual({
      status: "unavailable",
      reason: V2026_1_CULTURAL_RULES.solarTerm.reason,
    });
    expect(Object.isFrozen(result)).toBe(true);
  });

  it("returns verified with deduplicated sourceIds and rulesVersion when all gates pass", () => {
    const approvedSnapshot = createVerifiedSolarTermSnapshot({
      sourceIds: ["  src-astronomy-engine ", "src-hko-solar-terms", "src-astronomy-engine"],
    });

    const transitionResult = resolveSolarTerm(sampleTransitionDay, approvedSnapshot);
    expect(transitionResult).toEqual({
      status: "verified",
      value: {
        name: "Xuân phân",
        isTransitionDay: true,
        transitionAt: "2026-03-20T21:45:36+07:00",
        previousTermName: "Kinh trập",
        startedOn: { year: 2026, month: 3, day: 20 },
      },
      sourceIds: ["src-astronomy-engine", "src-hko-solar-terms"],
      rulesVersion: "v2026.1",
    });
    expect(Object.isFrozen(transitionResult)).toBe(true);
    if (transitionResult.status === "verified") {
      expect(Object.isFrozen(transitionResult.value)).toBe(true);
      expect(Object.isFrozen(transitionResult.sourceIds)).toBe(true);
    }

    const regularResult = resolveSolarTerm(sampleRegularDay, approvedSnapshot, {
      utcOffsetMinutes: 420,
    });
    expect(regularResult).toEqual({
      status: "verified",
      value: {
        name: "Đông chí",
        isTransitionDay: false,
        startedOn: { year: 2025, month: 12, day: 21 },
      },
      sourceIds: ["src-astronomy-engine", "src-hko-solar-terms"],
      rulesVersion: "v2026.1",
    });
  });

  it("returns unavailable when snapshot is malformed, lacks rulesVersion, or is draft/retired", () => {
    const nullResult = resolveSolarTerm(sampleTransitionDay, null as unknown as RuleSnapshot);
    expect(nullResult.status).toBe("unavailable");

    const emptyVersionResult = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot(undefined, { rulesVersion: "   " }),
    );
    expect(emptyVersionResult.status).toBe("unavailable");

    const draftSnapshotResult = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot(undefined, { status: "draft" }),
    );
    expect(draftSnapshotResult.status).toBe("unavailable");

    const retiredSnapshotResult = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot(undefined, { status: "retired" }),
    );
    expect(retiredSnapshotResult.status).toBe("unavailable");
  });

  it("returns unavailable when culturalRuleSet is missing or not published", () => {
    const missingCulturalSet = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot(undefined, {
        culturalRuleSet: undefined as unknown as CulturalRuleSetRecord,
      }),
    );
    expect(missingCulturalSet.status).toBe("unavailable");

    const draftCulturalSet = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot(undefined, undefined, { status: "draft" }),
    );
    expect(draftCulturalSet.status).toBe("unavailable");

    const retiredCulturalSet = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot(undefined, undefined, { status: "retired" }),
    );
    expect(retiredCulturalSet.status).toBe("unavailable");
  });

  it("returns unavailable when solarTerm config is missing, disabled, or not verified", () => {
    const missingConfig = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot(undefined, undefined, {
        solarTerm: undefined as unknown as SolarTermRuleConfig,
      }),
    );
    expect(missingConfig).toEqual({
      status: "unavailable",
      reason: DEFAULT_CULTURAL_UNAVAILABLE_REASON,
    });

    const disabledFlag = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot({ enabled: false, reason: "Tạm tắt Tiết khí." }),
    );
    expect(disabledFlag).toEqual({
      status: "unavailable",
      reason: "Tạm tắt Tiết khí.",
    });

    const unverifiedAvailability = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot({ availability: "unavailable", reason: undefined }),
    );
    expect(unverifiedAvailability).toEqual({
      status: "unavailable",
      reason: DEFAULT_CULTURAL_UNAVAILABLE_REASON,
    });
  });

  it("returns unavailable when provider lacks findSolarTerms or astronomyProviderId is missing/mismatched", () => {
    const approvedSnapshot = createVerifiedSolarTermSnapshot();

    const noFindSolarTermsProvider: AstronomyProvider = {
      providerId: ASTRONOMY_ENGINE_PROVIDER_ID,
      findNewMoons: () => [],
      findMajorSolarTerms: () => [],
      getSunEclipticLongitude: () => 0,
    };
    const missingMethodResult = resolveSolarTerm(sampleTransitionDay, approvedSnapshot, {
      provider: noFindSolarTermsProvider,
    });
    expect(missingMethodResult.status).toBe("unavailable");

    const emptyExpectedId = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot({ astronomyProviderId: "   " }),
    );
    expect(emptyExpectedId.status).toBe("unavailable");

    const nonStringExpectedId = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot({
        astronomyProviderId: undefined as unknown as string,
      }),
    );
    expect(nonStringExpectedId.status).toBe("unavailable");

    const mismatchedExpectedId = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot({ astronomyProviderId: "astronomy-engine@2.1.19" }),
    );
    expect(mismatchedExpectedId.status).toBe("unavailable");

    const emptyActualProviderId = resolveSolarTerm(sampleTransitionDay, approvedSnapshot, {
      provider: createMockProvider([], "   "),
    });
    expect(emptyActualProviderId.status).toBe("unavailable");

    const nonStringActualProviderId = resolveSolarTerm(sampleTransitionDay, approvedSnapshot, {
      provider: {
        ...createMockProvider([]),
        providerId: undefined as unknown as string,
      },
    });
    expect(nonStringActualProviderId.status).toBe("unavailable");
  });

  it("returns unavailable when sources or sourceIds are missing, empty, invalid, draft, or retired", () => {
    const missingSources = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot(undefined, {
        sources: undefined as unknown as readonly RuleSourceRecord[],
      }),
    );
    expect(missingSources.status).toBe("unavailable");

    const blankPublishedSourceKey = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot(
        { sourceIds: ["src-astronomy-engine"] },
        {
          sources: [
            {
              ...TEST_PUBLISHED_SOLAR_TERM_SOURCES[0]!,
              sourceKey: "   ",
            },
          ],
        },
      ),
    );
    expect(blankPublishedSourceKey.status).toBe("unavailable");

    const emptySourceIds = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot({ sourceIds: [] }),
    );
    expect(emptySourceIds.status).toBe("unavailable");

    const blankSourceId = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot({ sourceIds: ["   "] }),
    );
    expect(blankSourceId.status).toBe("unavailable");

    const nonStringSourceId = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot({ sourceIds: [123 as unknown as string] }),
    );
    expect(nonStringSourceId.status).toBe("unavailable");

    const unknownSourceId = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot({ sourceIds: ["src-does-not-exist"] }),
    );
    expect(unknownSourceId.status).toBe("unavailable");

    const draftSourceId = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot({ sourceIds: ["src-draft-solarterm"] }),
    );
    expect(draftSourceId.status).toBe("unavailable");

    const retiredSourceId = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot({ sourceIds: ["src-retired-solarterm"] }),
    );
    expect(retiredSourceId.status).toBe("unavailable");

    const mixedPublishedAndDraft = resolveSolarTerm(
      sampleTransitionDay,
      createVerifiedSolarTermSnapshot({
        sourceIds: ["src-astronomy-engine", "src-draft-solarterm"],
      }),
    );
    expect(mixedPublishedAndDraft.status).toBe("unavailable");
  });
});
