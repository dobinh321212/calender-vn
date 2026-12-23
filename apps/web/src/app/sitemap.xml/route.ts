import type { NextResponse } from "next/server";
import {
  buildSitemapIndexXml,
  isPublicIndexingEnabled,
  resolveSiteUrl,
  SITEMAP_SUB_PATHS,
} from "@/lib/seo";
import { getSitemapDataset } from "@/server/calendar";
import { buildSitemapResponse } from "../_sitemap-helper";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const siteUrl = resolveSiteUrl();
  const datasetRes = await getSitemapDataset().catch(() => null);

  if (!datasetRes || !datasetRes.ok) {
    return buildSitemapResponse(buildSitemapIndexXml(siteUrl, []), false);
  }

  const dataset = datasetRes.data.data;
  const indexingEnabled = isPublicIndexingEnabled(process.env, dataset.meta.verifiedSolarRange);

  if (!indexingEnabled) {
    return buildSitemapResponse(buildSitemapIndexXml(siteUrl, []), false);
  }

  const entries = SITEMAP_SUB_PATHS.map((path) => ({
    path,
    ...(dataset.publishedAt ? { lastmod: dataset.publishedAt } : {}),
  }));

  return buildSitemapResponse(buildSitemapIndexXml(siteUrl, entries), true);
}
