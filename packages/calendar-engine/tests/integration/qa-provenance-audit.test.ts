import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  ASTRONOMY_ENGINE_PROVIDER_ID,
  CULTURAL_DISCLAIMER_VI,
  SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID,
  SUPPORTED_CAN_CHI_CONVENTION_ID,
  addSolarDays,
  createCalendarEngine,
  hasOfficialOverridesForYear,
  type CulturalRuleSetRecord,
  type HolidayOverrideRecord,
  type HolidayRuleRecord,
  type HourRange,
  type RuleSnapshot,
  type RuleSourceRecord,
  type SolarDate,
} from "../../src";
import qaRegressionRaw from "../fixtures/qa-regression-q01.json?raw";
import {
  V2026_1_HOLIDAY_RULES,
  V2026_1_OVERRIDES_2026,
  createV2026Snapshot,
} from "../unit/holidays/v2026-snapshot";

interface QaSourceEntry {
  readonly id: string;
  readonly title: string;
  readonly publisher: string;
  readonly version: string;
  readonly license: string;
}

interface QaRegressionCase {
  readonly id: string;
  readonly group: string;
  readonly operation: string;
  readonly requirementIds: readonly string[];
  readonly input: Record<string, unknown>;
  readonly expected: Record<string, unknown>;
  readonly sourceIds: readonly string[];
  readonly oracleNote: string;
}

interface QaRegressionFile {
  readonly schemaVersion: string;
  readonly fixtureSetVersion: string;
  readonly generatedAt: string;
  readonly targetSolarRange: { readonly minSolarYear: number; readonly maxSolarYear: number };
  readonly timezone: string;
  readonly utcOffsetMinutes: number;
  readonly independenceGuarantee: string;
  readonly sources: readonly QaSourceEntry[];
  readonly cases: readonly QaRegressionCase[];
}

const qaFixture = JSON.parse(qaRegressionRaw) as QaRegressionFile;

