# Báo cáo Kiểm thử Timezone & Cache Rollover (`Q04`) — Lịch Việt

- **Task ID:** `Q04` — Kiểm thử timezone và cache rollover
- **Ngày thực thi:** `2026-12-23`
- **Trạng thái bàn giao:** `IN_REVIEW` *(chờ Reviewer Agent kiểm định độc lập)*
- **Môi trường Docker-first:**
  - Container `app`: `node:22-alpine`, `pnpm@10.11.0`, Next.js `16.5.3` (`localhost:3000` & production `next build`), múi giờ runtime container mặc định `UTC` (`Intl.DateTimeFormat().resolvedOptions().timeZone === "UTC"`), Chromium `159.0.8154.58` (`/usr/bin/chromium`, `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`).
  - Container `mysql`: `mysql:8.4` (`TZ=UTC`, `--default-time-zone=+00:00`, `utf8mb4_0900_ai_ci`), dữ liệu quy tắc lịch active: `v2026.2` (`verifiedSolarRange: 1901–2100`, `FR-07` `verified` theo Gate `C12`/`Q01`).
- **Tệp test, code & tài liệu tham chiếu:**
  - [apps/web/tests/e2e/clock-cache.spec.ts](../../../apps/web/tests/e2e/clock-cache.spec.ts) *(mới — E2E Playwright `TC-001`, `TC-021`, Fixed Dates, Cache-Control Matrix, `POST /api/internal/revalidate`)*
  - [apps/web/tests/clock-cache-rollover.test.ts](../../../apps/web/tests/clock-cache-rollover.test.ts) *(mới — 3 independent rollover fixtures từ `grid-year-clock.json` + regression tests cho `Cache-Control` qua nửa đêm VN)*
  - [apps/web/tests/db-repository.integration.test.ts](../../../apps/web/tests/db-repository.integration.test.ts) *(bổ sung `T-DB-08` — diễn tập publish/rollback `v2026.2 ↔ v2026.1` + `invalidateSnapshotCache()` không trộn rule version)*
  - [packages/calendar-engine/tests/fixtures/grid-year-clock.json](../../../packages/calendar-engine/tests/fixtures/grid-year-clock.json) *(nguồn fixture độc lập: `FIX-CLOCK-ROLLOVER-BEFORE`, `FIX-CLOCK-ROLLOVER-AFTER`, `FIX-CLOCK-ROLLOVER-NEWYEAR`)*
  - [docs/04-testing-and-release.md](../../04-testing-and-release.md) · [docs/design/render-cache.md](../../design/render-cache.md) (`S13`)

---

## 1. Kết quả Ma trận `5` Viewports × `4` Browser Timezones × `3` Server Timezones

### 1.1 Playwright E2E Docker-first (`5` Viewports × `4` Browser Timezones)

Playwright (`@playwright/test` `1.52.0`) chạy thật trong container `app` (`TZ=UTC`) trên đủ **5 viewport**:

| Project | Viewport | Ngữ cảnh | `clock-cache.spec.ts` (`Q04`) | Trọn bộ `pnpm test:e2e` |
|---|---|---|---|---|
| `desktop-1440` | `1440×900` | Desktop Chrome | `5/5` passed (`TC-001`, `TC-021` ×2, Fixed Dates, Cache/Revalidate) | `22/22` passed |
| `desktop-1024` | `1024×768` | Desktop Chrome | `5/5` passed | `22/22` passed |
| `tablet-768` | `768×1024` | Desktop Chrome | `5/5` passed | `22/22` passed |
| `mobile-390` | `390×844` | Mobile (`isMobile: true`, `hasTouch: true`) | `5/5` passed | `22/22` passed |
| `mobile-360` | `360×800` | Mobile (`isMobile: true`, `hasTouch: true`) | `5/5` passed | `22/22` passed |

- **Tổng kết riêng `Q04` (`clock-cache.spec.ts`):** **`25/25` E2E tests passed** (`0` failed, `0` skipped, `0` flaky).
- **Tổng kết hồi quy toàn bộ E2E (`pnpm test:e2e`):** **`110/110` E2E tests passed** (`foundation` + `navigation` + `converter-holidays` + `clock-cache`).

### 1.2 Kiểm chứng Bất biến Server Timezone (`3` Server TZs)

Chạy lại trọn bộ 4 tệp unit/integration về Clock, Rollover, Caching & `CalendarService` (`clock-route-parser.test.ts`, `clock-cache-rollover.test.ts`, `seo-caching.test.tsx`, `calendar-service.test.ts` — tổng **`38` tests**) dưới cả **3** giá trị `TZ` tiến trình Node.js trong container `app`:

