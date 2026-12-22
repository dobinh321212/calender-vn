import Link from "next/link";
import { AlertTriangle, CalendarDays, RefreshCw } from "lucide-react";
import { DateNavigator } from "@/components/calendar/DateNavigator";
import { DayHero, SourceNote } from "@/components/calendar/day";
import { AppShell, type ShellMetaDto } from "@/components/layout";
import {
  formatSolarDateDdMmYyyy,
  formatSolarDateIso,
  getWeekdayLabelVi,
  type HomeViewDto,
  type SolarDateDto,
} from "@/lib/calendar";
import { buildDayPath } from "@/lib/date";
import { HomeCompactMonthSection } from "./HomeCompactMonthSection";
import { HomeMidnightSync } from "./HomeMidnightSync";
import { UpcomingHolidaysCard } from "./UpcomingHolidaysCard";

export interface HomePageViewProps {
  readonly homeView: HomeViewDto | null;
  readonly fallbackToday?: SolarDateDto;
  readonly errorMessage?: string;
}

/**
 * Full `SCR-01` Homepage presentation view (`/`):
 * - Wraps `AppShell` with `activeNav="today"` and `hideBreadcrumb={true}`.
 * - Renders 1 semantic `<h1>`, `DateNavigator mode="day"`, `DayHero`,
 *   `HomeCompactMonthSection`, `UpcomingHolidaysCard`, and `SourceNote`.
 * - Falls back safely on `DATA_UNAVAILABLE` without fabricating lunar data.
 */
export function HomePageView({ homeView, fallbackToday, errorMessage }: HomePageViewProps) {
  if (!homeView) {
    return (
      <AppShell activeNav="today" hideBreadcrumb vnToday={fallbackToday}>
        <section
          className="lv-home-unavailable"
          role="alert"
          aria-labelledby="lv-home-unavailable-title"
          data-lv-home-state="unavailable"
        >
          <span className="lv-home-unavailable__badge">
            <AlertTriangle size={15} strokeWidth={2.2} aria-hidden="true" />
            <span>503 · Tạm thời gián đoạn dữ liệu</span>
          </span>

          <h1 id="lv-home-unavailable-title" className="lv-home-unavailable__title">
            Chưa thể tải dữ liệu lịch hôm nay
          </h1>

          <p className="lv-home-unavailable__message">
            {errorMessage ??
              "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Hệ thống không hiển thị ngày âm hoặc thông tin văn hóa giả định."}
          </p>

          <div className="lv-home-unavailable__actions">
            <Link href="/" className="lv-btn lv-btn--primary">
              <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
              <span>Thử lại</span>
            </Link>
            <Link href="/doi-ngay-am-duong" className="lv-btn lv-btn--secondary">
              <CalendarDays size={16} strokeWidth={2} aria-hidden="true" />
              <span>Đổi ngày âm dương</span>
            </Link>
            <Link href="/gioi-thieu#nguon-du-lieu" className="lv-btn lv-btn--soft">
              <span>Giới thiệu &amp; nguồn dữ liệu</span>
            </Link>
          </div>
        </section>
      </AppShell>
    );
  }

  const { todaySolar, nextVnMidnightUtcMs, today, monthGrid, upcomingHolidays, meta } = homeView;
  const shellMeta: ShellMetaDto = {
    rulesVersion: meta.rulesVersion,
    supportedSolarRange: meta.supportedSolarRange,
    verifiedSolarRange: meta.verifiedSolarRange,
  };

  const todayIso = formatSolarDateIso(todaySolar);
  const todayDdMmYyyy = formatSolarDateDdMmYyyy(todaySolar);
  const weekdayLabel = getWeekdayLabelVi(today.dayInfo.weekday);
  const todayDetailHref = buildDayPath(todaySolar);
  const prevHref = today.navigation.prevDate ? buildDayPath(today.navigation.prevDate) : null;
  const nextHref = today.navigation.nextDate ? buildDayPath(today.navigation.nextDate) : null;

  return (
    <AppShell activeNav="today" hideBreadcrumb vnToday={todaySolar} meta={shellMeta}>
      <HomeMidnightSync initialTodayIso={todayIso} nextVnMidnightUtcMs={nextVnMidnightUtcMs} />

      <h1 className="lv-sr-only">
        Hôm nay — Lịch Việt ({weekdayLabel}, {todayDdMmYyyy})
      </h1>

      <div className="lv-home-layout" data-lv-screen="SCR-01">
        <div className="lv-home-layout__primary">
          <DateNavigator
            mode="day"
            vnToday={todaySolar}
            selectedDate={todaySolar}
            supportedRange={meta.supportedSolarRange}
            prevHref={prevHref}
            nextHref={nextHref}
            hideTodayButton
            ariaLabel="Điều hướng ngày từ trang chủ"
            className="lv-home-date-nav"
          />

          <DayHero
            dayInfo={today.dayInfo}
            variant="home"
            headingLevel={2}
            detailHref={todayDetailHref}
            showCulturalSummary
            showMotif
          />

          <p className="lv-home-tz-note">
            Múi giờ chuẩn: <span className="lv-tabular">Asia/Ho_Chi_Minh (UTC+7)</span>
          </p>
        </div>

        <div className="lv-home-layout__secondary">
          <HomeCompactMonthSection
            initialGrid={monthGrid}
            todaySolar={todaySolar}
            supportedRange={meta.supportedSolarRange}
          />

          <UpcomingHolidaysCard upcomingHolidays={upcomingHolidays} todaySolar={todaySolar} />
        </div>
      </div>

      <SourceNote
        rulesVersion={meta.rulesVersion}
        sources={meta.sources}
        dayInfo={today.dayInfo}
        headingLevel={2}
        className="lv-home-source-note"
      />
    </AppShell>
  );
}
