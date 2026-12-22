import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { buildMonthBreadcrumbs, MonthPageView } from "@/features/month";
import {
  buildMonthPath,
  getVietnamToday,
  parseMonthDayQueryParam,
  parseMonthRouteParams,
} from "@/lib/date";
import {
  buildBreadcrumbJsonLd,
  resolveMonthRobotsMetadata,
  resolveSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";
import { getCalendarMeta, getMonthView } from "@/server/calendar";

export const dynamic = "force-dynamic";

export interface MonthRouteProps {
  readonly params: Promise<{ readonly year: string; readonly month: string }>;
  readonly searchParams?: Promise<{ readonly day?: string | string[] }>;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export async function generateMetadata({
  params,
  searchParams,
}: MonthRouteProps): Promise<Metadata> {
  const { year, month } = await params;
  const siteUrl = resolveSiteUrl();
  const parsed = parseMonthRouteParams(year, month);

  if (!parsed.ok) {
    if (parsed.reason === "out-of-range") {
      return {
        metadataBase: new URL(siteUrl),
        title: "Tháng ngoài phạm vi hỗ trợ — Lịch Việt",
        description:
          "Tháng bạn yêu cầu nằm ngoài phạm vi năm hỗ trợ của Lịch Việt. Vui lòng chọn tháng khác trong phạm vi hỗ trợ.",
        robots: { index: false, follow: false },
      };
    }

    return {
      metadataBase: new URL(siteUrl),
      title: "Tháng không hợp lệ — Lịch Việt",
      description:
        "Đường dẫn lịch tháng không hợp lệ trên Lịch Việt. Vui lòng chọn tháng từ 01 đến 12 hoặc quay về Hôm nay.",
      robots: { index: false, follow: false },
    };
  }

  const resolvedSearch = searchParams ? await searchParams : undefined;
  const hasDayQuery = resolvedSearch?.day !== undefined;

  const metaRes = await getCalendarMeta();
  if (!metaRes.ok) {
    return {
      metadataBase: new URL(siteUrl),
      title: `Lịch tháng ${pad2(parsed.month)} năm ${parsed.year} — Lịch Việt`,
      description:
        "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Vui lòng thử lại sau hoặc quay về trang chủ Lịch Việt.",
      alternates: {
        canonical: parsed.canonicalPath,
      },
      robots: { index: false, follow: false },
    };
  }

  const meta = metaRes.data.data;
  const currentVnYear = getVietnamToday().year;
  const mm = pad2(parsed.month);
  const title = `Lịch tháng ${mm} năm ${parsed.year} (Âm Dương) — Lịch Việt`;
  const description = `Xem lịch vạn niên tháng ${mm} năm ${parsed.year} đầy đủ 7 ngày trong tuần (Thứ Hai – Chủ nhật), tra cứu ngày âm lịch, ngày rằm, mùng một và các ngày lễ trong tháng.`;

  const robots = resolveMonthRobotsMetadata({
    year: parsed.year,
    currentVnYear,
    verifiedRange: meta.verifiedSolarRange,
    hasDayQuery,
  });

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    alternates: {
      canonical: parsed.canonicalPath,
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      url: parsed.canonicalPath,
      title,
      description,
      siteName: "Lịch Việt",
    },
    robots,
  };
}

export default async function MonthPage({ params, searchParams }: MonthRouteProps) {
  const { year, month } = await params;
  const parsed = parseMonthRouteParams(year, month);

  if (!parsed.ok) {
    notFound();
  }

  const resolvedSearch = searchParams ? await searchParams : undefined;
  const dayQuery = parseMonthDayQueryParam(resolvedSearch?.day, parsed.year, parsed.month);

  if (parsed.needsCanonicalPadding) {
    if (dayQuery.status === "valid") {
      permanentRedirect(buildMonthPath(parsed.year, parsed.month, dayQuery.day));
    }
    permanentRedirect(parsed.canonicalPath);
  }

  const monthViewRes = await getMonthView(parsed.year, parsed.month, dayQuery.day);

  if (!monthViewRes.ok) {
    if (
      monthViewRes.code === "INVALID_DATE" ||
      monthViewRes.code === "OUT_OF_SUPPORTED_RANGE" ||
      monthViewRes.code === "INVALID_LEAP_MONTH" ||
      monthViewRes.code === "INVALID_LUNAR_DAY"
    ) {
      notFound();
    }

    const vnToday = getVietnamToday();
    return (
      <MonthPageView
        monthView={null}
        vnToday={vnToday}
        retryHref={parsed.canonicalPath}
        errorMessage={monthViewRes.message}
      />
    );
  }

  const monthView = monthViewRes.data.data;
  const siteUrl = resolveSiteUrl();
  const breadcrumbs = buildMonthBreadcrumbs(monthView.grid.year, monthView.grid.month);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbs, parsed.canonicalPath, siteUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <MonthPageView
        monthView={monthView}
        vnToday={monthView.todaySolar}
        invalidDayQuery={dayQuery.invalidDayQuery}
      />
    </>
  );
}
