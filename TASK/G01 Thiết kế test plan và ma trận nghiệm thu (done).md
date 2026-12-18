# G01 — Thiết kế test plan và ma trận nghiệm thu

## 1. Thông tin chung
- **Phase:** G — Design Gate & Test Plan (2 task)
- **Mục tiêu Phase:** Chốt QA plan và phê duyệt thiết kế.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** S15,U13

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Map FR/AC/NFR với fixture, unit/integration/E2E/SEO/QA, môi trường, timezone, viewport và tiêu chí pass; định nghĩa severity và evidence.
- **Đầu ra (Deliverables):** `docs/04-testing-and-release.md; docs/test/traceability.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Mỗi P0 có test có expected result.
- [x] fixture nguồn độc lập.
- [x] trường hợp P0 có điều kiện rõ.
- [x] test plan được review.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-18`): Dependencies `S15` và `U13` đã `DONE`. Giao Developer Agent triển khai `docs/04-testing-and-release.md` và `docs/test/traceability.md` trước khi Reviewer Agent kiểm định độc lập.*
- *Nghiệm thu Reviewer Agent (`DONE`, `2026-12-18`): **Reviewer Agent (`3d22a429`) kiểm định độc lập vòng 1/3 `APPROVED`** (`4/4` AC pass, `208/208` liên kết hợp lệ trên 8 file kiểm tra, bao phủ đủ `FR-01`–`FR-07`/`FR-12`, `29/29` sub-AC, `14/14` NFR, `8/8` SCR, `8/8` UX-F, `7/7` `T-DB`, `12/12` `CT-API`, `23/23` `TC`, `14/14` `SEC`, `0` lỗi, `0` code/DB trước `G02`). Coordinator chuyển `G01` → `DONE`, mở khóa **`G02` (Design Gate)**.*
