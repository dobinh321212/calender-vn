# S08 — Đánh giá và quyết định nhu cầu database

## 1. Thông tin chung
- **Phase:** S — System Design, Calendar Rules & Database Design (15 task)
- **Mục tiêu Phase:** Thiết kế kiến trúc, thuật toán/nguồn, data model, DB và API/route/cache trước code.
- **Status:** `done` (Chủ dự án đã phê duyệt Chế độ B & Reviewer Agent `APPROVED` — 2026-12-18)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** S06,S07

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Phân loại dữ liệu calculated, reference, content, user state; so sánh source-controlled files, SQLite, PostgreSQL; đánh giá chi phí vận hành, SEO, backup, update, mô hình future.
- **Đầu ra (Deliverables):** `docs/adr/ADR-DB-001.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] ADR nêu lựa chọn, điều kiện kích hoạt DB, impact bảo mật, cách chuyển đổi. Default đề xuất MVP stateless.
- [x] chờ chủ dự án duyệt (Chủ dự án đã phê duyệt **Chế độ B: MySQL 8.x + Prisma cho 7 bảng `DATA-REF` ngay từ MVP** ngày `2026-12-18`).

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `done` (2026-12-18)
- **Phê duyệt Chủ dự án (Gate `S08`):** Chọn **Chế độ B** — dùng **MySQL 8.x + Prisma** ngay từ MVP cho 7 bảng `DATA-REF`, Engine tính động, JSON versioned là nguồn import/audit, Docker-first, thiết kế đầy đủ migration/seed/index/constraint/backup/restore/rollback ở `S09`–`S10`, chưa triển khai tài khoản/CMS/Redis/queue, chưa tạo DB thật trước `G02`.
- **Xác nhận Reviewer Agent (`c6068cc9`):** `APPROVED` — đạt 100% AC và ranh giới Design Phase trước `G02`.
- **Đầu ra & Bằng chứng:** [docs/adr/ADR-DB-001.md](../docs/adr/ADR-DB-001.md), [docs/project/decision-log.md](../docs/project/decision-log.md), [docs/project/task-log.md](../docs/project/task-log.md)
