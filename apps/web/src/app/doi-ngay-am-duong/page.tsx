import type { Metadata } from "next";
import { buildConverterBreadcrumbs, ConverterPageView } from "@/features/converter";
import { getVietnamToday } from "@/lib/date";
import {
  buildBreadcrumbJsonLd,
  isPublicIndexingEnabled,
  resolveSiteUrl,
  resolveStaticPageRobotsMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { getCalendarMeta, getLunarMonthOptionsView } from "@/server/calendar";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = resolveSiteUrl();
  const metaRes = await getCalendarMeta();

  if (!metaRes.ok) {
    return {
      metadataBase: new URL(siteUrl),
      title: "Đổi ngày âm dương (1901–2100) — Lịch Việt",
      description:
        "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Vui lòng thử lại sau hoặc quay về trang chủ Lịch Việt.",
      alternates: {
        canonical: "/doi-ngay-am-duong",
      },
      robots: { index: false, follow: false },
    };
  }

  const meta = metaRes.data.data;
  const { minSolarYear, maxSolarYear } = meta.supportedSolarRange;
  const title = `Đổi ngày âm dương (${minSolarYear}–${maxSolarYear}) — Lịch Việt`;
  const description = `Công cụ chuyển đổi ngày dương lịch sang âm lịch và âm lịch sang dương lịch (hỗ trợ đầy đủ tháng nhuận) trong phạm vi ${minSolarYear}–${maxSolarYear} theo giờ Việt Nam (Asia/Ho_Chi_Minh, UTC+7).`;
  const robots = resolveStaticPageRobotsMetadata(
    isPublicIndexingEnabled(process.env, meta.verifiedSolarRange),
  );

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    alternates: {
      canonical: "/doi-ngay-am-duong",
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      url: "/doi-ngay-am-duong",
      title,
      description,
      siteName: "Lịch Việt",
    },
    robots,
  };
}

export default async function DoiNgayAmDuongPage() {
  const vnToday = getVietnamToday();
  const [metaRes, lunarMonthsRes] = await Promise.all([
    getCalendarMeta(),
    getLunarMonthOptionsView(vnToday.year),
  ]);

  if (!metaRes.ok) {
    return <ConverterPageView meta={null} vnToday={vnToday} errorMessage={metaRes.message} />;
  }

  const meta = metaRes.data.data;
  const initialLunarMonths = lunarMonthsRes.ok ? lunarMonthsRes.data.data : null;
  const siteUrl = resolveSiteUrl();
  const breadcrumbs = buildConverterBreadcrumbs();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbs, "/doi-ngay-am-duong", siteUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <ConverterPageView meta={meta} vnToday={vnToday} initialLunarMonths={initialLunarMonths} />
    </>
  );
}
