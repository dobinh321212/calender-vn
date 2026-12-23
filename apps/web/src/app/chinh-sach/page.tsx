import type { Metadata } from "next";
import { buildPolicyBreadcrumbs, PolicyPageView } from "@/features/support";
import { getVietnamToday } from "@/lib/date";
import {
  buildBreadcrumbJsonLd,
  isPublicIndexingEnabled,
  resolveSiteUrl,
  resolveStaticPageRobotsMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { getCalendarMeta, readSupportEmailFromEnv } from "@/server/calendar";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = resolveSiteUrl();
  const title = "Chính sách dữ liệu & Quyền riêng tư — Lịch Việt";
  const description =
    "Chính sách không thu thập dữ liệu cá nhân (zero PII), chỉ dùng dữ liệu tham chiếu công khai và tuyên bố miễn trừ trách nhiệm dữ liệu văn hóa, ngày lễ trên Lịch Việt.";
  const metaRes = await getCalendarMeta().catch(() => null);
  const verifiedRange = metaRes && metaRes.ok ? metaRes.data.data.verifiedSolarRange : null;
  const robots = resolveStaticPageRobotsMetadata(
    isPublicIndexingEnabled(process.env, verifiedRange),
  );

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    alternates: {
      canonical: "/chinh-sach",
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      url: "/chinh-sach",
      title,
      description,
      siteName: "Lịch Việt",
    },
    robots,
  };
}

export default async function PolicyPage() {
  const vnToday = getVietnamToday();
  const supportEmail = readSupportEmailFromEnv();
  const metaRes = await getCalendarMeta().catch(() => null);
  const meta = metaRes && metaRes.ok ? metaRes.data.data : null;

  const siteUrl = resolveSiteUrl();
  const breadcrumbs = buildPolicyBreadcrumbs();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbs, "/chinh-sach", siteUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <PolicyPageView meta={meta} vnToday={vnToday} supportEmail={supportEmail} />
    </>
  );
}
