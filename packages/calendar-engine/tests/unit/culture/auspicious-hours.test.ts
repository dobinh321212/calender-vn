import { describe, expect, it } from "vitest";
import {
  AUSPICIOUS_HOURS_RULE_TABLE_VERSION,
  CIVIL_DAY_HOUR_SEGMENTS,
  CULTURAL_DISCLAIMER_VI,
  DEFAULT_CULTURAL_UNAVAILABLE_REASON,
  SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID,
  THANH_LONG_START_CHI_BY_DAY_CHI,
  TWELVE_SPIRITS,
  computeAuspiciousHoursByDayChiH1,
  computeAuspiciousHoursH1,
  getDayCanChiIndices,
  getSpiritForHourBranch,
  getThanhLongStartChiIndex,
  jdnToSolar,
  resolveAuspiciousHours,
  solarToJdn,
  type AuspiciousHoursMidnightConvention,
  type AuspiciousHoursRuleConfig,
  type CulturalRuleSetRecord,
  type HourChiName,
  type RuleSnapshot,
  type RuleSourceRecord,
  type SolarDate,
} from "../../../src";
import { V2026_1_CULTURAL_RULES, createV2026Snapshot } from "../holidays/v2026-snapshot";

const TEST_PUBLISHED_CULTURE_SOURCES: readonly RuleSourceRecord[] = Object.freeze([
  {
    id: "src-truyen-thong-hoang-dao",
    sourceKey: "src-truyen-thong-hoang-dao",
    title: "Hệ thống quy tắc cổ truyền 12 Thần Sát Hoàng đạo (Hiệp Kỷ Biện Phương Thư)",
    publisher: "Tri thức văn hóa truyền thống",
    sourceType: "editorial-reference",
    version: "12-than-sat-h1",
    license: "Tri thức văn hóa truyền thống công cộng",
    accessedAt: "2026-12-17",
    reviewedAt: "2026-12-19",
    reviewedBy: "C09",
    status: "published",
  },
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
    reviewedBy: "C09",
    status: "published",
  },
  {
    id: "src-draft-culture",
    sourceKey: "src-draft-culture",
    title: "Nguồn bản nháp chưa duyệt",
    publisher: "Internal Draft",
    sourceType: "editorial-reference",
    version: "0.1-draft",
    license: "Internal",
    accessedAt: "2026-12-19",
    status: "draft",
  },
  {
    id: "src-retired-culture",
    sourceKey: "src-retired-culture",
    title: "Nguồn cũ đã thu hồi",
    publisher: "Internal Archive",
    sourceType: "editorial-reference",
    version: "0.0-retired",
    license: "Internal",
    accessedAt: "2026-12-19",
    status: "retired",
  },
]);

function createVerifiedAuspiciousHoursSnapshot(
  hoursOverrides?: Partial<AuspiciousHoursRuleConfig>,
  snapshotOverrides?: Partial<RuleSnapshot>,
  culturalRuleSetOverrides?: Partial<CulturalRuleSetRecord>,
): RuleSnapshot {
  const base = createV2026Snapshot();
  const auspiciousHours: AuspiciousHoursRuleConfig = {
    ...V2026_1_CULTURAL_RULES.auspiciousHours,
    enabled: true,
    availability: "verified",
    midnightConvention: SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID,
    disclaimer: CULTURAL_DISCLAIMER_VI,
    sourceIds: ["src-truyen-thong-hoang-dao", "src-le-thanh-lan"],
    reason: undefined,
    ...hoursOverrides,
  };

  return createV2026Snapshot({
    status: "published",
    sources: [...base.sources, ...TEST_PUBLISHED_CULTURE_SOURCES],
    culturalRuleSet: {
      ...V2026_1_CULTURAL_RULES,
      status: "published",
      auspiciousHours,
      ...culturalRuleSetOverrides,
    },
    ...snapshotOverrides,
  });
}

