import {
  addSolarDays,
  compareSolarDates,
  createCalendarEngine,
  CULTURAL_DISCLAIMER_VI,
  formatLunarDateVi,
  hasOfficialOverridesForYear,
  type CalendarEngine,
  type CanChi,
  type CulturalInfo,
  type DataStatus,
  type DayInfo,
  type HolidayCategory,
  type HolidayOccurrence,
  type LunarDate,
  type LunarMonthOption,
  type MonthCell,
  type MonthGrid,
  type Result,
  type RuleRepository,
  type RuleRepositoryMode,
  type RuleSnapshot,
  type RuleSourceRecord,
  type SolarDate,
  type SolarRange,
  type Weekday,
  type YearOverview,
} from "@lich-viet/calendar-engine";
import {
  buildDayPath,
  buildMonthPath,
  createVietnamClockAdapter,
  type ClockAdapter,
} from "@/lib/date";
import { createRuleRepository, resolveRuleRepositoryMode } from "@/server/db/rule-repository";

export const LKG_MAX_AGE_MS = 15 * 60 * 1000;
export const DEFAULT_SNAPSHOT_PROBE_TTL_MS = 30 * 1000;

export interface ServiceContextMeta {
  readonly rulesVersion: string;
  readonly engineVersion: string;
  readonly timezone: "Asia/Ho_Chi_Minh";
  readonly supportedRange: SolarRange;
  readonly verifiedRange: SolarRange | null;
  readonly degraded: boolean;
}

export interface ServiceResponse<T> {
  readonly data: T;
  readonly meta: ServiceContextMeta;
}

export interface CalendarMetaDto {
  readonly timezone: "Asia/Ho_Chi_Minh";
  readonly utcOffsetMinutes: 420;
  readonly weekStartsOn: 1;
  readonly engineVersion: string;
  readonly rulesVersion: string;
  readonly supportedSolarRange: SolarRange;
  readonly verifiedSolarRange: SolarRange | null;
  readonly culturalAvailability: {
    readonly canChi: DataStatus;
    readonly solarTerm: DataStatus;
    readonly auspiciousHours: DataStatus;
    readonly disclaimer: string;
  };
  readonly sources: readonly RuleSourceRecord[];
}

export interface DayNavigationLinks {
  readonly prevDate: SolarDate | null;
  readonly nextDate: SolarDate | null;
  readonly monthPath: string;
}

export interface DayViewDto {
  readonly dayInfo: DayInfo;
  readonly navigation: DayNavigationLinks;
}

export interface MonthGridCellDto extends MonthCell {
  readonly isToday: boolean;
}

export interface MonthGridDto extends Omit<MonthGrid, "weeks"> {
  readonly weeks: readonly (readonly MonthGridCellDto[])[];
  readonly todaySolar: SolarDate;
}

export interface YearOverviewDto extends YearOverview {
  readonly todaySolar: SolarDate;
  readonly isCurrentYear: boolean;
}

export interface HolidaysYearQuery {
  readonly category?: HolidayCategory;
  readonly includeMonthly?: boolean;
}

export interface HolidaysYearDto {
  readonly year: number;
  readonly occurrences: readonly HolidayOccurrence[];
  readonly hasOfficialOverridesForYear: boolean;
  readonly sources: readonly RuleSourceRecord[];
}

export interface SolarToLunarConversionDto {
  readonly solar: SolarDate;
  readonly lunar: LunarDate;
  readonly weekday: Weekday;
  readonly isToday: boolean;
  readonly lunarLabelVi: string;
  readonly canChi: CulturalInfo<CanChi>;
  readonly holidays: readonly HolidayOccurrence[];
  readonly dayDetailPath: string;
  readonly rulesVersion: string;
}

export interface LunarToSolarConversionDto {
  readonly lunar: LunarDate;
  readonly solar: SolarDate;
  readonly weekday: Weekday;
  readonly isToday: boolean;
  readonly lunarLabelVi: string;
  readonly canChi: CulturalInfo<CanChi>;
  readonly holidays: readonly HolidayOccurrence[];
  readonly dayDetailPath: string;
  readonly rulesVersion: string;
}

export interface LunarMonthsDto {
  readonly lunarYear: number;
  readonly months: readonly LunarMonthOption[];
}

export interface CalendarHealthDto {
  readonly status: "ok" | "degraded" | "unavailable";
  readonly checks: {
    readonly engine: "up" | "down";
    readonly repository: "up" | "down";
  };
  readonly repositoryMode: RuleRepositoryMode;
  readonly rulesVersion?: string;
  readonly timestampUtc: string;
}

