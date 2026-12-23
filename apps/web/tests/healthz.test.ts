import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, dynamic } from "@/app/healthz/route";
import * as calendarServer from "@/server/calendar";
import { resetThrottledLogCache } from "@/server/observability";

describe("GET /healthz handler", () => {
  const originalAppEnv = process.env.APP_ENV;
  const originalRuleRepoMode = process.env.RULE_REPO_MODE;
  const originalDatabaseUrl = process.env.DATABASE_URL;
  const originalInternalToken = process.env.INTERNAL_REVALIDATE_TOKEN;

  beforeEach(() => {
    delete process.env.APP_ENV;
    process.env.RULE_REPO_MODE = "file";
    resetThrottledLogCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetThrottledLogCache();

    if (originalAppEnv === undefined) {
      delete process.env.APP_ENV;
    } else {
      process.env.APP_ENV = originalAppEnv;
    }

    if (originalRuleRepoMode === undefined) {
      delete process.env.RULE_REPO_MODE;
    } else {
      process.env.RULE_REPO_MODE = originalRuleRepoMode;
    }

    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }

    if (originalInternalToken === undefined) {
      delete process.env.INTERNAL_REVALIDATE_TOKEN;
    } else {
      process.env.INTERNAL_REVALIDATE_TOKEN = originalInternalToken;
    }
  });

  it("forces dynamic rendering so liveness checks are never cached statically", () => {
    expect(dynamic).toBe("force-dynamic");
  });

  it("returns 200 OK with checks, no-store, and noindex headers when repository is healthy", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");

    const body = (await response.json()) as {
      status: string;
      service: string;
      appEnv: string;
      checks: { engine: string; repository: string };
      repositoryMode: string;
      rulesVersion?: string;
      timestampUtc: string;
    };
    expect(body.status).toBe("ok");
    expect(body.service).toBe("lich-viet-web");
    expect(body.appEnv).toBe("local");
    expect(body.checks).toEqual({ engine: "up", repository: "up" });
    expect(body.repositoryMode).toBe("file");
    expect(typeof body.rulesVersion).toBe("string");
    expect(typeof body.timestampUtc).toBe("string");
  });

  it.each(["local", "staging", "production"] as const)(
    "accepts whitelisted APP_ENV value %s",
    async (envName) => {
      process.env.APP_ENV = envName;

      const response = await GET();
      const body = (await response.json()) as { appEnv: string };

      expect(response.status).toBe(200);
      expect(body.appEnv).toBe(envName);
    },
  );

  it.each(["", "dev", "prod", "invalid-env", "production;drop table"])(
    "falls back to 'local' when APP_ENV is not whitelisted (%j)",
    async (untrustedEnv) => {
      process.env.APP_ENV = untrustedEnv;

      const response = await GET();
      const body = (await response.json()) as { appEnv: string };

      expect(response.status).toBe(200);
      expect(body.appEnv).toBe("local");
    },
  );

  it("returns 200 degraded with reason 'lkg-active' and X-Health-Status header when LKG is active", async () => {
    vi.spyOn(calendarServer, "getCalendarHealthStatus").mockResolvedValue({
      status: "degraded",
      reason: "lkg-active",
      checks: { engine: "up", repository: "down" },
      repositoryMode: "mysql",
      rulesVersion: "v2026.2",
      timestampUtc: "2026-12-23T05:00:00.000Z",
    });
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    const response = await GET();
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(200);
    expect(response.headers.get("X-Health-Status")).toBe("degraded");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(body).toEqual({
      status: "degraded",
      reason: "lkg-active",
      service: "lich-viet-web",
      appEnv: "local",
      checks: { engine: "up", repository: "down" },
      repositoryMode: "mysql",
      rulesVersion: "v2026.2",
      timestampUtc: "2026-12-23T05:00:00.000Z",
    });
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it("returns 503 unavailable when repository is down and no LKG is valid", async () => {
    vi.spyOn(calendarServer, "getCalendarHealthStatus").mockResolvedValue({
      status: "unavailable",
      checks: { engine: "up", repository: "down" },
      repositoryMode: "mysql",
      timestampUtc: "2026-12-23T05:00:00.000Z",
    });
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await GET();
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(body).toEqual({
      status: "unavailable",
      service: "lich-viet-web",
      appEnv: "local",
      checks: { engine: "up", repository: "down" },
      repositoryMode: "mysql",
      timestampUtc: "2026-12-23T05:00:00.000Z",
    });
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it("does not leak environment secrets, DSN strings, or unexpected fields", async () => {
    process.env.APP_ENV = "staging";
    process.env.DATABASE_URL = "mysql://lichviet_ro:super_secret_pw@mysql:3306/lichviet";
    process.env.INTERNAL_REVALIDATE_TOKEN = "internal-secret-token-value";

    const response = await GET();
    const body = (await response.json()) as Record<string, unknown>;
    const serialized = JSON.stringify(body);

    expect(Object.keys(body).sort()).toEqual([
      "appEnv",
      "checks",
      "repositoryMode",
      "rulesVersion",
      "service",
      "status",
      "timestampUtc",
    ]);
    expect(serialized).not.toContain("super_secret_pw");
    expect(serialized).not.toContain("internal-secret-token-value");
    expect(serialized).not.toContain("mysql://");
  });
});
