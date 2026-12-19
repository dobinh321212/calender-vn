import { describe, expect, it } from "vitest";
import {
  ASTRONOMY_ENGINE_PROVIDER_ID,
  CULTURAL_DISCLAIMER_VI,
  DEFAULT_ASTRONOMY_PROVIDER,
  DEFAULT_CALENDAR_CONFIG,
  DEFAULT_CULTURAL_UNAVAILABLE_REASON,
  SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID,
  SUPPORTED_CAN_CHI_CONVENTION_ID,
  createCalendarConfig,
  formatDayInfoHeadlineVi,
  getCulturalAvailabilitySummary,
  getDayInfo,
  type AstronomyProvider,
  type AuspiciousHoursMidnightConvention,
  type AuspiciousHoursRuleConfig,
  type CanChiRuleConfig,
  type CulturalRuleSetRecord,
  type RuleSnapshot,
  type RuleSourceRecord,
  type SolarDate,
  type SolarTermRuleConfig,
} from "../../../src";
import fr07UnavailableRaw from "../../fixtures/fr07-unavailable.json?raw";
import { V2026_1_CULTURAL_RULES, createV2026Snapshot } from "../../unit/holidays/v2026-snapshot";

interface Fr07UnavailableFixtureCase {
  readonly id: string;
  readonly input: {
    readonly solar: SolarDate;
    readonly culturalConfig: {
      readonly canChiEnabled: boolean;
      readonly solarTermEnabled: boolean;
      readonly auspiciousHoursEnabled: boolean;
      readonly sourceIds: readonly string[];
    } | null;
  };
  readonly expected: {
    readonly ok: true;
    readonly core: {
      readonly solar: SolarDate;
      readonly lunar: {
        readonly year: number;
        readonly month: number;
        readonly day: number;
        readonly isLeapMonth: boolean;
      };
      readonly weekday: number;
    };
    readonly culturalStatus: {
      readonly canChi: "unavailable";
      readonly solarTerm: "unavailable";
      readonly auspiciousHours: "unavailable";
    };
  };
}

interface Fr07UnavailableFixtureFile {
  readonly cases: readonly Fr07UnavailableFixtureCase[];
}

const TEST_PUBLISHED_CULTURAL_SOURCES: readonly RuleSourceRecord[] = Object.freeze([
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
    id: "src-draft-cultural",
    sourceKey: "src-draft-cultural",
    title: "Nguồn bản nháp chưa duyệt",
    publisher: "Internal Draft",
    sourceType: "editorial-reference",
    version: "0.1-draft",
    license: "Internal",
    accessedAt: "2026-12-19",
    status: "draft",
  },
]);

interface VerifiedCulturalOverrides {
  readonly canChi?: Partial<CanChiRuleConfig>;
  readonly solarTerm?: Partial<SolarTermRuleConfig>;
  readonly auspiciousHours?: Partial<AuspiciousHoursRuleConfig>;
  readonly culturalStatus?: CulturalRuleSetRecord["status"];
  readonly snapshot?: Partial<RuleSnapshot>;
}