const V2026_2_ADDITIONAL_SOURCES: readonly RuleSourceRecord[] = Object.freeze([
  {
    id: "src-astronomy-engine",
    sourceKey: "src-astronomy-engine",
    title: "astronomy-engine v2.1.19 (Don Cross / cosinekitty)",
    publisher: "Don Cross (Open Source MIT)",
    sourceType: "astronomical-ephemeris",
    version: "2.1.19",
    license: "MIT License",
    referenceUrl: "https://github.com/cosinekitty/astronomy",
    accessedAt: "2026-12-17",
    reviewedAt: "2026-12-21",
    reviewedBy: "Exit Gate C12",
    status: "published",
  },
  {
    id: "src-hko-solar-terms",
    sourceKey: "src-hko-solar-terms",
    title: "Hong Kong Observatory (HKO) — 24 Solar Terms & Astronomical Almanac Tables (1901–2100)",
    publisher: "Hong Kong Observatory / DATA.GOV.HK",
    sourceType: "astronomical-ephemeris",
    version: "1901-2100",
    license: "HKSARG Open Data Terms (đối chiếu chéo & kiểm chứng)",
    referenceUrl: "https://www.hko.gov.hk/en/gts/time/24solarterms.htm",
    accessedAt: "2026-12-17",
    reviewedAt: "2026-12-21",
    reviewedBy: "Exit Gate C12",
    status: "published",
  },
  {
    id: "src-hoang-xuan-han",
    sourceKey: "src-hoang-xuan-han",
    title: "GS. Hoàng Xuân Hãn — Chuyên khảo Lịch và lịch Việt Nam (1982)",
    publisher: "Khoa học & Lịch pháp Việt Nam",
    sourceType: "editorial-reference",
    version: "1982",
    license: "Tham chiếu quy ước lịch pháp công khai",
    referenceUrl: "https://chinhphu.vn",
    accessedAt: "2026-12-17",
    reviewedAt: "2026-12-21",
    reviewedBy: "Exit Gate C12",
    status: "published",
  },
  {
    id: "src-le-thanh-lan",
    sourceKey: "src-le-thanh-lan",
    title: "PGS.TS. Lê Thành Lân — Lịch hai mươi mốt thế kỷ (0001–2100)",
    publisher: "Viện Nghiên cứu Hán Nôm / NXB Khoa học Xã hội",
    sourceType: "editorial-reference",
    version: "0001-2100",
    license: "Đối chiếu kiểm chứng quy tắc Can Chi, Tiết khí và Giờ Hoàng đạo",
    referenceUrl: "https://chinhphu.vn",
    accessedAt: "2026-12-17",
    reviewedAt: "2026-12-21",
    reviewedBy: "Exit Gate C12",
    status: "published",
  },
  {
    id: "src-truyen-thong-hoang-dao",
    sourceKey: "src-truyen-thong-hoang-dao",
    title: "Quy tắc cổ truyền 12 Thần Sát Hoàng đạo / Hắc đạo (H1 Civil-day)",
    publisher: "Hệ thống tri thức văn hóa truyền thống",
    sourceType: "editorial-reference",
    version: "H1-civil-day-v1",
    license: "Tri thức văn hóa truyền thống công cộng",
    referenceUrl: "https://chinhphu.vn",
    accessedAt: "2026-12-17",
    reviewedAt: "2026-12-21",
    reviewedBy: "Exit Gate C12",
    status: "published",
  },
  {
    id: "src-vn-laws-tz",
    sourceKey: "src-vn-laws-tz",
    title:
      "Quyết định 121-CP (1967) và Quyết định 134/2002/QĐ-TTg (2002) về múi giờ chuẩn Việt Nam UTC+7",
    publisher: "Chính phủ nước CHXHCN Việt Nam",
    sourceType: "legal-statute",
    version: "121-CP & 134/2002/QD-TTg",
    license: "Văn bản quy phạm pháp luật công khai",
    referenceUrl: "https://chinhphu.vn",
    accessedAt: "2026-12-17",
    reviewedAt: "2026-12-21",
    reviewedBy: "Exit Gate C12",
    status: "published",
  },
]);

function createV2026_2Snapshot(overrides?: Partial<RuleSnapshot>): RuleSnapshot {
  const base = createV2026Snapshot();
  const sources = Object.freeze([...base.sources, ...V2026_2_ADDITIONAL_SOURCES]);
  const culturalRuleSet: CulturalRuleSetRecord = Object.freeze<CulturalRuleSetRecord>({
    version: "v2026.2",
    status: "published",
    canChi: {
      domain: "can-chi",
      enabled: true,
      availability: "verified",
      conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      sourceIds: ["src-hoang-xuan-han", "src-le-thanh-lan", "src-hko-solar-terms"],
    },
    solarTerm: {
      domain: "solar-terms",
      enabled: true,
      availability: "verified",
      astronomyProviderId: ASTRONOMY_ENGINE_PROVIDER_ID,
      sourceIds: [
        "src-astronomy-engine",
        "src-hko-solar-terms",
        "src-vn-laws-tz",
        "src-le-thanh-lan",
      ],
    },
    auspiciousHours: {
      domain: "auspicious-hours",
      enabled: true,
      availability: "verified",
      midnightConvention: SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID,
      disclaimer: CULTURAL_DISCLAIMER_VI,
      sourceIds: ["src-truyen-thong-hoang-dao", "src-le-thanh-lan", "src-vn-laws-tz"],
    },
  });

  return createV2026Snapshot({
    rulesVersion: "v2026.2",
    status: "published",
    checksum: "sha256:afa34a1d311008afec03d0d151516d6f9e7b98aef5286dd8f6f80bfb077e3241",
    publishedAt: "2026-12-21T10:30:00Z",
    verifiedSolarRange: { minSolarYear: 1901, maxSolarYear: 2100 },
    sources,
    holidayRules: V2026_1_HOLIDAY_RULES,
    holidayOverrides: V2026_1_OVERRIDES_2026,
    culturalRuleSet,
    ...overrides,
  });
}

