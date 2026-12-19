import { describe, expect, it, vi } from "vitest";
import * as enginePublicExports from "../../src";
import {
  ASTRONOMY_ENGINE_PROVIDER_ID,
  CULTURAL_DISCLAIMER_VI,
  DEFAULT_ASTRONOMY_PROVIDER,
  DEFAULT_CALENDAR_CONFIG,
  ENGINE_PACKAGE_NAME,
  ENGINE_SCHEMA_VERSION,
  ENGINE_VERSION,
  SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID,
  SUPPORTED_CAN_CHI_CONVENTION_ID,
  SUPPORTED_TIMEZONE,
  createAstronomyEngineProvider,
  createCalendarConfig,
  createCalendarEngine,
  type AstronomyProvider,
  type CalendarConfig,
  type CulturalRuleSetRecord,
  type RuleSnapshot,
  type RuleSourceRecord,
} from "../../src";
import enginePkgRaw from "../../package.json?raw";
import { V2026_1_CULTURAL_RULES, createV2026Snapshot } from "../unit/holidays/v2026-snapshot";

const TEST_VERIFIED_SOURCES: readonly RuleSourceRecord[] = Object.freeze([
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
    reviewedBy: "C07/C09",
    status: "published",
  },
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
    id: "src-truyen-thong-hoang-dao",
    sourceKey: "src-truyen-thong-hoang-dao",
    title: "Hệ thống quy tắc cổ truyền 12 Thần Sát Hoàng đạo",
    publisher: "Tri thức văn hóa truyền thống",
    sourceType: "editorial-reference",
    version: "12-than-sat-h1",
    license: "Tri thức văn hóa truyền thống công cộng",
    accessedAt: "2026-12-17",
    reviewedAt: "2026-12-19",
    reviewedBy: "C09",
    status: "published",
  },
]);

function createFr07EnabledSnapshot(overrides?: Partial<RuleSnapshot>): RuleSnapshot {
  const base = createV2026Snapshot();
  return createV2026Snapshot({
    status: "published",
    sources: [...base.sources, ...TEST_VERIFIED_SOURCES],
    culturalRuleSet: Object.freeze<CulturalRuleSetRecord>({
      version: base.rulesVersion,
      status: "published",
      canChi: {
        ...V2026_1_CULTURAL_RULES.canChi,
        enabled: true,
        availability: "verified",
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
        sourceIds: ["src-le-thanh-lan"],
      },
      solarTerm: {
        ...V2026_1_CULTURAL_RULES.solarTerm,
        enabled: true,
        availability: "verified",
        astronomyProviderId: ASTRONOMY_ENGINE_PROVIDER_ID,
        sourceIds: ["src-astronomy-engine"],
      },
      auspiciousHours: {
        ...V2026_1_CULTURAL_RULES.auspiciousHours,
        enabled: true,
        availability: "verified",
        midnightConvention: SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID,
        disclaimer: CULTURAL_DISCLAIMER_VI,
        sourceIds: ["src-truyen-thong-hoang-dao", "src-le-thanh-lan"],
      },
    }),
    ...overrides,
  });
}

