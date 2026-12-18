# Project: Lich Viet

## Project Instructions
- Read `docs/MASTER_DESIGN.md` (v1.2) and follow the **Mandatory Reading Order** below before starting any task.
- Follow the approved System Design (`S01`–`S15`), UI/UX Design (`U01`–`U13`), Test Plan (`G01`), and Design Gate (`G02`).
- Web-first responsive (`apps/web`). Do not develop native mobile applications (Android/iOS).
- Do not implement features outside the approved MVP (`P0` + gated `P0*` `FR-07`; no `P1`/`P2`/`P3`, no todo/meeting/habit features, no Laravel, no Redis/Queue).
- Do not invent lunar calendar data (lunar dates, Can Chi, solar terms, auspicious hours, or holidays). Never use `month = 13` for leap months — always use `isLeapMonth: boolean`.

## Post-G02 Status & Mandatory Reading Order
- **Current Milestone:** Design Gate `G02` was officially approved by the Project Owner on `2026-12-18` ([docs/reviews/design-gate.md](./docs/reviews/design-gate.md)), unlocking implementation. Foundation tasks `F01` (Docker-first workspace), `F02` (ESLint 9 boundaries, Prettier, Vitest, Playwright, CI), and `F03` (7-table `DATA-REF` MySQL 8.4 + Prisma 7 schema & versioned data in `apps/web/data/calendar/`) are `DONE`.
- **Mandatory Reading Order before starting ANY task:**
  1. [docs/MASTER_DESIGN.md](./docs/MASTER_DESIGN.md) (v1.2 — tổng thể kiến trúc, mục tiêu, ràng buộc)
  2. [docs/reviews/design-gate.md](./docs/reviews/design-gate.md) (Accepted Scope, nhánh DB `ADR-DB-001` Chế độ B, `DEF-G02-01`..`08`)
  3. [docs/project/decision-log.md](./docs/project/decision-log.md) (toàn bộ 18 ADR & quyết định đã chốt)
  4. [docs/project/commands.md](./docs/project/commands.md) (sổ tay lệnh chạy thật trong Docker)
  5. [docs/project/workflow.md](./docs/project/workflow.md) (quy trình Multi-Agent, review loop & Gates)
  6. File task cụ thể trong `TASK/<ID> <Tiêu đề>.md` (phạm vi, deliverables, AC), kết hợp [.agents/rules/01-architecture.md](./.agents/rules/01-architecture.md), [.agents/rules/02-coding-and-calendar-data.md](./.agents/rules/02-coding-and-calendar-data.md), [.agents/rules/03-testing-and-security.md](./.agents/rules/03-testing-and-security.md) và các tài liệu thiết kế/screen liên quan.

## Development Rules
- Use **TypeScript strict mode** across all workspaces (`apps/web` and `packages/calendar-engine`).
- Keep **Calendar Engine** (`packages/calendar-engine`) completely independent of UI frameworks, Next.js, database drivers, filesystem, network I/O, and system clock/timezone.
- Follow **separation of concerns**: Pages/Route Handlers → Server Services → `RuleRepository`/Prisma & Calendar Engine; UI components only render DTOs.
- Use `Asia/Ho_Chi_Minh` (`UTC+7`) civil dates (`SolarDate`, `LunarDate`) in domain logic and `Result<T>` with explicit error codes (`INVALID_DATE`, `OUT_OF_SUPPORTED_RANGE`, `INVALID_LEAP_MONTH`, `INVALID_LUNAR_DAY`, `DATA_UNAVAILABLE`) — never silently normalize invalid dates.
- Avoid unnecessary dependencies; check license compatibility and record significant libraries in ADR before adding.
- Never commit secrets or `.env` files.
- Write automated tests for every business rule (valid/invalid dates, leap years, leap lunar months, year boundaries, `Asia/Ho_Chi_Minh` midnight transitions, independent calendar fixtures).

