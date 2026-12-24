import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const REPO_ROOT = path.resolve(__dirname, "../../../..");
const STANDALONE_SERVER_PATH = path.resolve(__dirname, "../../.next/standalone/apps/web/server.js");
const STATIC_CHUNKS_DIR = path.resolve(__dirname, "../../.next/static");

const LEAK_FORBIDDEN_PATTERNS: readonly RegExp[] = [
  /ECONNREFUSED/i,
  /PrismaClient/i,
  /mysql:\/\//i,
  /mariadb:\/\//i,
  /\bSELECT\s+\*?\s+FROM\b/i,
  /\bINSERT\s+INTO\b/i,
  /\/workspace\/apps\/web/i,
  /CHANGE_ME_LOCAL/i,
  /INTERNAL_REVALIDATE_TOKEN/i,
  /MIGRATOR_DATABASE_URL/i,
  /\bat\s+[A-Za-z0-9_.$]+\s+\([^)]+\.(?:ts|tsx|js|mjs):\d+:\d+\)/,
];

function assertNoInternalLeak(payload: string, contextLabel: string): void {
  for (const pattern of LEAK_FORBIDDEN_PATTERNS) {
    expect(payload, `${contextLabel} leaked pattern ${pattern}`).not.toMatch(pattern);
  }
}

function collectFilesRecursively(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) {
    return out;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFilesRecursively(fullPath, out);
    } else if (entry.isFile()) {
      out.push(fullPath);
    }
  }
  return out;
}

interface StandaloneProcessHandle {
  readonly child: ChildProcess;
  readonly getLogs: () => string;
}