describe("culture constants, 12-Spirit cycle & civil-day segment templates (S04 §4.1–§4.3)", () => {
  it("exports frozen convention IDs, 12-spirit definitions, and 13-segment templates", () => {
    expect(SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID).toBe("H1-civil-day");
    expect(AUSPICIOUS_HOURS_RULE_TABLE_VERSION).toBe("vn-hoang-dao-12-than-sat-h1-v1");
    expect(CULTURAL_DISCLAIMER_VI).toBe(
      "Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo.",
    );

    expect(TWELVE_SPIRITS).toHaveLength(12);
    expect(Object.isFrozen(TWELVE_SPIRITS)).toBe(true);
    expect(TWELVE_SPIRITS.filter((s) => s.type === "good").map((s) => s.name)).toEqual([
      "Thanh Long",
      "Minh Đường",
      "Kim Quỹ",
      "Thiên Đức",
      "Ngọc Đường",
      "Tư Mệnh",
    ]);
    expect(TWELVE_SPIRITS.filter((s) => s.type === "other").map((s) => s.name)).toEqual([
      "Thiên Hình",
      "Chu Tước",
      "Bạch Hổ",
      "Thiên Lao",
      "Huyền Vũ",
      "Câu Trần",
    ]);

    expect(THANH_LONG_START_CHI_BY_DAY_CHI).toEqual([8, 10, 0, 2, 4, 6, 8, 10, 0, 2, 4, 6]);
    expect(Object.isFrozen(THANH_LONG_START_CHI_BY_DAY_CHI)).toBe(true);

    expect(CIVIL_DAY_HOUR_SEGMENTS).toHaveLength(13);
    expect(Object.isFrozen(CIVIL_DAY_HOUR_SEGMENTS)).toBe(true);
  });

  it("validates dayChiIndex and hourChiIndex strictly in 0..11", () => {
    expect(getThanhLongStartChiIndex(0)).toBe(8);
    expect(getThanhLongStartChiIndex(2)).toBe(0);
    expect(getSpiritForHourBranch(2, 0)).toEqual({
      offset: 0,
      name: "Thanh Long",
      type: "good",
    });
    expect(getSpiritForHourBranch(2, 2)).toEqual({
      offset: 2,
      name: "Thiên Hình",
      type: "other",
    });

    for (const invalidIndex of [-1, 12, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => getThanhLongStartChiIndex(invalidIndex)).toThrow(RangeError);
      expect(() => getSpiritForHourBranch(invalidIndex, 0)).toThrow(RangeError);
      expect(() => getSpiritForHourBranch(0, invalidIndex)).toThrow(RangeError);
      expect(() => computeAuspiciousHoursByDayChiH1(invalidIndex)).toThrow(RangeError);
    }
  });
});

