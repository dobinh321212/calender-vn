# Lịch Việt — Website Lịch Vạn Niên Việt Nam

Ứng dụng web **Lịch Vạn Niên Việt Nam** (`Web-first responsive`, Next.js Full-stack + TypeScript strict + MySQL 8.4 LTS + Prisma) vận hành theo mô hình **Docker-first Development**.

> **Trạng thái hiện tại:** Đã qua Design Gate `G02`, hoàn thành `F01` (Docker-first + pnpm workspace), `F02` (ESLint 9 + architecture boundaries, Prettier, Vitest + coverage v8, Playwright 5 viewport, GitHub Actions CI), `F03` (Schema 7 bảng `DATA-REF` MySQL 8.4 + Prisma 7, 5 JSON Schema Draft 2020-12 & bộ dữ liệu nguồn `v2026.1` có SHA-256 trong `apps/web/data/calendar/`, `FileRuleRepository` ↔ `PrismaMySqlRuleRepository` parity, CLI validate/import/publish/rollback/setup-roles/backup-drill và integration tests `T-DB-01`..`T-DB-07`), và đang hoàn thiện `F04` (quy ước AI hậu `G02` trong [`AGENTS.md`](./AGENTS.md) & sổ tay lệnh chạy thật trong [`docs/project/commands.md`](./docs/project/commands.md)). Thuật toán lịch âm dương (`Phase C`) và giao diện MVP (`Phase W`) được triển khai tuần tự theo [docs/PLAN TASK.md](./docs/PLAN%20TASK.md).

---

## 1. Kiến trúc & Nguyên tắc cốt lõi

- **Modular Monolith (Next.js Full-stack):** Một ứng dụng `apps/web` (App Router, Server Components, Route Handlers `/api/v1`) dùng chung một **Pure TypeScript Calendar Engine** nội bộ (`packages/calendar-engine`).
- **Calendar Engine độc lập framework:** `packages/calendar-engine` biên dịch với `lib: ["ES2022"]`, `types: []` và **0 dependency** tới React, Next.js, Prisma, MySQL, DOM/browser APIs hay đồng hồ máy — được cưỡng chế tự động bằng ESLint boundary rules (`eslint.config.mjs`).
- **Docker-first Development:** Không yêu cầu cài Node.js, pnpm hay MySQL trên máy host — chỉ cần **Docker** và **Docker Compose v2**.
- **Bảo mật & Toàn vẹn dữ liệu lịch:**
  - Container `mysql` chỉ mở nội bộ trong mạng Docker `lich-viet-net` (`expose: ["3306"]`), **không** expose cổng `3306` ra máy host.
  - Tuyệt đối không commit `.env` hay secret thật; chỉ dùng [`.env.example`](./.env.example) làm mẫu.
  - Cấm đặt biến môi trường tiền tố `NEXT_PUBLIC_` chứa secret/credential và cấm `$queryRawUnsafe` / `$executeRawUnsafe`.
  - Múi giờ chuẩn sản phẩm: `Asia/Ho_Chi_Minh` (`UTC+7`); database lưu UTC (`TZ=UTC`, `--default-time-zone=+00:00`, `utf8mb4_0900_ai_ci`).
  - Tuyệt đối không bịa dữ liệu lịch và không dùng `month = 13` cho tháng nhuận âm lịch (luôn dùng `isLeapMonth: boolean`).

---

## 2. Tech Stack & Phiên bản đã cài (`F01`–`F03`)

