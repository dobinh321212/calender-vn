import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_ASTRONOMY_PROVIDER,
  DEFAULT_CALENDAR_CONFIG,
  compareHolidayOccurrences,
  formatSolarDateIso,
  getHolidaysForSolarDate,
  getHolidaysForSolarYear,
  hasOfficialOverridesForYear,
  resolvePublishedRuleSnapshot,
  type AstronomyProvider,
  type HolidayOccurrence,
  type HolidayOverrideRecord,
  type HolidayRuleRecord,
  type RuleSnapshot,
  type RuleSourceRecord,
} from "../../../src";
import { createV2026Snapshot } from "./v2026-snapshot";

describe("holidays — resolvePublishedRuleSnapshot (provenance & lifecycle guard)", () => {
  it("accepts a valid published v2026.1 snapshot and freezes collections", () => {
    const snapshot = createV2026Snapshot();
    const res = resolvePublishedRuleSnapshot(snapshot);

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.rulesVersion).toBe("v2026.1");
    expect(res.data.status).toBe("published");
    expect(res.data.sources).toHaveLength(4);
    expect(res.data.holidayRules).toHaveLength(26);
    expect(res.data.holidayOverrides).toHaveLength(9);
    expect(Object.isFrozen(res.data)).toBe(true);
    expect(Object.isFrozen(res.data.sources)).toBe(true);
    expect(Object.isFrozen(res.data.holidayRules)).toBe(true);
    expect(Object.isFrozen(res.data.holidayOverrides)).toBe(true);
  });

  it("rejects draft or retired snapshots with DATA_UNAVAILABLE", () => {
    const draftSnapshot = createV2026Snapshot({ status: "draft" });
    const retiredSnapshot = createV2026Snapshot({ status: "retired" });

    const draftRes = resolvePublishedRuleSnapshot(draftSnapshot);
    expect(draftRes.ok).toBe(false);
    if (!draftRes.ok) {
      expect(draftRes.code).toBe("DATA_UNAVAILABLE");
    }

    const retiredRes = resolvePublishedRuleSnapshot(retiredSnapshot);
    expect(retiredRes.ok).toBe(false);
    if (!retiredRes.ok) {
      expect(retiredRes.code).toBe("DATA_UNAVAILABLE");
    }

    const yearRes = getHolidaysForSolarYear(2026, draftSnapshot);
    expect(yearRes.ok).toBe(false);
    if (!yearRes.ok) {
      expect(yearRes.code).toBe("DATA_UNAVAILABLE");
    }

    const dateRes = getHolidaysForSolarDate({ year: 2026, month: 1, day: 1 }, retiredSnapshot);
    expect(dateRes.ok).toBe(false);
    if (!dateRes.ok) {
      expect(dateRes.code).toBe("DATA_UNAVAILABLE");
    }

    const hasOvrRes = hasOfficialOverridesForYear(2026, draftSnapshot);
    expect(hasOvrRes.ok).toBe(false);
    if (!hasOvrRes.ok) {
      expect(hasOvrRes.code).toBe("DATA_UNAVAILABLE");
    }
  });

  it("rejects malformed snapshots or empty rulesVersion with DATA_UNAVAILABLE", () => {
    const nullRes = resolvePublishedRuleSnapshot(null as unknown as RuleSnapshot);
    expect(nullRes.ok).toBe(false);
    if (!nullRes.ok) expect(nullRes.code).toBe("DATA_UNAVAILABLE");

    const blankVersionRes = resolvePublishedRuleSnapshot(
      createV2026Snapshot({ rulesVersion: " " }),
    );
    expect(blankVersionRes.ok).toBe(false);
    if (!blankVersionRes.ok) expect(blankVersionRes.code).toBe("DATA_UNAVAILABLE");

    const brokenArraysRes = resolvePublishedRuleSnapshot({
      ...createV2026Snapshot(),
      sources: "not-an-array" as unknown as readonly RuleSourceRecord[],
    });
    expect(brokenArraysRes.ok).toBe(false);
    if (!brokenArraysRes.ok) expect(brokenArraysRes.code).toBe("DATA_UNAVAILABLE");
  });

  it("filters out draft/retired rules, overrides, empty sourceIds, and rules referencing draft/unknown sources", () => {
    const draftSource: RuleSourceRecord = {
      id: "src-draft-test",
      sourceKey: "src-draft-test",
      title: "Nguồn nháp chưa duyệt",
      publisher: "Biên tập",
      sourceType: "editorial-reference",
      version: "0.1-draft",
      license: "Internal",
      accessedAt: "2026-12-18",
      status: "draft",
    };

    const extraRules: HolidayRuleRecord[] = [
      {
        id: "draft-rule",
        ruleKey: "draft-rule",
        title: "Lễ nháp",
        basis: "solar",
        recurrence: "annual",
        month: 2,
        day: 14,
        category: "tradition",
        leapMonthPolicy: "regular-only",
        significance: "standard",
        isOfficialDayOff: false,
        sourceIds: ["src-vn-editorial-commemorations"],
        status: "draft",
      },
      {
        id: "retired-rule",
        ruleKey: "retired-rule",
        title: "Lễ cũ đã ngừng",
        basis: "solar",
        recurrence: "annual",
        month: 2,
        day: 15,
        category: "tradition",
        leapMonthPolicy: "regular-only",
        significance: "standard",
        isOfficialDayOff: false,
        sourceIds: ["src-vn-editorial-commemorations"],
        status: "retired",
      },
      {
        id: "missing-sources-rule",
        ruleKey: "missing-sources-rule",
        title: "Lễ thiếu nguồn",
        basis: "solar",
        recurrence: "annual",
        month: 2,
        day: 16,
        category: "tradition",
        leapMonthPolicy: "regular-only",
        significance: "standard",
        isOfficialDayOff: false,
        sourceIds: [],
        status: "published",
      },
      {
        id: "unknown-source-rule",
        ruleKey: "unknown-source-rule",
        title: "Lễ nguồn không tồn tại",
        basis: "solar",
        recurrence: "annual",
        month: 2,
        day: 17,
        category: "tradition",
        leapMonthPolicy: "regular-only",
        significance: "standard",
        isOfficialDayOff: false,
        sourceIds: ["src-non-existent"],
        status: "published",
      },
      {
        id: "draft-source-rule",
        ruleKey: "draft-source-rule",
        title: "Lễ trỏ nguồn draft",
        basis: "solar",
        recurrence: "annual",
        month: 2,
        day: 18,
        category: "tradition",
        leapMonthPolicy: "regular-only",
        significance: "standard",
        isOfficialDayOff: false,
        sourceIds: ["src-draft-test"],
        status: "published",
      },
      {
        id: "mixed-source-rule",
        ruleKey: "mixed-source-rule",
        title: "Lễ chứa 1 nguồn published + 1 nguồn draft",
        basis: "solar",
        recurrence: "annual",
        month: 2,
        day: 19,
        category: "tradition",
        leapMonthPolicy: "regular-only",
        significance: "standard",
        isOfficialDayOff: false,
        sourceIds: ["src-vn-editorial-commemorations", "src-draft-test"],
        status: "published",
      },
    ];

    const extraOverrides: HolidayOverrideRecord[] = [
      {
        id: "draft-ovr-2027",
        overrideKey: "draft-ovr-2027",
        targetYear: 2027,
        overrideType: "add-day-off",
        title: "Lịch nghỉ dự thảo 2027",
        solarDate: { year: 2027, month: 2, day: 5 },
        category: "public-holiday",
        significance: "major",
        isOfficialDayOff: true,
        announcementRef: "Dự thảo",
        sourceIds: ["src-vn-bnv-2026-9441"],
        status: "draft",
      },
      {
        id: "draft-source-ovr-2027",
        overrideKey: "draft-source-ovr-2027",
        targetYear: 2027,
        overrideType: "add-day-off",
        title: "Lịch nghỉ nguồn nháp 2027",
        solarDate: { year: 2027, month: 2, day: 6 },
        category: "public-holiday",
        significance: "major",
        isOfficialDayOff: true,
        announcementRef: "Dự thảo",
        sourceIds: ["src-draft-test"],
        status: "published",
      },
    ];

    const base = createV2026Snapshot();
    const contaminated = createV2026Snapshot({
      sources: [...base.sources, draftSource],
      holidayRules: [...base.holidayRules, ...extraRules],
      holidayOverrides: [...base.holidayOverrides, ...extraOverrides],
    });

    const resolved = resolvePublishedRuleSnapshot(contaminated);
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;

    expect(resolved.data.sources.map((s) => s.sourceKey)).not.toContain("src-draft-test");
    const ruleKeys = new Set(resolved.data.holidayRules.map((r) => r.ruleKey));
    for (const bad of extraRules) {
      expect(ruleKeys.has(bad.ruleKey)).toBe(false);
    }
    expect(resolved.data.holidayOverrides.map((o) => o.overrideKey)).not.toContain(
      "draft-ovr-2027",
    );
    expect(resolved.data.holidayOverrides.map((o) => o.overrideKey)).not.toContain(
      "draft-source-ovr-2027",
    );

    const has2027 = hasOfficialOverridesForYear(2027, contaminated);
    expect(has2027).toEqual({ ok: true, data: false });

    const holidays2027 = getHolidaysForSolarYear(2027, contaminated);
    expect(holidays2027.ok).toBe(true);
    if (holidays2027.ok) {
      expect(holidays2027.data.some((h) => h.dateBasis === "official-announcement")).toBe(false);
    }
  });
});

