"use client";

import Link from "next/link";
import { AlertTriangle, CalendarDays } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DateNavigator } from "@/components/calendar/DateNavigator";
import { MonthGrid } from "@/components/calendar/grid";
import {
  formatSolarDateIso,
  type DayInfoDto,
  type MonthCellDto,
  type MonthViewDto,
  type SolarDateDto,
} from "@/lib/calendar";
import { buildMonthPath, type DateNavigationTarget } from "@/lib/date";
import { EventsInMonthCard } from "./EventsInMonthCard";
import { SelectedDayDetailPanel } from "./SelectedDayDetailPanel";

export interface MonthPageClientProps {
  readonly monthView: MonthViewDto;
  readonly invalidDayQuery?: boolean;
}

interface DayApiPayload {
  readonly data?: DayInfoDto;
  readonly error?: {
    readonly message?: string;
  };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function getDayCacheKey(rulesVersion: string, solar: SolarDateDto): string {
  return `${rulesVersion}:${formatSolarDateIso(solar)}`;
}

function isValidDayInfoPayload(
  candidate: unknown,
  expectedSolar: SolarDateDto,
): candidate is DayInfoDto {
  if (!candidate || typeof candidate !== "object") {
    return false;
  }

  const info = candidate as Partial<DayInfoDto>;
  return (
    Boolean(info.solar) &&
    info.solar?.year === expectedSolar.year &&
    info.solar?.month === expectedSolar.month &&
    info.solar?.day === expectedSolar.day &&
    Boolean(info.lunar) &&
    typeof info.weekday === "number" &&
    Array.isArray(info.holidays) &&
    typeof info.rulesVersion === "string"
  );
}

function buildPreliminaryDayInfo(cell: MonthCellDto, rulesVersion: string): DayInfoDto {
  return {
    solar: cell.solar,
    lunar: cell.lunar ?? {
      year: cell.solar.year,
      month: cell.solar.month,
      day: 1,
      isLeapMonth: false,
    },
    weekday: cell.weekday,
    isToday: cell.isToday,
    canChi: {
      status: "unavailable",
      reason: "Thông tin Can Chi đang được tải cho ngày đã chọn.",
    },
    solarTerm: {
      status: "unavailable",
      reason: "Thông tin Tiết khí đang được tải cho ngày đã chọn.",
    },
    auspiciousHours: {
      status: "unavailable",
      reason: "Thông tin Giờ Hoàng đạo đang được tải cho ngày đã chọn.",
    },
    holidays: cell.holidays,
    rulesVersion,
  };
}

/**
 * Interactive client controller for `SCR-03` (`/lich-thang/YYYY/MM`):
 * - Coordinates `DateNavigator mode="month"`, `MonthGrid` (7×6),
 *   `SelectedDayDetailPanel`, and `EventsInMonthCard`.
 * - Updates `?day=DD` via `window.history.replaceState` without polluting
 *   history or scrolling, while fetching `/api/v1/calendar/days/YYYY-MM-DD`
 *   with `AbortController`, monotonic `requestId`, session `Map` cache,
 *   loading `aria-busy`, and error retry fallback.
 */
export function MonthPageClient({ monthView, invalidDayQuery = false }: MonthPageClientProps) {
  const router = useRouter();
  const { grid, todaySolar, navigation, meta } = monthView;

  const [selectedDay, setSelectedDay] = useState<number>(monthView.selectedDay);
  const [selectedDayInfo, setSelectedDayInfo] = useState<DayInfoDto>(monthView.selectedDayInfo);
  const [isPanelLoading, setIsPanelLoading] = useState<boolean>(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [showInvalidDayBanner, setShowInvalidDayBanner] = useState<boolean>(invalidDayQuery);

  const dayCacheRef = useRef<Map<string, DayInfoDto>>(new Map());
  const abortRef = useRef<AbortController | null>(null);
  const latestRequestIdRef = useRef<number>(0);

  useEffect(() => {
    const initialKey = getDayCacheKey(grid.rulesVersion, monthView.selectedDayInfo.solar);
    dayCacheRef.current.set(initialKey, monthView.selectedDayInfo);
    abortRef.current?.abort();
    setSelectedDay(monthView.selectedDay);
    setSelectedDayInfo(monthView.selectedDayInfo);
    setIsPanelLoading(false);
    setPanelError(null);
    setShowInvalidDayBanner(invalidDayQuery);
  }, [grid.rulesVersion, invalidDayQuery, monthView.selectedDay, monthView.selectedDayInfo]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const selectedSolar = useMemo<SolarDateDto>(
    () => ({ year: grid.year, month: grid.month, day: selectedDay }),
    [grid.month, grid.year, selectedDay],
  );

  const loadDayInfo = useCallback(
    async (targetSolar: SolarDateDto, forceRefresh = false) => {
      const cacheKey = getDayCacheKey(grid.rulesVersion, targetSolar);
      if (!forceRefresh) {
        const cached = dayCacheRef.current.get(cacheKey);
        if (cached) {
          abortRef.current?.abort();
          setSelectedDayInfo(cached);
          setIsPanelLoading(false);
          setPanelError(null);
          return;
        }
      }

      const requestId = ++latestRequestIdRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsPanelLoading(true);
      setPanelError(null);

      try {
        const isoDate = formatSolarDateIso(targetSolar);
        const response = await fetch(`/api/v1/calendar/days/${isoDate}`, {
          method: "GET",
          signal: controller.signal,
          headers: {
            Accept: "application/json",
          },
        });

        let payload: DayApiPayload | null = null;
        try {
          payload = (await response.json()) as DayApiPayload;
        } catch {
          payload = null;
        }

        if (controller.signal.aborted || requestId !== latestRequestIdRef.current) {
          return;
        }

        if (!response.ok || !payload?.data || !isValidDayInfoPayload(payload.data, targetSolar)) {
          throw new Error(
            payload?.error?.message ?? "Không thể tải đầy đủ thông tin chi tiết. Vui lòng thử lại.",
          );
        }

        dayCacheRef.current.set(cacheKey, payload.data);
        setSelectedDayInfo(payload.data);
        setPanelError(null);
      } catch (err) {
        if (
          controller.signal.aborted ||
          requestId !== latestRequestIdRef.current ||
          (err instanceof DOMException && err.name === "AbortError")
        ) {
          return;
        }
        setPanelError("Không thể tải đầy đủ thông tin chi tiết. Vui lòng thử lại.");
      } finally {
        if (!controller.signal.aborted && requestId === latestRequestIdRef.current) {
          setIsPanelLoading(false);
        }
      }
    },
    [grid.rulesVersion],
  );

  const selectCurrentMonthCell = useCallback(
    (cell: MonthCellDto) => {
      if (!cell.isCurrentMonth || cell.isBoundaryDisabled || cell.lunar === null) {
        return;
      }

      setShowInvalidDayBanner(false);
      setSelectedDay(cell.solar.day);

      if (typeof window !== "undefined") {
        const nextUrl = buildMonthPath(cell.solar.year, cell.solar.month, cell.solar.day);
        window.history.replaceState(window.history.state, "", nextUrl);
      }

      const cacheKey = getDayCacheKey(grid.rulesVersion, cell.solar);
      const cached = dayCacheRef.current.get(cacheKey);
      if (cached) {
        abortRef.current?.abort();
        setSelectedDayInfo(cached);
        setIsPanelLoading(false);
        setPanelError(null);
        return;
      }

      setSelectedDayInfo(buildPreliminaryDayInfo(cell, grid.rulesVersion));
      void loadDayInfo(cell.solar);
    },
    [grid.rulesVersion, loadDayInfo],
  );

  const handleSelectDayNumber = useCallback(
    (day: number) => {
      const targetCell = grid.weeks
        .flat()
        .find((cell) => cell.isCurrentMonth && cell.solar.day === day);
      if (targetCell) {
        selectCurrentMonthCell(targetCell);
      }
    },
    [grid.weeks, selectCurrentMonthCell],
  );

  const handleDateNavigate = useCallback(
    (target: DateNavigationTarget) => {
      if (target.mode === "month" && target.year === grid.year && target.month === grid.month) {
        // Clicking "Hôm nay" while already on current Vietnam month restores todaySolar.day
        handleSelectDayNumber(todaySolar.day);
        return;
      }
      router.push(target.href);
    },
    [grid.month, grid.year, handleSelectDayNumber, router, todaySolar.day],
  );

  const handleRequestMonthChange = useCallback(
    (direction: "prev" | "next") => {
      const target = direction === "prev" ? navigation.prevMonth : navigation.nextMonth;
      if (!target) {
        return;
      }
      router.push(buildMonthPath(target.year, target.month));
    },
    [navigation.nextMonth, navigation.prevMonth, router],
  );

  const prevHref = navigation.prevMonth
    ? buildMonthPath(navigation.prevMonth.year, navigation.prevMonth.month)
    : null;
  const nextHref = navigation.nextMonth
    ? buildMonthPath(navigation.nextMonth.year, navigation.nextMonth.month)
    : null;
  const todayHref = buildMonthPath(todaySolar.year, todaySolar.month, todaySolar.day);

  return (
    <div
      className="lv-month-page"
      data-lv-screen="SCR-03"
      data-lv-month-iso={`${grid.year}-${pad2(grid.month)}`}
    >
      {showInvalidDayBanner ? (
        <div
          className="lv-status-banner lv-status-banner--warning"
          role="status"
          data-lv-month-banner="invalid-day-query"
        >
          <AlertTriangle
            size={18}
            strokeWidth={2}
            aria-hidden="true"
            className="lv-status-banner__icon"
          />
          <p className="lv-status-banner__text">
            Ngày trên liên kết không tồn tại trong tháng này; đang hiển thị ngày mặc định.
          </p>
        </div>
      ) : null}

      <DateNavigator
        mode="month"
        vnToday={todaySolar}
        year={grid.year}
        month={grid.month}
        supportedRange={meta.supportedSolarRange}
        prevHref={prevHref}
        nextHref={nextHref}
        todayHref={todayHref}
        onNavigate={handleDateNavigate}
        ariaLabel="Điều hướng tháng dương lịch"
        className="lv-month-page__nav"
      />

      <div className="lv-month-layout">
        <section className="lv-month-card" aria-labelledby="lv-month-heading">
          <header className="lv-month-card__header">
            <h1 id="lv-month-heading" className="lv-month-card__heading lv-tabular">
              <CalendarDays
                size={22}
                strokeWidth={2}
                aria-hidden="true"
                className="lv-month-card__icon"
              />
              <span>
                Lịch tháng {pad2(grid.month)} năm {grid.year}
              </span>
            </h1>

            <Link href={navigation.yearPath} className="lv-month-card__year-link">
              Lịch năm {grid.year}
            </Link>
          </header>

          <MonthGrid
            grid={grid}
            selectedDate={selectedSolar}
            todaySolar={todaySolar}
            headingId="lv-month-heading"
            showLegend
            onSelectCell={selectCurrentMonthCell}
            onRequestMonthChange={handleRequestMonthChange}
          />
        </section>

        <div className="lv-month-layout__panel">
          <SelectedDayDetailPanel
            dayInfo={selectedDayInfo}
            isLoading={isPanelLoading}
            error={panelError}
            onRetry={() => void loadDayInfo(selectedSolar, true)}
          />
        </div>
      </div>

      <EventsInMonthCard
        year={grid.year}
        month={grid.month}
        events={monthView.monthHolidays}
        selectedDay={selectedDay}
        onSelectDay={handleSelectDayNumber}
      />
    </div>
  );
}
