# W07 — Implement SCR-02 Day detail route

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W02,W03,W04,U05

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** SSR day, parse date, prev/next/today, copy link, holiday/culture groups, month link, metadata integration.
- **Đầu ra (Deliverables):** `apps/web/src/app/lich-ngay/[date]/page.tsx; features/day/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] AC-02/07 pass theo scope.
- [x] deep link/reload đúng.
- [x] out-of-range state/404.
- [x] no fake cultural values.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 5. Yêu cầu Tài nguyên UI/UX trước khi Code
- **Mockup / Design phụ thuộc:** Cần có thiết kế và ảnh mockup đã duyệt từ **U05 (SCR-02 Lịch ngày)**.
- **Hành động bắt buộc:** Khi bắt đầu task này, nếu chưa có ảnh/mockup hoặc asset đã duyệt từ Chủ dự án, **AI phải dừng lại hỏi Chủ dự án cung cấp/xác nhận** trước khi viết UI code.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-22`): Dependencies `W02`, `W03`, `W04`, `U05` đã `DONE` (`SCR-02` mockups Desktop & Mobile Web đã duyệt tại `U05`/`U13`/`G02`). Giao Developer Agent triển khai `SCR-02` Day detail route (`apps/web/src/app/lich-ngay/[date]/page.tsx`, `apps/web/src/app/lich-ngay/page.tsx` redirect `307` về hôm nay nếu cần, `apps/web/src/features/day/` — `DateNavigator mode="day"`, `DayHero` `headingLevel={1}` + `CopyLinkButton` + CTA `Xem lịch tháng`, `DayInfoCard` Can Chi/Tiết khí, `HourTable` 13 segments `H1-civil-day`, `HolidayList`/`annotate-swap` `DEF-G02-05`, `SourceNote`, Breadcrumb 4 cấp, `activeNav="none"`, xử lý `malformed`/`invalid-date` `404` vs `out-of-range` UI `SCR-07`, SEO metadata + canonical `/lich-ngay/YYYY-MM-DD`) + tests.*
- *Bàn giao kiểm định độc lập (`IN_REVIEW`, `2026-12-22` — Developer Agent):*
  - **Deliverables đã tạo/sửa:**
    - `apps/web/src/lib/seo.ts` (pure SEO/canonical/selective indexing `S12` §5.2 & `BreadcrumbList` JSON-LD helpers)
    - `apps/web/src/features/day/DayDetailPageView.tsx`, `DayRouteErrorView.tsx`, `DayNotFoundBoundary.tsx`, `index.ts`
    - `apps/web/src/app/lich-ngay/page.tsx` (`force-dynamic`, `307` redirect theo `Asia/Ho_Chi_Minh`)
    - `apps/web/src/app/lich-ngay/[date]/page.tsx` (`force-dynamic`, `generateMetadata`, `parseIsoDayRouteParam`, `notFound()` `404` cho `malformed`/`invalid-date`/`out-of-range`, `SCR-02` SSR + `BreadcrumbList` JSON-LD + `DATA_UNAVAILABLE` fallback)
    - `apps/web/src/app/lich-ngay/[date]/not-found.tsx` (custom `404` boundary phân biệt `SCR-07 Out-of-Range` vs `Invalid Date`)
    - `apps/web/src/styles/globals.css` (`.lv-day-page*`, `.lv-status-page*` responsive `360–1440px`)
    - `apps/web/tests/day-page.test.tsx` (12 tests bao phủ `SCR-02`, `SCR-07`, `S12`, midnight invariance)
  - **Bằng chứng kiểm tra trong Docker (exit `0`):**
    - `NODE_ENV=production pnpm format && pnpm check && pnpm calendar:validate`: lint + format:check + typecheck + test:coverage (`310/310` Engine tests `99.7%` Stmts/Lines + `118/118` Web tests) + production `next build` + `calendar:validate` (`v2026.1` & `v2026.2`) đều pass.
    - `TZ=Asia/Ho_Chi_Minh`: `310/310` Engine tests + `118/118` Web tests pass.
    - Live SSR verification (`next start -p 3005`/`3007` & `http://127.0.0.1:3000`): `/lich-ngay` -> `307`; `/lich-ngay/2026-12-25`, `2033-12-22`, `2026-08-22` -> `200` `SCR-02`; `/lich-ngay/2026-02-29`, `2026-2-5`, `1900-12-31`, `2101-01-01` -> `404`.
    - `git ls-files -- '.env' '.env.*' ':!.env.example'` rỗng, không có `.pnpm-store` trên host.
- *Bàn giao kiểm định độc lập Vòng 2 (`IN_REVIEW`, `2026-12-22` — sửa 2 Major + 1 Minor từ Reviewer Vòng 1 `9a890aa1`):*
  - **Chẩn đoán & Sửa Major #1 (SSR `<body>` trên HTTP `404`):** Trong Next.js 16 App Router, `notFound()` ném bên trong `async` `page.tsx` kích hoạt `getErrorRSCPayload` -> `errorShell` (`<html id="__next_error__"><body><div hidden><!--$--><!--/$--></div>`) khi render stream SSR. Đã bổ sung `apps/web/src/proxy.ts` chặn trước các route `/lich-ngay/<malformed|invalid-date|out-of-range>` và internal-rewrite (`NextResponse.rewrite(..., { status: 404 })`) tới `apps/web/src/app/lich-ngay/trang-thai/[kind]/page.tsx` (kèm `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`), trả về HTTP `404`, `<meta name="robots" content="noindex, nofollow"/>` và đầy đủ `<body>` SSR HTML (`<h1>`, `DateNavigator`, 3 CTA phục hồi). Chặn truy cập trực tiếp `/lich-ngay/trang-thai/*` về `invalid-date` (`404`).
  - **Sửa Major #2 (XSS escaping JSON-LD):** Thêm `serializeJsonLd()` (escape `<` -> `\u003c`) trong `apps/web/src/lib/seo.ts`, áp dụng cho cả `apps/web/src/app/lich-ngay/[date]/page.tsx` và `apps/web/src/app/page.tsx` (giải quyết luôn Minor `W06`), kèm unit test chống `</script>` break-out.
  - **Sửa Minor (`/lich-ngay` redirect):** Đối chiếu `docs/design/routing-seo.md` (`S12` §2), `docs/design/screens/SCR-02-day.md` (`U05` §1), `docs/design/state-matrix.md` và `docs/02-ui-ux-design.md`: cập nhật `apps/web/src/app/lich-ngay/page.tsx` redirect `307` về `/` (`Hôm nay`).
  - **Nghiệm thu (`DONE`, `2026-12-22`):** Independent Reviewer Agent (`9a890aa1`) kiểm tra độc lập Vòng 2/3 và xác nhận **`APPROVED`** (`0` Blocker/Major): `NODE_ENV=production pnpm check` exit `0` (`310/310` Engine tests, `120/120` Web tests gồm `14/14` `day-page.test.tsx`, `next build` thành công), `pnpm calendar:validate` pass, `TZ=Asia/Ho_Chi_Minh` pass `120/120` Web tests, `0` `.env*` tracked, và live check `standalone` + `next dev` xác nhận HTTP `404` trả đầy đủ SSR `<body>` `SCR-07` (`noindex, nofollow`) cho `out-of-range`/`invalid-date`/`malformed`, `307` `/lich-ngay` -> `/`, `200` cho `2026-12-25` / `2033-12-22` / `2026-08-22`. Mở khóa `W08`.
