# Báo cáo Kiểm định SEO 6 tầng & Hiệu năng QA (`Q07`) — Lịch Việt

- **Task ID:** `Q07` — SEO và hiệu năng QA (`TC-017`, `TC-018`, `TC-019`, `TC-023`, `NFR-02`–`NFR-05`)
- **Ngày thực thi:** `2026-12-24`
- **Trạng thái bàn giao:** `IN_REVIEW` *(chờ Reviewer Agent kiểm định độc lập)*
- **Cơ sở đặc tả & truy vết:** [docs/design/routing-seo.md](../../design/routing-seo.md) (`S12`) · [docs/design/render-cache.md](../../design/render-cache.md) (`S13`) · [docs/04-testing-and-release.md](../../04-testing-and-release.md) · [docs/test/traceability.md](../traceability.md)
- **Tệp nguồn & test liên quan:**
  - [apps/web/src/lib/seo/index.ts](../../../apps/web/src/lib/seo/index.ts) *(xử lý `W14` Minor: bỏ `Disallow: /*?*` theo `S12` §5.4)*
  - [apps/web/tests/seo-caching.test.tsx](../../../apps/web/tests/seo-caching.test.tsx)
  - [apps/web/tests/e2e/seo-performance.spec.ts](../../../apps/web/tests/e2e/seo-performance.spec.ts)

---

## 1. Môi trường Đo lường & Điều kiện Biên Thực tế

| Thành phần | Cấu hình Thực tế Trong Docker | Ghi chú Ảnh hưởng Số đo |
|---|---|---|
| **Runtime & Build** | `node:22.24.0` (`node:22-alpine`), `pnpm@10.11.0`, Next.js `16.1.0` (`output: "standalone"`), `NODE_ENV=production` | Toàn bộ số đo hiệu năng/TTFB/CWV & kiểm định `TC-019` chạy trên **production standalone server** (`apps/web/.next/standalone/apps/web/server.js` tại `:3110` / `:3115` có static assets `.next/static`), **không** lấy số đo của `next dev`. |
| **Database** | `mysql:8.4` (`TZ=UTC`, `utf8mb4_0900_ai_ci`), dữ liệu `v2026.2` (`verifiedSolarRange: 1901–2100`, `publishedAt: 2026-12-21T10:30:00Z`) | Kết nối nội bộ `lich-viet-net` qua tài khoản `lichviet_ro` (`SELECT` only). |
| **Trình duyệt Lab** | Headless Chromium (`/usr/bin/chromium`) qua Playwright `@playwright/test`, viewport `1440×900` (`desktop-1440`) & `390×844` (`mobile-390`), `locale: vi-VN`, `timezoneId: Asia/Ho_Chi_Minh` | Không có Nginx reverse proxy / CDN edge cache trước Next.js standalone ở môi trường local Docker (`R02`/`R03` sẽ kiểm định thêm tầng Nginx). |
| **Lighthouse CLI** | `npx --no-install lighthouse --version` → không có sẵn trong image offline (`NO_LIGHTHOUSE_LOCAL`) | **Ghi nhận Waiver tạm cho `NFR-02`/`NFR-03` Lighthouse score:** thay bằng đo trực tiếp qua Chromium `PerformanceObserver` (`LCP`, `FCP`, `CLS`, `longtask`/TBT), CDP `Performance.getMetrics`, HTTP TTFB benchmark và kiểm định toàn phần SEO 6 tầng; chạy Lighthouse CLI đầy đủ tại `R02`/`R03` trên Staging VPS. |

---

## 2. Đối chiếu Mục tiêu `NFR-02`–`NFR-05` với Số đo Thực tế