## Post-G02 Execution & Code Boundaries
- **Automated ESLint Architecture Boundaries ([eslint.config.mjs](./eslint.config.mjs)):** Every PR/task must pass `make lint` (`pnpm lint`) enforcing 4 boundary groups:
  1. **Boundary Rule 1 — Pure Calendar Engine (`packages/calendar-engine/**` & `src/**`):** Cấm import `react`, `react-dom`, `next`/`next/*`, `prisma`/`@prisma/*`, `mysql2`/`mariadb`, `fs`/`http`/`https`/`net`/`tls`/`dns`/`child_process`/`os`/`process`, `@lich-viet/web`, `apps/web/**`, `@/*`. Riêng `src/**` biên dịch với `lib: ["ES2022"]`, `types: []` và cấm globals (`window`, `document`, `navigator`, `localStorage`, `sessionStorage`, `fetch`, `process`) cùng `Date.now()`, `new Date()`, `Date()`, `process.*`.
  2. **Boundary Rule 2 — UI / Feature / Shared Client Layers (`apps/web/src/components/**`, `features/**`, `lib/**`):** Cấm import `@prisma/*`, `prisma`, `mysql2`, `mariadb`, `src/server/**` (`@/server/*`, `../server/*`) và cấm import trực tiếp `@lich-viet/calendar-engine` / `packages/calendar-engine/**`.
  3. **Boundary Rule 2b — App Router Pages & Route Handlers (`apps/web/src/app/**`):** Chỉ gọi qua Server Services; cấm import trực tiếp `@prisma/*`, `prisma`, `mysql2`, `mariadb` và `src/server/db/**` (`@/server/db/*`, `../server/db/*`).
  4. **Boundary Rule 3 — Security & SQL Safety (`GLOBAL_RESTRICTED_SYNTAX`):** Cấm mọi khai báo/tham chiếu biến `NEXT_PUBLIC_*` chứa `SECRET`, `PASSWORD`, `PASSWD`, `TOKEN`, `PRIVATE`, `DATABASE`, `DB_URL`, `CREDENTIAL`, `API_KEY`, `AUTH_KEY`, `SIGNING_KEY`, `PASSPHRASE` và cấm tuyệt đối `$queryRawUnsafe` / `$executeRawUnsafe`.
- **Database Branch (`ADR-DB-001` Chế độ B — MySQL 8.4 + Prisma 7):**
  - Chỉ triển khai đúng **7 bảng `DATA-REF`** trong [apps/web/prisma/schema.prisma](./apps/web/prisma/schema.prisma): `rule_versions`, `rule_sources`, `rule_version_sources`, `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`, `active_rule_version` (`InnoDB`, `utf8mb4_0900_ai_ci`, `TZ=UTC`, kèm `CHECK` constraints cấm `month = 13`).
  - **Cấm** lưu bảng 73.049 ngày vào SQL (mọi ngày tính động bởi `packages/calendar-engine`) và **cấm** tạo 7 bảng `P1`/`P2` (`content_articles`, `users`, `user_settings`, `reminders`, `user_devices`, `notifications`, `audit_logs`) trong phạm vi MVP.
- **Versioned Static Source & Parity (`apps/web/data/calendar/`):**
  - Đường dẫn duy nhất cho dữ liệu nguồn kiểm duyệt và fallback (`RULE_REPO_MODE=file`) là `apps/web/data/calendar/` (5 JSON Schema Draft 2020-12 + SHA-256 `manifest.json`). Mọi cập nhật dữ liệu phải pass `make calendar-validate` và duy trì parity 100% giữa `FileRuleRepository` và `PrismaMySqlRuleRepository`.
- **FR-07 Cultural Data Gate (`ADR-008` & `ADR-016` Phương án A):**
  - Cả 3 thành phần `canChi`, `solarTerm`, `auspiciousHours` giữ trạng thái mặc định **`unavailable`** (`enabled: false`) cho đến khi từng thành phần pass 100% bộ fixture độc lập (`C07`–`C09`) và được Chủ dự án duyệt bật cờ tại `C12`/`Q09`.

## Workflow
1. Analyze requirements and read mandatory documents in order.
2. Create an implementation plan (use `/plan` or a concise written plan for `M`/`L` tasks or cross-module/DB/API/UI changes).
3. Wait for approval when touching a mandatory Gate, UI asset, scope, architecture, or cost.
4. Implement inside the Docker-first environment (`docs/project/commands.md`).
5. Run real verification commands inside Docker (`make calendar-validate`, `make check`, `make test-db`, timezone invariance `TZ=Asia/Ho_Chi_Minh` when applicable).
6. Submit structured `IN_REVIEW` handoff report to the independent Reviewer Agent (max 3 rounds).
7. Update documentation and keep task tracking in sync (Coordinator updates `DONE` & `docs/project/task-log.md` only after Reviewer `APPROVED`).

