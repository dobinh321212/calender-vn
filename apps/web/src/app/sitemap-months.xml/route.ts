import type { NextResponse } from "next/server";
import { buildMonthPath } from "@/lib/date";
import { computeActiveIndexYears, type SitemapUrlInput } from "@/lib/seo";
import { renderSubSitemapXmlResponse } from "../_sitemap-helper";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  return renderSubSitemapXmlResponse((dataset) => {
    const years = computeActiveIndexYears(dataset.vnToday.year, dataset.meta.verifiedSolarRange);
    const urls: SitemapUrlInput[] = [];

    for (const year of years) {
      for (let month = 1; month <= 12; month += 1) {
        urls.push({
          path: buildMonthPath(year, month),
          ...(dataset.publishedAt ? { lastmod: dataset.publishedAt } : {}),
        });
      }
    }

    return urls;
  });
}