| NFR ID | Mục tiêu | Kết quả Đo Thực tế (Production Standalone Build) | Đánh giá | Ghi chú / Waiver |
|---|---|---|---|---|
| **`NFR-02`** | `Lighthouse Performance >= 95` | **Chưa có điểm Lighthouse CLI** (`NO_LIGHTHOUSE_LOCAL` trong container offline). Chỉ số nền lab trên standalone đều rất tốt: `FCP 148–296ms` (warm), `LCP 152–296ms` (trừ mobile `/doi-ngay-am-duong` `1108ms`), `TBT 15ms` (`1` long task trên `/`), `JS transfer 153.9–166.2 KB`, `CSS transfer 14.6 KB`, `0` external network requests. | **`WAIVER (Pending Lighthouse CLI at R02/R03)`** | Bắt buộc chạy Lighthouse CLI preset Mobile & Desktop khi dựng Staging Nginx (`R02`/`R03`). |
| **`NFR-03`** | `Lighthouse SEO >= 95`, SEO 6 tầng, non-JS SSR, canonical/robots/sitemap | **Đạt 100% kiểm định kỹ thuật SEO (`TC-017`–`TC-019`, `TC-023`):** Non-JS SSR đầy đủ `<h1>`/title/description/canonical/OG/JSON-LD, `0` link `href="#"`, `0` fake rich snippets, `109/109` URL trong 4 sub-sitemaps trả `200 OK`, Staging `4` lớp `noindex` pass, sửa `W14` Minor `Disallow: /*?*`. Điểm số Lighthouse SEO CLI chờ chạy cùng `R02`/`R03`. | **`PASS (Tech Audit)` / `WAIVER (CLI score at R02/R03)`** | Xem mục §3 & §4 bên dưới. |
| **`NFR-04`** | `LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1` | • **`LCP`:** `152–516 ms` (desktop & 7/8 route mobile); max **`1,108 ms`** (`mobile-390` `/doi-ngay-am-duong`) — **<= 2,500 ms**.<br>• **`CLS`:** `0.00000` trên `6/8` route; max **`0.06500`** (`mobile-390` `/doi-ngay-am-duong`) và `0.00513` (`/ngay-le/2026`) — **<= 0.1**.<br>• **`INP` proxy (click-to-paint `2×rAF`) & `TBT`:** `SCR-03` click ô ngày **`29.6 ms`**, `SCR-06` filter **`38.6 ms`**, `SCR-05` đổi tab **`39.2 ms`**; `TBT` warm `/` **`15 ms`** — **<= 200 ms**. | **`PASS (Lab)`** | Cần đo thêm field/real-user CWV sau release (`R06`). |
| **`NFR-05`** | `TTFB <= 200ms` (warm cache hit), `/` không cache qua nửa đêm VN, `0` N+1 | • **Warm median HTTP TTFB (SSR):** **`9.18–23.10 ms`** (p95 **`10.83–34.25 ms`**).<br>• **Warm median HTTP TTFB (`/api/v1/*` & `/healthz`):** **`2.20–4.10 ms`** (p95 **`2.65–5.12 ms`**).<br>• **Cold first-hit `/` (khởi động process mới, nạp L1 MySQL `RuleSnapshot` + engine warmup 200 năm):** **`308.53 ms`** (Chromium navigation **`328.60 ms`**); các route cold kế tiếp **`11.24–29.95 ms`**. | **`PASS (Warm <= 200ms)`** | Cold hit đầu tiên sau boot process (`~309 ms`) chỉ xảy ra 1 lần khi warmup L1 RAM; các request sau đều `<= 35 ms` p95. |

---

## 3. Chi tiết Đo lường Hiệu năng trên Production Standalone Build

### 3.1 HTTP TTFB Cold vs Warm (`10` lượt warm liên tiếp, `http://127.0.0.1:3110`)

