import type { Metadata } from "next";
import { HomePageView } from "@/features/home";
import {
  formatLunarSubtitleVi,
  formatSolarDateDdMmYyyy,
  getWeekdayLabelVi,
  type HomeViewDto,
} from "@/lib/calendar";
import { getVietnamToday } from "@/lib/date";
import { isPublicIndexingEnabled, resolveSiteUrl, serializeJsonLd } from "@/lib/seo";
import { getHomeView } from "@/server/calendar";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = resolveSiteUrl();
  const homeResult = await getHomeView();

  if (!homeResult.ok) {
    return {
      metadataBase: new URL(siteUrl),
      title: "Lịch Việt — Tra cứu Lịch Vạn Niên Việt Nam",
      description:
        "Website tra cứu Lịch Vạn Niên Việt Nam theo chuẩn múi giờ Asia/Ho_Chi_Minh: lịch âm dương, lịch tháng, lịch năm, đổi ngày và ngày lễ.",
      alternates: { canonical: "/" },
      robots: { index: false, follow: false },
    };
  }

  const allowIndexing = isPublicIndexingEnabled(
    process.env,
    homeResult.data.data.meta.verifiedSolarRange,
  );
  const robots = allowIndexing ? { index: true, follow: true } : { index: false, follow: false };

  const { todaySolar, today } = homeResult.data.data;
  const solarDdMmYyyy = formatSolarDateDdMmYyyy(todaySolar);
  const weekdayLabel = getWeekdayLabelVi(today.dayInfo.weekday);
  const lunarSubtitle = formatLunarSubtitleVi(today.dayInfo.lunar);

  const canChiSnippet =
    today.dayInfo.canChi.status === "verified"
      ? ` Ngày ${today.dayInfo.canChi.value.day}, tháng ${today.dayInfo.canChi.value.month}, năm ${today.dayInfo.canChi.value.year}.`
      : "";

  const title = `Lịch Việt — Lịch Âm Dương Hôm Nay (${solarDdMmYyyy})`;
  const description = `Hôm nay ${weekdayLabel}, ${solarDdMmYyyy} dương lịch nhằm ${lunarSubtitle} âm lịch.${canChiSnippet} Xem lịch tháng, đổi ngày âm dương và ngày lễ Việt Nam.`;

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      url: "/",
      title,
      description,
      siteName: "Lịch Việt",
    },
    robots,
  };
}

export default async function HomePage() {
  const homeResult = await getHomeView();
  const fallbackToday = getVietnamToday();

  const homeView: HomeViewDto | null = homeResult.ok ? homeResult.data.data : null;
  const siteUrl = resolveSiteUrl();

  const webSiteJsonLd = homeView
    ? {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "Lịch Việt",
        url: siteUrl,
        inLanguage: "vi-VN",
      }
    : null;

  return (
    <>
      {webSiteJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(webSiteJsonLd) }}
        />
      ) : null}
      <HomePageView
        homeView={homeView}
        fallbackToday={fallbackToday}
        errorMessage={homeResult.ok ? undefined : homeResult.message}
      />
    </>
  );
}
