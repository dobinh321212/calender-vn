import type { NextResponse } from "next/server";
import { renderSubSitemapXmlResponse } from "../_sitemap-helper";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  return renderSubSitemapXmlResponse((dataset) =>
    dataset.notableDayPaths.map((path) => ({
      path,
      ...(dataset.publishedAt ? { lastmod: dataset.publishedAt } : {}),
    })),
  );
}