| Route / Endpoint | HTTP Status | Body Size (bytes) | Cold TTFB (ms) | Warm Median TTFB (ms) | Warm P95 TTFB (ms) | Warm Avg TTFB (ms) |
|---|---:|---:|---:|---:|---:|---:|
| `/` (`SCR-01`) | `200` | `109,024` | `308.53` | `23.10` | `34.25` | `23.75` |
| `/lich-ngay/2026-12-18` (`SCR-02`) | `200` | `79,554` | `24.82` | `16.79` | `22.61` | `17.04` |
| `/lich-thang/2026/12` (`SCR-03`) | `200` | `108,129` | `24.04` | `14.97` | `19.35` | `15.00` |
| `/lich-nam/2026` (`SCR-04`) | `200` | `239,261` | `29.95` | `22.41` | `27.27` | `22.43` |
| `/doi-ngay-am-duong` (`SCR-05`) | `200` | `51,937` | `16.85` | `9.71` | `12.26` | `9.84` |
| `/ngay-le/2026` (`SCR-06`) | `200` | `119,973` | `21.30` | `13.10` | `15.81` | `13.15` |
| `/gioi-thieu` (`SCR-07`) | `200` | `90,940` | `11.24` | `10.53` | `13.80` | `10.81` |
| `/chinh-sach` (`SCR-07`) | `200` | `47,769` | `11.90` | `12.61` | `17.65` | `12.04` |
| `/lich-ngay/2026-02-31` (`404` `SCR-07`) | `404` | `26,886` | `11.40` | `9.18` | `10.83` | `9.12` |
| `/api/v1/calendar/today` | `200` | `3,074` | `62.10` | `3.65` | `4.74` | `3.61` |
| `/api/v1/calendar/days/2026-12-18` | `200` | `3,077` | `5.22` | `2.85` | `3.96` | `2.73` |
| `/api/v1/calendar/months/2026/12` | `200` | `12,594` | `16.38` | `2.80` | `3.59` | `2.87` |
| `/api/v1/calendar/years/2026` | `200` | `10,614` | `4.35` | `2.51` | `3.12` | `2.50` |
| `/api/v1/calendar/convert/solar-to-lunar?date=2026-12-18` | `200` | `753` | `4.04` | `2.32` | `3.93` | `2.67` |
| `/api/v1/calendar/holidays/2026` | `200` | `36,501` | `4.79` | `2.93` | `4.58` | `3.08` |
| `/api/v1/calendar/meta` | `200` | `6,105` | `3.23` | `2.20` | `2.65` | `2.23` |
| `/healthz` | `200` | `198` | `4.56` | `4.10` | `5.12` | `4.15` |

### 3.2 Core Web Vitals Lab & Asset Transfer (`desktop-1440` & `mobile-390`)

| Profile | Route | Nav TTFB (ms) | FCP (ms) | LCP (ms) | CLS | Requests | Doc (KB) | JS (KB) | CSS (KB) | Font (KB) | External Req | Failed Req |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `desktop-1440` | `/` *(cold 1st nav)* | `328.6` | `516` | `516` | `0` | `82` | `16.2` | `162.2` | `14.6` | `99.1` | `0` | `0` |
| `desktop-1440` | `/` *(warm nav)* | `53.7` | `248` | `248` | `0` | — | — | — | — | — | `0` | `0` |
| `desktop-1440` | `/lich-ngay/2026-12-18` | `33.6` | `184` | `184` | `0` | `39` | `13.1` | `156.6` | `14.6` | `99.1` | `0` | `0` |
| `desktop-1440` | `/lich-thang/2026/12` | `58.0` | `296` | `296` | `0` | `80` | `16.7` | `166.2` | `14.6` | `99.1` | `0` | `0` |
| `desktop-1440` | `/lich-nam/2026` | `84.0` | `256` | `256` | `0` | `47` | `20.0` | `162.6` | `14.6` | `99.1` | `0` | `0` |
| `desktop-1440` | `/doi-ngay-am-duong` | `24.0` | `192` | `192` | `0.02068` | `33` | `11.8` | `163.8` | `14.6` | `99.1` | `0` | `0` |
| `desktop-1440` | `/ngay-le/2026` | `27.9` | `252` | `252` | `0.00513` | `47` | `15.4` | `162.7` | `14.6` | `99.1` | `0` | `0` |
| `desktop-1440` | `/gioi-thieu` | `26.6` | `244` | `244` | `0` | `34` | `16.7` | `153.9` | `14.6` | `99.1` | `0` | `0` |
| `desktop-1440` | `/chinh-sach` | `25.1` | `192` | `192` | `0` | `34` | `11.3` | `153.9` | `14.6` | `99.1` | `0` | `0` |
| `mobile-390` | `/` | `33.3` | `216` | `216` | `0` | `57` | `16.3` | `162.2` | `14.6` | `92.1` | `0` | `0` |
| `mobile-390` | `/lich-ngay/2026-12-18` | `24.4` | `180` | `180` | `0` | `35` | `13.1` | `156.6` | `14.6` | `99.1` | `0` | `0` |
| `mobile-390` | `/lich-thang/2026/12` | `30.6` | `236` | `236` | `0` | `73` | `16.7` | `166.2` | `14.6` | `92.1` | `0` | `0` |
| `mobile-390` | `/lich-nam/2026` | `21.4` | `152` | `152` | `0` | `39` | `20.0` | `162.6` | `14.6` | `92.1` | `0` | `0` |
| `mobile-390` | `/doi-ngay-am-duong` | `15.8` | `148` | `1108` | `0.06500` | `27` | `11.8` | `163.8` | `14.6` | `99.1` | `0` | `0` |
| `mobile-390` | `/ngay-le/2026` | `16.3` | `172` | `172` | `0.00015` | `37` | `15.4` | `162.7` | `14.6` | `92.1` | `0` | `0` |
| `mobile-390` | `/gioi-thieu` | `16.7` | `164` | `164` | `0` | `27` | `16.7` | `153.9` | `14.6` | `92.1` | `0` | `0` |
| `mobile-390` | `/chinh-sach` | `22.1` | `232` | `232` | `0` | `27` | `11.3` | `153.9` | `14.6` | `92.1` | `0` | `0` |

