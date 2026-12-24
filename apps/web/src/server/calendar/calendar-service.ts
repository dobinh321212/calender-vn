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
  buildYearPath,
  createVietnamClockAdapter,
  getVietnamClockSnapshot,
  type ClockAdapter,
} from "@/lib/date";
import { computeNotableDayWindow, isNotableDayForSeo } from "@/lib/seo";
import { createRuleRepository, resolveRuleRepositoryMode } from "@/server/db/rule-repository";
import { logThrottledEvent } from "@/server/observability";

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

export interface MonthNavigationLinks {
  readonly prevMonth: { readonly year: number; readonly month: number } | null;
  readonly nextMonth: { readonly year: number; readonly month: number } | null;
  readonly yearPath: string;
}

export interface MonthViewDto {
  readonly grid: MonthGridDto;
  readonly todaySolar: SolarDate;
  readonly selectedDay: number;
  readonly selectedDayInfo: DayInfo;
  readonly selectedDayView: DayViewDto;
  readonly monthHolidays: readonly HolidayOccurrence[];
  readonly monthEvents: readonly HolidayOccurrence[];
  readonly navigation: MonthNavigationLinks;
  readonly meta: CalendarMetaDto;
}

export interface YearOverviewDto extends YearOverview {
  readonly todaySolar: SolarDate;
  readonly isCurrentYear: boolean;
}

export interface YearViewDto {
  readonly overview: YearOverviewDto;
  readonly vnToday: SolarDate;
  readonly supportedRange: SolarRange;
  readonly meta: CalendarMetaDto;
}

export interface HolidaysYearQuery {
  readonly category?: HolidayCategory;
  readonly includeMonthly?: boolean;
}

export interface HolidaysViewOptions {
  readonly category?: "all" | HolidayCategory;
  readonly includeMonthly?: boolean;
}

export interface HolidayCategoryCountsDto {
  readonly all: number;
  readonly "public-holiday": number;
  readonly commemoration: number;
  readonly tradition: number;
}

export interface HolidaysYearDto {
  readonly year: number;
  readonly occurrences: readonly HolidayOccurrence[];
  readonly hasOfficialOverridesForYear: boolean;
  readonly sources: readonly RuleSourceRecord[];
}

export interface HolidaysViewDto {
  readonly year: number;
  readonly items: readonly HolidayOccurrence[];
  readonly hasOfficialOverrides: boolean;
  readonly sources: readonly RuleSourceRecord[];
  readonly counts: HolidayCategoryCountsDto;
  readonly vnToday: SolarDate;
  readonly supportedRange: SolarRange;
  readonly meta: CalendarMetaDto;
}

export type UpcomingHolidayDto = HolidayOccurrence;

export interface UpcomingHolidaysOptions {
  readonly limit?: number;
  readonly includeMonthly?: boolean;
}

export interface HomeViewDto {
  readonly todaySolar: SolarDate;
  readonly nextVnMidnightUtcMs: number;
  readonly today: DayViewDto;
  readonly monthGrid: MonthGridDto;
  readonly upcomingHolidays: readonly UpcomingHolidayDto[];
  readonly meta: CalendarMetaDto;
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
  readonly reason?: "lkg-active";
  readonly checks: {
    readonly engine: "up" | "down";
    readonly repository: "up" | "down";
  };
  readonly repositoryMode: RuleRepositoryMode;
  readonly rulesVersion?: string;
  readonly timestampUtc: string;
}

export interface SitemapDatasetDto {
  readonly meta: CalendarMetaDto;
  readonly vnToday: SolarDate;
  readonly publishedAt?: string;
  readonly notableDayPaths: readonly string[];
}

