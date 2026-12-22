import Link from "next/link";
import { ArrowLeftRight, CalendarOff, CalendarRange } from "lucide-react";
import { DateNavigator } from "@/components/calendar/DateNavigator";
import { AppShell, type ShellMetaDto } from "@/components/layout";
import type { SolarDateDto, SolarRangeDto } from "@/lib/calendar";
import { buildMonthPath, DEFAULT_SOLAR_YEAR_BOUNDS } from "@/lib/date";

export interface MonthRouteErrorViewProps {
  readonly kind: "out-of-range" | "invalid-date";
  readonly vnToday: SolarDateDto;
  readonly supportedRange?: SolarRangeDto;
  readonly meta?: ShellMetaDto;
}

/**
 * `SCR-07` error recovery view for `/lich-thang/*`:
 * - Distinguishes `out-of-range` vs `invalid-date` / `malformed` without
 *   reflecting raw user URL input (XSS-safe per `S14` TH-05).
 * - Renders `DateNavigator mode="month"` when `out-of-range` so users can jump
 *   directly to a supported month/year (`1901–2100`).
 */
export function MonthRouteErrorView({
  kind,
  vnToday,
  supportedRange = DEFAULT_SOLAR_YEAR_BOUNDS,
  meta,
}: MonthRouteErrorViewProps) {
  const currentMonthHref = buildMonthPath(vnToday.year, vnToday.month);
  const isOutOfRange = kind === "out-of-range";

  return (
    <AppShell activeNav="none" hideBreadcrumb vnToday={vnToday} meta={meta}>
      <section
        className="lv-status-page"
        aria-labelledby="lv-month-error-title"
        data-lv-screen="SCR-07"
        data-lv-error-kind={kind}
      >
        <div className="lv-status-page__card">
          <span className="lv-status-page__badge lv-status-page__badge--danger">
            {isOutOfRange ? (
              <CalendarRange size={15} strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <CalendarOff size={15} strokeWidth={2.2} aria-hidden="true" />
            )}
            <span>{isOutOfRange ? "404 · Ngoài phạm vi hỗ trợ" : "404 · Tháng không hợp lệ"}</span>
          </span>

          <h1 id="lv-month-error-title" className="lv-status-page__title">
            {isOutOfRange
              ? "Tháng bạn yêu cầu nằm ngoài phạm vi hỗ trợ"
              : "Tháng hoặc đường dẫn không hợp lệ"}
          </h1>

          <p className="lv-status-page__message">
            {isOutOfRange
              ? `Lịch Việt hiện hỗ trợ tra cứu lịch âm dương từ năm ${supportedRange.minSolarYear} đến hết năm ${supportedRange.maxSolarYear}. Vui lòng chọn một tháng trong phạm vi này hoặc quay về Lịch tháng hiện tại.`
              : "Đường dẫn lịch tháng phải đúng định dạng /lich-thang/YYYY/MM với tháng từ 01 đến 12 (không hỗ trợ tháng 00 hay tháng 13). Hệ thống không tự động sửa tháng sai."}
          </p>

          {isOutOfRange ? (
            <div className="lv-status-page__nav">
              <p className="lv-status-page__nav-hint">
                Chọn tháng trong phạm vi{" "}
                <span className="lv-tabular">
                  {supportedRange.minSolarYear}–{supportedRange.maxSolarYear}
                </span>
                :
              </p>
              <DateNavigator
                mode="month"
                vnToday={vnToday}
                year={vnToday.year}
                month={vnToday.month}
                supportedRange={supportedRange}
                todayHref={currentMonthHref}
                ariaLabel="Chọn tháng trong phạm vi hỗ trợ"
              />
            </div>
          ) : null}

          <div className="lv-status-page__actions">
            <Link href={currentMonthHref} className="lv-btn lv-btn--primary">
              <span>Về Lịch tháng hiện tại</span>
            </Link>
            <Link href="/" className="lv-btn lv-btn--secondary">
              <span>Về Hôm nay</span>
            </Link>
            <Link href="/doi-ngay-am-duong" className="lv-btn lv-btn--soft">
              <ArrowLeftRight size={16} strokeWidth={2} aria-hidden="true" />
              <span>Đổi ngày</span>
            </Link>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
