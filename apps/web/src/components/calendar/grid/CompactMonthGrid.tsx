"use client";

import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  sameSolarDateDto,
  type MonthCellDto,
  type MonthGridDto,
  type SolarDateDto,
} from "@/lib/calendar";
import {
  buildDayPath,
  buildMonthPath,
  DEFAULT_SOLAR_YEAR_BOUNDS,
  shiftSolarMonth,
  type SolarYearBounds,
} from "@/lib/date";
import { CalendarCell } from "./CalendarCell";
import { CalendarLegend } from "./CalendarLegend";
import {
  getNextGridFocusIndex,
  GRID_WEEKDAY_HEADERS,
  resolveInitialGridFocusIndex,
} from "./grid-keyboard";

export interface CompactMonthGridProps {
  readonly initialGrid: MonthGridDto;
  readonly todaySolar?: SolarDateDto | null;
  readonly supportedRange?: SolarYearBounds;
  readonly fetchMonthGrid?: (
    year: number,
    month: number,
    signal: AbortSignal,
  ) => Promise<MonthGridDto>;
  readonly onSelectCell?: (cell: MonthCellDto) => void;
  readonly className?: string;
}

function getMonthCacheKey(year: number, month: number, rulesVersion: string): string {
  return `${rulesVersion}:${year}-${String(month).padStart(2, "0")}`;
}

/**
 * Compact 7-column month grid variant for `SCR-01` Trang chủ (`/`).
 *
 * - Keeps month navigation (`‹` / `Tháng M năm YYYY` / `›` / `Về tháng này`) isolated
 *   from `DayHero`'s day navigation and URL `/`.
 * - Renders solar + lunar cell numbers, holiday markers, and non-JS `<Link>` to `/lich-ngay/YYYY-MM-DD`.
 */
