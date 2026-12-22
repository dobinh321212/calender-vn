import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { SolarDateDto, YearMonthSummaryDto } from "@/lib/calendar";
import { buildMonthPath } from "@/lib/date";
import { GRID_WEEKDAY_HEADERS } from "./grid-keyboard";

export interface MiniMonthCalendarProps {
  readonly year: number;
  readonly monthSummary: YearMonthSummaryDto;
  readonly todaySolar?: SolarDateDto | null;
  readonly href?: string;
  readonly className?: string;
}

const TOTAL_MINI_GRID_SLOTS = 42; // 6 rows × 7 columns fixed height (`SCR-04` / `U07`)

/**
 * Static mini-month card for `SCR-04` Lịch năm (`/lich-nam/YYYY`).
 *
 * Accessibility & Layout Rules (`AC-04` / `U07`):
 * - Only 1 focusable `<Link>` per card (the month header `<h3>`), keeping total
 *   tab stops across 12 months to 12 instead of 365+ day buttons.
 * - All day numbers render as static `<span>` elements (0 buttons/links on days).
 * - Fixed 6-row height (`42` grid slots) prevents row-height misalignment and
 *   edge clipping on 6-week months.
 * - Only `CN` (`weekday === 7`) uses `--lv-color-weekend`; `T7` stays normal text.
 */
export function MiniMonthCalendar({
  year,
  monthSummary,
  todaySolar,
  href,
  className,
}: MiniMonthCalendarProps) {
  const { month, firstWeekday, daysInMonth, holidayDates } = monthSummary;
  const resolvedHref = href ?? buildMonthPath(year, month);

  const isCurrentMonth = Boolean(
    todaySolar && todaySolar.year === year && todaySolar.month === month,
  );

  const holidayDaySet = new Set<number>();
  for (const hDate of holidayDates) {
    if (hDate.year === year && hDate.month === month) {
      holidayDaySet.add(hDate.day);
    }
  }

  const leadingEmptyCount = Math.max(0, firstWeekday - 1);
  const trailingEmptyCount = Math.max(0, TOTAL_MINI_GRID_SLOTS - leadingEmptyCount - daysInMonth);

  const cardClasses = [
    "lv-mini-month",
    isCurrentMonth ? "lv-mini-month--current" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const headingId = `lv-mini-month-${year}-${month}`;

  return (
    <section
      className={cardClasses}
      aria-labelledby={headingId}
      data-lv-mini-month={`${year}-${String(month).padStart(2, "0")}`}
    >
      <h3 id={headingId} className="lv-mini-month__heading">
        <Link href={resolvedHref} className="lv-mini-month__link">
          <span className="lv-mini-month__title-group">
            <span>Tháng {month}</span>
            {isCurrentMonth ? (
              <span className="lv-mini-month__current-badge">Tháng này</span>
            ) : null}
          </span>
          <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
        </Link>
      </h3>

      <div className="lv-mini-month__weekdays" aria-hidden="true">
        {GRID_WEEKDAY_HEADERS.map((col) => (
          <span
            key={col.weekday}
            className={`lv-mini-month__weekday${
              col.isWeekend ? " lv-mini-month__weekday--weekend" : ""
            }`}
          >
            {col.shortLabel}
          </span>
        ))}
      </div>

      <div
        className="lv-mini-month__days"
        role="group"
        aria-label={`Các ngày trong tháng ${month} năm ${year}`}
      >
        {Array.from({ length: leadingEmptyCount }, (_, index) => (
          <span
            key={`lead-${index}`}
            className="lv-mini-month__day lv-mini-month__day--empty"
            aria-hidden="true"
          />
        ))}

        {Array.from({ length: daysInMonth }, (_, offset) => {
          const day = offset + 1;
          const slotIndex = leadingEmptyCount + offset;
          const isSunday = slotIndex % 7 === 6;
          const isToday = Boolean(isCurrentMonth && todaySolar?.day === day);
          const isHoliday = holidayDaySet.has(day);

          const dayClasses = [
            "lv-mini-month__day",
            "lv-tabular",
            isToday && isHoliday
              ? "lv-mini-month__day--today-holiday"
              : isToday
                ? "lv-mini-month__day--today"
                : isHoliday
                  ? "lv-mini-month__day--holiday"
                  : "",
            isSunday && !isToday ? "lv-mini-month__day--weekend" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <span key={day} className={dayClasses}>
              <span>{day}</span>
              {isHoliday ? (
                <span className="lv-mini-month__holiday-dot" aria-hidden="true" />
              ) : null}
              {isToday && isHoliday ? (
                <span className="lv-sr-only"> (Hôm nay, Có ngày lễ)</span>
              ) : isToday ? (
                <span className="lv-sr-only"> (Hôm nay)</span>
              ) : isHoliday ? (
                <span className="lv-sr-only"> (Có ngày lễ)</span>
              ) : null}
            </span>
          );
        })}

        {Array.from({ length: trailingEmptyCount }, (_, index) => (
          <span
            key={`trail-${index}`}
            className="lv-mini-month__day lv-mini-month__day--empty"
            aria-hidden="true"
          />
        ))}
      </div>
    </section>
  );
}
