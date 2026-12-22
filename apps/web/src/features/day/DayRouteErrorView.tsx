import Link from "next/link";
import { CalendarOff, CalendarRange, ArrowLeftRight } from "lucide-react";
import { DateNavigator } from "@/components/calendar/DateNavigator";
import { AppShell, type ShellMetaDto } from "@/components/layout";
import type { SolarDateDto, SolarRangeDto } from "@/lib/calendar";
import { buildMonthPath, DEFAULT_SOLAR_YEAR_BOUNDS } from "@/lib/date";

export interface DayRouteErrorViewProps {
  readonly kind: "out-of-range" | "invalid-date";
  readonly vnToday: SolarDateDto;
  readonly supportedRange?: SolarRangeDto;
  readonly meta?: ShellMetaDto;
}

/**
 * `SCR-07` error recovery view for `/lich-ngay/[date]`:
 * - Distinguishes `out-of-range` vs `invalid-date` / `malformed` without
 *   reflecting raw user URL input (XSS-safe per `S14` TH-05) and without
 *   auto-normalizing impossible Gregorian dates.
 * - Hides Breadcrumb (`hideBreadcrumb={true}`) and uses `activeNav="none"`.
 */
export function DayRouteErrorView({
  kind,
  vnToday,
  supportedRange = DEFAULT_SOLAR_YEAR_BOUNDS,
  meta,
}: DayRouteErrorViewProps) {
  const monthHref = buildMonthPath(vnToday.year, vnToday.month);
  const isOutOfRange = kind === "out-of-range";

  return (
    <AppShell activeNav="none" hideBreadcrumb vnToday={vnToday} meta={meta}>
      <section
        className="lv-status-page"
        aria-labelledby="lv-error-title"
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
            <span>{isOutOfRange ? "404 · Ngoài phạm vi hỗ trợ" : "404 · Ngày không hợp lệ"}</span>
          </span>

          <h1 id="lv-error-title" className="lv-status-page__title">
            {isOutOfRange
              ? "Ngày bạn yêu cầu nằm ngoài phạm vi hỗ trợ"
              : "Ngày hoặc đường dẫn không hợp lệ"}
          </h1>

          <p className="lv-status-page__message">
            {isOutOfRange
              ? `Lịch Việt hiện hỗ trợ tra cứu lịch âm dương từ năm ${supportedRange.minSolarYear} đến hết năm ${supportedRange.maxSolarYear}. Vui lòng chọn một ngày trong phạm vi này hoặc quay về Hôm nay.`
              : "Đường dẫn ngày phải đúng định dạng YYYY-MM-DD và là ngày có thật trên lịch Dương (ví dụ tháng 2 không có ngày 29 ở năm không nhuận hoặc ngày 30/31). Hệ thống không tự động chuyển sang ngày khác."}
          </p>

          {isOutOfRange ? (
            <div className="lv-status-page__nav">
              <p className="lv-status-page__nav-hint">
                Chọn ngày trong phạm vi{" "}
                <span className="lv-tabular">
                  {supportedRange.minSolarYear}–{supportedRange.maxSolarYear}
                </span>
                :
              </p>
              <DateNavigator
                mode="day"
                vnToday={vnToday}
                selectedDate={vnToday}
                supportedRange={supportedRange}
                todayHref="/"
                ariaLabel="Chọn ngày trong phạm vi hỗ trợ"
              />
            </div>
          ) : null}

          <div className="lv-status-page__actions">
            <Link href="/" className="lv-btn lv-btn--primary">
              <span>Về Hôm nay</span>
            </Link>
            <Link href={monthHref} className="lv-btn lv-btn--secondary">
              <span>Xem Lịch tháng</span>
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
