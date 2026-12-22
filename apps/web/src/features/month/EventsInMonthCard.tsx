import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { HolidayBadge } from "@/components/calendar/day";
import {
  formatLunarSubtitleVi,
  formatSolarDateDdMm,
  type HolidayOccurrenceDto,
} from "@/lib/calendar";
import { buildDayPath, buildHolidaysPath } from "@/lib/date";

export interface EventsInMonthCardProps {
  readonly year: number;
  readonly month: number;
  readonly events: readonly HolidayOccurrenceDto[];
  readonly selectedDay?: number;
  readonly onSelectDay?: (day: number) => void;
  readonly className?: string;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Full-width monthly holidays & observances list for `SCR-03` (`/lich-thang/YYYY/MM`).
 * Supports both direct navigation to `/lich-ngay/YYYY-MM-DD` (works without JS)
 * and selecting the event's day on the month grid/panel.
 */
export function EventsInMonthCard({
  year,
  month,
  events,
  selectedDay,
  onSelectDay,
  className,
}: EventsInMonthCardProps) {
  const classes = ["lv-events-month", className ?? ""].filter(Boolean).join(" ");
  const headingId = "lv-events-month-heading";
  const yearHolidaysHref = buildHolidaysPath(year);

  return (
    <section className={classes} aria-labelledby={headingId} data-lv-month-section="events">
      <header className="lv-events-month__header">
        <h2 id={headingId} className="lv-events-month__heading lv-tabular">
          Sự kiện trong tháng {pad2(month)}/{year}
        </h2>
        <Link href={yearHolidaysHref} className="lv-events-month__all-link">
          <span>Xem ngày lễ cả năm {year}</span>
          <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
        </Link>
      </header>

      {events.length === 0 ? (
        <div className="lv-events-month__empty-wrap">
          <p className="lv-events-month__empty">
            Không có ngày lễ hoặc sự kiện nổi bật trong tháng này.
          </p>
          <Link href={yearHolidaysHref} className="lv-btn lv-btn--soft">
            <CalendarDays size={16} strokeWidth={2} aria-hidden="true" />
            <span>Xem ngày lễ cả năm {year}</span>
          </Link>
        </div>
      ) : (
        <ul className="lv-events-month__list">
          {events.map((occurrence) => {
            const solarLabel = formatSolarDateDdMm(occurrence.solarDate);
            const lunarLabel = formatLunarSubtitleVi(occurrence.lunarDate);
            const dayHref = buildDayPath(occurrence.solarDate);
            const isSelectedDay = selectedDay === occurrence.solarDate.day;

            return (
              <li
                key={occurrence.id}
                className={`lv-events-month__item${
                  isSelectedDay ? " lv-events-month__item--selected" : ""
                }`}
              >
                <div className="lv-events-month__item-main">
                  <div className="lv-events-month__item-top">
                    <span className="lv-events-month__date lv-tabular">{solarLabel}</span>
                    <HolidayBadge occurrence={occurrence} />
                    {occurrence.isLeapMonthOccurrence ? (
                      <span className="lv-leap-badge">Tháng nhuận</span>
                    ) : null}
                  </div>

                  <Link href={dayHref} className="lv-events-month__title-link">
                    {occurrence.title}
                  </Link>

                  <p className="lv-events-month__lunar lv-tabular">Âm lịch: {lunarLabel}</p>
                </div>

                <div className="lv-events-month__item-actions">
                  {onSelectDay ? (
                    <button
                      type="button"
                      className="lv-btn lv-btn--soft lv-events-month__pick-btn"
                      aria-pressed={isSelectedDay ? "true" : "false"}
                      onClick={() => onSelectDay(occurrence.solarDate.day)}
                    >
                      <span>{isSelectedDay ? "Đang chọn" : "Chọn trên lịch"}</span>
                    </button>
                  ) : null}

                  <Link
                    href={dayHref}
                    className="lv-btn lv-btn--secondary lv-events-month__detail-btn"
                  >
                    <span>Chi tiết ngày</span>
                    <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
