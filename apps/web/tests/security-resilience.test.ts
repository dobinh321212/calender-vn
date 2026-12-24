import type { Result, RuleRepository, RuleSnapshot } from "@lich-viet/calendar-engine";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config";
import { GET as getLunarToSolarRoute } from "@/app/api/v1/calendar/convert/lunar-to-solar/route";
import { GET as getSolarToLunarRoute } from "@/app/api/v1/calendar/convert/solar-to-lunar/route";
import { GET as getDayApiRoute } from "@/app/api/v1/calendar/days/[date]/route";
import GlobalError from "@/app/error";
import { GET as getHealthzRoute } from "@/app/healthz/route";
import {
  buildContentSecurityPolicy,
  buildSecurityHeaders,
  MAX_REQUEST_URL_LENGTH,
  validateRequestUrlSafety,
} from "@/lib/security";
import { proxy } from "@/proxy";
import { createCalendarService, LKG_MAX_AGE_MS } from "@/server/calendar";
import { FileRuleRepository, resolveDefaultCalendarDataDir } from "@/server/db";
import {
  formatStructuredLogRecord,
  logEvent,
  logThrottledEvent,
  redactLogPayload,
  redactSensitiveText,
  resetThrottledLogCache,
} from "@/server/observability";
import {
  createRateLimiter,
  deriveRateLimitClientKey,
  extractClientIpFromHeaders,
  resetApiRateLimiter,
} from "@/server/security";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/",
  useParams: () => ({}),
}));

const TRACKED_ENV_KEYS = [
  "APP_ENV",
  "ALLOW_INDEXING",
  "RULE_REPO_MODE",
  "TRUST_PROXY",
  "RATE_LIMIT_ENABLED",
  "RATE_LIMIT_MAX_REQUESTS",
  "RATE_LIMIT_WINDOW_MS",
] as const;