| Thành phần | Công nghệ | Phiên bản cài thực tế (trong container) | Ghi chú |
|---|---|---|---|
| **Runtime** | Node.js LTS (`node:22-alpine`) | `v22.24.0` (`>=22.0.0 <23.0.0`) | Multi-stage [`Dockerfile`](./Dockerfile), non-root runner (`nextjs:nodejs`, UID/GID `1001`) |
| **Package Manager** | `pnpm` workspace | `10.11.0` (qua Corepack) | Khóa phiên bản chính xác trong `pnpm-lock.yaml` |
| **Database** | MySQL LTS (`mysql:8.4`) | `8.4.13` (`mysql:8.4`) | `TZ=UTC` (`+00:00`), `utf8mb4_0900_ai_ci`, volume `mysql_data`, mạng nội bộ `lich-viet-net` |
| **Full-stack Framework** | Next.js (App Router) + React | `next 16.5.3`, `react 19.3.1`, `react-dom 19.3.1` | `output: "standalone"`, `transpilePackages: ["@lich-viet/calendar-engine"]` |
| **Ngôn ngữ** | TypeScript (`strict: true`) | `typescript 5.9.3`, `@types/node 22.20.8` | `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch` |
| **ORM & Adapter** | Prisma + MariaDB/MySQL adapter | `prisma 7.10.1`, `@prisma/client 7.10.1`, `@prisma/adapter-mariadb 7.10.1` | Schema 7 bảng `DATA-REF` (`apps/web/prisma/schema.prisma`) + `CHECK` constraints (`F03`) |
| **JSON Schema & CLI (`F03`)** | Ajv 2020 + Ajv Formats + `tsx` | `ajv 8.20.0`, `ajv-formats 3.0.1`, `tsx 4.23.16` (`MIT`) | Validate 6 bước cho 5 JSON Schema Draft 2020-12 & SHA-256 manifest (`apps/web/data/calendar/`) |
| **Styling & Icons** | Tailwind CSS + Lucide | `tailwindcss 4.3.5`, `@tailwindcss/postcss 4.3.5`, `lucide-react 0.511.0` | Design tokens đầy đủ áp dụng tại `W01` |
| **Validation** | Zod | `zod 3.25.76` | Validate tham số API/Route theo OpenAPI ở Phase W |
| **Lint & Format (`F02`)** | ESLint 9 Flat Config + Prettier | `eslint 9.39.5`, `@eslint/js 9.39.5`, `typescript-eslint 8.76.0`, `eslint-config-prettier 10.2.0`, `prettier 3.10.3` | Cưỡng chế đầy đủ các architecture boundary & security rules trong [`eslint.config.mjs`](./eslint.config.mjs) |
| **Unit & Coverage (`F02`)** | Vitest + V8 Coverage | `vitest 3.2.7`, `@vitest/coverage-v8 3.2.7` | Xuất báo cáo `text`, `json-summary`, `lcov` cho từng workspace |
| **E2E Runner (`F02`)** | Playwright Test | `@playwright/test 1.66.1` | Cấu hình 5 viewport (`1440`, `1024`, `768`, `390`, `360`) theo `U11` / `G01` |
| **Astronomy Core (`C01`)** | `astronomy-engine` (`MIT`) | `2.1.19` (exact pin, `THIRD_PARTY_LICENSES.md`) | Bọc sau port `AstronomyProvider` trong `packages/calendar-engine` (`ADR-007`) |

---

## 3. Khởi chạy nhanh (Docker-first)

### Yêu cầu duy nhất trên máy host
- Docker Engine / Docker Desktop có Docker Compose v2 (`docker compose`).
- GNU Make (tùy chọn — nếu không dùng `make`, có thể chạy trực tiếp lệnh `docker compose`).

### Cách 1 — Dùng `Makefile` (Khuyến nghị)
```bash
# Tự tạo .env từ .env.example (nếu chưa có), build image dev và khởi động app + mysql
make up-build

# Hoặc khởi động nhanh khi image đã build sẵn
make up

# Kiểm tra trạng thái container và endpoint liveness
make ps
make health

# Chạy toàn bộ cổng kiểm tra chất lượng (lint + format:check + typecheck + test:coverage + build)
make check
```

### Cách 2 — Dùng trực tiếp `docker compose`
```bash
cp .env.example .env
docker compose up -d --build
```

Sau khi khởi động thành công:
- **Web App:** `http://localhost:3000`
- **Healthcheck (Liveness):** `http://localhost:3000/healthz`
- **MySQL 8.4:** chỉ lắng nghe nội bộ tại `mysql:3306` trong mạng Docker `lich-viet-net`.

---

## 4. Danh mục Lệnh `Makefile` (Chạy trong Container)

Toàn bộ thao tác phát triển, cài gói, lint, format, kiểm tra kiểu, test, coverage, build và migration đều thực thi bên trong container `app` thông qua [`Makefile`](./Makefile) (xem thêm hướng dẫn chi tiết, cờ tham số CLI, checklist trước `IN_REVIEW` và quy tắc bảo vệ credentials tại [`docs/project/commands.md`](./docs/project/commands.md)):

