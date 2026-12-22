import Link from "next/link";
import { AlertTriangle, CalendarDays, RefreshCw } from "lucide-react";
import { DateNavigator } from "@/components/calendar/DateNavigator";
import { DayHero, DayInfoCard, HourTable, SourceNote } from "@/components/calendar/day";
import { AppShell, type BreadcrumbItem, type ShellMetaDto } from "@/components/layout";
import {
  formatSolarDateDdMmYyyy,
  formatSolarDateIso,
  type CalendarMetaDto,
  type DayViewDto,
  type SolarDateDto,
} from "@/lib/calendar";
import { buildDayPath, buildMonthPath, buildYearPath } from "@/lib/date";

export interface DayDetailPageViewProps {
  readonly dayView: DayViewDto | null;
  readonly meta?: CalendarMetaDto;
  readonly vnToday: SolarDateDto;
  readonly canonicalUrl?: string;
  readonly retryHref?: string;
  readonly errorMessage?: string;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Builds the 4-level breadcrumb trail for `SCR-02` matching `BreadcrumbList` JSON-LD 1:1.
 */
export function buildDayBreadcrumbs(solar: SolarDateDto): readonly BreadcrumbItem[] {
  const monthLabel = `Tháng ${pad2(solar.month)}/${solar.year}`;
  const dayLabel = `Ngày ${formatSolarDateDdMmYyyy(solar)}`;

  return [
    { label: "Trang chủ", href: "/" },
    { label: `Lịch năm ${solar.year}`, href: buildYearPath(solar.year) },
    { label: monthLabel, href: buildMonthPath(solar.year, solar.month, solar.day) },
    { label: dayLabel },
  ];
}

/**
 * Full `SCR-02` Day Detail presentation view (`/lich-ngay/YYYY-MM-DD`):
 * - Uses `AppShell` with `activeNav="none"` (never underlines "Hôm nay" on fixed day routes).
 * - Renders 4-level Breadcrumb, `DateNavigator mode="day"`, Desktop 2-column grid
 *   (`DayHero` `headingLevel={1}` left + `DayInfoCard` right), full-width `HourTable`
 *   (13 segments `H1-civil-day` or `CulturalUnavailableBlock`), and `SourceNote`.
 * - Falls back safely on `DATA_UNAVAILABLE` (`503`) without fabricating lunar dates.
 */
export function DayDetailPageView({
  dayView,
  meta,
  vnToday,
  canonicalUrl,
  retryHref,
  errorMessage,
}: DayDetailPageViewProps) {
  if (!dayView) {
    return (
      <AppShell activeNav="none" hideBreadcrumb vnToday={vnToday}>
        <section
          className="lv-status-page"
          role="alert"
          aria-labelledby="lv-day-unavailable-title"
          data-lv-screen="SCR-07"
          data-lv-day-state="unavailable"
        >
          <div className="lv-status-page__card">
            <span className="lv-status-page__badge lv-status-page__badge--danger">
              <AlertTriangle size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>503 · Tạm thời gián đoạn dữ liệu</span>
            </span>

            <h1 id="lv-day-unavailable-title" className="lv-status-page__title">
              Chưa thể tải dữ liệu chi tiết ngày
            </h1>

            <p className="lv-status-page__message">
              {errorMessage ??
                "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Hệ thống không hiển thị ngày âm hoặc thông tin văn hóa giả định."}
            </p>

            <div className="lv-status-page__actions">
              <Link href={retryHref ?? "/lich-ngay"} className="lv-btn lv-btn--primary">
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

  const { dayInfo, navigation } = dayView;
  const breadcrumbs = buildDayBreadcrumbs(dayInfo.solar);
  const shellMeta: ShellMetaDto | undefined = meta
    ? {
        rulesVersion: meta.rulesVersion,
        supportedSolarRange: meta.supportedSolarRange,
        verifiedSolarRange: meta.verifiedSolarRange,
      }
    : undefined;

  const supportedRange = meta?.supportedSolarRange ?? { minSolarYear: 1901, maxSolarYear: 2100 };
  const prevHref = navigation.prevDate ? buildDayPath(navigation.prevDate) : null;
  const nextHref = navigation.nextDate ? buildDayPath(navigation.nextDate) : null;
  const monthHref = buildMonthPath(dayInfo.solar.year, dayInfo.solar.month, dayInfo.solar.day);
  const resolvedCanonicalUrl = canonicalUrl ?? buildDayPath(dayInfo.solar);
  const isoDate = formatSolarDateIso(dayInfo.solar);

  return (
    <AppShell activeNav="none" breadcrumbs={breadcrumbs} vnToday={vnToday} meta={shellMeta}>
      <div className="lv-day-page" data-lv-screen="SCR-02" data-lv-day-iso={isoDate}>
        <DateNavigator
          mode="day"
          vnToday={vnToday}
          selectedDate={dayInfo.solar}
          supportedRange={supportedRange}
          prevHref={prevHref}
          nextHref={nextHref}
          todayHref="/"
          ariaLabel="Điều hướng ngày dương lịch"
          className="lv-day-page__nav"
        />

        <div className="lv-day-page__grid">
          <div className="lv-day-page__primary">
            <DayHero
              dayInfo={dayInfo}
              variant="detail"
              headingLevel={1}
              canonicalUrl={resolvedCanonicalUrl}
              monthHref={monthHref}
              showCulturalSummary={false}
              showMotif
            />
          </div>

          <div className="lv-day-page__secondary">
            <DayInfoCard dayInfo={dayInfo} headingLevel={2} />
          </div>
        </div>

        <HourTable
          auspiciousHours={dayInfo.auspiciousHours}
          headingLevel={2}
          className="lv-day-page__hours"
        />

        <SourceNote
          rulesVersion={meta?.rulesVersion ?? dayInfo.rulesVersion}
          sources={meta?.sources ?? []}
          dayInfo={dayInfo}
          headingLevel={2}
          className="lv-day-page__source"
        />
      </div>
    </AppShell>
  );
}
