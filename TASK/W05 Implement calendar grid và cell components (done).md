# W05 — Implement calendar grid và cell components

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W01,C12,W03

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Calendar cells đa trạng thái, lunar labels, month leap indicator, adjacent cells, focus/keyboard, legends, compact-year variants.
- **Đầu ra (Deliverables):** `apps/web/src/components/calendar/grid/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Accessibility/state matrix pass.
- [x] 7 cột không ngang overflow.
- [x] holiday không chỉ màu.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-22`): Dependencies `W01`, `C12`, `W03` đã `DONE` (mockup `SCR-01`/`SCR-03`/`SCR-04` & `state-matrix.md` đã duyệt tại `U13`/`G02`). Giao Developer Agent triển khai `apps/web/src/components/calendar/grid/` (`CalendarCell` 9 trạng thái theo `state-matrix.md`, `MonthGrid` 7 cột × 6 hàng Thứ Hai đầu tuần với roving tabindex + điều hướng bàn phím + ngày liền kề + nhãn tháng nhuận + chỉ báo lễ không chỉ màu, `CompactMonthGrid` cho `SCR-01`, `MiniMonthCalendar` cho `SCR-04` với ô ngày tĩnh giảm tab stop, `CalendarLegend`) + tests.*
- *Bàn giao review (`IN_REVIEW`, `2026-12-22`):*
  - Đã cập nhật `apps/web/src/lib/calendar/types.ts` & `apps/web/src/lib/calendar/index.ts` (bổ sung `CalendarCellVisualState`, `CellHolidayMarkerMeta`, `formatLunarCellLabel`, `getCellHolidayMarkerMeta`, `resolveCalendarCellVisualState`, `buildCalendarCellAriaLabel`, `sameSolarDateDto`; đảm bảo `MonthCellDto`, `MonthGridDto`, `YearMonthSummaryDto`, `YearOverviewDto` khớp 100% với `@lich-viet/calendar-engine`, cấm `month = 13`).
  - Đã triển khai `apps/web/src/components/calendar/grid/`: `grid-keyboard.ts`, `CalendarCell.tsx` (9 trạng thái gồm `today + selected`, `outside-month`, `boundary-disabled`, holiday marker có icon + chấm + chữ/ARIA tách `isOfficialDayOff` vs `annotate-swap`, chỉ tô màu cuối tuần cột `CN`, giữ `T7` chữ thường), `CalendarLegend.tsx`, `MonthGrid.tsx` (`7×6 = 42` ô, roving tabindex), `CompactMonthGrid.tsx` (`SCR-01`), `MiniMonthCalendar.tsx` (`SCR-04`, 6 hàng cố định, ô ngày tĩnh `<span>` 0 button/link, 1 link tiêu đề tháng), `index.ts`, cùng styles trong `apps/web/src/styles/globals.css` (`repeat(7, minmax(0, 1fr))` chống tràn ngang `360–1440px`).
- **Nghiệm thu (`DONE`, `2026-12-22`):** Independent Reviewer Agent (`901782d6`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major/Minor): `NODE_ENV=production pnpm check` exit `0` (`eslint .`, `prettier --check .`, `pnpm -r typecheck`, `310/310` Engine tests, `94/94` web tests gồm `13/13` `calendar-grid.test.tsx`, `next build` thành công), `pnpm calendar:validate` pass, `TZ=Asia/Ho_Chi_Minh` pass `94/94` web tests, `0` `.env*` tracked. Mở khóa `W06`.
