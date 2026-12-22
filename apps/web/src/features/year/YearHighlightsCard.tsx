import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { HolidayBadge } from "@/components/calendar/day";
import {
  formatLunarSubtitleVi,
  formatSolarDateDdMm,
  sameSolarDateDto,
  type HolidayOccurrenceDto,
  type SolarDateDto,
} from "@/lib/calendar";
import { buildDayPath, buildHolidaysPath } from "@/lib/date";

export interface YearHighlightsCardProps {
  readonly year: number;
  readonly majorHolidays: readonly HolidayOccurrenceDto[];
  readonly todaySolar: SolarDateDto;
  readonly className?: string;
}

/**
 * Major holidays & events summary card for `SCR-04` (`/lich-nam/YYYY`).
 * Uses `HolidayBadge` (icon + border + Vietnamese label) for accessible
 * classification, links each item to `/lich-ngay/YYYY-MM-DD`, and provides
 * a clear CTA to `/ngay-le/YYYY`.
 */
export function YearHighlightsCard({
  year,
  majorHolidays,
  todaySolar,
  className,
}: YearHighlightsCardProps) {
  const classes = ["lv-year-highlights", className ?? ""].filter(Boolean).join(" ");
  const headingId = "lv-year-highlights-heading";
  const allHolidaysHref = buildHolidaysPath(year);

  return (
    <section className={classes} aria-labelledby={headingId} data-lv-year-section="highlights">
      <header className="lv-year-highlights__header">
        <h2 id={headingId} className="lv-year-highlights__heading lv-tabular">
          Ngày lễ và sự kiện nổi bật năm {year}
        </h2>
        <Link href={allHolidaysHref} className="lv-year-highlights__all-link">
          <span>Xem toàn bộ ngày lễ năm {year}</span>
          <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
        </Link>
      </header>

      {majorHolidays.length === 0 ? (
        <div className="lv-year-highlights__empty-wrap">
          <p className="lv-year-highlights__empty">
            Chưa có ngày lễ nổi bật trong danh sách công bố cho năm này.
          </p>
          <Link href={allHolidaysHref} className="lv-btn lv-btn--soft">
            <CalendarDays size={16} strokeWidth={2} aria-hidden="true" />
            <span>Xem toàn bộ ngày lễ năm {year}</span>
          </Link>
        </div>
      ) : (
        <ul className="lv-year-highlights__list">
          {majorHolidays.map((occurrence) => {
            const isTodayEvent = sameSolarDateDto(occurrence.solarDate, todaySolar);
            const solarLabel = formatSolarDateDdMm(occurrence.solarDate);
            const lunarLabel = formatLunarSubtitleVi(occurrence.lunarDate);
            const dayHref = buildDayPath(occurrence.solarDate);

            return (
              <li key={occurrence.id} className="lv-year-highlights__row">
                <Link href={dayHref} className="lv-year-highlights__item">
                  <div className="lv-year-highlights__item-top">
                    <span className="lv-year-highlights__date lv-tabular">{solarLabel}</span>
                    {isTodayEvent ? (
                      <span className="lv-year-highlights__today-pill">Hôm nay</span>
                    ) : null}
                    <HolidayBadge occurrence={occurrence} />
                    {occurrence.isLeapMonthOccurrence ? (
                      <span className="lv-leap-badge">Tháng nhuận</span>
                    ) : null}
                  </div>

                  <span className="lv-year-highlights__title">{occurrence.title}</span>

                  <span className="lv-year-highlights__lunar lv-tabular">
                    Âm lịch: {lunarLabel}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
