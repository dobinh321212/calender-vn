import { describe, expect, it } from "vitest";
import {
  DEFAULT_CULTURAL_UNAVAILABLE_REASON,
  EARTHLY_BRANCHES,
  HEAVENLY_STEMS,
  SUPPORTED_CAN_CHI_CONVENTION_ID,
  computeCanChiSystemA,
  formatSexagenaryPair,
  getDayCanChi,
  getDayCanChiIndices,
  getLunarMonthCanChi,
  getLunarMonthCanChiIndices,
  getLunarYearCanChi,
  getLunarYearCanChiIndices,
  jdnToSolar,
  resolveCanChi,
  solarToJdn,
  solarToLunar,
  type CanChiRuleConfig,
  type CulturalRuleSetRecord,
  type LunarDate,
  type RuleSnapshot,
  type RuleSourceRecord,
  type SolarDate,
} from "../../../src";
import { V2026_1_CULTURAL_RULES, createV2026Snapshot } from "../holidays/v2026-snapshot";

const TEST_PUBLISHED_CAN_CHI_SOURCES: readonly RuleSourceRecord[] = Object.freeze([
  {
    id: "src-le-thanh-lan",
    sourceKey: "src-le-thanh-lan",
    title: "Lịch hai mươi mốt thế kỷ (0001–2100)",
    publisher: "PGS.TS. Lê Thành Lân",
    sourceType: "editorial-reference",
    version: "21st-century",
    license: "Đối chiếu thủ công các mốc fixture (không sao chép toàn văn)",
    accessedAt: "2026-12-17",
    reviewedAt: "2026-12-19",
    reviewedBy: "C07",
    status: "published",
  },
  {
    id: "src-hoang-xuan-han",
    sourceKey: "src-hoang-xuan-han",
    title: "Lịch và lịch Việt Nam (1982)",
    publisher: "GS. Hoàng Xuân Hãn",
    sourceType: "editorial-reference",
    version: "1982",
    license: "Tham chiếu quy tắc lịch pháp Việt Nam",
    accessedAt: "2026-12-17",
    reviewedAt: "2026-12-19",
    reviewedBy: "C07",
    status: "published",
  },
  {
    id: "src-draft-canchi",
    sourceKey: "src-draft-canchi",
    title: "Nguồn bản nháp chưa duyệt",
    publisher: "Internal Draft",
    sourceType: "editorial-reference",
    version: "0.1-draft",
    license: "Internal",
    accessedAt: "2026-12-19",
    status: "draft",
  },
  {
    id: "src-retired-canchi",
    sourceKey: "src-retired-canchi",
    title: "Nguồn cũ đã thu hồi",
    publisher: "Internal Archive",
    sourceType: "editorial-reference",
    version: "0.0-retired",
    license: "Internal",
    accessedAt: "2026-12-19",
    status: "retired",
  },
]);

function createVerifiedCanChiSnapshot(
  canChiOverrides?: Partial<CanChiRuleConfig>,
  snapshotOverrides?: Partial<RuleSnapshot>,
  culturalRuleSetOverrides?: Partial<CulturalRuleSetRecord>,
): RuleSnapshot {
  const base = createV2026Snapshot();
  const canChi: CanChiRuleConfig = {
    ...V2026_1_CULTURAL_RULES.canChi,
    enabled: true,
    availability: "verified",
    conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
    sourceIds: ["src-le-thanh-lan", "src-hoang-xuan-han"],
    reason: undefined,
    ...canChiOverrides,
  };

  return createV2026Snapshot({
    status: "published",
    sources: [...base.sources, ...TEST_PUBLISHED_CAN_CHI_SOURCES],
    culturalRuleSet: {
      ...V2026_1_CULTURAL_RULES,
      status: "published",
      canChi,
      ...culturalRuleSetOverrides,
    },
    ...snapshotOverrides,
  });
}

describe("can-chi constants & formatSexagenaryPair (S04 §2.1)", () => {
  it("exports frozen canonical 10 Heavenly Stems, 12 Earthly Branches, and System A convention ID", () => {
    expect(HEAVENLY_STEMS).toEqual([
      "Giáp",
      "Ất",
      "Bính",
      "Đinh",
      "Mậu",
      "Kỷ",
      "Canh",
      "Tân",
      "Nhâm",
      "Quý",
    ]);
    expect(EARTHLY_BRANCHES).toEqual([
      "Tý",
      "Sửu",
      "Dần",
      "Mão",
      "Thìn",
      "Tỵ",
      "Ngọ",
      "Mùi",
      "Thân",
      "Dậu",
      "Tuất",
      "Hợi",
    ]);
    expect(Object.isFrozen(HEAVENLY_STEMS)).toBe(true);
    expect(Object.isFrozen(EARTHLY_BRANCHES)).toBe(true);
    expect(SUPPORTED_CAN_CHI_CONVENTION_ID).toBe("vn-canchi-tet-lunar-v1");
  });

  it("normalizes positive, zero, and negative indices safely modulo 10 and 12", () => {
    expect(formatSexagenaryPair(0, 0)).toBe("Giáp Tý");
    expect(formatSexagenaryPair(9, 11)).toBe("Quý Hợi");
    expect(formatSexagenaryPair(10, 12)).toBe("Giáp Tý");
    expect(formatSexagenaryPair(60, 60)).toBe("Giáp Tý");
    expect(formatSexagenaryPair(-1, -1)).toBe("Quý Hợi");
    expect(formatSexagenaryPair(-10, -12)).toBe("Giáp Tý");
    expect(formatSexagenaryPair(-14, -10)).toBe("Canh Dần");
  });

  it("throws RangeError on non-integer or non-finite indices", () => {
    expect(() => formatSexagenaryPair(1.5, 0)).toThrow(RangeError);
    expect(() => formatSexagenaryPair(0, Number.NaN)).toThrow(RangeError);
    expect(() => formatSexagenaryPair(Number.POSITIVE_INFINITY, 0)).toThrow(RangeError);
  });
});

