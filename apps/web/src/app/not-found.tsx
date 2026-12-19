import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/layout";

export const metadata: Metadata = {
  title: "Không tìm thấy trang hoặc ngày — Lịch Việt",
  description:
    "Đường dẫn hoặc ngày bạn yêu cầu không tồn tại trên Lịch Việt. Vui lòng quay về Hôm nay, Xem Lịch tháng hoặc Đổi ngày âm dương.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <AppShell activeNav="none" hideBreadcrumb>
      <section
        className="mx-auto max-w-[720px] rounded-2xl border border-[var(--lv-color-border-subtle)] bg-[var(--lv-color-surface)] p-5 shadow-[var(--lv-shadow-card)] sm:p-6 lg:p-8"
        aria-labelledby="lv-error-title"
      >
        <div className="flex flex-col items-start gap-4">
          <span className="inline-flex items-center rounded-full border border-[var(--lv-color-danger-border)] bg-[var(--lv-color-danger-soft)] px-3 py-1 text-xs font-semibold tracking-wide text-[var(--lv-color-danger)]">
            404 · Không tìm thấy
          </span>

          <h1
            id="lv-error-title"
            className="text-2xl font-bold tracking-tight text-[var(--lv-color-text-primary)] lg:text-[2rem]"
          >
            Không tìm thấy trang hoặc ngày bạn yêu cầu
          </h1>

          <p className="max-w-[70ch] text-base leading-relaxed text-[var(--lv-color-text-secondary)]">
            Đường dẫn không tồn tại, sai định dạng chuẩn (YYYY-MM-DD), ngày không có thật trên lịch
            Dương (như 29/02 ở năm không nhuận hoặc 30/02), hoặc vượt ngoài phạm vi năm hỗ trợ của
            Lịch Việt. Hệ thống không tự động chuyển sang ngày khác khi ngày nhập vào không hợp lệ.
          </p>

          <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--lv-color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--lv-color-text-on-primary)] no-underline transition-colors hover:bg-[var(--lv-color-primary-hover)]"
            >
              Về Hôm nay
            </Link>
            <Link
              href="/lich-thang"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--lv-color-border-control)] bg-[var(--lv-color-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--lv-color-text-primary)] no-underline transition-colors hover:bg-[var(--lv-color-surface-hover)]"
            >
              Xem Lịch tháng
            </Link>
            <Link
              href="/doi-ngay-am-duong"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--lv-color-border-subtle)] bg-[var(--lv-color-surface-muted)] px-5 py-2.5 text-sm font-semibold text-[var(--lv-color-primary)] underline underline-offset-4 transition-colors hover:bg-[var(--lv-color-primary-soft)]"
            >
              Đổi ngày
            </Link>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