export function CompactMonthGrid({
  initialGrid,
  todaySolar,
  supportedRange = DEFAULT_SOLAR_YEAR_BOUNDS,
  fetchMonthGrid,
  onSelectCell,
  className,
}: CompactMonthGridProps) {
  const resolvedToday = todaySolar ?? initialGrid.todaySolar ?? null;

  const [activeGrid, setActiveGrid] = useState<MonthGridDto>(initialGrid);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pendingTarget, setPendingTarget] = useState<{ year: number; month: number } | null>(null);

  const cacheRef = useRef<Map<string, MonthGridDto>>(new Map());
  const abortRef = useRef<AbortController | null>(null);
  const cellRefs = useRef<Array<HTMLElement | null>>([]);

  useEffect(() => {
    const key = getMonthCacheKey(initialGrid.year, initialGrid.month, initialGrid.rulesVersion);
    cacheRef.current.set(key, initialGrid);
    setActiveGrid(initialGrid);
    setLoadError(null);
    setIsLoading(false);
  }, [initialGrid]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const flatCells = useMemo(() => activeGrid.weeks.flat(), [activeGrid.weeks]);
  const initialFocusIndex = useMemo(
    () => resolveInitialGridFocusIndex(flatCells, null, resolvedToday),
    [flatCells, resolvedToday],
  );
  const [focusedIndex, setFocusedIndex] = useState<number>(initialFocusIndex);

  useEffect(() => {
    setFocusedIndex(initialFocusIndex);
  }, [initialFocusIndex]);

  const loadTargetMonth = useCallback(
    async (targetYear: number, targetMonth: number) => {
      const cacheKey = getMonthCacheKey(targetYear, targetMonth, activeGrid.rulesVersion);
      const cached = cacheRef.current.get(cacheKey);
      if (cached) {
        abortRef.current?.abort();
        setActiveGrid(cached);
        setLoadError(null);
        setIsLoading(false);
        setPendingTarget(null);
        return;
      }

      if (!fetchMonthGrid) {
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setLoadError(null);
      setPendingTarget({ year: targetYear, month: targetMonth });

      try {
        const nextGrid = await fetchMonthGrid(targetYear, targetMonth, controller.signal);
        if (controller.signal.aborted) {
          return;
        }
        const nextKey = getMonthCacheKey(nextGrid.year, nextGrid.month, nextGrid.rulesVersion);
        cacheRef.current.set(nextKey, nextGrid);
        setActiveGrid(nextGrid);
        setPendingTarget(null);
      } catch (_error) {
        if (controller.signal.aborted) {
          return;
        }
        setLoadError("Không thể tải lưới tháng. Vui lòng thử lại.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [activeGrid.rulesVersion, fetchMonthGrid],
  );

  const prevMonth = shiftSolarMonth(activeGrid.year, activeGrid.month, -1, supportedRange);
  const nextMonth = shiftSolarMonth(activeGrid.year, activeGrid.month, 1, supportedRange);
  const canNavigateClient = Boolean(fetchMonthGrid);

  const isViewingHomeMonth =
    activeGrid.year === initialGrid.year && activeGrid.month === initialGrid.month;

  const monthViewPath = buildMonthPath(activeGrid.year, activeGrid.month);

  const handleCellKeyDown = (cellIndex: number, event: KeyboardEvent<HTMLElement>) => {
    const nav = getNextGridFocusIndex(flatCells, cellIndex, event.key, 7);
    if (!nav.handled) {
      return;
    }

    event.preventDefault();

    if (nav.boundaryAction === "prev-month" && prevMonth && canNavigateClient) {
      void loadTargetMonth(prevMonth.year, prevMonth.month);
      return;
    }
    if (nav.boundaryAction === "next-month" && nextMonth && canNavigateClient) {
      void loadTargetMonth(nextMonth.year, nextMonth.month);
      return;
    }

    if (nav.nextIndex !== cellIndex && nav.nextIndex >= 0) {
      setFocusedIndex(nav.nextIndex);
      cellRefs.current[nav.nextIndex]?.focus();
    }
  };

  const classes = ["lv-compact-grid", className ?? ""].filter(Boolean).join(" ");
  const headingId = "lv-compact-month-heading";

  return (
    <section className={classes} aria-labelledby={headingId} data-lv-compact-grid="true">
      <div className="lv-compact-grid__header">
        <div className="lv-compact-grid__nav">
          {prevMonth === null ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              aria-label="Tháng trước"
              className="lv-compact-grid__nav-btn lv-compact-grid__nav-btn--disabled"
            >
              <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : canNavigateClient ? (
            <button
              type="button"
              disabled={isLoading}
              aria-label="Tháng trước"
              className="lv-compact-grid__nav-btn"
              onClick={() => void loadTargetMonth(prevMonth.year, prevMonth.month)}
            >
              <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : (
            <Link
              href={buildMonthPath(prevMonth.year, prevMonth.month)}
              aria-label="Tháng trước"
              className="lv-compact-grid__nav-btn"
            >
              <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
            </Link>
          )}

          <h2 id={headingId} className="lv-compact-grid__title lv-tabular">
            Tháng {activeGrid.month} năm {activeGrid.year}
          </h2>

          {nextMonth === null ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              aria-label="Tháng sau"
              className="lv-compact-grid__nav-btn lv-compact-grid__nav-btn--disabled"
            >
              <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : canNavigateClient ? (
            <button
              type="button"
              disabled={isLoading}
              aria-label="Tháng sau"
              className="lv-compact-grid__nav-btn"
              onClick={() => void loadTargetMonth(nextMonth.year, nextMonth.month)}
            >
              <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : (
            <Link
              href={buildMonthPath(nextMonth.year, nextMonth.month)}
              aria-label="Tháng sau"
              className="lv-compact-grid__nav-btn"
            >
              <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
            </Link>
          )}
        </div>

        {!isViewingHomeMonth ? (
          <button
            type="button"
            className="lv-compact-grid__reset-btn"
            onClick={() => {
              abortRef.current?.abort();
              setActiveGrid(initialGrid);
              setLoadError(null);
              setIsLoading(false);
              setPendingTarget(null);
            }}
          >
            <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
            <span>Về tháng này</span>
          </button>
        ) : null}
      </div>

      {loadError ? (
        <div className="lv-compact-grid__error" role="alert">
          <p className="lv-compact-grid__error-text">{loadError}</p>
          <div className="lv-compact-grid__error-actions">
            {pendingTarget ? (
              <button
                type="button"
                className="lv-btn lv-btn--secondary"
                onClick={() => void loadTargetMonth(pendingTarget.year, pendingTarget.month)}
              >
                Thử lại
              </button>
            ) : null}
            {pendingTarget ? (
              <Link
                href={buildMonthPath(pendingTarget.year, pendingTarget.month)}
                className="lv-btn lv-btn--soft"
              >
                Mở tháng {pendingTarget.month}/{pendingTarget.year}
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      <div
        role="grid"
        className={`lv-grid lv-grid--compact${isLoading ? " lv-grid--loading" : ""}`}
        aria-labelledby={headingId}
        aria-busy={isLoading ? "true" : undefined}
        aria-colcount={7}
        aria-rowcount={activeGrid.weeks.length}
      >
        <div role="row" className="lv-grid__weekdays">
          {GRID_WEEKDAY_HEADERS.map((col) => (
            <div
              key={col.weekday}
              role="columnheader"
              aria-label={col.fullLabel}
              className={`lv-grid__weekday${col.isWeekend ? " lv-grid__weekday--weekend" : ""}`}
            >
              <abbr title={col.fullLabel} className="lv-grid__weekday-abbr">
                {col.shortLabel}
              </abbr>
            </div>
          ))}
        </div>

        <div role="rowgroup" className="lv-grid__weeks">
          {activeGrid.weeks.map((week, weekIndex) => (
            <div key={weekIndex} role="row" className="lv-grid__week">
              {week.map((cell, dayOffset) => {
                const cellIndex = weekIndex * 7 + dayOffset;
                const isToday = Boolean(
                  cell.isToday || (resolvedToday && sameSolarDateDto(cell.solar, resolvedToday)),
                );
                const isDisabled =
                  cell.isBoundaryDisabled || !cell.isInSupportedRange || cell.lunar === null;

                return (
                  <CalendarCell
                    key={`${cell.solar.year}-${cell.solar.month}-${cell.solar.day}`}
                    cell={cell}
                    variant="compact"
                    isToday={isToday}
                    tabIndex={!isDisabled && cellIndex === focusedIndex ? 0 : -1}
                    href={isDisabled ? undefined : buildDayPath(cell.solar)}
                    onSelectCell={onSelectCell}
                    onKeyDown={(event) => handleCellKeyDown(cellIndex, event)}
                    cellRef={(el) => {
                      cellRefs.current[cellIndex] = el;
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="lv-compact-grid__footer">
        <CalendarLegend variant="compact" />
        <Link href={monthViewPath} className="lv-btn lv-btn--secondary lv-compact-grid__cta">
          <span>Xem lịch tháng</span>
          <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