describe("can-chi independent oracle golden fixtures (HKO T{YYYY}e.txt 1901–2100 + HKO Table 2/4 + JDN anchor)", () => {
  /**
   * Verified directly against Hong Kong Observatory `T{YYYY}e.txt` headers
   * (`Gregorian-Lunar Calendar Conversion Table of YYYY (Gan-zhi - year of ...)`):
   * 200/200 years (`1901`..`2100`) cross-checked in `/tmp/lich-viet-oracles/hko/`.
   */
  const hkoYearFixtures: ReadonlyArray<{
    readonly year: number;
    readonly hkoHeaderGanZhi: string;
    readonly expected: string;
    readonly canIndex: number;
    readonly chiIndex: number;
    readonly cycleIndex: number;
  }> = [
    {
      year: 1900,
      hkoHeaderGanZhi: "Geng-zi (preceding 1901)",
      expected: "Canh Tý",
      canIndex: 6,
      chiIndex: 0,
      cycleIndex: 36,
    },
    {
      year: 1901,
      hkoHeaderGanZhi: "T1901e.txt: Xin-chou",
      expected: "Tân Sửu",
      canIndex: 7,
      chiIndex: 1,
      cycleIndex: 37,
    },
    {
      year: 1984,
      hkoHeaderGanZhi: "T1984e.txt: Jia-zi",
      expected: "Giáp Tý",
      canIndex: 0,
      chiIndex: 0,
      cycleIndex: 0,
    },
    {
      year: 1985,
      hkoHeaderGanZhi: "T1985e.txt: Yi-chou",
      expected: "Ất Sửu",
      canIndex: 1,
      chiIndex: 1,
      cycleIndex: 1,
    },
    {
      year: 1999,
      hkoHeaderGanZhi: "T1999e.txt: Ji-mao",
      expected: "Kỷ Mão",
      canIndex: 5,
      chiIndex: 3,
      cycleIndex: 15,
    },
    {
      year: 2000,
      hkoHeaderGanZhi: "T2000e.txt: Geng-chen",
      expected: "Canh Thìn",
      canIndex: 6,
      chiIndex: 4,
      cycleIndex: 16,
    },
    {
      year: 2006,
      hkoHeaderGanZhi: "T2006e.txt: Bing-xu",
      expected: "Bính Tuất",
      canIndex: 2,
      chiIndex: 10,
      cycleIndex: 22,
    },
    {
      year: 2007,
      hkoHeaderGanZhi: "T2007e.txt: Ding-hai",
      expected: "Đinh Hợi",
      canIndex: 3,
      chiIndex: 11,
      cycleIndex: 23,
    },
    {
      year: 2024,
      hkoHeaderGanZhi: "T2024e.txt: Jia-chen",
      expected: "Giáp Thìn",
      canIndex: 0,
      chiIndex: 4,
      cycleIndex: 40,
    },
    {
      year: 2025,
      hkoHeaderGanZhi: "T2025e.txt: Yi-si",
      expected: "Ất Tỵ",
      canIndex: 1,
      chiIndex: 5,
      cycleIndex: 41,
    },
    {
      year: 2026,
      hkoHeaderGanZhi: "T2026e.txt: Bing-wu",
      expected: "Bính Ngọ",
      canIndex: 2,
      chiIndex: 6,
      cycleIndex: 42,
    },
    {
      year: 2033,
      hkoHeaderGanZhi: "T2033e.txt: Gui-chou",
      expected: "Quý Sửu",
      canIndex: 9,
      chiIndex: 1,
      cycleIndex: 49,
    },
    {
      year: 2034,
      hkoHeaderGanZhi: "T2034e.txt: Jia-yin",
      expected: "Giáp Dần",
      canIndex: 0,
      chiIndex: 2,
      cycleIndex: 50,
    },
    {
      year: 2051,
      hkoHeaderGanZhi: "T2051e.txt: Xin-wei",
      expected: "Tân Mùi",
      canIndex: 7,
      chiIndex: 7,
      cycleIndex: 7,
    },
    {
      year: 2100,
      hkoHeaderGanZhi: "T2100e.txt: Geng-shen",
      expected: "Canh Thân",
      canIndex: 6,
      chiIndex: 8,
      cycleIndex: 56,
    },
  ];

  it.each(hkoYearFixtures)(
    "matches HKO Sexagenary Year for $year ($hkoHeaderGanZhi -> $expected)",
    ({ year, expected, canIndex, chiIndex, cycleIndex }) => {
      expect(getLunarYearCanChi(year)).toBe(expected);
      expect(getLunarYearCanChiIndices(year)).toEqual({ canIndex, chiIndex, cycleIndex });
    },
  );

  /**
   * Anchor dates cross-checked against:
   * - Astronomical JDN (`2000-01-01 = JDN 2451545 -> 戊午 / Mậu Ngọ`, `cycleIndex = 54`)
   * - HKO `T{YYYY}e.txt` + `stemsandbranches.htm` Table 2 & Table 4
   * - Verified Vietnamese lunar dates (`C03` NASA + HKO + Lê Thành Lân, `UTC+7`).
   */
  const anchorFixtures: ReadonlyArray<{
    readonly label: string;
    readonly solar: SolarDate;
    readonly expectedLunar: LunarDate;
    readonly expectedJdn: number;
    readonly expectedCanChi: {
      readonly year: string;
      readonly month: string;
      readonly day: string;
    };
    readonly expectedDayIndices: {
      readonly canIndex: number;
      readonly chiIndex: number;
      readonly cycleIndex: number;
    };
  }> = [
    {
      label: "2000-01-01 (JDN 2451545 epoch, 1999-11-25 âm, HKO T1999e/T2000e)",
      solar: { year: 2000, month: 1, day: 1 },
      expectedLunar: { year: 1999, month: 11, day: 25, isLeapMonth: false },
      expectedJdn: 2451545,
      expectedCanChi: { year: "Kỷ Mão", month: "Bính Tý", day: "Mậu Ngọ" },
      expectedDayIndices: { canIndex: 4, chiIndex: 6, cycleIndex: 54 },
    },
    {
      label: "1901-01-01 (minSolarYear boundary, 1900-11-11 âm, HKO T1901e)",
      solar: { year: 1901, month: 1, day: 1 },
      expectedLunar: { year: 1900, month: 11, day: 11, isLeapMonth: false },
      expectedJdn: 2415386,
      expectedCanChi: { year: "Canh Tý", month: "Mậu Tý", day: "Kỷ Mão" },
      expectedDayIndices: { canIndex: 5, chiIndex: 3, cycleIndex: 15 },
    },
    {
      label: "2100-12-31 (maxSolarYear boundary, 2100-12-01 âm, HKO T2100e)",
      solar: { year: 2100, month: 12, day: 31 },
      expectedLunar: { year: 2100, month: 12, day: 1, isLeapMonth: false },
      expectedJdn: 2488434,
      expectedCanChi: { year: "Canh Thân", month: "Kỷ Sửu", day: "Đinh Mùi" },
      expectedDayIndices: { canIndex: 3, chiIndex: 7, cycleIndex: 43 },
    },
    {
      label: "2024-02-28 (day before Gregorian leap day, 2024-01-19 âm)",
      solar: { year: 2024, month: 2, day: 28 },
      expectedLunar: { year: 2024, month: 1, day: 19, isLeapMonth: false },
      expectedJdn: 2460369,
      expectedCanChi: { year: "Giáp Thìn", month: "Bính Dần", day: "Nhâm Tuất" },
      expectedDayIndices: { canIndex: 8, chiIndex: 10, cycleIndex: 58 },
    },
    {
      label: "2024-02-29 (Gregorian leap day, end of 60-day cycle Quý Hợi)",
      solar: { year: 2024, month: 2, day: 29 },
      expectedLunar: { year: 2024, month: 1, day: 20, isLeapMonth: false },
      expectedJdn: 2460370,
      expectedCanChi: { year: "Giáp Thìn", month: "Bính Dần", day: "Quý Hợi" },
      expectedDayIndices: { canIndex: 9, chiIndex: 11, cycleIndex: 59 },
    },
    {
      label: "2024-03-01 (day after leap day, wraps cleanly to Giáp Tý cycleIndex 0)",
      solar: { year: 2024, month: 3, day: 1 },
      expectedLunar: { year: 2024, month: 1, day: 21, isLeapMonth: false },
      expectedJdn: 2460371,
      expectedCanChi: { year: "Giáp Thìn", month: "Bính Dần", day: "Giáp Tý" },
      expectedDayIndices: { canIndex: 0, chiIndex: 0, cycleIndex: 0 },
    },
    {
      label: "2025-12-31 (Gregorian year-end before Tết, 2025-11-12 âm)",
      solar: { year: 2025, month: 12, day: 31 },
      expectedLunar: { year: 2025, month: 11, day: 12, isLeapMonth: false },
      expectedJdn: 2461041,
      expectedCanChi: { year: "Ất Tỵ", month: "Mậu Tý", day: "Giáp Tuất" },
      expectedDayIndices: { canIndex: 0, chiIndex: 10, cycleIndex: 10 },
    },
    {
      label: "2026-01-01 (Gregorian New Year still in lunar 2025, 2025-11-13 âm)",
      solar: { year: 2026, month: 1, day: 1 },
      expectedLunar: { year: 2025, month: 11, day: 13, isLeapMonth: false },
      expectedJdn: 2461042,
      expectedCanChi: { year: "Ất Tỵ", month: "Mậu Tý", day: "Ất Hợi" },
      expectedDayIndices: { canIndex: 1, chiIndex: 11, cycleIndex: 11 },
    },
  ];

  it.each(anchorFixtures)(
    "matches verified JDN, lunar date, and System A Can Chi for $label",
    ({ solar, expectedLunar, expectedJdn, expectedCanChi, expectedDayIndices }) => {
      expect(solarToJdn(solar)).toBe(expectedJdn);

      const lunarResult = solarToLunar(solar);
      expect(lunarResult.ok).toBe(true);
      if (lunarResult.ok) {
        expect(lunarResult.data).toEqual(expectedLunar);
      }

      expect(getDayCanChiIndices(solar)).toEqual(expectedDayIndices);
      expect(getDayCanChi(solar)).toBe(expectedCanChi.day);
      expect(computeCanChiSystemA(solar, expectedLunar)).toEqual({
        ...expectedCanChi,
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      });
    },
  );
});

