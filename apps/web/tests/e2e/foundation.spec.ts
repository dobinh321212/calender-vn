import { expect, test } from "@playwright/test";

test.describe("Foundation smoke checks (F01/F02)", () => {
  test("GET /healthz returns 200 OK with no-store and noindex headers", async ({ request }) => {
    const response = await request.get("/healthz");

    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toBe("no-store");
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow");

    const body = (await response.json()) as {
      status: string;
      service: string;
      appEnv: string;
    };

    expect(body.status).toBe("ok");
    expect(body.service).toBe("lich-viet-web");
    expect(["local", "staging", "production"]).toContain(body.appEnv);
  });

  test("GET / renders the foundation workspace without horizontal overflow", async ({ page }) => {
    const response = await page.goto("/");

    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Lịch Việt");
    await expect(page.getByText("Asia/Ho_Chi_Minh")).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
