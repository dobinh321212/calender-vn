import { notFound, redirect } from "next/navigation";
import { buildMonthPath, parseYearRouteParam } from "@/lib/date";

export const dynamic = "force-dynamic";

export interface MonthYearShortcutRouteProps {
  readonly params: Promise<{ readonly year: string }>;
}

/**
 * Shortcut route `/lich-thang/YYYY`: per `S12` §2, redirects (`307`) to
 * `/lich-thang/YYYY/01` when `YYYY` is within supported solar bounds,
 * otherwise triggers `404` (intercepted by `proxy.ts` with `SCR-07`).
 */
export default async function MonthYearShortcutPage({ params }: MonthYearShortcutRouteProps) {
  const { year } = await params;
  const parsed = parseYearRouteParam(year);

  if (!parsed.ok) {
    notFound();
  }

  redirect(buildMonthPath(parsed.year, 1));
}