describe("W15 — Security headers, CSP, rate limiting, log redaction & abuse resilience", () => {
  const originalEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of TRACKED_ENV_KEYS) {
      originalEnv[key] = process.env[key];
    }
    process.env.RULE_REPO_MODE = "file";
    resetApiRateLimiter();
    resetThrottledLogCache();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    for (const key of TRACKED_ENV_KEYS) {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnv[key];
      }
    }
    resetApiRateLimiter();
    resetThrottledLogCache();
    vi.restoreAllMocks();
  });

  describe("Structured logger & PII/secret redaction", () => {
    it("redacts MySQL DSNs, Bearer tokens, inline credentials, emails, IPv4s, and production stacks", () => {
      const raw =
        "Connect failed mysql://lichviet_ro:S3cr3tPass!@mysql:3306/lich_viet Bearer tok_12345 " +
        "INTERNAL_REVALIDATE_TOKEN=my_internal_secret support_email=admin@lichviet.vn " +
        "contact user@example.org from 203.113.152.10\n" +
        "    at queryDb (/workspace/apps/web/src/server/db/prisma.ts:42:9)";

      const prodSanitized = redactSensitiveText(raw, { isProduction: true });
      expect(prodSanitized).not.toContain("S3cr3tPass!");
      expect(prodSanitized).not.toContain("mysql://");
      expect(prodSanitized).not.toContain("tok_12345");
      expect(prodSanitized).not.toContain("my_internal_secret");
      expect(prodSanitized).not.toContain("admin@lichviet.vn");
      expect(prodSanitized).not.toContain("user@example.org");
      expect(prodSanitized).not.toContain("203.113.152.10");
      expect(prodSanitized).not.toContain("prisma.ts:42");
      expect(prodSanitized).not.toContain("\n");
      expect(prodSanitized).toContain("[REDACTED_DSN]");
      expect(prodSanitized).toContain("Bearer [REDACTED]");
      expect(prodSanitized).toContain("support_email=[REDACTED]");
      expect(prodSanitized).toContain("[REDACTED_EMAIL]");
      expect(prodSanitized).toContain("[REDACTED_IP]");
      expect(prodSanitized).toContain("[REDACTED_FRAME]");
    });

    it("redacts sensitive keys recursively and omits stack traces in production payloads", () => {
      const err = new Error("DB error at mysql://root:pw123@10.0.0.5:3306/lich_viet");
      err.stack = "Error: DB error\n    at secretFn (/app/db.ts:10:2)";

      const circular: Record<string, unknown> = { ok: true };
      circular.self = circular;

      const payload = {
        password: "my-password",
        passwd: "my-passwd",
        secret: "top-secret",
        token: "abc-token",
        authorization: "Bearer xyz",
        cookie: "session=123",
        INTERNAL_REVALIDATE_TOKEN: "revalidate-secret",
        SUPPORT_EMAIL: "support@lichviet.vn",
        email: "user@example.com",
        ip: "192.168.1.50",
        clientIp: "10.0.0.1",
        database_url: "mysql://user:pass@mysql:3306/db",
        nested: {
          error: err,
          stack: "Error: leak\n    at internal (/app/route.ts:1:1)",
        },
        circular,
      };

      const redactedProd = redactLogPayload(payload, { isProduction: true }) as Record<
        string,
        unknown
      >;
      const serialized = JSON.stringify(redactedProd);

      expect(redactedProd.password).toBe("[REDACTED]");
      expect(redactedProd.passwd).toBe("[REDACTED]");
      expect(redactedProd.secret).toBe("[REDACTED]");
      expect(redactedProd.token).toBe("[REDACTED]");
      expect(redactedProd.authorization).toBe("[REDACTED]");
      expect(redactedProd.cookie).toBe("[REDACTED]");
      expect(redactedProd.INTERNAL_REVALIDATE_TOKEN).toBe("[REDACTED]");
      expect(redactedProd.SUPPORT_EMAIL).toBe("[REDACTED]");
      expect(redactedProd.email).toBe("[REDACTED]");
      expect(redactedProd.ip).toBe("[REDACTED]");
      expect(redactedProd.clientIp).toBe("[REDACTED]");
      expect(redactedProd.database_url).toBe("[REDACTED]");

      const nested = redactedProd.nested as { error: Record<string, unknown>; stack: string };
      expect(nested.stack).toBe("[REDACTED_STACK]");
      expect(nested.error.stack).toBeUndefined();

      expect(serialized).not.toContain("my-password");
      expect(serialized).not.toContain("pw123");
      expect(serialized).not.toContain("revalidate-secret");
      expect(serialized).not.toContain("support@lichviet.vn");
      expect(serialized).not.toContain("user@example.com");
      expect(serialized).not.toContain("192.168.1.50");
      expect(serialized).not.toContain("secretFn");
    });

    it("formats single-line JSON records without query strings and throttles duplicate outage logs", () => {
      const record = formatStructuredLogRecord(
        {
          level: "warn",
          event: "api.request.error",
          requestId: "req-123",
          route: "/api/v1/calendar/month?year=2026&email=test@example.com",
          status: 422,
          latencyMs: 12.6,
        },
        { isProduction: true },
      );

      expect(record.route).toBe("/api/v1/calendar/month");
      expect(record.latencyMs).toBe(13);
      expect(JSON.stringify(record)).not.toContain("test@example.com");

      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      expect(
        logThrottledEvent(
          "db-outage",
          { level: "warn", event: "calendar.repository.lkg_fallback" },
          60_000,
          1000,
        ),
      ).toBe(true);
      expect(
        logThrottledEvent(
          "db-outage",
          { level: "warn", event: "calendar.repository.lkg_fallback" },
          60_000,
          10_000,
        ),
      ).toBe(false);
      expect(
        logThrottledEvent(
          "db-outage",
          { level: "warn", event: "calendar.repository.lkg_fallback" },
          60_000,
          62_000,
        ),
      ).toBe(true);
      expect(warnSpy).toHaveBeenCalledTimes(2);

      const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
      logEvent({ level: "info", event: "test.ok" });
      expect(infoSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe("Sliding-window rate limiter & 429 API contract", () => {
    it("allows requests within window, rejects burst overflow with Retry-After, and resets after windowMs", () => {
      let nowMs = 1_000;
      const limiter = createRateLimiter({
        windowMs: 10_000,
        maxRequests: 3,
        maxEntries: 100,
        nowProvider: () => nowMs,
      });

      expect(limiter.consume("client-a")).toMatchObject({ allowed: true, remaining: 2 });
      expect(limiter.consume("client-a")).toMatchObject({ allowed: true, remaining: 1 });
      expect(limiter.consume("client-a")).toMatchObject({ allowed: true, remaining: 0 });

      const blocked = limiter.consume("client-a");
      expect(blocked.allowed).toBe(false);
      expect(blocked.remaining).toBe(0);
      expect(blocked.retryAfterSeconds).toBe(10);

      // Different client remains unaffected
      expect(limiter.consume("client-b")).toMatchObject({ allowed: true, remaining: 2 });

      // Advance past window -> resets cleanly
      nowMs += 10_001;
      expect(limiter.consume("client-a")).toMatchObject({ allowed: true, remaining: 2 });
    });

    it("caps Map entries via LRU eviction to prevent memory exhaustion on IP floods", () => {
      let nowMs = 5_000;
      const limiter = createRateLimiter({
        windowMs: 60_000,
        maxRequests: 5,
        maxEntries: 25,
        nowProvider: () => nowMs,
      });

      for (let i = 0; i < 200; i += 1) {
        nowMs += 1;
        limiter.consume(`flood-ip-${i}`);
        expect(limiter.size()).toBeLessThanOrEqual(25);
      }

      expect(limiter.size()).toBe(25);
    });

    it("only trusts x-real-ip / first hop x-forwarded-for when TRUST_PROXY=true and hashes keys", () => {
      const headers = new Headers({
        "x-forwarded-for": "203.113.152.10, 10.0.0.2",
      });

      expect(extractClientIpFromHeaders(headers, false)).toBeNull();
      expect(extractClientIpFromHeaders(headers, true)).toBe("203.113.152.10");

      headers.set("x-real-ip", "198.51.100.42");
      expect(extractClientIpFromHeaders(headers, true)).toBe("198.51.100.42");

      const req = new Request("http://localhost:3000/api/v1/calendar/today", { headers });
      const key = deriveRateLimitClientKey(req, { trustProxy: true, scope: "api" });
      expect(key).toMatch(/^api:ip:[0-9a-f]{24}$/);
      expect(key).not.toContain("198.51.100.42");
      expect(key).not.toContain("203.113.152.10");
    });

    it("returns HTTP 429 RATE_LIMITED with Retry-After, no-store, and noindex when API limit exceeded", async () => {
      process.env.RATE_LIMIT_ENABLED = "true";
      process.env.RATE_LIMIT_MAX_REQUESTS = "2";
      process.env.RATE_LIMIT_WINDOW_MS = "60000";
      process.env.TRUST_PROXY = "true";
      resetApiRateLimiter();

      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);

      const makeReq = () =>
        new Request(
          "http://localhost:3000/api/v1/calendar/convert/solar-to-lunar?date=2026-02-17",
          {
            headers: { "x-real-ip": "203.113.152.77" },
          },
        );

      const res1 = await getSolarToLunarRoute(makeReq());
      const res2 = await getSolarToLunarRoute(makeReq());
      const res3 = await getSolarToLunarRoute(makeReq());

      expect(res1.status).toBe(200);
      expect(res2.status).toBe(200);
      expect(res3.status).toBe(429);
      expect(res3.headers.get("Retry-After")).toBe("60");
      expect(res3.headers.get("Cache-Control")).toContain("no-store");
      expect(res3.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res3.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(res3.headers.get("X-Request-Id")).toMatch(/^req-/);

      const body = (await res3.json()) as {
        error: { code: string; message: string };
        meta: { requestId: string };
      };
      expect(body.error.code).toBe("RATE_LIMITED");
      expect(body.meta.requestId).toMatch(/^req-/);

      expect(warnSpy).toHaveBeenCalledTimes(1);
      const loggedLine = String(warnSpy.mock.calls[0]?.[0] ?? "");
      expect(loggedLine).not.toContain("203.113.152.77");
    });
  });

  describe("Security Headers, CSP (`DEF-G02-05`) & HSTS gating", () => {
    it("enforces strict CSP directives without external Google Fonts or unsafe objects", () => {
      const localCsp = buildContentSecurityPolicy({ appEnv: "local", nodeEnv: "production" });
      expect(localCsp).toContain("default-src 'self'");
      expect(localCsp).toContain("font-src 'self'");
      expect(localCsp).toContain("img-src 'self' data:");
      expect(localCsp).toContain("object-src 'none'");
      expect(localCsp).toContain("base-uri 'self'");
      expect(localCsp).toContain("frame-ancestors 'none'");
      expect(localCsp).toContain("form-action 'self'");
      expect(localCsp).toContain("script-src 'self' 'unsafe-inline'");
      expect(localCsp).not.toContain("fonts.googleapis.com");
      expect(localCsp).not.toContain("fonts.gstatic.com");
      expect(localCsp).not.toContain("upgrade-insecure-requests");
      expect(localCsp).not.toContain("'unsafe-eval'");

      const prodCsp = buildContentSecurityPolicy({ appEnv: "production", nodeEnv: "production" });
      expect(prodCsp).toContain("upgrade-insecure-requests");
    });

    it("omits Strict-Transport-Security on local/staging and enables it only in production", () => {
      const localHeaders = buildSecurityHeaders({ appEnv: "local", nodeEnv: "production" });
      expect(localHeaders["X-Content-Type-Options"]).toBe("nosniff");
      expect(localHeaders["X-Frame-Options"]).toBe("DENY");
      expect(localHeaders["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
      expect(localHeaders["Permissions-Policy"]).toBe("camera=(), microphone=(), geolocation=()");
      expect(localHeaders["Strict-Transport-Security"]).toBeUndefined();

      const stagingHeaders = buildSecurityHeaders({ appEnv: "staging", nodeEnv: "production" });
      expect(stagingHeaders["Strict-Transport-Security"]).toBeUndefined();

      const prodHeaders = buildSecurityHeaders({ appEnv: "production", nodeEnv: "production" });
      expect(prodHeaders["Strict-Transport-Security"]).toBe("max-age=31536000; includeSubDomains");
    });

    it("attaches security headers & CSP via proxy.ts and invariant headers via next.config.ts", async () => {
      process.env.APP_ENV = "local";
      const localRes = await proxy(new NextRequest("http://localhost:3000/"));
      expect(localRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(localRes.headers.get("X-Frame-Options")).toBe("DENY");
      expect(localRes.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
      expect(localRes.headers.get("Permissions-Policy")).toBe(
        "camera=(), microphone=(), geolocation=()",
      );
      expect(localRes.headers.get("Content-Security-Policy")).toContain("font-src 'self'");
      expect(localRes.headers.get("Strict-Transport-Security")).toBeNull();

      process.env.APP_ENV = "production";
      process.env.ALLOW_INDEXING = "false";
      const prodRes = await proxy(new NextRequest("https://lichviet.example/"));
      expect(prodRes.headers.get("Strict-Transport-Security")).toBe(
        "max-age=31536000; includeSubDomains",
      );
      expect(prodRes.headers.get("Content-Security-Policy")).toContain("upgrade-insecure-requests");

      expect(typeof nextConfig.headers).toBe("function");
      const configHeaders = await nextConfig.headers!();
      expect(configHeaders[0]?.source).toBe("/(.*)");
      const headerKeys = configHeaders[0]?.headers.map((h) => h.key) ?? [];
      expect(headerKeys).toContain("X-Content-Type-Options");
      expect(headerKeys).toContain("X-Frame-Options");
      expect(headerKeys).toContain("Referrer-Policy");
      expect(headerKeys).toContain("Permissions-Policy");
    });
  });

  describe("URL / Input Abuse Validation & Graceful Error Handling", () => {
    it("rejects URLs exceeding 512 chars, control characters, and malformed percent-encoding", () => {
      const longPath = `/lich-ngay/${"a".repeat(MAX_REQUEST_URL_LENGTH)}`;
      expect(validateRequestUrlSafety(longPath)).toEqual({ ok: false, reason: "url-too-long" });
      expect(validateRequestUrlSafety("/lich-ngay/2026-01-01%00")).toEqual({
        ok: false,
        reason: "control-chars",
      });
      expect(validateRequestUrlSafety("/lich-ngay/%E0%A4%A")).toEqual({
        ok: false,
        reason: "malformed-encoding",
      });
      expect(validateRequestUrlSafety("/lich-ngay/2026-12-18?day=18")).toEqual({ ok: true });
    });

    it("rewrites abusive long routes in proxy.ts gracefully to 404 SCR-07 with security headers", async () => {
      process.env.APP_ENV = "local";
      const abusiveUrl = `http://localhost:3000/lich-ngay/${"x".repeat(550)}`;
      const res = await proxy(new NextRequest(abusiveUrl));

      expect(res.status).toBe(404);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res.headers.get("Cache-Control")).toBe("no-store, must-revalidate");
      expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(res.headers.get("x-middleware-rewrite")).toContain(
        "/lich-ngay/trang-thai/invalid-date",
      );
    });

    it("rejects oversized API query strings (> 512 chars) gracefully with 422 INVALID_QUERY_PARAM", async () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const longQuery = "a".repeat(530);
      const res = await getDayApiRoute(
        new Request(`http://localhost:3000/api/v1/calendar/days/2026-12-18?abuse=${longQuery}`),
        { params: Promise.resolve({ date: "2026-12-18" }) },
      );

      expect(res.status).toBe(422);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      expect(res.headers.get("Cache-Control")).toContain("no-store");

      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe("INVALID_QUERY_PARAM");
      expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it("ensures /healthz responds 200 in file mode without leaking env internals", async () => {
      const res = await getHealthzRoute();
      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
    });

    it("rejects repeated query parameters (?day=1&day=2, ?date=...&date=...) with 422 INVALID_QUERY_PARAM", async () => {
      const dupLunar = await getLunarToSolarRoute(
        new Request(
          "http://localhost:3000/api/v1/calendar/convert/lunar-to-solar?year=2026&month=1&day=1&day=2&isLeapMonth=0",
        ),
      );
      expect(dupLunar.status).toBe(422);
      const dupLunarBody = (await dupLunar.json()) as {
        error: { code: string; fields?: Record<string, string> };
      };
      expect(dupLunarBody.error.code).toBe("INVALID_QUERY_PARAM");
      expect(dupLunarBody.error.fields?.day).toBeTruthy();

      const dupSolar = await getSolarToLunarRoute(
        new Request(
          "http://localhost:3000/api/v1/calendar/convert/solar-to-lunar?date=2026-01-01&date=2026-01-02",
        ),
      );
      expect(dupSolar.status).toBe(422);
      const dupSolarBody = (await dupSolar.json()) as {
        error: { code: string; fields?: Record<string, string> };
      };
      expect(dupSolarBody.error.code).toBe("INVALID_QUERY_PARAM");
      expect(dupSolarBody.error.fields?.date).toBeTruthy();
    });

    it("rejects direct /trang-thai/unavailable access with 404 rewrite", async () => {
      const res = await proxy(new NextRequest("http://localhost:3000/trang-thai/unavailable"));
      expect(res.status).toBe(404);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    });

    it("serves LKG within 15-minute grace window and transitions cleanly to 503 DATA_UNAVAILABLE after expiry", async () => {
      const fileRepo = new FileRuleRepository(resolveDefaultCalendarDataDir());
      let dbDown = false;
      let nowMs = Date.parse("2026-12-24T03:00:00.000Z");

      const flakyRepo: RuleRepository = {
        getActivePublishedSnapshot: async (): Promise<Result<RuleSnapshot>> => {
          if (dbDown) {
            return { ok: false, code: "DATA_UNAVAILABLE", message: "MySQL ECONNREFUSED" };
          }
          return fileRepo.getActivePublishedSnapshot();
        },
        getSnapshotByVersion: (v) => fileRepo.getSnapshotByVersion(v),
        listPublishedVersions: () => fileRepo.listPublishedVersions(),
        healthCheck: async () =>
          dbDown
            ? { ok: false, mode: "mysql", errorCode: "DATA_UNAVAILABLE" }
            : { ok: true, mode: "mysql", activeVersion: "v2026.2" },
      };

      const service = createCalendarService({
        repository: flakyRepo,
        nowProvider: () => new Date(nowMs),
        lkgMaxAgeMs: LKG_MAX_AGE_MS,
        snapshotProbeTtlMs: 30_000,
      });

      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const errSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);

      // 1. Warm cache when DB is up
      const initial = await service.getCalendarMeta();
      expect(initial.ok).toBe(true);

      // 2. DB goes down -> after 30s probe TTL, falls back to LKG (degraded = true, health = 200 degraded)
      dbDown = true;
      nowMs += 35_000;
      const withinGrace = await service.getCalendarMeta();
      expect(withinGrace.ok).toBe(true);
      if (withinGrace.ok) {
        expect(withinGrace.data.meta.degraded).toBe(true);
      }
      const degradedHealth = await service.getHealthStatus();
      expect(degradedHealth.status).toBe("degraded");
      expect(degradedHealth.reason).toBe("lkg-active");
      expect(warnSpy).toHaveBeenCalled();

      // 3. Past 15-minute LKG grace window -> DATA_UNAVAILABLE (503) without leaking internal DB errors
      nowMs += LKG_MAX_AGE_MS + 1_000;
      const expired = await service.getCalendarMeta();
      expect(expired.ok).toBe(false);
      if (!expired.ok) {
        expect(expired.code).toBe("DATA_UNAVAILABLE");
        expect(expired.message).not.toMatch(/ECONNREFUSED|mysql|prisma|SELECT/i);
      }
      const unavailHealth = await service.getHealthStatus();
      expect(unavailHealth.status).toBe("unavailable");
      expect(errSpy).toHaveBeenCalled();
    });

    it("renders GlobalError (500) SCR-07 safely without exposing error message, stack, or SQL", () => {
      const secretError = Object.assign(
        new Error(
          "PrismaClientKnownRequestError: SELECT * FROM holiday_rules WHERE mysql://root:pass@mysql:3306",
        ),
        {
          digest: "12345",
          stack: "Error: leak\n    at /workspace/apps/web/src/server/db/prisma.ts:10:1",
        },
      );
      const html = renderToStaticMarkup(
        GlobalError({ error: secretError, reset: () => undefined }),
      );
      expect(html).toContain('data-lv-screen="SCR-07"');
      expect(html).toContain('data-lv-error-kind="unexpected-500"');
      expect(html).toContain("Đã xảy ra sự cố hệ thống");
      expect(html).not.toContain("PrismaClientKnownRequestError");
      expect(html).not.toContain("SELECT");
      expect(html).not.toContain("mysql://");
      expect(html).not.toContain("prisma.ts");
    });
  });
});