- **CDP & Interaction Latency (`desktop-1440`):**
  - Warm `/` CDP `Performance.getMetrics`: `ScriptDuration = 70.92 ms`, `LayoutDuration = 38.36 ms`, `RecalcStyleDuration = 14.74 ms`, `TaskDuration = 368.50 ms`, `TBT = 15.00 ms` (`1` long task).
  - Click-to-paint (`2×rAF`): `SCR-03` chọn ô `25/12/2026` = **`29.60 ms`**; `SCR-06` lọc `public-holiday` = **`38.60 ms`**; `SCR-05` đổi tab = **`39.20 ms`**.
- **Bundle & Static Asset Hygiene:**
  - Tổng dung lượng thư mục chunk trên đĩa: `1,012.0 KB` (JS + CSS), CSS chunks `117.1 KB` uncompressed (`14.6 KB` transfer), font `Be Vietnam Pro` self-hosted `.woff2` + `icon.svg` = `132.0 KB` (`92.1–99.1 KB` transfer).
  - Kiểm tra `grep -rn "prisma|DATABASE_URL|INTERNAL_REVALIDATE_TOKEN|calendar-engine" apps/web/.next/static/chunks/` → **`0` kết quả** (không rò rỉ Calendar Engine, Prisma hay biến môi trường xuống client bundle).
  - **Quan sát lưu lượng prefetch trên `/` & `/lich-thang/2026/12`:** Số request lên `80–82` trên `/` và `/lich-thang/2026/12` là do `<Link>` của Next.js tự prefetch `?_rsc=` cho các link đang hiển thị trong viewport (mini-grid/header/upcoming holidays); không gây chậm LCP (`184–296 ms`) nhưng có thể tinh giản `prefetch={false}` ở các ô ngày ít bấm nếu muốn giảm số connection ở mạng di động yếu ở giai đoạn hậu MVP.

---

## 4. Kiểm định SEO 6 Tầng (`TC-017`–`TC-019`, `TC-023`) & Khắc phục `W14` Minor

