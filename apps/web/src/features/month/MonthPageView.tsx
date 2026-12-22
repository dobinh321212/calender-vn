import Link from "next/link";
import { AlertTriangle, CalendarDays, RefreshCw } from "lucide-react";
import { SourceNote } from "@/components/calendar/day";
import { AppShell, type BreadcrumbItem, type ShellMetaDto } from "@/components/layout";
import type { MonthViewDto, SolarDateDto } from "@/lib/calendar";
import { buildMonthPath, buildYearPath } from "@/lib/date";
import { MonthPageClient } from "./MonthPageClient";

export interface MonthPageViewProps {
  readonly monthView: MonthViewDto | null;
  readonly vnToday: SolarDateDto;
  readonly invalidDayQuery?: boolean;
  readonly retryHref?: string;
  readonly errorMessage?: string;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Builds the 3-level breadcrumb trail for `SCR-03` matching `BreadcrumbList` JSON-LD 1:1:
 * `Trang chủ` (`/`) › `Lịch năm YYYY` (`/lich-nam/YYYY`) › `Tháng MM/YYYY`
 */
export function buildMonthBreadcrumbs(year: number, month: number): readonly BreadcrumbItem[] {
  return [
    { label: "Trang chủ", href: "/" },
    { label: `Lịch năm ${year}`, href: buildYearPath(year) },
    { label: `Tháng ${pad2(month)}/${year}` },
  ];
}

/**
 * Full `SCR-03` Month Page presentation view (`/lich-thang/YYYY/MM`):
 * - Uses `AppShell` with `activeNav="month"` and 3-level Breadcrumb.
 * - Renders `MonthPageClient` (Desktop 70/30 `MonthGrid` + `SelectedDayDetailPanel` + `EventsInMonthCard`)
 *   and `SourceNote`.
 * - Falls back safely on `DATA_UNAVAILABLE` (`503`) without fabricating lunar data.
 */
export function MonthPageView({
  monthView,
  vnToday,
  invalidDayQuery = false,
  retryHref,
  errorMessage,
}: MonthPageViewProps) {
  if (!monthView) {
    return (
      <AppShell activeNav="month" hideBreadcrumb vnToday={vnToday}>
        <section
          className="lv-status-page"
          role="alert"
          aria-labelledby="lv-month-unavailable-title"
          data-lv-screen="SCR-07"
          data-lv-month-state="unavailable"
        >
          <div className="lv-status-page__card">
            <span className="lv-status-page__badge lv-status-page__badge--danger">
              <AlertTriangle size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>503 · Tạm thời gián đoạn dữ liệu</span>
            </span>

            <h1 id="lv-month-unavailable-title" className="lv-status-page__title">
              Chưa thể tải dữ liệu lịch tháng
            </h1>

            <p className="lv-status-page__message">
              {errorMessage ??
                "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Hệ thống không hiển thị ngày âm hoặc thông tin văn hóa giả định."}
            </p>

            <div className="lv-status-page__actions">
              <Link
                href={retryHref ?? buildMonthPath(vnToday.year, vnToday.month)}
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

  const { grid, meta, selectedDayInfo } = monthView;
  const breadcrumbs = buildMonthBreadcrumbs(grid.year, grid.month);
  const shellMeta: ShellMetaDto = {
    rulesVersion: meta.rulesVersion,
    supportedSolarRange: meta.supportedSolarRange,
    verifiedSolarRange: meta.verifiedSolarRange,
  };

  return (
    <AppShell
      activeNav="month"
      breadcrumbs={breadcrumbs}
      vnToday={monthView.todaySolar}
      meta={shellMeta}
    >
      <MonthPageClient monthView={monthView} invalidDayQuery={invalidDayQuery} />

      <SourceNote
        rulesVersion={meta.rulesVersion}
        sources={meta.sources}
        dayInfo={selectedDayInfo}
        headingLevel={2}
        className="lv-month-page__source"
      />
    </AppShell>
  );
}
