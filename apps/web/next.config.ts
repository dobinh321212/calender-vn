import path from "node:path";
import type { NextConfig } from "next";
import { buildInvariantSecurityHeaderEntries } from "./src/lib/security";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  transpilePackages: ["@lich-viet/calendar-engine"],
  allowedDevOrigins: ["127.0.0.1"],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: buildInvariantSecurityHeaderEntries(),
      },
    ];
  },
};

export default nextConfig;