describe("can-chi System A Tết year/month transitions & VN–CN shifted years (S04 §2.4)", () => {
  const tetTransitions: ReadonlyArray<{
    readonly label: string;
    readonly eveSolar: SolarDate;
    readonly eveLunar: LunarDate;
    readonly eveExpected: { readonly year: string; readonly month: string; readonly day: string };
    readonly tetSolar: SolarDate;
    readonly tetLunar: LunarDate;
    readonly tetExpected: { readonly year: string; readonly month: string; readonly day: string };
  }> = [
    {
      label: "1985 Tết Ất Sửu (VN 1985-01-21 vs CN/HKO 1985-02-20)",
      eveSolar: { year: 1985, month: 1, day: 20 },
      eveLunar: { year: 1984, month: 12, day: 30, isLeapMonth: false },
      eveExpected: { year: "Giáp Tý", month: "Đinh Sửu", day: "Kỷ Mùi" },
      tetSolar: { year: 1985, month: 1, day: 21 },
      tetLunar: { year: 1985, month: 1, day: 1, isLeapMonth: false },
      tetExpected: { year: "Ất Sửu", month: "Mậu Dần", day: "Canh Thân" },
    },
    {
      label: "2007 Tết Đinh Hợi (VN 2007-02-17 vs CN/HKO 2007-02-18)",
      eveSolar: { year: 2007, month: 2, day: 16 },
      eveLunar: { year: 2006, month: 12, day: 29, isLeapMonth: false },
      eveExpected: { year: "Bính Tuất", month: "Tân Sửu", day: "Tân Tỵ" },
      tetSolar: { year: 2007, month: 2, day: 17 },
      tetLunar: { year: 2007, month: 1, day: 1, isLeapMonth: false },
      tetExpected: { year: "Đinh Hợi", month: "Nhâm Dần", day: "Nhâm Ngọ" },
    },
    {
      label: "2026 Tết Bính Ngọ (29 Chạp 2026-02-16 -> Mùng 1 Tết 2026-02-17)",
      eveSolar: { year: 2026, month: 2, day: 16 },
      eveLunar: { year: 2025, month: 12, day: 29, isLeapMonth: false },
      eveExpected: { year: "Ất Tỵ", month: "Kỷ Sửu", day: "Tân Dậu" },
      tetSolar: { year: 2026, month: 2, day: 17 },
      tetLunar: { year: 2026, month: 1, day: 1, isLeapMonth: false },
      tetExpected: { year: "Bính Ngọ", month: "Canh Dần", day: "Nhâm Tuất" },
    },
    {
      label: "2034 Tết Giáp Dần after 2033 leap month 11 (2034-02-18 -> 2034-02-19)",
      eveSolar: { year: 2034, month: 2, day: 18 },
      eveLunar: { year: 2033, month: 12, day: 30, isLeapMonth: false },
      eveExpected: { year: "Quý Sửu", month: "Ất Sửu", day: "Ất Tỵ" },
      tetSolar: { year: 2034, month: 2, day: 19 },
      tetLunar: { year: 2034, month: 1, day: 1, isLeapMonth: false },
      tetExpected: { year: "Giáp Dần", month: "Bính Dần", day: "Bính Ngọ" },
    },
  ];

  it.each(tetTransitions)(
    "transitions year and month Can Chi strictly on Mùng 1 Tết for $label",
    ({ eveSolar, eveLunar, eveExpected, tetSolar, tetLunar, tetExpected }) => {
      expect(solarToLunar(eveSolar)).toEqual({ ok: true, data: eveLunar });
      expect(solarToLunar(tetSolar)).toEqual({ ok: true, data: tetLunar });

      expect(computeCanChiSystemA(eveSolar, eveLunar)).toEqual({
        ...eveExpected,
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      });
      expect(computeCanChiSystemA(tetSolar, tetLunar)).toEqual({
        ...tetExpected,
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      });
    },
  );
});

