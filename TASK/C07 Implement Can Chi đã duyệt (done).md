# C07 — Implement Can Chi đã duyệt

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `done` (`DONE`)
- **Priority:** `P0*` | **Size:** `M`
- **Depends on:** C02,C05,F03,S04

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Implement riêng quy ước ngày/tháng/năm; ghi nguồn/rule version, test chuyển biên; nếu thiếu nguồn trả unavailable.
- **Đầu ra (Deliverables):** `packages/calendar-engine/src/can-chi/; tests/unit/can-chi/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Kết quả khớp fixtures.
- [x] FR-07 scope approved, không tạo fake Can Chi.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-19`): Dependencies `C02`, `C05`, `F03`, `S04` đã `DONE`. Giao Developer Agent triển khai `packages/calendar-engine/src/can-chi/` (Can Chi Hệ A `vn-canchi-tet-lunar-v1` theo `ADR-008`, provenance & `unavailable` guard khi tắt cờ hoặc thiếu nguồn/convention) và `packages/calendar-engine/tests/unit/can-chi/` (kèm fixture độc lập đối chiếu trực tiếp HKO `T{YYYY}e.txt`).*
- *Nghiệm thu độc lập (`DONE`, `2026-12-19`):* **Reviewer Agent (`fc389d7f`) kiểm định độc lập Vòng 1/3 `APPROVED`** (`2/2` AC pass, `0` Blocker/Major; đối chiếu độc lập `200/200` năm HKO `T1901e.txt`–`T2100e.txt` & `22` mốc biên, `src/can-chi/` đạt `100%` Stmts/Branch/Funcs/Lines, `201/201` Engine tests & `18/18` web tests pass, `TZ=Asia/Ho_Chi_Minh`/`America/Los_Angeles` pass, `8/8` fixture SHA-256 `C03` & `cultural-rules.json` nguyên vẹn). Coordinator chuyển `C07` sang `DONE`, mở khóa `C08`. *(Minor: xem xét parity check ở `formatSexagenaryPair` nếu cần hardening thêm).*
