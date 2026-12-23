import type { Metadata } from "next";
import { AboutPageView, buildAboutBreadcrumbs } from "@/features/support";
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
  const metaRes = await getCalendarMeta().catch(() => null);

  if (!metaRes || !metaRes.ok) {
    return {
      metadataBase: new URL(siteUrl),
      title: "Giới thiệu & Phương pháp tính lịch — Lịch Việt",
      description:
        "Phương pháp tính lịch âm dương Việt Nam theo múi giờ chuẩn Asia/Ho_Chi_Minh (UTC+7), phạm vi năm hỗ trợ và nguồn dữ liệu đối chiếu.",
      alternates: {
        canonical: "/gioi-thieu",
      },
      robots: { index: false, follow: false },
    };
  }

  const meta = metaRes.data.data;
  const title = "Giới thiệu & Phương pháp tính lịch — Lịch Việt";
  const description = `Phương pháp tính lịch âm dương Việt Nam (Asia/Ho_Chi_Minh, UTC+7), phạm vi năm hỗ trợ ${meta.supportedSolarRange.minSolarYear}–${meta.supportedSolarRange.maxSolarYear}, nguồn dữ liệu đối chiếu (phiên bản ${meta.rulesVersion}) và tuyên bố văn hóa dân gian.`;
  const robots = resolveStaticPageRobotsMetadata(
    isPublicIndexingEnabled(process.env, meta.verifiedSolarRange),
  );

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    alternates: {
      canonical: "/gioi-thieu",
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      url: "/gioi-thieu",
      title,
      description,
      siteName: "Lịch Việt",
    },
    robots,
  };
}

export default async function AboutPage() {
  const vnToday = getVietnamToday();
  const supportEmail = readSupportEmailFromEnv();
  const metaRes = await getCalendarMeta().catch(() => null);

  if (!metaRes || !metaRes.ok) {
    return (
      <AboutPageView
        meta={null}
        vnToday={vnToday}
        supportEmail={supportEmail}
        errorMessage={metaRes && !metaRes.ok ? metaRes.message : undefined}
      />
    );
  }

  const meta = metaRes.data.data;
  const siteUrl = resolveSiteUrl();
  const breadcrumbs = buildAboutBreadcrumbs();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbs, "/gioi-thieu", siteUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <AboutPageView meta={meta} vnToday={vnToday} supportEmail={supportEmail} />
    </>
  );
}
