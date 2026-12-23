"use client";

import Link from "next/link";
import { ArrowLeftRight, Calendar, CalendarCheck, Flag, Moon, Sparkles } from "lucide-react";
import type { KeyboardEvent, MouseEvent } from "react";
import {
  buildCalendarCellAriaLabel,
  formatLunarCellLabel,
  getCellHolidayMarkerMeta,
  resolveCalendarCellVisualState,
  type CalendarCellVisualState,
  type HolidayBadgeVariant,
  type MonthCellDto,
} from "@/lib/calendar";

export interface CalendarCellProps {
  readonly cell: MonthCellDto;
  readonly variant?: "full" | "compact";
  readonly isToday?: boolean;
  readonly isSelected?: boolean;
  readonly tabIndex?: 0 | -1;
  readonly href?: string;
  readonly useGridCellRole?: boolean;
  readonly onSelectCell?: (cell: MonthCellDto) => void;
  readonly onKeyDown?: (event: KeyboardEvent<HTMLElement>, cell: MonthCellDto) => void;
  readonly cellRef?: (element: HTMLElement | null) => void;
  readonly className?: string;
}

const VISUAL_STATE_CLASS: Readonly<Record<CalendarCellVisualState, string>> = Object.freeze({
  default: "lv-cell--default",
  "outside-month": "lv-cell--outside-month",
  today: "lv-cell--today",
  selected: "lv-cell--selected",
  "today-selected": "lv-cell--today-selected",
  holiday: "lv-cell--holiday",
  "boundary-disabled": "lv-cell--disabled",
});

const HOLIDAY_MARKER_CLASS: Readonly<Record<HolidayBadgeVariant, string>> = Object.freeze({
  "official-day-off": "lv-cell__holiday--official",
  "annotate-swap": "lv-cell__holiday--swap",
  "public-holiday": "lv-cell__holiday--holiday",
  commemoration: "lv-cell__holiday--commemoration",
  "monthly-observance": "lv-cell__holiday--monthly",
  tradition: "lv-cell__holiday--tradition",
});

function renderHolidayMarkerIcon(variant: HolidayBadgeVariant) {
  switch (variant) {
    case "official-day-off":
      return <CalendarCheck size={12} strokeWidth={2.3} aria-hidden="true" />;
    case "annotate-swap":
      return <ArrowLeftRight size={12} strokeWidth={2.3} aria-hidden="true" />;
    case "public-holiday":
      return <Calendar size={12} strokeWidth={2.3} aria-hidden="true" />;
    case "commemoration":
      return <Flag size={12} strokeWidth={2.3} aria-hidden="true" />;
    case "monthly-observance":
      return <Moon size={12} strokeWidth={2.3} aria-hidden="true" />;
    case "tradition":
      return <Sparkles size={12} strokeWidth={2.3} aria-hidden="true" />;
  }
}

/**
 * Multi-state calendar cell covering all 9 visual & accessibility states from
 * `state-matrix.md` (`CELL-01`..`CELL-09`).
 *
 * - Never paints Saturday (`T7`) in red weekend color; only Sunday (`CN`, `weekday === 7`).
 * - Never uses `month = 13` for leap lunar months; renders explicit `"Nhuận"` badge & `"1/MM N"`.
 * - Separates `isOfficialDayOff` vs `annotate-swap` vs other events with icons, borders, and ARIA text.
 */