describe("auspicious-hours range, overlap, gap, and midnight invariants (H1-civil-day, all 12 day branches)", () => {
  it("covers [0, 1440) minutes contiguously with 13 frozen segments, zero overlaps, zero gaps, and matching midnight Tý split", () => {
    for (let dayChiIndex = 0; dayChiIndex < 12; dayChiIndex += 1) {
      const segments = computeAuspiciousHoursByDayChiH1(dayChiIndex);

      expect(segments).toHaveLength(13);
      expect(Object.isFrozen(segments)).toBe(true);

      const first = segments[0]!;
      const last = segments[12]!;

      // Midnight split checks
      expect(first.startMinute).toBe(0);
      expect(first.endMinuteExclusive).toBe(60);
      expect(first.chiName).toBe("Tý");
      expect(first.hourGroupKey).toBe("ty");
      expect(first.segmentRole).toBe("after-midnight");
      expect(first.label).toBe("Tý (00:00–01:00)");

      expect(last.startMinute).toBe(1380);
      expect(last.endMinuteExclusive).toBe(1440);
      expect(last.chiName).toBe("Tý");
      expect(last.hourGroupKey).toBe("ty");
      expect(last.segmentRole).toBe("before-midnight");
      expect(last.label).toBe("Tý (23:00–24:00)");

      // H1 invariant: both Tý segments share the same dayChiIndex classification
      expect(first.type).toBe(last.type);

      // Middle 11 segments are full 120-minute blocks
      for (let i = 1; i <= 11; i += 1) {
        const seg = segments[i]!;
        expect(seg.segmentRole).toBe("full");
        expect(seg.endMinuteExclusive - seg.startMinute).toBe(120);
      }

      // Contiguity & bounds checks
      let totalMinutes = 0;
      for (let i = 0; i < segments.length; i += 1) {
        const seg = segments[i]!;
        expect(Object.isFrozen(seg)).toBe(true);
        expect(seg.startMinute).toBeGreaterThanOrEqual(0);
        expect(seg.endMinuteExclusive).toBeLessThanOrEqual(1440);
        expect(seg.startMinute).toBeLessThan(seg.endMinuteExclusive);
        totalMinutes += seg.endMinuteExclusive - seg.startMinute;

        if (i < segments.length - 1) {
          expect(seg.endMinuteExclusive).toBe(segments[i + 1]!.startMinute);
        }
      }
      expect(totalMinutes).toBe(1440);

      // Exhaustive per-minute check across 0..1439: every minute belongs to exactly 1 segment
      for (let minute = 0; minute < 1440; minute += 1) {
        const matches = segments.filter(
          (s) => minute >= s.startMinute && minute < s.endMinuteExclusive,
        );
        expect(matches).toHaveLength(1);
      }

      // Exactly 6 traditional branches are "good" (720 min) and 6 are "other" (720 min)
      const goodMinutes = segments
        .filter((s) => s.type === "good")
        .reduce((acc, s) => acc + (s.endMinuteExclusive - s.startMinute), 0);
      const otherMinutes = segments
        .filter((s) => s.type === "other")
        .reduce((acc, s) => acc + (s.endMinuteExclusive - s.startMinute), 0);

      expect(goodMinutes).toBe(720);
      expect(otherMinutes).toBe(720);

      const goodBranches = new Set(segments.filter((s) => s.type === "good").map((s) => s.chiName));
      const otherBranches = new Set(
        segments.filter((s) => s.type === "other").map((s) => s.chiName),
      );
      expect(goodBranches.size).toBe(6);
      expect(otherBranches.size).toBe(6);
    }
  });
});

