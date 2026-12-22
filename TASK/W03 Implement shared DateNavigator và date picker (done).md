# W03 — Implement shared DateNavigator và date picker

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W01,W02,C12

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Previous/next/today, month/year picker, disabled biên, label, keyboard; dùng route + engine date arithmetic.
- **Đầu ra (Deliverables):** `apps/web/src/components/calendar/DateNavigator/; tests/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Tất cả nút làm đúng tác vụ, validate selection.
- [x] không tràn hoặc mất focus.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-21`): Dependencies `W01`, `W02`, `C12` đã `DONE`. Giao Developer Agent triển khai `apps/web/src/components/calendar/DateNavigator/` (3 chế độ `day` | `month` | `year`, nút Trước/Sau/Hôm nay|Năm nay, Picker ngày/tháng/năm có validate & chặn chọn ngoài `[minSolarYear..maxSolarYear]`, disabled biên `1901-01-01` & `2100-12-31`, label rõ ràng, touch target `>= 44px`, keyboard/focus-visible không tràn `360–1440px`, tuân thủ Boundary Rule 2 không import `@lich-viet/calendar-engine` trực tiếp trong `components/`) + tests.*
- *Bàn giao `IN_REVIEW` (`2026-12-21`, Developer Agent):*
  - *Đã bổ sung helper thuần trong `apps/web/src/lib/date/navigation.ts` & export qua `apps/web/src/lib/date/index.ts` (`shiftSolarDay`, `shiftSolarMonth`, `shiftSolarYear`, `buildDayNavigationState`, `buildMonthNavigationState`, `buildYearNavigationState` hỗ trợ `day` | `month` | `year` | `holidays`).*
  - *Đã triển khai `apps/web/src/components/calendar/DateNavigator/` (`types.ts`, `validation.ts`, `DateNavigator.tsx`, `index.ts`) và styles `.lv-date-nav*` / `.lv-date-picker*` trong `apps/web/src/styles/globals.css` dùng token `--lv-*`.*
  - *Đã viết bộ tests trong `apps/web/tests/date-navigator.test.tsx` (12 tests) và mở rộng `apps/web/tests/clock-route-parser.test.ts` (15 tests).*
- **Nghiệm thu (`DONE`, `2026-12-22`):** Independent Reviewer Agent (`fd30d79a`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major): `NODE_ENV=production pnpm check` exit `0` (`eslint .`, `prettier --check .`, `pnpm -r typecheck`, `310/310` Engine tests, `69/69` web tests gồm `date-navigator.test.tsx` `12/12` & `clock-route-parser.test.ts` `15/15`, `next build` thành công), `pnpm calendar:validate` exit `0`, `0` `.env*` tracked. *(Ghi chú Minor cho E2E: DOM tương tác trình duyệt thật của popover sẽ phủ thêm ở Playwright `Q05`/`Q06`).* Mở khóa `W04`.
