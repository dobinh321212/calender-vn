import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import {
  formatLunarSubtitleVi,
  formatSolarDateDdMmYyyy,
  formatTransitionTimeUtc7,
  getWeekdayLabelVi,
  type DayInfoDto,
} from "@/lib/calendar";
import { CopyLinkButton } from "./CopyLinkButton";
import { HolidayList } from "./HolidayList";

export interface DayHeroProps {
  readonly dayInfo: DayInfoDto;
  readonly variant?: "home" | "detail";
  readonly headingLevel?: 1 | 2;
  readonly detailHref?: string;
  readonly monthHref?: string;
  readonly canonicalUrl?: string;
  readonly showCulturalSummary?: boolean;
  readonly showMotif?: boolean;
  readonly className?: string;
}

/**
 * Primary solar + lunar hero card for `SCR-01` (Home) and `SCR-02` (Day Detail).
 * Renders core civil dates (`solar`, `weekday`, `lunar`, `isLeapMonth`, `holidays`)
 * independently of gated `FR-07` cultural availability (`canChi`, `solarTerm`).
 */
export function DayHero({
  dayInfo,
  variant = "detail",
  headingLevel,
  detailHref,
  monthHref,
  canonicalUrl,
  showCulturalSummary = true,
  showMotif = true,
  className,
}: DayHeroProps) {
  const resolvedHeadingLevel = headingLevel ?? (variant === "home" ? 2 : 1);
  const HeadingTag = resolvedHeadingLevel === 1 ? "h1" : "h2";

  const weekdayLabel = getWeekdayLabelVi(dayInfo.weekday);
  const solarDdMmYyyy = formatSolarDateDdMmYyyy(dayInfo.solar);
  const lunarSubtitle = formatLunarSubtitleVi(dayInfo.lunar);
  const isSunday = dayInfo.weekday === 7;

  const headingText =
    variant === "home"
      ? `Hôm nay — ${weekdayLabel}, ${solarDdMmYyyy}`
      : `Lịch ngày ${solarDdMmYyyy} — ${weekdayLabel}`;

  const classes = ["lv-day-hero", `lv-day-hero--${variant}`, className ?? ""]
    .filter(Boolean)
    .join(" ");

  const hasActionButtons = Boolean(detailHref || canonicalUrl || monthHref);

  return (
    <article className={classes} data-lv-day-hero={variant}>
      {showMotif ? (
        <svg
          className="lv-motif lv-day-hero__motif"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 80 80"
          width={80}
          height={80}
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="58" cy="22" r="18" stroke="currentColor" strokeWidth="1" />
          <circle
            cx="58"
            cy="22"
            r="12"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <path d="M18 22C30 14 44 30 58 22" stroke="currentColor" strokeWidth="1" />
          <path d="M36 44C46 38 56 50 68 44" stroke="currentColor" strokeWidth="1" />
        </svg>
      ) : null}

      <header className="lv-day-hero__top">
        <HeadingTag className="lv-day-hero__heading">{headingText}</HeadingTag>
        {dayInfo.isToday ? <span className="lv-day-hero__today-badge">Hôm nay</span> : null}
      </header>

      <div className="lv-day-hero__solar">
        <span
          className={`lv-day-hero__solar-day lv-tabular${
            isSunday ? " lv-day-hero__solar-day--weekend" : ""
          }`}
        >
          {dayInfo.solar.day}
        </span>

        <div className="lv-day-hero__solar-meta">
          <p className={`lv-day-hero__weekday${isSunday ? " lv-day-hero__weekday--weekend" : ""}`}>
            {weekdayLabel}
          </p>
          <p className="lv-day-hero__month-year lv-tabular">
            Tháng {dayInfo.solar.month} năm {dayInfo.solar.year}
          </p>
          <p className="lv-day-hero__iso-date lv-tabular">{solarDdMmYyyy} (Dương lịch)</p>
        </div>
      </div>

      <section className="lv-day-hero__lunar" aria-label="Ngày âm lịch">
        <div className="lv-day-hero__lunar-header">
          <span className="lv-day-hero__lunar-label">Âm lịch</span>
          {dayInfo.lunar.isLeapMonth ? <span className="lv-leap-badge">Tháng nhuận</span> : null}
        </div>
        <p className="lv-day-hero__lunar-text lv-tabular">{lunarSubtitle}</p>
      </section>

      {showCulturalSummary ? (
        <div className="lv-day-hero__culture-summary" aria-label="Tóm tắt văn hóa tham khảo">
          <div className="lv-day-hero__culture-item">
            <span className="lv-day-hero__culture-key">Can Chi</span>
            {dayInfo.canChi.status === "verified" ? (
              <span className="lv-day-hero__culture-val">
                Ngày {dayInfo.canChi.value.day} · Tháng {dayInfo.canChi.value.month} · Năm{" "}
                {dayInfo.canChi.value.year}
              </span>
            ) : (
              <span className="lv-day-hero__culture-unavailable">
                Chưa xác minh (
                <Link href="/gioi-thieu#van-hoa" className="lv-day-hero__inline-link">
                  Xem quy chuẩn
                </Link>
                )
              </span>
            )}
          </div>

          <div className="lv-day-hero__culture-item">
            <span className="lv-day-hero__culture-key">Tiết khí</span>
            {dayInfo.solarTerm.status === "verified" ? (
              <span className="lv-day-hero__culture-val">
                {dayInfo.solarTerm.value.name}
                {dayInfo.solarTerm.value.isTransitionDay && dayInfo.solarTerm.value.transitionAt
                  ? ` (chuyển tiết lúc ${formatTransitionTimeUtc7(dayInfo.solarTerm.value.transitionAt)})`
                  : ""}
              </span>
            ) : (
              <span className="lv-day-hero__culture-unavailable">
                Chưa xác minh (
                <Link href="/gioi-thieu#van-hoa" className="lv-day-hero__inline-link">
                  Xem quy chuẩn
                </Link>
                )
              </span>
            )}
          </div>
        </div>
      ) : null}

      <HolidayList
        holidays={dayInfo.holidays}
        compact={variant === "home"}
        showEmpty={variant === "detail"}
        className="lv-day-hero__holidays"
      />

      {hasActionButtons ? (
        <div className="lv-day-hero__actions">
          {detailHref ? (
            <Link href={detailHref} className="lv-btn lv-btn--primary">
              <span>Xem chi tiết ngày</span>
              <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
            </Link>
          ) : null}

          {canonicalUrl ? <CopyLinkButton canonicalUrl={canonicalUrl} /> : null}

          {monthHref ? (
            <Link href={monthHref} className="lv-btn lv-btn--soft">
              <CalendarDays size={16} strokeWidth={2} aria-hidden="true" />
              <span>Xem lịch tháng</span>
            </Link>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