describe("holidays — v2026.1 solar & lunar rules across verified years", () => {
  const snapshot = createV2026Snapshot();

  it("resolves statutory solar public holidays and commemorations accurately in 2026", () => {
    const res = getHolidaysForSolarYear(2026, snapshot, { includeMonthlyObservances: false });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const byKey = new Map<string, HolidayOccurrence>();
    for (const occ of res.data) {
      byKey.set(occ.ruleKey, occ);
    }

    const tetDuong = byKey.get("vn-tet-duong-lich");
    expect(tetDuong?.solarDate).toEqual({ year: 2026, month: 1, day: 1 });
    expect(tetDuong?.category).toBe("public-holiday");
    expect(tetDuong?.isOfficialDayOff).toBe(true);
    expect(tetDuong?.dateBasis).toBe("solar");

    const chienThang = byKey.get("vn-ngay-chien-thang-30-4");
    expect(chienThang?.solarDate).toEqual({ year: 2026, month: 4, day: 30 });
    expect(chienThang?.isOfficialDayOff).toBe(true);

    const laoDong = byKey.get("vn-quoc-te-lao-dong");
    expect(laoDong?.solarDate).toEqual({ year: 2026, month: 5, day: 1 });
    expect(laoDong?.isOfficialDayOff).toBe(true);

    // Commemorations are NEVER official days off
    const nhaGiao = byKey.get("vn-ngay-nha-giao");
    expect(nhaGiao?.solarDate).toEqual({ year: 2026, month: 11, day: 20 });
    expect(nhaGiao?.category).toBe("commemoration");
    expect(nhaGiao?.isOfficialDayOff).toBe(false);

    const quocTePhuNu = byKey.get("vn-quoc-te-phu-nu");
    expect(quocTePhuNu?.solarDate).toEqual({ year: 2026, month: 3, day: 8 });
    expect(quocTePhuNu?.isOfficialDayOff).toBe(false);
  });

  it.each([
    { solarYear: 1985, expectedTetIso: "1985-01-21" },
    { solarYear: 2007, expectedTetIso: "2007-02-17" },
    { solarYear: 2024, expectedTetIso: "2024-02-10" },
    { solarYear: 2025, expectedTetIso: "2025-01-29" },
    { solarYear: 2026, expectedTetIso: "2026-02-17" },
  ])(
    "resolves Mùng 1 Tết Nguyên đán accurately for solarYear=$solarYear ($expectedTetIso)",
    ({ solarYear, expectedTetIso }) => {
      const res = getHolidaysForSolarYear(solarYear, snapshot, {
        includeMonthlyObservances: false,
      });
      expect(res.ok).toBe(true);
      if (!res.ok) return;

      const tet = res.data.find((h) => h.ruleKey === "vn-tet-nguyen-dan");
      expect(tet).toBeDefined();
      expect(formatSolarDateIso(tet!.solarDate)).toBe(expectedTetIso);
      expect(tet!.lunarDate).toEqual({
        year: solarYear,
        month: 1,
        day: 1,
        isLeapMonth: false,
      });
      expect(tet!.isOfficialDayOff).toBe(true);
    },
  );

  it("resolves key Vietnamese lunar holidays in 2026 (Giỗ Tổ, Nguyên Tiêu, Vu Lan, Trung Thu, Ông Công Ông Táo)", () => {
    const res = getHolidaysForSolarYear(2026, snapshot, { includeMonthlyObservances: false });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const findByKey = (key: string) => res.data.find((h) => h.ruleKey === key);

    // 23/12 âm lịch Ất Tỵ (lunarYear = 2025) falls in Feb 2026 -> cross-year boundary!
    const ongTao = findByKey("vn-ong-cong-ong-tao");
    expect(ongTao).toBeDefined();
    expect(ongTao!.solarDate).toEqual({ year: 2026, month: 2, day: 10 });
    expect(ongTao!.lunarDate).toEqual({ year: 2025, month: 12, day: 23, isLeapMonth: false });
    expect(ongTao!.category).toBe("tradition");
    expect(ongTao!.isOfficialDayOff).toBe(false);

    // Rằm tháng Giêng 15/1/2026 âm = 2026-03-03
    const nguyenTieu = findByKey("vn-tet-nguyen-tieu");
    expect(nguyenTieu?.solarDate).toEqual({ year: 2026, month: 3, day: 3 });
    expect(nguyenTieu?.lunarDate).toEqual({ year: 2026, month: 1, day: 15, isLeapMonth: false });
    expect(nguyenTieu?.isOfficialDayOff).toBe(false);

    // Giỗ Tổ Hùng Vương 10/3/2026 âm = 2026-04-26
    const gioTo = findByKey("vn-gio-to-hung-vuong");
    expect(gioTo?.solarDate).toEqual({ year: 2026, month: 4, day: 26 });
    expect(gioTo?.lunarDate).toEqual({ year: 2026, month: 3, day: 10, isLeapMonth: false });
    expect(gioTo?.category).toBe("public-holiday");
    expect(gioTo?.isOfficialDayOff).toBe(true);

    // Lễ Vu Lan 15/7/2026 âm = 2026-08-27
    const vuLan = findByKey("vn-le-vu-lan");
    expect(vuLan?.solarDate).toEqual({ year: 2026, month: 8, day: 27 });
    expect(vuLan?.lunarDate).toEqual({ year: 2026, month: 7, day: 15, isLeapMonth: false });
    expect(vuLan?.isOfficialDayOff).toBe(false);

    // Tết Trung Thu 15/8/2026 âm = 2026-09-25
    const trungThu = findByKey("vn-tet-trung-thu");
    expect(trungThu?.solarDate).toEqual({ year: 2026, month: 9, day: 25 });
    expect(trungThu?.lunarDate).toEqual({ year: 2026, month: 8, day: 15, isLeapMonth: false });
    expect(trungThu?.isOfficialDayOff).toBe(false);
  });

  it("handles solar Feb 29 rules only on Gregorian leap years (no silent normalization)", () => {
    const leapDayRule: HolidayRuleRecord = {
      id: "test-feb-29",
      ruleKey: "test-feb-29",
      title: "Mốc ngày nhuận dương lịch 29/02",
      basis: "solar",
      recurrence: "annual",
      month: 2,
      day: 29,
      category: "commemoration",
      leapMonthPolicy: "regular-only",
      significance: "standard",
      isOfficialDayOff: false,
      sourceIds: ["src-vn-editorial-commemorations"],
      status: "published",
    };

    const customSnapshot = createV2026Snapshot({
      holidayRules: [leapDayRule],
      holidayOverrides: [],
    });

    const nonLeap = getHolidaysForSolarYear(2026, customSnapshot);
    expect(nonLeap.ok).toBe(true);
    if (nonLeap.ok) expect(nonLeap.data).toHaveLength(0);

    const leap = getHolidaysForSolarYear(2024, customSnapshot);
    expect(leap.ok).toBe(true);
    if (leap.ok) {
      expect(leap.data).toHaveLength(1);
      expect(leap.data[0]!.solarDate).toEqual({ year: 2024, month: 2, day: 29 });
    }
  });
});

