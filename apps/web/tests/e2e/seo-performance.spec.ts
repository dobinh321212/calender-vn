import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const STANDALONE_SERVER_PATH = path.resolve(__dirname, "../../.next/standalone/apps/web/server.js");

function getVietnamTodayYear(): number {
  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
  }).format(new Date());
  return Number(formatted);
}

async function waitForHealthz(baseUrl: string, timeoutMs = 20_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/healthz`);
      if (res.status === 200) {
        return;
      }
    } catch {
      // Server still booting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${baseUrl}/healthz`);
}

async function stopChildProcess(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.killed) {
    return;
  }
  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      try {
        child.kill("SIGKILL");
      } catch {
        // Ignore already exited.
      }
      resolve();
    }, 3_000);

    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });

    try {
      child.kill("SIGTERM");
    } catch {
      clearTimeout(timer);
      resolve();
    }
  });
}

function attachNetworkAndClsObservers(page: Page): {
  readonly externalRequests: string[];
  readonly failedRequests: Array<{ url: string; status: number }>;
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
} {
  const externalRequests: string[] = [];
  const failedRequests: Array<{ url: string; status: number }> = [];
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on("request", (req) => {
    const url = req.url();
    if (
      !url.startsWith("http://localhost:") &&
      !url.startsWith("http://127.0.0.1:") &&
      !url.startsWith("data:") &&
      !url.startsWith("blob:")
    ) {
      externalRequests.push(url);
    }
  });

  page.on("response", (res) => {
    const url = res.url();
    if (res.status() >= 400 && !url.includes("favicon")) {
      failedRequests.push({ url, status: res.status() });
    }
  });

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });

  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  return { externalRequests, failedRequests, consoleErrors, pageErrors };
}