describe("can-chi leap lunar months (System A preserves preceding regular month Can Chi)", () => {
  it("keeps identical month Can Chi for 2025 regular month 6 and leap month 6 (Ất Tỵ / Quý Mùi)", () => {
    const regularEndSolar: SolarDate = { year: 2025, month: 7, day: 24 };
    const leapStartSolar: SolarDate = { year: 2025, month: 7, day: 25 };

    const regularLunar = solarToLunar(regularEndSolar);
    const leapLunar = solarToLunar(leapStartSolar);

    expect(regularLunar).toEqual({
      ok: true,
      data: { year: 2025, month: 6, day: 30, isLeapMonth: false },
    });
    expect(leapLunar).toEqual({
      ok: true,
      data: { year: 2025, month: 6, day: 1, isLeapMonth: true },
    });

    if (regularLunar.ok && leapLunar.ok) {
      const regularCC = computeCanChiSystemA(regularEndSolar, regularLunar.data);
      const leapCC = computeCanChiSystemA(leapStartSolar, leapLunar.data);

      expect(regularCC).toEqual({
        year: "Ất Tỵ",
        month: "Quý Mùi",
        day: "Giáp Ngọ",
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      });
      expect(leapCC).toEqual({
        year: "Ất Tỵ",
        month: "Quý Mùi",
        day: "Ất Mùi",
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      });
      expect(leapCC.month).toBe(regularCC.month);
    }
  });

  it("keeps identical month Can Chi across 2033 regular month 11 and leap month 11, then advances on month 12", () => {
    const regularEndSolar: SolarDate = { year: 2033, month: 12, day: 21 };
    const leapStartSolar: SolarDate = { year: 2033, month: 12, day: 22 };
    const leapEndSolar: SolarDate = { year: 2034, month: 1, day: 19 };
    const month12StartSolar: SolarDate = { year: 2034, month: 1, day: 20 };

    const regularEndLunar = solarToLunar(regularEndSolar);
    const leapStartLunar = solarToLunar(leapStartSolar);
    const leapEndLunar = solarToLunar(leapEndSolar);
    const month12StartLunar = solarToLunar(month12StartSolar);

    expect(regularEndLunar).toEqual({
      ok: true,
      data: { year: 2033, month: 11, day: 30, isLeapMonth: false },
    });
    expect(leapStartLunar).toEqual({
      ok: true,
      data: { year: 2033, month: 11, day: 1, isLeapMonth: true },
    });
    expect(leapEndLunar).toEqual({
      ok: true,
      data: { year: 2033, month: 11, day: 29, isLeapMonth: true },
    });
    expect(month12StartLunar).toEqual({
      ok: true,
      data: { year: 2033, month: 12, day: 1, isLeapMonth: false },
    });

    if (regularEndLunar.ok && leapStartLunar.ok && leapEndLunar.ok && month12StartLunar.ok) {
      expect(computeCanChiSystemA(regularEndSolar, regularEndLunar.data)).toEqual({
        year: "Quý Sửu",
        month: "Giáp Tý",
        day: "Bính Ngọ",
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      });
      expect(computeCanChiSystemA(leapStartSolar, leapStartLunar.data)).toEqual({
        year: "Quý Sửu",
        month: "Giáp Tý",
        day: "Đinh Mùi",
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      });
      expect(computeCanChiSystemA(leapEndSolar, leapEndLunar.data)).toEqual({
        year: "Quý Sửu",
        month: "Giáp Tý",
        day: "Ất Hợi",
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      });
      expect(computeCanChiSystemA(month12StartSolar, month12StartLunar.data)).toEqual({
        year: "Quý Sửu",
        month: "Ất Sửu",
        day: "Bính Tý",
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      });
    }
  });
});

