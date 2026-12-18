import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ALLOWED_APP_ENVS = new Set(["local", "staging", "production"]);

function resolveAppEnv(): string {
  const raw = process.env.APP_ENV;
  if (raw && ALLOWED_APP_ENVS.has(raw)) {
    return raw;
  }
  return "local";
}

export function GET(): NextResponse {
  return NextResponse.json(
    {
      status: "ok",
      service: "lich-viet-web",
      appEnv: resolveAppEnv(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    },
  );
}
