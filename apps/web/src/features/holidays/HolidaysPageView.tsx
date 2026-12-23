import Link from "next/link";
import { AlertTriangle, CalendarDays, RefreshCw } from "lucide-react";
import { SourceNote } from "@/components/calendar/day";
import { AppShell, type BreadcrumbItem, type ShellMetaDto } from "@/components/layout";
import type { HolidayCategoryFilterDto, HolidaysViewDto, SolarDateDto } from "@/lib/calendar";
import { buildHolidaysPath } from "@/lib/date";
import { HolidaysInteractiveClient } from "./HolidaysInteractiveClient";

export interface HolidaysPageViewProps {
  readonly holidaysView: HolidaysViewDto | null;
  readonly vnToday: SolarDateDto;
  readonly initialCategory?: HolidayCategoryFilterDto;
  readonly initialIncludeMonthly?: boolean;
  readonly invalidFilterQuery?: boolean;
  readonly retryHref?: string;
  readonly errorMessage?: string;
}

/**
 * Builds the 2-level breadcrumb trail for `SCR-06` matching `BreadcrumbList` JSON-LD 1:1:
 * `Trang chủ` (`/`) › `Ngày lễ năm YYYY`
 */
export function buildHolidaysBreadcrumbs(year: number): readonly BreadcrumbItem[] {
  return [{ label: "Trang chủ", href: "/" }, { label: `Ngày lễ năm ${year}` }];
}

/**
 * Full `SCR-06` Holidays Page presentation view (`/ngay-le/YYYY`):
 * - `AppShell` with `activeNav="holidays"` and 2-level Breadcrumb.
 * - `HolidaysInteractiveClient` (`DateNavigator mode="holidays"`, 4 category filter pills,
 *   `includeMonthly` toggle, dynamic official override banner, monthly grouped list).
 * - `SourceNote` displaying published `RuleSource` provenance & cultural disclaimer.
 * - Safe `503` `DATA_UNAVAILABLE` fallback without fabricating holiday/official-override data.
 */
export function HolidaysPageView({
  holidaysView,
  vnToday,
  initialCategory = "all",
  initialIncludeMonthly = false,
  invalidFilterQuery = false,
  retryHref,
  errorMessage,
}: HolidaysPageViewProps) {
  if (!holidaysView) {
    return (
      <AppShell activeNav="holidays" hideBreadcrumb vnToday={vnToday}>
        <section
          className="lv-status-page"
          role="alert"
          aria-labelledby="lv-holidays-unavailable-title"
          data-lv-screen="SCR-07"
          data-lv-holidays-state="unavailable"
        >
          <div className="lv-status-page__card">
            <span className="lv-status-page__badge lv-status-page__badge--danger">
              <AlertTriangle size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>503 · Tạm thời gián đoạn dữ liệu</span>
            </span>

            <h1 id="lv-holidays-unavailable-title" className="lv-status-page__title">
              Chưa thể tải danh sách ngày lễ
            </h1>

            <p className="lv-status-page__message">
              {errorMessage ??
                "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Hệ thống không hiển thị ngày lễ hoặc lịch nghỉ bù giả định."}
            </p>

            <div className="lv-status-page__actions">
              <Link
                href={retryHref ?? buildHolidaysPath(vnToday.year)}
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

  const breadcrumbs = buildHolidaysBreadcrumbs(holidaysView.year);
  const shellMeta: ShellMetaDto = {
    rulesVersion: holidaysView.meta.rulesVersion,
    supportedSolarRange: holidaysView.meta.supportedSolarRange,
    verifiedSolarRange: holidaysView.meta.verifiedSolarRange,
  };

  const usedSourceIds = Array.from(new Set(holidaysView.items.flatMap((occ) => occ.sourceIds)));

  return (
    <AppShell
      activeNav="holidays"
      breadcrumbs={breadcrumbs}
      vnToday={holidaysView.vnToday}
      meta={shellMeta}
    >
      <HolidaysInteractiveClient
        year={holidaysView.year}
        items={holidaysView.items}
        hasOfficialOverrides={holidaysView.hasOfficialOverrides}
        counts={holidaysView.counts}
        vnToday={holidaysView.vnToday}
        supportedRange={holidaysView.supportedRange}
        rulesVersion={holidaysView.meta.rulesVersion}
        initialCategory={initialCategory}
        initialIncludeMonthly={initialIncludeMonthly}
        invalidFilterQuery={invalidFilterQuery}
      />

      <SourceNote
        rulesVersion={holidaysView.meta.rulesVersion}
        sources={holidaysView.sources}
        sourceIds={usedSourceIds}
        headingLevel={2}
        className="lv-holidays-page__source"
      />
    </AppShell>
  );
}