describe("C12 CalendarEngine factory & 9-method contract", () => {
  it("creates a frozen CalendarEngine from default v2026.1 snapshot and passes all 9 methods", () => {
    const snapshot = createV2026Snapshot();
    const created = createCalendarEngine(snapshot);

    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const engine = created.data;
    expect(Object.isFrozen(engine)).toBe(true);
    expect(Object.isFrozen(engine.config)).toBe(true);
    expect(engine.rulesVersion).toBe("v2026.1");
    expect(engine.config.timezone).toBe(SUPPORTED_TIMEZONE);
    expect(engine.config.utcOffsetMinutes).toBe(420);
    expect(engine.config.weekStartsOn).toBe(1);
    expect(engine.config.minSolarYear).toBe(1901);
    expect(engine.config.maxSolarYear).toBe(2100);
    expect(engine.config.verifiedSolarRange).toBeNull();
    expect(engine.config.engineVersion).toBe(ENGINE_VERSION);
    expect(engine.config.rulesVersion).toBe("v2026.1");

    // 1. validateSolarDate (INVALID_DATE before OUT_OF_SUPPORTED_RANGE)
    expect(engine.validateSolarDate({ year: 2026, month: 2, day: 17 })).toEqual({
      ok: true,
      data: { year: 2026, month: 2, day: 17 },
    });
    const badSolar = engine.validateSolarDate({ year: 1800, month: 2, day: 31 });
    expect(badSolar.ok).toBe(false);
    if (!badSolar.ok) expect(badSolar.code).toBe("INVALID_DATE");
    const oorSolar = engine.validateSolarDate({ year: 1900, month: 12, day: 31 });
    expect(oorSolar.ok).toBe(false);
    if (!oorSolar.ok) expect(oorSolar.code).toBe("OUT_OF_SUPPORTED_RANGE");

    // 2. validateLunarDate (rejects month=13, invalid leap month, invalid day 30)
    expect(engine.validateLunarDate({ year: 2033, month: 11, day: 1, isLeapMonth: true })).toEqual({
      ok: true,
      data: { year: 2033, month: 11, day: 1, isLeapMonth: true },
    });
    const month13 = engine.validateLunarDate({
      year: 2026,
      month: 13,
      day: 1,
      isLeapMonth: false,
    });
    expect(month13.ok).toBe(false);
    if (!month13.ok) expect(month13.code).toBe("INVALID_DATE");
    const badLeap = engine.validateLunarDate({
      year: 2026,
      month: 6,
      day: 1,
      isLeapMonth: true,
    });
    expect(badLeap.ok).toBe(false);
    if (!badLeap.ok) expect(badLeap.code).toBe("INVALID_LEAP_MONTH");
    const badLunarDay = engine.validateLunarDate({
      year: 2025,
      month: 12,
      day: 30,
      isLeapMonth: false,
    });
    expect(badLunarDay.ok).toBe(false);
    if (!badLunarDay.ok) expect(badLunarDay.code).toBe("INVALID_LUNAR_DAY");

    // 3. solarToLunar & 4. lunarToSolar
    const s2l = engine.solarToLunar({ year: 2026, month: 2, day: 17 });
    expect(s2l).toEqual({
      ok: true,
      data: { year: 2026, month: 1, day: 1, isLeapMonth: false },
    });
    const l2s = engine.lunarToSolar({ year: 2033, month: 11, day: 1, isLeapMonth: true });
    expect(l2s).toEqual({
      ok: true,
      data: { year: 2033, month: 12, day: 22 },
    });
    const l2sOor = engine.lunarToSolar({ year: 2100, month: 12, day: 2, isLeapMonth: false });
    expect(l2sOor.ok).toBe(false);
    if (!l2sOor.ok) expect(l2sOor.code).toBe("OUT_OF_SUPPORTED_RANGE");

    // 5. getLunarMonthOptions
    const monthOpts = engine.getLunarMonthOptions(2033);
    expect(monthOpts.ok).toBe(true);
    if (monthOpts.ok) {
      expect(monthOpts.data).toHaveLength(13);
      expect(monthOpts.data.some((m) => m.month === 11 && m.isLeapMonth)).toBe(true);
    }

    // 6. getDayInfo (v2026.1 default: FR-07 all unavailable)
    const dayRes = engine.getDayInfo({ year: 2026, month: 2, day: 17 });
    expect(dayRes.ok).toBe(true);
    if (dayRes.ok) {
      expect(dayRes.data.rulesVersion).toBe("v2026.1");
      expect(dayRes.data.canChi.status).toBe("unavailable");
      expect(dayRes.data.solarTerm.status).toBe("unavailable");
      expect(dayRes.data.auspiciousHours.status).toBe("unavailable");
      expect(dayRes.data.holidays.some((h) => h.ruleKey === "vn-tet-nguyen-dan")).toBe(true);
    }

    // 7. getMonthGrid
    const gridRes = engine.getMonthGrid(2026, 2);
    expect(gridRes.ok).toBe(true);
    if (gridRes.ok) {
      expect(gridRes.data.rulesVersion).toBe("v2026.1");
      expect(gridRes.data.weeks).toHaveLength(6);
      expect(gridRes.data.weekStartsOn).toBe(1);
    }

    // 8. getYearOverview
    const yearRes = engine.getYearOverview(2026);
    expect(yearRes.ok).toBe(true);
    if (yearRes.ok) {
      expect(yearRes.data.rulesVersion).toBe("v2026.1");
      expect(yearRes.data.months).toHaveLength(12);
      expect(yearRes.data.isSolarLeapYear).toBe(false);
    }

    // 9. getHolidays
    const holidaysRes = engine.getHolidays(2026);
    expect(holidaysRes.ok).toBe(true);
    if (holidaysRes.ok) {
      expect(holidaysRes.data.some((h) => h.ruleKey === "vn-tet-nguyen-dan")).toBe(true);
      const swap = holidaysRes.data.find((h) => h.ruleKey === "vn-2026-swap-22-08");
      expect(swap?.isOfficialDayOff).toBe(false);
    }
  });

  it("supports FR-07 verified output when snapshot explicitly enables verified cultural rules", () => {
    const verifiedSnapshot = createFr07EnabledSnapshot({
      rulesVersion: "v2026.2",
      verifiedSolarRange: { minSolarYear: 1901, maxSolarYear: 2100 },
    });
    const created = createCalendarEngine(verifiedSnapshot);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const engine = created.data;
    expect(engine.rulesVersion).toBe("v2026.2");
    expect(engine.config.rulesVersion).toBe("v2026.2");
    expect(engine.config.verifiedSolarRange).toEqual({ minSolarYear: 1901, maxSolarYear: 2100 });
    expect(Object.isFrozen(engine.config.verifiedSolarRange)).toBe(true);

    const dayRes = engine.getDayInfo({ year: 2026, month: 3, day: 20 });
    expect(dayRes.ok).toBe(true);
    if (!dayRes.ok) return;

    expect(dayRes.data.rulesVersion).toBe("v2026.2");
    expect(dayRes.data.canChi.status).toBe("verified");
    expect(dayRes.data.solarTerm.status).toBe("verified");
    expect(dayRes.data.auspiciousHours.status).toBe("verified");
    if (dayRes.data.canChi.status === "verified") {
      expect(dayRes.data.canChi.rulesVersion).toBe("v2026.2");
      expect(dayRes.data.canChi.value.year).toBe("Bính Ngọ");
    }
    if (dayRes.data.solarTerm.status === "verified") {
      expect(dayRes.data.solarTerm.rulesVersion).toBe("v2026.2");
      expect(dayRes.data.solarTerm.value.name).toBe("Xuân phân");
      expect(dayRes.data.solarTerm.value.isTransitionDay).toBe(true);
    }
    if (dayRes.data.auspiciousHours.status === "verified") {
      expect(dayRes.data.auspiciousHours.rulesVersion).toBe("v2026.2");
      expect(dayRes.data.auspiciousHours.value).toHaveLength(13);
    }
  });

  it("binds options.config (including verifiedSolarRange override), provider, holidayOptions, and monthGridOptions consistently", () => {
    const snapshot = createV2026Snapshot({
      verifiedSolarRange: { minSolarYear: 1901, maxSolarYear: 2100 },
    });

    const customCfg = createCalendarConfig({
      minSolarYear: 2020,
      maxSolarYear: 2030,
      verifiedSolarRange: { minSolarYear: 2024, maxSolarYear: 2028 },
      rulesVersion: "v2026.1",
      engineVersion: "1.0.0-rc1",
    });
    expect(customCfg.ok).toBe(true);
    if (!customCfg.ok) return;

    const findNewMoonsSpy = vi.fn((s: number, e: number) =>
      DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(s, e),
    );
    const findMajorSolarTermsSpy = vi.fn((s: number, e: number) =>
      DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(s, e),
    );
    const customProvider: AstronomyProvider = {
      providerId: ASTRONOMY_ENGINE_PROVIDER_ID,
      findNewMoons: findNewMoonsSpy,
      findMajorSolarTerms: findMajorSolarTermsSpy,
      getSunEclipticLongitude: (i) => DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(i),
    };

    const created = createCalendarEngine(snapshot, {
      config: customCfg.data,
      provider: customProvider,
      holidayOptions: { category: "public-holiday", includeMonthlyObservances: false },
      monthGridOptions: { fixedSixWeeks: false },
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const engine = created.data;
    expect(engine.config.minSolarYear).toBe(2020);
    expect(engine.config.maxSolarYear).toBe(2030);
    expect(engine.config.verifiedSolarRange).toEqual({ minSolarYear: 2024, maxSolarYear: 2028 });
    expect(engine.config.engineVersion).toBe("1.0.0-rc1");

    // Range override applied to solar/lunar methods
    const outRes = engine.solarToLunar({ year: 2019, month: 12, day: 31 });
    expect(outRes.ok).toBe(false);
    if (!outRes.ok) expect(outRes.code).toBe("OUT_OF_SUPPORTED_RANGE");

    // monthGridOptions fixedSixWeeks: false -> 2026-02 has 4 weeks? Wait: 2026-02-01 is Sunday (leading 6) + 28 = 34 cells -> 5 weeks!
    const gridFeb2026 = engine.getMonthGrid(2026, 2);
    expect(gridFeb2026.ok).toBe(true);
    if (gridFeb2026.ok) {
      expect(gridFeb2026.data.weeks).toHaveLength(5);
    }

    // holidayOptions bound across getHolidays & getDayInfo
    const holidaysRes = engine.getHolidays(2026);
    expect(holidaysRes.ok).toBe(true);
    if (holidaysRes.ok) {
      expect(holidaysRes.data.every((h) => h.category === "public-holiday")).toBe(true);
      expect(holidaysRes.data.some((h) => h.significance === "monthly-observance")).toBe(false);
    }

    expect(findNewMoonsSpy).toHaveBeenCalled();
    expect(findMajorSolarTermsSpy).toHaveBeenCalled();

    // Override verifiedSolarRange explicitly back to null
    const nullVerifiedCfg = createCalendarConfig({
      minSolarYear: 1901,
      maxSolarYear: 2100,
      verifiedSolarRange: null,
      rulesVersion: "v2026.1",
    });
    expect(nullVerifiedCfg.ok).toBe(true);
    if (!nullVerifiedCfg.ok) return;

    const engineNullVerified = createCalendarEngine(snapshot, { config: nullVerifiedCfg.data });
    expect(engineNullVerified.ok).toBe(true);
    if (engineNullVerified.ok) {
      expect(engineNullVerified.data.config.verifiedSolarRange).toBeNull();
    }

    // Partial/cast config omitting verifiedSolarRange inherits snapshot.verifiedSolarRange
    const partialOverrideCfg = {
      ...customCfg.data,
      minSolarYear: 1901,
      maxSolarYear: 2100,
      verifiedSolarRange: undefined,
    } as unknown as CalendarConfig;
    const inheritedVerified = createCalendarEngine(snapshot, { config: partialOverrideCfg });
    expect(inheritedVerified.ok).toBe(true);
    if (inheritedVerified.ok) {
      expect(inheritedVerified.data.config.verifiedSolarRange).toEqual({
        minSolarYear: 1901,
        maxSolarYear: 2100,
      });
    }
  });

  it("rejects malformed/draft/retired snapshots, mismatched configs, and invalid options with DATA_UNAVAILABLE", () => {
    const validSnapshot = createV2026Snapshot();

    const badSnapshots: readonly unknown[] = [
      null,
      undefined,
      [],
      createV2026Snapshot({ status: "draft" }),
      createV2026Snapshot({ status: "retired" }),
      createV2026Snapshot({ rulesVersion: " " }),
      createV2026Snapshot({ supportedSolarRange: { minSolarYear: 2050, maxSolarYear: 2040 } }),
      createV2026Snapshot({
        verifiedSolarRange: { minSolarYear: 2050, maxSolarYear: 2040 },
      }),
      createV2026Snapshot({
        verifiedSolarRange: { minSolarYear: 1900, maxSolarYear: 2100 },
      }),
      createV2026Snapshot({
        verifiedSolarRange: "bad" as unknown as { minSolarYear: number; maxSolarYear: number },
      }),
    ];

    for (const bad of badSnapshots) {
      const res = createCalendarEngine(bad as RuleSnapshot);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.code).toBe("DATA_UNAVAILABLE");
    }

    // Malformed options object
    for (const badOpts of [null, "bad", []]) {
      const res = createCalendarEngine(validSnapshot, badOpts as unknown as Record<string, never>);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.code).toBe("DATA_UNAVAILABLE");
    }

    // Malformed options.config (null, invalid timezone, version mismatch, narrowed config incompatible with snapshot verifiedSolarRange)
    const badConfigInputs: readonly unknown[] = [
      null,
      [],
      { ...DEFAULT_CALENDAR_CONFIG, timezone: "UTC" },
      { ...DEFAULT_CALENDAR_CONFIG, rulesVersion: "v2026.99" },
    ];
    for (const badCfg of badConfigInputs) {
      const res = createCalendarEngine(validSnapshot, {
        config: badCfg as CalendarConfig,
      });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.code).toBe("DATA_UNAVAILABLE");
    }

    // Snapshot has verifiedSolarRange [1901..2100], options.config narrows [2020..2030] without overriding verifiedSolarRange
    const snapshotWithVerified = createV2026Snapshot({
      verifiedSolarRange: { minSolarYear: 1901, maxSolarYear: 2100 },
    });
    const narrowedCfgRes = createCalendarConfig({ minSolarYear: 2020, maxSolarYear: 2030 });
    expect(narrowedCfgRes.ok).toBe(true);
    if (!narrowedCfgRes.ok) return;
    const narrowedNoOverride = {
      ...narrowedCfgRes.data,
      verifiedSolarRange: undefined,
    } as unknown as CalendarConfig;
    const narrowedRes = createCalendarEngine(snapshotWithVerified, { config: narrowedNoOverride });
    expect(narrowedRes.ok).toBe(false);
    if (!narrowedRes.ok) expect(narrowedRes.code).toBe("DATA_UNAVAILABLE");

    // Bad provider, holidayOptions, monthGridOptions
    for (const badProv of ["bad", { providerId: "" }]) {
      const badProviderRes = createCalendarEngine(validSnapshot, {
        provider: badProv as unknown as AstronomyProvider,
      });
      expect(badProviderRes.ok).toBe(false);
      if (!badProviderRes.ok) expect(badProviderRes.code).toBe("DATA_UNAVAILABLE");
    }

    const badHolidayOptsRes = createCalendarEngine(validSnapshot, {
      holidayOptions: [] as unknown as Record<string, never>,
    });
    expect(badHolidayOptsRes.ok).toBe(false);
    if (!badHolidayOptsRes.ok) expect(badHolidayOptsRes.code).toBe("DATA_UNAVAILABLE");

    for (const badGridOpts of [[], { fixedSixWeeks: "yes" }]) {
      const badGridOptsRes = createCalendarEngine(validSnapshot, {
        monthGridOptions: badGridOpts as unknown as { readonly fixedSixWeeks?: boolean },
      });
      expect(badGridOptsRes.ok).toBe(false);
      if (!badGridOptsRes.ok) expect(badGridOptsRes.code).toBe("DATA_UNAVAILABLE");
    }
  });
});