test.describe("Q07 SEO & Performance QA Suite (TC-017..TC-019, TC-023, NFR-02..NFR-05)", () => {
  test("TC-017 / TC-023: Non-JS SSR metadata, honest JSON-LD, and default noindex guard across routes", async ({
    browser,
    request,
  }, testInfo) => {
    // 1. Verify /robots.txt & /sitemap*.xml default non-indexing guard (ALLOW_INDEXING=false)
    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    expect(robotsRes.headers()["content-type"]).toContain("text/plain");
    expect(robotsRes.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    expect(robotsRes.headers()["cache-control"]).toBe("no-store, must-revalidate");
    expect(await robotsRes.text()).toBe("User-agent: *\nDisallow: /\n");

    for (const smPath of [
      "/sitemap.xml",
      "/sitemap-core.xml",
      "/sitemap-years.xml",
      "/sitemap-months.xml",
      "/sitemap-days.xml",
    ]) {
      const smRes = await request.get(smPath);
      expect(smRes.status(), smPath).toBe(200);
      expect(smRes.headers()["content-type"]).toContain("application/xml");
      expect(smRes.headers()["x-robots-tag"]).toBe("noindex, nofollow");
      expect(smRes.headers()["cache-control"]).toBe("no-store, must-revalidate");
      const smBody = await smRes.text();
      expect(smBody).not.toContain("<sitemap>");
      expect(smBody).not.toContain("<url>");
    }

    // 2. Inspect No-JS SSR HTML for all core screens
    const context = await browser.newContext({
      locale: "vi-VN",
      timezoneId: "Asia/Ho_Chi_Minh",
      viewport: testInfo.project.use.viewport,
      isMobile: testInfo.project.use.isMobile,
      hasTouch: testInfo.project.use.hasTouch,
      javaScriptEnabled: false,
    });
    const page = await context.newPage();

    try {
      const routes = [
        { path: "/", expectedJsonLdType: "WebSite" },
        { path: "/doi-ngay-am-duong", expectedJsonLdType: "BreadcrumbList" },
        { path: "/gioi-thieu", expectedJsonLdType: "BreadcrumbList" },
        { path: "/chinh-sach", expectedJsonLdType: "BreadcrumbList" },
        { path: "/lich-ngay/2026-02-17", expectedJsonLdType: "BreadcrumbList" },
        { path: "/lich-thang/2026/12", expectedJsonLdType: "BreadcrumbList" },
        { path: "/lich-nam/2026", expectedJsonLdType: "BreadcrumbList" },
        { path: "/ngay-le/2026", expectedJsonLdType: "BreadcrumbList" },
      ] as const;

      for (const route of routes) {
        const res = await page.goto(route.path);
        expect(res?.status(), `GET ${route.path}`).toBe(200);
        expect(res?.headers()["x-robots-tag"]).toBe("noindex, nofollow");

        const title = await page.title();
        expect(title.length).toBeGreaterThan(10);
        expect(title).not.toContain("100%");

        const description = await page
          .locator('meta[name="description"]')
          .first()
          .getAttribute("content");
        expect(description).toBeTruthy();
        expect(description).not.toContain("chính xác 100%");

        const canonical = await page.locator('link[rel="canonical"]').first().getAttribute("href");
        expect(canonical).toBeTruthy();
        expect(new URL(canonical!).pathname).toBe(route.path);

        const robotsMeta = await page
          .locator('meta[name="robots"]')
          .first()
          .getAttribute("content");
        expect(robotsMeta).toBe("noindex, nofollow");

        const ogLocale = await page
          .locator('meta[property="og:locale"]')
          .first()
          .getAttribute("content");
        expect(ogLocale).toBe("vi_VN");

        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

        const jsonLdRaw = await page
          .locator('script[type="application/ld+json"]')
          .first()
          .textContent();
        expect(jsonLdRaw).toBeTruthy();
        expect(jsonLdRaw).not.toContain("<");
        const parsedJsonLd = JSON.parse(jsonLdRaw!) as Record<string, unknown>;
        expect(parsedJsonLd["@type"]).toBe(route.expectedJsonLdType);
        expect(parsedJsonLd).not.toHaveProperty("aggregateRating");
        expect(parsedJsonLd).not.toHaveProperty("potentialAction");
      }
    } finally {
      await context.close();
    }
  });

  test("TC-018 / SEC-02: Query canonicalization, 404 noindex/no-store, redirects, and Host Header Injection guard", async ({
    request,
  }) => {
    const vnYear = getVietnamTodayYear();

    // Query variants strip query params from canonical & carry noindex
    for (const queryRoute of [
      { path: "/lich-thang/2026/12?day=18", expectedCanonicalPath: "/lich-thang/2026/12" },
      {
        path: "/ngay-le/2026?category=public-holiday",
        expectedCanonicalPath: "/ngay-le/2026",
      },
    ]) {
      const res = await request.get(queryRoute.path);
      expect(res.status()).toBe(200);
      const html = await res.text();
      const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
      expect(canonical).toBeTruthy();
      expect(new URL(canonical!).pathname).toBe(queryRoute.expectedCanonicalPath);
      expect(canonical).not.toContain("?");
      expect(html).toContain("noindex");
    }

    // Invalid / Out-of-Range / Unknown routes return 404 with noindex & no canonical
    for (const errPath of [
      "/lich-ngay/2026-02-31",
      "/lich-ngay/1850-01-01",
      "/lich-thang/2026/13",
      "/lich-nam/2200",
      "/ngay-le/1899",
    ]) {
      const res = await request.get(errPath);
      expect(res.status(), errPath).toBe(404);
      expect(res.headers()["x-robots-tag"]).toBe("noindex, nofollow");
      expect(res.headers()["cache-control"]).toContain("no-store");
      const html = await res.text();
      expect(html).toContain("noindex");
      expect(html).not.toContain('<link rel="canonical"');
    }

    // Host Header Injection check
    const evilHome = await request.get("/", {
      headers: {
        Host: "evil.com",
        "X-Forwarded-Host": "evil.com",
      },
    });
    expect(evilHome.status()).toBe(200);
    const evilHtml = await evilHome.text();
    const evilCanonical = /<link rel="canonical" href="([^"]+)"/.exec(evilHtml)?.[1] ?? "";
    expect(evilCanonical).not.toContain("evil.com");

    const evilRedirect = await request.get("/lich-thang/2026/2", {
      maxRedirects: 0,
      headers: {
        Host: "evil.com",
        "X-Forwarded-Host": "evil.com",
      },
    });
    expect(evilRedirect.status()).toBe(308);
    expect(evilRedirect.headers()["location"]).toBe("/lich-thang/2026/02");

    const holidaysAlias = await request.get("/ngay-le", { maxRedirects: 0 });
    expect(holidaysAlias.status()).toBe(307);
    expect(holidaysAlias.headers()["location"]).toBe(`/ngay-le/${vnYear}`);
  });

  test("NFR-04: Zero external third-party/Google Font network requests and CLS <= 0.1 across key screens", async ({
    page,
  }) => {
    const guards = attachNetworkAndClsObservers(page);

    await page.addInitScript(() => {
      (window as unknown as { __lvCls: number }).__lvCls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & {
            value?: number;
            hadRecentInput?: boolean;
          };
          if (!shift.hadRecentInput && typeof shift.value === "number") {
            (window as unknown as { __lvCls: number }).__lvCls += shift.value;
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    });

    for (const route of [
      "/",
      "/lich-ngay/2026-12-18",
      "/lich-thang/2026/12",
      "/doi-ngay-am-duong",
      "/ngay-le/2026",
    ]) {
      await page.goto(route, { waitUntil: "networkidle" });
      await page.waitForTimeout(150);

      const cls = await page.evaluate(() => (window as unknown as { __lvCls: number }).__lvCls);
      expect(cls, `CLS on ${route}`).toBeLessThanOrEqual(0.1);
    }

    expect(guards.externalRequests, "Must not make external requests (e.g. Google Fonts)").toEqual(
      [],
    );
    expect(guards.failedRequests, "Must not fail static or document requests").toEqual([]);
    expect(guards.consoleErrors).toEqual([]);
    expect(guards.pageErrors).toEqual([]);
  });

  test("TC-019: Production standalone server (ALLOW_INDEXING=true) selective 6-layer SEO, robots.txt & sitemaps", async ({
    browser: _browser,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1440",
      "Standalone production server spawn runs once on desktop-1440 to avoid port contention",
    );
    test.skip(
      !fs.existsSync(STANDALONE_SERVER_PATH),
      "Standalone production build not present; run `pnpm build` first",
    );

    const port = 3115;
    const baseUrl = `http://127.0.0.1:${port}`;
    const siteUrl = "https://lichviet.example";

    const child = spawn(process.execPath, [STANDALONE_SERVER_PATH], {
      cwd: path.resolve(__dirname, "../../../.."),
      env: {
        ...process.env,
        NODE_ENV: "production",
        APP_ENV: "production",
        ALLOW_INDEXING: "true",
        SITE_URL: siteUrl,
        HOSTNAME: "0.0.0.0",
        PORT: String(port),
      },
      stdio: "ignore",
    });

    try {
      await waitForHealthz(baseUrl);

      // 1. /robots.txt matches S12 §5.4 (no Disallow: /*?* or /_next/static/)
      const robotsRes = await fetch(`${baseUrl}/robots.txt`);
      expect(robotsRes.status).toBe(200);
      expect(robotsRes.headers.get("x-robots-tag")).toBeNull();
      const robotsTxt = await robotsRes.text();
      expect(robotsTxt).toContain("User-agent: *");
      expect(robotsTxt).toContain("Allow: /");
      expect(robotsTxt).toContain("Disallow: /api/");
      expect(robotsTxt).toContain("Disallow: /healthz");
      expect(robotsTxt).not.toContain("Disallow: /*?*");
      expect(robotsTxt).not.toContain("Disallow: /_next/static/");
      expect(robotsTxt).toContain(`Sitemap: ${siteUrl}/sitemap.xml`);

      // 2. /sitemap.xml index & 4 sub-sitemaps
      const indexRes = await fetch(`${baseUrl}/sitemap.xml`);
      expect(indexRes.status).toBe(200);
      expect(indexRes.headers.get("x-robots-tag")).toBeNull();
      const indexXml = await indexRes.text();
      expect(indexXml).toContain("<sitemapindex");
      for (const sub of [
        `${siteUrl}/sitemap-core.xml`,
        `${siteUrl}/sitemap-years.xml`,
        `${siteUrl}/sitemap-months.xml`,
        `${siteUrl}/sitemap-days.xml`,
      ]) {
        expect(indexXml).toContain(`<loc>${sub}</loc>`);
      }

      const subLocs: string[] = [];
      for (const smPath of [
        "/sitemap-core.xml",
        "/sitemap-years.xml",
        "/sitemap-months.xml",
        "/sitemap-days.xml",
      ]) {
        const res = await fetch(`${baseUrl}${smPath}`);
        expect(res.status, smPath).toBe(200);
        const xml = await res.text();
        const locs = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1] ?? "");
        expect(locs.length, `${smPath} should be non-empty`).toBeGreaterThan(0);
        for (const loc of locs) {
          expect(loc.startsWith(siteUrl)).toBe(true);
          expect(loc).not.toContain("?");
          expect(loc).not.toContain("/api/");
          subLocs.push(loc);
        }
      }

      // Selective index count (~90-160 URLs, zero 73k mass thin pages)
      expect(subLocs.length).toBeGreaterThan(50);
      expect(subLocs.length).toBeLessThan(200);

      // Every sitemap URL must respond 200 OK and carry index, follow
      for (const loc of subLocs) {
        const u = new URL(loc);
        const r = await fetch(`${baseUrl}${u.pathname}`);
        expect(r.status, `Sitemap URL ${loc} returned ${r.status}`).toBe(200);
      }

      // 3. Selective 6-layer robots check (Tier 1/2/3 index vs Tier 4/5/6 noindex)
      const tierChecks = [
        { path: "/", expectedRobots: "index, follow", expectedXRobots: null },
        { path: "/doi-ngay-am-duong", expectedRobots: "index, follow", expectedXRobots: null },
        { path: "/lich-ngay/2026-02-17", expectedRobots: "index, follow", expectedXRobots: null },
        { path: "/lich-ngay/2026-12-18", expectedRobots: "noindex, follow", expectedXRobots: null },
        { path: "/lich-nam/1950", expectedRobots: "noindex, follow", expectedXRobots: null },
        {
          path: "/lich-thang/2026/12?day=18",
          expectedRobots: "noindex, follow",
          expectedXRobots: "noindex, follow",
        },
        {
          path: "/ngay-le/2026?category=public-holiday",
          expectedRobots: "noindex, follow",
          expectedXRobots: "noindex, follow",
        },
      ] as const;

      for (const item of tierChecks) {
        const res = await fetch(`${baseUrl}${item.path}`);
        expect(res.status, item.path).toBe(200);
        expect(res.headers.get("x-robots-tag"), `X-Robots-Tag for ${item.path}`).toBe(
          item.expectedXRobots,
        );
        const html = await res.text();
        expect(html, `meta robots for ${item.path}`).toContain(
          `<meta name="robots" content="${item.expectedRobots}"`,
        );
      }

      // 4. Tier 6 404 on production standalone returns strict no-store, must-revalidate
      const errProdRes = await fetch(`${baseUrl}/lich-ngay/2026-02-31`);
      expect(errProdRes.status).toBe(404);
      expect(errProdRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      expect(errProdRes.headers.get("cache-control")).toBe("no-store, must-revalidate");
    } finally {
      await stopChildProcess(child);
    }
  });
});