describe("holidays — historical effectiveFromYear / effectiveToYear & legal guardrails", () => {
  const snapshot = createV2026Snapshot();

  it("does NOT retroactively mark Giỗ Tổ Hùng Vương as public-holiday before 2007", () => {
    for (const year of [1995, 2000, 2006]) {
      const res = getHolidaysForSolarYear(year, snapshot, { includeMonthlyObservances: false });
      expect(res.ok).toBe(true);
      if (!res.ok) continue;
      expect(res.data.some((h) => h.ruleKey === "vn-gio-to-hung-vuong")).toBe(false);
    }

    const year2007 = getHolidaysForSolarYear(2007, snapshot, { includeMonthlyObservances: false });
    expect(year2007.ok).toBe(true);
    if (year2007.ok) {
      const gioTo = year2007.data.find((h) => h.ruleKey === "vn-gio-to-hung-vuong");
      expect(gioTo).toBeDefined();
      expect(gioTo!.isOfficialDayOff).toBe(true);
      expect(gioTo!.solarDate).toEqual({ year: 2007, month: 4, day: 26 });
    }
  });

  it("respects effectiveToYear upper bound", () => {
    const boundedRule: HolidayRuleRecord = {
      id: "historical-bounded",
      ruleKey: "historical-bounded",
      title: "Quy tắc lịch sử 2010–2020",
      basis: "solar",
      recurrence: "annual",
      month: 10,
      day: 10,
      category: "commemoration",
      leapMonthPolicy: "regular-only",
      significance: "standard",
      isOfficialDayOff: false,
      effectiveFromYear: 2010,
      effectiveToYear: 2020,
      sourceIds: ["src-vn-editorial-commemorations"],
      status: "published",
    };

    const custom = createV2026Snapshot({ holidayRules: [boundedRule], holidayOverrides: [] });

    const in2020 = getHolidaysForSolarYear(2020, custom);
    expect(in2020.ok && in2020.data).toHaveLength(1);

    const in2021 = getHolidaysForSolarYear(2021, custom);
    expect(in2021.ok && in2021.data).toHaveLength(0);
  });

  it("enforces ADR-014 legal guardrail: commemoration, tradition, monthly-observance, and lunar-monthly can NEVER be isOfficialDayOff=true (rules & overrides)", () => {
    const misconfiguredRules: HolidayRuleRecord[] = [
      {
        id: "bad-commemoration",
        ruleKey: "bad-commemoration",
        title: "Kỷ niệm bị cấu hình sai cờ nghỉ",
        basis: "solar",
        recurrence: "annual",
        month: 3,
        day: 8,
        category: "commemoration",
        leapMonthPolicy: "regular-only",
        significance: "standard",
        isOfficialDayOff: true, // intentionally wrong in raw input
        sourceIds: ["src-vn-editorial-commemorations"],
        status: "published",
      },
      {
        id: "bad-tradition",
        ruleKey: "bad-tradition",
        title: "Truyền thống bị cấu hình sai cờ nghỉ",
        basis: "lunar",
        recurrence: "annual",
        month: 8,
        day: 15,
        category: "tradition",
        leapMonthPolicy: "regular-only",
        significance: "major",
        isOfficialDayOff: true, // intentionally wrong in raw input
        sourceIds: ["src-vn-editorial-commemorations"],
        status: "published",
      },
      {
        id: "bad-public-monthly-sig",
        ruleKey: "bad-public-monthly-sig",
        title: "Mốc monthly-observance bị gắn sai public-holiday",
        basis: "solar",
        recurrence: "annual",
        month: 4,
        day: 10,
        category: "public-holiday",
        leapMonthPolicy: "regular-only",
        significance: "monthly-observance",
        isOfficialDayOff: true, // intentionally wrong in raw input
        sourceIds: ["src-vn-labor-code-2019"],
        status: "published",
      },
      {
        id: "bad-public-lunar-monthly",
        ruleKey: "bad-public-lunar-monthly",
        title: "Mùng 1 bị gắn sai public-holiday + standard",
        basis: "lunar",
        recurrence: "lunar-monthly",
        month: null,
        day: 1,
        category: "public-holiday",
        leapMonthPolicy: "regular-only",
        significance: "standard",
        isOfficialDayOff: true, // intentionally wrong in raw input
        sourceIds: ["src-vn-labor-code-2019"],
        status: "published",
      },
    ];

    const misconfiguredOverrides: HolidayOverrideRecord[] = [
      {
        id: "bad-ovr-replace-monthly",
        overrideKey: "bad-ovr-replace-monthly",
        targetYear: 2026,
        overrideType: "replace-rule",
        targetRuleKey: "bad-public-monthly-replace-target",
        title: "Replace-rule monthly-observance gắn sai isOfficialDayOff",
        solarDate: { year: 2026, month: 4, day: 12 },
        category: "public-holiday",
        significance: "monthly-observance",
        isOfficialDayOff: true, // intentionally wrong
        announcementRef: "TB Adversarial",
        sourceIds: ["src-vn-bnv-2026-9441"],
        status: "published",
      },
      {
        id: "bad-ovr-add-monthly",
        overrideKey: "bad-ovr-add-monthly",
        targetYear: 2026,
        overrideType: "add-day-off",
        title: "Add-day-off monthly-observance gắn sai isOfficialDayOff",
        solarDate: { year: 2026, month: 4, day: 11 },
        category: "public-holiday",
        significance: "monthly-observance",
        isOfficialDayOff: true, // intentionally wrong
        announcementRef: "TB Adversarial",
        sourceIds: ["src-vn-bnv-2026-9441"],
        status: "published",
      },
    ];

    const custom = createV2026Snapshot({
      holidayRules: misconfiguredRules,
      holidayOverrides: misconfiguredOverrides,
    });

    const res = getHolidaysForSolarYear(2026, custom);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // 2 annual + 1 base monthly-sig + 1 replace-rule monthly + 1 add-day-off monthly + 12 lunar-monthly
    expect(res.data.length).toBeGreaterThanOrEqual(17);
    expect(res.data.some((h) => h.ruleKey === "bad-public-monthly-sig")).toBe(true);
    expect(res.data.some((h) => h.ruleKey === "bad-public-monthly-replace-target")).toBe(true);
    expect(res.data.some((h) => h.ruleKey === "bad-ovr-add-monthly")).toBe(true);
    expect(res.data.some((h) => h.ruleKey === "bad-public-lunar-monthly")).toBe(true);
    for (const occ of res.data) {
      expect(occ.isOfficialDayOff).toBe(false);
    }
  });
});

