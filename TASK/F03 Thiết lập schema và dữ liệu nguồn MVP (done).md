# F03 — Thiết lập schema và dữ liệu nguồn MVP

## 1. Thông tin chung
- **Phase:** F — Foundation / Project Setup (4 task)
- **Mục tiêu Phase:** Khởi tạo project, tooling, test, CI và source manifest.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `S`
- **Depends on:** F01,S07

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Tạo thư mục versioned JSON/TS/schema (`data/calendar/`), source registry, draft/published policy, validate 6 bước; triển khai nhánh MySQL + Prisma theo `ADR-DB-001` Chế độ B (chốt version Prisma/MySQL 8.x tương thích, schema 7 bảng `DATA-REF`, migrations, phân quyền `lichviet_ro`/`lichviet_migrator`, idempotent import/seed & atomic publish/rollback CLI, MySQL integration & backup/restore test trong Docker).
- **Đầu ra (Deliverables):** `apps/web/prisma/; apps/web/data/calendar/; packages/calendar-engine/src/data/; schema validator; import/publish/rollback CLI; provenance manifest`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Schema validate (JSON Schema Draft 2020-12 & Prisma migrate trong Docker).
- [x] rule_version/source_refs bắt buộc.
- [x] dữ liệu draft không xuất public.
- [x] parity test File vs MySQL & rollback `active_rule_version` pass.
- [x] không có mock đưa vào release.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-18`): Dependencies `F01`, `S07` (và `F02`) đã `DONE`. Giao Developer Agent triển khai nhánh MySQL 8.4 + Prisma 7 (`ADR-DB-001` Chế độ B, 7 bảng `DATA-REF`), `apps/web/data/calendar/` (5 JSON Schema Draft 2020-12 + bộ dữ liệu nguồn có kiểm chứng + SHA-256), `packages/calendar-engine/src/data/` contracts, `FileRuleRepository` ↔ `PrismaMySqlRuleRepository` parity, import/publish/rollback CLI và tích hợp `T-DB-01`..`T-DB-07` trong Docker.*
- *Chuyển `IN_REVIEW` (`2026-12-18` — Developer Agent bàn giao chờ Reviewer Agent kiểm định độc lập):*
  - **Pure TS Contracts (`packages/calendar-engine/src/data/`):** Tạo `types.ts`, `index.ts` và re-export tại `src/index.ts` với đầy đủ kiểu dữ liệu nguồn & port `RuleRepository` (thuần TS, `0` import Node/DB/UI/clock, coverage `100%`).
  - **Versioned Data & 5 JSON Schemas Draft 2020-12 (`apps/web/data/calendar/`):** Hoàn thiện `schemas/` (`manifest`, `sources`, `holiday-rules`, `holiday-override`, `cultural-rules`), `manifest.json` (`activeVersion: "v2026.1"`, SHA-256 thực `sha256:a7fefb2e88bb734dba9c760112beb6a9ee7b4b155c5742d3257b41e901e10da8`) và `v2026.1/` (`4` nguồn `published`, `26` holiday rules gồm `6` ngày lễ BLLĐ 2019 + `2` mốc `monthly-observance` Mùng 1/Rằm + `18` mốc kỷ niệm/truyền thống chọn lọc theo `ADR-014`, `9` override năm `2026` theo `9441/TB-BNV` gồm `annotate-swap` `isOfficialDayOff: false`, và `cultural-rules.json` giữ cả 3 domain `FR-07` ở trạng thái `enabled: false` / `availability: "unavailable"` chờ gate `C07`–`C09`).
  - **Prisma 7 + MySQL 8.4 LTS (`apps/web/prisma/`):** Khai báo đúng 7 bảng `P0 DATA-REF` (`rule_versions`, `rule_sources`, `rule_version_sources`, `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`, `active_rule_version` — `0` bảng `P1`/`P2`), `prisma.config.ts`, migration `20261218154421_init_data_ref/migration.sql` bổ sung đầy đủ `CONSTRAINT chk_*` (cấm `month = 13`, kiểm tra domain ngày/tháng, `singleton_key = 1`, `utf8mb4_0900_ai_ci`) và phân quyền tối thiểu `lichviet_ro` (`SELECT` only 7 bảng) / `lichviet_migrator` (`setup-db-roles.ts` & `prisma/sql/setup-roles.template.sql`).
  - **Server Repositories & CLI (`apps/web/src/server/db/`, `apps/web/scripts/`):** Triển khai `calendar-data-validator.ts` (6 bước Ajv Draft 2020-12 + SHA-256 + chống mock/draft), `prisma.ts` (`@prisma/adapter-mariadb`), `FileRuleRepository`, `PrismaMySqlRuleRepository` (chỉ `SELECT` trong `RepeatableRead`), `createRuleRepository` (`RULE_REPO_MODE=mysql|file`), `calendar-lifecycle.ts`, `db-roles.ts`, `backup-restore-drill.ts` và 6 CLI scripts.
  - **Bằng chứng kiểm thử thật trong Docker (`app` + `mysql:8.4`):**
    - `pnpm migrate` & `prisma migrate status`: áp dụng `20261218154421_init_data_ref`, schema up to date.
    - `pnpm calendar:validate`: `status: "ok"`, `0` issues (`v2026.1`).
    - `pnpm db:setup-roles`: cấp quyền `SELECT ONLY` trên 7 bảng cho `lichviet_ro` và DDL/DML cho `lichviet_migrator`.
    - `pnpm calendar:import --publish` (2 lần liên tiếp): lần 1 `created`, lần 2 `idempotent-noop` (không nhân đôi dòng).
    - `pnpm db:backup-drill` + `mysqldump --single-transaction`: backup + SHA-256 + restore sang `lich_viet_restore_test` khớp `100%` 7 bảng & row count & snapshot parity rồi dọn sạch DB tạm.
    - `pnpm test:db`: **7/7 tests PASS** (`T-DB-01`..`T-DB-07`, xác nhận MySQL `3819` cho `month=13` & CHECK constraints, `1142` cho `INSERT/UPDATE/DELETE/DROP` bằng `lichviet_ro`, `100%` parity File vs MySQL, cô lập `draft`, atomic publish/rollback, `RULE_REPO_MODE=file`, backup/restore).
    - `NODE_ENV=production pnpm check`: **PASS 100%** (`eslint` 0 lỗi/0 boundary violation, `prettier --check` pass, `tsc --noEmit` pass, `packages/calendar-engine` 4/4 tests `100%` coverage, `apps/web` 18/18 unit tests pass, `next build` pass); `TZ=Asia/Ho_Chi_Minh` engine test 4/4 pass; `0` `.env` tracked, `0` `.pnpm-store` trên host.
- *Nghiệm thu Reviewer Agent (`DONE`, `2026-12-18`):* **Reviewer Agent (`ebd688b5`) kiểm định độc lập Vòng 1/3 `APPROVED`** (`5/5` AC pass, `0` Blocker/Major, `1` Minor polish ở `README.md`; xác minh độc lập `pnpm calendar:validate`, `prisma validate`, `prisma migrate status`, `pnpm test:db` `7/7` `T-DB-01`..`T-DB-07` PASS, `pnpm check` PASS, `SHA-256` khớp 100%, đúng 7 bảng `P0`, `0` bảng `P1`/`P2`, `22/22` links hợp lệ). Coordinator chuyển `F03` → `DONE`, mở khóa **`F04`**.
