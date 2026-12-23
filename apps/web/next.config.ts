import path from "node:path";
import type { NextConfig } from "next";
import { buildInvariantSecurityHeaderEntries } from "./src/lib/security";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  transpilePackages: ["@lich-viet/calendar-engine"],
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