function createConfiguredSnapshot(options?: {
  readonly enableCanChi?: boolean;
  readonly enableSolarTerm?: boolean;
  readonly enableAuspiciousHours?: boolean;
  readonly overrides?: VerifiedCulturalOverrides;
}): RuleSnapshot {
  const base = createV2026Snapshot();
  const enableCanChi = options?.enableCanChi ?? false;
  const enableSolarTerm = options?.enableSolarTerm ?? false;
  const enableAuspiciousHours = options?.enableAuspiciousHours ?? false;
  const overrides = options?.overrides;

  const canChi: CanChiRuleConfig = {
    ...V2026_1_CULTURAL_RULES.canChi,
    enabled: enableCanChi,
    availability: enableCanChi ? "verified" : "unavailable",
    conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
    sourceIds: enableCanChi ? ["src-le-thanh-lan", "src-hoang-xuan-han"] : [],
    ...(enableCanChi ? {} : { reason: V2026_1_CULTURAL_RULES.canChi.reason }),
    ...overrides?.canChi,
  };

  const solarTerm: SolarTermRuleConfig = {
    ...V2026_1_CULTURAL_RULES.solarTerm,
    enabled: enableSolarTerm,
    availability: enableSolarTerm ? "verified" : "unavailable",
    astronomyProviderId: ASTRONOMY_ENGINE_PROVIDER_ID,
    sourceIds: enableSolarTerm ? ["src-astronomy-engine", "src-hko-solar-terms"] : [],
    ...(enableSolarTerm ? {} : { reason: V2026_1_CULTURAL_RULES.solarTerm.reason }),
    ...overrides?.solarTerm,
  };

  const auspiciousHours: AuspiciousHoursRuleConfig = {
    ...V2026_1_CULTURAL_RULES.auspiciousHours,
    enabled: enableAuspiciousHours,
    availability: enableAuspiciousHours ? "verified" : "unavailable",
    midnightConvention: SUPPORTED_AUSPICIOUS_HOURS_CONVENTION_ID,
    disclaimer: CULTURAL_DISCLAIMER_VI,
    sourceIds: enableAuspiciousHours ? ["src-truyen-thong-hoang-dao", "src-le-thanh-lan"] : [],
    ...(enableAuspiciousHours ? {} : { reason: V2026_1_CULTURAL_RULES.auspiciousHours.reason }),
    ...overrides?.auspiciousHours,
  };

  const version = overrides?.snapshot?.rulesVersion ?? base.rulesVersion;

  return createV2026Snapshot({
    status: "published",
    sources: [...base.sources, ...TEST_PUBLISHED_CULTURAL_SOURCES],
    culturalRuleSet: Object.freeze({
      version,
      status: overrides?.culturalStatus ?? "published",
      canChi,
      solarTerm,
      auspiciousHours,
    }),
    ...overrides?.snapshot,
  });
}

