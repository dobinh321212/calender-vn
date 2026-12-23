import { HolidayNotFoundBoundary } from "@/features/holidays";
import { DEFAULT_SOLAR_YEAR_BOUNDS, getVietnamToday } from "@/lib/date";
import { getCalendarMeta } from "@/server/calendar";

export default async function HolidaysNotFoundPage() {
  const vnToday = getVietnamToday();
  const metaRes = await getCalendarMeta().catch(() => null);
  const meta = metaRes && metaRes.ok ? metaRes.data.data : undefined;

  const supportedRange = meta?.supportedSolarRange ?? DEFAULT_SOLAR_YEAR_BOUNDS;
  const shellMeta = meta
    ? {
        rulesVersion: meta.rulesVersion,
        supportedSolarRange: meta.supportedSolarRange,
        verifiedSolarRange: meta.verifiedSolarRange,
      }
    : undefined;

  return (
    <HolidayNotFoundBoundary vnToday={vnToday} supportedRange={supportedRange} meta={shellMeta} />
  );
}
