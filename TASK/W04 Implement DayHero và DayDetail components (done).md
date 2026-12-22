# W04 — Implement DayHero và DayDetail components

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W01,C12

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Render dương/âm, Can Chi, tiết khí, lễ, hour table, unavailable, disclaimer, sources; component nhận DayInfo.
- **Đầu ra (Deliverables):** `apps/web/src/components/calendar/day/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Đúng mockup, no duplicated rules, culture thiếu không phá core.
- [x] copy/microcopy rõ.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-22`): Dependencies `W01`, `C12` đã `DONE` (mockup `SCR-01`/`SCR-02` & `components.md` đã duyệt tại `U13`/`G02`). Giao Developer Agent triển khai cụm `apps/web/src/components/calendar/day/` (`DayHero`, `DayInfoCard`, `HourTable` 13 segments `H1-civil-day` tách 2 đoạn giờ Tý, `HolidayList`/`Badge` phân biệt `public-holiday`/`commemoration`/`tradition`/`monthly-observance`/`annotate-swap` ngoài màu sắc, `CulturalUnavailableBlock`, `SourceNote` + disclaimer văn hóa dân gian) nhận DTO thuần `DayInfo`, không duplicate luật lịch, + unit/component tests.*
- *Bàn giao kiểm định (`IN_REVIEW`, `2026-12-22` — Developer Agent):*
  - Tạo hợp đồng DTO thuần TypeScript & presentation helpers tại `apps/web/src/lib/calendar/types.ts` và `apps/web/src/lib/calendar/index.ts` (không import `@lich-viet/calendar-engine` hay `src/server/**`, tương thích cấu trúc 100% với `DayInfo`, `DayViewDto`, `CalendarMetaDto`, `HolidayOccurrence`, `RuleSourceRecord`, giữ nguyên `isLeapMonth: boolean`, cấm `month = 13`).
  - Triển khai đầy đủ `apps/web/src/components/calendar/day/`: `DayHero.tsx`, `DayInfoCard.tsx`, `HourTable.tsx` (13 segments `[0, 1440)` `H1-civil-day`, tách 2 phân đoạn giờ Tý, nhãn chữ `Hoàng đạo` / `Hắc đạo`, ghi chú Dạ Tý & `CULTURAL_DISCLAIMER_TEXT`), `HolidayBadge.tsx` & `HolidayList.tsx` (6 biến thể gồm `annotate-swap` `DEF-G02-05` phân biệt bằng icon + viền + nhãn chữ), `CulturalUnavailableBlock.tsx`, `SourceNote.tsx`, `CopyLinkButton.tsx`, `index.ts`, cùng styles responsive `360–1440px` (`min-width: 0`, touch `>= 44px`, `:focus-visible`, ẩn motif `< 768px`) trong `apps/web/src/styles/globals.css`.
  - Bổ sung unit/component tests tại `apps/web/tests/day-components.test.tsx` (12 test cases với dữ liệu thật từ `createCalendarEngine` & `CalendarService` cho cả `v2026.2` `FR-07 verified` và `v2026.1` `FR-07 unavailable`, phân tách từng domain `FR-07` `unavailable`, tháng nhuận `2033-11` nhuận, 6 biến thể `HolidayBadge`, 13 segments `HourTable`, `SourceNote` khớp `sourceIds`).
- **Nghiệm thu (`DONE`, `2026-12-22`):** Independent Reviewer Agent (`6a65a1eb`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major/Minor): `NODE_ENV=production pnpm check` exit `0` (`eslint .`, `prettier --check .`, `pnpm -r typecheck`, `310/310` Engine tests, `81/81` web tests gồm `12/12` `day-components.test.tsx`, `next build` thành công), `pnpm calendar:validate` pass, `TZ=Asia/Ho_Chi_Minh` pass `81/81` web tests, `0` `.env*` tracked. Mở khóa `W05`.
