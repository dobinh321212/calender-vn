import { redirect } from "next/navigation";
import { buildHolidaysPath, getVietnamToday } from "@/lib/date";

export const dynamic = "force-dynamic";

/**
 * Shortcut route `/ngay-le`: issues a `307 Temporary Redirect` to the
 * current Vietnam civil year (`/ngay-le/{vnYear}`).
 */
export default function HolidaysIndexRedirectPage() {
  const vnToday = getVietnamToday();
  redirect(buildHolidaysPath(vnToday.year));
}
