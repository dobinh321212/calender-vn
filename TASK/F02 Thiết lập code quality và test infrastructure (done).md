# F02 — Thiết lập code quality và test infrastructure

## 1. Thông tin chung
- **Phase:** F — Foundation / Project Setup (4 task)
- **Mục tiêu Phase:** Khởi tạo project, tooling, test, CI và source manifest.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** F01

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Cấu hình lint, format, typecheck, unit/integration/E2E runner, coverage, CI build; kiểm tra boundaries package.
- **Đầu ra (Deliverables):** `eslint/prettier/tsconfig; test config; scripts; CI quality workflow`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Các lệnh lint/typecheck/test/build và Prisma migration chạy thật được bên trong container Docker (`app`).
- [x] CI fail khi lỗi.
- [x] coverage report có baseline.
- [x] docs hướng dẫn.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-18`): Dependency `F01` đã `DONE`. Giao Developer Agent thiết lập ESLint + boundary rules, Prettier, Vitest + `@vitest/coverage-v8` + baseline unit tests, Playwright config, GitHub Actions CI và hướng dẫn trong `README.md`.*
- *Hoàn tất triển khai & chuyển `IN_REVIEW` (`2026-12-18`, Developer Agent — chờ Reviewer Agent kiểm định độc lập):*
  - **Deliverables đã tạo/cập nhật:**
    - [`eslint.config.mjs`](../eslint.config.mjs): ESLint 9 Flat Config (`eslint 9.39.5`, `@eslint/js 9.39.5`, `typescript-eslint 8.76.0`, `eslint-config-prettier 10.2.0`) với TypeScript strict lint (`no-explicit-any`, `no-unused-vars` bỏ qua `_`, `consistent-type-imports`) và 3 nhóm boundary/security rules (Engine isolation + `no-restricted-globals` + cấm `Date.now()`/`new Date()`; Client/UI/lib cấm Prisma/MySQL/`@/server/*`/`../server/*`; cấm `NEXT_PUBLIC_*` chứa tên secret và cấm `$queryRawUnsafe`/`$executeRawUnsafe`).
    - [`.prettierrc`](../.prettierrc) & [`.prettierignore`](../.prettierignore): `prettier 3.10.3` (`semi: true`, `singleQuote: false`, `trailingComma: "all"`, `printWidth: 100`), ignore `node_modules`, `.next`, `coverage`, `pnpm-lock.yaml`, `docs/design/prototype`, `contracts/openapi`, `**/*.md`.
    - [`packages/calendar-engine/vitest.config.ts`](../packages/calendar-engine/vitest.config.ts), [`packages/calendar-engine/tsconfig.test.json`](../packages/calendar-engine/tsconfig.test.json), [`packages/calendar-engine/tests/index.test.ts`](../packages/calendar-engine/tests/index.test.ts): Vitest `3.2.7` + `@vitest/coverage-v8 3.2.7` + 3 baseline tests (exports & `SUPPORTED_TIMEZONE === "Asia/Ho_Chi_Minh"`).
    - [`apps/web/vitest.config.ts`](../apps/web/vitest.config.ts), [`apps/web/tests/healthz.test.ts`](../apps/web/tests/healthz.test.ts): Vitest `3.2.7` + `@vitest/coverage-v8 3.2.7` + 11 baseline tests (`GET /healthz` 200 OK, `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, whitelist `APP_ENV`, không lộ secret).
    - [`apps/web/playwright.config.ts`](../apps/web/playwright.config.ts) & [`apps/web/tests/e2e/foundation.spec.ts`](../apps/web/tests/e2e/foundation.spec.ts): `@playwright/test 1.66.1` cấu hình 5 viewport (`desktop-1440`, `desktop-1024`, `tablet-768`, `mobile-390`, `mobile-360`) và smoke test `/` + `/healthz`.
    - [`.github/workflows/ci.yml`](../.github/workflows/ci.yml): CI Quality & Build trên `push` (`main`) & `pull_request` (guard `.env`/secret, Node 22 + `pnpm install --frozen-lockfile`, `prisma --version`, `lint`, `format:check`, `typecheck`, `test:coverage`, timezone invariance `TZ=Asia/Ho_Chi_Minh`, `NODE_ENV=production pnpm build`, upload coverage artifacts).
    - [`package.json`](../package.json), [`apps/web/package.json`](../apps/web/package.json), [`packages/calendar-engine/package.json`](../packages/calendar-engine/package.json), [`apps/web/tsconfig.json`](../apps/web/tsconfig.json), [`Makefile`](../Makefile), [`.gitignore`](../.gitignore), [`README.md`](../README.md), [`pnpm-lock.yaml`](../pnpm-lock.yaml).
  - **Bằng chứng kiểm chứng thực tế trong container Docker (`app`):**
    - `pnpm lint` (và per-package `lint`): `exit 0`.
    - **Negative tests ESLint boundaries** (tạo file tạm rồi xóa ngay sau kiểm tra): Engine import `react`/`@prisma/client` + `Date.now()`/`new Date()`/`window` → `exit 1` (6 errors); UI component import `@prisma/client`/`@/server/db`/`../server/repo` → `exit 1` (4 errors); `process.env.NEXT_PUBLIC_DATABASE_URL`/`NEXT_PUBLIC_SECRET_TOKEN` → `exit 1` (2 errors).
    - `pnpm format:check`: `exit 0` (`All matched files use Prettier code style!`).
    - `pnpm typecheck`: `exit 0` (`packages/calendar-engine` strict `src` + `tsconfig.test.json` & `apps/web`).
    - `pnpm test` & `pnpm test:coverage`: `exit 0` (`14/14` tests pass). Baseline coverage V8:
      - `@lich-viet/calendar-engine` (`src/index.ts`): `100%` Stmts / `100%` Branch / `100%` Funcs / `100%` Lines.
      - `@lich-viet/web`: `app/healthz/route.ts` `100%` Stmts/Branch/Funcs/Lines; toàn gói `36.11%` Stmts / `85.71%` Branch / `75%` Funcs / `36.11%` Lines (`layout.tsx`/`page.tsx` là UI shell Foundation).
    - `pnpm --filter @lich-viet/web exec prisma --version`: `exit 0` (`prisma 7.10.1`, `@prisma/client 7.10.1`, `Node.js v22.24.0`).
    - `pnpm --filter @lich-viet/web exec playwright test --list`: `exit 0` (`10 tests in 1 file` đủ 5 viewport).
    - `NODE_ENV=production pnpm build` (và `pnpm check` trọn chuỗi): `exit 0`.