| Lệnh | Tác vụ | Lệnh Docker tương đương |
|---|---|---|
| `make up` | Tạo `.env` từ `.env.example` (nếu thiếu) và khởi động `mysql` + `app` | `docker compose up -d` |
| `make up-build` | Tạo `.env` (nếu thiếu), rebuild image và khởi động stack | `docker compose up -d --build` |
| `make down` | Dừng và gỡ container (giữ nguyên volume dữ liệu `mysql_data`) | `docker compose down` |
| `make ps` | Xem trạng thái và healthcheck các container | `docker compose ps` |
| `make logs` | Xem log trực tiếp của `app` và `mysql` | `docker compose logs -f` |
| `make shell` | Mở shell tương tác bên trong container `app` | `docker compose exec app sh` |
| `make install` | Chạy `pnpm install` trong container `app` (đồng bộ `pnpm-lock.yaml`) | `docker compose exec -T app pnpm install --store-dir=/pnpm/store --config.confirmModulesPurge=false` |
| `make lint` | Chạy ESLint + kiểm tra architecture boundaries toàn workspace | `docker compose exec -T app pnpm lint` |
| `make format` | Định dạng mã nguồn bằng Prettier theo [`.prettierrc`](./.prettierrc) | `docker compose exec -T app pnpm format` |
| `make format-check` | Kiểm tra chuẩn format Prettier (fail nếu có sai lệch) | `docker compose exec -T app pnpm format:check` |
| `make typecheck` | Chạy `tsc --noEmit` toàn workspace (`src` và `tests` strict) | `docker compose exec -T app pnpm typecheck` |
| `make test` | Chạy toàn bộ unit tests bằng Vitest (không cần MySQL) | `docker compose exec -T app pnpm test` |
| `make test-coverage` | Chạy unit tests kèm báo cáo coverage V8 (`text`, `json-summary`, `lcov`) | `docker compose exec -T app pnpm test:coverage` |
| `make test-db` | Chạy integration tests MySQL 8.4 thật `T-DB-01`..`T-DB-07` trong Docker | `docker compose exec -T app pnpm test:db` |
| `make test-e2e` | Chạy Playwright E2E smoke/functional tests (cần browser binary/URL đích) | `docker compose exec -T app pnpm test:e2e` |
| `make check` | Chạy tuần tự `lint`, `format:check`, `typecheck`, `test:coverage`, `build` | `docker compose exec -T app pnpm check` |
| `make build` | Generate Prisma Client, typecheck Engine và chạy `next build` production | `docker compose exec -T -e NODE_ENV=production app pnpm build` |
| `make migrate` | Chạy `prisma migrate deploy` trong container `app` (7 bảng `DATA-REF`) | `docker compose exec -T app pnpm migrate` |
| `make db-setup-roles` | Khởi tạo idempotent phân quyền tối thiểu `lichviet_ro` (`SELECT` 7 bảng) & `lichviet_migrator` | `docker compose exec -T app pnpm db:setup-roles` |
| `make calendar-validate` | Chạy bộ kiểm định 6 bước (5 JSON Schema Draft 2020-12 + SHA-256 + provenance) | `docker compose exec -T app pnpm calendar:validate` |
| `make calendar-import` | Import idempotent dữ liệu nguồn `apps/web/data/calendar/` vào MySQL & publish | `docker compose exec -T app pnpm calendar:import --publish` |
| `make calendar-publish` | Chuyển atomic `active_rule_version` sang phiên bản `published` (`ARGS="--version ..."`) | `docker compose exec -T app pnpm calendar:publish $(ARGS)` |
| `make calendar-rollback` | Rollback atomic `active_rule_version` về phiên bản `published` trước đó | `docker compose exec -T app pnpm calendar:rollback $(ARGS)` |
| `make db-backup-drill` | Diễn tập backup + SHA-256 + restore trên DB sạch (`lich_viet_restore_test`) & dọn dẹp | `docker compose exec -T app pnpm db:backup-drill` |
| `make prisma-version` | Kiểm tra Prisma CLI & Query/Schema Engine sẵn sàng trong container `app` | `docker compose exec -T app pnpm --filter @lich-viet/web exec prisma --version` |
| `make health` | Gọi kiểm tra `GET /healthz` bên trong container `app` | `docker compose exec -T app wget -qO- http://127.0.0.1:3000/healthz` |
| `make clean` | Dừng stack và xóa toàn bộ named volumes (gồm DB local & cache) | `docker compose down -v --remove-orphans` |