describe("auspicious-hours golden fixtures across all 6 Earthly Branch pairs (S04 §4.2)", () => {
  /**
   * Cross-checked against traditional Vietnamese 12-Spirit tables (`S04` §4.2)
   * and verified anchor dates from `C07` (`can-chi.test.ts`).
   */
  const goldenPairFixtures: ReadonlyArray<{
    readonly label: string;
    readonly solar: SolarDate;
    readonly expectedDayCanChi: string;
    readonly expectedDayChiIndex: number;
    readonly expectedGoodBranches: readonly HourChiName[];
    readonly expectedOtherBranches: readonly HourChiName[];
  }> = [
    {
      label: "Tý pair: 2024-03-01 (Giáp Tý)",
      solar: { year: 2024, month: 3, day: 1 },
      expectedDayCanChi: "Giáp Tý",
      expectedDayChiIndex: 0,
      expectedGoodBranches: ["Tý", "Sửu", "Mão", "Ngọ", "Thân", "Dậu"],
      expectedOtherBranches: ["Dần", "Thìn", "Tỵ", "Mùi", "Tuất", "Hợi"],
    },
    {
      label: "Ngọ pair: 2000-01-01 (Mậu Ngọ, JDN 2451545)",
      solar: { year: 2000, month: 1, day: 1 },
      expectedDayCanChi: "Mậu Ngọ",
      expectedDayChiIndex: 6,
      expectedGoodBranches: ["Tý", "Sửu", "Mão", "Ngọ", "Thân", "Dậu"],
      expectedOtherBranches: ["Dần", "Thìn", "Tỵ", "Mùi", "Tuất", "Hợi"],
    },
    {
      label: "Mùi pair: 1985-01-20 (Kỷ Mùi)",
      solar: { year: 1985, month: 1, day: 20 },
      expectedDayCanChi: "Kỷ Mùi",
      expectedDayChiIndex: 7,
      expectedGoodBranches: ["Dần", "Mão", "Tỵ", "Thân", "Tuất", "Hợi"],
      expectedOtherBranches: ["Tý", "Sửu", "Thìn", "Ngọ", "Mùi", "Dậu"],
    },
    {
      label: "Mùi pair: 2100-12-31 (Đinh Mùi, maxSolarYear boundary)",
      solar: { year: 2100, month: 12, day: 31 },
      expectedDayCanChi: "Đinh Mùi",
      expectedDayChiIndex: 7,
      expectedGoodBranches: ["Dần", "Mão", "Tỵ", "Thân", "Tuất", "Hợi"],
      expectedOtherBranches: ["Tý", "Sửu", "Thìn", "Ngọ", "Mùi", "Dậu"],
    },
    {
      label: "Thân pair: 1985-01-21 (Canh Thân, Tết Ất Sửu VN)",
      solar: { year: 1985, month: 1, day: 21 },
      expectedDayCanChi: "Canh Thân",
      expectedDayChiIndex: 8,
      expectedGoodBranches: ["Tý", "Sửu", "Thìn", "Tỵ", "Mùi", "Tuất"],
      expectedOtherBranches: ["Dần", "Mão", "Ngọ", "Thân", "Dậu", "Hợi"],
    },
    {
      label: "Mão pair: 1901-01-01 (Kỷ Mão, minSolarYear boundary)",
      solar: { year: 1901, month: 1, day: 1 },
      expectedDayCanChi: "Kỷ Mão",
      expectedDayChiIndex: 3,
      expectedGoodBranches: ["Tý", "Dần", "Mão", "Ngọ", "Mùi", "Dậu"],
      expectedOtherBranches: ["Sửu", "Thìn", "Tỵ", "Thân", "Tuất", "Hợi"],
    },
    {
      label: "Dậu pair: 2026-02-16 (Tân Dậu, 29 Tết Bính Ngọ)",
      solar: { year: 2026, month: 2, day: 16 },
      expectedDayCanChi: "Tân Dậu",
      expectedDayChiIndex: 9,
      expectedGoodBranches: ["Tý", "Dần", "Mão", "Ngọ", "Mùi", "Dậu"],
      expectedOtherBranches: ["Sửu", "Thìn", "Tỵ", "Thân", "Tuất", "Hợi"],
    },
    {
      label: "Tuất pair: 2026-02-17 (Nhâm Tuất, Mùng 1 Tết Bính Ngọ)",
      solar: { year: 2026, month: 2, day: 17 },
      expectedDayCanChi: "Nhâm Tuất",
      expectedDayChiIndex: 10,
      expectedGoodBranches: ["Dần", "Thìn", "Tỵ", "Thân", "Dậu", "Hợi"],
      expectedOtherBranches: ["Tý", "Sửu", "Mão", "Ngọ", "Mùi", "Tuất"],
    },
    {
      label: "Tỵ pair: 2007-02-16 (Tân Tỵ, 29 Tết Đinh Hợi VN)",
      solar: { year: 2007, month: 2, day: 16 },
      expectedDayCanChi: "Tân Tỵ",
      expectedDayChiIndex: 5,
      expectedGoodBranches: ["Sửu", "Thìn", "Ngọ", "Mùi", "Tuất", "Hợi"],
      expectedOtherBranches: ["Tý", "Dần", "Mão", "Tỵ", "Thân", "Dậu"],
    },
    {
      label: "Hợi pair: 2024-02-29 (Quý Hợi, Gregorian leap day)",
      solar: { year: 2024, month: 2, day: 29 },
      expectedDayCanChi: "Quý Hợi",
      expectedDayChiIndex: 11,
      expectedGoodBranches: ["Sửu", "Thìn", "Ngọ", "Mùi", "Tuất", "Hợi"],
      expectedOtherBranches: ["Tý", "Dần", "Mão", "Tỵ", "Thân", "Dậu"],
    },
  ];

  it.each(goldenPairFixtures)(
    "matches S04 §4.2 table for $label",
    ({ solar, expectedDayChiIndex, expectedGoodBranches, expectedOtherBranches }) => {
      expect(getDayCanChiIndices(solar).chiIndex).toBe(expectedDayChiIndex);

      const hours = computeAuspiciousHoursH1(solar);
      expect(hours).toHaveLength(13);

      const goodOrder = Array.from(
        new Set(hours.filter((h) => h.type === "good").map((h) => h.chiName)),
      );
      const otherOrder = Array.from(
        new Set(hours.filter((h) => h.type === "other").map((h) => h.chiName)),
      );

      expect(goodOrder).toEqual(expectedGoodBranches);
      expect(otherOrder).toEqual(expectedOtherBranches);
    },
  );

  it("maintains exact 12-day periodicity across leap years, century boundaries, and 60-day range sweeps", () => {
    const startJdn = solarToJdn({ year: 2024, month: 1, day: 1 });
    for (let offset = 0; offset < 400; offset += 1) {
      const dateA = jdnToSolar(startJdn + offset);
      const dateB = jdnToSolar(startJdn + offset + 12);
      expect(computeAuspiciousHoursH1(dateB)).toEqual(computeAuspiciousHoursH1(dateA));
    }

    // Century non-leap boundary 2100-02-28 -> 2100-03-01 (consecutive day branches)
    const feb28_2100 = getDayCanChiIndices({ year: 2100, month: 2, day: 28 });
    const mar01_2100 = getDayCanChiIndices({ year: 2100, month: 3, day: 1 });
    expect((feb28_2100.chiIndex + 1) % 12).toBe(mar01_2100.chiIndex);
    expect(computeAuspiciousHoursH1({ year: 2100, month: 2, day: 28 })).toHaveLength(13);
    expect(computeAuspiciousHoursH1({ year: 2100, month: 3, day: 1 })).toHaveLength(13);
  });

  it("throws RangeError on invalid Gregorian civil dates without silent normalization", () => {
    const invalidDates: readonly SolarDate[] = [
      { year: 2026, month: 2, day: 29 },
      { year: 2026, month: 2, day: 31 },
      { year: 1900, month: 2, day: 29 },
      { year: 2100, month: 2, day: 29 },
      { year: 2026, month: 13, day: 1 },
    ];

    for (const invalid of invalidDates) {
      expect(() => computeAuspiciousHoursH1(invalid)).toThrow(RangeError);
    }
  });
});

