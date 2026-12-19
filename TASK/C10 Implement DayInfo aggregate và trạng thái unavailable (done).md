# C10 — Implement DayInfo aggregate và trạng thái unavailable

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** C02,C05,C06,C07,C08,C09

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Kết hợp lịch dương/âm/weekday/holiday/cultural result; không fail cả day do phần cultural unverified; format hợp đồng.
- **Đầu ra (Deliverables):** `packages/calendar-engine/src/day/; tests/integration/day/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Result typed, phiên bản nguồn nhất quán.
- [x] lỗi core không giả data.
- [x] trạng thái FR-07 riêng rõ.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-21`): Dependencies `C02`, `C05`, `C06`, `C07`, `C08`, `C09` đã `DONE`. Giao Developer Agent triển khai `packages/calendar-engine/src/day/` (`getDayInfo` kết hợp solar/lunar/weekday/holidays/cultural `CanChi`, `SolarTermInfo`, `HourRange[]` từ `RuleSnapshot`, bất biến lỗi core trả `Result.err` không giả data, lỗi/tắt từng mục `FR-07` trả `unavailable` độc lập không làm fail cả ngày) và `packages/calendar-engine/tests/integration/day/`.*
- *Bàn giao kiểm duyệt (`IN_REVIEW`, `2026-12-21`): Developer Agent triển khai `packages/calendar-engine/src/day/` (`day-info.ts`, `index.ts`), re-export qua `packages/calendar-engine/src/index.ts`, và 17 integration tests tại `packages/calendar-engine/tests/integration/day/day-info.test.ts`.*
- **Nghiệm thu (`DONE`, `2026-12-21`):** Independent Reviewer Agent (`bb7227c7`) kiểm tra độc lập và xác nhận **`APPROVED`** (3/3 AC pass, 0 findings): `pnpm calendar:validate` exit `0`, `NODE_ENV=production pnpm check` exit `0`, `@lich-viet/calendar-engine` pass **283/283** tests (14 files, gồm 17/17 tests `C10`), `src/day/` đạt **100% Stmts / 100% Branch / 100% Funcs / 100% Lines** (toàn engine `99.66%` Stmts / `99.57%` Branch / `100%` Funcs / `99.66%` Lines), `@lich-viet/web` pass **18/18** tests, `TZ=Asia/Ho_Chi_Minh` & `TZ=UTC` pass, `cultural-rules.json` giữ nguyên `enabled: false`. Mở khóa `C11`.
