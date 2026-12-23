import { NextResponse } from "next/server";
import {
  buildNoStoreCacheControl,
  buildSitemapCacheControl,
  buildUrlSetXml,
  isPublicIndexingEnabled,
  resolveSiteUrl,
  type SitemapUrlInput,
} from "@/lib/seo";
import { getSitemapDataset, type SitemapDatasetDto } from "@/server/calendar";

export function buildSitemapResponse(xml: string, indexingEnabled: boolean): NextResponse {
  const headers: Record<string, string> = {
    "Content-Type": "application/xml; charset=utf-8",
    "Cache-Control": indexingEnabled ? buildSitemapCacheControl(true) : buildNoStoreCacheControl(),
  };

  if (!indexingEnabled) {
    headers["X-Robots-Tag"] = "noindex, nofollow";
  }

  return new NextResponse(xml, {
    status: 200,
    headers,
  });
}

export async function renderSubSitemapXmlResponse(
  buildUrls: (dataset: SitemapDatasetDto) => readonly SitemapUrlInput[],
): Promise<NextResponse> {
  const siteUrl = resolveSiteUrl();
  const datasetRes = await getSitemapDataset().catch(() => null);

  if (!datasetRes || !datasetRes.ok) {
    return buildSitemapResponse(buildUrlSetXml([], siteUrl), false);
  }

  const dataset = datasetRes.data.data;
  const indexingEnabled = isPublicIndexingEnabled(process.env, dataset.meta.verifiedSolarRange);

  if (!indexingEnabled) {
    return buildSitemapResponse(buildUrlSetXml([], siteUrl), false);
  }

  const urls = buildUrls(dataset);
  return buildSitemapResponse(buildUrlSetXml(urls, siteUrl), true);
}
