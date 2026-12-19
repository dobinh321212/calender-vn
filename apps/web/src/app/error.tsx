"use client";

import Link from "next/link";
import { AppShell } from "@/components/layout";

export interface GlobalErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

export default function GlobalError({ error: _error, reset }: GlobalErrorProps) {
  return (
    <AppShell activeNav="none" hideBreadcrumb>
      <section
        className="mx-auto max-w-[720px] rounded-2xl border border-[var(--lv-color-border-subtle)] bg-[var(--lv-color-surface)] p-5 shadow-[var(--lv-shadow-card)] sm:p-6 lg:p-8"
        aria-labelledby="lv-error-title"
      >
        <div className="flex flex-col items-start gap-4">
          <span className="inline-flex items-center rounded-full border border-[var(--lv-color-danger-border)] bg-[var(--lv-color-danger-soft)] px-3 py-1 text-xs font-semibold tracking-wide text-[var(--lv-color-danger)]">
            500 · Sự cố hệ thống
          </span>

          <h1
            id="lv-error-title"
            className="text-2xl font-bold tracking-tight text-[var(--lv-color-text-primary)] lg:text-[2rem]"
          >
            Đã xảy ra sự cố hệ thống
          </h1>

          <p className="max-w-[70ch] text-base leading-relaxed text-[var(--lv-color-text-secondary)]">
            Hệ thống gặp sự cố ngoài dự kiến khi xử lý yêu cầu. Bạn vui lòng thử tải lại hoặc quay
            về trang Hôm nay để tiếp tục tra cứu.
          </p>

          <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-[var(--lv-color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--lv-color-text-on-primary)] transition-colors hover:bg-[var(--lv-color-primary-hover)]"
            >
              Thử lại
            </button>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--lv-color-border-control)] bg-[var(--lv-color-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--lv-color-text-primary)] no-underline transition-colors hover:bg-[var(--lv-color-surface-hover)]"
            >
              Về Hôm nay
            </Link>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