describe("day integration — default v2026.1 unavailable FR-07 & independent fixtures", () => {
  it("returns complete core DayInfo with all three FR-07 domains unavailable under v2026.1 default", () => {
    const v2026Snapshot = createV2026Snapshot();
    const res = getDayInfo({ year: 2026, month: 2, day: 17 }, v2026Snapshot);

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(Object.isFrozen(res.data)).toBe(true);
    expect(res.data.solar).toEqual({ year: 2026, month: 2, day: 17 });
    expect(res.data.lunar).toEqual({ year: 2026, month: 1, day: 1, isLeapMonth: false });
    expect(res.data.weekday).toBe(2);
    expect(res.data.isToday).toBeUndefined();
    expect("isToday" in res.data).toBe(false);
    expect(res.data.rulesVersion).toBe("v2026.1");

    expect(res.data.holidays.length).toBeGreaterThanOrEqual(1);
    for (const occ of res.data.holidays) {
      expect(occ.rulesVersion).toBe("v2026.1");
    }

    expect(res.data.canChi).toEqual({
      status: "unavailable",
      reason: V2026_1_CULTURAL_RULES.canChi.reason,
    });
    expect(res.data.solarTerm).toEqual({
      status: "unavailable",
      reason: V2026_1_CULTURAL_RULES.solarTerm.reason,
    });
    expect(res.data.auspiciousHours).toEqual({
      status: "unavailable",
      reason: V2026_1_CULTURAL_RULES.auspiciousHours.reason,
    });

    const summary = getCulturalAvailabilitySummary(res.data);
    expect(Object.isFrozen(summary)).toBe(true);
    expect(summary).toEqual({
      canChi: "unavailable",
      solarTerm: "unavailable",
      auspiciousHours: "unavailable",
    });

    expect(formatDayInfoHeadlineVi(res.data)).toBe("Thứ Ba, 17/02/2026 — Ngày 01 Tháng 1 năm 2026");
  });

  const fr07FixtureFile = JSON.parse(fr07UnavailableRaw) as Fr07UnavailableFixtureFile;

  for (const fixtureCase of fr07FixtureFile.cases) {
    it(`verifies fixture ${fixtureCase.id} against live getDayInfo`, () => {
      const cfg = fixtureCase.input.culturalConfig;
      const base = createV2026Snapshot();

      const snapshot: RuleSnapshot =
        cfg === null
          ? createV2026Snapshot({
              culturalRuleSet: undefined as unknown as CulturalRuleSetRecord,
            })
          : createV2026Snapshot({
              sources: [
                ...base.sources,
                {
                  id: "src-nasa-phases",
                  sourceKey: "src-nasa-phases",
                  title: "NASA Eclipse / Phases",
                  publisher: "NASA",
                  sourceType: "astronomical-ephemeris",
                  version: "1901-2100",
                  license: "NASA",
                  accessedAt: "2026-12-18",
                  status: "published",
                },
              ],
              culturalRuleSet: {
                version: base.rulesVersion,
                status: "published",
                canChi: {
                  ...V2026_1_CULTURAL_RULES.canChi,
                  enabled: cfg.canChiEnabled,
                  availability: cfg.canChiEnabled ? "verified" : "unavailable",
                  sourceIds: cfg.sourceIds,
                },
                solarTerm: {
                  ...V2026_1_CULTURAL_RULES.solarTerm,
                  enabled: cfg.solarTermEnabled,
                  availability: cfg.solarTermEnabled ? "verified" : "unavailable",
                  sourceIds: cfg.sourceIds,
                },
                auspiciousHours: {
                  ...V2026_1_CULTURAL_RULES.auspiciousHours,
                  enabled: cfg.auspiciousHoursEnabled,
                  availability: cfg.auspiciousHoursEnabled ? "verified" : "unavailable",
                  sourceIds: cfg.sourceIds,
                },
              },
            });

      const res = getDayInfo(fixtureCase.input.solar, snapshot);
      expect(res.ok).toBe(true);
      if (!res.ok) return;

      expect(res.data.solar).toEqual(fixtureCase.expected.core.solar);
      expect(res.data.lunar).toEqual(fixtureCase.expected.core.lunar);
      expect(res.data.weekday).toBe(fixtureCase.expected.core.weekday);
      expect(getCulturalAvailabilitySummary(res.data)).toEqual(fixtureCase.expected.culturalStatus);
    });
  }
});