export function CalendarCell({
  cell,
  variant = "full",
  isToday: isTodayProp,
  isSelected = false,
  tabIndex = -1,
  href,
  useGridCellRole = true,
  onSelectCell,
  onKeyDown,
  cellRef,
  className,
}: CalendarCellProps) {
  const isToday = Boolean(isTodayProp ?? cell.isToday);
  const visualState = resolveCalendarCellVisualState(cell, { isToday, isSelected });
  const isDisabled = visualState === "boundary-disabled";
  const isSunday = cell.weekday === 7;
  const isSelectedVisual = visualState === "selected" || visualState === "today-selected";

  const lunarLabel = formatLunarCellLabel(cell.lunar);
  const isLeapMonth = Boolean(cell.lunar?.isLeapMonth);
  const markerMeta = getCellHolidayMarkerMeta(cell.holidays);
  const ariaLabel = buildCalendarCellAriaLabel(cell, { isToday, isSelected });

  const cellClasses = [
    "lv-cell",
    `lv-cell--${variant}`,
    VISUAL_STATE_CLASS[visualState],
    markerMeta ? "lv-cell--has-holiday" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const solarClasses = [
    "lv-cell__solar",
    "lv-tabular",
    isSunday && cell.isCurrentMonth && !isDisabled && !isSelectedVisual
      ? "lv-cell__solar--weekend"
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      <span className="lv-sr-only">{ariaLabel}</span>
      <span className="lv-cell__top" aria-hidden="true">
        <span className={solarClasses}>{cell.solar.day}</span>
        {isToday && !isDisabled ? (
          <span className="lv-cell__today-tag">
            <span className="lv-cell__today-dot" aria-hidden="true" />
            <span className="lv-cell__today-text">Hôm nay</span>
          </span>
        ) : null}
      </span>

      <span className="lv-cell__bottom" aria-hidden="true">
        {cell.lunar !== null ? (
          <span className="lv-cell__lunar-wrap">
            <span className="lv-cell__lunar lv-tabular">{lunarLabel}</span>
            {isLeapMonth ? (
              <span className="lv-cell__leap-pill" title="Tháng âm lịch nhuận">
                Nhuận
              </span>
            ) : null}
          </span>
        ) : (
          <span className="lv-cell__lunar lv-cell__lunar--empty" aria-hidden="true">
            —
          </span>
        )}

        {markerMeta && !isDisabled ? (
          <span
            className={`lv-cell__holiday ${HOLIDAY_MARKER_CLASS[markerMeta.variant]}`}
            data-holiday-variant={markerMeta.variant}
            title={markerMeta.ariaSummary}
          >
            <span className="lv-cell__holiday-icon">
              {renderHolidayMarkerIcon(markerMeta.variant)}
            </span>
            <span className="lv-cell__holiday-dot" aria-hidden="true" />
            <span className="lv-cell__holiday-text">{markerMeta.compactText}</span>
          </span>
        ) : null}
      </span>
    </>
  );

  const wrapGridCell = (node: React.ReactNode) =>
    useGridCellRole ? (
      <div
        role="gridcell"
        className="lv-grid__cell-slot"
        aria-selected={isDisabled ? undefined : isSelected ? "true" : "false"}
        aria-disabled={isDisabled ? "true" : undefined}
      >
        {node}
      </div>
    ) : (
      <div className="lv-grid__cell-slot">{node}</div>
    );

  if (isDisabled) {
    return wrapGridCell(
      <span
        className={cellClasses}
        aria-disabled="true"
        aria-label={ariaLabel}
        title="Ngoài phạm vi hỗ trợ"
        data-lv-cell-state={visualState}
      >
        {content}
      </span>,
    );
  }

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (!onSelectCell) {
      return;
    }
    if (cell.isCurrentMonth || !href) {
      event.preventDefault();
      onSelectCell(cell);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === " " || (event.key === "Enter" && cell.isCurrentMonth && onSelectCell)) {
      if (onSelectCell) {
        event.preventDefault();
        onSelectCell(cell);
        return;
      }
    }
    onKeyDown?.(event, cell);
  };

  if (href) {
    return wrapGridCell(
      <Link
        ref={cellRef as ((el: HTMLAnchorElement | null) => void) | undefined}
        href={href}
        tabIndex={tabIndex}
        className={cellClasses}
        aria-current={isToday ? "date" : undefined}
        title={markerMeta ? markerMeta.ariaSummary : undefined}
        data-lv-cell-state={visualState}
        data-lv-date={`${cell.solar.year}-${String(cell.solar.month).padStart(2, "0")}-${String(cell.solar.day).padStart(2, "0")}`}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        {content}
      </Link>,
    );
  }

  return wrapGridCell(
    <button
      ref={cellRef as ((el: HTMLButtonElement | null) => void) | undefined}
      type="button"
      tabIndex={tabIndex}
      className={cellClasses}
      aria-current={isToday ? "date" : undefined}
      aria-pressed={isSelected ? "true" : "false"}
      title={markerMeta ? markerMeta.ariaSummary : undefined}
      data-lv-cell-state={visualState}
      data-lv-date={`${cell.solar.year}-${String(cell.solar.month).padStart(2, "0")}-${String(cell.solar.day).padStart(2, "0")}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {content}
    </button>,
  );
}
