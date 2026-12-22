# W08 — Implement SCR-03 Month page

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W02,W03,W05,W04,U06

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Full grid, selected/day preview, query day normalization, month prev/next/pickers, adjacent cells, events list.
- **Đầu ra (Deliverables):** `apps/web/src/app/lich-thang/[year]/[month]/page.tsx; features/month/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] AC-03, URL/back/forward/refresh pass.
- [x] today vs selected rõ.
- [x] mobile không overflow.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 5. Yêu cầu Tài nguyên UI/UX trước khi Code
- **Mockup / Design phụ thuộc:** Cần có thiết kế và ảnh mockup đã duyệt từ **U06 (SCR-03 Lịch tháng)**.
- **Hành động bắt buộc:** Khi bắt đầu task này, nếu chưa có ảnh/mockup hoặc asset đã duyệt từ Chủ dự án, **AI phải dừng lại hỏi Chủ dự án cung cấp/xác nhận** trước khi viết UI code.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-22`): Dependencies `W02`, `W03`, `W05`, `W04`, `U06` đã `DONE` (`SCR-03` mockups Desktop & Mobile Web đã duyệt tại `U06`/`U13`/`G02`, lưu ý `DEF-U13-02` `ADR-011` đặt `selectedDay` về ngày `1` khi đổi tháng trừ nút `Hôm nay`, `?day=DD` đồng bộ bằng `router.replace`). Giao Developer Agent triển khai `SCR-03` Month page (`apps/web/src/app/lich-thang/page.tsx` `307` về tháng hôm nay, `apps/web/src/app/lich-thang/[year]/[month]/page.tsx`, `apps/web/src/app/lich-thang/trang-thai/[kind]/page.tsx` + `proxy.ts` bảo đảm `404` Out-of-Range/Invalid có full SSR `<body>` `SCR-07`, chuẩn hóa `308` unpadded `/3` -> `/03`, `/api/v1/calendar/months/[year]/[month]/route.ts` khớp OpenAPI, `apps/web/src/features/month/` Desktop 70/30 `MonthGrid` 7×6 + `SelectedDayDetailPanel` & Mobile 1 cột, `DateNavigator mode="month"`, `EventsInMonth`, Breadcrumb 3 cấp) + tests.*
- **Bàn giao Reviewer (`IN_REVIEW`, `2026-12-22`):**
  - Đã hoàn tất `CalendarService.getMonthView(year, month, selectedDayInput?)`, OpenAPI Route Handlers `/api/v1/calendar/months/[year]/[month]/route.ts` & `/api/v1/calendar/days/[date]/route.ts`, mở rộng `proxy.ts` cho `/lich-thang/:path*`, toàn bộ App Router routes `/lich-thang/*`, `apps/web/src/features/month/*`, `resolveMonthRobotsMetadata` (`seo.ts`), responsive CSS `360–1440px` (`globals.css`), và `apps/web/tests/month-page.test.tsx`.
- **Nghiệm thu (`DONE`, `2026-12-22`):** Independent Reviewer Agent (`763e4adb`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major): `NODE_ENV=production pnpm check` exit `0` (`310/310` Engine tests, `135/135` Web tests gồm `15/15` `month-page.test.tsx`, `next build` thành công), `pnpm calendar:validate` pass, `TZ=Asia/Ho_Chi_Minh` pass `135/135` Web tests, `0` `.env*` tracked, và kiểm tra live `next dev` + `standalone` server (`307` `/lich-thang`, `308` `/lich-thang/2026/3`, `200` `/lich-thang/2026/12?day=25` canonical + `noindex, follow`, `404` + full SSR `<body>` `SCR-07` cho `2026/13` & `1900/12`, `200`/`422` cho OpenAPI `/api/v1/calendar/months/*` & `/days/*`). Mở khóa `W09`.