describe("day integration — independent FR-07 enabling, isolation & version consistency", () => {
  const sampleDate: SolarDate = { year: 2026, month: 3, day: 20 };

  it("enables only canChi while keeping solarTerm and auspiciousHours unavailable", () => {
    const snapshot = createConfiguredSnapshot({ enableCanChi: true });
    const res = getDayInfo(sampleDate, snapshot);

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(getCulturalAvailabilitySummary(res.data)).toEqual({
      canChi: "verified",
      solarTerm: "unavailable",
      auspiciousHours: "unavailable",
    });

    if (res.data.canChi.status === "verified") {
      expect(res.data.canChi.rulesVersion).toBe("v2026.1");
      expect(res.data.canChi.sourceIds).toEqual(["src-le-thanh-lan", "src-hoang-xuan-han"]);
      expect(res.data.canChi.value.conventionId).toBe(SUPPORTED_CAN_CHI_CONVENTION_ID);
      expect(res.data.canChi.value.year).toBe("Bính Ngọ");
    }
  });

  it("enables only solarTerm on a transition day while keeping canChi and auspiciousHours unavailable", () => {
    const snapshot = createConfiguredSnapshot({ enableSolarTerm: true });
    const res = getDayInfo(sampleDate, snapshot);

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(getCulturalAvailabilitySummary(res.data)).toEqual({
      canChi: "unavailable",
      solarTerm: "verified",
      auspiciousHours: "unavailable",
    });

    expect(res.data.solarTerm).toEqual({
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

    // Day after transition has isTransitionDay = false and keeps current term
    const nextDayRes = getDayInfo({ year: 2026, month: 3, day: 21 }, snapshot);
    expect(nextDayRes.ok).toBe(true);
    if (nextDayRes.ok && nextDayRes.data.solarTerm.status === "verified") {
      expect(nextDayRes.data.solarTerm.value).toEqual({
        name: "Xuân phân",
        isTransitionDay: false,
        startedOn: { year: 2026, month: 3, day: 20 },
      });
    }
  });

  it("enables only auspiciousHours while keeping canChi and solarTerm unavailable", () => {
    const snapshot = createConfiguredSnapshot({ enableAuspiciousHours: true });
    const res = getDayInfo(sampleDate, snapshot);

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(getCulturalAvailabilitySummary(res.data)).toEqual({
      canChi: "unavailable",
      solarTerm: "unavailable",
      auspiciousHours: "verified",
    });

    if (res.data.auspiciousHours.status === "verified") {
      expect(res.data.auspiciousHours.rulesVersion).toBe("v2026.1");
      expect(res.data.auspiciousHours.sourceIds).toEqual([
        "src-truyen-thong-hoang-dao",
        "src-le-thanh-lan",
      ]);
      expect(res.data.auspiciousHours.value).toHaveLength(13);
      expect(res.data.auspiciousHours.value[0]?.startMinute).toBe(0);
      expect(res.data.auspiciousHours.value[12]?.endMinuteExclusive).toBe(1440);
    }
  });

  it("enables all three FR-07 domains with unified custom rulesVersion across DayInfo and sub-results", () => {
    const snapshot = createConfiguredSnapshot({
      enableCanChi: true,
      enableSolarTerm: true,
      enableAuspiciousHours: true,
      overrides: {
        snapshot: { rulesVersion: "v2026.2" },
      },
    });
    const configResult = createCalendarConfig({ rulesVersion: "v2026.2" });
    expect(configResult.ok).toBe(true);
    if (!configResult.ok) return;

    const res = getDayInfo({ year: 2026, month: 2, day: 17 }, snapshot, {
      config: configResult.data,
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.rulesVersion).toBe("v2026.2");
    expect(getCulturalAvailabilitySummary(res.data)).toEqual({
      canChi: "verified",
      solarTerm: "verified",
      auspiciousHours: "verified",
    });

    expect(res.data.holidays.length).toBeGreaterThan(0);
    for (const holiday of res.data.holidays) {
      expect(holiday.rulesVersion).toBe("v2026.2");
    }
    if (res.data.canChi.status === "verified") {
      expect(res.data.canChi.rulesVersion).toBe("v2026.2");
    }
    if (res.data.solarTerm.status === "verified") {
      expect(res.data.solarTerm.rulesVersion).toBe("v2026.2");
    }
    if (res.data.auspiciousHours.status === "verified") {
      expect(res.data.auspiciousHours.rulesVersion).toBe("v2026.2");
    }
  });

  it("isolates individual FR-07 gate/evaluation failures without failing getDayInfo", () => {
    // 1) Invalid Can Chi conventionId isolates ONLY canChi
    const badCanChiConv = createConfiguredSnapshot({
      enableCanChi: true,
      enableSolarTerm: true,
      enableAuspiciousHours: true,
      overrides: { canChi: { conventionId: "vn-canchi-tietkhi-v1" } },
    });
    const res1 = getDayInfo(sampleDate, badCanChiConv);
    expect(res1.ok).toBe(true);
    if (res1.ok) {
      expect(getCulturalAvailabilitySummary(res1.data)).toEqual({
        canChi: "unavailable",
        solarTerm: "verified",
        auspiciousHours: "verified",
      });
    }

    // 2) Invalid auspiciousHours disclaimer or H2 convention isolates ONLY auspiciousHours
    const badHoursDisclaimer = createConfiguredSnapshot({
      enableCanChi: true,
      enableSolarTerm: true,
      enableAuspiciousHours: true,
      overrides: {
        auspiciousHours: {
          disclaimer: "Dự đoán chính xác 100%",
          midnightConvention: "H2-next-day-da-ty" as AuspiciousHoursMidnightConvention,
        },
      },
    });
    const res2 = getDayInfo(sampleDate, badHoursDisclaimer);
    expect(res2.ok).toBe(true);
    if (res2.ok) {
      expect(getCulturalAvailabilitySummary(res2.data)).toEqual({
        canChi: "verified",
        solarTerm: "verified",
        auspiciousHours: "unavailable",
      });
    }

    // 3) Draft source in solarTerm isolates ONLY solarTerm
    const badSolarTermSource = createConfiguredSnapshot({
      enableCanChi: true,
      enableSolarTerm: true,
      enableAuspiciousHours: true,
      overrides: {
        solarTerm: { sourceIds: ["src-draft-cultural"] },
      },
    });
    const res3 = getDayInfo(sampleDate, badSolarTermSource);
    expect(res3.ok).toBe(true);
    if (res3.ok) {
      expect(getCulturalAvailabilitySummary(res3.data)).toEqual({
        canChi: "verified",
        solarTerm: "unavailable",
        auspiciousHours: "verified",
      });
    }

    // 4) Throwing solarTerms provider isolates ONLY solarTerm without crashing getDayInfo
    const allEnabled = createConfiguredSnapshot({
      enableCanChi: true,
      enableSolarTerm: true,
      enableAuspiciousHours: true,
    });
    const throwingSolarTermProvider: AstronomyProvider = {
      providerId: ASTRONOMY_ENGINE_PROVIDER_ID,
      findNewMoons: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(s, e),
      findMajorSolarTerms: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(s, e),
      findSolarTerms: () => {
        throw new Error("Simulated ephemeris failure");
      },
      getSunEclipticLongitude: (i) => DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(i),
    };
    const res4 = getDayInfo(sampleDate, allEnabled, { provider: throwingSolarTermProvider });
    expect(res4.ok).toBe(true);
    if (res4.ok) {
      expect(res4.data.solar).toEqual(sampleDate);
      expect(res4.data.lunar).toEqual({ year: 2026, month: 2, day: 2, isLeapMonth: false });
      expect(getCulturalAvailabilitySummary(res4.data)).toEqual({
        canChi: "verified",
        solarTerm: "unavailable",
        auspiciousHours: "verified",
      });
    }

    // 5) Draft culturalRuleSet turns all 3 FR-07 domains unavailable while core DayInfo succeeds
    const draftCulturalSet = createConfiguredSnapshot({
      enableCanChi: true,
      enableSolarTerm: true,
      enableAuspiciousHours: true,
      overrides: { culturalStatus: "draft" },
    });
    const res5 = getDayInfo(sampleDate, draftCulturalSet);
    expect(res5.ok).toBe(true);
    if (res5.ok) {
      expect(getCulturalAvailabilitySummary(res5.data)).toEqual({
        canChi: "unavailable",
        solarTerm: "unavailable",
        auspiciousHours: "unavailable",
      });
    }

    // 6) Fallback unavailable reason when disabled without custom reason
    const noReasonSnapshot = createConfiguredSnapshot({
      enableCanChi: false,
      overrides: { canChi: { reason: undefined } },
    });
    const res6 = getDayInfo(sampleDate, noReasonSnapshot);
    expect(res6.ok).toBe(true);
    if (res6.ok) {
      expect(res6.data.canChi).toEqual({
        status: "unavailable",
        reason: DEFAULT_CULTURAL_UNAVAILABLE_REASON,
      });
    }
  });
});

describe("day integration — core errors, range bounds & snapshot validation (no fake data)", () => {
  const snapshot = createV2026Snapshot();

  it("rejects invalid Gregorian civil dates with INVALID_DATE (never silently normalized)", () => {
    const invalidInputs: readonly SolarDate[] = [
      { year: 2026, month: 2, day: 30 },
      { year: 2026, month: 2, day: 29 },
      { year: 1900, month: 2, day: 29 },
      { year: 2100, month: 2, day: 29 },
      { year: 2026, month: 13, day: 1 },
      { year: 1800, month: 2, day: 31 },
      { year: 2026.5, month: 1, day: 1 },
      null as unknown as SolarDate,
    ];

    for (const badDate of invalidInputs) {
      const res = getDayInfo(badDate, snapshot);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("INVALID_DATE");
        expect("data" in res).toBe(false);
      }
    }
  });

  it("rejects out-of-supported-range dates with OUT_OF_SUPPORTED_RANGE", () => {
    const outOfRangeDates: readonly SolarDate[] = [
      { year: 1900, month: 12, day: 31 },
      { year: 2101, month: 1, day: 1 },
    ];

    for (const outDate of outOfRangeDates) {
      const res = getDayInfo(outDate, snapshot);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("OUT_OF_SUPPORTED_RANGE");
        expect("data" in res).toBe(false);
      }
    }

    // Snapshot with narrower supportedSolarRange enforces bounds even without explicit options.config
    const narrowSnapshot = createV2026Snapshot({
      supportedSolarRange: { minSolarYear: 2025, maxSolarYear: 2026 },
    });
    const narrowOut = getDayInfo({ year: 2024, month: 12, day: 31 }, narrowSnapshot);
    expect(narrowOut.ok).toBe(false);
    if (!narrowOut.ok) {
      expect(narrowOut.code).toBe("OUT_OF_SUPPORTED_RANGE");
    }
    const narrowIn = getDayInfo({ year: 2025, month: 1, day: 1 }, narrowSnapshot);
    expect(narrowIn.ok).toBe(true);
  });

  it("rejects null, draft, retired, blank-version, and invalid-range snapshots with DATA_UNAVAILABLE", () => {
    const validDate: SolarDate = { year: 2026, month: 2, day: 17 };

    const badSnapshots: readonly RuleSnapshot[] = [
      null as unknown as RuleSnapshot,
      createV2026Snapshot({ status: "draft" }),
      createV2026Snapshot({ status: "retired" }),
      createV2026Snapshot({ rulesVersion: "   " }),
      createV2026Snapshot({
        supportedSolarRange: { minSolarYear: 2030, maxSolarYear: 2020 },
      }),
      createV2026Snapshot({
        supportedSolarRange: null as unknown as RuleSnapshot["supportedSolarRange"],
      }),
    ];

    for (const badSnapshot of badSnapshots) {
      const res = getDayInfo(validDate, badSnapshot);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("DATA_UNAVAILABLE");
        expect("data" in res).toBe(false);
      }
    }
  });

  it("rejects config vs snapshot rulesVersion mismatch and malformed explicit configs with DATA_UNAVAILABLE", () => {
    const validDate: SolarDate = { year: 2026, month: 2, day: 17 };

    const configV2 = createCalendarConfig({ rulesVersion: "v2026.2" });
    expect(configV2.ok).toBe(true);
    if (!configV2.ok) return;

    const mismatchRes = getDayInfo(validDate, snapshot, { config: configV2.data });
    expect(mismatchRes.ok).toBe(false);
    if (!mismatchRes.ok) {
      expect(mismatchRes.code).toBe("DATA_UNAVAILABLE");
      expect(mismatchRes.details).toEqual({
        configRulesVersion: "v2026.2",
        snapshotRulesVersion: "v2026.1",
      });
    }

    const malformedConfigs = [
      null,
      { ...DEFAULT_CALENDAR_CONFIG, timezone: "UTC" },
      { ...DEFAULT_CALENDAR_CONFIG, utcOffsetMinutes: 0 },
      { ...DEFAULT_CALENDAR_CONFIG, weekStartsOn: 7 },
      { ...DEFAULT_CALENDAR_CONFIG, minSolarYear: 2030, maxSolarYear: 2020 },
      { ...DEFAULT_CALENDAR_CONFIG, rulesVersion: "   " },
    ];

    for (const badCfg of malformedConfigs) {
      const res = getDayInfo(validDate, snapshot, {
        config: badCfg as unknown as typeof DEFAULT_CALENDAR_CONFIG,
      });
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("DATA_UNAVAILABLE");
      }
    }
  });

  it("propagates core lunar calculation failure cleanly without fabricating lunar data", () => {
    const brokenAstronomyProvider: AstronomyProvider = {
      providerId: ASTRONOMY_ENGINE_PROVIDER_ID,
      findNewMoons: () => [],
      findMajorSolarTerms: () => [],
      getSunEclipticLongitude: () => 0,
    };

    const res = getDayInfo({ year: 2026, month: 2, day: 17 }, snapshot, {
      provider: brokenAstronomyProvider,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe("DATA_UNAVAILABLE");
      expect("data" in res).toBe(false);
    }

    // Also propagates failure when solarToLunar succeeds (2026 mid-year) but
    // holiday resolution requires previous lunar year (2025) which fails.
    const partialYearProvider: AstronomyProvider = {
      providerId: ASTRONOMY_ENGINE_PROVIDER_ID,
      findNewMoons: (s, e) => {
        // Return empty when querying earlier than mid-2025 (needed for 2025 lunar year)
        if (s < 2460700) {
          return [];
        }
        return DEFAULT_ASTRONOMY_PROVIDER.findNewMoons(s, e);
      },
      findMajorSolarTerms: (s, e) => DEFAULT_ASTRONOMY_PROVIDER.findMajorSolarTerms(s, e),
      getSunEclipticLongitude: (i) => DEFAULT_ASTRONOMY_PROVIDER.getSunEclipticLongitude(i),
    };
    const holidayFailRes = getDayInfo({ year: 2026, month: 6, day: 15 }, snapshot, {
      provider: partialYearProvider,
    });
    expect(holidayFailRes.ok).toBe(false);
    if (!holidayFailRes.ok) {
      expect(holidayFailRes.code).toBe("DATA_UNAVAILABLE");
      expect("data" in holidayFailRes).toBe(false);
    }
  });
});

