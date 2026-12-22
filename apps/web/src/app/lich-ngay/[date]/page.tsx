import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildDayBreadcrumbs, DayDetailPageView } from "@/features/day";
import { formatLunarSubtitleVi, formatSolarDateDdMmYyyy, getWeekdayLabelVi } from "@/lib/calendar";
import { getVietnamToday, parseIsoDayRouteParam } from "@/lib/date";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  resolveDayRobotsMetadata,
  resolveSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";
import { getCalendarMeta, getDayViewBySolar } from "@/server/calendar";

export const dynamic = "force-dynamic";

export interface DayDetailRouteProps {
  readonly params: Promise<{ readonly date: string }>;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatTitleLunarPart(lunar: {
  readonly day: number;
  readonly month: number;
  readonly isLeapMonth: boolean;
}): string {
  const leapSuffix = lunar.isLeapMonth ? " nhuận" : "";
  return `${pad2(lunar.day)}/${pad2(lunar.month)}${leapSuffix} Âm lịch`;
}

export async function generateMetadata({ params }: DayDetailRouteProps): Promise<Metadata> {
  const { date } = await params;
  const siteUrl = resolveSiteUrl();
  const parsed = parseIsoDayRouteParam(date);

  if (!parsed.ok) {
    if (parsed.reason === "out-of-range") {
      return {
        metadataBase: new URL(siteUrl),
        title: "Ngày ngoài phạm vi hỗ trợ — Lịch Việt",
        description:
          "Ngày bạn yêu cầu nằm ngoài phạm vi năm hỗ trợ của Lịch Việt. Vui lòng chọn ngày khác trong phạm vi hỗ trợ.",
        robots: { index: false, follow: false },
      };
    }

    return {
      metadataBase: new URL(siteUrl),
      title: "Ngày không hợp lệ — Lịch Việt",
      description:
        "Đường dẫn hoặc ngày dương lịch không hợp lệ trên Lịch Việt. Vui lòng quay về Hôm nay hoặc chọn ngày khác.",
      robots: { index: false, follow: false },
    };
  }

  const [dayViewRes, metaRes] = await Promise.all([
    getDayViewBySolar(parsed.date),
    getCalendarMeta(),
  ]);

  if (!dayViewRes.ok) {
    if (dayViewRes.code === "OUT_OF_SUPPORTED_RANGE") {
      return {
        metadataBase: new URL(siteUrl),
        title: "Ngày ngoài phạm vi hỗ trợ — Lịch Việt",
        description:
          "Ngày bạn yêu cầu nằm ngoài phạm vi năm hỗ trợ của Lịch Việt. Vui lòng chọn ngày khác trong phạm vi hỗ trợ.",
        robots: { index: false, follow: false },
      };
    }

    if (dayViewRes.code === "INVALID_DATE") {
      return {
        metadataBase: new URL(siteUrl),
        title: "Ngày không hợp lệ — Lịch Việt",
        description: "Ngày dương lịch không tồn tại trên lịch Gregorian.",
        robots: { index: false, follow: false },
      };
    }

    return {
      metadataBase: new URL(siteUrl),
      title: `Lịch ngày ${formatSolarDateDdMmYyyy(parsed.date)} — Lịch Việt`,
      description:
        "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Vui lòng thử lại sau hoặc quay về trang chủ Lịch Việt.",
      alternates: { canonical: parsed.canonicalPath },
      robots: { index: false, follow: false },
    };
  }

  const { dayInfo } = dayViewRes.data.data;
  const solarDdMmYyyy = formatSolarDateDdMmYyyy(dayInfo.solar);
  const weekdayLabel = getWeekdayLabelVi(dayInfo.weekday);
  const lunarSubtitle = formatLunarSubtitleVi(dayInfo.lunar);
  const titleLunar = formatTitleLunarPart(dayInfo.lunar);

  const nonMonthlyHolidays = dayInfo.holidays.filter(
    (occ) => occ.significance !== "monthly-observance",
  );
  const holidayTitles = nonMonthlyHolidays.map((occ) => occ.title).join(", ");
  const holidaySnippet = holidayTitles.length > 0 ? ` Sự kiện: ${holidayTitles}.` : "";

  const canChiSnippet =
    dayInfo.canChi.status === "verified"
      ? ` Can Chi: ngày ${dayInfo.canChi.value.day}, tháng ${dayInfo.canChi.value.month}, năm ${dayInfo.canChi.value.year}.`
      : "";

  const title = `Lịch ngày ${solarDdMmYyyy} (${titleLunar}) — Lịch Việt`;
  const description = `${weekdayLabel}, ngày ${solarDdMmYyyy} dương lịch tương ứng ${lunarSubtitle} âm lịch.${holidaySnippet}${canChiSnippet}`;

  const currentVnYear = getVietnamToday().year;
  const verifiedRange = metaRes.ok ? metaRes.data.data.verifiedSolarRange : null;
  const robots = resolveDayRobotsMetadata({
    solar: dayInfo.solar,
    holidays: dayInfo.holidays,
    currentVnYear,
    verifiedRange,
  });

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    alternates: {
      canonical: parsed.canonicalPath,
    },
    openGraph: {
      type: "article",
      locale: "vi_VN",
      url: parsed.canonicalPath,
      title,
      description,
      siteName: "Lịch Việt",
    },
    robots,
  };
}

export default async function DayDetailPage({ params }: DayDetailRouteProps) {
  const { date } = await params;
  const parsed = parseIsoDayRouteParam(date);

  if (!parsed.ok) {
    notFound();
  }

  const [dayViewRes, metaRes] = await Promise.all([
    getDayViewBySolar(parsed.date),
    getCalendarMeta(),
  ]);

  if (!dayViewRes.ok) {
    if (
      dayViewRes.code === "INVALID_DATE" ||
      dayViewRes.code === "OUT_OF_SUPPORTED_RANGE" ||
      dayViewRes.code === "INVALID_LEAP_MONTH" ||
      dayViewRes.code === "INVALID_LUNAR_DAY"
    ) {
      notFound();
    }

    const vnToday = getVietnamToday();
    return (
      <DayDetailPageView
        dayView={null}
        vnToday={vnToday}
        retryHref={parsed.canonicalPath}
        errorMessage={dayViewRes.message}
      />
    );
  }

  const dayView = dayViewRes.data.data;
  const meta = metaRes.ok ? metaRes.data.data : undefined;
  const vnToday = getVietnamToday();
  const siteUrl = resolveSiteUrl();
  const canonicalUrl = buildCanonicalUrl(parsed.canonicalPath, siteUrl);
  const breadcrumbs = buildDayBreadcrumbs(dayView.dayInfo.solar);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbs, parsed.canonicalPath, siteUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <DayDetailPageView
        dayView={dayView}
        meta={meta}
        vnToday={vnToday}
        canonicalUrl={canonicalUrl}
      />
    </>
  );
}
