import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GET, dynamic } from "@/app/healthz/route";

describe("GET /healthz handler", () => {
  const originalAppEnv = process.env.APP_ENV;
  const originalDatabaseUrl = process.env.DATABASE_URL;
  const originalInternalToken = process.env.INTERNAL_REVALIDATE_TOKEN;

  beforeEach(() => {
    delete process.env.APP_ENV;
  });

  afterEach(() => {
    if (originalAppEnv === undefined) {
      delete process.env.APP_ENV;
    } else {
      process.env.APP_ENV = originalAppEnv;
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

  it("returns 200 OK with no-store and noindex headers", async () => {
    const response = GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");

    const body = (await response.json()) as Record<string, unknown>;
    expect(body).toEqual({
      status: "ok",
      service: "lich-viet-web",
      appEnv: "local",
    });
  });

  it.each(["local", "staging", "production"] as const)(
    "accepts whitelisted APP_ENV value %s",
    async (envName) => {
      process.env.APP_ENV = envName;

      const response = GET();
      const body = (await response.json()) as { appEnv: string };

      expect(response.status).toBe(200);
      expect(body.appEnv).toBe(envName);
    },
  );

  it.each(["", "dev", "prod", "invalid-env", "production;drop table"])(
    "falls back to 'local' when APP_ENV is not whitelisted (%j)",
    async (untrustedEnv) => {
      process.env.APP_ENV = untrustedEnv;

      const response = GET();
      const body = (await response.json()) as { appEnv: string };

      expect(response.status).toBe(200);
      expect(body.appEnv).toBe("local");
    },
  );

  it("does not leak environment secrets or unexpected fields", async () => {
    process.env.APP_ENV = "staging";
    process.env.DATABASE_URL = "mysql://lichviet_ro:super_secret_pw@mysql:3306/lichviet";
    process.env.INTERNAL_REVALIDATE_TOKEN = "internal-secret-token-value";

    const response = GET();
    const body = (await response.json()) as Record<string, unknown>;
    const serialized = JSON.stringify(body);

    expect(Object.keys(body).sort()).toEqual(["appEnv", "service", "status"]);
    expect(serialized).not.toContain("super_secret_pw");
    expect(serialized).not.toContain("internal-secret-token-value");
    expect(serialized).not.toContain("mysql://");
  });
});