- *Cập nhật khắc phục `REQUEST_CHANGES` Vòng 1/3 của Reviewer Agent (`7edae438`) & gửi lại `IN_REVIEW` Vòng 2/3 (`2026-12-18`, Developer Agent):*
  - **Major-1 (`eslint.config.mjs` Boundary Rule 2):** Bổ sung chặn `@lich-viet/calendar-engine` (`paths`) và `@lich-viet/calendar-engine/*` (`patterns`) trong `apps/web/src/{components,features,lib}/**`.
  - **Major-2 (`eslint.config.mjs` Boundary Rule 2b):** Thêm block rule cho `apps/web/src/app/**` cấm import trực tiếp `@prisma/client`, `prisma`, `@prisma/*`, `mysql2`, `mysql2/*`, `mariadb`, `mariadb/*`, `@/server/db`, `@/server/db/*`, `../server/db`, `../server/db/*`, `../**/server/db`, `../**/server/db/*` (không ảnh hưởng `apps/web/src/app/page.tsx` của `F01`).
  - **Minor-1 (`eslint.config.mjs` & `README.md` §5.1):** Bổ sung chặn `@lich-viet/web` và `@lich-viet/web/*` trong Boundary Rule 1 (`packages/calendar-engine/**`); bổ sung `../**/server` và `../**/server/*` (tránh `**/server/*` để không khớp nhầm `next/server` hay `react-dom/server`) trong Boundary Rule 2; cập nhật mô tả khớp trong `README.md` §5.1 (`0` broken links).
  - **Bằng chứng kiểm chứng Vòng 2 trong container Docker (`app`):**
    - 4 negative tests qua `eslint --stdin` đều trả **`exit 1`**: `apps/web/src/components/bad-engine.tsx` (`@lich-viet/calendar-engine`), `apps/web/src/app/bad-prisma.tsx` (`@prisma/client`), `packages/calendar-engine/src/bad-web.ts` (`@lich-viet/web`), `apps/web/src/features/a/b/c/bad.tsx` (`../../../../server/db`), cùng `apps/web/src/app/bad-server-db.ts` (`@/server/db`) → **`exit 1`**; positive sanity tests (`next/server` trong `components/`, `@/server/calendar` trong `app/`) → **`exit 0`**.
    - `pnpm check` (`lint` + `format:check` + `typecheck` + `test:coverage` + `NODE_ENV=production pnpm build`): **`exit 0`**.
- *Nghiệm thu Reviewer Agent (`DONE`, `2026-12-18`):* **Reviewer Agent (`7edae438`) kiểm định độc lập Vòng 2/3 `APPROVED`** (`4/4` AC pass, `0` findings; xác minh độc lập `10/10` negative ESLint boundary tests & `3/3` positive tests, `pnpm check` exit `0`, `14/14` unit tests + V8 coverage baseline, `prisma --version` `7.10.1`, `playwright test --list` `10` tests/5 viewports, `18/18` README links hợp lệ). Coordinator chuyển `F02` → `DONE`, mở khóa **`F03`**.
