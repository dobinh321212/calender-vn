# Báo cáo Tổng hợp Phase F — Foundation / Project Setup (`F01`–`F04`)

- **Ngày lập:** `2026-12-18`
- **Mục tiêu Phase F:** Khởi tạo hạ tầng **Docker-first Development** (`app` + `mysql:8.4`), pnpm workspace (`apps/web`, `packages/calendar-engine`), bộ công cụ chất lượng & kiểm thử (`ESLint 9` boundaries, `Prettier`, `Vitest` + V8 coverage, `Playwright`, GitHub Actions CI), nhánh lưu trữ **MySQL 8.4 LTS + Prisma 7** (đúng `7` bảng `DATA-REF` theo `ADR-DB-001` Chế độ B + `apps/web/data/calendar/` `v2026.1` với `5` JSON Schema Draft 2020-12 & CLI import/publish/rollback), và quy ước AI hậu Design Gate `G02`.
- **Trạng thái Phase F:** **`DONE` (`4/4` task `F01`–`F04` đã hoàn tất, toàn bộ đều đạt kiểm định độc lập `APPROVED` từ Reviewer Agent và vượt qua kiểm thử thực tế trong container Docker; mở khóa Phase C: `C01`–`C12`).**

---

## 1. Tổng hợp Tiến độ 4 Task trong Phase F

| Task ID | Tiêu đề | Trạng thái | Reviewer Agent Độc lập | Đầu ra Chính |
|---|---|---|---|---|
| `F01` | Khởi tạo repository và workspace | **`DONE`** | Reviewer `80aa907c` (`APPROVED` vòng 3/3 sau khi vá `.pnpm-store` volume & untrack file tự sinh Next.js 16) | [Dockerfile](../../Dockerfile), [docker-compose.yml](../../docker-compose.yml), [Makefile](../../Makefile), [README.md](../../README.md), [pnpm-lock.yaml](../../pnpm-lock.yaml), `apps/web/`, `packages/calendar-engine/` |
| `F02` | Thiết lập code quality và test infrastructure | **`DONE`** | Reviewer `7edae438` (`APPROVED` vòng 2/3 sau khi bổ sung đủ 4 nhóm ESLint boundary & negative tests) | [eslint.config.mjs](../../eslint.config.mjs), [.prettierrc](../../.prettierrc), [ci.yml](../../.github/workflows/ci.yml), `vitest.config.ts`, `playwright.config.ts` |
| `F03` | Thiết lập schema và dữ liệu nguồn MVP | **`DONE`** | Reviewer `ebd688b5` (`APPROVED` vòng 1/3, `0` Blocker/Major, `7/7` real MySQL tests `T-DB-01`..`07` PASS) | [schema.prisma](../../apps/web/prisma/schema.prisma), [manifest.json](../../apps/web/data/calendar/manifest.json), `apps/web/src/server/db/`, `apps/web/scripts/`, `packages/calendar-engine/src/data/` |
| `F04` | Thiết lập môi trường và rule AI triển khai *(Exit Phase F)* | **`DONE`** | Reviewer `1b6a9470` (`APPROVED` vòng 1/3, `0` findings, `27/27` Makefile targets khớp thật) | [AGENTS.md](../../AGENTS.md), [commands.md](../project/commands.md), [task-log.md](../project/task-log.md), [README.md](../../README.md) |

---

## 2. Phiên bản Tech Stack Đã Pin & Kiểm chứng Thực tế (`DEF-G02-01`)

| Thành phần | Phiên bản Chốt (trong `pnpm-lock.yaml` / Docker) | License |
|---|---|---|
| **Node.js / pnpm** | `node:22-alpine` (`v22.24.0`) · `pnpm 10.11.0` | MIT |
| **MySQL** | `mysql:8.4` (`8.4.13`, `TZ=UTC` `+00:00`, `utf8mb4_0900_ai_ci`, nội bộ `3306/tcp`) | GPL-2.0 (container) |
| **Next.js / React** | `next 16.5.3` (Turbopack, `output: "standalone"`) · `react 19.3.1` | MIT |
| **TypeScript** | `5.9.3` (`strict: true`, `noUncheckedIndexedAccess: true`) | Apache-2.0 |
| **Prisma ORM** | `prisma 7.10.1` · `@prisma/client 7.10.1` · `@prisma/adapter-mariadb 7.10.1` | Apache-2.0 |
| **Tailwind / Zod / Lucide** | `tailwindcss 4.3.5` · `zod 3.25.76` · `lucide-react 0.511.0` | MIT / MIT / ISC |
| **Validator / CLI** | `ajv 8.20.0` · `ajv-formats 3.0.1` · `tsx 4.23.16` | MIT |
| **Quality / Test** | `eslint 9.39.5` · `typescript-eslint 8.76.0` · `prettier 3.10.3` · `vitest 3.2.7` · `@vitest/coverage-v8 3.2.7` · `@playwright/test 1.66.1` | MIT / Apache-2.0 |

