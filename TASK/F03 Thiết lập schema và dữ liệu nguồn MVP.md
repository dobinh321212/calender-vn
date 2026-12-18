# F03 — Thiết lập schema và dữ liệu nguồn MVP

## 1. Thông tin chung
- **Phase:** F — Foundation / Project Setup (4 task)
- **Mục tiêu Phase:** Khởi tạo project, tooling, test, CI và source manifest.
- **Status:** `open`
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
- [ ] Schema validate (JSON Schema Draft 2020-12 & Prisma migrate trong Docker).
- [ ] rule_version/source_refs bắt buộc.
- [ ] dữ liệu draft không xuất public.
- [ ] parity test File vs MySQL & rollback `active_rule_version` pass.
- [ ] không có mock đưa vào release.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Chưa thực hiện (`open`).*
