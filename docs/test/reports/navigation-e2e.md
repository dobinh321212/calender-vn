# Báo cáo Kiểm thử Tích hợp & E2E Điều hướng (`Q02`) — Lịch Việt

- **Task ID:** `Q02` — Viết/chạy integration và E2E cho navigation
- **Ngày thực thi:** `2026-12-23`
- **Trạng thái bàn giao:** `IN_REVIEW` *(chờ Reviewer Agent kiểm định độc lập)*
- **Môi trường Docker-first:**
  - Container `app`: `node:22-alpine`, `pnpm@10.11.0`, Next.js `16.5.3` (Turbopack dev server trên `localhost:3000` & production `next build`), Chromium `159.0.8154.58` (`/usr/bin/chromium`) cài riêng trong stage `dev` của `Dockerfile` (`runner` production giữ sạch không chứa Chromium).
  - Container `mysql`: `mysql:8.4` (`TZ=UTC`, `utf8mb4_0900_ai_ci`), dữ liệu quy tắc lịch active: `v2026.2` (`verifiedSolarRange: 1901–2100`, `FR-07` `canChi`/`solarTerm`/`auspiciousHours` ở trạng thái `verified` theo kết quả Gate `C12`/`Q01`).
- **Tệp test & cấu hình:**
  - [apps/web/tests/e2e/navigation.spec.ts](../../../apps/web/tests/e2e/navigation.spec.ts)
  - [apps/web/tests/e2e/foundation.spec.ts](../../../apps/web/tests/e2e/foundation.spec.ts)
  - [apps/web/playwright.config.ts](../../../apps/web/playwright.config.ts)
  - [Dockerfile](../../../Dockerfile) (`dev` stage)
  - [apps/web/next.config.ts](../../../apps/web/next.config.ts)

---

## 1. Phạm vi Viewport & Cấu hình Playwright Docker-first

Playwright (`@playwright/test` `1.52.0`) chạy trên đủ **5 project viewport** cấu hình trong `apps/web/playwright.config.ts`:

| Project | Viewport | Thiết bị / Ngữ cảnh | Kết quả |
|---|---|---|---|
| `desktop-1440` | `1440×900` | Desktop Chrome | `12/12` passed (`2` foundation + `10` Q02) |
| `desktop-1024` | `1024×768` | Desktop Chrome | `12/12` passed (`2` foundation + `10` Q02) |
| `tablet-768` | `768×1024` | Desktop Chrome | `12/12` passed (`2` foundation + `10` Q02) |
| `mobile-390` | `390×844` | Mobile (`isMobile: true`, `hasTouch: true`) | `12/12` passed (`2` foundation + `10` Q02) |
| `mobile-360` | `360×800` | Mobile (`isMobile: true`, `hasTouch: true`) | `12/12` passed (`2` foundation + `10` Q02) |

- **Tổng cộng:** **`60/60` E2E tests passed** (`workers: 2`, `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium`, flags `["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"]`).
- **Tách biệt Production Image:** Chỉ stage `dev` của `Dockerfile` cài `chromium`, `nss`, `freetype`, `harfbuzz`, `ca-certificates`, `ttf-freefont` và set `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD="1"`; stage `runner` production giữ nguyên, không chứa browser binary.

---

## 2. Kết quả Chi tiết Theo Từng Test Case (`TC-001`–`TC-007`, `TC-013`, `TC-017`–`TC-018`)

