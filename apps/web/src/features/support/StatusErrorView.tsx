import Link from "next/link";
import { AlertTriangle, ArrowLeftRight, CalendarOff, CalendarRange, RefreshCw } from "lucide-react";
import { DateNavigator } from "@/components/calendar/DateNavigator";
import { AppShell, type ShellMetaDto } from "@/components/layout";
import type { SolarDateDto, SolarRangeDto } from "@/lib/calendar";
import { buildMonthPath, DEFAULT_SOLAR_YEAR_BOUNDS } from "@/lib/date";

export type StatusErrorKind =
  | "not-found-404"
  | "invalid-date-404"
  | "out-of-range-404"
  | "unexpected-500"
  | "service-unavailable-503";

export interface StatusErrorViewProps {
  readonly kind: StatusErrorKind;
  readonly vnToday?: SolarDateDto;
  readonly supportedRange?: SolarRangeDto;
  readonly meta?: ShellMetaDto;
  readonly title?: string;
  readonly message?: string;
  readonly retryHref?: string;
  readonly onRetry?: () => void;
  readonly requestId?: string;
  readonly headingId?: string;
}

interface StatusPreset {
  readonly badge: string;
  readonly title: string;
  readonly message: string;
}

function getStatusPreset(kind: StatusErrorKind, supportedRange: SolarRangeDto): StatusPreset {
  switch (kind) {
    case "not-found-404":
      return {
        badge: "404 · Không tìm thấy",
        title: "Không tìm thấy trang hoặc ngày bạn yêu cầu",
        message:
          "Đường dẫn không tồn tại, sai định dạng chuẩn (YYYY-MM-DD), ngày không có thật trên lịch Dương (như 29/02 ở năm không nhuận hoặc 30/02), hoặc vượt ngoài phạm vi năm hỗ trợ của Lịch Việt. Hệ thống không tự động chuyển sang ngày khác khi ngày nhập vào không hợp lệ.",
      };
    case "invalid-date-404":
      return {
        badge: "404 · Ngày không hợp lệ",
        title: "Ngày hoặc đường dẫn không hợp lệ",
        message:
          "Đường dẫn ngày phải đúng định dạng YYYY-MM-DD và là ngày có thật trên lịch Dương (ví dụ tháng 2 không có ngày 29 ở năm không nhuận hoặc ngày 30/31). Hệ thống không tự động chuyển sang ngày khác.",
      };
    case "out-of-range-404":
      return {
        badge: "404 · Ngoài phạm vi hỗ trợ",
        title: "Ngày bạn yêu cầu nằm ngoài phạm vi hỗ trợ",
        message: `Lịch Việt hiện hỗ trợ tra cứu lịch âm dương từ năm ${supportedRange.minSolarYear} đến hết năm ${supportedRange.maxSolarYear}. Vui lòng chọn một ngày trong phạm vi này hoặc quay về Hôm nay.`,
      };
    case "unexpected-500":
      return {
        badge: "500 · Sự cố hệ thống",
        title: "Đã xảy ra sự cố hệ thống",
        message:
          "Hệ thống gặp sự cố ngoài dự kiến khi xử lý yêu cầu. Bạn vui lòng thử tải lại hoặc quay về trang Hôm nay để tiếp tục tra cứu.",
      };
    case "service-unavailable-503":
      return {
        badge: "503 · Tạm thời gián đoạn dữ liệu",
        title: "Chưa thể tải dữ liệu từ máy chủ",
        message:
          "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Hệ thống không hiển thị ngày âm lịch hoặc thông tin văn hóa giả định.",
      };
  }
}

function sanitizeRequestId(requestId?: string): string | null {
  if (!requestId) {
    return null;
  }
  const trimmed = requestId.trim();
  if (/^[A-Za-z0-9_-]{4,64}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

/**
 * Unified `SCR-07` error & recovery view for `404`, `Out-of-Range`, `500`, and `503`.
 * - `activeNav="none"`, `hideBreadcrumb={true}` (per `SCR-00` & `SCR-07`).
 * - Never exposes stack traces, SQL, file paths, or raw URL input.
 */
export function StatusErrorView({
  kind,
  vnToday,
  supportedRange = DEFAULT_SOLAR_YEAR_BOUNDS,
  meta,
  title,
  message,
  retryHref,
  onRetry,
  requestId,
  headingId = "lv-error-title",
}: StatusErrorViewProps) {
  const preset = getStatusPreset(kind, supportedRange);
  const resolvedTitle = title ?? preset.title;
  const resolvedMessage = message ?? preset.message;
  const safeRequestId = sanitizeRequestId(requestId);
  const monthHref = vnToday ? buildMonthPath(vnToday.year, vnToday.month) : "/lich-thang";

  const isOutOfRange = kind === "out-of-range-404";
  const isServerError = kind === "unexpected-500" || kind === "service-unavailable-503";

  return (
    <AppShell activeNav="none" hideBreadcrumb vnToday={vnToday} meta={meta}>
      <section
        className="lv-status-page"
        aria-labelledby={headingId}
        data-lv-screen="SCR-07"
        data-lv-error-kind={kind}
      >
        <div className="lv-status-page__card">
          <div className="lv-status-page__header">
            <div className="lv-status-page__icon-wrap" aria-hidden="true">
              {isOutOfRange ? (
                <CalendarRange size={28} strokeWidth={1.9} />
              ) : isServerError ? (
                <AlertTriangle size={28} strokeWidth={1.9} />
              ) : (
                <CalendarOff size={28} strokeWidth={1.9} />
              )}
            </div>

            <div className="lv-status-page__summary">
              <span className="lv-status-page__badge lv-status-page__badge--danger">
                <span>{preset.badge}</span>
              </span>

              <h1 id={headingId} className="lv-status-page__title">
                {resolvedTitle}
              </h1>
            </div>
          </div>

          <p className="lv-status-page__message">{resolvedMessage}</p>

          {safeRequestId ? (
            <p className="lv-status-page__ref lv-tabular">Mã tham chiếu: {safeRequestId}</p>
          ) : null}

          {isOutOfRange && vnToday ? (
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
            {kind === "unexpected-500" && onRetry ? (
              <>
                <button type="button" onClick={onRetry} className="lv-btn lv-btn--primary">
                  Thử lại
                </button>
                <Link href="/" className="lv-btn lv-btn--secondary">
                  Về Hôm nay
                </Link>
              </>
            ) : kind === "service-unavailable-503" ? (
              <>
                <Link href={retryHref ?? "/"} className="lv-btn lv-btn--primary">
                  <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
                  <span>Thử lại</span>
                </Link>
                <Link href="/" className="lv-btn lv-btn--secondary">
                  Về Hôm nay
                </Link>
                <Link href="/doi-ngay-am-duong" className="lv-btn lv-btn--soft">
                  <ArrowLeftRight size={16} strokeWidth={2} aria-hidden="true" />
                  <span>Đổi ngày</span>
                </Link>
              </>
            ) : (
              <>
                <Link href="/" className="lv-btn lv-btn--primary">
                  Về Hôm nay
                </Link>
                <Link href={monthHref} className="lv-btn lv-btn--secondary">
                  Xem Lịch tháng
                </Link>
                <Link href="/doi-ngay-am-duong" className="lv-btn lv-btn--soft">
                  Đổi ngày
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
