import { NextResponse } from "next/server";
import {
  buildRobotsCacheControl,
  buildRobotsTxt,
  isPublicIndexingEnabled,
  resolveSiteUrl,
} from "@/lib/seo";
import { getCalendarMeta } from "@/server/calendar";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const siteUrl = resolveSiteUrl();
  const metaRes = await getCalendarMeta().catch(() => null);
  const verifiedRange = metaRes && metaRes.ok ? metaRes.data.data.verifiedSolarRange : null;
  const indexingEnabled = isPublicIndexingEnabled(process.env, verifiedRange);

  const headers: Record<string, string> = {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": buildRobotsCacheControl(indexingEnabled),
  };

  if (!indexingEnabled) {
    headers["X-Robots-Tag"] = "noindex, nofollow";
  }

  return new NextResponse(buildRobotsTxt(indexingEnabled, siteUrl), {
    status: 200,
    headers,
  });
}