function assertH1Contiguous13Segments(segments: readonly HourRange[]): void {
  expect(segments).toHaveLength(13);
  expect(segments[0]?.startMinute).toBe(0);
  expect(segments[0]?.endMinuteExclusive).toBe(60);
  expect(segments[0]?.chiName).toBe("Tý");
  expect(segments[12]?.startMinute).toBe(1380);
  expect(segments[12]?.endMinuteExclusive).toBe(1440);
  expect(segments[12]?.chiName).toBe("Tý");

  let cursor = 0;
  for (const seg of segments) {
    expect(seg.startMinute).toBe(cursor);
    expect(seg.endMinuteExclusive).toBeGreaterThan(seg.startMinute);
    cursor = seg.endMinuteExclusive;
  }
  expect(cursor).toBe(1440);
  expect(segments[0]?.type).toBe(segments[12]?.type);
  const expectedGoodSegmentCount = segments[0]?.type === "good" ? 7 : 6;
  expect(segments.filter((s) => s.type === "good")).toHaveLength(expectedGoodSegmentCount);
  const goodMinutes = segments
    .filter((s) => s.type === "good")
    .reduce((sum, s) => sum + (s.endMinuteExclusive - s.startMinute), 0);
  expect(goodMinutes).toBe(720);
}

function assertGoodBranchesCountAndOrder(
  segments: readonly HourRange[],
  expectedBranches: readonly string[],
): void {
  assertH1Contiguous13Segments(segments);
  const actualGoodBranches = Array.from(
    new Set(segments.filter((s) => s.type === "good").map((s) => s.chiName)),
  );
  expect(actualGoodBranches).toEqual(expectedBranches);
}

