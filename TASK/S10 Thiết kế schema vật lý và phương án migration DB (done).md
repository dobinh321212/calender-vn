# S10 — Thiết kế schema vật lý và phương án migration DB

## 1. Thông tin chung
- **Phase:** S — System Design, Calendar Rules & Database Design (15 task)
- **Mục tiêu Phase:** Thiết kế kiến trúc, thuật toán/nguồn, data model, DB và API/route/cache trước code.
- **Status:** `done` (Reviewer Agent `APPROVED` ở vòng 1/3 — 2026-12-18)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** S09

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Mô tả field/type/null/default/unique/check, index theo truy vấn, timezone, retention, authorization, backup/restore; migration & seed, versioning, rollback và truy vết nguồn. Nếu không DB, ghi thiết kế tham khảo future.
- **Đầu ra (Deliverables):** `docs/design/database-physical-design.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Có bảng chi tiết, index rationale, constraint ngăn dữ liệu âm lịch sai và plan kiểm thử.
- [x] không triển khai DB trước ADR accepted.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `done` (2026-12-18)
- **Vòng 1/3 (Reviewer `8e26028d`):** `APPROVED` — xác nhận đạt 2/2 AC, đủ 14 bảng MySQL 8.x + Prisma (`7` `P0 DATA-REF` + `7` `P1`/`P2` dự phòng), DDL tham khảo, 13 index rationale (`Q1`–`Q13`), ràng buộc cứng ngăn `month = 13` & tách Civil Date vs UTC, phân quyền `lichviet_ro`/`lichviet_migrator`/`lichviet_backup`, kế hoạch migration/seed/publish/rollback/backup & 7 nhóm test `T-DB-01`..`T-DB-07`, không tạo code/DB trước `G02`.
- **Đầu ra & Bằng chứng:** [docs/design/database-physical-design.md](../docs/design/database-physical-design.md) (707 dòng), [docs/project/task-log.md](../docs/project/task-log.md)