describe("resolveAuspiciousHours FR-07 Gate, Cultural Reference & Provenance guards (S04 / ADR-008 / ADR-016)", () => {
  const sampleSolar: SolarDate = { year: 2026, month: 2, day: 17 };

  it("returns unavailable on the real v2026.1 snapshot without synthesizing cultural hours", () => {
    const v2026 = createV2026Snapshot();
    const result = resolveAuspiciousHours(sampleSolar, v2026);

    expect(result).toEqual({
      status: "unavailable",
      reason: V2026_1_CULTURAL_RULES.auspiciousHours.reason,
    });
    expect(Object.isFrozen(result)).toBe(true);
  });

  it("returns verified with deduplicated sourceIds, rulesVersion, and 13 H1 segments when all gates pass", () => {
    const approvedSnapshot = createVerifiedAuspiciousHoursSnapshot({
      sourceIds: [
        "  src-truyen-thong-hoang-dao ",
        "src-le-thanh-lan",
        "src-truyen-thong-hoang-dao",
      ],
    });

    const result = resolveAuspiciousHours(sampleSolar, approvedSnapshot);

    expect(result.status).toBe("verified");
    expect(Object.isFrozen(result)).toBe(true);
    if (result.status === "verified") {
      expect(result.rulesVersion).toBe("v2026.1");
      expect(result.sourceIds).toEqual(["src-truyen-thong-hoang-dao", "src-le-thanh-lan"]);
      expect(Object.isFrozen(result.sourceIds)).toBe(true);
      expect(Object.isFrozen(result.value)).toBe(true);
      expect(result.value).toHaveLength(13);
      expect(result.value[0]).toEqual({
        startMinute: 0,
        endMinuteExclusive: 60,
        chiName: "Tý",
        label: "Tý (00:00–01:00)",
        type: "other",
        hourGroupKey: "ty",
        segmentRole: "after-midnight",
      });
      expect(result.value[12]).toEqual({
        startMinute: 1380,
        endMinuteExclusive: 1440,
        chiName: "Tý",
        label: "Tý (23:00–24:00)",
        type: "other",
        hourGroupKey: "ty",
        segmentRole: "before-midnight",
      });
    }
  });

  it("allows snapshot.status === undefined when published cultural config, disclaimer & sources are valid", () => {
    const snapshot = createVerifiedAuspiciousHoursSnapshot(undefined, { status: undefined });
    const result = resolveAuspiciousHours(sampleSolar, snapshot);
    expect(result.status).toBe("verified");
  });

  it("returns unavailable when snapshot is null, malformed, missing rulesVersion, or draft/retired", () => {
    expect(resolveAuspiciousHours(sampleSolar, null as unknown as RuleSnapshot).status).toBe(
      "unavailable",
    );
    expect(
      resolveAuspiciousHours(
        sampleSolar,
        createVerifiedAuspiciousHoursSnapshot(undefined, { rulesVersion: "   " }),
      ).status,
    ).toBe("unavailable");
    expect(
      resolveAuspiciousHours(
        sampleSolar,
        createVerifiedAuspiciousHoursSnapshot(undefined, { status: "draft" }),
      ).status,
    ).toBe("unavailable");
    expect(
      resolveAuspiciousHours(
        sampleSolar,
        createVerifiedAuspiciousHoursSnapshot(undefined, { status: "retired" }),
      ).status,
    ).toBe("unavailable");
  });

  it("returns unavailable when culturalRuleSet is missing or not published", () => {
    const missingSet = createVerifiedAuspiciousHoursSnapshot(undefined, {
      culturalRuleSet: undefined as unknown as CulturalRuleSetRecord,
    });
    const draftSet = createVerifiedAuspiciousHoursSnapshot(undefined, undefined, {
      status: "draft",
    });
    const retiredSet = createVerifiedAuspiciousHoursSnapshot(undefined, undefined, {
      status: "retired",
    });

    expect(resolveAuspiciousHours(sampleSolar, missingSet).status).toBe("unavailable");
    expect(resolveAuspiciousHours(sampleSolar, draftSet).status).toBe("unavailable");
    expect(resolveAuspiciousHours(sampleSolar, retiredSet).status).toBe("unavailable");
  });

  it("returns unavailable when enabled is false, availability is unavailable, or config is missing", () => {
    const disabledWithReason = resolveAuspiciousHours(
      sampleSolar,
      createVerifiedAuspiciousHoursSnapshot({
        enabled: false,
        reason: "Đang tắt cờ FR-07 Giờ Hoàng đạo.",
      }),
    );
    const disabledWithoutReason = resolveAuspiciousHours(
      sampleSolar,
      createVerifiedAuspiciousHoursSnapshot({ enabled: false, reason: undefined }),
    );
    const unavailableFlag = resolveAuspiciousHours(
      sampleSolar,
      createVerifiedAuspiciousHoursSnapshot({ availability: "unavailable", reason: undefined }),
    );
    const missingConfig = resolveAuspiciousHours(
      sampleSolar,
      createVerifiedAuspiciousHoursSnapshot(undefined, undefined, {
        auspiciousHours: undefined as unknown as AuspiciousHoursRuleConfig,
      }),
    );

    expect(disabledWithReason).toEqual({
      status: "unavailable",
      reason: "Đang tắt cờ FR-07 Giờ Hoàng đạo.",
    });
    expect(disabledWithoutReason).toEqual({
      status: "unavailable",
      reason: DEFAULT_CULTURAL_UNAVAILABLE_REASON,
    });
    expect(unavailableFlag.status).toBe("unavailable");
    expect(missingConfig.status).toBe("unavailable");
  });

  it("returns unavailable without falling back to H1 when midnightConvention is null or H2-next-day-da-ty", () => {
    const nullConvention = resolveAuspiciousHours(
      sampleSolar,
      createVerifiedAuspiciousHoursSnapshot({ midnightConvention: null }),
    );
    const h2Convention = resolveAuspiciousHours(
      sampleSolar,
      createVerifiedAuspiciousHoursSnapshot({
        midnightConvention: "H2-next-day-da-ty" as AuspiciousHoursMidnightConvention,
      }),
    );

    expect(nullConvention.status).toBe("unavailable");
    expect(h2Convention.status).toBe("unavailable");
    if (h2Convention.status === "unavailable") {
      expect(h2Convention.reason).toContain("H2-next-day-da-ty");
    }
  });

  it("rejects missing, blank, or non-cultural-reference disclaimers (no scientific prediction)", () => {
    const emptyDisclaimer = resolveAuspiciousHours(
      sampleSolar,
      createVerifiedAuspiciousHoursSnapshot({ disclaimer: "" }),
    );
    const blankDisclaimer = resolveAuspiciousHours(
      sampleSolar,
      createVerifiedAuspiciousHoursSnapshot({ disclaimer: "   " }),
    );
    const missingDisclaimer = resolveAuspiciousHours(
      sampleSolar,
      createVerifiedAuspiciousHoursSnapshot({
        disclaimer: undefined as unknown as string,
      }),
    );
    const scientificDisclaimer = resolveAuspiciousHours(
      sampleSolar,
      createVerifiedAuspiciousHoursSnapshot({
        disclaimer: "Kết quả khoa học chính xác tuyệt đối.",
      }),
    );

    for (const res of [emptyDisclaimer, blankDisclaimer, missingDisclaimer, scientificDisclaimer]) {
      expect(res.status).toBe("unavailable");
      if (res.status === "unavailable") {
        expect(res.reason).toContain("CULTURAL_DISCLAIMER_VI");
      }
    }
  });

  it("returns unavailable when sources or sourceIds are missing, empty, malformed, draft, or retired", () => {
    const badSnapshots: readonly RuleSnapshot[] = [
      createVerifiedAuspiciousHoursSnapshot({ sourceIds: [] }),
      createVerifiedAuspiciousHoursSnapshot({
        sourceIds: null as unknown as readonly string[],
      }),
      createVerifiedAuspiciousHoursSnapshot({
        sourceIds: [123 as unknown as string],
      }),
      createVerifiedAuspiciousHoursSnapshot({ sourceIds: ["   "] }),
      createVerifiedAuspiciousHoursSnapshot({ sourceIds: ["src-does-not-exist"] }),
      createVerifiedAuspiciousHoursSnapshot({
        sourceIds: ["src-truyen-thong-hoang-dao", "src-draft-culture"],
      }),
      createVerifiedAuspiciousHoursSnapshot({ sourceIds: ["src-retired-culture"] }),
      createVerifiedAuspiciousHoursSnapshot(undefined, {
        sources: null as unknown as readonly RuleSourceRecord[],
      }),
      createVerifiedAuspiciousHoursSnapshot(
        { sourceIds: ["src-truyen-thong-hoang-dao"] },
        {
          sources: [
            {
              ...TEST_PUBLISHED_CULTURE_SOURCES[0]!,
              sourceKey: "   ",
            },
          ],
        },
      ),
    ];

    for (const badSnapshot of badSnapshots) {
      expect(resolveAuspiciousHours(sampleSolar, badSnapshot).status).toBe("unavailable");
    }
  });

  it("throws RangeError on invalid solar dates even when snapshot passes all provenance gates", () => {
    const approvedSnapshot = createVerifiedAuspiciousHoursSnapshot();
    expect(() =>
      resolveAuspiciousHours({ year: 2026, month: 2, day: 31 }, approvedSnapshot),
    ).toThrow(RangeError);
  });
});