## Branch per Task, `/plan` & Mandatory Reporting Format
- **Branch per Task (`docs/project/workflow.md` §4.2):**
  - Nhánh chính: `main` (tuyệt đối không `push --force` lên `main`).
  - Quy ước đặt tên nhánh theo Task ID:
    - Tính năng / Code mới: `feat/<TASK_ID>-<mo-ta-ngan>`
    - Sửa lỗi: `fix/<TASK_ID>-<mo-ta-ngan>` hoặc `fix/BUG-<xxx>-<mo-ta-ngan>`
    - Hạ tầng / CI / Docker / Tooling: `chore/<TASK_ID>-<mo-ta-ngan>`
    - Tài liệu / Thiết kế: `docs/<TASK_ID>-<mo-ta-ngan>`
  - Quy ước commit: `<type>(<TASK_ID>): <mô tả ngắn gọn>` (ví dụ: `chore(F04): add post-G02 agent rules and docker command guide`).
- **Using `/plan` for `M`/`L` Tasks:**
  - Với mọi task cỡ `M` hoặc `L` (hoặc task ảnh hưởng nhiều module, schema DB, API contract, hay UI), bắt buộc dùng `/plan` (nếu môi trường hỗ trợ) hoặc viết kế hoạch ngắn gồm: mục tiêu, danh sách file dự kiến, chiến lược kiểm thử và rủi ro trước khi sửa code.
- **Mandatory Reporting Format (Communicate in Vietnamese):**
  - **Developer Handoff (`IN_REVIEW`):**
    1. **Task ID & Trạng thái:** `<ID>` — `IN_REVIEW` (không tự đánh dấu `DONE` hay tick AC hoàn tất).
    2. **Danh sách file đã tạo/sửa:** Đường dẫn chính xác từng file.
    3. **Đối chiếu từng Acceptance Criterion:** Tóm tắt cách đáp ứng từng mục AC trong `TASK/<ID>...md`.
    4. **Bằng chứng kiểm tra thực tế:** Ghi rõ lệnh đã chạy trong container Docker và kết quả/exit code thực tế (không làm giả output; nêu rõ mục nào chưa chạy nếu có).
    5. **Rủi ro, giả định & vấn đề mở:** Các điểm cần lưu ý cho Reviewer hoặc task sau.
  - **Reviewer Verdict (`APPROVED` / `REQUEST_CHANGES` / `BLOCKED`):**
    1. **Phạm vi kiểm tra độc lập:** Danh sách file & `git diff` đã đọc trực tiếp.
    2. **Kết quả kiểm thử độc lập & đối chiếu AC:** Output thực tế từ các lệnh Reviewer tự chạy lại và đánh giá Đạt/Chưa đạt cho từng AC.
    3. **Findings cụ thể:** Phân loại rõ `Blocker` / `Major` / `Minor` kèm đường dẫn/dòng cụ thể (nếu `REQUEST_CHANGES` hoặc `BLOCKED`).
    4. **Lưu ý Gate:** Chỉ rõ nếu task chạm Gate bắt buộc Chủ dự án duyệt.
  - **Task Log Recording:** Mọi kết quả nghiệm thu và bằng chứng cuối cùng phải được Coordinator ghi nhận đầy đủ vào [docs/project/task-log.md](./docs/project/task-log.md) ngay sau khi Reviewer `APPROVED` (và qua Gate nếu có).