### 4.1 Sửa Lỗi SEO Phát hiện Từ `W14` Minor (`Disallow: /*?*`)
- **Phát hiện (`W14` Review `071097be`):** `buildRobotsTxt()` tại [apps/web/src/lib/seo/index.ts](../../../apps/web/src/lib/seo/index.ts) trước đây phát sinh dòng `Disallow: /*?*` khi `ALLOW_INDEXING=true`. Điều này mâu thuẫn trực tiếp với [docs/design/routing-seo.md](../../design/routing-seo.md) §5.4 (*"**Không** chặn `/lich-ngay/` hay query `?day=` bằng `robots.txt` để bot vẫn đọc được `<meta name="robots" content="noindex, follow">` và thẻ `canonical`"*), vì khi `robots.txt` chặn `/*?*`, crawler không thể đọc thẻ `noindex` và `canonical` trên `/lich-thang/2026/12?day=18` hay `/ngay-le/2026?category=public-holiday`.
- **Khắc phục:** Đã xóa `Disallow: /*?*` khỏi `buildRobotsTxt()` và cập nhật unit/integration test tại [apps/web/tests/seo-caching.test.tsx](../../../apps/web/tests/seo-caching.test.tsx) xác nhận Production `/robots.txt` trả đúng:
  ```text
  User-agent: *
  Allow: /
  Disallow: /api/
  Disallow: /healthz
  Sitemap: https://lichviet.example/sitemap.xml
  ```

### 4.2 Kết quả Kiểm định Hai Chế độ (`Staging` vs `Production Preview`) trên Standalone Build

