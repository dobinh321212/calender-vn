# W09 — Implement SCR-04 Year page

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W02,W03,W05,U07

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Render mini grids 12 months, year picker, now, links, highlights; limit calculation work.
- **Đầu ra (Deliverables):** `apps/web/src/app/lich-nam/[year]/page.tsx; features/year/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] AC-04 pass.
- [x] leap year, all 12 months.
- [x] desktop/mobile readable, links đúng.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 5. Yêu cầu Tài nguyên UI/UX trước khi Code
- **Mockup / Design phụ thuộc:** Cần có thiết kế và ảnh mockup đã duyệt từ **U07 (SCR-04 Lịch năm)**.
- **Hành động bắt buộc:** Khi bắt đầu task này, nếu chưa có ảnh/mockup hoặc asset đã duyệt từ Chủ dự án, **AI phải dừng lại hỏi Chủ dự án cung cấp/xác nhận** trước khi viết UI code.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-22`): Dependencies `W02`, `W03`, `W05`, `U07` đã `DONE` (`SCR-04` mockups Desktop & Mobile Web đã duyệt tại `U07`/`U13`/`G02`). Giao Developer Agent triển khai `SCR-04` Year page (`apps/web/src/app/lich-nam/page.tsx` `307` về năm hiện tại VN, `apps/web/src/app/lich-nam/[year]/page.tsx`, `apps/web/src/app/lich-nam/trang-thai/[kind]/page.tsx` + `proxy.ts` bảo đảm `404` `SCR-07` SSR đầy đủ cho invalid/out-of-range, `apps/web/src/features/year/` lưới 4×3 Desktop / 2 cột Tablet / 1–2 cột Mobile, `MiniMonthCalendar` 12 tháng đủ với ô ngày tĩnh `<span>` chỉ 12 tab stop, `YearNavigator`, `YearHighlightsCard` `majorHolidays` + CTA `/ngay-le/YYYY`, tối ưu zero N+1 chỉ gọi `getYearOverview`, sửa `T7` không tô đỏ, OpenAPI `/api/v1/calendar/years/[year]/route.ts`) + tests.*
- **Nghiệm thu (`DONE`, `2026-12-22`):** Independent Reviewer Agent (`201e5293`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major; `1` Minor breakpoint 640px/1120px giữ số ngày dễ đọc): `NODE_ENV=production pnpm check` exit `0` (`310/310` Engine tests, `146/146` Web tests gồm `11/11` `year-page.test.tsx`, `next build` thành công), `pnpm calendar:validate` pass, `TZ=Asia/Ho_Chi_Minh` pass `146/146` Web tests, `0` `.env*` tracked, và kiểm tra live `next dev` + `standalone` (`307` `/lich-nam`, `200` `2024` 366 ngày & `2100` 365 ngày với `12` link tháng & zero N+1, `404` SSR `SCR-07` cho `1900`/`abc`, `200`/`422` `/api/v1/calendar/years/[year]`). Mở khóa `W10`.
