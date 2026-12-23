import type { NextResponse } from "next/server";
import { CORE_SITEMAP_PATHS } from "@/lib/seo";
import { renderSubSitemapXmlResponse } from "../_sitemap-helper";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  return renderSubSitemapXmlResponse((dataset) =>
    CORE_SITEMAP_PATHS.map((path) => ({
      path,
      ...(dataset.publishedAt ? { lastmod: dataset.publishedAt } : {}),
    })),
  );
}