---

## 5. Chất lượng Mã nguồn, Boundary Rules, Kiểm thử & CI (`F02`)

### 5.1 ESLint 9 Flat Config & Architecture Boundary Rules ([`eslint.config.mjs`](./eslint.config.mjs))
Toàn bộ mã nguồn TypeScript (`apps/web/**`, `packages/calendar-engine/**`) chịu sự kiểm soát tự động của:
- **TypeScript Strict Lint:** `typescript-eslint` recommended, cấm `any` tường minh (`@typescript-eslint/no-explicit-any`), cấm biến thừa (ngoại trừ prefix `_`), tách riêng `import type`.
- **Boundary Rule 1 — Cô lập Calendar Engine (`packages/calendar-engine/**`):**
  - Cấm `no-restricted-imports` đối với `react`, `react-dom`, `next`, `next/*`, `prisma`, `@prisma/client`, `@prisma/*`, `mysql2`, `mariadb`, `fs`/`node:fs`, `http`/`https`/`net`/`node:*`, `@lich-viet/web`, `@lich-viet/web/*`, `apps/web/**` và alias `@/*`.
  - Riêng `packages/calendar-engine/src/**` cấm `no-restricted-globals` (`window`, `document`, `navigator`, `localStorage`, `sessionStorage`, `fetch`, `process`) và cấm `Date.now()`, `new Date()`, `Date()`, `process.*` qua `no-restricted-syntax`.
- **Boundary Rule 2 — Cô lập lớp UI / Client (`apps/web/src/components/**`, `features/**`, `lib/**`):**
  - Cấm `no-restricted-imports` đối với `@prisma/client`, `@prisma/*`, `prisma`, `mysql2`, `mysql2/*`, `mariadb`, `mariadb/*`, `@/server`, `@/server/*`, `../server`, `../server/*`, `../**/server`, `../**/server/*`, `**/apps/web/src/server/**`, `@lich-viet/calendar-engine`, `@lich-viet/calendar-engine/*`, `packages/calendar-engine/**` (không dùng `**/server/*` để tránh xung đột với `next/server` hoặc `react-dom/server`).
- **Boundary Rule 2b — Cô lập lớp App Router (`apps/web/src/app/**`):**
  - Pages và Route Handlers chỉ được gọi qua Server Services, cấm `no-restricted-imports` trực tiếp tới `@prisma/client`, `@prisma/*`, `prisma`, `mysql2`, `mysql2/*`, `mariadb`, `mariadb/*`, `@/server/db`, `@/server/db/*`, `../server/db`, `../server/db/*`, `../**/server/db`, `../**/server/db/*`.
- **Boundary Rule 3 — Bảo mật Secret & SQL (`RSK-05`, `RSK-07`):**
  - Cấm mọi tham chiếu `NEXT_PUBLIC_*` có tên chứa `SECRET`, `PASSWORD`, `TOKEN`, `DATABASE`, `PRIVATE`, `CREDENTIAL`, `API_KEY`, `PASSPHRASE` và cấm `$queryRawUnsafe` / `$executeRawUnsafe`.

### 5.2 Prettier ([`.prettierrc`](./.prettierrc) & [`.prettierignore`](./.prettierignore))
- Quy ước thống nhất: `semi: true`, `singleQuote: false`, `trailingComma: "all"`, `printWidth: 100`, `endOfLine: "lf"`.
- Bỏ qua các thư mục sinh tự động và tài liệu mẫu tĩnh (`node_modules`, `.next`, `coverage`, `pnpm-lock.yaml`, `docs/design/prototype`, `contracts/openapi`, `**/*.md`).