| Server `process.env.TZ` | Kết quả Vitest (`4` files) | Khớp 3 Fixtures Độc lập (`BEFORE`/`AFTER`/`NEWYEAR`) |
|---|---|---|
| `TZ=UTC` | **`38/38` passed** | **100% PASS** (`2026-12-17` / `2026-12-18` / `2027-01-01`) |
| `TZ=Asia/Ho_Chi_Minh` | **`38/38` passed** | **100% PASS** (`2026-12-17` / `2026-12-18` / `2027-01-01`) |
| `TZ=America/Los_Angeles` | **`38/38` passed** | **100% PASS** (`2026-12-17` / `2026-12-18` / `2027-01-01`) |

---

## 2. Đối chiếu Chi tiết `TC-001`, `TC-021`, Fixed Dates & Independent Fixtures

| Nhóm Kiểm thử | Phạm vi Đã Kiểm chứng Thực tế | Kết quả |
|---|---|---|
| **`TC-001` (4 Browser TZs vs Server `TZ=UTC` + Zero Hydration)** | Mở đồng thời `/` và gọi `GET /api/v1/calendar/today` trên **4 browser context**: `Asia/Ho_Chi_Minh`, `UTC`, `America/Los_Angeles`, `Asia/Tokyo` (khi server container chạy `TZ=UTC`). Cả 4 context render **cùng 1 ngày dương & âm lịch Việt Nam**, khớp 100% với `/api/v1/calendar/today`, cùng `rulesVersion` (`v2026.2`), `0` lỗi hydration, `0` `console.error`, `0` `pageerror`, `0` overflow ngang trên đủ 5 viewports. | **PASS** (`5/5` viewports × `4` TZs) |
| **`TC-021` (Midnight Rollover `23:59:50 VN → 00:00:05 VN` — Happy Path)** | Dùng Playwright `page.clock.install({ time: nextVnMidnightUtcMs - 10_000 })` trong `America/Los_Angeles` & `UTC`: (1) Trước `00:00:00 VN` (kể cả khi `focus`/`visibilitychange` lúc `23:59:55 VN`): `0` request `/api/v1/calendar/today`, giữ nguyên ngày cũ; (2) Sau `00:00:00 VN` (`+5s`, vượt `1.5s + max 2s jitter`): `HomeMidnightSync` tự gọi `/api/v1/calendar/today` với `cache: "no-store"`; (3) Khi `/today` trả ngày mới (`tomorrowSolar`), kích hoạt `router.refresh()` (ghi nhận request `RSC: 1` tới `/` trả `200`), `0` lỗi runtime/hydration. | **PASS** (`5/5` viewports × `2` non-VN TZs) |
| **`TC-021` (Fault Tolerance: `503` / `same-day` Skew + Bounded Retry + `online` Recovery)** | Khi `/api/v1/calendar/today` trả `503` (lần 1, 3, 4) và trả cùng ngày `same-day` (lần 2, mô phỏng lệch đồng hồ): `HomeMidnightSync` **không xóa trắng dữ liệu đang xem**, thực hiện đúng 3 lần auto-retry (`+15s`, `+30s`, `+60s`, tổng 4 request) rồi dừng hẳn (kiểm chứng thêm `+120s` không phát sinh request mới — chống vòng lặp vô hạn); khi có sự kiện `online` và `/today` trả ngày mới, lập tức thử lại với `cache: "no-store"` và kích hoạt `router.refresh()` thành công. | **PASS** (`5/5` viewports) |
| **3 Independent Rollover Fixtures (`grid-year-clock.json`)** | Nạp trực tiếp từ [grid-year-clock.json](../../../packages/calendar-engine/tests/fixtures/grid-year-clock.json) (không sửa fixture, không self-oracle): `FIX-CLOCK-ROLLOVER-BEFORE` (`2026-12-17T16:59:50Z → 2026-12-17`, `safeEdgeTtl = 8s`), `FIX-CLOCK-ROLLOVER-AFTER` (`2026-12-17T17:00:05Z → 2026-12-18`, `s-maxage = 300s`), `FIX-CLOCK-ROLLOVER-NEWYEAR` (`2026-12-31T17:00:00Z → 2027-01-01`, `00:00:00+07:00`), đối chiếu cả Vitest (3 server TZ) và API `/api/v1/calendar/days/{iso}` trong Playwright. | **PASS** |
| **Fixed Dates Invariance** | Mở `/lich-ngay/2026-02-17`, `/lich-thang/2026/02`, `/lich-nam/2026` ở cả `America/Los_Angeles` & `Asia/Ho_Chi_Minh`, đẩy đồng hồ qua nửa đêm VN (`+20s`) và `reload()`: URL và ngày lịch cố định giữ nguyên 100%, không tự nhảy sang Hôm nay, `0` hydration error, `0` tràn ngang. | **PASS** (`5/5` viewports × `2` TZs) |