describe("can-chi Ngũ Hổ Độn complete 5-pair × 12-month matrix (S04 §2.3 / HKO Table 4)", () => {
  const nguHoDonPairs: ReadonlyArray<{
    readonly pairLabel: string;
    readonly years: readonly [number, number];
    readonly expectedMonths: readonly string[];
  }> = [
    {
      pairLabel: "Giáp (2024) / Kỷ (2029) -> khởi Bính Dần",
      years: [2024, 2029],
      expectedMonths: [
        "Bính Dần",
        "Đinh Mão",
        "Mậu Thìn",
        "Kỷ Tỵ",
        "Canh Ngọ",
        "Tân Mùi",
        "Nhâm Thân",
        "Quý Dậu",
        "Giáp Tuất",
        "Ất Hợi",
        "Bính Tý",
        "Đinh Sửu",
      ],
    },
    {
      pairLabel: "Ất (2025) / Canh (2030) -> khởi Mậu Dần",
      years: [2025, 2030],
      expectedMonths: [
        "Mậu Dần",
        "Kỷ Mão",
        "Canh Thìn",
        "Tân Tỵ",
        "Nhâm Ngọ",
        "Quý Mùi",
        "Giáp Thân",
        "Ất Dậu",
        "Bính Tuất",
        "Đinh Hợi",
        "Mậu Tý",
        "Kỷ Sửu",
      ],
    },
    {
      pairLabel: "Bính (2026) / Tân (2031) -> khởi Canh Dần",
      years: [2026, 2031],
      expectedMonths: [
        "Canh Dần",
        "Tân Mão",
        "Nhâm Thìn",
        "Quý Tỵ",
        "Giáp Ngọ",
        "Ất Mùi",
        "Bính Thân",
        "Đinh Dậu",
        "Mậu Tuất",
        "Kỷ Hợi",
        "Canh Tý",
        "Tân Sửu",
      ],
    },
    {
      pairLabel: "Đinh (2027) / Nhâm (2032) -> khởi Nhâm Dần",
      years: [2027, 2032],
      expectedMonths: [
        "Nhâm Dần",
        "Quý Mão",
        "Giáp Thìn",
        "Ất Tỵ",
        "Bính Ngọ",
        "Đinh Mùi",
        "Mậu Thân",
        "Kỷ Dậu",
        "Canh Tuất",
        "Tân Hợi",
        "Nhâm Tý",
        "Quý Sửu",
      ],
    },
    {
      pairLabel: "Mậu (2028) / Quý (2033) -> khởi Giáp Dần",
      years: [2028, 2033],
      expectedMonths: [
        "Giáp Dần",
        "Ất Mão",
        "Bính Thìn",
        "Đinh Tỵ",
        "Mậu Ngọ",
        "Kỷ Mùi",
        "Canh Thân",
        "Tân Dậu",
        "Nhâm Tuất",
        "Quý Hợi",
        "Giáp Tý",
        "Ất Sửu",
      ],
    },
  ];

  it.each(nguHoDonPairs)("matches all 12 months for $pairLabel", ({ years, expectedMonths }) => {
    for (const lunarYear of years) {
      for (let month = 1; month <= 12; month += 1) {
        expect(getLunarMonthCanChi(lunarYear, month)).toBe(expectedMonths[month - 1]);
        const indices = getLunarMonthCanChiIndices(lunarYear, month);
        expect(indices.canIndex % 2).toBe(indices.chiIndex % 2);
        expect(indices.cycleIndex).toBeGreaterThanOrEqual(0);
        expect(indices.cycleIndex).toBeLessThan(60);
      }
    }
  });
});