describe("Q01 Independent Regression Fixtures & Provenance Audit", () => {
  it("validates qa-regression-q01.json integrity, independent sources, and non-empty SHA-256", () => {
    const digest = createHash("sha256").update(qaRegressionRaw, "utf8").digest("hex");
    expect(digest).toMatch(/^[a-f0-9]{64}$/);
    expect(qaFixture.targetSolarRange).toEqual({ minSolarYear: 1901, maxSolarYear: 2100 });
    expect(qaFixture.timezone).toBe("Asia/Ho_Chi_Minh");
    expect(qaFixture.utcOffsetMinutes).toBe(420);
    expect(qaFixture.cases.length).toBe(32);

    const sourceIds = new Set(qaFixture.sources.map((s) => s.id));
    expect(sourceIds.size).toBe(qaFixture.sources.length);

    const seenCaseIds = new Set<string>();
    for (const c of qaFixture.cases) {
      expect(seenCaseIds.has(c.id), `Duplicate QA fixture case ${c.id}`).toBe(false);
      seenCaseIds.add(c.id);
      expect(c.sourceIds.length).toBeGreaterThan(0);
      for (const sid of c.sourceIds) {
        expect(sourceIds.has(sid), `Unknown sourceId '${sid}' in ${c.id}`).toBe(true);
      }
      expect(c.oracleNote.trim().length).toBeGreaterThan(20);
      if (c.id !== "QA-LEAP-REJECT-MONTH13") {
        expect((c.input as { month?: unknown }).month).not.toBe(13);
      }
    }
  });

  const v1EngineRes = createCalendarEngine(createV2026Snapshot());
  const v2Snapshot = createV2026_2Snapshot();
  const v2EngineRes = createCalendarEngine(v2Snapshot);
  const v2PublishedSourceIds = new Set(
    v2Snapshot.sources.filter((s) => s.status === "published").map((s) => s.id),
  );

  it("initializes both v2026.1 and v2026.2 engines cleanly", () => {
    expect(v1EngineRes.ok).toBe(true);
    expect(v2EngineRes.ok).toBe(true);
    if (v1EngineRes.ok && v2EngineRes.ok) {
      expect(v1EngineRes.data.config.verifiedSolarRange).toBeNull();
      expect(v2EngineRes.data.config.verifiedSolarRange).toEqual({
        minSolarYear: 1901,
        maxSolarYear: 2100,
      });
    }
  });

  describe("Groups 1–3: VN vs CN, Leap Months, Century Leap Years & Solar/Lunar Boundaries", () => {
    const coreCases = qaFixture.cases.filter((c) =>
      ["lunar-vn-vs-cn", "lunar-leap-months", "solar-lunar-boundaries"].includes(c.group),
    );
    expect(coreCases).toHaveLength(21);

    it.each(coreCases)("$id ($group)", (testCase) => {
      expect(v2EngineRes.ok).toBe(true);
      if (!v2EngineRes.ok) return;
      const engine = v2EngineRes.data;

      switch (testCase.operation) {
        case "solarToLunar": {
          const actual = engine.solarToLunar(testCase.input as unknown as SolarDate);
          expect(actual).toEqual(testCase.expected);
          break;
        }
        case "lunarToSolar": {
          const actual = engine.lunarToSolar(
            testCase.input as unknown as Parameters<typeof engine.lunarToSolar>[0],
          );
          if (testCase.expected.ok === true) {
            expect(actual).toEqual(testCase.expected);
          } else {
            expect(actual.ok).toBe(false);
            if (!actual.ok) {
              expect(actual.code).toBe(testCase.expected.code);
            }
          }
          break;
        }
        case "validateSolarDate": {
          const actual = engine.validateSolarDate(testCase.input as unknown as SolarDate);
          if (testCase.expected.ok === true) {
            expect(actual).toEqual(testCase.expected);
          } else {
            expect(actual.ok).toBe(false);
            if (!actual.ok) {
              expect(actual.code).toBe(testCase.expected.code);
            }
          }
          break;
        }
        case "solarBoundaryMin": {
          const solar = testCase.input as unknown as SolarDate;
          const lunarRes = engine.solarToLunar(solar);
          expect(lunarRes).toEqual({ ok: true, data: testCase.expected.lunar });
          const prevRes = addSolarDays(solar, -1, engine.config);
          expect(prevRes.ok).toBe(false);
          if (!prevRes.ok) {
            expect(prevRes.code).toBe(testCase.expected.prevDateCode);
          }
          const gridRes = engine.getMonthGrid(solar.year, solar.month);
          expect(gridRes.ok).toBe(true);
          if (gridRes.ok) {
            const cell1900 = gridRes.data.weeks
              .flat()
              .find((c) => c.solar.year === 1900 && c.solar.month === 12 && c.solar.day === 31);
            expect(cell1900?.isBoundaryDisabled).toBe(testCase.expected.gridPrevCellDisabled);
            expect(cell1900?.lunar).toBeNull();
          }
          break;
        }
        case "solarBoundaryMax": {
          const solar = testCase.input as unknown as SolarDate;
          const lunarRes = engine.solarToLunar(solar);
          expect(lunarRes).toEqual({ ok: true, data: testCase.expected.lunar });
          const nextRes = addSolarDays(solar, 1, engine.config);
          expect(nextRes.ok).toBe(false);
          if (!nextRes.ok) {
            expect(nextRes.code).toBe(testCase.expected.nextDateCode);
          }
          const gridRes = engine.getMonthGrid(solar.year, solar.month);
          expect(gridRes.ok).toBe(true);
          if (gridRes.ok) {
            const cell2101 = gridRes.data.weeks
              .flat()
              .find((c) => c.solar.year === 2101 && c.solar.month === 1 && c.solar.day === 1);
            expect(cell2101?.isBoundaryDisabled).toBe(testCase.expected.gridNextCellDisabled);
            expect(cell2101?.lunar).toBeNull();
          }
          break;
        }
        default:
          throw new Error(`Unhandled operation ${testCase.operation}`);
      }
    });
  });

  describe("Group 4: Holidays & Overrides v2026.2 + Draft/Retired Isolation", () => {
    it("enforces Giỗ Tổ 2006 vs 2007+, Tết 2026 9441/TB-BNV, 2026-08-22 swap, 2030 zero-guess, and zero dangling sourceIds", () => {
      expect(v2EngineRes.ok).toBe(true);
      if (!v2EngineRes.ok) return;
      const engine = v2EngineRes.data;

      // 2006 pre-law: Giỗ Tổ not official day off
      const h2006 = engine.getHolidays(2006);
      expect(h2006.ok).toBe(true);
      if (h2006.ok) {
        expect(h2006.data.some((h) => h.ruleKey === "vn-gio-to-hung-vuong")).toBe(false);
        const day10M3 = h2006.data.filter(
          (h) => h.lunarDate.month === 3 && h.lunarDate.day === 10 && !h.lunarDate.isLeapMonth,
        );
        expect(day10M3.every((h) => !h.isOfficialDayOff)).toBe(true);
      }

      // 2007 law effective: Giỗ Tổ official day off on 2007-04-26
      const h2007 = engine.getHolidays(2007);
      expect(h2007.ok).toBe(true);
      if (h2007.ok) {
        const gioTo2007 = h2007.data.find((h) => h.ruleKey === "vn-gio-to-hung-vuong");
        expect(gioTo2007).toBeDefined();
        expect(gioTo2007?.solarDate).toEqual({ year: 2007, month: 4, day: 26 });
        expect(gioTo2007?.lunarDate).toEqual({ year: 2007, month: 3, day: 10, isLeapMonth: false });
        expect(gioTo2007?.isOfficialDayOff).toBe(true);
      }

      // 2026 official announcements (9441/TB-BNV) & 2026-08-22 swap
      const h2026 = engine.getHolidays(2026);
      expect(h2026.ok).toBe(true);
      if (h2026.ok) {
        const tetDays = h2026.data
          .filter(
            (h) =>
              h.category === "public-holiday" &&
              h.solarDate.month === 2 &&
              h.solarDate.day >= 16 &&
              h.solarDate.day <= 20,
          )
          .map(
            (h) =>
              `${h.solarDate.year}-${String(h.solarDate.month).padStart(2, "0")}-${String(h.solarDate.day).padStart(2, "0")}`,
          );
        expect(tetDays).toEqual([
          "2026-02-16",
          "2026-02-17",
          "2026-02-18",
          "2026-02-19",
          "2026-02-20",
        ]);
        expect(h2026.data.filter((h) => h.ruleKey === "vn-tet-nguyen-dan")).toHaveLength(1);

        const swap = h2026.data.find((h) => h.ruleKey === "vn-2026-swap-22-08");
        expect(swap).toBeDefined();
        expect(swap?.solarDate).toEqual({ year: 2026, month: 8, day: 22 });
        expect(swap?.isOfficialDayOff).toBe(false);
        expect(swap?.dateBasis).toBe("official-announcement");
        expect(swap?.announcementRef).toBe("Thông báo 9441/TB-BNV");

        const gioTo2026 = h2026.data.find((h) => h.ruleKey === "vn-gio-to-hung-vuong");
        expect(gioTo2026).toBeDefined();
        expect(gioTo2026?.solarDate).toEqual({ year: 2026, month: 4, day: 26 });
        expect(gioTo2026?.lunarDate).toEqual({
          year: 2026,
          month: 3,
          day: 10,
          isLeapMonth: false,
        });
        expect(gioTo2026?.isOfficialDayOff).toBe(true);

        for (const occ of h2026.data) {
          expect(occ.sourceIds.length).toBeGreaterThan(0);
          for (const sid of occ.sourceIds) {
            expect(v2PublishedSourceIds.has(sid)).toBe(true);
          }
        }
      }

      // 2030: zero guessed overrides
      expect(hasOfficialOverridesForYear(2030, v2Snapshot)).toEqual({ ok: true, data: false });
      const h2030 = engine.getHolidays(2030);
      expect(h2030.ok).toBe(true);
      if (h2030.ok) {
        expect(h2030.data.some((h) => h.dateBasis === "official-announcement")).toBe(false);
      }
    });

    it("filters out draft/retired rules, overrides, and draft-source references cleanly", () => {
      const poisonedSources: readonly RuleSourceRecord[] = [
        ...v2Snapshot.sources,
        {
          id: "src-qa-draft",
          sourceKey: "src-qa-draft",
          title: "Nguồn draft QA",
          publisher: "QA",
          sourceType: "editorial-reference",
          version: "0.1",
          license: "Internal",
          accessedAt: "2026-12-23",
          status: "draft",
        },
        {
          id: "src-qa-retired",
          sourceKey: "src-qa-retired",
          title: "Nguồn retired QA",
          publisher: "QA",
          sourceType: "editorial-reference",
          version: "0.0",
          license: "Internal",
          accessedAt: "2026-12-23",
          status: "retired",
        },
      ];
      const poisonedRules: readonly HolidayRuleRecord[] = [
        ...v2Snapshot.holidayRules,
        {
          id: "qa-draft-rule",
          ruleKey: "qa-draft-rule",
          title: "QA Draft Rule",
          basis: "solar",
          recurrence: "annual",
          month: 5,
          day: 10,
          category: "tradition",
          leapMonthPolicy: "regular-only",
          significance: "standard",
          isOfficialDayOff: false,
          sourceIds: ["src-vn-editorial-commemorations"],
          status: "draft",
        },
        {
          id: "qa-retired-rule",
          ruleKey: "qa-retired-rule",
          title: "QA Retired Rule",
          basis: "solar",
          recurrence: "annual",
          month: 5,
          day: 11,
          category: "tradition",
          leapMonthPolicy: "regular-only",
          significance: "standard",
          isOfficialDayOff: false,
          sourceIds: ["src-vn-editorial-commemorations"],
          status: "retired",
        },
        {
          id: "qa-dangling-source-rule",
          ruleKey: "qa-dangling-source-rule",
          title: "QA Draft-Source Rule",
          basis: "solar",
          recurrence: "annual",
          month: 5,
          day: 12,
          category: "tradition",
          leapMonthPolicy: "regular-only",
          significance: "standard",
          isOfficialDayOff: false,
          sourceIds: ["src-qa-draft"],
          status: "published",
        },
      ];
      const poisonedOverrides: readonly HolidayOverrideRecord[] = [
        ...v2Snapshot.holidayOverrides,
        {
          id: "qa-draft-ovr",
          overrideKey: "qa-draft-ovr",
          targetYear: 2026,
          overrideType: "add-day-off",
          title: "QA Draft Override",
          solarDate: { year: 2026, month: 5, day: 13 },
          category: "public-holiday",
          significance: "major",
          isOfficialDayOff: true,
          announcementRef: "Draft",
          sourceIds: ["src-vn-bnv-2026-9441"],
          status: "draft",
        },
      ];

      const poisonedEngineRes = createCalendarEngine(
        createV2026_2Snapshot({
          sources: poisonedSources,
          holidayRules: poisonedRules,
          holidayOverrides: poisonedOverrides,
        }),
      );
      expect(poisonedEngineRes.ok).toBe(true);
      if (!poisonedEngineRes.ok) return;

      const res2026 = poisonedEngineRes.data.getHolidays(2026);
      expect(res2026.ok).toBe(true);
      if (!res2026.ok) return;

      const forbiddenKeys = new Set([
        "qa-draft-rule",
        "qa-retired-rule",
        "qa-dangling-source-rule",
        "qa-draft-ovr",
      ]);
      expect(res2026.data.filter((h) => forbiddenKeys.has(h.ruleKey))).toHaveLength(0);
    });
  });

  describe("Group 5: FR-07 Provenance & v2026.1 vs v2026.2 Audit", () => {
    it("verifies v2026.1 unavailable isolation and v2026.2 verified provenance + 13 H1 segments", () => {
      expect(v1EngineRes.ok).toBe(true);
      expect(v2EngineRes.ok).toBe(true);
      if (!v1EngineRes.ok || !v2EngineRes.ok) return;

      // v2026.1 keeps core ok:true while FR-07 is unavailable
      const v1Case = qaFixture.cases.find((c) => c.id === "QA-FR07-V2026-1-UNAVAILABLE")!;
      const v1Res = v1EngineRes.data.getDayInfo(v1Case.input as unknown as SolarDate);
      expect(v1Res.ok).toBe(true);
      if (v1Res.ok) {
        expect(v1Res.data.lunar).toEqual(v1Case.expected.coreLunar);
        expect(v1Res.data.weekday).toBe(v1Case.expected.weekday);
        expect(v1Res.data.canChi.status).toBe("unavailable");
        expect(v1Res.data.solarTerm.status).toBe("unavailable");
        expect(v1Res.data.auspiciousHours.status).toBe("unavailable");
      }

      // v2026.2 verified cases
      const v2Cases = qaFixture.cases.filter((c) => c.operation === "dayInfoV2026_2");
      expect(v2Cases).toHaveLength(3);

      for (const tc of v2Cases) {
        const res = v2EngineRes.data.getDayInfo(tc.input as unknown as SolarDate);
        expect(res.ok, tc.id).toBe(true);
        if (!res.ok) continue;

        expect(res.data.lunar).toEqual(tc.expected.coreLunar);
        expect(res.data.canChi.status).toBe("verified");
        if (res.data.canChi.status === "verified") {
          expect(res.data.canChi.value).toEqual(tc.expected.canChi);
          for (const sid of res.data.canChi.sourceIds) {
            expect(v2PublishedSourceIds.has(sid)).toBe(true);
          }
        }

        expect(res.data.solarTerm.status).toBe("verified");
        if (res.data.solarTerm.status === "verified") {
          expect(res.data.solarTerm.value).toEqual(tc.expected.solarTerm);
          for (const sid of res.data.solarTerm.sourceIds) {
            expect(v2PublishedSourceIds.has(sid)).toBe(true);
          }
        }

        expect(res.data.auspiciousHours.status).toBe("verified");
        if (res.data.auspiciousHours.status === "verified") {
          expect(res.data.auspiciousHours.value).toHaveLength(
            tc.expected.auspiciousHoursSegmentCount as number,
          );
          // Assert [0, 1440) contiguous 13-segment coverage & good branch order
          const segments = res.data.auspiciousHours.value;
          expect(segments[0]?.startMinute).toBe(0);
          expect(segments[12]?.endMinuteExclusive).toBe(1440);
          let cursor = 0;
          for (const seg of segments) {
            expect(seg.startMinute).toBe(cursor);
            expect(seg.endMinuteExclusive).toBeGreaterThan(seg.startMinute);
            cursor = seg.endMinuteExclusive;
          }
          expect(cursor).toBe(1440);
          assertGoodBranchesCountAndOrder(
            segments,
            tc.expected.goodHourBranches as readonly string[],
          );
          for (const sid of res.data.auspiciousHours.sourceIds) {
            expect(v2PublishedSourceIds.has(sid)).toBe(true);
          }
        }

        expect(v2Snapshot.culturalRuleSet.auspiciousHours.disclaimer).toBe(tc.expected.disclaimer);
      }
    });
  });
});