| TC ID | Phạm vi kiểm tra thực tế trong `navigation.spec.ts` | Kết quả trên 5 Viewport | Bằng chứng chính |
|---|---|---|---|
| **`TC-001`** | Mở `/` trong 3 timezone browser (`Asia/Ho_Chi_Minh`, `UTC`, `America/Los_Angeles`), kiểm tra cùng ngày dương lịch Việt Nam, badge `Hôm nay`, ghi chú `Asia/Ho_Chi_Minh (UTC+7)`, không tràn ngang, `0` lỗi hydration, `0` `console.error`, `0` `pageerror`. | **PASS** (`5/5`) | `desktop-1440`, `desktop-1024`, `tablet-768`, `mobile-390`, `mobile-360` |
| **`TC-002`** | Deep link `/lich-ngay/1985-01-21` (Mùng 1 Tết Ất Sửu VN `01/01/1985`), `/lich-ngay/2007-02-17` (Mùng 1 Tết Đinh Hợi VN `01/01/2007`), `/lich-ngay/2033-12-22` (`01/11 nhuận/2033` + badge `Tháng nhuận`): HTTP `200`, `<title>`, `<link rel="canonical">`, `FR-07` verified (`Can Chi`, `Tiết khí`, `13` phân đoạn `12 Giờ Hoàng đạo / Hắc đạo` tách 2 đoạn Tý `00:00–01:00` và `23:00–24:00`), `SourceNote` + disclaimer, `0` nội dung `P1`–`P3` (`Việc nên làm`, `Việc kiêng kỵ`, `Văn khấn`, `Xem ngày tốt`, `Đăng nhập`), `0` `Tháng 13`. | **PASS** (`5/5`) | `5/5` projects |
| **`TC-003`** | 7 đường dẫn sai định dạng / ngày vô nghĩa / ngoài phạm vi (`/lich-ngay/2026-02-31`, `/lich-ngay/1900-02-29`, `/lich-ngay/2100-02-29`, `/lich-ngay/2026-2-5`, `/lich-thang/2026/13`, `/lich-ngay/1850-01-01`, `/lich-nam/2200`): tất cả trả HTTP `404`, giữ nguyên URL, header `X-Robots-Tag: noindex`, `Cache-Control: no-store`, `SCR-07` (`invalid-date` vs `out-of-range`), ẩn Breadcrumb, không normalize `2026-02-31` sang `03/03/2026`; kiểm tra biên `1901-01-01` (`Ngày trước` `disabled`) và `2100-12-31` (`Ngày sau` `disabled`). | **PASS** (`5/5`) | `5/5` projects |
| **`TC-004`** | Điều hướng `Ngày sau`/`Ngày trước`: `2024-02-28 → 2024-02-29 → 2024-03-01` (năm nhuận), `2025-02-28 → 2025-03-01` (năm thường), `2025-12-31 ↔ 2026-01-01` (giao năm); từ `/` bấm `Ngày sau` sang ngày mai VN và mở `DatePicker` trên `/` chọn `15/08/2026` điều hướng đúng `/lich-ngay/2026-08-15`. | **PASS** (`5/5`) | `5/5` projects |
| **`TC-005`** | Mở `/lich-thang/{vnYear}/{vnMonth}`: kiểm tra ô hôm nay ban đầu có `today-selected` (`aria-selected="true"`) và `SelectedDayDetailPanel` hiện `Hôm nay`; bấm chọn ô khác trong tháng cập nhật URL `?day=DD`, tách trạng thái `today` (`aria-selected="false"`) vs `selected` (`aria-selected="true"`), đồng bộ `SelectedDayDetailPanel` và CTA `/lich-ngay/YYYY-MM-DD`. | **PASS** (`5/5`) | `5/5` projects |
| **`TC-006`** | Lưới tháng đủ 7 cột `T2–CN` và `42` ô (`6` tuần); bấm `Tháng sau` trên `/lich-thang/2026/05?day=15` chuyển sang `/lich-thang/2026/06` và reset `selectedDay = 1`; bấm ô tháng liền kề `2026-07-01` điều hướng `/lich-thang/2026/07?day=01`; kiểm tra `1901/01` & `2100/12` disable nút và ô liền kề ngoài biên (`boundary-disabled`); kiểm tra tháng `12/2033` hiển thị `1/11 N` + pill `Nhuận` tại `2033-12-22`; kiểm tra `/lich-thang/2026/04?day=31` trả `200` kèm `StatusBanner` (`invalid-day-query`) và mặc định ngày `01`. | **PASS** (`5/5`) | `5/5` projects |
| **`TC-007`** | `/lich-nam/2024` (`Năm nhuận dương lịch · 366 ngày`, `Tháng 2` có `29`), `/lich-nam/2026` (`Năm thường · 365 ngày`, `Tháng 2` `28` ngày), `/lich-nam/2100` (`Tháng 2` `28` ngày, `Năm sau` `disabled`), `/lich-nam/1901` (`Năm trước` `disabled`), đủ `12` mini-months, bấm tiêu đề `Tháng 5` mở `/lich-thang/2026/05`; `/lich-nam` trả `307`, `/lich-nam/2026/` trả `308`. | **PASS** (`5/5`) | `5/5` projects |
| **`TC-013`** | Hành trình đầy đủ `/ → /lich-thang/2026/12 → click 18 (?day=18) → /lich-ngay/2026-12-18 → /lich-nam/2026 → /ngay-le/2026 → /gioi-thieu → /chinh-sach`; kiểm tra `goBack()`, `reload()` (giữ `?day=18` và ngày `18/12/2026`), `goForward()`; kiểm tra toàn bộ link trong `header`, `#lv-mobile-drawer` (trên viewport `< 1024px`) và `footer`: `0` `href="#"`, `0` đường dẫn `P1`–`P3`, mọi link nội bộ trả HTTP `200`. | **PASS** (`5/5`) | `5/5` projects |
| **`TC-017`** | Context `javaScriptEnabled: false` truy cập `/`, `/lich-ngay/2007-02-17`, `/lich-thang/2026/12` (`42` ô và `<a href="/lich-thang/2026/12?day=25">`), `/lich-nam/2026` (`12` mini-months), `/ngay-le/2026`, `/doi-ngay-am-duong`, `/gioi-thieu`: tất cả trả `200 OK` với HTML SSR đầy đủ nội dung lịch lõi. | **PASS** (`5/5`) | `5/5` projects |
| **`TC-018`** | `/?day=2026-12-25` trả `200` + `canonical` gốc `/`; `/lich-thang/2026/12?day=25` chọn sẵn ngày `25`, `canonical` `/lich-thang/2026/12`, `robots` có `noindex`; `307` cho `/lich-ngay` (`/`), `/ngay-le` (`/ngay-le/{vnYear}`), `/lich-thang` (`/lich-thang/{vnYear}/{vnMonth}`); `308` cho `/lich-thang/2026/2`, `/lich-thang/2026/2?day=5` (`/lich-thang/2026/02?day=05`), `/lich-thang/2026/2?day=31` (`/lich-thang/2026/02`), `/lich-nam/2026/` (`/lich-nam/2026`); `/gioi-thieu#van-hoa` hiển thị `#van-hoa`. | **PASS** (`5/5`) | `5/5` projects |

