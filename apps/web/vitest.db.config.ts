import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@lich-viet/calendar-engine": path.resolve(
        __dirname,
        "../../packages/calendar-engine/src/index.ts",
      ),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.integration.test.ts"],
    exclude: ["tests/e2e/**", "node_modules/**", ".next/**"],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
});
