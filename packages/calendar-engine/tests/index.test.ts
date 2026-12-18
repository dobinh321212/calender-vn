import { describe, expect, it } from "vitest";
import {
  CULTURAL_DISCLAIMER_VI,
  ENGINE_PACKAGE_NAME,
  ENGINE_SCHEMA_VERSION,
  SUPPORTED_TIMEZONE,
} from "../src/index";

describe("@lich-viet/calendar-engine baseline exports", () => {
  it("exposes the canonical workspace package name", () => {
    expect(ENGINE_PACKAGE_NAME).toBe("@lich-viet/calendar-engine");
  });

  it("exposes a valid SemVer schema version identifier", () => {
    expect(ENGINE_SCHEMA_VERSION).toBe("1.0.0");
    expect(ENGINE_SCHEMA_VERSION).toMatch(/^\d+\.\d+\.\d+(-[a-z0-9.]+)?$/);
  });

  it("pins the supported product timezone to Asia/Ho_Chi_Minh (UTC+7)", () => {
    expect(SUPPORTED_TIMEZONE).toBe("Asia/Ho_Chi_Minh");
  });

  it("exposes the approved Vietnamese cultural disclaimer constant", () => {
    expect(CULTURAL_DISCLAIMER_VI).toBe(
      "Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo.",
    );
  });
});