export interface CalendarService {
  getCalendarMeta(): Promise<Result<ServiceResponse<CalendarMetaDto>>>;
  getDayInfoForToday(): Promise<Result<ServiceResponse<DayInfo>>>;
  getDayInfoBySolar(solar: SolarDate): Promise<Result<ServiceResponse<DayInfo>>>;
  getDayViewBySolar(solar: SolarDate): Promise<Result<ServiceResponse<DayViewDto>>>;
  getMonthGridBySolar(year: number, month: number): Promise<Result<ServiceResponse<MonthGridDto>>>;
  getYearOverviewByYear(year: number): Promise<Result<ServiceResponse<YearOverviewDto>>>;
  getHolidaysByYear(
    solarYear: number,
    query?: HolidaysYearQuery,
  ): Promise<Result<ServiceResponse<HolidaysYearDto>>>;
  convertSolarToLunar(
    solar: SolarDate,
  ): Promise<Result<ServiceResponse<SolarToLunarConversionDto>>>;
  convertLunarToSolar(
    lunar: LunarDate,
  ): Promise<Result<ServiceResponse<LunarToSolarConversionDto>>>;
  getLunarMonthOptions(lunarYear: number): Promise<Result<ServiceResponse<LunarMonthsDto>>>;
  getHealthStatus(): Promise<CalendarHealthDto>;
  invalidateSnapshotCache(): void;
}

export interface CalendarServiceOptions {
  readonly repository?: RuleRepository;
  readonly clock?: ClockAdapter;
  readonly nowProvider?: () => Date;
  readonly lkgMaxAgeMs?: number;
  readonly snapshotProbeTtlMs?: number;
}

interface CachedEngineSnapshot {
  readonly snapshot: RuleSnapshot;
  readonly engine: Readonly<CalendarEngine>;
  readonly verifiedAtMs: number;
}

interface ResolvedEngineContext {
  readonly snapshot: RuleSnapshot;
  readonly engine: Readonly<CalendarEngine>;
  readonly degraded: boolean;
}

function sameSolarDate(a: SolarDate, b: SolarDate): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

function buildServiceMeta(
  snapshot: RuleSnapshot,
  engine: Readonly<CalendarEngine>,
  degraded: boolean,
): ServiceContextMeta {
  return {
    rulesVersion: snapshot.rulesVersion,
    engineVersion: engine.config.engineVersion,
    timezone: engine.config.timezone,
    supportedRange: {
      minSolarYear: engine.config.minSolarYear,
      maxSolarYear: engine.config.maxSolarYear,
    },
    verifiedRange: engine.config.verifiedSolarRange,
    degraded,
  };
}

function toDataUnavailableError(message?: string): Result<never> {
  return {
    ok: false,
    code: "DATA_UNAVAILABLE",
    message:
      message && message.trim().length > 0
        ? message
        : "Dữ liệu quy tắc lịch tạm thời không khả dụng. Vui lòng thử lại sau.",
  };
}

/**
 * Creates a `CalendarService` connecting `RuleRepository`, `CalendarEngine`,
 * `ClockAdapter` (`Asia/Ho_Chi_Minh`), and an in-memory LKG snapshot cache
 * capped at `lkgMaxAgeMs` (`15 phút` by default per `S13` §8.2).
 */
