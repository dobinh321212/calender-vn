import type { Metadata } from "next";
import { DayRouteErrorView } from "@/features/day";
import { DEFAULT_SOLAR_YEAR_BOUNDS, getVietnamToday } from "@/lib/date";
import { resolveSiteUrl } from "@/lib/seo";
import { getCalendarMeta } from "@/server/calendar";

export const dynamic = "force-dynamic";

export interface DayStatusRouteProps {
  readonly params: Promise<{ readonly kind: string }>;
}

function normalizeStatusKind(rawKind: string): "out-of-range" | "invalid-date" {
  return rawKind === "out-of-range" ? "out-of-range" : "invalid-date";
}

export async function generateMetadata({ params }: DayStatusRouteProps): Promise<Metadata> {
  const { kind } = await params;
  const siteUrl = resolveSiteUrl();
  const resolvedKind = normalizeStatusKind(kind);

  if (resolvedKind === "out-of-range") {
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

/**
 * Internal `SCR-07` error rendering route targeted via `proxy.ts` rewrite (`status: 404`)
 * so `curl` and non-JS clients receive HTTP `404`, `noindex, nofollow`, and full SSR HTML `<body>`.
 */
export default async function DayStatusRoutePage({ params }: DayStatusRouteProps) {
  const { kind } = await params;
  const resolvedKind = normalizeStatusKind(kind);
  const vnToday = getVietnamToday();

  const metaRes = await getCalendarMeta().catch(() => null);
  const meta = metaRes && metaRes.ok ? metaRes.data.data : undefined;

  const supportedRange = meta?.supportedSolarRange ?? DEFAULT_SOLAR_YEAR_BOUNDS;
  const shellMeta = meta
    ? {
        rulesVersion: meta.rulesVersion,
        supportedSolarRange: meta.supportedSolarRange,
        verifiedSolarRange: meta.verifiedSolarRange,
      }
    : undefined;

  return (
    <DayRouteErrorView
      kind={resolvedKind}
      vnToday={vnToday}
      supportedRange={supportedRange}
      meta={shellMeta}
    />
  );
}
