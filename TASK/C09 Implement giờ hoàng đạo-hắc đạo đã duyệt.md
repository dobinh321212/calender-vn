# C09 — Implement giờ hoàng đạo/hắc đạo đã duyệt

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `inprogress` (`IN_PROGRESS`)
- **Priority:** `P0*` | **Size:** `M`
- **Depends on:** C07,F03,S04

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Version hóa bảng rule, định nghĩa 12 khoảng giờ và giờ Tý, labels, provenance; xử lý missing rules.
- **Đầu ra (Deliverables):** `packages/calendar-engine/src/culture/; tests/unit/culture/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [ ] Test coverage ngày/range/overlap/midnight.
- [ ] output cultural reference.
- [ ] không dùng dự đoán khoa học.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-19`): Dependencies `C07`, `F03`, `S04` đã `DONE`. Giao Developer Agent triển khai `packages/calendar-engine/src/culture/` (12 Giờ Hoàng đạo / Hắc đạo theo phương án H1 Civil-day Lookup tách `13` segments phủ kín `[0, 1440)`, `hourGroupKey`, `segmentRole`, bảng 12 Thần Sát theo Địa Chi ngày từ `getDayCanChiIndices`, bắt buộc kiểm tra `CULTURAL_DISCLAIMER_VI` & provenance/`unavailable` guard) và `packages/calendar-engine/tests/unit/culture/`.*
