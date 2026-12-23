import Link from "next/link";
import { AlertCircle, ArrowRight, RefreshCw } from "lucide-react";
import { CulturalUnavailableBlock, HolidayBadge } from "@/components/calendar/day";
import {
  formatLunarSubtitleVi,
  formatSolarDateDdMmYyyy,
  formatSolarDateIso,
  formatTransitionTimeUtc7,
  getCanChiConventionLabelVi,
  getOfficialDayOffScopeLabelVi,
  getWeekdayLabelVi,
  type DayInfoDto,
} from "@/lib/calendar";
import { buildDayPath } from "@/lib/date";

export interface SelectedDayDetailPanelProps {
  readonly dayInfo: DayInfoDto;
  readonly isLoading?: boolean;
  readonly error?: string | null;
  readonly onRetry?: () => void;
  readonly className?: string;
}

/**
 * Right-hand (Desktop 30%) / Below-grid (Mobile) selected-day preview panel for `SCR-03`.
 * Displays solar date, lunar date (with explicit `Tháng nhuận` badge), day holidays,
 * gated `FR-07` cultural summary (or `CulturalUnavailableBlock`), and primary CTA to `SCR-02`.
 */
export function SelectedDayDetailPanel({
  dayInfo,
  isLoading = false,
  error = null,
  onRetry,
  className,
}: SelectedDayDetailPanelProps) {
  const classes = ["lv-detail-panel", className ?? ""].filter(Boolean).join(" ");
  const weekdayLabel = getWeekdayLabelVi(dayInfo.weekday);
  const solarDdMmYyyy = formatSolarDateDdMmYyyy(dayInfo.solar);
  const solarIso = formatSolarDateIso(dayInfo.solar);
  const lunarSubtitle = formatLunarSubtitleVi(dayInfo.lunar);
  const isSunday = dayInfo.weekday === 7;
  const detailHref = buildDayPath(dayInfo.solar);

  return (
    <aside
      className={classes}
      aria-labelledby="lv-detail-panel-heading"
      aria-busy={isLoading ? "true" : undefined}
      data-lv-month-section="detail-panel"
      data-lv-selected-iso={solarIso}
    >
      <svg
        className="lv-motif lv-detail-panel__motif"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 80 80"
        width={72}
        height={72}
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
      </svg>

      <header className="lv-detail-panel__header">
        <h2 id="lv-detail-panel-heading" className="lv-detail-panel__heading">
          Chi tiết ngày đã chọn
        </h2>
        {dayInfo.isToday ? <span className="lv-day-hero__today-badge">Hôm nay</span> : null}
      </header>

      <p className="lv-sr-only" aria-live="polite" aria-atomic="true">
        {isLoading
          ? `Đang tải thông tin chi tiết ngày ${solarDdMmYyyy}...`
          : `Chi tiết ${weekdayLabel}, ${solarDdMmYyyy}, Âm lịch ${lunarSubtitle}.`}
      </p>

      <div className="lv-detail-panel__solar">
        <span
          className={`lv-detail-panel__day lv-tabular${
            isSunday ? " lv-detail-panel__day--weekend" : ""
          }`}
        >
          {dayInfo.solar.day}
        </span>

        <div className="lv-detail-panel__solar-meta">
          <p
            className={`lv-detail-panel__weekday${
              isSunday ? " lv-detail-panel__weekday--weekend" : ""
            }`}
          >
            {weekdayLabel}
          </p>
          <p className="lv-detail-panel__date lv-tabular">{solarDdMmYyyy} (Dương lịch)</p>
        </div>
      </div>

      <section className="lv-detail-panel__lunar" aria-label="Âm lịch ngày đã chọn">
        <div className="lv-detail-panel__lunar-top">
          <span className="lv-detail-panel__lunar-label">Âm lịch</span>
          {dayInfo.lunar.isLeapMonth ? <span className="lv-leap-badge">Tháng nhuận</span> : null}
        </div>
        <p className="lv-detail-panel__lunar-text lv-tabular">{lunarSubtitle}</p>
      </section>

      <section className="lv-detail-panel__holidays" aria-label="Sự kiện trong ngày đã chọn">
        <h3 className="lv-detail-panel__subheading">Sự kiện trong ngày</h3>
        {dayInfo.holidays.length === 0 ? (
          <p className="lv-detail-panel__empty-holiday">
            Không có ngày lễ trong danh sách đã công bố.
          </p>
        ) : (
          <ul className="lv-detail-panel__holiday-list">
            {dayInfo.holidays.map((occurrence) => {
              const appliesToLabel = getOfficialDayOffScopeLabelVi(occurrence.appliesTo);
              return (
                <li key={occurrence.id} className="lv-detail-panel__holiday-item">
                  <div className="lv-detail-panel__holiday-badges">
                    <HolidayBadge occurrence={occurrence} />
                    {occurrence.isLeapMonthOccurrence ? (
                      <span className="lv-leap-badge">Tháng nhuận</span>
                    ) : null}
                  </div>
                  <p className="lv-detail-panel__holiday-title">{occurrence.title}</p>
                  {appliesToLabel || occurrence.announcementRef ? (
                    <p className="lv-detail-panel__holiday-meta">
                      {[appliesToLabel, occurrence.announcementRef].filter(Boolean).join(" · ")}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="lv-detail-panel__culture" aria-label="Thông tin văn hóa tham khảo">
        {isLoading ? (
          <div className="lv-detail-panel__skeleton" role="status">
            <span className="lv-sr-only">Đang tải thông tin chi tiết ngày...</span>
            <div className="lv-detail-panel__skeleton-line lv-detail-panel__skeleton-line--wide" />
            <div className="lv-detail-panel__skeleton-line" />
            <div className="lv-detail-panel__skeleton-line" />
            <div className="lv-detail-panel__skeleton-line lv-detail-panel__skeleton-line--short" />
          </div>
        ) : error ? (
          <div className="lv-detail-panel__error" role="alert">
            <div className="lv-detail-panel__error-head">
              <AlertCircle size={16} strokeWidth={2} aria-hidden="true" />
              <span>{error}</span>
            </div>
            {onRetry ? (
              <button
                type="button"
                className="lv-btn lv-btn--secondary lv-detail-panel__retry-btn"
                onClick={onRetry}
              >
                <RefreshCw size={15} strokeWidth={2} aria-hidden="true" />
                <span>Thử lại</span>
              </button>
            ) : null}
          </div>
        ) : (
          <div className="lv-detail-panel__culture-blocks">
            <div className="lv-detail-panel__culture-group">
              <div className="lv-detail-panel__culture-head">
                <h3 className="lv-detail-panel__subheading">Can Chi</h3>
                {dayInfo.canChi.status === "verified" ? (
                  <span className="lv-detail-panel__ref-tag">Tham khảo</span>
                ) : null}
              </div>

              {dayInfo.canChi.status === "verified" ? (
                <div className="lv-detail-panel__verified">
                  <dl className="lv-detail-panel__dl">
                    <div className="lv-detail-panel__row">
                      <dt className="lv-detail-panel__dt">Can Chi năm</dt>
                      <dd className="lv-detail-panel__dd">{dayInfo.canChi.value.year}</dd>
                    </div>
                    <div className="lv-detail-panel__row">
                      <dt className="lv-detail-panel__dt">Can Chi tháng</dt>
                      <dd className="lv-detail-panel__dd">{dayInfo.canChi.value.month}</dd>
                    </div>
                    <div className="lv-detail-panel__row">
                      <dt className="lv-detail-panel__dt">Can Chi ngày</dt>
                      <dd className="lv-detail-panel__dd">{dayInfo.canChi.value.day}</dd>
                    </div>
                  </dl>
                  <p className="lv-detail-panel__convention">
                    {getCanChiConventionLabelVi(dayInfo.canChi.value.conventionId)}
                  </p>
                </div>
              ) : (
                <CulturalUnavailableBlock title="Can Chi" reason={dayInfo.canChi.reason} />
              )}
            </div>

            <div className="lv-detail-panel__culture-group">
              <div className="lv-detail-panel__culture-head">
                <h3 className="lv-detail-panel__subheading">Tiết khí (UTC+7)</h3>
                {dayInfo.solarTerm.status === "verified" ? (
                  <span className="lv-detail-panel__ref-tag">Tham khảo</span>
                ) : null}
              </div>

              {dayInfo.solarTerm.status === "verified" ? (
                <dl className="lv-detail-panel__dl">
                  <div className="lv-detail-panel__row">
                    <dt className="lv-detail-panel__dt">Tiết khí</dt>
                    <dd className="lv-detail-panel__dd">{dayInfo.solarTerm.value.name}</dd>
                  </div>
                  {dayInfo.solarTerm.value.isTransitionDay &&
                  dayInfo.solarTerm.value.transitionAt ? (
                    <div className="lv-detail-panel__row">
                      <dt className="lv-detail-panel__dt">Chuyển tiết</dt>
                      <dd className="lv-detail-panel__dd lv-tabular">
                        {formatTransitionTimeUtc7(dayInfo.solarTerm.value.transitionAt)}
                      </dd>
                    </div>
                  ) : dayInfo.solarTerm.value.startedOn ? (
                    <div className="lv-detail-panel__row">
                      <dt className="lv-detail-panel__dt">Bắt đầu</dt>
                      <dd className="lv-detail-panel__dd lv-tabular">
                        {formatSolarDateDdMmYyyy(dayInfo.solarTerm.value.startedOn)}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : (
                <CulturalUnavailableBlock title="Tiết khí" reason={dayInfo.solarTerm.reason} />
              )}
            </div>
          </div>
        )}
      </section>

      <div className="lv-detail-panel__actions">
        <Link href={detailHref} className="lv-btn lv-btn--primary lv-detail-panel__cta">
          <span>Xem chi tiết ngày</span>
          <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}
