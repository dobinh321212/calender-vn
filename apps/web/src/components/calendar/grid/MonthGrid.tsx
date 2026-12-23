"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  sameSolarDateDto,
  type MonthCellDto,
  type MonthGridDto,
  type SolarDateDto,
} from "@/lib/calendar";
import { buildMonthPath } from "@/lib/date";
import { CalendarCell } from "./CalendarCell";
import { CalendarLegend } from "./CalendarLegend";
import {
  getNextGridFocusIndex,
  GRID_WEEKDAY_HEADERS,
  resolveInitialGridFocusIndex,
} from "./grid-keyboard";

export interface MonthGridProps {
  readonly grid: MonthGridDto;
  readonly selectedDate?: SolarDateDto | null;
  readonly todaySolar?: SolarDateDto | null;
  readonly headingId?: string;
  readonly ariaLabel?: string;
  readonly showLegend?: boolean;
  readonly buildCellHref?: (cell: MonthCellDto) => string;
  readonly onSelectCell?: (cell: MonthCellDto) => void;
  readonly onRequestMonthChange?: (direction: "prev" | "next") => void;
  readonly className?: string;
}

function defaultMonthCellHref(cell: MonthCellDto): string {
  const basePath = buildMonthPath(cell.solar.year, cell.solar.month);
  const dd = String(cell.solar.day).padStart(2, "0");
  return `${basePath}?day=${dd}`;
}

/**
 * Full 7×6 (`42` cells) interactive month grid for `SCR-03` (`/lich-thang/YYYY/MM`).
 *
 * - Columns: `T2`..`CN` (Monday first; ONLY `CN` styled with `--lv-color-weekend`).
 * - Roving `tabIndex`: exactly one focusable cell holds `tabIndex={0}`.
 * - Keyboard navigation: Arrow keys, Home/End, PageUp/PageDown, Enter/Space.
 * - Non-JS SSR ready: valid cells render real `<Link href>` elements.
 */
export function MonthGrid({
  grid,
  selectedDate,
  todaySolar,
  headingId,
  ariaLabel,
  showLegend = true,
  buildCellHref = defaultMonthCellHref,
  onSelectCell,
  onRequestMonthChange,
  className,
}: MonthGridProps) {
  const resolvedToday = todaySolar ?? grid.todaySolar ?? null;
  const flatCells = useMemo(() => grid.weeks.flat(), [grid.weeks]);
  const cellRefs = useRef<Array<HTMLElement | null>>([]);

  const initialFocusIndex = useMemo(
    () => resolveInitialGridFocusIndex(flatCells, selectedDate, resolvedToday),
    [flatCells, selectedDate, resolvedToday],
  );

  const [focusedIndex, setFocusedIndex] = useState<number>(initialFocusIndex);

  useEffect(() => {
    setFocusedIndex(initialFocusIndex);
  }, [initialFocusIndex]);

  const handleCellKeyDown = (
    cellIndex: number,
    event: KeyboardEvent<HTMLElement>,
    cell: MonthCellDto,
  ) => {
    if (event.key === " " || event.key === "Enter") {
      if (cell.isCurrentMonth && onSelectCell) {
        event.preventDefault();
        setFocusedIndex(cellIndex);
        onSelectCell(cell);
      }
      return;
    }

    const nav = getNextGridFocusIndex(flatCells, cellIndex, event.key, 7);
    if (!nav.handled) {
      return;
    }

    event.preventDefault();

    if (nav.boundaryAction && onRequestMonthChange) {
      onRequestMonthChange(nav.boundaryAction === "prev-month" ? "prev" : "next");
      return;
    }

    if (nav.nextIndex !== cellIndex && nav.nextIndex >= 0) {
      setFocusedIndex(nav.nextIndex);
      cellRefs.current[nav.nextIndex]?.focus();
    }
  };

  const handleSelect = (cellIndex: number, cell: MonthCellDto) => {
    setFocusedIndex(cellIndex);
    onSelectCell?.(cell);
  };

  const classes = ["lv-month-grid", className ?? ""].filter(Boolean).join(" ");
  const gridAriaLabel = headingId
    ? undefined
    : (ariaLabel ?? `Lưới lịch tháng ${grid.month} năm ${grid.year}`);

  return (
    <div
      className={classes}
      data-lv-month-grid={`${grid.year}-${String(grid.month).padStart(2, "0")}`}
    >
      <div
        role="grid"
        className="lv-grid"
        aria-labelledby={headingId}
        aria-label={gridAriaLabel}
        aria-colcount={7}
        aria-rowcount={grid.weeks.length}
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
          {grid.weeks.map((week, weekIndex) => (
            <div key={weekIndex} role="row" className="lv-grid__week">
              {week.map((cell, dayOffset) => {
                const cellIndex = weekIndex * 7 + dayOffset;
                const isToday = Boolean(
                  cell.isToday || (resolvedToday && sameSolarDateDto(cell.solar, resolvedToday)),
                );
                const isSelected = Boolean(
                  selectedDate && sameSolarDateDto(cell.solar, selectedDate),
                );
                const isDisabled =
                  cell.isBoundaryDisabled || !cell.isInSupportedRange || cell.lunar === null;

                return (
                  <CalendarCell
                    key={`${cell.solar.year}-${cell.solar.month}-${cell.solar.day}`}
                    cell={cell}
                    variant="full"
                    isToday={isToday}
                    isSelected={isSelected}
                    tabIndex={!isDisabled && cellIndex === focusedIndex ? 0 : -1}
                    href={isDisabled ? undefined : buildCellHref(cell)}
                    onSelectCell={(targetCell) => handleSelect(cellIndex, targetCell)}
                    onKeyDown={(event, targetCell) =>
                      handleCellKeyDown(cellIndex, event, targetCell)
                    }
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

      {showLegend ? <CalendarLegend variant="full" className="lv-month-grid__legend" /> : null}
    </div>
  );
}