describe("can-chi strict validation & no month=13 guard", () => {
  it("rejects invalid solar dates, non-integer lunar years, month=13, and malformed lunar shapes", () => {
    expect(() => getDayCanChi({ year: 2026, month: 2, day: 30 })).toThrow(RangeError);
    expect(() => getDayCanChiIndices({ year: 2025, month: 2, day: 29 })).toThrow(RangeError);
    expect(() => getLunarYearCanChi(2026.5)).toThrow(RangeError);
    expect(() => getLunarYearCanChiIndices(Number.NaN)).toThrow(RangeError);
    expect(() => getLunarMonthCanChi(2026, 0)).toThrow(RangeError);
    expect(() => getLunarMonthCanChi(2026, 13)).toThrow(/isLeapMonth/);
    expect(() => getLunarMonthCanChiIndices(2026, 1.5)).toThrow(RangeError);
    expect(() =>
      computeCanChiSystemA(
        { year: 2026, month: 2, day: 17 },
        { year: 2026, month: 13, day: 1, isLeapMonth: false },
      ),
    ).toThrow(RangeError);
    expect(() =>
      computeCanChiSystemA(
        { year: 2026, month: 2, day: 17 },
        { year: 2026, month: 1, day: 31, isLeapMonth: false },
      ),
    ).toThrow(RangeError);
  });
});

