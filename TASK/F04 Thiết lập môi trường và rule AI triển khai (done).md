# F04 — Thiết lập môi trường và rule AI triển khai

## 1. Thông tin chung
- **Phase:** F — Foundation / Project Setup (4 task)
- **Mục tiêu Phase:** Khởi tạo project, tooling, test, CI và source manifest.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `S`
- **Depends on:** F01,F02

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Cập nhật quy ước sau Design Gate, lệnh test thật, code boundaries, branch per task, ghi evidence, cách dùng /plan nếu hỗ trợ; bảo vệ credentials.
- **Đầu ra (Deliverables):** `AGENTS.md; docs/project/commands.md; docs/project/task-log.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] AI đọc đúng docs.
- [x] mọi task có reporting format.
- [x] không ghi secret hoặc tự deploy.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-18`): Dependencies `F01`, `F02` (và `F03`) đã `DONE`. Giao Developer Agent cập nhật `AGENTS.md` (quy ước hậu `G02`, code boundaries, reporting format, bảo vệ credentials), tạo `docs/project/commands.md` (toàn bộ lệnh chạy thật trong Docker), đồng bộ `README.md` minor note và xác minh tất cả lệnh & liên kết Markdown.*
- *Bàn giao Developer (`IN_REVIEW`, `2026-12-18`):*
  - **Deliverables đã tạo/cập nhật:**
    - [AGENTS.md](../AGENTS.md): Cập nhật quy ước hậu Design Gate `G02` (đã duyệt `2026-12-18`, hoàn tất `F01`–`F03`), bổ sung thứ tự đọc tài liệu bắt buộc trước mỗi task, mục **Post-G02 Execution & Code Boundaries** (4 nhóm ESLint boundary `eslint.config.mjs`, DB `ADR-DB-001` Chế độ B chỉ 7 bảng `DATA-REF` MySQL 8.4 + Prisma 7, nguồn tĩnh `apps/web/data/calendar/`, `FR-07` giữ `unavailable` tới `C07`–`C09`), mục **Branch per Task, `/plan` & Mandatory Reporting Format** (`feat|fix|chore|docs/<ID>-...`, `/plan` cho task `M`/`L`, mẫu báo cáo bắt buộc Developer `IN_REVIEW` & Reviewer `APPROVED`/`REQUEST_CHANGES`/`BLOCKED`, ghi nhận vào `docs/project/task-log.md`), và mục **Credentials, Secrets & Deployment Guardrails** (cấm commit `.env`/secret, tách `DATABASE_URL` `lichviet_ro` vs `MIGRATOR_DATABASE_URL` `lichviet_migrator`, cấm `NEXT_PUBLIC_*` secret, chặn tự deploy/chi phí trước các Gate `C12`/`Q01`, `Q09`, `R01`, `R03`, `R05`).
    - [docs/project/commands.md](../docs/project/commands.md): Tạo mới sổ tay lệnh chạy thật 100% trong container Docker đối chiếu khớp từng chữ với `Makefile` (`27/27` targets), `package.json` (`17` root scripts), `apps/web/package.json` & `packages/calendar-engine/package.json` (`11` filtered scripts), `apps/web/scripts/*.ts` và `.github/workflows/ci.yml` (gồm stack Docker, quality/test/timezone `TZ=Asia/Ho_Chi_Minh`, DB/Calendar CLI, đối chiếu 1:1 CI, quy ước nhánh Git, checklist trước `IN_REVIEW` và quy tắc bảo vệ credentials).
    - [README.md](../README.md): Cập nhật trạng thái hậu `F03`, sửa tiêu đề `## 2. Tech Stack & Phiên bản đã cài (F01–F03)`, bổ sung bước `pnpm calendar:validate` vào §5.4 CI khớp `.github/workflows/ci.yml`, và liên kết tới `docs/project/commands.md` ở §4 & §7.
  - **Bằng chứng kiểm tra thực tế:**
    - `make -n <target>` kiểm tra `27/27` target `Makefile` + đối chiếu `17` root scripts & `11` filtered scripts trong `docs/project/commands.md`: `exit 0` (`100%` khớp thật).
    - `sg docker -c "docker compose exec -T app pnpm calendar:validate"`: `exit 0` (`status: "ok"`, `activeVersion: "v2026.1"`, `4` sources, `26` holidayRules, `9` holidayOverrides, `FR-07` `canChi/solarTerm/auspiciousHours = false`).
    - `sg docker -c "docker compose exec -T -e TZ=Asia/Ho_Chi_Minh app pnpm --filter @lich-viet/calendar-engine test"`: `exit 0` (`4/4` tests pass).
    - `sg docker -c "docker compose exec -T -e NODE_ENV=production app pnpm check"`: `exit 0` (`lint`, `format:check`, `typecheck`, `test:coverage` `4/4` Engine `100%` + `18/18` Web = `22/22` tests, `prisma generate` `7.10.1` + `Next.js 16.5.3` production build).
    - `git ls-files -- '.env' '.env.*'`: chỉ có `.env.example`; `0` `.pnpm-store` trên host.
    - Kiểm tra tự động 100% liên kết Markdown nội bộ (tệp + `#anchor`) trên `AGENTS.md`, `docs/project/commands.md`, `README.md`, `TASK/F04 Thiết lập môi trường và rule AI triển khai.md`: `0` broken links.
  - **Ghi chú phân quyền:** Chưa tick AC và chưa cập nhật `DONE` trên `docs/project/task-log.md` (giữ quyền nghiệm thu cho Reviewer Agent độc lập và Coordinator).
- *Nghiệm thu Reviewer Agent (`DONE`, `2026-12-18`):* **Reviewer Agent (`1b6a9470`) kiểm định độc lập Vòng 1/3 `APPROVED`** (`3/3` AC pass, `0` Blocker/Major/Minor; xác minh độc lập `27/27` target `Makefile`, `65/65` links hợp lệ, `pnpm calendar:validate`, `TZ=Asia/Ho_Chi_Minh` `4/4` tests, `NODE_ENV=production pnpm check` exit `0`, `0` secret & `0` `.pnpm-store`). Coordinator chuyển `F04` → `DONE`, lập báo cáo [docs/reviews/phase-F-summary.md](../docs/reviews/phase-F-summary.md), đóng **Phase F (`4/4` `DONE`)** và mở khóa **Phase C (`C01`–`C12`)**.
