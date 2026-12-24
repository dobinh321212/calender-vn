import type { Metadata } from "next";
import { headers } from "next/headers";
import { StatusErrorView } from "@/features/support";
import { getVietnamToday } from "@/lib/date";
import { resolveSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(resolveSiteUrl()),
    title: "Tạm thời gián đoạn dữ liệu — Lịch Việt",
    description:
      "Dữ liệu quy tắc lịch tạm thời chưa sẵn sàng. Hệ thống không hiển thị ngày âm lịch hoặc thông tin văn hóa giả định.",
    robots: {
      index: false,
      follow: false,
    },
  };
}

/**
 * Internal `SCR-07` error rendering route targeted via `proxy.ts` rewrite (`status: 503`)
 * when `RuleRepository` / DB is unavailable and no LKG cache is active (`TC-020`, `S12` §2, `S14`).
 * Renders zero stack traces, zero SQL/DSN details, and zero fabricated lunar data.
 */
export default async function ServiceUnavailableStatusPage() {
  const vnToday = getVietnamToday();
  const requestHeaders = await headers();
  const requestId = requestHeaders.get("x-request-id") ?? undefined;

  return <StatusErrorView kind="service-unavailable-503" vnToday={vnToday} requestId={requestId} />;
}