---

## 3. Bằng chứng Kiểm chứng Thực tế trong Container Docker

1. **Hạ tầng Docker-first (`F01`):**
   - `calender-vn-app-1` (`0.0.0.0:3000->3000/tcp`) và `calender-vn-mysql-1` (`3306/tcp` nội bộ, volume `mysql_data`) đều `Up (healthy)`.
   - `GET http://127.0.0.1:3000/healthz` trả `200 OK` (`Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`); SSR `/` render `@lich-viet/calendar-engine` (`0.1.0-f01`, `Asia/Ho_Chi_Minh`).
   - `.pnpm-store` cô lập vào named volume `pnpm_store:/pnpm/store` (`0` rác trên host); `0` file `.env` tracked trong Git.
2. **Code Quality, Architecture Boundaries & CI (`F02`):**
   - `10/10` negative ESLint boundary tests (`@lich-viet/calendar-engine` trong UI, `@prisma/client`/`@/server/db` trong `app/`, `@lich-viet/web` trong Engine, `Date.now()`/`window`/`process` trong Engine, `NEXT_PUBLIC_*` secret, `$queryRawUnsafe`) đều bị chặn `exit 1`; `3/3` positive tests `exit 0`.
   - `NODE_ENV=production pnpm check` (`lint`, `format:check`, `typecheck`, `test:coverage`, `prisma generate`, `next build`): **`exit 0`** (`22/22` unit tests pass, `100%` baseline coverage ở `@lich-viet/calendar-engine` và `/healthz`).
   - `.github/workflows/ci.yml` không có `continue-on-error: true`, chạy đầy đủ guard secret, `calendar:validate`, `lint`, `format:check`, `typecheck`, `test:coverage`, `TZ=Asia/Ho_Chi_Minh`, và production build.
3. **Database 7 bảng `DATA-REF` & Dữ liệu nguồn `v2026.1` (`F03`):**
   - `pnpm calendar:validate`: `status: "ok"` (5 JSON Schema Draft 2020-12 + 6 bước validate, `v2026.1` SHA-256 `a7fefb2e...`, `4` nguồn `published`, `26` holiday rules gồm `6` BLLĐ 2019 + `2` `monthly-observance` + `18` mốc kỷ niệm/truyền thống, `9` overrides năm `2026` theo `9441/TB-BNV`, cả 3 domain `FR-07` giữ `enabled: false` / `availability: "unavailable"`).
   - `pnpm test:db`: **`7/7` real MySQL integration tests PASS (`T-DB-01`..`T-DB-07`)** — xác nhận đúng 7 bảng `P0` (`0` bảng `P1`/`P2`), MySQL `CHECK` error `3819` cấm `month = 13`, idempotent import, `100%` parity `FileRuleRepository` ↔ `PrismaMySqlRuleRepository`, cô lập `draft`, atomic publish/rollback `active_rule_version`, `RULE_REPO_MODE=file`, quyền tối thiểu `lichviet_ro` error `1142` với DML/DDL, và backup + SHA-256 + restore drill sạch.
4. **Quy ước hậu `G02` & Sổ tay Lệnh (`F04`):**
   - [AGENTS.md](../../AGENTS.md) và [docs/project/commands.md](../project/commands.md) đồng bộ 100% với `27/27` target `Makefile`, quy ước nhánh/commit, reporting format và guardrails bảo vệ credentials/deploy (`65/65` liên kết nội bộ hợp lệ).

---

## 4. Điểm Mở Chuyển tiếp sang Phase C (`C01`–`C12`)

- **Pin `astronomy-engine` (`MIT`) & license** tại `C01` (`DEF-G02-01`), bọc sau port `AstronomyProvider` giữ 100% thuần khiết `packages/calendar-engine`.
- **Thu thập & kiểm chứng độc lập 3 lớp (`C03`–`C05`)** để khóa `verifiedSolarRange` (mục tiêu `1901–2100`, hồi tố `UTC+7` tính toán) và trình Chủ dự án chốt tại Gate **`C12`/`Q01`**.
- **Cổng `FR-07` (`C07`–`C09`):** Giữ `canChi`, `solarTerm`, `auspiciousHours` ở trạng thái `unavailable` cho tới khi từng phần pass 100% fixture độc lập và được duyệt bật cờ tại **`C12`/`Q09`**.

> **Kết thúc Phase F (`DONE` — `38/91` task `A01`–`F04` đã hoàn tất):** Sẵn sàng khởi chạy **Phase C — Calendar Engine (`C01` — Implement domain types, config và errors)**.
