import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  formatLunarSubtitleVi,
  getOfficialDayOffScopeLabelVi,
  type HolidayOccurrenceDto,
} from "@/lib/calendar";
import { HolidayBadge } from "./HolidayBadge";

export interface HolidayListProps {
  readonly holidays: readonly HolidayOccurrenceDto[];
  readonly title?: string;
  readonly headingLevel?: 2 | 3;
  readonly showEmpty?: boolean;
  readonly emptyMessage?: string;
  readonly compact?: boolean;
  readonly className?: string;
}

/**
 * Renders the list of holiday/event occurrences for a single day with honest
 * legal/cultural badges (`HolidayBadge`), `shortNote`, `appliesTo`,
 * `announcementRef`, and links to the yearly holidays page.
 */
export function HolidayList({
  holidays,
  title,
  headingLevel = 2,
  showEmpty = true,
  emptyMessage = "Không có ngày lễ trong danh sách đã công bố.",
  compact = false,
  className,
}: HolidayListProps) {
  if (holidays.length === 0 && !showEmpty) {
    return null;
  }

  const HeadingTag = headingLevel === 2 ? "h2" : "h3";
  const classes = ["lv-holiday-list", compact ? "lv-holiday-list--compact" : "", className ?? ""]
    .filter(Boolean)
    .join(" ");

  return (
    <section className={classes} aria-label={title ?? "Sự kiện và ngày lễ trong ngày"}>
      {title ? <HeadingTag className="lv-holiday-list__heading">{title}</HeadingTag> : null}

      {holidays.length === 0 ? (
        <p className="lv-holiday-list__empty">{emptyMessage}</p>
      ) : (
        <ul className="lv-holiday-list__items">
          {holidays.map((occurrence) => {
            const appliesToLabel = getOfficialDayOffScopeLabelVi(occurrence.appliesTo);
            const holidaysYearHref = `/ngay-le/${occurrence.solarDate.year}`;

            return (
              <li key={occurrence.id} className="lv-holiday-item">
                <div className="lv-holiday-item__top">
                  <HolidayBadge occurrence={occurrence} />
                  {occurrence.isLeapMonthOccurrence ? (
                    <span className="lv-leap-badge">Tháng nhuận</span>
                  ) : null}
                </div>

                <p className="lv-holiday-item__title">{occurrence.title}</p>

                {!compact && occurrence.shortNote ? (
                  <p className="lv-holiday-item__note">{occurrence.shortNote}</p>
                ) : null}

                {occurrence.isLeapMonthOccurrence ? (
                  <p className="lv-holiday-item__meta">
                    Âm lịch: {formatLunarSubtitleVi(occurrence.lunarDate)}
                  </p>
                ) : null}

                {appliesToLabel || occurrence.announcementRef ? (
                  <div className="lv-holiday-item__details">
                    {appliesToLabel ? (
                      <span className="lv-holiday-item__meta">{appliesToLabel}</span>
                    ) : null}
                    {occurrence.announcementRef ? (
                      <span className="lv-holiday-item__ref">
                        Căn cứ: {occurrence.announcementRef}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <div className="lv-holiday-item__actions">
                  <Link href={holidaysYearHref} className="lv-holiday-item__link">
                    <span>Xem ngày lễ năm {occurrence.solarDate.year}</span>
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
