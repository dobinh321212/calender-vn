# S15 — Nghiệm thu System Design

## 1. Thông tin chung
- **Phase:** S — System Design, Calendar Rules & Database Design (15 task)
- **Mục tiêu Phase:** Thiết kế kiến trúc, thuật toán/nguồn, data model, DB và API/route/cache trước code.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** S03,S04,S05,S06,S10,S11,S12,S13,S14

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Tổng hợp system, data, DB, contracts, route, cache, security; kiểm tra sơ đồ và các ADR; review với chủ dự án.
- **Đầu ra (Deliverables):** `docs/reviews/system-design-review.md; docs/adr/index.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] ADR bắt buộc có quyết định/owner.
- [x] unresolved issues ghi Blocking hoặc Deferred. System Design được duyệt trước Design Gate. *(Đã lập báo cáo tổng hợp & danh mục quyết định `IN_REVIEW`, chờ Reviewer kiểm tra độc lập và Chủ dự án phê duyệt Exit Gate `S15`.)*

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `DONE` (2026-12-18 — Chủ dự án đã phê duyệt **Exit Gate `S15`**; Reviewer Agent độc lập đã `APPROVED` bản trước Gate [`4fce1ef2`] và xác nhận đồng bộ sau Gate [`6369dd2d`]).
- **Đầu ra đã tạo:** [docs/reviews/system-design-review.md](../docs/reviews/system-design-review.md), [docs/adr/index.md](../docs/adr/index.md), [docs/reviews/phase-S-summary.md](../docs/reviews/phase-S-summary.md), [docs/project/decision-log.md](../docs/project/decision-log.md).
- **Tóm tắt thực hiện:** Tổng hợp đầy đủ kết quả kiểm tra `S01`–`S14` (14/14 `DONE`, 22 sơ đồ Mermaid, OpenAPI 3.0.3 10 paths / 41 schemas, 0 broken links); lập chỉ mục 18 ADR (`ADR-001`–`ADR-016`, `ADR-DB-001`, `ADR-API-001`) kèm 48 quyết định con `D-S02-01`..`D-S14-05` và Owner rõ ràng; phân loại rành mạch `BLK-S15-01`..`07` (`Blocking`) vs `DEF-S15-01`..`09` (`Deferred`), không tự duyệt `Accepted` và không tạo code/DB trước `G02`.
