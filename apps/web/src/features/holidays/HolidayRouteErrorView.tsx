import Link from "next/link";
import { ArrowLeftRight, CalendarOff, CalendarRange } from "lucide-react";
import { DateNavigator } from "@/components/calendar/DateNavigator";
import { AppShell, type ShellMetaDto } from "@/components/layout";
import type { SolarDateDto, SolarRangeDto } from "@/lib/calendar";
import { buildHolidaysPath, DEFAULT_SOLAR_YEAR_BOUNDS } from "@/lib/date";

export interface HolidayRouteErrorViewProps {
  readonly kind: "out-of-range" | "invalid-date";
  readonly vnToday: SolarDateDto;
  readonly supportedRange?: SolarRangeDto;
  readonly meta?: ShellMetaDto;
}

/**
 * `SCR-07` error recovery view for `/ngay-le/*`:
 * - Distinguishes `out-of-range` vs `invalid-date` / `malformed` without
 *   reflecting raw user URL input (XSS-safe per `S14` TH-05).
 * - Renders `DateNavigator mode="holidays"` when `out-of-range` so users can jump
 *   directly to a supported year (`1901–2100`).
 */
export function HolidayRouteErrorView({
  kind,
  vnToday,
  supportedRange = DEFAULT_SOLAR_YEAR_BOUNDS,
  meta,
}: HolidayRouteErrorViewProps) {
  const currentHolidaysHref = buildHolidaysPath(vnToday.year);
  const isOutOfRange = kind === "out-of-range";

  return (
    <AppShell activeNav="none" hideBreadcrumb vnToday={vnToday} meta={meta}>
      <section
        className="lv-status-page"
        aria-labelledby="lv-holidays-error-title"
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
            <span>{isOutOfRange ? "404 · Ngoài phạm vi hỗ trợ" : "404 · Năm không hợp lệ"}</span>
          </span>

          <h1 id="lv-holidays-error-title" className="lv-status-page__title">
            {isOutOfRange
              ? "Năm bạn yêu cầu nằm ngoài phạm vi hỗ trợ"
              : "Năm hoặc đường dẫn ngày lễ không hợp lệ"}
          </h1>

          <p className="lv-status-page__message">
            {isOutOfRange
              ? `Lịch Việt hiện hỗ trợ tra cứu ngày lễ và lịch âm dương từ năm ${supportedRange.minSolarYear} đến hết năm ${supportedRange.maxSolarYear}. Vui lòng chọn một năm trong phạm vi này hoặc quay về Ngày lễ năm hiện tại.`
              : "Đường dẫn ngày lễ phải đúng định dạng /ngay-le/YYYY với năm dương lịch gồm 4 chữ số. Hệ thống không tự động sửa năm sai."}
          </p>

          {isOutOfRange ? (
            <div className="lv-status-page__nav">
              <p className="lv-status-page__nav-hint">
                Chọn năm trong phạm vi{" "}
                <span className="lv-tabular">
                  {supportedRange.minSolarYear}–{supportedRange.maxSolarYear}
                </span>
                :
              </p>
              <DateNavigator
                mode="holidays"
                vnToday={vnToday}
                year={vnToday.year}
                supportedRange={supportedRange}
                todayHref={currentHolidaysHref}
                ariaLabel="Chọn năm tra cứu ngày lễ trong phạm vi hỗ trợ"
              />
            </div>
          ) : null}

          <div className="lv-status-page__actions">
            <Link href={currentHolidaysHref} className="lv-btn lv-btn--primary">
              <span>Về Ngày lễ năm hiện tại</span>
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