| Hạng mục Kiểm định | Kết quả Staging (`APP_ENV=staging`, `ALLOW_INDEXING=false`) | Kết quả Production Preview (`APP_ENV=production`, `ALLOW_INDEXING=true`, `SITE_URL=https://lichviet.example`) |
|---|---|---|
| **`/robots.txt`** | `200`, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store, must-revalidate`, body `User-agent: *\nDisallow: /` | `200`, không có `X-Robots-Tag`, `Cache-Control: public, max-age=300, s-maxage=300, must-revalidate`, khớp 100% `S12` §5.4 |
| **`/sitemap.xml` & 4 sub-sitemaps** | `200`, `X-Robots-Tag: noindex, nofollow`, `no-store`, `<sitemapindex>` & `<urlset>` rỗng (`0` URL) | `200`, `<sitemapindex>` trỏ 4 sub-sitemaps (`core`: `4`, `years`: `8`, `months`: `48`, `days`: `49` — tổng **`109` URL** trong `Active Index Window ∩ verifiedSolarRange`), `lastmod` đồng nhất `2026-12-21T10:30:00Z` (`RuleVersion.publishedAt`), **`109/109` URL trả HTTP `200`**, `0` URL `73k` ngày mỏng, `0` `?day=`/`?category=`, `0` `/api/*` |
| **Tầng 1 (Core Hubs):** `/`, `/doi-ngay-am-duong`, `/gioi-thieu`, `/chinh-sach` | `200`, `X-Robots-Tag: noindex, nofollow` + `<meta name="robots" content="noindex, nofollow">` | `200`, `<meta name="robots" content="index, follow">`, `canonical` dùng `SITE_URL`, JSON-LD `WebSite` (trên `/`) & `BreadcrumbList` (trang con), `0` `<` chưa escape, `0` rich snippet giả |
| **Tầng 2 & 3 (Selective Hubs & Notable Days):** `/lich-ngay/2026-02-17`, `/lich-thang/2026/12`, `/lich-nam/2026`, `/ngay-le/2026` | `200`, `noindex, nofollow` (HTTP header + HTML meta) | `200`, `<meta name="robots" content="index, follow">`, `canonical` chính xác |
| **Tầng 4 (Ngoài cửa sổ Active):** `/lich-ngay/2026-12-18`, `/lich-ngay/1950-01-01`, `/lich-thang/1950/01`, `/lich-nam/1950`, `/ngay-le/1950` | `200`, `noindex, nofollow` | `200`, `<meta name="robots" content="noindex, follow">`, `canonical` vẫn trỏ URL sạch của chính trang |
| **Tầng 5 (Query Variants):** `/lich-thang/2026/12?day=18`, `/ngay-le/2026?category=public-holiday` | `200`, `X-Robots-Tag: noindex, nofollow` | `200`, `X-Robots-Tag: noindex, follow` + `<meta name="robots" content="noindex, follow">`, `canonical` bỏ sạch query params |
| **Tầng 6 (404 / Out-of-Range / Redirects):** `/lich-ngay/2026-02-31`, `/lich-ngay/1850-01-01`, `/khong-ton-tai-abc`, `/lich-thang/2026/2`, `/lich-nam/2026/`, `/ngay-le` | `404` (`noindex`, `Cache-Control: no-store, must-revalidate` cho `trang-thai`, không `<link rel="canonical">`) | `404` (`X-Robots-Tag: noindex, nofollow` trên calendar status routes, `<meta name="robots" content="noindex, nofollow">`, không `canonical`); `308` relative (`/lich-thang/2026/02`, `/lich-nam/2026`); `307` relative (`/`, `/lich-thang/{vnY}/{vnM}`, `/lich-nam/{vnY}`, `/ngay-le/{vnY}`) |
| **Host Header Injection (`Host: evil.com`, `X-Forwarded-Host: evil.com`)** | Canonical & `Location` không chứa `evil.com` | Canonical `/` giữ nguyên `https://lichviet.example`; `308` trả relative path `/lich-thang/2026/02` |

### 4.3 Lưu ý Kiến trúc Về `Cache-Control` & `/ngay-le`
1. **Route `/ngay-le` (`W12` / `Q02`):** Đang sử dụng `307 Temporary Redirect` → `/ngay-le/{vnYear}` (Phương án B trong `S12` §3.4, đã được `W12` & `Q02` duyệt), đồng thời không đưa `/ngay-le` vào `/sitemap-years.xml`. Hành vi này an toàn cho SEO (tránh trùng lặp nội dung với `/ngay-le/{vnYear}`).
2. **`Cache-Control` trên SSR HTML vs Nginx Edge (`R02`):** Do toàn bộ SSR page dùng `export const dynamic = "force-dynamic"`, Next.js trả `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate` ở tầng App; chính sách cache phân tầng `s-maxage` nửa đêm VN cho `/api/v1/calendar/*` (`buildTodayApiCacheControl`, `buildDateDependentCacheControl`) và `/_next/static/*` (`immutable`) hoạt động đúng, đồng thời cần đồng bộ cấu hình Nginx edge proxy ở `R02` nếu bật micro-cache trước Next.js (kèm Basic Auth + `X-Robots-Tag: noindex, nofollow, noarchive` bắt buộc trên Staging).

---

## 5. Tổng hợp Lệnh Kiểm chứng Đã Chạy Trong Docker

| Lệnh Kiểm tra | Phạm vi | Kết quả |
|---|---|---|
| `docker compose exec -T app pnpm calendar:validate` | 5 JSON Schema Draft 2020-12 + SHA-256 `manifest.json` | Exit `0` |
| `docker compose exec -T -e NODE_ENV=production app pnpm check` | `lint` + `format:check` + `typecheck` + `test:coverage` (`336/336` engine, `226/226` web) + `next build` | Exit `0` |
| `docker compose exec -T app pnpm --filter @lich-viet/web test:db` | Integration test MySQL 8.4 + Prisma 7 (`8/8` tests) | Exit `0` |
| `docker compose exec -T app pnpm --filter @lich-viet/web exec playwright test tests/e2e/seo-performance.spec.ts --reporter=list` | Playwright E2E `seo-performance.spec.ts` qua đủ 5 projects (`desktop-1440`, `desktop-1024`, `tablet-768`, `mobile-390`, `mobile-360`) | Exit `0` (`16 passed, 4 skipped` — `TC-019` chạy trên `desktop-1440`) |
| `docker compose exec -T app pnpm test:e2e` | Toàn bộ E2E regression (`a11y`, `clock-cache`, `converter-holidays`, `foundation`, `navigation`, `seo-performance`, `visual-responsive`) trên cả 5 viewport | Exit `0` (`197 passed, 13 skipped`, `0` failed) |
| `git ls-files -- '.env' '.env.*' ':!.env.example'` & `grep ALLOW_INDEXING .env.example` | Guard zero secrets & giữ `ALLOW_INDEXING=false` | Rỗng / `ALLOW_INDEXING=false` |