describe("day integration — year transitions, leap lunar months & holiday overrides", () => {
  it("resolves lunar year transition (29 Chạp Ất Tỵ -> Mùng 1 Tết Bính Ngọ 2026) with 9441/TB-BNV overrides", () => {
    const snapshot = createConfiguredSnapshot({
      enableCanChi: true,
      enableSolarTerm: true,
      enableAuspiciousHours: true,
    });

    const eveRes = getDayInfo({ year: 2026, month: 2, day: 16 }, snapshot);
    const tetRes = getDayInfo({ year: 2026, month: 2, day: 17 }, snapshot);

    expect(eveRes.ok).toBe(true);
    expect(tetRes.ok).toBe(true);
    if (!eveRes.ok || !tetRes.ok) return;

    expect(eveRes.data.lunar).toEqual({ year: 2025, month: 12, day: 29, isLeapMonth: false });
    expect(eveRes.data.weekday).toBe(1);
    expect(
      eveRes.data.holidays.some((h) => h.ruleKey === "vn-2026-tet-29-chap" && h.isOfficialDayOff),
    ).toBe(true);
    if (eveRes.data.canChi.status === "verified") {
      expect(eveRes.data.canChi.value).toEqual({
        year: "Ất Tỵ",
        month: "Kỷ Sửu",
        day: "Tân Dậu",
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      });
    }

    expect(tetRes.data.lunar).toEqual({ year: 2026, month: 1, day: 1, isLeapMonth: false });
    expect(tetRes.data.weekday).toBe(2);
    expect(
      tetRes.data.holidays.some(
        (h) =>
          h.ruleKey === "vn-tet-nguyen-dan" &&
          h.dateBasis === "official-announcement" &&
          h.isOfficialDayOff &&
          h.announcementRef === "Thông báo 9441/TB-BNV",
      ),
    ).toBe(true);
    if (tetRes.data.canChi.status === "verified") {
      expect(tetRes.data.canChi.value).toEqual({
        year: "Bính Ngọ",
        month: "Canh Dần",
        day: "Nhâm Tuất",
        conventionId: SUPPORTED_CAN_CHI_CONVENTION_ID,
      });
    }
  });

  it("handles leap lunar months cleanly via isLeapMonth: true (never month = 13) and monthly holiday policies", () => {
    const snapshot = createConfiguredSnapshot({
      enableCanChi: true,
      enableSolarTerm: true,
      enableAuspiciousHours: true,
    });

    // 2033-12-22 = Mùng 1 tháng 11 nhuận năm 2033 (verified fixture C03)
    const leap2033Res = getDayInfo({ year: 2033, month: 12, day: 22 }, snapshot);
    expect(leap2033Res.ok).toBe(true);
    if (!leap2033Res.ok) return;

    expect(leap2033Res.data.lunar).toEqual({
      year: 2033,
      month: 11,
      day: 1,
      isLeapMonth: true,
    });
    expect(leap2033Res.data.lunar.month).not.toBe(13);
    expect(formatDayInfoHeadlineVi(leap2033Res.data)).toContain("Tháng 11 nhuận năm 2033");
    expect(formatDayInfoHeadlineVi(leap2033Res.data)).not.toContain("Tháng 13");
    expect(
      leap2033Res.data.holidays.some(
        (h) => h.ruleKey === "vn-ngay-mung-1-hang-thang" && h.isLeapMonthOccurrence,
      ),
    ).toBe(true);
    expect(leap2033Res.data.holidays.some((h) => h.ruleKey === "vn-ngay-thanh-lap-qdnd")).toBe(
      true,
    );

    // Respects holidayOptions (`includeMonthlyObservances: false` and `category`)
    const withoutMonthly2033 = getDayInfo({ year: 2033, month: 12, day: 22 }, snapshot, {
      holidayOptions: { includeMonthlyObservances: false },
    });
    expect(withoutMonthly2033.ok).toBe(true);
    if (withoutMonthly2033.ok) {
      expect(withoutMonthly2033.data.holidays.map((h) => h.ruleKey)).toEqual([
        "vn-ngay-thanh-lap-qdnd",
      ]);
    }

    // 2025-07-25 = Mùng 1 tháng 6 nhuận năm 2025 (no solar holiday on 25/07)
    const leap2025Res = getDayInfo({ year: 2025, month: 7, day: 25 }, snapshot);
    expect(leap2025Res.ok).toBe(true);
    if (leap2025Res.ok) {
      expect(leap2025Res.data.lunar).toEqual({
        year: 2025,
        month: 6,
        day: 1,
        isLeapMonth: true,
      });
      expect(formatDayInfoHeadlineVi(leap2025Res.data)).toContain("Tháng 6 nhuận năm 2025");
      expect(leap2025Res.data.holidays.map((h) => h.ruleKey)).toEqual([
        "vn-ngay-mung-1-hang-thang",
      ]);
    }

    const leap2025WithoutMonthly = getDayInfo({ year: 2025, month: 7, day: 25 }, snapshot, {
      holidayOptions: { includeMonthlyObservances: false },
    });
    expect(leap2025WithoutMonthly.ok).toBe(true);
    if (leap2025WithoutMonthly.ok) {
      expect(leap2025WithoutMonthly.data.holidays).toHaveLength(0);
    }

    const swapDay = getDayInfo({ year: 2026, month: 8, day: 22 }, snapshot);
    expect(swapDay.ok).toBe(true);
    if (swapDay.ok) {
      expect(
        swapDay.data.holidays.some(
          (h) => h.ruleKey === "vn-2026-swap-22-08" && h.isOfficialDayOff === false,
        ),
      ).toBe(true);
    }

    const nationalDay = getDayInfo({ year: 2026, month: 9, day: 2 }, snapshot, {
      holidayOptions: { category: "public-holiday" },
    });
    expect(nationalDay.ok).toBe(true);
    if (nationalDay.ok) {
      expect(nationalDay.data.holidays).toHaveLength(1);
      expect(nationalDay.data.holidays[0]?.isOfficialDayOff).toBe(true);
      expect(nationalDay.data.holidays[0]?.announcementRef).toBe("Thông báo 9441/TB-BNV");
    }
  });
});
