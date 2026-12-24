# Nhật ký Lỗi, Triage & Khắc phục QA Phase Q (`Q01`–`Q09`) — Lịch Việt

- **Task ID:** `Q09` — Sửa lỗi, regression và nghiệm thu MVP
- **Ngày cập nhật:** `2026-12-24`
- **Phạm vi kiểm kê:** Toàn bộ defects, flakes, observations và waivers ghi nhận qua 8 báo cáo QA (`Q01`–`Q08`) và vòng Full Regression `Q09`.
- **Tài liệu tham chiếu:**
  - [04-testing-and-release.md](../../04-testing-and-release.md) (§6 *Định nghĩa Severity `S1`–`S4` & Quy trình xử lý bug*)
  - [mvp-acceptance.md](../../reviews/mvp-acceptance.md) *(Hồ sơ nghiệm thu QA MVP)*
  - Các báo cáo Phase Q: [engine-qa.md](./engine-qa.md) (`Q01`) · [navigation-e2e.md](./navigation-e2e.md) (`Q02`) · [converter-holidays-e2e.md](./converter-holidays-e2e.md) (`Q03`) · [clock-cache-qa.md](./clock-cache-qa.md) (`Q04`) · [visual-qa.md](./visual-qa.md) (`Q05`) · [a11y.md](./a11y.md) (`Q06`) · [seo-performance.md](./seo-performance.md) (`Q07`) · [security.md](./security.md) (`Q08`)

---

## 1. Bảng Tóm tắt Tình trạng Lỗi tại Mốc Gate `Q09`

| Mức độ (`Severity` theo `04-testing-and-release.md` §6.1) | Phát hiện trong `Q01`–`Q09` | Đã sửa & Verify Regression | Còn mở (`Open`) | Waiver có điều kiện trình `Q09` |
|---|---:|---:|---:|---:|
| **`Blocker` (`S1`)** | `0` | `0` | **`0`** | `0` |
| **`Critical` (`S2` / High)** | `1` (`DEF-Q08-01`) | `1` | **`0`** | `0` |
| **`Major` (`S3` / Medium)** | `5` (`BUG-Q04-01`, `BUG-Q04-02`, `DEF-Q05-01`, `DEF-Q05-02`, `DEF-Q08-02`) | `5` | **`0`** | `0` |
| **`Minor` (`S4` / Low)** | `6` (`Q02-ENV-01`, `FLAKE-Q03-01`, `DEF-Q05-03`, `DEF-Q05-04`, `DEF-Q05-05`, `DEF-Q07-01`) | `6` | **`0`** | `0` |
| **Tổng defects mã nguồn / test / môi trường** | **`12`** | **`12`** | **`0`** | **`0`** |
| **Observations / Waivers Staging & Hậu MVP** | `7` (`4` Info/Obs + `3` Staging/Post-MVP) | — | — | `2` Waiver Staging (`R02`/`R03`) + `1` Nâng cấp `zod@4` hậu MVP |

> **Kết luận Triage:** **`0` Blocker, `0` Critical, `0` Major, `0` Minor còn mở.** Toàn bộ `12/12` defects phát hiện trong Phase Q đã được sửa tận gốc (root-cause fix), bổ sung regression test và chạy lại toàn bộ CI & Full E2E suite đạt `0` failed.

---

## 2. Danh mục Chi tiết `12` Defects Đã Phát hiện & Khắc phục (`Q01`–`Q08`)

