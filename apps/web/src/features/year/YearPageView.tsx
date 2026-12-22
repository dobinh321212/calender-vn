import Link from "next/link";
import { AlertTriangle, CalendarDays, RefreshCw } from "lucide-react";
import { DateNavigator } from "@/components/calendar/DateNavigator";
import { SourceNote } from "@/components/calendar/day";
import { CalendarLegend, MiniMonthCalendar } from "@/components/calendar/grid";
import { AppShell, type BreadcrumbItem, type ShellMetaDto } from "@/components/layout";
import type { SolarDateDto, YearViewDto } from "@/lib/calendar";
import { buildYearPath } from "@/lib/date";
import { YearHighlightsCard } from "./YearHighlightsCard";

export interface YearPageViewProps {
  readonly yearView: YearViewDto | null;
  readonly vnToday: SolarDateDto;
  readonly retryHref?: string;
  readonly errorMessage?: string;
}

/**
 * Builds the 2-level breadcrumb trail for `SCR-04` matching `BreadcrumbList` JSON-LD 1:1:
 * `Trang chủ` (`/`) › `Lịch năm YYYY`
 */
export function buildYearBreadcrumbs(year: number): readonly BreadcrumbItem[] {
  return [{ label: "Trang chủ", href: "/" }, { label: `Lịch năm ${year}` }];
}

/**
 * Full `SCR-04` Year Page presentation view (`/lich-nam/YYYY`):
 * - `AppShell` with `activeNav="year"` and 2-level Breadcrumb.
 * - `DateNavigator mode="year"` with boundary disabling.
 * - 12 `MiniMonthCalendar` cards (`1..12`, 12 tab stops total, static day `<span>`s,
 *   6 fixed rows, `T7` normal text, only `CN` weekend red).
 * - `YearHighlightsCard` (`majorHolidays`) + `SourceNote`.
 * - Safe `503` `DATA_UNAVAILABLE` fallback without fabricating lunar/holiday data.
 */
export function YearPageView({ yearView, vnToday, retryHref, errorMessage }: YearPageViewProps) {
  if (!yearView) {
    return (
      <AppShell activeNav="year" hideBreadcrumb vnToday={vnToday}>
        <section
          className="lv-status-page"
          role="alert"
          aria-labelledby="lv-year-unavailable-title"
          data-lv-screen="SCR-07"
          data-lv-year-state="unavailable"
        >
          <div className="lv-status-page__card">
            <span className="lv-status-page__badge lv-status-page__badge--danger">
              <AlertTriangle size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>503 · Tạm thời gián đoạn dữ liệu</span>
            </span>

            <h1 id="lv-year-unavailable-title" className="lv-status-page__title">
              Chưa thể tải dữ liệu lịch năm
            </h1>

            <p className="lv-status-page__message">
              {errorMessage ??
                "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Hệ thống không hiển thị ngày lễ hoặc thông tin văn hóa giả định."}
            </p>

            <div className="lv-status-page__actions">
              <Link
                href={retryHref ?? buildYearPath(vnToday.year)}
                className="lv-btn lv-btn--primary"
              >
                <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
                <span>Thử lại</span>
              </Link>
              <Link href="/" className="lv-btn lv-btn--secondary">
                <span>Về Hôm nay</span>
              </Link>
              <Link href="/doi-ngay-am-duong" className="lv-btn lv-btn--soft">
                <CalendarDays size={16} strokeWidth={2} aria-hidden="true" />
                <span>Đổi ngày âm dương</span>
              </Link>
            </div>
          </div>
        </section>
      </AppShell>
    );
  }

  const { overview, supportedRange, meta } = yearView;
  const breadcrumbs = buildYearBreadcrumbs(overview.year);
  const shellMeta: ShellMetaDto = {
    rulesVersion: meta.rulesVersion,
    supportedSolarRange: meta.supportedSolarRange,
    verifiedSolarRange: meta.verifiedSolarRange,
  };

  const highlightSourceIds = Array.from(
    new Set(overview.majorHolidays.flatMap((occ) => occ.sourceIds)),
  );

  return (
    <AppShell
      activeNav="year"
      breadcrumbs={breadcrumbs}
      vnToday={yearView.vnToday}
      meta={shellMeta}
    >
      <div className="lv-year-page" data-lv-screen="SCR-04" data-lv-year={overview.year}>
        <DateNavigator
          mode="year"
          vnToday={yearView.vnToday}
          year={overview.year}
          supportedRange={supportedRange}
          ariaLabel="Điều hướng năm dương lịch"
          className="lv-year-page__nav"
        />

        <section className="lv-year-overview" aria-labelledby="lv-year-heading">
          <svg
            className="lv-motif lv-year-overview__motif"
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

          <header className="lv-year-overview__header">
            <h1 id="lv-year-heading" className="lv-year-overview__heading lv-tabular">
              <CalendarDays
                size={24}
                strokeWidth={2}
                aria-hidden="true"
                className="lv-year-overview__icon"
              />
              <span>Lịch năm {overview.year}</span>
            </h1>

            <span
              className={`lv-year-overview__leap-badge${
                overview.isSolarLeapYear ? " lv-year-overview__leap-badge--leap" : ""
              }`}
              data-lv-year-leap={overview.isSolarLeapYear ? "true" : "false"}
            >
              {overview.isSolarLeapYear
                ? "Năm nhuận dương lịch · 366 ngày"
                : "Năm thường · 365 ngày"}
            </span>
          </header>

          <h2 className="lv-sr-only">Tổng quan 12 tháng năm {overview.year}</h2>

          <div className="lv-year-grid" data-lv-year-grid={overview.year}>
            {overview.months.map((monthSummary) => (
              <MiniMonthCalendar
                key={monthSummary.month}
                year={overview.year}
                monthSummary={monthSummary}
                todaySolar={yearView.vnToday}
              />
            ))}
          </div>

          <CalendarLegend variant="mini-year" className="lv-year-overview__legend" />
        </section>

        <YearHighlightsCard
          year={overview.year}
          majorHolidays={overview.majorHolidays}
          todaySolar={yearView.vnToday}
        />

        <SourceNote
          rulesVersion={meta.rulesVersion}
          sources={meta.sources}
          sourceIds={highlightSourceIds}
          headingLevel={2}
          className="lv-year-page__source"
        />
      </div>
    </AppShell>
  );
}
