# S11 — Thiết kế service interface, error model và API contract

## 1. Thông tin chung
- **Phase:** S — System Design, Calendar Rules & Database Design (15 task)
- **Mục tiêu Phase:** Thiết kế kiến trúc, thuật toán/nguồn, data model, DB và API/route/cache trước code.
- **Status:** `done` (Reviewer Agent `APPROVED` ở vòng 1/3 — 2026-12-18)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** S03,S06,S07

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Định nghĩa method validate/convert/day/month/year/holidays và error codes; web route adapter, DTO/types; phương án REST API v1 dự phòng nếu sau này cần mobile/DB.
- **Đầu ra (Deliverables):** `docs/design/interfaces.md` (kèm OpenAPI 3.0.3 spec `contracts/openapi/calendar-v1.yaml` theo `01-system-design.md` §4.3 & §6.4)
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Request/response minh họa, validation và versioning.
- [x] không duplicate phép tính.
- [x] API riêng chỉ đề xuất có điều kiện.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `done` (2026-12-18)
- **Vòng 1/3 (Reviewer `fcb09087`):** `APPROVED` — xác nhận đạt 3/3 AC, `OpenAPI 3.0.3` (`10` paths, `41` schemas, `131/131` `$ref` hợp lệ, `71/71` examples pass JSON Schema, `5/5` JSON blocks trong `interfaces.md` pass), khóa luồng một chiều không duplicate phép tính, `/api/v1` phục vụ web `P0` & API tách rời chỉ có điều kiện (`TRG-API-01..03`), không tạo code/DB trước `G02`. *(2 ghi chú Minor đồng bộ câu chữ OpenAPI `/today` & client method được ghi nhận cho `S15`/`W02`.)*
- **Đầu ra & Bằng chứng:** [docs/design/interfaces.md](../docs/design/interfaces.md), [contracts/openapi/calendar-v1.yaml](../contracts/openapi/calendar-v1.yaml), [docs/project/task-log.md](../docs/project/task-log.md)