describe("holidays — leapMonthPolicy & hollow lunar month length", () => {
  it("applies regular-only, leap-only, and both policies accurately in leap year 2025 (leap month 6)", () => {
    const makeRule = (
      ruleKey: string,
      leapMonthPolicy: "regular-only" | "leap-only" | "both",
    ): HolidayRuleRecord => ({
      id: ruleKey,
      ruleKey,
      title: `Rule ${leapMonthPolicy}`,
      basis: "lunar",
      recurrence: "annual",
      month: 6,
      day: 15,
      category: "tradition",
      leapMonthPolicy,
      significance: "standard",
      isOfficialDayOff: false,
      sourceIds: ["src-vn-editorial-commemorations"],
      status: "published",
    });

    const snapshot = createV2026Snapshot({
      holidayRules: [
        makeRule("m6-regular", "regular-only"),
        makeRule("m6-leap-only", "leap-only"),
        makeRule("m6-both", "both"),
      ],
      holidayOverrides: [],
    });

    const res2025 = getHolidaysForSolarYear(2025, snapshot);
    expect(res2025.ok).toBe(true);
    if (!res2025.ok) return;

    const reg = res2025.data.filter((h) => h.ruleKey === "m6-regular");
    expect(reg).toHaveLength(1);
    expect(reg[0]!.lunarDate).toEqual({ year: 2025, month: 6, day: 15, isLeapMonth: false });
    expect(reg[0]!.isLeapMonthOccurrence).toBe(false);
    expect(reg[0]!.id).not.toMatch(/-leap$/);

    const leapOnly = res2025.data.filter((h) => h.ruleKey === "m6-leap-only");
    expect(leapOnly).toHaveLength(1);
    expect(leapOnly[0]!.lunarDate).toEqual({ year: 2025, month: 6, day: 15, isLeapMonth: true });
    expect(leapOnly[0]!.isLeapMonthOccurrence).toBe(true);
    expect(leapOnly[0]!.id).toMatch(/-leap$/);

    const both = res2025.data.filter((h) => h.ruleKey === "m6-both");
    expect(both).toHaveLength(2);
    expect(both.map((h) => h.lunarDate.isLeapMonth)).toEqual([false, true]);
    expect(both[0]!.id).not.toBe(both[1]!.id);
    expect(formatSolarDateIso(both[0]!.solarDate)).not.toBe(formatSolarDateIso(both[1]!.solarDate));

    // In non-leap year 2026, leap-only yields 0 occurrences and both yields 1
    const res2026 = getHolidaysForSolarYear(2026, snapshot);
    expect(res2026.ok).toBe(true);
    if (!res2026.ok) return;
    expect(res2026.data.filter((h) => h.ruleKey === "m6-leap-only")).toHaveLength(0);
    expect(res2026.data.filter((h) => h.ruleKey === "m6-both")).toHaveLength(1);
  });

  it("handles 2033 leap month 11 (2033-12-22 = 1/11 nhuận 2033) accurately", () => {
    const ruleM11Both: HolidayRuleRecord = {
      id: "m11-day1-both",
      ruleKey: "m11-day1-both",
      title: "Mùng 1 tháng 11 âm",
      basis: "lunar",
      recurrence: "annual",
      month: 11,
      day: 1,
      category: "tradition",
      leapMonthPolicy: "both",
      significance: "standard",
      isOfficialDayOff: false,
      sourceIds: ["src-vn-editorial-commemorations"],
      status: "published",
    };

    const snapshot = createV2026Snapshot({ holidayRules: [ruleM11Both], holidayOverrides: [] });
    const res = getHolidaysForSolarYear(2033, snapshot);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data).toHaveLength(2);
    expect(res.data[0]!.lunarDate).toEqual({ year: 2033, month: 11, day: 1, isLeapMonth: false });
    expect(res.data[1]!.lunarDate).toEqual({ year: 2033, month: 11, day: 1, isLeapMonth: true });
    expect(res.data[1]!.solarDate).toEqual({ year: 2033, month: 12, day: 22 });
    expect(res.data[1]!.isLeapMonthOccurrence).toBe(true);
  });

  it("skips lunar day 30 cleanly in a 29-day hollow month (no silent normalization to day 29)", () => {
    // Lunar month 12 of year 2025 (Ất Tỵ) has 29 days (29 tháng Chạp = 2026-02-16, Tet = 2026-02-17)
    const day30ChapRule: HolidayRuleRecord = {
      id: "test-30-chap",
      ruleKey: "test-30-chap",
      title: "Ngày 30 tháng Chạp",
      basis: "lunar",
      recurrence: "annual",
      month: 12,
      day: 30,
      category: "tradition",
      leapMonthPolicy: "regular-only",
      significance: "standard",
      isOfficialDayOff: false,
      sourceIds: ["src-vn-editorial-commemorations"],
      status: "published",
    };

    const snapshot = createV2026Snapshot({ holidayRules: [day30ChapRule], holidayOverrides: [] });
    const res2026 = getHolidaysForSolarYear(2026, snapshot);
    expect(res2026.ok).toBe(true);
    if (res2026.ok) {
      expect(res2026.data).toHaveLength(0);
    }
  });
});

describe("holidays — lunar-monthly observances (Mùng 1 & Rằm)", () => {
  const snapshot = createV2026Snapshot();

  it("emits 24–26 monthly observances by default (all isOfficialDayOff=false) and hides them when includeMonthlyObservances=false", () => {
    const withMonthly2026 = getHolidaysForSolarYear(2026, snapshot);
    expect(withMonthly2026.ok).toBe(true);
    if (!withMonthly2026.ok) return;

    const monthly2026 = withMonthly2026.data.filter((h) => h.significance === "monthly-observance");
    expect(monthly2026.length).toBeGreaterThanOrEqual(24);
    expect(monthly2026.length).toBeLessThanOrEqual(26);
    for (const m of monthly2026) {
      expect(m.isOfficialDayOff).toBe(false);
      expect(m.category).toBe("tradition");
      expect([1, 15]).toContain(m.lunarDate.day);
    }

    const withoutMonthly2026 = getHolidaysForSolarYear(2026, snapshot, {
      includeMonthlyObservances: false,
    });
    expect(withoutMonthly2026.ok).toBe(true);
    if (!withoutMonthly2026.ok) return;

    expect(withoutMonthly2026.data.some((h) => h.significance === "monthly-observance")).toBe(
      false,
    );
    // Annual traditions like Tết Trung Thu are still preserved
    expect(withoutMonthly2026.data.some((h) => h.ruleKey === "vn-tet-trung-thu")).toBe(true);

    // Leap year 2025 includes Mùng 1 & Rằm in leap month 6 as well (leapMonthPolicy = "both")
    const withMonthly2025 = getHolidaysForSolarYear(2025, snapshot);
    expect(withMonthly2025.ok).toBe(true);
    if (!withMonthly2025.ok) return;

    const leapMonthly2025 = withMonthly2025.data.filter(
      (h) => h.significance === "monthly-observance" && h.isLeapMonthOccurrence,
    );
    expect(leapMonthly2025).toHaveLength(2); // Mùng 1 + Rằm tháng 6 nhuận 2025
    expect(leapMonthly2025.every((h) => h.lunarDate.month === 6 && h.lunarDate.isLeapMonth)).toBe(
      true,
    );
  });
});