export function createCalendarService(options: CalendarServiceOptions = {}): CalendarService {
  const nowProvider = options.nowProvider ?? (() => new Date());
  const clock = options.clock ?? createVietnamClockAdapter(nowProvider);
  const lkgMaxAgeMs = options.lkgMaxAgeMs ?? LKG_MAX_AGE_MS;
  const snapshotProbeTtlMs = options.snapshotProbeTtlMs ?? DEFAULT_SNAPSHOT_PROBE_TTL_MS;

  let lazyRepository: RuleRepository | null = options.repository ?? null;
  const getRepository = (): RuleRepository => {
    if (!lazyRepository) {
      lazyRepository = createRuleRepository();
    }
    return lazyRepository;
  };

  let cachedEntry: CachedEngineSnapshot | null = null;
  let lastLoadWasDegraded = false;
  let lastAttemptAtMs = -Infinity;
  let inFlightResolution: Promise<Result<ResolvedEngineContext>> | null = null;

  const isLkgValidAt = (nowMs: number): boolean => {
    if (cachedEntry === null) {
      return false;
    }
    return nowMs - cachedEntry.verifiedAtMs <= lkgMaxAgeMs;
  };

  const resolveEngineContext = async (): Promise<Result<ResolvedEngineContext>> => {
    const nowMs = nowProvider().getTime();

    if (
      cachedEntry !== null &&
      !lastLoadWasDegraded &&
      snapshotProbeTtlMs > 0 &&
      nowMs - cachedEntry.verifiedAtMs < snapshotProbeTtlMs
    ) {
      return {
        ok: true,
        data: {
          snapshot: cachedEntry.snapshot,
          engine: cachedEntry.engine,
          degraded: false,
        },
      };
    }

    if (
      cachedEntry !== null &&
      lastLoadWasDegraded &&
      snapshotProbeTtlMs > 0 &&
      nowMs - lastAttemptAtMs < snapshotProbeTtlMs &&
      isLkgValidAt(nowMs)
    ) {
      return {
        ok: true,
        data: {
          snapshot: cachedEntry.snapshot,
          engine: cachedEntry.engine,
          degraded: true,
        },
      };
    }

    if (inFlightResolution !== null) {
      return inFlightResolution;
    }

    inFlightResolution = (async (): Promise<Result<ResolvedEngineContext>> => {
      const attemptMs = nowProvider().getTime();
      lastAttemptAtMs = attemptMs;

      try {
        const snapshotResult = await getRepository().getActivePublishedSnapshot();
        if (snapshotResult.ok) {
          const engineResult = createCalendarEngine(snapshotResult.data);
          if (engineResult.ok) {
            cachedEntry = {
              snapshot: snapshotResult.data,
              engine: engineResult.data,
              verifiedAtMs: attemptMs,
            };
            lastLoadWasDegraded = false;

            return {
              ok: true,
              data: {
                snapshot: cachedEntry.snapshot,
                engine: cachedEntry.engine,
                degraded: false,
              },
            };
          }
        }
      } catch {
        // Repository errors fall through to LKG check without exposing internal details.
      }

      if (isLkgValidAt(attemptMs) && cachedEntry !== null) {
        lastLoadWasDegraded = true;
        return {
          ok: true,
          data: {
            snapshot: cachedEntry.snapshot,
            engine: cachedEntry.engine,
            degraded: true,
          },
        };
      }

      cachedEntry = null;
      lastLoadWasDegraded = false;
      return toDataUnavailableError();
    })();

    try {
      return await inFlightResolution;
    } finally {
      inFlightResolution = null;
    }
  };

  return {
    invalidateSnapshotCache(): void {
      cachedEntry = null;
      lastLoadWasDegraded = false;
      lastAttemptAtMs = -Infinity;
    },

    async getCalendarMeta(): Promise<Result<ServiceResponse<CalendarMetaDto>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const cultural = snapshot.culturalRuleSet;
      const canChiStatus: DataStatus =
        cultural.canChi.enabled && cultural.canChi.availability === "verified"
          ? "verified"
          : "unavailable";
      const solarTermStatus: DataStatus =
        cultural.solarTerm.enabled && cultural.solarTerm.availability === "verified"
          ? "verified"
          : "unavailable";
      const auspiciousHoursStatus: DataStatus =
        cultural.auspiciousHours.enabled && cultural.auspiciousHours.availability === "verified"
          ? "verified"
          : "unavailable";

      const metaDto: CalendarMetaDto = {
        timezone: engine.config.timezone,
        utcOffsetMinutes: engine.config.utcOffsetMinutes,
        weekStartsOn: engine.config.weekStartsOn,
        engineVersion: engine.config.engineVersion,
        rulesVersion: snapshot.rulesVersion,
        supportedSolarRange: {
          minSolarYear: engine.config.minSolarYear,
          maxSolarYear: engine.config.maxSolarYear,
        },
        verifiedSolarRange: engine.config.verifiedSolarRange,
        culturalAvailability: {
          canChi: canChiStatus,
          solarTerm: solarTermStatus,
          auspiciousHours: auspiciousHoursStatus,
          disclaimer: cultural.auspiciousHours.disclaimer || CULTURAL_DISCLAIMER_VI,
        },
        sources: snapshot.sources.filter((source) => source.status === "published"),
      };

      return {
        ok: true,
        data: {
          data: metaDto,
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async getDayInfoForToday(): Promise<Result<ServiceResponse<DayInfo>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const vnToday = clock.getTodaySolar();
      const dayResult = engine.getDayInfo(vnToday);
      if (!dayResult.ok) {
        return dayResult;
      }

      return {
        ok: true,
        data: {
          data: Object.freeze({
            ...dayResult.data,
            isToday: true,
          }),
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async getDayInfoBySolar(solar: SolarDate): Promise<Result<ServiceResponse<DayInfo>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const dayResult = engine.getDayInfo(solar);
      if (!dayResult.ok) {
        return dayResult;
      }

      const vnToday = clock.getTodaySolar();
      const isToday = compareSolarDates(dayResult.data.solar, vnToday) === 0;

      return {
        ok: true,
        data: {
          data: Object.freeze({
            ...dayResult.data,
            isToday,
          }),
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async getDayViewBySolar(solar: SolarDate): Promise<Result<ServiceResponse<DayViewDto>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const dayResult = engine.getDayInfo(solar);
      if (!dayResult.ok) {
        return dayResult;
      }

      const vnToday = clock.getTodaySolar();
      const isToday = compareSolarDates(dayResult.data.solar, vnToday) === 0;
      const prevRes = addSolarDays(dayResult.data.solar, -1, engine.config);
      const nextRes = addSolarDays(dayResult.data.solar, 1, engine.config);

      return {
        ok: true,
        data: {
          data: {
            dayInfo: Object.freeze({
              ...dayResult.data,
              isToday,
            }),
            navigation: {
              prevDate: prevRes.ok ? prevRes.data : null,
              nextDate: nextRes.ok ? nextRes.data : null,
              monthPath: buildMonthPath(dayResult.data.solar.year, dayResult.data.solar.month),
            },
          },
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async getMonthGridBySolar(
      year: number,
      month: number,
    ): Promise<Result<ServiceResponse<MonthGridDto>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const gridResult = engine.getMonthGrid(year, month);
      if (!gridResult.ok) {
        return gridResult;
      }

      const vnToday = clock.getTodaySolar();
      const enrichedWeeks = gridResult.data.weeks.map((week) =>
        Object.freeze(
          week.map((cell) =>
            Object.freeze<MonthGridCellDto>({
              ...cell,
              isToday: sameSolarDate(cell.solar, vnToday),
            }),
          ),
        ),
      );

      return {
        ok: true,
        data: {
          data: {
            year: gridResult.data.year,
            month: gridResult.data.month,
            weekStartsOn: gridResult.data.weekStartsOn,
            weeks: Object.freeze(enrichedWeeks),
            rulesVersion: gridResult.data.rulesVersion,
            todaySolar: vnToday,
          },
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async getYearOverviewByYear(year: number): Promise<Result<ServiceResponse<YearOverviewDto>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const overviewResult = engine.getYearOverview(year);
      if (!overviewResult.ok) {
        return overviewResult;
      }

      const vnToday = clock.getTodaySolar();

      return {
        ok: true,
        data: {
          data: {
            ...overviewResult.data,
            todaySolar: vnToday,
            isCurrentYear: overviewResult.data.year === vnToday.year,
          },
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async getHolidaysByYear(
      solarYear: number,
      query?: HolidaysYearQuery,
    ): Promise<Result<ServiceResponse<HolidaysYearDto>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const holidaysResult = engine.getHolidays(solarYear);
      if (!holidaysResult.ok) {
        return holidaysResult;
      }

      const includeMonthly = query?.includeMonthly ?? true;
      const filtered = holidaysResult.data.filter((occ) => {
        if (!includeMonthly && occ.significance === "monthly-observance") {
          return false;
        }
        if (query?.category && occ.category !== query.category) {
          return false;
        }
        return true;
      });

      const overridesResult = hasOfficialOverridesForYear(solarYear, snapshot, engine.config);
      if (!overridesResult.ok) {
        return overridesResult;
      }

      return {
        ok: true,
        data: {
          data: {
            year: solarYear,
            occurrences: Object.freeze(filtered),
            hasOfficialOverridesForYear: overridesResult.data,
            sources: snapshot.sources.filter((source) => source.status === "published"),
          },
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async convertSolarToLunar(
      solar: SolarDate,
    ): Promise<Result<ServiceResponse<SolarToLunarConversionDto>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const dayResult = engine.getDayInfo(solar);
      if (!dayResult.ok) {
        return dayResult;
      }

      const vnToday = clock.getTodaySolar();
      const dayInfo = dayResult.data;

      return {
        ok: true,
        data: {
          data: {
            solar: dayInfo.solar,
            lunar: dayInfo.lunar,
            weekday: dayInfo.weekday,
            isToday: sameSolarDate(dayInfo.solar, vnToday),
            lunarLabelVi: formatLunarDateVi(dayInfo.lunar),
            canChi: dayInfo.canChi,
            holidays: dayInfo.holidays,
            dayDetailPath: buildDayPath(dayInfo.solar),
            rulesVersion: dayInfo.rulesVersion,
          },
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async convertLunarToSolar(
      lunar: LunarDate,
    ): Promise<Result<ServiceResponse<LunarToSolarConversionDto>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const solarResult = engine.lunarToSolar(lunar);
      if (!solarResult.ok) {
        return solarResult;
      }

      const dayResult = engine.getDayInfo(solarResult.data);
      if (!dayResult.ok) {
        return dayResult;
      }

      const vnToday = clock.getTodaySolar();
      const dayInfo = dayResult.data;

      return {
        ok: true,
        data: {
          data: {
            lunar: dayInfo.lunar,
            solar: dayInfo.solar,
            weekday: dayInfo.weekday,
            isToday: sameSolarDate(dayInfo.solar, vnToday),
            lunarLabelVi: formatLunarDateVi(dayInfo.lunar),
            canChi: dayInfo.canChi,
            holidays: dayInfo.holidays,
            dayDetailPath: buildDayPath(dayInfo.solar),
            rulesVersion: dayInfo.rulesVersion,
          },
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async getLunarMonthOptions(
      lunarYear: number,
    ): Promise<Result<ServiceResponse<LunarMonthsDto>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const monthsResult = engine.getLunarMonthOptions(lunarYear);
      if (!monthsResult.ok) {
        return monthsResult;
      }

      return {
        ok: true,
        data: {
          data: {
            lunarYear,
            months: monthsResult.data,
          },
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async getHealthStatus(): Promise<CalendarHealthDto> {
      const nowMs = nowProvider().getTime();
      const timestampUtc = new Date(nowMs).toISOString();
      const fallbackMode = resolveRuleRepositoryMode();

      try {
        const health = await getRepository().healthCheck();
        if (health.ok) {
          return {
            status: "ok",
            checks: {
              engine: "up",
              repository: "up",
            },
            repositoryMode: health.mode,
            rulesVersion: health.activeVersion,
            timestampUtc,
          };
        }

        if (isLkgValidAt(nowMs) && cachedEntry !== null) {
          return {
            status: "degraded",
            checks: {
              engine: "up",
              repository: "down",
            },
            repositoryMode: health.mode,
            rulesVersion: cachedEntry.snapshot.rulesVersion,
            timestampUtc,
          };
        }

        return {
          status: "unavailable",
          checks: {
            engine: "up",
            repository: "down",
          },
          repositoryMode: health.mode,
          timestampUtc,
        };
      } catch {
        if (isLkgValidAt(nowMs) && cachedEntry !== null) {
          return {
            status: "degraded",
            checks: {
              engine: "up",
              repository: "down",
            },
            repositoryMode: fallbackMode,
            rulesVersion: cachedEntry.snapshot.rulesVersion,
            timestampUtc,
          };
        }

        return {
          status: "unavailable",
          checks: {
            engine: "up",
            repository: "down",
          },
          repositoryMode: fallbackMode,
          timestampUtc,
        };
      }
    },
  };
}

const defaultCalendarService = createCalendarService();

export function getCalendarMeta() {
  return defaultCalendarService.getCalendarMeta();
}

export function getDayInfoForToday() {
  return defaultCalendarService.getDayInfoForToday();
}

export function getDayInfoBySolar(solar: SolarDate) {
  return defaultCalendarService.getDayInfoBySolar(solar);
}

export function getDayViewBySolar(solar: SolarDate) {
  return defaultCalendarService.getDayViewBySolar(solar);
}

export function getMonthGridBySolar(year: number, month: number) {
  return defaultCalendarService.getMonthGridBySolar(year, month);
}

export function getYearOverviewByYear(year: number) {
  return defaultCalendarService.getYearOverviewByYear(year);
}

export function getHolidaysByYear(solarYear: number, query?: HolidaysYearQuery) {
  return defaultCalendarService.getHolidaysByYear(solarYear, query);
}

export function convertSolarToLunar(solar: SolarDate) {
  return defaultCalendarService.convertSolarToLunar(solar);
}

export function convertLunarToSolar(lunar: LunarDate) {
  return defaultCalendarService.convertLunarToSolar(lunar);
}

export function getLunarMonthOptions(lunarYear: number) {
  return defaultCalendarService.getLunarMonthOptions(lunarYear);
}

export function getCalendarHealthStatus() {
  return defaultCalendarService.getHealthStatus();
}

export function invalidateCalendarSnapshotCache() {
  defaultCalendarService.invalidateSnapshotCache();
}
