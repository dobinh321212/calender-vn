import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildYearBreadcrumbs, YearPageView } from "@/features/year";
import { getVietnamToday, isGregorianLeapYear, parseYearRouteParam } from "@/lib/date";
import {
  buildBreadcrumbJsonLd,
  resolveSiteUrl,
  resolveYearRobotsMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { getCalendarMeta, getYearView } from "@/server/calendar";

export const dynamic = "force-dynamic";

export interface YearRouteProps {
  readonly params: Promise<{ readonly year: string }>;
}

export async function generateMetadata({ params }: YearRouteProps): Promise<Metadata> {
  const { year } = await params;
  const siteUrl = resolveSiteUrl();
  const parsed = parseYearRouteParam(year);

  if (!parsed.ok) {
    if (parsed.reason === "out-of-range") {
      return {
        metadataBase: new URL(siteUrl),
        title: "Năm ngoài phạm vi hỗ trợ — Lịch Việt",
        description:
          "Năm bạn yêu cầu nằm ngoài phạm vi năm hỗ trợ của Lịch Việt. Vui lòng chọn năm khác trong phạm vi hỗ trợ.",
        robots: { index: false, follow: false },
      };
    }

    return {
      metadataBase: new URL(siteUrl),
      title: "Năm không hợp lệ — Lịch Việt",
      description:
        "Đường dẫn lịch năm không hợp lệ trên Lịch Việt. Vui lòng chọn năm dương lịch gồm 4 chữ số hoặc quay về Hôm nay.",
      robots: { index: false, follow: false },
    };
  }

  const isLeap = isGregorianLeapYear(parsed.year);
  const yearTypeLabel = isLeap ? "Năm nhuận · 366 ngày" : "Năm thường · 365 ngày";

  const metaRes = await getCalendarMeta();
  if (!metaRes.ok) {
    return {
      metadataBase: new URL(siteUrl),
      title: `Lịch năm ${parsed.year} (${yearTypeLabel}) — Lịch Việt`,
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
  const title = `Lịch năm ${parsed.year} (${yearTypeLabel}) — Tổng quan 12 tháng Âm Dương — Lịch Việt`;
  const description = `Lịch tổng quan 12 tháng năm ${parsed.year} dương lịch (${isLeap ? "năm nhuận 366 ngày" : "365 ngày"}), đánh dấu ngày lễ, sự kiện quan trọng và liên kết nhanh sang từng tháng âm dương.`;

  const robots = resolveYearRobotsMetadata({
    year: parsed.year,
    currentVnYear,
    verifiedRange: meta.verifiedSolarRange,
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

export default async function YearPage({ params }: YearRouteProps) {
  const { year } = await params;
  const parsed = parseYearRouteParam(year);

  if (!parsed.ok) {
    notFound();
  }

  const yearViewRes = await getYearView(parsed.year);

  if (!yearViewRes.ok) {
    if (
      yearViewRes.code === "INVALID_DATE" ||
      yearViewRes.code === "OUT_OF_SUPPORTED_RANGE" ||
      yearViewRes.code === "INVALID_LEAP_MONTH" ||
      yearViewRes.code === "INVALID_LUNAR_DAY"
    ) {
      notFound();
    }

    const vnToday = getVietnamToday();
    return (
      <YearPageView
        yearView={null}
        vnToday={vnToday}
        retryHref={parsed.canonicalPath}
        errorMessage={yearViewRes.message}
      />
    );
  }

  const yearView = yearViewRes.data.data;
  const siteUrl = resolveSiteUrl();
  const breadcrumbs = buildYearBreadcrumbs(yearView.overview.year);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbs, parsed.canonicalPath, siteUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <YearPageView yearView={yearView} vnToday={yearView.vnToday} />
    </>
  );
}
