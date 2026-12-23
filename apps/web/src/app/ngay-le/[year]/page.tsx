import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  buildHolidaysBreadcrumbs,
  HolidaysPageView,
  parseHolidaysFilterQuery,
} from "@/features/holidays";
import { buildHolidaysPath, getVietnamToday, parseYearRouteParam } from "@/lib/date";
import {
  buildBreadcrumbJsonLd,
  resolveHolidaysRobotsMetadata,
  resolveSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";
import { getCalendarMeta, getHolidaysView } from "@/server/calendar";

export const dynamic = "force-dynamic";

export interface HolidaysYearRouteProps {
  readonly params: Promise<{ readonly year: string }>;
  readonly searchParams?: Promise<{
    readonly category?: string | string[];
    readonly includeMonthly?: string | string[];
  }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: HolidaysYearRouteProps): Promise<Metadata> {
  const { year } = await params;
  const siteUrl = resolveSiteUrl();
  const parsed = parseYearRouteParam(year);

  if (!parsed.ok) {
    if (parsed.reason === "out-of-range") {
      return {
        metadataBase: new URL(siteUrl),
        title: "Năm ngoài phạm vi hỗ trợ — Ngày lễ — Lịch Việt",
        description:
          "Năm bạn yêu cầu nằm ngoài phạm vi hỗ trợ của Lịch Việt. Vui lòng chọn năm khác trong phạm vi hỗ trợ.",
        robots: { index: false, follow: false },
      };
    }

    return {
      metadataBase: new URL(siteUrl),
      title: "Năm ngày lễ không hợp lệ — Lịch Việt",
      description:
        "Đường dẫn tra cứu ngày lễ không hợp lệ trên Lịch Việt. Vui lòng chọn năm dương lịch gồm 4 chữ số hoặc quay về Hôm nay.",
      robots: { index: false, follow: false },
    };
  }

  const canonicalPath = buildHolidaysPath(parsed.year);
  const resolvedSearch = searchParams ? await searchParams : undefined;
  const filterQuery = parseHolidaysFilterQuery(resolvedSearch);

  const metaRes = await getCalendarMeta();
  if (!metaRes.ok) {
    return {
      metadataBase: new URL(siteUrl),
      title: `Ngày lễ và sự kiện năm ${parsed.year} — Lịch Việt`,
      description:
        "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Vui lòng thử lại sau hoặc quay về trang chủ Lịch Việt.",
      alternates: {
        canonical: canonicalPath,
      },
      robots: { index: false, follow: false },
    };
  }

  const meta = metaRes.data.data;
  const currentVnYear = getVietnamToday().year;
  const title = `Ngày lễ và sự kiện năm ${parsed.year} — Lịch Việt`;
  const description = `Danh sách ngày lễ chính thức, ngày kỷ niệm và ngày truyền thống Việt Nam năm ${parsed.year} kèm ngày âm/dương quy đổi và nguồn tham chiếu.`;

  const robots = resolveHolidaysRobotsMetadata({
    year: parsed.year,
    currentVnYear,
    verifiedRange: meta.verifiedSolarRange,
    hasFilterQuery: filterQuery.hasFilterQuery,
  });

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      url: canonicalPath,
      title,
      description,
      siteName: "Lịch Việt",
    },
    robots,
  };
}

export default async function HolidaysYearPage({ params, searchParams }: HolidaysYearRouteProps) {
  const { year } = await params;
  const parsed = parseYearRouteParam(year);

  if (!parsed.ok) {
    notFound();
  }

  const canonicalPath = buildHolidaysPath(parsed.year);
  const resolvedSearch = searchParams ? await searchParams : undefined;
  const filterQuery = parseHolidaysFilterQuery(resolvedSearch);

  const holidaysViewRes = await getHolidaysView(parsed.year, {
    category: filterQuery.category,
    includeMonthly: filterQuery.includeMonthly,
  });

  if (!holidaysViewRes.ok) {
    if (
      holidaysViewRes.code === "INVALID_DATE" ||
      holidaysViewRes.code === "OUT_OF_SUPPORTED_RANGE" ||
      holidaysViewRes.code === "INVALID_LEAP_MONTH" ||
      holidaysViewRes.code === "INVALID_LUNAR_DAY"
    ) {
      notFound();
    }

    const vnToday = getVietnamToday();
    return (
      <HolidaysPageView
        holidaysView={null}
        vnToday={vnToday}
        retryHref={canonicalPath}
        errorMessage={holidaysViewRes.message}
      />
    );
  }

  const holidaysView = holidaysViewRes.data.data;
  const siteUrl = resolveSiteUrl();
  const breadcrumbs = buildHolidaysBreadcrumbs(holidaysView.year);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbs, canonicalPath, siteUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <HolidaysPageView
        holidaysView={holidaysView}
        vnToday={holidaysView.vnToday}
        initialCategory={filterQuery.category}
        initialIncludeMonthly={filterQuery.includeMonthly}
        invalidFilterQuery={filterQuery.invalidFilterQuery}
      />
    </>
  );
}
