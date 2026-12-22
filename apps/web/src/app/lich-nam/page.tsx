import { redirect } from "next/navigation";
import { buildYearPath, getVietnamToday } from "@/lib/date";

export const dynamic = "force-dynamic";

/**
 * Shortcut route `/lich-nam`: issues a `307 Temporary Redirect` to the
 * current Vietnam civil year (`/lich-nam/{vnYear}`) per `S12` §2.
 */
export default function YearIndexRedirectPage() {
  const vnToday = getVietnamToday();
  redirect(buildYearPath(vnToday.year));
}
