import {
  ENGINE_PACKAGE_NAME,
  ENGINE_SCHEMA_VERSION,
  SUPPORTED_TIMEZONE,
} from "@lich-viet/calendar-engine";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6 py-16">
      <section className="rounded-2xl border border-[#E6DDD1] bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold tracking-wider text-[#A52B33] uppercase">
          Foundation Phase · F01
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#1F1A17]">
          Lịch Việt — Foundation Workspace (F01)
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#5C534A]">
          Không gian phát triển Docker-first (Next.js App Router, TypeScript strict, pnpm workspace)
          đã được khởi tạo. Thuật toán lịch âm dương và giao diện MVP sẽ được triển khai ở Phase C
          và Phase W sau khi hoàn tất Foundation.
        </p>
        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[#EFE7DC] pt-6 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-[#73695E]">Engine Package</dt>
            <dd className="mt-1 font-mono text-xs font-medium text-[#1F1A17]">
              {ENGINE_PACKAGE_NAME}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#73695E]">Engine Skeleton</dt>
            <dd className="mt-1 font-mono text-xs font-medium text-[#1F1A17]">
              {ENGINE_SCHEMA_VERSION}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#73695E]">Múi giờ chuẩn</dt>
            <dd className="mt-1 font-mono text-xs font-medium text-[#1F1A17]">
              {SUPPORTED_TIMEZONE}
            </dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
