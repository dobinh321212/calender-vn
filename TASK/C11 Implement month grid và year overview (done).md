# C11 — Implement month grid và year overview

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** C02,C05,C06,C10

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Tạo grid 7 cột, offset, ngày liền kề, range, summary 12 tháng; year chỉ tính dữ liệu cần thiết, tránh N+1.
- **Đầu ra (Deliverables):** `packages/calendar-engine/src/month/; src/year/; tests/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Test mọi offset, leap year, 28–31 ngày, 12 tháng đủ, không trùng/mất ngày.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-21`): Dependencies `C02`, `C05`, `C06`, `C10` đã `DONE`. Giao Developer Agent triển khai `packages/calendar-engine/src/month/` (`getMonthGrid`: lưới 7 cột x 6 hàng bắt đầu Thứ Hai `weekStartsOn: 1`, ngày liền kề tháng trước/sau, `isInSupportedRange`, `isBoundaryDisabled` & `lunar: null` ngoài dải hỗ trợ) và `packages/calendar-engine/src/year/` (`getYearOverview`: 12 tháng đủ `YearMonthSummary`, `isSolarLeapYear`, `majorHolidays`, tính gọn tránh N+1 `getDayInfo` toàn 365/366 ngày) cùng tests.*
- **Bàn giao Review (`IN_REVIEW`, `2026-12-21` — Developer Agent):**
  - Đã tách helper dùng chung xác thực cấu hình & `RuleSnapshot` (`resolveEffectiveCalendarConfig`, `resolvePublishedSnapshotWithConfig`) tại `packages/calendar-engine/src/holidays/snapshot-context.ts` và tái sử dụng cho `day`, `month`, `year`.
  - Đã triển khai `packages/calendar-engine/src/month/month-grid.ts` (`getMonthGrid`: lưới mặc định cố định 6 hàng x 7 cột = 42 ô `MonthCell` bắt đầu Thứ Hai `weekStartsOn: 1`, hỗ trợ `fixedSixWeeks: false` cho chế độ tối thiểu 4–6 tuần khớp fixture `C03`, xử lý batch lễ theo năm và đánh dấu ô ngoài biên `[minSolarYear..maxSolarYear]` với `lunar: null`, `isInSupportedRange: false`, `isBoundaryDisabled: true`, `holidays: []`, `hasHoliday: false`).
  - Đã triển khai `packages/calendar-engine/src/year/year-overview.ts` (`getYearOverview`: 12 `YearMonthSummary` đủ `month: 1..12`, `firstWeekday`, `daysInMonth`, `holidayDates` không trùng ngày, `isSolarLeapYear`, `majorHolidays` tách biệt khỏi `monthly-observance` và `annotate-swap`, tuyệt đối không gọi `getDayInfo` / Can Chi / Tiết khí / Giờ Hoàng đạo trên từng ngày).
  - Đã re-export `./month` và `./year` từ `packages/calendar-engine/src/index.ts`.
  - Đã bổ sung tests tại `packages/calendar-engine/tests/integration/month/month-grid.test.ts` (`13` tests) và `packages/calendar-engine/tests/integration/year/year-overview.test.ts` (`7` tests).
- **Nghiệm thu (`DONE`, `2026-12-21`):** Independent Reviewer Agent (`10139b9d`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` findings): `pnpm calendar:validate` exit `0`, `NODE_ENV=production pnpm check` exit `0`, `@lich-viet/calendar-engine` pass **303/303** tests (16 files, gồm `13/13` `month-grid.test.ts` & `7/7` `year-overview.test.ts`), `src/month/` & `src/year/` & `src/day/` & `src/holidays/snapshot-context.ts` đạt **100% Stmts / 100% Branch / 100% Funcs / 100% Lines** (toàn engine `99.69%` Stmts / `99.6%` Branch / `100%` Funcs), `@lich-viet/web` pass **18/18** tests, `TZ=Asia/Ho_Chi_Minh` & `TZ=UTC` pass, `cultural-rules.json` giữ nguyên `enabled: false`. Mở khóa `C12` (Exit Gate Phase C).
