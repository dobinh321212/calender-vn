import { redirect } from "next/navigation";
import { buildMonthPath, getVietnamToday } from "@/lib/date";

export const dynamic = "force-dynamic";

/**
 * Shortcut route `/lich-thang`: issues a `307 Temporary Redirect` to the
 * current Vietnam civil month (`/lich-thang/{vnYear}/{vnMonth}`) per `S12` §2.
 */
export default function MonthIndexRedirectPage() {
  const vnToday = getVietnamToday();
  redirect(buildMonthPath(vnToday.year, vnToday.month));
}