| Mã Defect | Nguồn Task | Mức độ | Mô tả & Nguyên nhân Gốc (`Root Cause`) | Tệp Đã Sửa | Regression Test Bảo vệ & Trạng thái |
|---|---|---|---|---|---|
| **`DEF-Q08-01`** | `Q08` (`TC-020` / `S12` / `S14`) | `Critical` (`S2`) | Khi `RuleRepository`/MySQL gián đoạn (cold-start hoặc quá LKG `15` phút), SSR pages trả HTTP `200` kèm fallback thay vì HTTP `503`, và khi `ALLOW_INDEXING=true` thì `proxy.ts` chưa gắn `X-Robots-Tag: noindex, nofollow`. | [calendar-service.ts](../../../apps/web/src/server/calendar/calendar-service.ts) · [unavailable/page.tsx](../../../apps/web/src/app/trang-thai/unavailable/page.tsx) · [proxy.ts](../../../apps/web/src/proxy.ts) | Chia sẻ singleton `defaultCalendarService` qua `globalThis`, rewrite sang `/trang-thai/unavailable` với HTTP `503`, `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, `X-Request-Id`. Verify tại `TC-020 (2)` trong [security-privacy.spec.ts](../../../apps/web/tests/e2e/security-privacy.spec.ts) (`PASS`, **Closed**). |
| **`BUG-Q04-01`** | `Q04` (`TC-021` / `S13`) | `Major` (`S3`) | `apps/web/src/app/api/v1/calendar/month/route.ts` tự đặt `max-age=60` không giới hạn theo `safeEdgeTtl`, có nguy cơ cache tháng hiện tại/tương lai vượt qua `00:00:00 VN` trong `60s` cuối ngày. | [month/route.ts](../../../apps/web/src/app/api/v1/calendar/month/route.ts) | Dùng trực tiếp `buildDateDependentCacheControl(isPastMonth, now, 3600)`; regression test lúc `23:59:40 VN` (`max-age=18, s-maxage=18`) & `23:59:56 VN` (`no-store`) trong [clock-cache-rollover.test.ts](../../../apps/web/tests/clock-cache-rollover.test.ts) (`PASS`, **Closed**). |
| **`BUG-Q04-02`** | `Q04` (`TC-021` / `S13`) | `Major` (`S3`) | `years/[year]/route.ts` và `holidays/[year]/route.ts` kiểm tra `year !== vnToday.year`, xem cả năm tương lai (`year > vnToday.year`) là quá khứ nên cấp `s-maxage=3600` cố định xuyên giao thừa VN. | [years/[year]/route.ts](../../../apps/web/src/app/api/v1/calendar/years/%5Byear%5D/route.ts) · [holidays/[year]/route.ts](../../../apps/web/src/app/api/v1/calendar/holidays/%5Byear%5D/route.ts) | Đổi sang `year < vnToday.year`; regression test giao thừa `2026-12-31 23:59:40 VN` cho năm `2027` trong [clock-cache-rollover.test.ts](../../../apps/web/tests/clock-cache-rollover.test.ts) & [clock-cache.spec.ts](../../../apps/web/tests/e2e/clock-cache.spec.ts) (`PASS`, **Closed**). |
| **`DEF-Q05-01`** | `Q05` (`SCR-04` / `U11`) | `Major` (`S3`) | `.lv-year-grid` trong `globals.css` đặt breakpoint `640px`/`900px`/`1120px`, lệch đặc tả [responsive-a11y.md §3.2](../../design/responsive-a11y.md#32-ma-trận-kiểm-định-5-breakpoint-theo-từng-màn-hình-scr-00scr-07) (`390px` phải `2` cột, `768px` `3` cột, `1024px` `4` cột). | [globals.css](../../../apps/web/src/styles/globals.css) · [year-page.test.tsx](../../../apps/web/tests/year-page.test.tsx) | Chuẩn hóa `< 385px` (`1` cột), `>= 385px` (`2` cột), `>= 768px` (`3` cột), `>= 1024px` (`4` cột); kiểm chứng đo tọa độ cột trong [visual-responsive.spec.ts](../../../apps/web/tests/e2e/visual-responsive.spec.ts) & ảnh [scr-04-year-390.jpg](../screenshots/scr-04-year-390.jpg) (`PASS`, **Closed**). |
| **`DEF-Q05-02`** | `Q05` (`DateNavigator` / `TC-022`) | `Major` (`S3`) | Tại `Zoom 200% Text-only` (`32px`), `Reflow 640px` và `SCR-07 Out-of-Range` `360px`, `.lv-date-nav__primary` không `flex-wrap: wrap` & nhãn nút text hiện sớm ở `640px` gây ẩn/cắt chữ `23/12/2026` và `"Tháng 3 nă..."`. | [globals.css](../../../apps/web/src/styles/globals.css) · [visual-responsive.spec.ts](../../../apps/web/tests/e2e/visual-responsive.spec.ts) | Cho phép wrap `.lv-date-nav__bar`/`.lv-date-nav__primary`, `flex: 1 1 8.5rem`, hiện `.lv-date-nav__btn-text` từ `>= 768px`; thêm assertion `scrollWidth <= clientWidth + 1` trên `.lv-date-nav__trigger-label` (`PASS`, **Closed**). |
| **`DEF-Q08-02`** | `Q08` (`SEC-01` / `TH-01`) | `Major` (`S3`) | Một số route `/api/v1/calendar/*` (`convert/solar-to-lunar`, `convert/lunar-to-solar`, `month`) đọc `searchParams.get(...)` nên khi nhận query param lặp (`?day=1&day=2`) vẫn trả `200 OK` thay vì từ chối `422`. | [_shared.ts](../../../apps/web/src/app/api/v1/calendar/_shared.ts) | Bổ sung `findDuplicateQueryKey` trong `guardCalendarApiRequest` trả `422 INVALID_QUERY_PARAM`; verify tại [security-resilience.test.ts](../../../apps/web/tests/security-resilience.test.ts) & `SEC-01` trong [security-privacy.spec.ts](../../../apps/web/tests/e2e/security-privacy.spec.ts) (`PASS`, **Closed**). |
| **`Q02-ENV-01`** | `Q02` (`W06` / E2E Dev) | `Minor` (`S4`) | Next.js 16.5.3 dev mode chặn cross-origin HMR giữa `127.0.0.1` (`playwright.config.ts`) và `localhost` (`next dev`), làm WebSocket lỗi và treo client hydration trong chế độ dev. | [playwright.config.ts](../../../apps/web/playwright.config.ts) · [next.config.ts](../../../apps/web/next.config.ts) | Đồng bộ `baseURL` mặc định về `http://localhost:3000` và thêm `allowedDevOrigins: ["127.0.0.1"]` trong `next.config.ts` (chỉ dev); verify `0` console/hydration errors trong `TC-001` & `TC-004` (`PASS`, **Closed**). |
| **`FLAKE-Q03-01`** | `Q03` / `Q04` (Test stability) | `Minor` (`S4`) | Trong [converter-holidays.spec.ts](../../../apps/web/tests/e2e/converter-holidays.spec.ts) khi chạy song song, `.count()` đôi lúc đọc trước 1 tick khi React commit state sau `monthlyApiPromise`. | [converter-holidays.spec.ts](../../../apps/web/tests/e2e/converter-holidays.spec.ts) | Chờ `await expect(page.locator("[data-holiday-variant='monthly-observance']").first()).toBeVisible()` trước `.count()`, không hạ assertion; E2E chạy ổn định `0` flake (**Closed**). |
| **`DEF-Q05-03`** | `Q05` (`SCR-06` `360/390px`) | `Minor` (`S4`) | `.lv-holidays-item-card__date` khóa rộng `72px` khiến ngày `01/01/2030` bị gãy dòng thành `"01/01"` + `"/2030"`. | [globals.css](../../../apps/web/src/styles/globals.css) · [visual-responsive.spec.ts](../../../apps/web/tests/e2e/visual-responsive.spec.ts) | Đổi sang `grid-template-columns: auto minmax(0, 1fr)` và `min-width: 86px; white-space: nowrap;`; thêm assertion pill ngày 1 dòng (`PASS`, **Closed**). |
| **`DEF-Q05-04`** | `Q05` (`SCR-05` Desktop) | `Minor` (`S4`) | Lưới 3 ô `1fr 1fr 1fr` trên Desktop làm `<select name="month">` cắt nhãn `"Tháng 11 (30 ngày, có tháng nhuận)"`. | [globals.css](../../../apps/web/src/styles/globals.css) | Điều chỉnh cột `>= 640px` sang `minmax(0, 0.8fr) minmax(0, 1.7fr) minmax(0, 0.95fr)` (`PASS`, **Closed**). |
| **`DEF-Q05-05`** | `Q05` (`SCR-03` `768px`) | `Minor` (`S4`) | `.lv-detail-panel__motif` ghi đè `display: none` tới `1024px`, lệch quy chuẩn ẩn `AST-MOTIF-01` `< 768px`. | [globals.css](../../../apps/web/src/styles/globals.css) | Gỡ override thừa, kế thừa trực tiếp `.lv-motif` (`>= 768px` hiện `opacity: 0.14`); pass `assertMotifVisibility` cả 5 viewports (**Closed**). |
| **`DEF-Q07-01`** | `W14` Minor → Fix tại `Q07` | `Minor` (`S4`) | `buildRobotsTxt()` phát sinh `Disallow: /*?*` khi `ALLOW_INDEXING=true`, mâu thuẫn [routing-seo.md §5.4](../../design/routing-seo.md#54-cấu-hình-robotstxt-mẫu) (khiến crawler không đọc được `<meta name="robots" content="noindex, follow">` và `canonical` trên `?day=`/`?category=`). | [seo/index.ts](../../../apps/web/src/lib/seo/index.ts) · [seo-caching.test.tsx](../../../apps/web/tests/seo-caching.test.tsx) | Bỏ `Disallow: /*?*` khỏi `buildRobotsTxt()`, cập nhật [seo-caching.test.tsx](../../../apps/web/tests/seo-caching.test.tsx) và xác minh qua `TC-019` trong [seo-performance.spec.ts](../../../apps/web/tests/e2e/seo-performance.spec.ts) (`PASS`, **Closed**). |

---

## 3. Observations, Waivers Có Điều kiện & Hạng mục Hậu MVP

### 3.1 Observations Thông tin (`Informational` — Không ảnh hưởng AC/NFR)

| Obs ID | Nguồn | Nội dung Ghi nhận Thực tế | Đánh giá & Hướng theo dõi |
|---|---|---|---|
| **`OBS-Q01-01`** | `Q01` | `pnpm licenses list --prod --long` trong container offline báo `ERR_PNPM_MISSING_PACKAGE_INDEX_FILE` cho `@prisma/adapter-mariadb@7.10.1` trong `/workspace/.pnpm-store/v10`. | Đã xác minh trực tiếp dependency duy nhất của Calendar Engine (`astronomy-engine@2.1.19`, `MIT`) qua `package.json`, `pnpm-lock.yaml`, `node_modules` và [THIRD_PARTY_LICENSES.md](../../../packages/calendar-engine/THIRD_PARTY_LICENSES.md). Có thể chạy `pnpm licenses list` trên CI có mạng ở `R02`. |
| **`OBS-Q01-02`** | `Q01` | Fixture `qa-regression-q01.json` dùng khóa nguồn `src-vn-gov-announcements`, tương ứng khóa `src-vn-bnv-2026-9441` trong `v2026.2/sources.json` (đã map qua `v2026SourceKey` và kiểm chứng `0` dangling `sourceId`). | Đã chuẩn hóa truy vết giữa bộ fixture QA và dataset `v2026.2`. |
| **`OBS-Q01-03`** | `Q01` | `next build` xuất cảnh báo static analysis cho `path.join` động trong `apps/web/src/server/db/calendar-data-validator.ts`. | Không phải lỗi build (`next build` exit `0`, dữ liệu `apps/web/data/calendar/` đã copy đầy đủ vào image); theo dõi nếu cần tối ưu tracing ở `R02`. |
| **`OBS-Q07-01`** | `Q07` | Trên `/` và `/lich-thang/2026/12`, Next.js `<Link>` tự prefetch `?_rsc=` tạo tổng `80–82` requests ban đầu (`LCP` vẫn đạt `248–296 ms` desktop / `216–236 ms` mobile). | Không ảnh hưởng CWV/AC ở MVP; có thể cân nhắc `prefetch={false}` cho các ô ngày ít bấm ở giai đoạn tối ưu hậu MVP (`R06`). |

### 3.2 Waivers Có Điều kiện & Hạng mục Chuyển giao `R02`/`R03` và Hậu MVP

| Mã Theo dõi | Nguồn | Hạng mục & Lý do Minh bạch | Điều kiện Kiểm soát / Mốc Chốt |
|---|---|---|---|
| **`WAIVER-Q07-01`** | `Q07` (`NFR-02`, `NFR-03`) | **Lighthouse CLI Score (`Performance >= 95`, `SEO >= 95`):** Image `node:22-alpine` offline không cài sẵn `lighthouse` CLI (`NO_LIGHTHOUSE_LOCAL`). | **Đã thay thế bằng đo lab đầy đủ trên standalone production build:** `LCP 152–1,108 ms`, `CLS 0–0.065`, `TBT 15 ms`, warm TTFB `9.18–23.10 ms` SSR / `2.20–4.10 ms` API, kiểm định toàn phần SEO 6 tầng (`109/109` URLs sitemap). Bắt buộc chạy Lighthouse CLI Mobile & Desktop trên Staging Nginx ở **`R02`/`R03`**. |
| **`WAIVER-Q08-01`** | `Q08` (`SEC-08`, `SEC-11`, `TC-023`) | **Nginx Edge Auth, Nginx `limit_req` & Staging 4 lớp `noindex` trên VPS:** Tầng Nginx reverse proxy chưa tồn tại trong local dev Docker (`app` + `mysql`). | Toàn bộ lớp App (`X-Robots-Tag`, `robots.txt`, `sitemap.xml` rỗng, Rate Limit `429`, `INTERNAL_REVALIDATE_TOKEN`, `T-DB-07` backup/restore) đã pass trên standalone build. Lớp Nginx Edge Basic Auth / `limit_req` / chặn `/api/internal/*` triển khai & nghiệm thu trực tiếp tại **`R02`/`R03`** (`TC-023`). |
| **`POST-MVP-ZOD4`** | `W15` / `Q08` | **3 cảnh báo `pnpm audit --prod` mức `high` (`zod@3.25.76`, `effect@3.20.0`, `mysql2@3.24.4`):** Đã chứng minh `effect` & `mysql2` **vắng mặt 100%** khỏi `.next/standalone/node_modules/.pnpm`, và `zod` chỉ validate scalar ngắn sau lớp chặn `MAX_REQUEST_URL_LENGTH = 512` (`0` `z.array` collection). | An toàn ở production standalone runtime (`0` lỗ hổng khai thác được); nâng cấp major `zod@3` → `zod@4` ghi nhận làm task bảo trì riêng hậu MVP để không gây breaking change cuối Phase Q. |

---

## 4. Kiểm tra Tính Toàn vẹn Tài liệu & Link Markdown (`Q09`)

- Rà soát tự động toàn bộ liên kết Markdown nội bộ trong `docs/test/`, `docs/test/reports/`, `docs/reviews/` và `TASK/Q09`: **`0` broken links** (`659/659` liên kết qua `23` file hợp lệ).
- Chạy lại trọn bộ Full Regression CI tại `Q09`: `pnpm calendar:validate` (`exit 0`), `NODE_ENV=production pnpm check` (`exit 0`), `test:db` (`8/8` pass), Engine TZ matrix `UTC`/`Asia/Ho_Chi_Minh`/`America/Los_Angeles` (`336/336` pass), và Full Playwright `pnpm test:e2e` (`8` specs × `5` viewports = **`206 passed, 39 skipped, 0 failed`**, `exit 0`).
- Rà soát toàn bộ UI/route/link trên ứng dụng thật qua `navigation.spec.ts` (`TC-013`, `TC-017`, `TC-018`) và `seo-performance.spec.ts` (`TC-019`): **`0` `href="#"`**, **`0` route `P1`–`P3`**, **`109/109` URL sitemap trả `200 OK`**, **`0` lỗi console/hydration**.
