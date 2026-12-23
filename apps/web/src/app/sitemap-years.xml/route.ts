import type { NextResponse } from "next/server";
import { buildHolidaysPath, buildYearPath } from "@/lib/date";
import { computeActiveIndexYears, type SitemapUrlInput } from "@/lib/seo";
import { renderSubSitemapXmlResponse } from "../_sitemap-helper";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  return renderSubSitemapXmlResponse((dataset) => {
    const years = computeActiveIndexYears(dataset.vnToday.year, dataset.meta.verifiedSolarRange);
    const urls: SitemapUrlInput[] = [];

    for (const year of years) {
      urls.push({
        path: buildYearPath(year),
        ...(dataset.publishedAt ? { lastmod: dataset.publishedAt } : {}),
      });
      urls.push({
        path: buildHolidaysPath(year),
        ...(dataset.publishedAt ? { lastmod: dataset.publishedAt } : {}),
      });
    }

    return urls;
  });
}
