import Link from "next/link";
import { AlertTriangle, BookOpen, CalendarDays, RefreshCw } from "lucide-react";
import { SourceNote } from "@/components/calendar/day";
import { AppShell, type BreadcrumbItem, type ShellMetaDto } from "@/components/layout";
import type { CalendarMetaDto, LunarMonthsDto, SolarDateDto } from "@/lib/calendar";
import { ConverterInteractiveClient } from "./ConverterInteractiveClient";

export interface ConverterPageViewProps {
  readonly meta: CalendarMetaDto | null;
  readonly vnToday: SolarDateDto;
  readonly initialLunarMonths?: LunarMonthsDto | null;
  readonly errorMessage?: string;
}

/**
 * Builds the 2-level breadcrumb trail for `SCR-05` matching `BreadcrumbList` JSON-LD 1:1:
 * `Trang chủ` (`/`) › `Đổi ngày âm dương`
 */
export function buildConverterBreadcrumbs(): readonly BreadcrumbItem[] {
  return [{ label: "Trang chủ", href: "/" }, { label: "Đổi ngày âm dương" }];
}

/**
 * Full `SCR-05` Converter Page presentation view (`/doi-ngay-am-duong`):
 * - `AppShell` with `activeNav="converter"` and 2-level Breadcrumb.
 * - Centered `ConverterInteractiveClient` (single `<h1>` `"Đổi ngày âm dương"` + `ConverterResultCard`).
 * - Methodology note (`Asia/Ho_Chi_Minh UTC+7`, `astronomy-engine`, explicit `isLeapMonth` without `month = 13`,
 *   link `/gioi-thieu#phuong-phap`) + `SourceNote` with real `meta.sources` & `meta.rulesVersion`.
 * - Safe `503` `DATA_UNAVAILABLE` fallback without fabricating conversion results.
 */
export function ConverterPageView({
  meta,
  vnToday,
  initialLunarMonths,
  errorMessage,
}: ConverterPageViewProps) {
  if (!meta) {
    return (
      <AppShell activeNav="converter" hideBreadcrumb vnToday={vnToday}>
        <section
          className="lv-status-page"
          role="alert"
          aria-labelledby="lv-converter-unavailable-title"
          data-lv-screen="SCR-07"
          data-lv-converter-state="unavailable"
        >
          <div className="lv-status-page__card">
            <span className="lv-status-page__badge lv-status-page__badge--danger">
              <AlertTriangle size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>503 · Tạm thời gián đoạn dữ liệu</span>
            </span>

            <h1 id="lv-converter-unavailable-title" className="lv-status-page__title">
              Chưa thể tải công cụ đổi ngày âm dương
            </h1>

            <p className="lv-status-page__message">
              {errorMessage ??
                "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Hệ thống không hiển thị hoặc tính nhẩm dữ liệu âm dương giả định."}
            </p>

            <div className="lv-status-page__actions">
              <Link href="/doi-ngay-am-duong" className="lv-btn lv-btn--primary">
                <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
                <span>Thử lại</span>
              </Link>
              <Link href="/" className="lv-btn lv-btn--secondary">
                <span>Về Hôm nay</span>
              </Link>
              <Link href="/lich-thang" className="lv-btn lv-btn--soft">
                <CalendarDays size={16} strokeWidth={2} aria-hidden="true" />
                <span>Lịch tháng hiện tại</span>
              </Link>
            </div>
          </div>
        </section>
      </AppShell>
    );
  }

  const breadcrumbs = buildConverterBreadcrumbs();
  const shellMeta: ShellMetaDto = {
    rulesVersion: meta.rulesVersion,
    supportedSolarRange: meta.supportedSolarRange,
    verifiedSolarRange: meta.verifiedSolarRange,
  };
  const sourceIds = meta.sources.map((source) => source.sourceKey);

  return (
    <AppShell activeNav="converter" breadcrumbs={breadcrumbs} vnToday={vnToday} meta={shellMeta}>
      <div className="lv-converter-page" data-lv-screen="SCR-05">
        <ConverterInteractiveClient
          supportedRange={meta.supportedSolarRange}
          initialLunarMonths={initialLunarMonths}
        />

        <section className="lv-converter-notes" aria-labelledby="lv-converter-method-heading">
          <div className="lv-converter-notes__header">
            <BookOpen
              size={18}
              strokeWidth={2}
              aria-hidden="true"
              className="lv-converter-notes__icon"
            />
            <h2 id="lv-converter-method-heading" className="lv-converter-notes__heading">
              Ghi chú phương pháp tính
            </h2>
          </div>

          <ul className="lv-converter-notes__list">
            <li>
              Mọi phép chuyển đổi sử dụng ngày dân dụng theo chuẩn múi giờ Việt Nam{" "}
              <strong>Asia/Ho_Chi_Minh (UTC+7)</strong>.
            </li>
            <li>
              Điểm Sóc (ngày Mùng 1) và Trung khí được xác định theo thuật toán thiên văn{" "}
              <code>astronomy-engine</code> (quy chuẩn kiểm chứng C03–C05) trong phạm vi dương lịch{" "}
              <span className="lv-tabular">
                {meta.supportedSolarRange.minSolarYear}–{meta.supportedSolarRange.maxSolarYear}
              </span>
              .
            </li>
            <li>
              Tháng nhuận âm lịch được biểu diễn tường minh bằng tùy chọn{" "}
              <strong>Tháng nhuận</strong> (cờ <code>isLeapMonth</code>), không sử dụng số tháng 13
              và không tự động sửa ngày không tồn tại.
            </li>
          </ul>

          <div className="lv-converter-notes__footer">
            <Link href="/gioi-thieu#phuong-phap" className="lv-converter-notes__link">
              Xem chi tiết phương pháp tính
            </Link>
          </div>
        </section>

        <SourceNote
          rulesVersion={meta.rulesVersion}
          sources={meta.sources}
          sourceIds={sourceIds}
          headingLevel={2}
          className="lv-converter-source"
        />
      </div>
    </AppShell>
  );
}