describe("can-chi full-range property tests across all 73,049 days (1901-01-01..2100-12-31)", () => {
  it("satisfies continuous +1 mod 10/12/60 progression, 60-day periodicity, and same-parity invariant", () => {
    const startJdn = solarToJdn({ year: 1901, month: 1, day: 1 });
    const endJdn = solarToJdn({ year: 2100, month: 12, day: 31 });
    const totalDays = endJdn - startJdn + 1;
    expect(totalDays).toBe(73049);

    const first60: Array<{
      canIndex: number;
      chiIndex: number;
      cycleIndex: number;
      label: string;
    }> = [];
    let prev: { canIndex: number; chiIndex: number; cycleIndex: number } | null = null;
    let verifiedCount = 0;

    for (let offset = 0; offset < totalDays; offset += 1) {
      const solar = jdnToSolar(startJdn + offset);
      const current = getDayCanChiIndices(solar);

      if (current.canIndex % 2 !== current.chiIndex % 2) {
        throw new Error(`Parity mismatch at offset ${offset}`);
      }
      if (current.cycleIndex < 0 || current.cycleIndex >= 60) {
        throw new Error(`Invalid cycleIndex ${current.cycleIndex} at offset ${offset}`);
      }

      if (prev !== null) {
        if (
          current.canIndex !== (prev.canIndex + 1) % 10 ||
          current.chiIndex !== (prev.chiIndex + 1) % 12 ||
          current.cycleIndex !== (prev.cycleIndex + 1) % 60
        ) {
          throw new Error(`Progression mismatch at offset ${offset}`);
        }
      }

      if (offset < 60) {
        first60.push({ ...current, label: getDayCanChi(solar) });
      } else {
        const expected = first60[offset % 60]!;
        if (
          current.canIndex !== expected.canIndex ||
          current.chiIndex !== expected.chiIndex ||
          current.cycleIndex !== expected.cycleIndex
        ) {
          throw new Error(`60-day periodicity mismatch at offset ${offset}`);
        }
        if (offset < 360 || offset >= totalDays - 120) {
          if (getDayCanChi(solar) !== expected.label) {
            throw new Error(`60-day label mismatch at offset ${offset}`);
          }
        }
      }

      prev = current;
      verifiedCount += 1;
    }

    expect(verifiedCount).toBe(73049);
    expect(first60).toHaveLength(60);
  });

  it("satisfies 60-year periodicity across 1900..2100", () => {
    for (let year = 1900; year <= 2040; year += 1) {
      expect(getLunarYearCanChi(year + 60)).toBe(getLunarYearCanChi(year));
      expect(getLunarYearCanChiIndices(year + 60)).toEqual(getLunarYearCanChiIndices(year));
    }
  });
});

