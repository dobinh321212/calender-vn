# C01 — Implement domain types, config và errors

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `inprogress` (`IN_PROGRESS`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** F02,S03

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Implement SolarDate/LunarDate/Result/CalendarConfig; immutable rule version; validation shape, range; no framework dependency.
- **Đầu ra (Deliverables):** `packages/calendar-engine/src/domain/; tests/unit/domain/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [ ] Unit tests invalid types, bounds, leap flag, errors.
- [ ] package không import UI/network.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-19`): Dependencies `F02`, `S03` (và toàn bộ Phase F `F01`–`F04`) đã `DONE`. Giao Developer Agent triển khai `packages/calendar-engine/src/domain/`, `packages/calendar-engine/tests/unit/domain/`, và pin `astronomy-engine@2.1.19` (`MIT`, `DEF-G02-01`).*