function startStandaloneServer(
  port: number,
  envOverrides: Readonly<Record<string, string | undefined>>,
): StandaloneProcessHandle {
  const logs: string[] = [];
  const mergedEnv: NodeJS.ProcessEnv = { ...process.env };
  for (const [k, v] of Object.entries(envOverrides)) {
    if (v === undefined) {
      delete mergedEnv[k];
    } else {
      mergedEnv[k] = v;
    }
  }

  const child = spawn(process.execPath, [STANDALONE_SERVER_PATH], {
    cwd: REPO_ROOT,
    env: {
      ...mergedEnv,
      NODE_ENV: "production",
      HOSTNAME: "0.0.0.0",
      PORT: String(port),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  child.stdout?.on("data", (chunk: Buffer) => {
    logs.push(chunk.toString("utf8"));
  });
  child.stderr?.on("data", (chunk: Buffer) => {
    logs.push(chunk.toString("utf8"));
  });

  return {
    child,
    getLogs: () => logs.join(""),
  };
}

async function waitForServerAccepting(
  baseUrl: string,
  expectedStatuses: readonly number[] = [200, 503],
  timeoutMs = 20_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/healthz`);
      if (expectedStatuses.includes(res.status)) {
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

test.describe("Q08 Security, Privacy & Error Resilience QA (TC-020, SEC-01..SEC-10, SEC-13)", () => {
  test("TC-020 (1): SCR-05 API network abort preserves inputs, shows Vietnamese error + Retry, and recovers", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1440" && testInfo.project.name !== "mobile-390",
      "Run real-browser SCR-05 outage recovery on desktop-1440 & mobile-390",
    );

    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/doi-ngay-am-duong", { waitUntil: "networkidle" });

    // Abort conversion API request to simulate network drop
    let blockNetwork = true;
    await page.route("**/api/v1/calendar/convert/*", async (route) => {
      if (blockNetwork) {
        await route.abort("failed");
        return;
      }
      await route.fallback();
    });

    await page.locator('input[name="day"]').fill("21");
    await page.locator('select[name="month"]').selectOption("1");
    await page.locator('input[name="year"]').fill("1985");
    await page.locator('button[type="submit"]').click();

    const resultCard = page.locator("[data-lv-converter-result]");
    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "api-error");
    await expect(resultCard).toContainText(/không thể kết nối|chưa thể đổi ngày/i);

    // User input must be preserved intact
    await expect(page.locator('input[name="day"]')).toHaveValue("21");
    await expect(page.locator('select[name="month"]')).toHaveValue("1");
    await expect(page.locator('input[name="year"]')).toHaveValue("1985");

    // Unblock network & click Retry -> recovers seamlessly
    blockNetwork = false;
    const retryBtn = resultCard.getByRole("button", { name: "Thử lại" });
    await expect(retryBtn).toBeVisible();
    await retryBtn.click();

    await expect(resultCard).toHaveAttribute("data-lv-converter-result", "success");
    await expect(resultCard.locator(".lv-converter-result__primary-date")).toHaveText("01/01/1985");
    expect(pageErrors).toEqual([]);
  });

  test("TC-020 (2) / SEC-06: Production standalone server cold-start DB failure returns HTTP 503 SCR-07 with zero stack/SQL/DSN leaks", async ({
    browser,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1440",
      "Standalone outage server spawn runs once on desktop-1440 to avoid port contention",
    );
    test.skip(
      !fs.existsSync(STANDALONE_SERVER_PATH),
      "Standalone production build not present; run `pnpm build` first",
    );

    const port = 3118;
    const baseUrl = `http://127.0.0.1:${port}`;
    const badDsn = "mysql://lichviet_ro:SuperSecretOutagePw99!@127.0.0.1:59999/lich_viet";

    const server = startStandaloneServer(port, {
      APP_ENV: "production",
      ALLOW_INDEXING: "true",
      TRUST_PROXY: "true",
      RULE_REPO_MODE: "mysql",
      DATABASE_URL: badDsn,
      SITE_URL: "https://lichviet.example",
      SUPPORT_EMAIL: undefined,
    });

    try {
      await waitForServerAccepting(baseUrl, [503]);

      // 1. /healthz returns 503 unavailable with no-store & noindex and zero leaks
      const healthRes = await fetch(`${baseUrl}/healthz`);
      expect(healthRes.status).toBe(503);
      expect(healthRes.headers.get("cache-control")).toContain("no-store");
      expect(healthRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      expect(healthRes.headers.get("x-powered-by")).toBeNull();
      const healthBody = await healthRes.text();
      assertNoInternalLeak(healthBody, "/healthz 503");
      expect(healthBody).not.toContain("SuperSecretOutagePw99!");
      const healthJson = JSON.parse(healthBody) as {
        status: string;
        checks: { engine: string; repository: string };
      };
      expect(healthJson.status).toBe("unavailable");
      expect(healthJson.checks).toEqual({ engine: "up", repository: "down" });

      // 2. /api/v1/calendar/today returns 503 DATA_UNAVAILABLE with no-store & noindex and zero leaks
      const apiRes = await fetch(`${baseUrl}/api/v1/calendar/today`);
      expect(apiRes.status).toBe(503);
      expect(apiRes.headers.get("cache-control")).toContain("no-store");
      expect(apiRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      expect(apiRes.headers.get("x-request-id")).toMatch(/^req-/);
      const apiBody = await apiRes.text();
      assertNoInternalLeak(apiBody, "/api/v1/calendar/today 503");
      expect(apiBody).not.toContain("SuperSecretOutagePw99!");
      const apiJson = JSON.parse(apiBody) as {
        error: { code: string; message: string };
        meta: { requestId: string };
      };
      expect(apiJson.error.code).toBe("DATA_UNAVAILABLE");
      expect(apiJson.meta.requestId).toMatch(/^req-/);

      // 3. SSR / (and /lich-ngay/2026-12-18) return HTTP 503, no-store, noindex, nofollow, and SCR-07 UI
      for (const ssrPath of ["/", "/lich-ngay/2026-12-18"]) {
        const ssrRes = await fetch(`${baseUrl}${ssrPath}`);
        expect(ssrRes.status, `SSR ${ssrPath}`).toBe(503);
        expect(ssrRes.headers.get("cache-control")).toContain("no-store");
        expect(ssrRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
        expect(ssrRes.headers.get("x-request-id")).toMatch(/^req-/);
        expect(ssrRes.headers.get("x-content-type-options")).toBe("nosniff");
        expect(ssrRes.headers.get("x-frame-options")).toBe("DENY");
        expect(ssrRes.headers.get("strict-transport-security")).toBe(
          "max-age=31536000; includeSubDomains",
        );

        const html = await ssrRes.text();
        const cleanHtml = html.replace(/<!--[\s\S]*?-->/g, "");
        assertNoInternalLeak(html, `SSR ${ssrPath} 503`);
        expect(html).not.toContain("SuperSecretOutagePw99!");
        expect(html).toContain('data-lv-screen="SCR-07"');
        expect(html).toContain('data-lv-error-kind="service-unavailable-503"');
        expect(html).toContain("503 · Tạm thời gián đoạn dữ liệu");
        expect(html).toContain("Chưa thể tải dữ liệu từ máy chủ");
        expect(cleanHtml).toContain("Mã tham chiếu: req-");
      }

      // 4. Verify in real Chromium browser at 503 page (zero console/page errors, clean SCR-07 render)
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      try {
        const browserPage = await context.newPage();
        const pageErrors: string[] = [];
        browserPage.on("pageerror", (err) => pageErrors.push(err.message));

        const navRes = await browserPage.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded" });
        expect(navRes?.status()).toBe(503);
        await expect(browserPage.locator('[data-lv-screen="SCR-07"]')).toBeVisible();
        await expect(browserPage.locator("h1")).toContainText("Chưa thể tải dữ liệu từ máy chủ");
        expect(pageErrors).toEqual([]);
      } finally {
        await context.close();
      }

      // Server logs must redact DSN/password
      const logs = server.getLogs();
      expect(logs).not.toContain("SuperSecretOutagePw99!");
    } finally {
      await stopChildProcess(server.child);
    }
  });

  test("SEC-03 / SEC-08 / SEC-09 / SEC-13: Standalone APP_ENV=production + TRUST_PROXY=true headers, 429 rate limit, log redaction & revalidate auth", async ({
    browser: _browser,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1440",
      "Standalone production security verification runs once on desktop-1440",
    );
    test.skip(
      !fs.existsSync(STANDALONE_SERVER_PATH),
      "Standalone production build not present; run `pnpm build` first",
    );

    const port = 3119;
    const baseUrl = `http://127.0.0.1:${port}`;
    const validInternalToken = "test-internal-revalidate-token-32-chars-ok";

    const server = startStandaloneServer(port, {
      APP_ENV: "production",
      ALLOW_INDEXING: "false",
      TRUST_PROXY: "true",
      RATE_LIMIT_ENABLED: "true",
      RATE_LIMIT_MAX_REQUESTS: "5",
      RATE_LIMIT_WINDOW_MS: "60000",
      RULE_REPO_MODE: "file",
      SITE_URL: "https://lichviet.example",
      INTERNAL_REVALIDATE_TOKEN: validInternalToken,
      SUPPORT_EMAIL: undefined,
    });

    try {
      await waitForServerAccepting(baseUrl, [200]);

      // 1. Verify full production Security Headers & CSP on HTML response
      const homeRes = await fetch(`${baseUrl}/`);
      expect(homeRes.status).toBe(200);
      expect(homeRes.headers.get("x-powered-by")).toBeNull();
      expect(homeRes.headers.get("x-content-type-options")).toBe("nosniff");
      expect(homeRes.headers.get("x-frame-options")).toBe("DENY");
      expect(homeRes.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
      expect(homeRes.headers.get("permissions-policy")).toBe(
        "camera=(), microphone=(), geolocation=()",
      );
      expect(homeRes.headers.get("cross-origin-opener-policy")).toBe("same-origin");
      expect(homeRes.headers.get("strict-transport-security")).toBe(
        "max-age=31536000; includeSubDomains",
      );

      const csp = homeRes.headers.get("content-security-policy") ?? "";
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("font-src 'self'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("upgrade-insecure-requests");
      expect(csp).not.toContain("'unsafe-eval'");
      expect(csp).not.toContain("fonts.googleapis.com");
      expect(csp).not.toContain("fonts.gstatic.com");

      // 2. TRUST_PROXY=true Rate Limiting per IP (5 allowed for IP A -> 6th returns 429; IP B still 200)
      const ipA = "203.113.152.10";
      const ipB = "198.51.100.42";
      const apiUrl = `${baseUrl}/api/v1/calendar/today`;

      for (let i = 1; i <= 5; i += 1) {
        const okRes = await fetch(apiUrl, { headers: { "X-Forwarded-For": ipA } });
        expect(okRes.status, `Request ${i} from IP A`).toBe(200);
      }

      const rateLimitedRes = await fetch(apiUrl, { headers: { "X-Forwarded-For": ipA } });
      expect(rateLimitedRes.status).toBe(429);
      expect(rateLimitedRes.headers.get("retry-after")).toBeTruthy();
      expect(rateLimitedRes.headers.get("cache-control")).toContain("no-store");
      expect(rateLimitedRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      const rlBody = (await rateLimitedRes.json()) as {
        error: { code: string };
        meta: { requestId: string };
      };
      expect(rlBody.error.code).toBe("RATE_LIMITED");
      expect(rlBody.meta.requestId).toMatch(/^req-/);

      const ipBRes = await fetch(apiUrl, { headers: { "X-Forwarded-For": ipB } });
      expect(ipBRes.status).toBe(200);

      // 3. SEC-08 Internal revalidate endpoint auth guard
      const noTokenRes = await fetch(`${baseUrl}/api/internal/revalidate`, { method: "POST" });
      expect(noTokenRes.status).toBe(401);

      const badTokenRes = await fetch(`${baseUrl}/api/internal/revalidate`, {
        method: "POST",
        headers: { Authorization: "Bearer wrong-token-value-1234567890" },
      });
      expect(badTokenRes.status).toBe(401);

      const okRevalidateRes = await fetch(`${baseUrl}/api/internal/revalidate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${validInternalToken}` },
      });
      expect(okRevalidateRes.status).toBe(200);

      // 4. Verify structured logs do not leak raw IP, token, or stack traces
      const logs = server.getLogs();
      expect(logs).toContain("api.rate_limit.exceeded");
      expect(logs).not.toContain(ipA);
      expect(logs).not.toContain(ipB);
      expect(logs).not.toContain(validInternalToken);
      expect(logs).not.toContain("CHANGE_ME_LOCAL");
    } finally {
      await stopChildProcess(server.child);
    }
  });

  test("SEC-08 (Production placeholder guard): rejects CHANGE_ME* INTERNAL_REVALIDATE_TOKEN with 503", async ({
    browser: _browser,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1440",
      "Standalone placeholder token check runs once on desktop-1440",
    );
    test.skip(
      !fs.existsSync(STANDALONE_SERVER_PATH),
      "Standalone production build not present; run `pnpm build` first",
    );

    const port = 3120;
    const baseUrl = `http://127.0.0.1:${port}`;
    const server = startStandaloneServer(port, {
      APP_ENV: "production",
      RULE_REPO_MODE: "file",
      INTERNAL_REVALIDATE_TOKEN: "CHANGE_ME_LOCAL_TOKEN_MIN_32_CHARS",
    });

    try {
      await waitForServerAccepting(baseUrl, [200]);

      const res = await fetch(`${baseUrl}/api/internal/revalidate`, {
        method: "POST",
        headers: { Authorization: "Bearer CHANGE_ME_LOCAL_TOKEN_MIN_32_CHARS" },
      });
      expect(res.status).toBe(503);
      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe("REVALIDATE_NOT_CONFIGURED");
    } finally {
      await stopChildProcess(server.child);
    }
  });

  test("SEC-01 & SEC-02: Route/API fuzzing (invalid dates, month=13, Unicode digits, >512 URL, %00, duplicate params) & Host Header Injection", async ({
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1440",
      "HTTP fuzzing suite runs once on desktop-1440",
    );

    // 1. SSR fuzzing -> 404 without 500 or silent normalization
    const ssrFuzzPaths = [
      "/lich-ngay/2026-02-31",
      "/lich-ngay/1900-02-29",
      "/lich-ngay/2100-02-29",
      "/lich-ngay/2026.5-01-01",
      "/lich-ngay/NaN",
      "/lich-ngay/%D9%A2%D9%A0%D9%A2%D9%A6-01-01", // Unicode digits ٢٠٢٦
      "/lich-ngay/2026-01-01%00",
      "/lich-ngay/%E0%A4%A",
      `/lich-ngay/${"a".repeat(520)}`,
      "/lich-thang/2026/13",
      "/lich-thang/2026/NaN",
      "/lich-nam/2026.5",
      "/ngay-le/1899",
    ];

    for (const badPath of ssrFuzzPaths) {
      const res = await request.get(badPath);
      expect(res.status(), `SSR ${badPath} must not 500 or normalize`).toBe(404);
      expect(res.headers()["x-robots-tag"]).toBe("noindex, nofollow");
      const html = await res.text();
      assertNoInternalLeak(html, `SSR fuzz ${badPath}`);
      expect(html).not.toContain("2026-03-03");
    }

    // 2. API fuzzing -> 422 (never 200 or 500)
    const apiFuzzUrls = [
      "/api/v1/calendar/days/2026-02-31",
      "/api/v1/calendar/days/1900-02-29",
      "/api/v1/calendar/days/%D9%A2%D9%A0%D9%A2%D9%A6-01-01",
      "/api/v1/calendar/months/2026/13",
      "/api/v1/calendar/months/2026.5/01",
      "/api/v1/calendar/years/NaN",
      "/api/v1/calendar/years/2026.5",
      "/api/v1/calendar/convert/solar-to-lunar?date=2026-02-31",
      "/api/v1/calendar/convert/solar-to-lunar?date=1900-02-29",
      "/api/v1/calendar/convert/solar-to-lunar?date=2026-01-01&date=2026-01-02",
      "/api/v1/calendar/convert/lunar-to-solar?year=2026&month=13&day=1&isLeapMonth=0",
      "/api/v1/calendar/convert/lunar-to-solar?year=2026&month=1&day=1", // missing isLeapMonth
      "/api/v1/calendar/convert/lunar-to-solar?year=2026&month=1&day=1&day=2&isLeapMonth=0",
      "/api/v1/calendar/convert/lunar-to-solar?year=2026&month=1&day=NaN&isLeapMonth=0",
      "/api/v1/calendar/convert/lunar-to-solar?year=%D9%A2%D9%A0%D9%A2%D9%A6&month=1&day=1&isLeapMonth=0",
      "/api/v1/calendar/holidays/2026?category=all&category=tradition",
      `/api/v1/calendar/days/2026-12-18?fuzz=${"x".repeat(520)}`,
      "/api/v1/calendar/days/2026-12-18?q=%00",
    ];

    for (const badApi of apiFuzzUrls) {
      const res = await request.get(badApi);
      expect(res.status(), `API ${badApi} must return 422`).toBe(422);
      expect(res.headers()["x-robots-tag"]).toBe("noindex, nofollow");
      const text = await res.text();
      assertNoInternalLeak(text, `API fuzz ${badApi}`);
    }

    // Malformed percent-encoding in API path is rejected at HTTP/Next router boundary (400/422), never 200 or 500
    const malformedApiPathRes = await request.get("/api/v1/calendar/days/%E0%A4%A");
    expect([400, 422]).toContain(malformedApiPathRes.status());
    assertNoInternalLeak(await malformedApiPathRes.text(), "API malformed path %E0%A4%A");

    // 3. SEC-02 Host Header Injection across /, /robots.txt, /sitemap.xml, and 308 redirect
    const evilHeaders = {
      Host: "evil.com",
      "X-Forwarded-Host": "evil.com",
    };

    const evilHome = await request.get("/", { headers: evilHeaders });
    expect(evilHome.status()).toBe(200);
    const evilHomeHtml = await evilHome.text();
    expect(evilHomeHtml).not.toContain("evil.com");

    const evilRobots = await request.get("/robots.txt", { headers: evilHeaders });
    expect(evilRobots.status()).toBe(200);
    expect(await evilRobots.text()).not.toContain("evil.com");

    const evilSitemap = await request.get("/sitemap.xml", { headers: evilHeaders });
    expect(evilSitemap.status()).toBe(200);
    expect(await evilSitemap.text()).not.toContain("evil.com");

    const evilRedirect = await request.get("/lich-thang/2026/2", {
      maxRedirects: 0,
      headers: evilHeaders,
    });
    expect(evilRedirect.status()).toBe(308);
    expect(evilRedirect.headers()["location"]).toBe("/lich-thang/2026/02");
  });

  test("SEC-04: XSS & JSON-LD escaping fuzzing executes zero scripts and reflects zero raw HTML", async ({
    page,
    request,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1440",
      "XSS browser & API fuzzing runs once on desktop-1440",
    );

    const xssPayloads = [
      "<script>window.__lvXss=1</script>",
      '"><img src=x onerror="window.__lvXss=2">',
      "</script><script>window.__lvXss=3</script>",
    ];

    const dialogs: string[] = [];
    const pageErrors: string[] = [];
    page.on("dialog", (d) => {
      dialogs.push(d.message());
      void d.dismiss();
    });
    page.on("pageerror", (e) => pageErrors.push(e.message));

    for (const payload of xssPayloads) {
      const encoded = encodeURIComponent(payload);
      const targets = [
        `/lich-thang/2026/12?day=${encoded}`,
        `/ngay-le/2026?category=${encoded}`,
        `/lich-ngay/${encoded}`,
      ];

      for (const target of targets) {
        await page.goto(target, { waitUntil: "domcontentloaded" });
        const xssTriggered = await page.evaluate(() =>
          Boolean((window as unknown as { __lvXss?: number }).__lvXss),
        );
        expect(xssTriggered, `XSS executed on ${target}`).toBe(false);

        const rawHtml = await page.content();
        expect(rawHtml).not.toContain("<script>window.__lvXss");
        expect(rawHtml).not.toContain("onerror=");

        // Every JSON-LD script block must keep '<' escaped as \u003c
        const ldScripts = await page
          .locator('script[type="application/ld+json"]')
          .allTextContents();
        for (const ld of ldScripts) {
          expect(ld).not.toContain("<");
        }
      }

      // API reflection check
      const apiRes = await request.get(`/api/v1/calendar/convert/solar-to-lunar?date=${encoded}`);
      expect(apiRes.status()).toBe(422);
      const apiText = await apiRes.text();
      expect(apiText).not.toContain("<script>");
      expect(apiText).not.toContain("onerror=");
    }

    expect(dialogs).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("SEC-07 & SEC-09: Browser privacy audit (zero cookies/PII/3rd-party requests) & .next/static bundle secret scan", async ({
    page,
    context,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1440" && testInfo.project.name !== "mobile-390",
      "Privacy & bundle audit runs on desktop-1440 & mobile-390",
    );

    const thirdPartyRequests: string[] = [];
    page.on("request", (req) => {
      const url = req.url();
      if (
        !url.startsWith("http://localhost:") &&
        !url.startsWith("http://127.0.0.1:") &&
        !url.startsWith("data:") &&
        !url.startsWith("blob:")
      ) {
        thirdPartyRequests.push(url);
      }
    });

    const routes = [
      "/",
      "/lich-ngay/2026-12-18",
      "/lich-thang/2026/12",
      "/lich-nam/2026",
      "/doi-ngay-am-duong",
      "/ngay-le/2026",
      "/gioi-thieu",
      "/chinh-sach",
    ];

    for (const route of routes) {
      await page.goto(route, { waitUntil: "networkidle" });
      const cookies = await context.cookies();
      expect(cookies, `Cookies on ${route}`).toEqual([]);

      const storageState = await page.evaluate(() => ({
        localKeys: Object.keys(window.localStorage),
        sessionKeys: Object.keys(window.sessionStorage),
      }));
      expect(storageState.localKeys, `localStorage on ${route}`).toEqual([]);
      expect(storageState.sessionKeys, `sessionStorage on ${route}`).toEqual([]);
    }

    // Verify /gioi-thieu & /chinh-sach do not fabricate a fake support email when SUPPORT_EMAIL is unset
    if (!process.env.SUPPORT_EMAIL) {
      await page.goto("/chinh-sach", { waitUntil: "domcontentloaded" });
      const bodyText = await page.locator("main").innerText();
      expect(bodyText).not.toMatch(/support@lichviet\.vn|contact@example\.com/i);
    }

    expect(thirdPartyRequests, "Zero 3rd-party requests (Google Fonts/Analytics)").toEqual([]);

    // Scan .next/static client JS chunks for accidental Prisma, Calendar Engine, or secret leaks
    if (fs.existsSync(STATIC_CHUNKS_DIR)) {
      const staticJsFiles = collectFilesRecursively(STATIC_CHUNKS_DIR).filter((filePath) =>
        filePath.endsWith(".js"),
      );
      expect(staticJsFiles.length).toBeGreaterThan(0);

      for (const jsFile of staticJsFiles) {
        const content = fs.readFileSync(jsFile, "utf8");
        expect(content, `Client bundle leak in ${path.basename(jsFile)}`).not.toMatch(
          /PrismaClient|@prisma\/adapter-mariadb|INTERNAL_REVALIDATE_TOKEN|MIGRATOR_DATABASE_URL|CHANGE_ME_LOCAL/,
        );
      }
    }
  });
});