---

## 3. Bảng Đo Thực tế HTTP `Cache-Control`, `X-Robots-Tag` & `X-Request-Id` (`S13` / `W14`)

Đo trực tiếp trên container `app` lúc `2026-12-23T15:51:22Z` (`22:51:22+07:00`, `APP_ENV=local`, `ALLOW_INDEXING=false`, `activeVersion=v2026.2`):

| Route / Endpoint | HTTP | `Cache-Control` (Đo thực tế) | `X-Robots-Tag` | `X-Request-Id` | Đánh giá `S13` §6.3 |
|---|---:|---|---|---|---|
| `/` | `200` | `no-store` *(prod `force-dynamic`: `private, no-cache, no-store, max-age=0, must-revalidate`)* | `noindex, nofollow` | — | **Đạt** (không stale qua nửa đêm) |
| `/lich-ngay/2026-02-17` | `200` | `no-store` | `noindex, nofollow` | — | **Đạt** |
| `/lich-thang/2026/02` | `200` | `no-store` | `noindex, nofollow` | — | **Đạt** |
| `/lich-nam/2026` | `200` | `no-store` | `noindex, nofollow` | — | **Đạt** |
| `/ngay-le/2026` | `200` | `no-store` | `noindex, nofollow` | — | **Đạt** |
| `/api/v1/calendar/today` | `200` | `public, max-age=0, s-maxage=300, must-revalidate` *(tại `23:59:40 VN` → `s-maxage=18`; `<= 5s` → `no-store, must-revalidate`)* | `noindex, nofollow` | `req-<uuid>` | **Đạt** (`s-maxage <= safeEdgeTtl`) |
| `/api/v1/calendar/days/2026-02-17` *(quá khứ)* | `200` | `public, max-age=300, s-maxage=3600, stale-while-revalidate=60` | `noindex, nofollow` | `req-<uuid>` | **Đạt** |
| `/api/v1/calendar/days/2027-01-01` *(tương lai)* | `200` | `public, max-age=60, s-maxage=3600, must-revalidate` *(sát nửa đêm VN `23:59:40` → `max-age=18, s-maxage=18`)* | `noindex, nofollow` | `req-<uuid>` | **Đạt** |
| `/api/v1/calendar/months/2026/02` *(quá khứ)* | `200` | `public, max-age=300, s-maxage=3600, stale-while-revalidate=60` | `noindex, nofollow` | `req-<uuid>` | **Đạt** |
| `/api/v1/calendar/month?year=2027&month=1` *(tương lai)* | `200` | `public, max-age=60, s-maxage=3600, must-revalidate` *(sau sửa bug: tại `23:59:40 VN` → `max-age=18, s-maxage=18`)* | `noindex, nofollow` | `req-<uuid>` | **Đạt** *(đã sửa bug #1)* |
| `/api/v1/calendar/years/2025` *(quá khứ)* | `200` | `public, max-age=300, s-maxage=3600, stale-while-revalidate=60` | `noindex, nofollow` | `req-<uuid>` | **Đạt** |
| `/api/v1/calendar/years/2027` *(tương lai)* | `200` | `public, max-age=60, s-maxage=3600, must-revalidate` *(sau sửa bug: không còn nhận `s-maxage=3600` cố định xuyên giao thừa)* | `noindex, nofollow` | `req-<uuid>` | **Đạt** *(đã sửa bug #2)* |
| `/api/v1/calendar/holidays/2025` *(quá khứ)* | `200` | `public, max-age=300, s-maxage=3600, stale-while-revalidate=60` | `noindex, nofollow` | `req-<uuid>` | **Đạt** |
| `/api/v1/calendar/holidays/2027` *(tương lai)* | `200` | `public, max-age=60, s-maxage=3600, must-revalidate` *(sau sửa bug: đồng bộ `S13` §6.3)* | `noindex, nofollow` | `req-<uuid>` | **Đạt** *(đã sửa bug #2)* |
| `/api/v1/calendar/meta` | `200` | `public, max-age=300, s-maxage=3600, stale-while-revalidate=60` | `noindex, nofollow` | `req-<uuid>` | **Đạt** |
| `/healthz` | `200` | `no-store` | `noindex, nofollow` | — | **Đạt** |

- **Warm vs Cold Consistency:** Gọi liên tiếp cold & warm trên 5 SSR routes + 3 historical API routes + `/api/v1/calendar/today`: `meta.rulesVersion` (`v2026.2`) đồng nhất 100% giữa SSR HTML và JSON API.

---

## 4. Kết quả Kiểm thử Rule-Version Deployment & Cache Invalidation

1. **Endpoint `POST /api/internal/revalidate` (Playwright E2E — read-only với DB, an toàn chạy song song):**
   - Thiếu token → `401 UNAUTHORIZED`, `Cache-Control: no-store, must-revalidate`, `X-Robots-Tag: noindex, nofollow`.
   - Sai Bearer token → `401 UNAUTHORIZED`, `Cache-Control: no-store, must-revalidate`, `X-Robots-Tag: noindex, nofollow`.
   - Đúng `Authorization: Bearer <token>` và `x-revalidate-token: <token>` → `200`, `{ ok: true, invalidatedAt }`, `Cache-Control: no-store, must-revalidate`, `X-Robots-Tag: noindex, nofollow`.
   - Kiểm tra hậu điều kiện `/healthz` và `/api/v1/calendar/meta` sau revalidation giữ nguyên `status: "ok"`, `rulesVersion: "v2026.2"`.
2. **Diễn tập Publish/Rollback `v2026.2 ↔ v2026.1` + `invalidateSnapshotCache()` trên MySQL 8.4 thật (`T-DB-08` trong `db-repository.integration.test.ts`):**
   - Warm `CalendarService` (dùng `PrismaMySqlRuleRepository` với tài khoản read-only `lichviet_ro`, `snapshotProbeTtlMs = 30s`) ở `v2026.2` (`canChi: verified`).
   - Chuyển nguyên tử `active_rule_version` trong MySQL sang `v2026.1` (`publishCalendarVersion`): trong cửa sổ probe `< 30s` trước khi invalidate, service vẫn phục vụ đồng nhất `v2026.2` (không trộn rule).
   - Gọi `service.invalidateSnapshotCache()` (cơ chế gọi trực tiếp từ `POST /api/internal/revalidate`): request kế tiếp chuyển **tức thì** sang `v2026.1` đồng nhất 100% trên `meta.rulesVersion`, `today.dayInfo.rulesVersion`, `monthGrid.rulesVersion`, `upcomingHolidays[].rulesVersion` (`canChi`/`solarTerm`/`auspiciousHours` đều `unavailable`, **0 trộn version**).
   - Thực hiện `rollbackCalendarVersion` về `v2026.2` + `service.invalidateSnapshotCache()`: request kế tiếp khôi phục tức thì về `v2026.2` (`canChi: verified`, **0 trộn version**).
   - Khối `finally` đảm bảo DB luôn sạch ở `v2026.2`, và `/healthz` cuối phiên trả `{"status":"ok","rulesVersion":"v2026.2"}`.

---

## 5. Lỗi Phát hiện & Đã Khắc phục Trong `Q04`

| Mã lỗi | Mức độ | Mô tả Root Cause Phát hiện | Cách Khắc phục & Regression Test |
|---|---|---|---|
| **BUG-Q04-01** | `Major` | Tại [apps/web/src/app/api/v1/calendar/month/route.ts](../../../apps/web/src/app/api/v1/calendar/month/route.ts), hàm `buildMonthCacheControl` tự cài đặt lại header cứng `max-age=60` mà không giới hạn theo `Math.min(60, safeEdgeTtl)` — khiến trình duyệt có thể cache tháng hiện tại/tương lai vượt qua `00:00:00 VN` trong `60s` cuối ngày (vd: lúc `23:59:40 VN`, `safeEdgeTtl = 18s` nhưng `max-age=60`). | Chuẩn hóa gọi trực tiếp `buildDateDependentCacheControl(isPastMonth, now, 3600)`; thêm regression test trong [clock-cache-rollover.test.ts](../../../apps/web/tests/clock-cache-rollover.test.ts) xác nhận `max-age=18, s-maxage=18` lúc `23:59:40 VN` và `no-store, must-revalidate` lúc `23:59:56 VN`. |
| **BUG-Q04-02** | `Major` | Tại [apps/web/src/app/api/v1/calendar/years/[year]/route.ts](../../../apps/web/src/app/api/v1/calendar/years/%5Byear%5D/route.ts) và [apps/web/src/app/api/v1/calendar/holidays/[year]/route.ts](../../../apps/web/src/app/api/v1/calendar/holidays/%5Byear%5D/route.ts), điều kiện `year !== vnToday.year` xem cả **năm tương lai** (`year > vnToday.year`) là dữ liệu quá khứ (`max-age=300, s-maxage=3600`), sai với `S13` §6.3 và có nguy cơ giữ cache xuyên qua giao thừa `31/12 23:59 VN → 01/01 00:00 VN` (khi năm mới chuyển sang `isCurrentYear`). | Sửa điều kiện thành `year < vnToday.year` (đồng bộ với `days/[date]` và `months/[year]/[month]`); thêm regression test đêm giao thừa `2026-12-31 23:59:40 VN` cho năm `2027` trong [clock-cache-rollover.test.ts](../../../apps/web/tests/clock-cache-rollover.test.ts) và E2E check trong [clock-cache.spec.ts](../../../apps/web/tests/e2e/clock-cache.spec.ts). |
| **FLAKE-Q03-01** *(Test stability)* | `Minor` | Trong lúc chạy toàn bộ `pnpm test:e2e` song song (`110` tests / `2` workers), dòng `expect(await page.locator("[data-holiday-variant='monthly-observance']").count()).toBeGreaterThan(0)` ở [converter-holidays.spec.ts](../../../apps/web/tests/e2e/converter-holidays.spec.ts) đôi lúc chạy trước 1 tick khi React commit state sau `monthlyApiPromise`. | Thêm `await expect(page.locator("[data-holiday-variant='monthly-observance']").first()).toBeVisible()` trước `.count()` (tăng độ chắc chắn assertion, không hạ tiêu chí); trọn bộ `110/110` E2E pass 100%. |

---

## 6. Tổng hợp Lệnh Kiểm tra Thực tế Trong Docker

| Lệnh kiểm tra | Phạm vi | Kết quả |
|---|---|---|
| `sg docker -c "for tz in UTC Asia/Ho_Chi_Minh America/Los_Angeles; do docker compose exec -T -e TZ=$tz app pnpm --filter @lich-viet/web exec vitest run tests/clock-route-parser.test.ts tests/clock-cache-rollover.test.ts tests/seo-caching.test.tsx tests/calendar-service.test.ts; done"` | Server TZ invariance (3 múi giờ × 4 files × 38 tests + 3 independent rollover fixtures + regression Cache-Control) | **`38/38` × `3` TZ passed** (Exit `0`) |
| `sg docker -c "docker compose exec -T app pnpm --filter @lich-viet/web exec playwright test tests/e2e/clock-cache.spec.ts"` | Riêng `Q04` trên 5 viewports (`desktop-1440`, `desktop-1024`, `tablet-768`, `mobile-390`, `mobile-360`) | **`25/25` passed** (Exit `0`) |
| `sg docker -c "docker compose exec -T app pnpm test:e2e"` | Trọn bộ hồi quy E2E (`foundation` + `navigation` + `converter-holidays` + `clock-cache` × 5 viewports) | **`110/110` passed** (Exit `0`) |
| `sg docker -c "docker compose exec -T -e NODE_ENV=production app pnpm check"` | `eslint .` + `prettier --check .` + `pnpm -r typecheck` + `pnpm -r test:coverage` (`engine`: `18` files / `336` tests, `99.7%` lines / `99.63%` branches; `web`: `21` files / `226` tests) + `next build` (`NODE_ENV=production`) | **PASS** (Exit `0`) |
| `sg docker -c "docker compose exec -T app pnpm --filter @lich-viet/web test:db"` | Integration tests MySQL 8.4 + Prisma 7 (`T-DB-01`..`T-DB-08`, gồm diễn tập `v2026.2 ↔ v2026.1` + `invalidateSnapshotCache()`) | **`8/8` passed** (Exit `0`) |
| `sg docker -c "docker compose exec -T app pnpm calendar:validate"` | Kiểm định 5 JSON Schema Draft 2020-12 + SHA-256 `manifest.json` (`v2026.1`, `v2026.2`) | **PASS** (Exit `0`) |
| Kiểm tra `/healthz` hậu phiên | Xác minh `status: "ok"`, `checks: { engine: "up", repository: "up" }`, `rulesVersion: "v2026.2"` | **HTTP `200` OK** |