describe("holidays — 2026 HolidayOverrides (9441/TB-BNV) & all 4 override actions", () => {
  const snapshot = createV2026Snapshot();

  it("applies 2026 official overrides (Tet 5 days, National Day 3 days, swap workday 2026-08-22) without duplicates", () => {
    expect(hasOfficialOverridesForYear(2026, snapshot)).toEqual({ ok: true, data: true });
    expect(hasOfficialOverridesForYear(2027, snapshot)).toEqual({ ok: true, data: false });

    const res = getHolidaysForSolarYear(2026, snapshot, {
      category: "public-holiday",
      includeMonthlyObservances: false,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // 5 Tet days (Feb 16..20)
    const tetDays = res.data.filter(
      (h) => h.solarDate.month === 2 && h.solarDate.day >= 16 && h.solarDate.day <= 20,
    );
    expect(tetDays).toHaveLength(5);
    expect(tetDays.map((h) => formatSolarDateIso(h.solarDate))).toEqual([
      "2026-02-16",
      "2026-02-17",
      "2026-02-18",
      "2026-02-19",
      "2026-02-20",
    ]);
    for (const day of tetDays) {
      expect(day.isOfficialDayOff).toBe(true);
      expect(day.dateBasis).toBe("official-announcement");
      expect(day.appliesTo).toBe("public-sector");
      expect(day.announcementRef).toBe("Thông báo 9441/TB-BNV");
      expect(day.sourceIds).toEqual(["src-vn-bnv-2026-9441"]);
    }

    // Mùng 1 Tết (replace-rule) retains targetRuleKey = "vn-tet-nguyen-dan" and is NOT duplicated
    const mung1List = res.data.filter((h) => h.ruleKey === "vn-tet-nguyen-dan");
    expect(mung1List).toHaveLength(1);
    expect(mung1List[0]!.title).toBe("Nghỉ Tết Âm lịch Bính Ngọ (Mùng 1 Tết)");
    expect(mung1List[0]!.shortNote).toContain("Điều 112");

    // 29 tháng Chạp (2026-02-16) resolves lunarDate = 29/12/2025 âm
    expect(tetDays[0]!.lunarDate).toEqual({
      year: 2025,
      month: 12,
      day: 29,
      isLeapMonth: false,
    });

    // National Day 3 consecutive days off (Aug 31, Sep 1, Sep 2)
    const nationalDays = res.data.filter(
      (h) =>
        (h.solarDate.month === 8 && h.solarDate.day === 31) ||
        (h.solarDate.month === 9 && (h.solarDate.day === 1 || h.solarDate.day === 2)),
    );
    expect(nationalDays).toHaveLength(3);
    expect(nationalDays.every((h) => h.isOfficialDayOff)).toBe(true);
    // Sep 2 (replace-rule) retains targetRuleKey = "vn-quoc-khanh" without duplicate
    expect(res.data.filter((h) => h.ruleKey === "vn-quoc-khanh")).toHaveLength(1);

    // Workday swap on Saturday 2026-08-22 MUST have isOfficialDayOff === false
    const swapDay = res.data.find((h) => h.ruleKey === "vn-2026-swap-22-08");
    expect(swapDay).toBeDefined();
    expect(swapDay!.solarDate).toEqual({ year: 2026, month: 8, day: 22 });
    expect(swapDay!.isOfficialDayOff).toBe(false);
    expect(swapDay!.dateBasis).toBe("official-announcement");
    expect(swapDay!.announcementRef).toBe("Thông báo 9441/TB-BNV");
  });

  it("supports cancel, replace-rule date move, add-day-off dedup upgrade, and forces annotate-swap isOfficialDayOff=false", () => {
    const customOverrides: HolidayOverrideRecord[] = [
      // Cancel annual rule vn-tet-duong-lich in 2028
      {
        id: "ovr-cancel-newyear",
        overrideKey: "ovr-cancel-newyear",
        targetYear: 2028,
        overrideType: "cancel",
        targetRuleKey: "vn-tet-duong-lich",
        title: "Hủy rule Tết Dương lịch (test)",
        solarDate: { year: 2028, month: 1, day: 1 },
        category: "public-holiday",
        significance: "major",
        isOfficialDayOff: false,
        announcementRef: "TB Test",
        sourceIds: ["src-vn-bnv-2026-9441"],
        status: "published",
      },
      // Cancel ONLY one specific date of lunar-monthly Mùng 1
      {
        id: "ovr-cancel-one-mung1",
        overrideKey: "ovr-cancel-one-mung1",
        targetYear: 2028,
        overrideType: "cancel",
        targetRuleKey: "vn-ngay-mung-1-hang-thang",
        title: "Hủy 1 ngày Mùng 1 cụ thể",
        solarDate: { year: 2028, month: 1, day: 26 }, // Tet 2028 = 2028-01-26
        category: "tradition",
        significance: "monthly-observance",
        isOfficialDayOff: false,
        announcementRef: "TB Test",
        sourceIds: ["src-vn-bnv-2026-9441"],
        status: "published",
      },
      // Replace-rule moving a holiday to a different date
      {
        id: "ovr-move-30-4",
        overrideKey: "ovr-move-30-4",
        targetYear: 2028,
        overrideType: "replace-rule",
        targetRuleKey: "vn-ngay-chien-thang-30-4",
        title: "Nghỉ bù Ngày Chiến thắng (test chuyển ngày)",
        solarDate: { year: 2028, month: 5, day: 2 },
        category: "public-holiday",
        significance: "major",
        isOfficialDayOff: true,
        appliesTo: "all",
        announcementRef: "TB Test Move",
        sourceIds: ["src-vn-bnv-2026-9441"],
        status: "published",
      },
      // add-day-off targeting same (ruleKey, solarDate) as base rule -> deduplicates & upgrades
      {
        id: "ovr-upgrade-1-5",
        overrideKey: "ovr-upgrade-1-5",
        targetYear: 2028,
        overrideType: "add-day-off",
        targetRuleKey: "vn-quoc-te-lao-dong",
        title: "Nghỉ lễ 1/5 theo thông báo năm 2028",
        solarDate: { year: 2028, month: 5, day: 1 },
        category: "public-holiday",
        significance: "major",
        isOfficialDayOff: true,
        appliesTo: "all",
        announcementRef: "TB Test 1/5",
        sourceIds: ["src-vn-bnv-2026-9441"],
        status: "published",
      },
      // Malicious annotate-swap trying to set isOfficialDayOff=true -> MUST be forced false
      {
        id: "ovr-swap-malformed",
        overrideKey: "ovr-swap-malformed",
        targetYear: 2028,
        overrideType: "annotate-swap",
        title: "Làm bù thứ Bảy (test guard)",
        solarDate: { year: 2028, month: 4, day: 22 },
        category: "public-holiday",
        significance: "standard",
        isOfficialDayOff: true, // intentionally wrong
        appliesTo: "public-sector",
        announcementRef: "TB Test Swap",
        sourceIds: ["src-vn-bnv-2026-9441"],
        status: "published",
      },
    ];

    const customSnapshot = createV2026Snapshot({
      holidayOverrides: customOverrides,
    });

    const res = getHolidaysForSolarYear(2028, customSnapshot);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    // Canceled annual rule is gone
    expect(res.data.some((h) => h.ruleKey === "vn-tet-duong-lich")).toBe(false);

    // Specific monthly observance date canceled, other months intact
    const mung1List = res.data.filter((h) => h.ruleKey === "vn-ngay-mung-1-hang-thang");
    expect(mung1List.length).toBeGreaterThanOrEqual(11);
    expect(mung1List.some((h) => formatSolarDateIso(h.solarDate) === "2028-01-26")).toBe(false);

    // Moved holiday appears ONLY on new date 2028-05-02 with official-announcement
    const movedList = res.data.filter((h) => h.ruleKey === "vn-ngay-chien-thang-30-4");
    expect(movedList).toHaveLength(1);
    expect(movedList[0]!.solarDate).toEqual({ year: 2028, month: 5, day: 2 });
    expect(movedList[0]!.dateBasis).toBe("official-announcement");

    // Upgraded 1/5 deduplicated cleanly (no duplicate on 2028-05-01) and preserved shortNote
    const may1List = res.data.filter((h) => h.ruleKey === "vn-quoc-te-lao-dong");
    expect(may1List).toHaveLength(1);
    expect(may1List[0]!.dateBasis).toBe("official-announcement");
    expect(may1List[0]!.shortNote).toContain("Điều 112");

    // annotate-swap forced to isOfficialDayOff = false
    const swap = res.data.find((h) => h.ruleKey === "ovr-swap-malformed");
    expect(swap).toBeDefined();
    expect(swap!.isOfficialDayOff).toBe(false);
  });
});

describe("holidays — multi-event same day, deterministic sorting, getHolidaysForSolarDate & caching", () => {
  const snapshot = createV2026Snapshot();

  it("preserves multiple distinct events on the same solar date and sorts deterministically", () => {
    // 2026-02-17 has BOTH Mùng 1 Tết (public-holiday, official day off, major) AND Mùng 1 âm lịch (tradition, monthly-observance)
    const tetDayRes = getHolidaysForSolarDate({ year: 2026, month: 2, day: 17 }, snapshot);
    expect(tetDayRes.ok).toBe(true);
    if (!tetDayRes.ok) return;

    expect(tetDayRes.data).toHaveLength(2);
    expect(tetDayRes.data[0]!.ruleKey).toBe("vn-tet-nguyen-dan");
    expect(tetDayRes.data[0]!.isOfficialDayOff).toBe(true);
    expect(tetDayRes.data[1]!.ruleKey).toBe("vn-ngay-mung-1-hang-thang");
    expect(tetDayRes.data[1]!.isOfficialDayOff).toBe(false);

    // 2026-09-25 has BOTH Tết Trung Thu (tradition, major) AND Ngày Rằm âm lịch (tradition, monthly-observance)
    const midAutumnRes = getHolidaysForSolarDate({ year: 2026, month: 9, day: 25 }, snapshot);
    expect(midAutumnRes.ok).toBe(true);
    if (!midAutumnRes.ok) return;

    expect(midAutumnRes.data).toHaveLength(2);
    expect(midAutumnRes.data[0]!.ruleKey).toBe("vn-tet-trung-thu");
    expect(midAutumnRes.data[1]!.ruleKey).toBe("vn-ngay-ram-hang-thang");

    // Synthetic 5-way collision on 2026-06-15 verifying exact tie-break priority
    const collisionSnapshot = createV2026Snapshot({
      holidayRules: [
        {
          id: "r-trad-b",
          ruleKey: "z-trad-standard",
          title: "Truyền thống Z",
          basis: "solar",
          recurrence: "annual",
          month: 6,
          day: 15,
          category: "tradition",
          leapMonthPolicy: "regular-only",
          significance: "standard",
          isOfficialDayOff: false,
          sourceIds: ["src-vn-editorial-commemorations"],
          status: "published",
        },
        {
          id: "r-trad-a",
          ruleKey: "a-trad-major",
          title: "Truyền thống Major",
          basis: "solar",
          recurrence: "annual",
          month: 6,
          day: 15,
          category: "tradition",
          leapMonthPolicy: "regular-only",
          significance: "major",
          isOfficialDayOff: false,
          sourceIds: ["src-vn-editorial-commemorations"],
          status: "published",
        },
        {
          id: "r-comm",
          ruleKey: "m-commemoration",
          title: "Kỷ niệm M",
          basis: "solar",
          recurrence: "annual",
          month: 6,
          day: 15,
          category: "commemoration",
          leapMonthPolicy: "regular-only",
          significance: "standard",
          isOfficialDayOff: false,
          sourceIds: ["src-vn-editorial-commemorations"],
          status: "published",
        },
        {
          id: "r-pub",
          ruleKey: "z-public-day-off",
          title: "Nghỉ lễ chính thức",
          basis: "solar",
          recurrence: "annual",
          month: 6,
          day: 15,
          category: "public-holiday",
          leapMonthPolicy: "regular-only",
          significance: "major",
          isOfficialDayOff: true,
          sourceIds: ["src-vn-labor-code-2019"],
          status: "published",
        },
      ],
      holidayOverrides: [
        {
          id: "ovr-swap-same-day",
          overrideKey: "b-public-swap",
          targetYear: 2026,
          overrideType: "annotate-swap",
          title: "Làm bù cùng ngày",
          solarDate: { year: 2026, month: 6, day: 15 },
          category: "public-holiday",
          significance: "standard",
          isOfficialDayOff: false,
          announcementRef: "TB Test",
          sourceIds: ["src-vn-bnv-2026-9441"],
          status: "published",
        },
      ],
    });

    const colRes = getHolidaysForSolarDate({ year: 2026, month: 6, day: 15 }, collisionSnapshot);
    expect(colRes.ok).toBe(true);
    if (!colRes.ok) return;

    expect(colRes.data.map((h) => h.ruleKey)).toEqual([
      "z-public-day-off", // category=public-holiday + isOfficialDayOff=true first
      "b-public-swap", // category=public-holiday + isOfficialDayOff=false before commemoration
      "m-commemoration", // category=commemoration before tradition
      "a-trad-major", // significance=major before standard
      "z-trad-standard",
    ]);

    // Verify S05 §4.1 Step 6 exact precedence: category priority BEFORE isOfficialDayOff
    const publicSwap = colRes.data.find((h) => h.ruleKey === "b-public-swap")!;
    const syntheticCommDayOff: HolidayOccurrence = {
      ...colRes.data.find((h) => h.ruleKey === "m-commemoration")!,
      isOfficialDayOff: true,
    };
    expect(compareHolidayOccurrences(publicSwap, syntheticCommDayOff)).toBe(-1);
    expect(compareHolidayOccurrences(syntheticCommDayOff, publicSwap)).toBe(1);

    // Verify comparator anti-symmetry and reflexivity
    for (let i = 0; i < colRes.data.length; i += 1) {
      const a = colRes.data[i]!;
      expect(compareHolidayOccurrences(a, a)).toBe(0);
      for (let j = i + 1; j < colRes.data.length; j += 1) {
        const b = colRes.data[j]!;
        expect(compareHolidayOccurrences(a, b)).toBe(-1);
        expect(compareHolidayOccurrences(b, a)).toBe(1);
      }
    }
  });

  it("returns empty frozen list on dates with no holidays and supports options filtering", () => {
    const emptyRes = getHolidaysForSolarDate({ year: 2026, month: 1, day: 2 }, snapshot);
    expect(emptyRes.ok).toBe(true);
    if (emptyRes.ok) {
      expect(emptyRes.data).toEqual([]);
      expect(Object.isFrozen(emptyRes.data)).toBe(true);
    }

    const filteredRes = getHolidaysForSolarDate({ year: 2026, month: 2, day: 17 }, snapshot, {
      category: "tradition",
      includeMonthlyObservances: false,
    });
    expect(filteredRes.ok).toBe(true);
    if (filteredRes.ok) {
      expect(filteredRes.data).toEqual([]);
    }
  });

  it("reuses WeakMap yearly cache across repeated calls (zero N+1 recomputation)", () => {
    const spyProvider: AstronomyProvider = {
      providerId: "spy-provider",
      findNewMoons: vi.fn((start, end) => DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(start, end)),
      findMajorSolarTerms: vi.fn((start, end) =>
        DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(start, end),
      ),
      getSunEclipticLongitude: vi.fn((instant) =>
        DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(instant),
      ),
    };

    const localSnapshot = createV2026Snapshot();
    const first = getHolidaysForSolarYear(
      2026,
      localSnapshot,
      undefined,
      DEFAULT_CALENDAR_CONFIG,
      spyProvider,
    );
    expect(first.ok).toBe(true);

    const callCountAfterFirst = (spyProvider.findNewMoons as ReturnType<typeof vi.fn>).mock.calls
      .length;
    expect(callCountAfterFirst).toBeGreaterThan(0);

    // Subsequent calls for the same year and dates in 2026 hit the WeakMap cache directly
    const second = getHolidaysForSolarYear(
      2026,
      localSnapshot,
      undefined,
      DEFAULT_CALENDAR_CONFIG,
      spyProvider,
    );
    const dayLookup = getHolidaysForSolarDate(
      { year: 2026, month: 9, day: 2 },
      localSnapshot,
      undefined,
      DEFAULT_CALENDAR_CONFIG,
      spyProvider,
    );
    expect(second.ok).toBe(true);
    expect(dayLookup.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(second.data).toBe(first.data);
    }
    expect((spyProvider.findNewMoons as ReturnType<typeof vi.fn>).mock.calls.length).toBe(
      callCountAfterFirst,
    );
  });

  it("validates invalid years, out-of-range years/dates, and propagates astronomy provider errors", () => {
    for (const badYear of [Number.NaN, 2026.5, Number.POSITIVE_INFINITY]) {
      const res = getHolidaysForSolarYear(badYear, snapshot);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.code).toBe("INVALID_DATE");
    }

    for (const outYear of [1900, 2101]) {
      const res = getHolidaysForSolarYear(outYear, snapshot);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.code).toBe("OUT_OF_SUPPORTED_RANGE");

      const ovrRes = hasOfficialOverridesForYear(outYear, snapshot);
      expect(ovrRes.ok).toBe(false);
      if (!ovrRes.ok) expect(ovrRes.code).toBe("OUT_OF_SUPPORTED_RANGE");
    }

    const invalidDateRes = getHolidaysForSolarDate({ year: 2026, month: 2, day: 31 }, snapshot);
    expect(invalidDateRes.ok).toBe(false);
    if (!invalidDateRes.ok) expect(invalidDateRes.code).toBe("INVALID_DATE");

    const outDateRes = getHolidaysForSolarDate({ year: 1900, month: 1, day: 1 }, snapshot);
    expect(outDateRes.ok).toBe(false);
    if (!outDateRes.ok) expect(outDateRes.code).toBe("OUT_OF_SUPPORTED_RANGE");

    const brokenProvider: AstronomyProvider = {
      providerId: "broken-provider",
      findNewMoons() {
        throw new Error("ephemeris unavailable");
      },
      findMajorSolarTerms() {
        throw new Error("ephemeris unavailable");
      },
      getSunEclipticLongitude() {
        throw new Error("ephemeris unavailable");
      },
    };

    const failRes = getHolidaysForSolarYear(
      2026,
      createV2026Snapshot(),
      undefined,
      DEFAULT_CALENDAR_CONFIG,
      brokenProvider,
    );
    expect(failRes.ok).toBe(false);
    if (!failRes.ok) expect(failRes.code).toBe("DATA_UNAVAILABLE");
  });

  it("handles edge cases cleanly: non-string sourceIds, malformed rules/overrides, dedup tie-breakers, options no-op, and provider errors in overrides", () => {
    // 1. Non-string entry in sourceIds is rejected cleanly by provenance guard
    const badSourceIdSnapshot = createV2026Snapshot({
      holidayRules: [
        {
          id: "non-string-src",
          ruleKey: "non-string-src",
          title: "Nguồn sai kiểu",
          basis: "solar",
          recurrence: "annual",
          month: 1,
          day: 1,
          category: "tradition",
          leapMonthPolicy: "regular-only",
          significance: "standard",
          isOfficialDayOff: false,
          sourceIds: [123 as unknown as string],
          status: "published",
        },
        // Malformed solar rule (month: null) and malformed lunar rule (day: 0) are skipped
        {
          id: "bad-solar-null-month",
          ruleKey: "bad-solar-null-month",
          title: "Solar thiếu tháng",
          basis: "solar",
          recurrence: "annual",
          month: null,
          day: 1,
          category: "tradition",
          leapMonthPolicy: "regular-only",
          significance: "standard",
          isOfficialDayOff: false,
          sourceIds: ["src-vn-editorial-commemorations"],
          status: "published",
        },
        {
          id: "bad-lunar-day-zero",
          ruleKey: "bad-lunar-day-zero",
          title: "Lunar day 0",
          basis: "lunar",
          recurrence: "annual",
          month: 1,
          day: 0,
          category: "tradition",
          leapMonthPolicy: "regular-only",
          significance: "standard",
          isOfficialDayOff: false,
          sourceIds: ["src-vn-editorial-commemorations"],
          status: "published",
        },
        // Duplicate ruleKey on same date: first has no shortNote & isOfficialDayOff=false,
        // second has shortNote & same basis -> dedup merges shortNote & lets official win
        {
          id: "dup-rule-1",
          ruleKey: "dup-public",
          title: "Dup 1",
          basis: "solar",
          recurrence: "annual",
          month: 5,
          day: 10,
          category: "public-holiday",
          leapMonthPolicy: "regular-only",
          significance: "major",
          isOfficialDayOff: false,
          sourceIds: ["src-vn-labor-code-2019"],
          status: "published",
        },
        {
          id: "dup-rule-2",
          ruleKey: "dup-public",
          title: "Dup 2",
          shortNote: "Ghi chú bản ghi thứ hai",
          basis: "solar",
          recurrence: "annual",
          month: 5,
          day: 10,
          category: "public-holiday",
          leapMonthPolicy: "regular-only",
          significance: "major",
          isOfficialDayOff: true,
          sourceIds: ["src-vn-labor-code-2019"],
          status: "published",
        },
        // Duplicate where existing wins (existing has no shortNote, duplicate provides shortNote)
        {
          id: "dup-trad-1",
          ruleKey: "dup-trad",
          title: "Trad 1",
          basis: "solar",
          recurrence: "annual",
          month: 5,
          day: 11,
          category: "tradition",
          leapMonthPolicy: "regular-only",
          significance: "standard",
          isOfficialDayOff: false,
          sourceIds: ["src-vn-editorial-commemorations"],
          status: "published",
        },
        {
          id: "dup-trad-2",
          ruleKey: "dup-trad",
          title: "Trad 2",
          shortNote: "Ghi chú bổ sung từ bản trùng",
          basis: "solar",
          recurrence: "annual",
          month: 5,
          day: 11,
          category: "tradition",
          leapMonthPolicy: "regular-only",
          significance: "standard",
          isOfficialDayOff: false,
          sourceIds: ["src-vn-editorial-commemorations"],
          status: "published",
        },
        // Rule to be canceled by year-wide cancel (override solarDate differs from rule date)
        {
          id: "cancel-by-rulekey",
          ruleKey: "cancel-by-rulekey",
          title: "Sẽ bị hủy theo ruleKey",
          basis: "solar",
          recurrence: "annual",
          month: 7,
          day: 1,
          category: "tradition",
          leapMonthPolicy: "regular-only",
          significance: "standard",
          isOfficialDayOff: false,
          sourceIds: ["src-vn-editorial-commemorations"],
          status: "published",
        },
      ],
      holidayOverrides: [
        // cancel missing targetRuleKey -> ignored cleanly
        {
          id: "cancel-no-target",
          overrideKey: "cancel-no-target",
          targetYear: 2026,
          overrideType: "cancel",
          title: "Cancel thiếu target",
          solarDate: { year: 2026, month: 7, day: 1 },
          category: "tradition",
          significance: "standard",
          isOfficialDayOff: false,
          announcementRef: "TB Test",
          sourceIds: ["src-vn-bnv-2026-9441"],
          status: "published",
        },
        // cancel with different solarDate -> cancels whole year for targetRuleKey
        {
          id: "cancel-year-wide",
          overrideKey: "cancel-year-wide",
          targetYear: 2026,
          overrideType: "cancel",
          targetRuleKey: "cancel-by-rulekey",
          title: "Cancel toàn năm",
          solarDate: { year: 2026, month: 7, day: 2 },
          category: "tradition",
          significance: "standard",
          isOfficialDayOff: false,
          announcementRef: "TB Test",
          sourceIds: ["src-vn-bnv-2026-9441"],
          status: "published",
        },
        // replace-rule missing targetRuleKey -> ignored cleanly
        {
          id: "replace-no-target",
          overrideKey: "replace-no-target",
          targetYear: 2026,
          overrideType: "replace-rule",
          title: "Replace thiếu target",
          solarDate: { year: 2026, month: 7, day: 3 },
          category: "public-holiday",
          significance: "major",
          isOfficialDayOff: true,
          announcementRef: "TB Test",
          sourceIds: ["src-vn-bnv-2026-9441"],
          status: "published",
        },
        // annotate-swap with explicit targetRuleKey
        {
          id: "swap-with-target",
          overrideKey: "swap-with-target",
          targetYear: 2026,
          overrideType: "annotate-swap",
          targetRuleKey: "custom-swap-key",
          title: "Hoán đổi có targetRuleKey",
          solarDate: { year: 2026, month: 8, day: 15 },
          category: "public-holiday",
          significance: "standard",
          isOfficialDayOff: false,
          announcementRef: "TB Test",
          sourceIds: ["src-vn-bnv-2026-9441"],
          status: "published",
        },
      ],
    });

    // Empty options object `{}` takes the no-op fast path
    const res = getHolidaysForSolarYear(2026, badSourceIdSnapshot, {});
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.some((h) => h.ruleKey === "non-string-src")).toBe(false);
    expect(res.data.some((h) => h.ruleKey === "cancel-by-rulekey")).toBe(false);

    const dupPublic = res.data.find((h) => h.ruleKey === "dup-public");
    expect(dupPublic?.isOfficialDayOff).toBe(true);
    expect(dupPublic?.title).toBe("Dup 2");

    const dupTrad = res.data.find((h) => h.ruleKey === "dup-trad");
    expect(dupTrad?.title).toBe("Trad 1");
    expect(dupTrad?.shortNote).toBe("Ghi chú bổ sung từ bản trùng");

    const swapTarget = res.data.find((h) => h.ruleKey === "custom-swap-key");
    expect(swapTarget?.isOfficialDayOff).toBe(false);

    // Verify compareHolidayOccurrences id tie-breaker & reverse ASCII ruleKey ordering
    const baseOcc = res.data[0]!;
    expect(compareHolidayOccurrences({ ...baseOcc, id: "b" }, { ...baseOcc, id: "a" })).toBe(1);
    expect(compareHolidayOccurrences({ ...baseOcc, id: "a" }, { ...baseOcc, id: "b" })).toBe(-1);

    // Astronomy provider failures in solar-only & override-only snapshots propagate DATA_UNAVAILABLE
    const brokenProvider: AstronomyProvider = {
      providerId: "always-fail",
      findNewMoons: () => {
        throw new Error("fail");
      },
      findMajorSolarTerms: () => {
        throw new Error("fail");
      },
      getSunEclipticLongitude: () => {
        throw new Error("fail");
      },
    };

    const solarOnlySnap = createV2026Snapshot({
      holidayRules: [snapshot.holidayRules.find((r) => r.basis === "solar")!],
      holidayOverrides: [],
    });
    expect(
      getHolidaysForSolarYear(
        2026,
        solarOnlySnap,
        undefined,
        DEFAULT_CALENDAR_CONFIG,
        brokenProvider,
      ).ok,
    ).toBe(false);

    for (const overrideType of ["replace-rule", "add-day-off", "annotate-swap"] as const) {
      const ovrSnap = createV2026Snapshot({
        holidayRules: [],
        holidayOverrides: [
          {
            id: `fail-${overrideType}`,
            overrideKey: `fail-${overrideType}`,
            targetYear: 2026,
            overrideType,
            ...(overrideType === "replace-rule" ? { targetRuleKey: "vn-quoc-khanh" } : {}),
            title: "Test fail",
            solarDate: { year: 2026, month: 9, day: 2 },
            category: "public-holiday",
            significance: "major",
            isOfficialDayOff: overrideType !== "annotate-swap",
            announcementRef: "TB",
            sourceIds: ["src-vn-bnv-2026-9441"],
            status: "published",
          },
        ],
      });
      const r = getHolidaysForSolarYear(
        2026,
        ovrSnap,
        undefined,
        DEFAULT_CALENDAR_CONFIG,
        brokenProvider,
      );
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.code).toBe("DATA_UNAVAILABLE");
    }

    // Provider failing only on second lunar year (`solarYear`, after `solarYear - 1` succeeded)
    let callCount = 0;
    const failOnSecondYearProvider: AstronomyProvider = {
      providerId: "fail-second-year",
      findNewMoons: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(s, e),
      findMajorSolarTerms: (s, e) => {
        callCount += 1;
        // sui(2025) + sui(2026) build lunarYear=2025; sui(2027) fails for lunarYear=2026
        if (callCount > 6) {
          throw new Error("fail on lunarYear=2026");
        }
        return DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(s, e);
      },
      getSunEclipticLongitude: (i) => DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(i),
    };

    const secondYearFail = getHolidaysForSolarYear(
      2026,
      createV2026Snapshot(),
      undefined,
      DEFAULT_CALENDAR_CONFIG,
      failOnSecondYearProvider,
    );
    expect(secondYearFail.ok).toBe(false);
    if (!secondYearFail.ok) expect(secondYearFail.code).toBe("DATA_UNAVAILABLE");
  });
});
