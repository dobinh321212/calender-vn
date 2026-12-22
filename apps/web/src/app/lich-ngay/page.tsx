import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * Shortcut route `/lich-ngay` (missing date slug): per `S12` §2 and `SCR-02-day.md` §1,
 * issues a `307 Temporary Redirect` to `/` (Today).
 */
export default function DayIndexRedirectPage() {
  redirect("/");
}