export interface CalendarService {
  getCalendarMeta(): Promise<Result<ServiceResponse<CalendarMetaDto>>>;
  getDayInfoForToday(): Promise<Result<ServiceResponse<DayInfo>>>;
  getDayInfoBySolar(solar: SolarDate): Promise<Result<ServiceResponse<DayInfo>>>;
  getDayViewBySolar(solar: SolarDate): Promise<Result<ServiceResponse<DayViewDto>>>;
  getMonthGridBySolar(year: number, month: number): Promise<Result<ServiceResponse<MonthGridDto>>>;
  getMonthView(
    year: number,
    month: number,
    selectedDayInput?: number | null,
  ): Promise<Result<ServiceResponse<MonthViewDto>>>;
  getYearOverviewByYear(year: number): Promise<Result<ServiceResponse<YearOverviewDto>>>;
  getYearView(year: number): Promise<Result<ServiceResponse<YearViewDto>>>;
  getHolidaysByYear(
    solarYear: number,
    query?: HolidaysYearQuery,
  ): Promise<Result<ServiceResponse<HolidaysYearDto>>>;
  getHolidaysView(
    solarYear: number,
    options?: HolidaysViewOptions,
  ): Promise<Result<ServiceResponse<HolidaysViewDto>>>;
  getUpcomingHolidays(
    fromSolar?: SolarDate,
    options?: UpcomingHolidaysOptions,
  ): Promise<Result<ServiceResponse<readonly UpcomingHolidayDto[]>>>;
  getHomeView(now?: Date): Promise<Result<ServiceResponse<HomeViewDto>>>;
  convertSolarToLunar(
    solar: SolarDate,
  ): Promise<Result<ServiceResponse<SolarToLunarConversionDto>>>;
  convertSolarToLunarView(
    input: SolarDate,
  ): Promise<Result<ServiceResponse<SolarToLunarConversionDto>>>;
  convertLunarToSolar(
    lunar: LunarDate,
  ): Promise<Result<ServiceResponse<LunarToSolarConversionDto>>>;
  convertLunarToSolarView(
    input: LunarDate,
  ): Promise<Result<ServiceResponse<LunarToSolarConversionDto>>>;
  getLunarMonthOptions(lunarYear: number): Promise<Result<ServiceResponse<LunarMonthsDto>>>;
  getLunarMonthOptionsView(lunarYear: number): Promise<Result<ServiceResponse<LunarMonthsDto>>>;
  getSitemapDataset(): Promise<Result<ServiceResponse<SitemapDatasetDto>>>;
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

function buildCalendarMetaDto(
  snapshot: RuleSnapshot,
  engine: Readonly<CalendarEngine>,
): CalendarMetaDto {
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

  return {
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
}

function buildEnrichedMonthGridDto(grid: MonthGrid, vnToday: SolarDate): MonthGridDto {
  const enrichedWeeks = grid.weeks.map((week) =>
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
    year: grid.year,
    month: grid.month,
    weekStartsOn: grid.weekStartsOn,
    weeks: Object.freeze(enrichedWeeks),
    rulesVersion: grid.rulesVersion,
    todaySolar: vnToday,
  };
}

function resolveUpcomingHolidaysFromEngine(
  engine: Readonly<CalendarEngine>,
  fromSolar: SolarDate,
  options: UpcomingHolidaysOptions = {},
): Result<readonly UpcomingHolidayDto[]> {
  const rawLimit = options.limit ?? 5;
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(12, Math.floor(rawLimit))) : 5;
  const includeMonthly = options.includeMonthly ?? false;

  const isEligible = (occ: HolidayOccurrence): boolean =>
    includeMonthly || occ.significance !== "monthly-observance";

  const currentYearResult = engine.getHolidays(fromSolar.year);
  if (!currentYearResult.ok) {
    return currentYearResult;
  }

  const upcoming: HolidayOccurrence[] = currentYearResult.data.filter(
    (occ) => compareSolarDates(occ.solarDate, fromSolar) >= 0 && isEligible(occ),
  );

  if (upcoming.length < limit && fromSolar.year < engine.config.maxSolarYear) {
    const nextYearResult = engine.getHolidays(fromSolar.year + 1);
    if (!nextYearResult.ok) {
      return nextYearResult;
    }

    for (const occ of nextYearResult.data) {
      if (!isEligible(occ)) {
        continue;
      }
      upcoming.push(occ);
      if (upcoming.length >= limit) {
        break;
      }
    }
  }

  return {
    ok: true,
    data: Object.freeze(upcoming.slice(0, limit)),
  };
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
        logThrottledEvent(
          "calendar:lkg_fallback",
          {
            level: "warn",
            event: "calendar.repository.lkg_fallback",
            errorCode: "DATA_UNAVAILABLE",
            meta: {
              rulesVersion: cachedEntry.snapshot.rulesVersion,
            },
          },
          60_000,
          attemptMs,
        );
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
      logThrottledEvent(
        "calendar:data_unavailable",
        {
          level: "error",
          event: "calendar.repository.unavailable",
          errorCode: "DATA_UNAVAILABLE",
        },
        60_000,
        attemptMs,
      );
      return toDataUnavailableError();
    })();

    try {
      return await inFlightResolution;
    } finally {
      inFlightResolution = null;
    }
  };

  const service: CalendarService = {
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

      return {
        ok: true,
        data: {
          data: buildCalendarMetaDto(snapshot, engine),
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

      return {
        ok: true,
        data: {
          data: buildEnrichedMonthGridDto(gridResult.data, vnToday),
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async getMonthView(
      year: number,
      month: number,
      selectedDayInput?: number | null,
    ): Promise<Result<ServiceResponse<MonthViewDto>>> {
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
      const enrichedGrid = buildEnrichedMonthGridDto(gridResult.data, vnToday);
      const currentMonthCells = enrichedGrid.weeks.flat().filter((cell) => cell.isCurrentMonth);
      const daysInTargetMonth = currentMonthCells.length;

      let selectedDay: number;
      if (
        selectedDayInput !== undefined &&
        selectedDayInput !== null &&
        Number.isSafeInteger(selectedDayInput) &&
        selectedDayInput >= 1 &&
        selectedDayInput <= daysInTargetMonth
      ) {
        selectedDay = selectedDayInput;
      } else if (year === vnToday.year && month === vnToday.month) {
        selectedDay = vnToday.day;
      } else {
        selectedDay = 1;
      }

      const selectedSolar: SolarDate = { year, month, day: selectedDay };
      const selectedDayResult = engine.getDayInfo(selectedSolar);
      if (!selectedDayResult.ok) {
        return selectedDayResult;
      }

      const prevDayRes = addSolarDays(selectedDayResult.data.solar, -1, engine.config);
      const nextDayRes = addSolarDays(selectedDayResult.data.solar, 1, engine.config);

      const selectedDayInfo: DayInfo = Object.freeze({
        ...selectedDayResult.data,
        isToday: compareSolarDates(selectedDayResult.data.solar, vnToday) === 0,
      });

      const selectedDayView: DayViewDto = {
        dayInfo: selectedDayInfo,
        navigation: {
          prevDate: prevDayRes.ok ? prevDayRes.data : null,
          nextDate: nextDayRes.ok ? nextDayRes.data : null,
          monthPath: buildMonthPath(year, month),
        },
      };

      const monthHolidays = Object.freeze(currentMonthCells.flatMap((cell) => cell.holidays));

      const prevMonth =
        year > engine.config.minSolarYear || month > 1
          ? month === 1
            ? { year: year - 1, month: 12 }
            : { year, month: month - 1 }
          : null;
      const nextMonth =
        year < engine.config.maxSolarYear || month < 12
          ? month === 12
            ? { year: year + 1, month: 1 }
            : { year, month: month + 1 }
          : null;

      return {
        ok: true,
        data: {
          data: {
            grid: enrichedGrid,
            todaySolar: vnToday,
            selectedDay,
            selectedDayInfo,
            selectedDayView,
            monthHolidays,
            monthEvents: monthHolidays,
            navigation: {
              prevMonth,
              nextMonth,
              yearPath: buildYearPath(year),
            },
            meta: buildCalendarMetaDto(snapshot, engine),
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

    async getYearView(year: number): Promise<Result<ServiceResponse<YearViewDto>>> {
      const overviewRes = await service.getYearOverviewByYear(year);
      if (!overviewRes.ok) {
        return overviewRes;
      }

      const metaRes = await service.getCalendarMeta();
      if (!metaRes.ok) {
        return metaRes;
      }

      const overview = overviewRes.data.data;
      const meta = metaRes.data.data;

      return {
        ok: true,
        data: {
          data: {
            overview,
            vnToday: overview.todaySolar,
            supportedRange: meta.supportedSolarRange,
            meta,
          },
          meta: overviewRes.data.meta,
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

    async getHolidaysView(
      solarYear: number,
      options: HolidaysViewOptions = {},
    ): Promise<Result<ServiceResponse<HolidaysViewDto>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const holidaysResult = engine.getHolidays(solarYear);
      if (!holidaysResult.ok) {
        return holidaysResult;
      }

      const overridesResult = hasOfficialOverridesForYear(solarYear, snapshot, engine.config);
      if (!overridesResult.ok) {
        return overridesResult;
      }

      const includeMonthly = options.includeMonthly ?? false;
      const baseItems = holidaysResult.data.filter(
        (occ) => includeMonthly || occ.significance !== "monthly-observance",
      );

      let publicHolidayCount = 0;
      let commemorationCount = 0;
      let traditionCount = 0;
      for (const occ of baseItems) {
        if (occ.category === "public-holiday") {
          publicHolidayCount += 1;
        } else if (occ.category === "commemoration") {
          commemorationCount += 1;
        } else if (occ.category === "tradition") {
          traditionCount += 1;
        }
      }

      const categoryFilter = options.category ?? "all";
      const items =
        categoryFilter === "all"
          ? baseItems
          : baseItems.filter((occ) => occ.category === categoryFilter);

      const meta = buildCalendarMetaDto(snapshot, engine);
      const vnToday = clock.getTodaySolar();

      return {
        ok: true,
        data: {
          data: {
            year: solarYear,
            items: Object.freeze(items),
            hasOfficialOverrides: overridesResult.data,
            sources: meta.sources,
            counts: {
              all: baseItems.length,
              "public-holiday": publicHolidayCount,
              commemoration: commemorationCount,
              tradition: traditionCount,
            },
            vnToday,
            supportedRange: meta.supportedSolarRange,
            meta,
          },
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async getUpcomingHolidays(
      fromSolar?: SolarDate,
      options?: UpcomingHolidaysOptions,
    ): Promise<Result<ServiceResponse<readonly UpcomingHolidayDto[]>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const anchorDate = fromSolar ?? clock.getTodaySolar();
      const upcomingResult = resolveUpcomingHolidaysFromEngine(engine, anchorDate, options);
      if (!upcomingResult.ok) {
        return upcomingResult;
      }

      return {
        ok: true,
        data: {
          data: upcomingResult.data,
          meta: buildServiceMeta(snapshot, engine, degraded),
        },
      };
    },

    async getHomeView(now?: Date): Promise<Result<ServiceResponse<HomeViewDto>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const clockSnapshot = now ? getVietnamClockSnapshot(now) : clock.getClockSnapshot();
      const vnToday = clockSnapshot.solar;

      const dayResult = engine.getDayInfo(vnToday);
      if (!dayResult.ok) {
        return dayResult;
      }

      const gridResult = engine.getMonthGrid(vnToday.year, vnToday.month);
      if (!gridResult.ok) {
        return gridResult;
      }

      const upcomingResult = resolveUpcomingHolidaysFromEngine(engine, vnToday, {
        limit: 5,
        includeMonthly: false,
      });
      if (!upcomingResult.ok) {
        return upcomingResult;
      }

      const prevRes = addSolarDays(dayResult.data.solar, -1, engine.config);
      const nextRes = addSolarDays(dayResult.data.solar, 1, engine.config);

      const homeView: HomeViewDto = {
        todaySolar: vnToday,
        nextVnMidnightUtcMs: clockSnapshot.nextMidnightUtcMs,
        today: {
          dayInfo: Object.freeze({
            ...dayResult.data,
            isToday: true,
          }),
          navigation: {
            prevDate: prevRes.ok ? prevRes.data : null,
            nextDate: nextRes.ok ? nextRes.data : null,
            monthPath: buildMonthPath(dayResult.data.solar.year, dayResult.data.solar.month),
          },
        },
        monthGrid: buildEnrichedMonthGridDto(gridResult.data, vnToday),
        upcomingHolidays: upcomingResult.data,
        meta: buildCalendarMetaDto(snapshot, engine),
      };

      return {
        ok: true,
        data: {
          data: homeView,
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

    async convertSolarToLunarView(
      input: SolarDate,
    ): Promise<Result<ServiceResponse<SolarToLunarConversionDto>>> {
      return service.convertSolarToLunar(input);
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

    async convertLunarToSolarView(
      input: LunarDate,
    ): Promise<Result<ServiceResponse<LunarToSolarConversionDto>>> {
      return service.convertLunarToSolar(input);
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

    async getLunarMonthOptionsView(
      lunarYear: number,
    ): Promise<Result<ServiceResponse<LunarMonthsDto>>> {
      return service.getLunarMonthOptions(lunarYear);
    },

    async getSitemapDataset(): Promise<Result<ServiceResponse<SitemapDatasetDto>>> {
      const ctx = await resolveEngineContext();
      if (!ctx.ok) {
        return ctx;
      }

      const { snapshot, engine, degraded } = ctx.data;
      const meta = buildCalendarMetaDto(snapshot, engine);
      const vnToday = clock.getTodaySolar();
      const notableYears = computeNotableDayWindow(vnToday.year, meta.verifiedSolarRange);
      const pathSet = new Set<string>();

      for (const year of notableYears) {
        const holidaysRes = engine.getHolidays(year);
        if (!holidaysRes.ok) {
          continue;
        }
        for (const occ of holidaysRes.data) {
          if (isNotableDayForSeo([occ])) {
            pathSet.add(buildDayPath(occ.solarDate));
          }
        }
      }

      const notableDayPaths = Object.freeze(Array.from(pathSet).sort());

      return {
        ok: true,
        data: {
          data: {
            meta,
            vnToday,
            ...(snapshot.publishedAt ? { publishedAt: snapshot.publishedAt } : {}),
            notableDayPaths,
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
            reason: "lkg-active",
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
            reason: "lkg-active",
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

  return service;
}

const globalForCalendarService = globalThis as unknown as {
  __lichVietDefaultCalendarService?: CalendarService;
};

function getDefaultCalendarService(): CalendarService {
  if (!globalForCalendarService.__lichVietDefaultCalendarService) {
    globalForCalendarService.__lichVietDefaultCalendarService = createCalendarService();
  }
  return globalForCalendarService.__lichVietDefaultCalendarService;
}

export function getCalendarMeta() {
  return getDefaultCalendarService().getCalendarMeta();
}

export function getDayInfoForToday() {
  return getDefaultCalendarService().getDayInfoForToday();
}

export function getDayInfoBySolar(solar: SolarDate) {
  return getDefaultCalendarService().getDayInfoBySolar(solar);
}

export function getDayViewBySolar(solar: SolarDate) {
  return getDefaultCalendarService().getDayViewBySolar(solar);
}

export function getMonthGridBySolar(year: number, month: number) {
  return getDefaultCalendarService().getMonthGridBySolar(year, month);
}

export function getMonthView(year: number, month: number, selectedDayInput?: number | null) {
  return getDefaultCalendarService().getMonthView(year, month, selectedDayInput);
}

export function getYearOverviewByYear(year: number) {
  return getDefaultCalendarService().getYearOverviewByYear(year);
}

export function getYearView(year: number) {
  return getDefaultCalendarService().getYearView(year);
}

export function getHolidaysByYear(solarYear: number, query?: HolidaysYearQuery) {
  return getDefaultCalendarService().getHolidaysByYear(solarYear, query);
}

export function getHolidaysView(solarYear: number, options?: HolidaysViewOptions) {
  return getDefaultCalendarService().getHolidaysView(solarYear, options);
}

export function getUpcomingHolidays(fromSolar?: SolarDate, options?: UpcomingHolidaysOptions) {
  return getDefaultCalendarService().getUpcomingHolidays(fromSolar, options);
}

export function getHomeView(now?: Date) {
  return getDefaultCalendarService().getHomeView(now);
}

export function convertSolarToLunar(solar: SolarDate) {
  return getDefaultCalendarService().convertSolarToLunar(solar);
}

export function convertSolarToLunarView(input: SolarDate) {
  return getDefaultCalendarService().convertSolarToLunarView(input);
}

export function convertLunarToSolar(lunar: LunarDate) {
  return getDefaultCalendarService().convertLunarToSolar(lunar);
}

export function convertLunarToSolarView(input: LunarDate) {
  return getDefaultCalendarService().convertLunarToSolarView(input);
}

export function getLunarMonthOptions(lunarYear: number) {
  return getDefaultCalendarService().getLunarMonthOptions(lunarYear);
}

export function getLunarMonthOptionsView(lunarYear: number) {
  return getDefaultCalendarService().getLunarMonthOptionsView(lunarYear);
}

export function getSitemapDataset() {
  return getDefaultCalendarService().getSitemapDataset();
}

export function getCalendarHealthStatus() {
  return getDefaultCalendarService().getHealthStatus();
}

export function invalidateCalendarSnapshotCache() {
  getDefaultCalendarService().invalidateSnapshotCache();
}
