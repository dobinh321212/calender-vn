import { AppShell, type ShellMetaDto } from "@/components/layout";
import { getVietnamToday, VIETNAM_TIMEZONE } from "@/lib/date";
import { getCalendarMeta } from "@/server/calendar";

export const dynamic = "force-dynamic";

function formatSolarDateShort(year: number, month: number, day: number): string {
  return `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${String(year).padStart(4, "0")}`;
}

export default async function HomePage() {
  const vnToday = getVietnamToday();
  const metaResult = await getCalendarMeta();

  const shellMeta: ShellMetaDto | undefined = metaResult.ok
    ? {
        rulesVersion: metaResult.data.data.rulesVersion,
        supportedSolarRange: metaResult.data.data.supportedSolarRange,
        verifiedSolarRange: metaResult.data.data.verifiedSolarRange,
      }
    : undefined;

  return (
    <AppShell activeNav="today" hideBreadcrumb vnToday={vnToday} meta={shellMeta}>
      <section className="relative rounded-2xl border border-[var(--lv-color-border-subtle)] bg-[var(--lv-color-surface)] p-5 shadow-[var(--lv-shadow-card)] sm:p-6 lg:p-8">
        <p className="text-xs font-semibold tracking-wider text-[var(--lv-color-primary)] uppercase">
          App Shell · Thiết kế chuẩn bị MVP
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--lv-color-text-primary)] lg:text-[2rem]">
          Lịch Việt — Không gian tra cứu Lịch Vạn Niên
        </h1>
        <p className="mt-3 max-w-[70ch] text-base leading-relaxed text-[var(--lv-color-text-secondary)]">
          Hệ thống design tokens, typography tiếng Việt tự lưu trữ, khung điều hướng App Shell, đồng
          hồ chuẩn Việt Nam và dịch vụ lịch đã sẵn sàng cho các màn hình tra cứu lịch âm dương ở các
          task tiếp theo.
        </p>
        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--lv-color-border-subtle)] pt-6 text-sm sm:grid-cols-3">
          <div className="min-w-0">
            <dt className="text-xs font-medium text-[var(--lv-color-text-secondary)]">
              Hôm nay (UTC+7)
            </dt>
            <dd className="lv-tabular mt-1 font-mono text-xs font-semibold text-[var(--lv-color-text-primary)]">
              {formatSolarDateShort(vnToday.year, vnToday.month, vnToday.day)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium text-[var(--lv-color-text-secondary)]">
              Phiên bản quy tắc
            </dt>
            <dd className="lv-tabular mt-1 font-mono text-xs font-semibold text-[var(--lv-color-text-primary)]">
              {shellMeta ? shellMeta.rulesVersion : "Đang kết nối dữ liệu"}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium text-[var(--lv-color-text-secondary)]">
              Múi giờ chuẩn
            </dt>
            <dd className="lv-tabular mt-1 font-mono text-xs font-semibold text-[var(--lv-color-text-primary)]">
              {VIETNAM_TIMEZONE}
            </dd>
          </div>
        </dl>
      </section>
    </AppShell>
  );
}