## Task & Evidence Rules
- Follow the Multi-Agent Development & AI Review workflow in [docs/project/workflow.md](./docs/project/workflow.md) and task specs in `TASK/` and [docs/PLAN TASK.md](./docs/PLAN%20TASK.md).
- Work on one Task ID at a time (`A01`–`X11`); keep status in `TASK/` (`open`, `inprogress`, `<ID> <Title> (done).md`), `docs/PLAN TASK.md`, and `docs/project/task-log.md` in sync.
- **Stack & Environment:** Strictly follow [docs/MASTER_DESIGN.md](./docs/MASTER_DESIGN.md) (v1.2: Next.js Full-stack + TypeScript strict + MySQL + Prisma), [docs/PLAN TASK.md](./docs/PLAN%20TASK.md), and Docker-first development ([docs/project/commands.md](./docs/project/commands.md)). Do not change scope, invent lunar calendar data, skip tests, or weaken AC to hide bugs.
- **Multi-Agent Separation & Review Loop:**
  - Flow: `TODO` → `IN_PROGRESS` → `IN_REVIEW` → `APPROVED` or `REQUEST_CHANGES` (max 3 review rounds; escalate to Project Owner if unresolved or `BLOCKED`) → `DONE`.
  - **Developer Agent** ([.agents/agents/developer.md](./.agents/agents/developer.md)) executes the task, writes report and evidence, sets status to `IN_REVIEW`, and must **NOT** self-approve (`APPROVED`) or mark `DONE` / rename to `(done).md`.
  - **Reviewer Agent** ([.agents/agents/reviewer.md](./.agents/agents/reviewer.md)) runs in an independent context, directly inspects files, `git diff`, source docs (`MASTER_DESIGN.md`, `PLAN TASK.md`), AC, and runs independent tests; Reviewer must **NOT** edit implementation files.
  - **Coordinator** marks a task `DONE` and updates `docs/project/task-log.md` ONLY after Reviewer `APPROVED`, automatically advances to the next eligible task within the approved phase when dependencies are satisfied and no Project Owner gate/approval is triggered, and produces a Phase Summary Report (`docs/reviews/phase-<X>-summary.md`) at the end of each phase.
- Never mark any task `done` without independent verification evidence.

## Credentials, Secrets & Deployment Guardrails
- **Zero Committed Secrets:** Tuyệt đối không commit `.env`, `.env.local`, khóa bí mật, mật khẩu hay token thật vào Git. Chỉ file mẫu [`.env.example`](./.env.example) (chứa placeholder) được phép theo dõi trong Git; kiểm chứng bằng `git ls-files -- '.env' '.env.*' ':!.env.example'` phải trả rỗng.
- **Least-Privilege Database Credentials (`S10` §6.1 / `F03`):**
  - `DATABASE_URL` (`lichviet_ro`): tài khoản chỉ có quyền `SELECT` trên đúng 7 bảng `DATA-REF`; dùng duy nhất cho runtime web app.
  - `MIGRATOR_DATABASE_URL` (`lichviet_migrator`): tài khoản đặc quyền chỉ dùng cho CLI/CI (`prisma migrate deploy`, `calendar:import`, `calendar:publish`, `calendar:rollback`); **tuyệt đối không** dùng trong code runtime request path.
- **No Client-Exposed Secrets:** Cấm đặt secret/credential vào bất kỳ biến nào có tiền tố `NEXT_PUBLIC_` (được chặn tự động bởi `eslint.config.mjs` và `.github/workflows/ci.yml`).
- **Clean Host Workspace (Docker-first):** Không tạo `.pnpm-store` hoặc `node_modules` ngoài ý muốn trên máy host; mọi thao tác `pnpm` chạy trong container `app` dùng named volume `pnpm_store`.
- **Mandatory Project Owner Approval Gates (Post-G02):**
  - AI tuyệt đối **không** tự ý thay đổi phạm vi MVP, kiến trúc, UI Design System, thực hiện thao tác phá hủy dữ liệu trên môi trường thật, tự đăng ký/phát sinh chi phí (domain, VPS, dịch vụ trả phí), hoặc tự deploy production/mở index công khai (`ALLOW_INDEXING=true`).
  - Mọi mốc sau đều yêu cầu phê duyệt tường minh của Chủ dự án trước khi chuyển tiếp: **`C12`/`Q01`** (chốt `verifiedSolarRange` & kiểm chứng Calendar Engine + quyết định bật cờ `FR-07`), **`Q09`** (nghiệm thu QA MVP), **`R01`** (chuẩn bị hạ tầng/domain/VPS/chi phí), **`R03`** (Staging UAT), và **`R05`** (Production Go-Live).