### 5.3 Kiểm thử Đơn vị, Coverage & Playwright E2E
- **Vitest + `@vitest/coverage-v8`:**
  - `packages/calendar-engine/vitest.config.ts`: chạy môi trường `node`, đo coverage trên `src/**/*.ts`, xuất `packages/calendar-engine/coverage/` (`text`, `json-summary`, `lcov`). Mục tiêu từ Phase C là `>= 95%` line/branch (`NFR-08`).
  - `apps/web/vitest.config.ts`: chạy môi trường `node` với alias `@/*` và `@lich-viet/calendar-engine`, loại trừ `tests/e2e/**`, xuất `apps/web/coverage/`.
  - Baseline tests `F02`: `packages/calendar-engine/tests/index.test.ts` (kiểm tra exports + `SUPPORTED_TIMEZONE === "Asia/Ho_Chi_Minh"`) và `apps/web/tests/healthz.test.ts` (kiểm tra `GET /healthz` 200 OK, `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, whitelist `APP_ENV`, không lộ secret).
- **Playwright (`apps/web/playwright.config.ts`):**
  - Cấu hình đủ 5 viewport bắt buộc theo `U11` / `G01`: `desktop-1440` (`1440×900`), `desktop-1024` (`1024×768`), `tablet-768` (`768×1024`), `mobile-390` (`390×844`), `mobile-360` (`360×800`), dùng `PLAYWRIGHT_BASE_URL` (mặc định `http://127.0.0.1:3000`).
  - Smoke test `apps/web/tests/e2e/foundation.spec.ts` kiểm tra `/healthz` và `/` (không chạy trong `pnpm test`; chạy riêng qua `pnpm test:e2e` khi có browser Chromium/Playwright runtime ở Phase Q).

### 5.4 CI Quality Workflow ([`.github/workflows/ci.yml`](./.github/workflows/ci.yml))
- Tự động chạy trên `push` (`main`) và mọi `pull_request` với Node.js 22 + `pnpm install --frozen-lockfile`.
- Kiểm soát tự động fail pipeline nếu bất kỳ bước nào lỗi:
  1. Chặn file `.env*` bị track trong Git và chặn biến `NEXT_PUBLIC_` chứa tên secret trong `.env.example`.
  2. Kiểm tra Prisma CLI sẵn sàng (`pnpm --filter @lich-viet/web exec prisma --version`).
  3. `pnpm calendar:validate` (kiểm định 6 bước cho 5 JSON Schema Draft 2020-12 & SHA-256 manifest trong `apps/web/data/calendar/`).
  4. `pnpm lint` (ESLint + toàn bộ architecture boundary & security rules).
  5. `pnpm format:check` (Prettier).
  6. `pnpm typecheck` (`tsc --noEmit` strict cho cả `src` và `tests`).
  7. `pnpm test:coverage` (`TZ=UTC`) + kiểm tra bất biến múi giờ Engine với `TZ=Asia/Ho_Chi_Minh`.
  8. `NODE_ENV=production pnpm build` + tải lên artifact báo cáo coverage (`coverage-reports`).

---

## 6. Cấu trúc Workspace

```text
lich-viet/
├── .github/
│   └── workflows/
│       └── ci.yml                   # GitHub Actions CI Quality & Build workflow (F02)
├── apps/
│   └── web/                         # @lich-viet/web — Next.js App Router Full-stack
│       ├── data/
│       │   └── calendar/            # Dữ liệu nguồn versioned (manifest.json, 5 JSON Schemas Draft 2020-12, v2026.1/)
│       ├── prisma/                  # Prisma 7 schema (7 bảng P0 DATA-REF), migrations + CHECK constraints, SQL roles template
│       ├── scripts/                 # CLI F03: validate, import, publish, rollback, setup-roles, backup-drill
│       ├── public/                  # Tài nguyên tĩnh public
│       ├── src/
│       │   ├── app/                 # App Router pages & route handlers (/, /healthz, ...)
│       │   ├── components/          # Shared UI components (Phase W; cấm import Prisma/server)
│       │   ├── features/            # Feature UI theo màn hình (Phase W; cấm import Prisma/server)
│       │   ├── lib/                 # Client API, SEO, date helpers (cấm import Prisma/server)
│       │   ├── server/
│       │   │   └── db/              # Prisma 7 client, FileRuleRepository, PrismaMySqlRuleRepository, 6-step validator, lifecycle
│       │   └── styles/              # Tailwind CSS v4 & Design tokens
│       ├── tests/
│       │   ├── calendar-validator.test.ts          # Unit tests bộ kiểm định 6 bước & FileRuleRepository (F03)
│       │   ├── db-repository.integration.test.ts   # Real MySQL 8.4 integration tests T-DB-01..T-DB-07 (F03)
│       │   ├── healthz.test.ts      # Baseline unit tests cho /healthz (F02)
│       │   └── e2e/
│       │       └── foundation.spec.ts # Playwright smoke test 5 viewport (F02)
│       ├── next.config.ts           # Standalone output & workspace transpilePackages
│       ├── prisma.config.ts         # Cấu hình Prisma 7 CLI (ưu tiên MIGRATOR_DATABASE_URL)
│       ├── playwright.config.ts     # Cấu hình Playwright 5 viewport (F02)
│       ├── postcss.config.mjs
│       ├── vitest.config.ts         # Vitest + V8 coverage cho unit tests (F02/F03)
│       ├── vitest.db.config.ts      # Vitest config cho MySQL integration tests T-DB-01..T-DB-07 (F03)
│       ├── package.json
│       └── tsconfig.json
├── packages/
│   └── calendar-engine/             # @lich-viet/calendar-engine — Pure TypeScript Engine
│       ├── src/
│       │   ├── data/                # Pure TS data & RuleRepository contracts (F03 — 0 Node/DB/UI imports)
│       │   ├── domain/              # Domain types, config, errors, Result<T>, strict validators & AstronomyProvider port (C01)
│       │   └── index.ts             # Public exports + version metadata
│       ├── tests/
│       │   ├── index.test.ts        # Baseline unit tests cho Engine exports (F02)
│       │   └── unit/domain/         # Unit tests cho domain types, config, errors & validators (C01)
│       ├── THIRD_PARTY_LICENSES.md  # Ghi nhận license MIT cho astronomy-engine@2.1.19 (C01 / DEF-G02-01)
│       ├── vitest.config.ts         # Vitest + V8 coverage cho calendar-engine (F02)
│       ├── package.json
│       ├── tsconfig.json            # lib: ["ES2022"], types: [] (cấm DOM/Node/framework trong src)
│       └── tsconfig.test.json       # Strict typecheck cho tests & vitest.config.ts (F02)
├── contracts/
│   └── openapi/calendar-v1.yaml     # OpenAPI 3.0.3 contract đã duyệt
├── docs/                            # Master Design, System Design, UI/UX, ADRs, Reviews
├── TASK/                            # Danh sách task theo Task ID (A01–X11)
├── Dockerfile                       # Multi-stage (base → deps → dev → builder → runner)
├── docker-compose.yml               # Services: mysql (8.4) + app (Next.js dev)
├── eslint.config.mjs                # ESLint 9 Flat Config + Architecture Boundary Rules (F02)
├── Makefile                         # Chuẩn hóa lệnh chạy trong container
├── package.json                     # Root pnpm workspace scripts & quality devDependencies
├── pnpm-workspace.yaml
├── tsconfig.base.json               # TypeScript strict baseline
├── .prettierrc                      # Cấu hình Prettier (F02)
├── .prettierignore                  # Danh sách ignore Prettier (F02)
├── .env.example                     # Biến môi trường mẫu (placeholders only)
├── .dockerignore
├── .gitignore
└── AGENTS.md                        # Quy tắc phát triển & Multi-Agent workflow
```

---

## 7. Tài liệu Thiết kế Tham chiếu

- [AGENTS.md](./AGENTS.md) — Quy tắc bắt buộc cho phát triển hậu `G02` và quy trình AI Review.
- [docs/project/commands.md](./docs/project/commands.md) — Sổ tay lệnh chạy thật trong Docker, đối chiếu CI & checklist kiểm chứng.
- [docs/MASTER_DESIGN.md](./docs/MASTER_DESIGN.md) — Tài liệu thiết kế tổng thể (v1.2).
- [docs/00-product-brief.md](./docs/00-product-brief.md) — Phạm vi MVP và mục tiêu sản phẩm.
- [docs/01-system-design.md](./docs/01-system-design.md) — Kiến trúc hệ thống & Docker-first.
- [docs/04-testing-and-release.md](./docs/04-testing-and-release.md) — Chiến lược kiểm thử 9 lớp, Quality Gates & CI.
- [docs/design/database-physical-design.md](./docs/design/database-physical-design.md) — Thiết kế vật lý MySQL 8.4 & Prisma (`F03`).
- [docs/design/security-operations.md](./docs/design/security-operations.md) — Bảo mật, biến môi trường, ESLint boundaries, container hardening & `/healthz`.
- [contracts/openapi/calendar-v1.yaml](./contracts/openapi/calendar-v1.yaml) — Hợp đồng API `/api/v1` và `/healthz`.