---

## 3. Vấn đề Phát hiện & Khắc phục Trong Quá trình Chạy E2E

1. **`Q02-ENV-01` (Đã sửa root cause): Cross-origin dev HMR block giữa `127.0.0.1` và `localhost` trong Next.js 16.5.3 dev mode**
   - **Triệu chứng:** Khi `playwright.config.ts` mặc định gọi `http://127.0.0.1:3000` tới `next dev` trong `calender-app-1` (`Local: http://localhost:3000`), server log báo `Blocked cross-origin request to Next.js dev resource /_next/hmr from "127.0.0.1"`, trình duyệt ghi lỗi WebSocket handshake (`ERR_INVALID_HTTP_RESPONSE`) và React client hydration trên `<body>` bị treo (khiến nút mở `DatePicker` trên `/` và các handler client khác không kích hoạt trong dev mode).
   - **Cách sửa:**
     1. Cập nhật `apps/web/playwright.config.ts` dùng mặc định `http://localhost:3000` (khớp `SITE_URL` mặc định của ứng dụng) và `webServer.url = "http://localhost:3000/healthz"` (`reuseExistingServer: !process.env.CI`).
     2. Bổ sung `allowedDevOrigins: ["127.0.0.1"]` trong `apps/web/next.config.ts` (chỉ áp dụng cho `next dev`, không ảnh hưởng production build) để trường hợp đặt `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000` cũng hoạt động không lỗi HMR/hydration.
   - **Xác minh sau sửa:** `TC-001` kiểm tra trực tiếp `0` console error, `0` page error, `0` hydration error; `TC-004` & `TC-013` xác nhận client `DatePicker` và `MobileNavDrawer` hoạt động bình thường trên cả 5 viewport.

---

## 4. Tổng hợp Lệnh Kiểm tra Thực tế Trong Docker

| Lệnh kiểm tra | Phạm vi | Kết quả |
|---|---|---|
| `COMPOSE_BAKE=false docker compose up -d --build` | Build lại `dev` stage có Chromium & khởi động `mysql` + `app` healthy | Exit `0` |
| `docker compose exec -T app pnpm calendar:validate` | Kiểm tra 5 JSON Schema Draft 2020-12 + SHA-256 `manifest.json` (`v2026.1`, `v2026.2`) | Exit `0` |
| `docker compose exec -T -e NODE_ENV=production app pnpm check` | `lint` + `format:check` + `typecheck` + `test:coverage` (`18` files / `336` tests engine `99.7%` lines / `99.63%` branches; `20` files / `224` tests web) + `next build` | Exit `0` |
| `docker compose exec -T app pnpm --filter @lich-viet/web test:db` | Integration test MySQL 8.4 + Prisma 7 (`T-DB-01`..`T-DB-07`, `7/7` tests) | Exit `0` |
| `docker compose exec -T app pnpm test:e2e` | Playwright (`foundation.spec.ts` + `navigation.spec.ts`) trên đủ 5 projects (`desktop-1440`, `desktop-1024`, `tablet-768`, `mobile-390`, `mobile-360`): `60/60` passed | Exit `0` |