describe("C12 public exports, license metadata & performance baseline audit", () => {
  it("exposes required public API without leaking internal snapshot-context helpers", () => {
    const exportedKeys = new Set(Object.keys(enginePublicExports));

    // Required public symbols
    for (const key of [
      "ENGINE_PACKAGE_NAME",
      "ENGINE_SCHEMA_VERSION",
      "ENGINE_VERSION",
      "SUPPORTED_TIMEZONE",
      "CULTURAL_DISCLAIMER_VI",
      "DEFAULT_CALENDAR_CONFIG",
      "createCalendarConfig",
      "createCalendarEngine",
      "validateSolarDate",
      "validateLunarDate",
      "solarToLunar",
      "lunarToSolar",
      "getLunarMonthOptions",
      "getDayInfo",
      "getMonthGrid",
      "getYearOverview",
      "getHolidaysForSolarYear",
      "getHolidaysForSolarDate",
      "resolvePublishedRuleSnapshot",
    ]) {
      expect(exportedKeys.has(key), `Missing public export: ${key}`).toBe(true);
    }

    // Internal helpers from holidays/snapshot-context must NOT leak
    for (const internalKey of [
      "isValidSupportedSolarRange",
      "resolveEffectiveCalendarConfig",
      "resolvePublishedSnapshotWithConfig",
    ]) {
      expect(exportedKeys.has(internalKey), `Internal helper leaked: ${internalKey}`).toBe(false);
    }

    expect(ENGINE_PACKAGE_NAME).toBe("@lich-viet/calendar-engine");
    expect(ENGINE_SCHEMA_VERSION).toBe("1.0.0");
  });

  it("pins astronomy-engine 2.1.19 cleanly in package.json with zero unapproved runtime dependencies", () => {
    const pkg = JSON.parse(enginePkgRaw) as {
      readonly name: string;
      readonly version: string;
      readonly dependencies: Readonly<Record<string, string>>;
    };
    expect(pkg.name).toBe("@lich-viet/calendar-engine");
    expect(pkg.version).toBe(ENGINE_VERSION);
    expect(pkg.dependencies).toEqual({
      "astronomy-engine": "2.1.19",
    });
  });

  it("records deterministic performance baseline across solar/lunar, DayInfo, MonthGrid, and YearOverview", () => {
    const perfProvider = createAstronomyEngineProvider();
    const defaultEngineRes = createCalendarEngine(createV2026Snapshot(), {
      provider: perfProvider,
    });
    const fr07EngineRes = createCalendarEngine(createFr07EnabledSnapshot(), {
      provider: perfProvider,
    });
    expect(defaultEngineRes.ok).toBe(true);
    expect(fr07EngineRes.ok).toBe(true);
    if (!defaultEngineRes.ok || !fr07EngineRes.ok) return;

    const engine = defaultEngineRes.data;
    const fr07Engine = fr07EngineRes.data;

    // Warm up lunar year cache for 2026 only, then measure cold 200-year scan
    engine.solarToLunar({ year: 2026, month: 2, day: 17 });

    const t1ColdStart = performance.now();
    for (let i = 0; i < 1000; i += 1) {
      const year = 1901 + (i % 200);
      const month = (i % 12) + 1;
      const day = (i % 28) + 1;
      const res = engine.solarToLunar({ year, month, day });
      expect(res.ok).toBe(true);
    }
    const solarToLunar1000ColdMs = performance.now() - t1ColdStart;

    const t1WarmStart = performance.now();
    for (let i = 0; i < 1000; i += 1) {
      const year = 1901 + (i % 200);
      const month = (i % 12) + 1;
      const day = (i % 28) + 1;
      const res = engine.solarToLunar({ year, month, day });
      expect(res.ok).toBe(true);
    }
    const solarToLunar1000WarmMs = performance.now() - t1WarmStart;

    const t2Start = performance.now();
    for (let i = 0; i < 1000; i += 1) {
      const year = 1901 + (i % 199);
      const month = (i % 12) + 1;
      const day = (i % 29) + 1;
      const res = engine.lunarToSolar({ year, month, day, isLeapMonth: false });
      expect(res.ok).toBe(true);
    }
    const lunarToSolar1000Ms = performance.now() - t2Start;

    const t3Start = performance.now();
    for (let month = 1; month <= 12; month += 1) {
      for (let day = 1; day <= 28; day += 1) {
        const res = engine.getDayInfo({ year: 2026, month, day });
        expect(res.ok).toBe(true);
      }
    }
    const dayInfo336DefaultMs = performance.now() - t3Start;

    const t4Start = performance.now();
    for (let month = 1; month <= 12; month += 1) {
      for (let day = 1; day <= 28; day += 1) {
        const res = fr07Engine.getDayInfo({ year: 2026, month, day });
        expect(res.ok).toBe(true);
      }
    }
    const dayInfo336Fr07Ms = performance.now() - t4Start;

    const t5Start = performance.now();
    for (let month = 1; month <= 12; month += 1) {
      const res = engine.getMonthGrid(2026, month);
      expect(res.ok).toBe(true);
    }
    const monthGrid12Ms = performance.now() - t5Start;

    const t6Start = performance.now();
    for (let year = 2021; year <= 2030; year += 1) {
      const res = engine.getYearOverview(year);
      expect(res.ok).toBe(true);
    }
    const yearOverview10Ms = performance.now() - t6Start;

    // Emit deterministic metrics to test log for docs/reviews/engine-review.md
    console.info(
      `[C12-PERF-BASELINE] ${JSON.stringify({
        solarToLunar_1000_cold_200y_ms: Number(solarToLunar1000ColdMs.toFixed(2)),
        solarToLunar_1000_warm_ms: Number(solarToLunar1000WarmMs.toFixed(2)),
        lunarToSolar_1000_warm_ms: Number(lunarToSolar1000Ms.toFixed(2)),
        dayInfo_336_default_ms: Number(dayInfo336DefaultMs.toFixed(2)),
        dayInfo_336_fr07_ms: Number(dayInfo336Fr07Ms.toFixed(2)),
        monthGrid_12_ms: Number(monthGrid12Ms.toFixed(2)),
        yearOverview_10_ms: Number(yearOverview10Ms.toFixed(2)),
      })}`,
    );

    // Non-flaky generous upper bounds (catches severe algorithmic regressions / O(N^2) loops)
    expect(solarToLunar1000ColdMs).toBeLessThan(15000);
    expect(solarToLunar1000WarmMs).toBeLessThan(5000);
    expect(lunarToSolar1000Ms).toBeLessThan(5000);
    expect(dayInfo336DefaultMs).toBeLessThan(5000);
    expect(dayInfo336Fr07Ms).toBeLessThan(5000);
    expect(monthGrid12Ms).toBeLessThan(5000);
    expect(yearOverview10Ms).toBeLessThan(5000);
  }, 30_000);
});