describe("resolveCanChi FR-07 Gate & Provenance guards (S04 §1.2, §5.3 / ADR-008 / ADR-016)", () => {
  const sampleSolar: SolarDate = { year: 2026, month: 2, day: 17 };
  const sampleLunar: LunarDate = { year: 2026, month: 1, day: 1, isLeapMonth: false };

  it("returns unavailable on the real v2026.1 snapshot without synthesizing Can Chi", () => {
    const v2026 = createV2026Snapshot();
    const result = resolveCanChi(sampleSolar, sampleLunar, v2026);

    expect(result).toEqual({
      status: "unavailable",
      reason: V2026_1_CULTURAL_RULES.canChi.reason,
    });
    expect(Object.isFrozen(result)).toBe(true);
  });

  it("returns verified with deduplicated sourceIds and rulesVersion when all gates pass", () => {
    const approvedSnapshot = createVerifiedCanChiSnapshot({
      sourceIds: ["  src-le-thanh-lan ", "src-hoang-xuan-han", "src-le-thanh-lan"],
    });

    const result = resolveCanChi(sampleSolar, sampleLunar, approvedSnapshot);

    expect(result).toEqual({
      status: "verified",
      value: {
        year: "Bính Ngọ",
        month: "Canh Dần",
        day: "Nhâm Tuất",
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      },
      sourceIds: ["src-le-thanh-lan", "src-hoang-xuan-han"],
      rulesVersion: "v2026.1",
    });
    expect(Object.isFrozen(result)).toBe(true);
    if (result.status === "verified") {
      expect(Object.isFrozen(result.value)).toBe(true);
      expect(Object.isFrozen(result.sourceIds)).toBe(true);
    }
  });

  it("allows snapshot.status === undefined when published cultural config & sources are valid", () => {
    const snapshotWithoutExplicitStatus = createVerifiedCanChiSnapshot(undefined, {
      status: undefined,
    });
    const result = resolveCanChi(sampleSolar, sampleLunar, snapshotWithoutExplicitStatus);
    expect(result.status).toBe("verified");
  });

  it("returns unavailable when snapshot is null, malformed, or missing rulesVersion", () => {
    expect(resolveCanChi(sampleSolar, sampleLunar, null as unknown as RuleSnapshot).status).toBe(
      "unavailable",
    );
    expect(
      resolveCanChi(
        sampleSolar,
        sampleLunar,
        createVerifiedCanChiSnapshot(undefined, { rulesVersion: "   " }),
      ).status,
    ).toBe("unavailable");
  });

  it("returns unavailable when snapshot.status is draft or retired", () => {
    const draftResult = resolveCanChi(
      sampleSolar,
      sampleLunar,
      createVerifiedCanChiSnapshot(undefined, { status: "draft" }),
    );
    const retiredResult = resolveCanChi(
      sampleSolar,
      sampleLunar,
      createVerifiedCanChiSnapshot(undefined, { status: "retired" }),
    );

    expect(draftResult.status).toBe("unavailable");
    expect(retiredResult.status).toBe("unavailable");
  });

  it("returns unavailable when culturalRuleSet is missing or not published", () => {
    const missingRuleSet = createVerifiedCanChiSnapshot(undefined, {
      culturalRuleSet: undefined as unknown as CulturalRuleSetRecord,
    });
    const draftRuleSet = createVerifiedCanChiSnapshot(undefined, undefined, { status: "draft" });
    const retiredRuleSet = createVerifiedCanChiSnapshot(undefined, undefined, {
      status: "retired",
    });

    expect(resolveCanChi(sampleSolar, sampleLunar, missingRuleSet).status).toBe("unavailable");
    expect(resolveCanChi(sampleSolar, sampleLunar, draftRuleSet).status).toBe("unavailable");
    expect(resolveCanChi(sampleSolar, sampleLunar, retiredRuleSet).status).toBe("unavailable");
  });

  it("returns unavailable when enabled is false, availability is unavailable, or canChi config is missing", () => {
    const disabledWithReason = resolveCanChi(
      sampleSolar,
      sampleLunar,
      createVerifiedCanChiSnapshot({ enabled: false, reason: "Đang tắt cờ FR-07 Can Chi." }),
    );
    const disabledWithoutReason = resolveCanChi(
      sampleSolar,
      sampleLunar,
      createVerifiedCanChiSnapshot({ enabled: false, reason: undefined }),
    );
    const unavailableFlag = resolveCanChi(
      sampleSolar,
      sampleLunar,
      createVerifiedCanChiSnapshot({ availability: "unavailable", reason: undefined }),
    );
    const missingCanChiConfig = resolveCanChi(
      sampleSolar,
      sampleLunar,
      createVerifiedCanChiSnapshot(undefined, undefined, {
        canChi: undefined as unknown as CanChiRuleConfig,
      }),
    );

    expect(disabledWithReason).toEqual({
      status: "unavailable",
      reason: "Đang tắt cờ FR-07 Can Chi.",
    });
    expect(disabledWithoutReason).toEqual({
      status: "unavailable",
      reason: DEFAULT_CULTURAL_UNAVAILABLE_REASON,
    });
    expect(unavailableFlag.status).toBe("unavailable");
    expect(missingCanChiConfig.status).toBe("unavailable");
  });

  it("returns unavailable without falling back to System A when conventionId is null or vn-canchi-tietkhi-v1", () => {
    const nullConvention = resolveCanChi(
      sampleSolar,
      sampleLunar,
      createVerifiedCanChiSnapshot({ conventionId: null }),
    );
    const systemBConvention = resolveCanChi(
      sampleSolar,
      sampleLunar,
      createVerifiedCanChiSnapshot({ conventionId: "vn-canchi-tietkhi-v1" }),
    );

    expect(nullConvention.status).toBe("unavailable");
    expect(systemBConvention.status).toBe("unavailable");
    if (systemBConvention.status === "unavailable") {
      expect(systemBConvention.reason).toContain("vn-canchi-tietkhi-v1");
    }
  });

  it("returns unavailable when sourceIds is empty, malformed, missing, draft, retired, or sources list is invalid", () => {
    const emptySources = createVerifiedCanChiSnapshot({ sourceIds: [] });
    const nonArraySourceIds = createVerifiedCanChiSnapshot({
      sourceIds: null as unknown as readonly string[],
    });
    const nonStringSourceId = createVerifiedCanChiSnapshot({
      sourceIds: [123 as unknown as string],
    });
    const blankSourceId = createVerifiedCanChiSnapshot({ sourceIds: ["   "] });
    const missingSource = createVerifiedCanChiSnapshot({ sourceIds: ["src-does-not-exist"] });
    const draftSource = createVerifiedCanChiSnapshot({
      sourceIds: ["src-le-thanh-lan", "src-draft-canchi"],
    });
    const retiredSource = createVerifiedCanChiSnapshot({ sourceIds: ["src-retired-canchi"] });
    const invalidSourcesArray = createVerifiedCanChiSnapshot(undefined, {
      sources: null as unknown as readonly RuleSourceRecord[],
    });
    const blankSourceKeyRecord = createVerifiedCanChiSnapshot(
      { sourceIds: ["src-le-thanh-lan"] },
      {
        sources: [
          {
            ...TEST_PUBLISHED_CAN_CHI_SOURCES[0]!,
            sourceKey: "   ",
          },
        ],
      },
    );

    for (const badSnapshot of [
      emptySources,
      nonArraySourceIds,
      nonStringSourceId,
      blankSourceId,
      missingSource,
      draftSource,
      retiredSource,
      invalidSourcesArray,
      blankSourceKeyRecord,
    ]) {
      expect(resolveCanChi(sampleSolar, sampleLunar, badSnapshot).status).toBe("unavailable");
    }
  });
});
