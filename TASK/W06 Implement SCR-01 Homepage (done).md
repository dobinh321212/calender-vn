# W06 — Implement SCR-01 Homepage

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W02,W03,W04,W05,U04

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Render Hôm nay VN, hero, mini month, day navigation, upcoming holiday, links; cache policy cho home.
- **Đầu ra (Deliverables):** `apps/web/src/app/page.tsx; features/home/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] AC-01 pass.
- [x] qua nửa đêm cập nhật đúng, URL ngày tra cứu chia sẻ được.
- [x] desktop/mobile khớp approved mockup.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 5. Yêu cầu Tài nguyên UI/UX trước khi Code
- **Mockup / Design phụ thuộc:** Cần có thiết kế và ảnh mockup đã duyệt từ **U04 (SCR-01 Trang chủ Hôm nay)**.
- **Hành động bắt buộc:** Khi bắt đầu task này, nếu chưa có ảnh/mockup hoặc asset đã duyệt từ Chủ dự án, **AI phải dừng lại hỏi Chủ dự án cung cấp/xác nhận** trước khi viết UI code.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-22`): Dependencies `W02`, `W03`, `W04`, `W05`, `U04` đã `DONE` (`SCR-01` mockups Desktop & Mobile Web đã duyệt tại `U04`/`U13`/`G02`). Giao Developer Agent triển khai `SCR-01` Homepage (`apps/web/src/app/page.tsx`, `apps/web/src/features/home/`, route API `/api/v1/calendar/month` nếu cần cho client `CompactMonthGrid` điều hướng tháng không reload, ẩn Breadcrumb trên `/`, bố cục 2 cột Desktop / 1 cột Mobile, tách `DateNavigator` khỏi mini-month nav, ngày lễ sắp tới từ `RuleSnapshot`, chính sách cache/rollover nửa đêm VN) + tests.*
- **Bàn giao Developer (`IN_REVIEW`, `2026-12-22`):**
  - Đã bổ sung `UpcomingHolidayDto`, `HomeViewDto`, `formatSolarDateDdMm` trong `apps/web/src/lib/calendar/types.ts` & `apps/web/src/lib/calendar/index.ts`; bổ sung `getUpcomingHolidays` & `getHomeView(now?: Date)` trong `apps/web/src/server/calendar/calendar-service.ts` & `index.ts`.
  - Đã triển khai Route Handler `apps/web/src/app/api/v1/calendar/month/route.ts` (`GET ?year=YYYY&month=M` qua `@/server/calendar`, validate Zod + trả HTTP `200`/`422`/`503`/`500` chuẩn OpenAPI `MonthGridSuccessResponse` / `ApiErrorResponse`, `Cache-Control` theo `S13`, `X-Robots-Tag: noindex, nofollow`).
  - Đã triển khai `apps/web/src/features/home/` (`HomeCompactMonthSection.tsx`, `UpcomingHolidaysCard.tsx`, `HomeMidnightSync.tsx`, `HomePageView.tsx`, `index.ts`), styles responsive `.lv-home*` / `.lv-upcoming*` trong `apps/web/src/styles/globals.css`, cập nhật `apps/web/src/app/page.tsx` (`force-dynamic`, `generateMetadata`, `WebSite` JSON-LD), và tests `apps/web/tests/home-page.test.tsx`.
- **Nghiệm thu (`DONE`, `2026-12-22`):** Independent Reviewer Agent (`97e34c7f`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major; `4` Minor lưu ý cho `W08`/`W13`–`W15` về escape JSON-LD, route OpenAPI `/api/v1/calendar/months/{year}/{month}`, retry sync nửa đêm, status `503` SSR): `NODE_ENV=production pnpm check` exit `0` (`106/106` web tests, `310/310` Engine tests, `next build` thành công), `pnpm calendar:validate` pass, `TZ=Asia/Ho_Chi_Minh` pass `106/106` web tests, `7/7` `test:db`, và kiểm tra live `http://127.0.0.1:3000/` + `/api/v1/calendar/month?year=2026&month=12` (`200`) / `month=13` (`422`). Mở khóa `W07`.
