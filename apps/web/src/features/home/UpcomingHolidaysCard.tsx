import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { HolidayBadge } from "@/components/calendar/day";
import {
  formatLunarSubtitleVi,
  formatSolarDateDdMm,
  formatSolarDateDdMmYyyy,
  sameSolarDateDto,
  type SolarDateDto,
  type UpcomingHolidayDto,
} from "@/lib/calendar";
import { buildDayPath, buildHolidaysPath } from "@/lib/date";

export interface UpcomingHolidaysCardProps {
  readonly upcomingHolidays: readonly UpcomingHolidayDto[];
  readonly todaySolar: SolarDateDto;
  readonly className?: string;
}

/**
 * Upcoming holidays summary card for `SCR-01` (`/`).
 * Renders real `RuleSnapshot` occurrences with honest `HolidayBadge` labels,
 * solar + lunar dates (`isLeapMonth` explicit), and links to `/lich-ngay/YYYY-MM-DD`.
 */
export function UpcomingHolidaysCard({
  upcomingHolidays,
  todaySolar,
  className,
}: UpcomingHolidaysCardProps) {
  const classes = ["lv-upcoming-card", className ?? ""].filter(Boolean).join(" ");
  const allHolidaysHref = buildHolidaysPath(todaySolar.year);
  const headingId = "lv-upcoming-holidays-heading";

  return (
    <section
      className={classes}
      aria-labelledby={headingId}
      data-lv-home-section="upcoming-holidays"
    >
      <div className="lv-upcoming-card__header">
        <h2 id={headingId} className="lv-upcoming-card__heading">
          Ngày lễ sắp tới
        </h2>
        <Link href={allHolidaysHref} className="lv-upcoming-card__all-link">
          <span>Xem tất cả ngày lễ</span>
          <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>

      {upcomingHolidays.length === 0 ? (
        <div className="lv-upcoming-card__empty">
          <p className="lv-upcoming-card__empty-text">
            Không có ngày lễ sắp tới trong thời gian gần.
          </p>
          <Link href={allHolidaysHref} className="lv-btn lv-btn--soft">
            <CalendarDays size={16} strokeWidth={2} aria-hidden="true" />
            <span>Xem lịch ngày lễ năm {todaySolar.year}</span>
          </Link>
        </div>
      ) : (
        <ul className="lv-upcoming-list">
          {upcomingHolidays.map((occurrence) => {
            const isTodayEvent = sameSolarDateDto(occurrence.solarDate, todaySolar);
            const solarLabel =
              occurrence.solarDate.year === todaySolar.year
                ? formatSolarDateDdMm(occurrence.solarDate)
                : formatSolarDateDdMmYyyy(occurrence.solarDate);
            const lunarLabel = formatLunarSubtitleVi(occurrence.lunarDate);
            const dayHref = buildDayPath(occurrence.solarDate);

            return (
              <li key={occurrence.id} className="lv-upcoming-list__row">
                <Link href={dayHref} className="lv-upcoming-item">
                  <div className="lv-upcoming-item__top">
                    <span className="lv-upcoming-item__date lv-tabular">{solarLabel}</span>
                    {isTodayEvent ? (
                      <span className="lv-upcoming-item__today-pill">Hôm nay</span>
                    ) : null}
                    <HolidayBadge occurrence={occurrence} />
                    {occurrence.isLeapMonthOccurrence ? (
                      <span className="lv-leap-badge">Tháng nhuận</span>
                    ) : null}
                  </div>

                  <span className="lv-upcoming-item__title">{occurrence.title}</span>

                  <span className="lv-upcoming-item__lunar lv-tabular">Âm lịch: {lunarLabel}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
