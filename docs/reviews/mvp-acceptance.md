# Hồ sơ Nghiệm thu QA MVP (`Q09` — Gate 5) — Lịch Việt

- **Task ID:** `Q09` — Sửa lỗi, regression và nghiệm thu MVP *(Exit Gate Phase Q — Mandatory Project Owner Gate)*
- **Ngày lập:** `2026-12-24`
- **Trạng thái hiện tại:** **`IN_REVIEW` — Đã đạt Reviewer Agent (`fa3bbf73`) `APPROVED` kỹ thuật; chờ Chủ dự án phê duyệt Gate `Q09`** *(tuyệt đối chưa chuyển `DONE`, chưa sang `R01`)*
- **Phạm vi nghiệm thu:** Toàn bộ sản phẩm MVP (`P0` + `P0*` `FR-07` đã kích hoạt trên `v2026.2`, `verifiedSolarRange: 1901–2100`, Next.js `16.5.3` + TypeScript strict + Pure TS Calendar Engine + MySQL `8.4` / Prisma `7.10.1` `DATA-REF` 7 bảng, Docker-first).
- **Tài liệu chuẩn đối chiếu:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2) · [04-testing-and-release.md](../04-testing-and-release.md) (§4 *Gate 5 — MVP QA Acceptance* & §5 *Evidence Standards `EV-*`*)
  - [traceability.md](../test/traceability.md) · [design-gate.md](./design-gate.md) · [engine-review.md](./engine-review.md)
  - [decision-log.md](../project/decision-log.md) · [task-log.md](../project/task-log.md) · [operations.md](../operations.md)
  - [bug-log.md](../test/reports/bug-log.md)

---

## 1. Tóm tắt Gate 5 (`Q09`) & Trạng thái 8 Task Tiền đề Phase Q (`Q01`–`Q08`)

Toàn bộ **`8/8` task kiểm thử Phase Q (`Q01`–`Q08`)** đã hoàn tất, qua kiểm định độc lập `APPROVED` bởi Reviewer Agent và đạt trạng thái `DONE`:

| Task ID | Tiêu đề | Trạng thái | Reviewer Agent | Báo cáo & Bộ Test Chính |
|---|---|---|---|---|
| **`Q01`** | QA độc lập Calendar Engine và provenance | **`DONE`** | `c3053be9` (`APPROVED`) | [engine-qa.md](../test/reports/engine-qa.md) · [qa-regression-q01.json](../../packages/calendar-engine/tests/fixtures/qa-regression-q01.json) |
| **`Q02`** | Viết/chạy integration và E2E cho navigation | **`DONE`** | `44e43028` (`APPROVED`) | [navigation-e2e.md](../test/reports/navigation-e2e.md) · [navigation.spec.ts](../../apps/web/tests/e2e/navigation.spec.ts) |
| **`Q03`** | Viết/chạy E2E đổi ngày và ngày lễ | **`DONE`** | `4b3bbeb7` (`APPROVED`) | [converter-holidays-e2e.md](../test/reports/converter-holidays-e2e.md) · [converter-holidays.spec.ts](../../apps/web/tests/e2e/converter-holidays.spec.ts) |
| **`Q04`** | Kiểm thử timezone và cache rollover | **`DONE`** | `dd72bf4a` (`APPROVED`) | [clock-cache-qa.md](../test/reports/clock-cache-qa.md) · [clock-cache.spec.ts](../../apps/web/tests/e2e/clock-cache.spec.ts) |
| **`Q05`** | Visual QA mọi màn hình responsive | **`DONE`** | `72e98055` (`APPROVED`) | [visual-qa.md](../test/reports/visual-qa.md) · [visual-responsive.spec.ts](../../apps/web/tests/e2e/visual-responsive.spec.ts) · [screenshots/](../test/screenshots/) (`35` ảnh) |
| **`Q06`** | Accessibility QA (WCAG 2.2 AA & Keyboard/Zoom) | **`DONE`** | `9a5cc367` (`APPROVED`) | [a11y.md](../test/reports/a11y.md) · [a11y.spec.ts](../../apps/web/tests/e2e/a11y.spec.ts) |
| **`Q07`** | SEO và hiệu năng QA | **`DONE`** | `d0a692f9` (`APPROVED`) | [seo-performance.md](../test/reports/seo-performance.md) · [seo-performance.spec.ts](../../apps/web/tests/e2e/seo-performance.spec.ts) |
| **`Q08`** | Security/privacy QA và error test | **`DONE`** | `6640e61d` (`APPROVED`) | [security.md](../test/reports/security.md) · [security-privacy.spec.ts](../../apps/web/tests/e2e/security-privacy.spec.ts) |
| **`Q09`** | Sửa lỗi, regression và nghiệm thu MVP | **`IN_REVIEW`** | `fa3bbf73` (`APPROVED` kỹ thuật) | [mvp-acceptance.md](./mvp-acceptance.md) · [bug-log.md](../test/reports/bug-log.md) |

- **Tổng hợp Triage Defects ([bug-log.md](../test/reports/bug-log.md)):**
  - `12/12` defects phát hiện trong `Q01`–`Q08` (`1` Critical `DEF-Q08-01`, `5` Major `BUG-Q04-01`/`BUG-Q04-02`/`DEF-Q05-01`/`DEF-Q05-02`/`DEF-Q08-02`, `6` Minor `Q02-ENV-01`/`FLAKE-Q03-01`/`DEF-Q05-03..05`/`DEF-Q07-01`) **đều đã được sửa tận gốc và bảo vệ bằng regression tests**.
  - **`0` Blocker, `0` Critical, `0` Major, `0` Minor còn mở.**

---

## 2. Tổng hợp Bằng chứng Kiểm thử Đạt Chuẩn `EV-*` (`04-testing-and-release.md` §7.1)

| Mã Evidence | Loại Bằng chứng | Kết quả Chạy Thật Mới Nhất tại `Q09` (Docker `app` + `mysql:8.4`) | Liên kết Hồ sơ / Mã nguồn |
|---|---|---|---|
| **`EV-CI`** | Lint, Format, Typecheck, Boundary Rules & Standalone Production Build | `NODE_ENV=production pnpm check` **Exit `0`**: `eslint .` (`0` lỗi trên 4 nhóm boundary [eslint.config.mjs](../../eslint.config.mjs)), `prettier --check .` pass, `pnpm -r typecheck` (`0` lỗi), `prisma generate && NODE_ENV=production next build` standalone pass; `pnpm calendar:validate` **Exit `0`** (`v2026.1` & `v2026.2`). | [commands.md](../project/commands.md) · [apps/web/data/calendar/manifest.json](../../apps/web/data/calendar/manifest.json) |
| **`EV-COV`** | Coverage Calendar Engine (`NFR-08 >= 95%`) & Web Unit/Integration | `@lich-viet/calendar-engine`: **`18/18` files, `336/336` tests PASS**, **`99.70%` Stmts / `99.63%` Branches / `100.00%` Functions / `99.70%` Lines**; `@lich-viet/web`: **`21/21` files, `230/230` tests PASS** (`75.28%` Stmts / `80.46%` Branches). | [engine-review.md](./engine-review.md) · [engine-qa.md](../test/reports/engine-qa.md) |
| **`EV-FIX`** | Đối chiếu Độc lập 3 Lớp & Regression Fixtures (`No Self-Oracle`) | `8/8` fixture files `C03` (`249` cases, SHA-256 nguyên vẹn), `2,474` Sóc NASA, song ánh `73,049/73,049` ngày (`1901–2100`), `4,800/4,800` Tiết khí, `200` năm Can Chi HKO, `13` segments `H1` + `32` ca `Q01` (`13` nguồn) **PASS 100%** dưới `TZ=UTC`, `TZ=Asia/Ho_Chi_Minh` và `TZ=America/Los_Angeles`. | [fixtures/manifest.json](../../packages/calendar-engine/tests/fixtures/manifest.json) · [qa-regression-q01.json](../../packages/calendar-engine/tests/fixtures/qa-regression-q01.json) · [engine-qa.md](../test/reports/engine-qa.md) |
| **`EV-DB`** | MySQL `8.4` + Prisma `7` Integration (`T-DB-01`..`T-DB-08`) | `pnpm --filter @lich-viet/web test:db`: **`8/8` tests PASS** (`9.42s`) — đúng `7` bảng `DATA-REF` (`0` bảng `P1`/`P2`), `CHECK` `3819` (`month=13`), `lichviet_ro` `1142` write denied, `100%` parity `File ↔ MySQL`, backup/restore drill `lich_viet_restore_test`, atomic publish/rollback `v2026.2 ↔ v2026.1`. | [db-repository.integration.test.ts](../../apps/web/tests/db-repository.integration.test.ts) |
| **`EV-API`** | OpenAPI `3.0.3` (`10` paths, `41` schemas), SSR↔API Parity, Midnight Rollover & `/healthz` | `12/12` `CT-API` pass: validate chặt (`422` + `error.fields`, `422 INVALID_QUERY_PARAM` cho param lặp & thiếu `isLeapMonth`), `s-maxage <= safeEdgeTtl` qua `00:00 VN`, `429 RATE_LIMITED`, `/healthz` `200 ok`/`200 degraded` (LKG `15m`)/`503`. | [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml) · [clock-cache-qa.md](../test/reports/clock-cache-qa.md) · [security.md](../test/reports/security.md) |
| **`EV-E2E`** | Full Playwright E2E Regression (`8` specs × `5` viewports = `245` tests) | `pnpm test:e2e` **Exit `0`**: **`206 passed, 39 skipped, 0 failed`** (`10.1m`) — `foundation`: `10/10`, `navigation`: `50/50`, `converter-holidays`: `25/25`, `clock-cache`: `25/25`, `visual-responsive`: `39 passed / 6 skipped`, `a11y`: `32 passed / 3 skipped`, `seo-performance`: `16 passed / 4 skipped`, `security-privacy`: `9 passed / 26 skipped` *(39 skips đều có chủ đích theo scope viewport/port standalone, `0` lỗi)*. | [foundation.spec.ts](../../apps/web/tests/e2e/foundation.spec.ts) · [navigation.spec.ts](../../apps/web/tests/e2e/navigation.spec.ts) · [converter-holidays.spec.ts](../../apps/web/tests/e2e/converter-holidays.spec.ts) · [clock-cache.spec.ts](../../apps/web/tests/e2e/clock-cache.spec.ts) |
| **`EV-VIS`** | Visual Responsive (`360/390/768/1024/1440px` + `200%` Zoom) | `visual-responsive.spec.ts` **PASS** (`39 passed, 6 skipped, 0 failed`), `35` screenshots nghiệm thu khớp `18` mockup `U13`, `0` horizontal overflow, `0` clipping/overlap, `0` ngoại lệ `T7` đỏ, sửa trọn `5/5` defects `DEF-Q05-01..05`. | [visual-qa.md](../test/reports/visual-qa.md) · [screenshots/](../test/screenshots/) · [visual-responsive.spec.ts](../../apps/web/tests/e2e/visual-responsive.spec.ts) |
| **`EV-A11Y`** | WCAG `2.2 AA` (`@axe-core/playwright`), Keyboard-Only, Screen Reader & Zoom | `a11y.spec.ts` **PASS** (`32 passed, 3 skipped, 0 failed`): `0` lỗi axe `Critical`/`Serious`/`Moderate`/`Minor`, keyboard walkthrough + roving tabindex `SCR-03` + `12` tab stop `SCR-04` + focus trap/restore Drawer + touch `>= 44px` + `200%` zoom + `reduced-motion`. | [a11y.md](../test/reports/a11y.md) · [a11y.spec.ts](../../apps/web/tests/e2e/a11y.spec.ts) |
| **`EV-SEO`** | SEO 6 Tầng, Non-JS SSR, `robots.txt`, Sitemap Index & Redirects | `seo-performance.spec.ts` **PASS** (`16 passed, 4 skipped, 0 failed`): `ALLOW_INDEXING=false` & `true`, `109/109` URL sitemap chọn lọc `200 OK`, `0` thin pages `73k` ngày, `307`/`308` relative, Host Header Injection block, sửa `DEF-Q07-01` (`Disallow: /*?*`). | [seo-performance.md](../test/reports/seo-performance.md) · [seo-performance.spec.ts](../../apps/web/tests/e2e/seo-performance.spec.ts) |
| **`EV-PERF`** | Performance Baseline (Standalone Production Build) & CWV Lab | Warm TTFB SSR **`9.18–23.10 ms`** (p95 `<= 34.25 ms`), API **`2.20–4.10 ms`**, `LCP` `152–1,108 ms`, `CLS` `0–0.065`, `TBT` `15 ms`, click-to-paint `29.6–39.2 ms`, `0` external font/tracker requests. *(Lighthouse CLI score có Waiver chạy tại Staging `R02`/`R03`.)* | [seo-performance.md](../test/reports/seo-performance.md) |
| **`EV-SEC`** | Security Fuzzing, CSP/Headers, Rate Limit, Privacy, Redaction & Non-root Docker | `security-privacy.spec.ts` **PASS** (`9 passed, 26 skipped, 0 failed`) + `18/18` unit resilience tests: `503` outage sạch (`0` DSN/stack leak), `429` LRU rate limit, XSS/SQLi/Host Injection block, `0` cookies/`localStorage`/3rd-party requests, `0` client chunk leaks, `0` `.env` trong Git, `runner` UID `1001`, audit `3` advisories `high` an toàn runtime. | [security.md](../test/reports/security.md) · [operations.md](../operations.md) · [security-privacy.spec.ts](../../apps/web/tests/e2e/security-privacy.spec.ts) |
| **`EV-UAT`** | Bug Triage & Hồ sơ Nghiệm thu Gate `Q09` | Hoàn tất `bug-log.md` (`12/12` defects closed) và `mvp-acceptance.md`; trình Reviewer Agent & Chủ dự án duyệt trước `R01`–`R05`. | [bug-log.md](../test/reports/bug-log.md) · [mvp-acceptance.md](./mvp-acceptance.md) |

---

## 3. Ma trận Truy vết Nghiệm thu Hoàn chỉnh (`FR` / `AC` / `NFR` / `TC` / `SEC` / `NEG-SCOPE`)

### 3.1 Functional Requirements (`FR-01`–`FR-07`, `FR-12` Light Mode, Support §3.9) & Acceptance Criteria (`AC-01`–`AC-07`, `AC-12`)

| Yêu cầu / AC | Phạm vi | Báo cáo & Bộ Test Xác minh | Kết quả Thực tế |
|---|---|---|---|
| **`FR-01`** (`AC-01.1`–`AC-01.4`) — Trang chủ Hôm nay (`/`) | `P0` | [navigation-e2e.md](../test/reports/navigation-e2e.md), [clock-cache-qa.md](../test/reports/clock-cache-qa.md) (`TC-001`, `TC-002`, `TC-004`, `TC-013`, `TC-017`, `TC-021`) | **`PASS`** (`4/4` sub-AC đạt 100%, đồng nhất 4 browser TZs & 3 server TZs, rollover qua `00:00 VN`) |
| **`FR-02`** (`AC-02.1`–`AC-02.5`) — Lịch ngày (`/lich-ngay/YYYY-MM-DD`) | `P0` | [engine-qa.md](../test/reports/engine-qa.md), [navigation-e2e.md](../test/reports/navigation-e2e.md), [converter-holidays-e2e.md](../test/reports/converter-holidays-e2e.md) (`TC-002`–`004`, `TC-012`, `TC-013`, `TC-021`) | **`PASS`** (`5/5` sub-AC đạt 100%, `404` chuẩn không silent normalize, biên `1901`/`2100` disabled) |
| **`FR-03`** (`AC-03.1`–`AC-03.4`) — Lịch tháng (`/lich-thang/YYYY/MM`) | `P0` | [navigation-e2e.md](../test/reports/navigation-e2e.md), [visual-qa.md](../test/reports/visual-qa.md), [a11y.md](../test/reports/a11y.md) (`TC-005`, `TC-006`, `TC-014`–`018`, `TC-022`) | **`PASS`** (`4/4` sub-AC đạt 100%, 7 cột × 6 hàng `42` ô, `T7` không đỏ, roving tabindex, `0` overflow `360px`) |
| **`FR-04`** (`AC-04.1`–`AC-04.3`) — Lịch năm (`/lich-nam/YYYY`) | `P0` | [navigation-e2e.md](../test/reports/navigation-e2e.md), [visual-qa.md](../test/reports/visual-qa.md), [a11y.md](../test/reports/a11y.md) (`TC-007`, `TC-013`–`018`) | **`PASS`** (`3/3` sub-AC đạt 100%, `12` tháng, `12` tab stop, `1`/`2`/`3`/`4` cột chuẩn sau `DEF-Q05-01`, `0` N+1) |
| **`FR-05`** (`AC-05.1`–`AC-05.4`) — Đổi ngày âm–dương (`/doi-ngay-am-duong`) | `P0` | [engine-qa.md](../test/reports/engine-qa.md), [converter-holidays-e2e.md](../test/reports/converter-holidays-e2e.md), [a11y.md](../test/reports/a11y.md) (`TC-008`–`010`, `TC-014`, `TC-020`) | **`PASS`** (`4/4` sub-AC đạt 100%, `isLeapMonth` thực tế không có `month=13`, `422` focus & xóa stale result) |
| **`FR-06`** (`AC-06.1`–`AC-06.3`) — Ngày lễ (`/ngay-le`, `/ngay-le/YYYY`) | `P0` | [engine-qa.md](../test/reports/engine-qa.md), [converter-holidays-e2e.md](../test/reports/converter-holidays-e2e.md), [visual-qa.md](../test/reports/visual-qa.md) (`TC-011`, `TC-013`, `T-DB-02`, `T-DB-05`) | **`PASS`** (`3/3` sub-AC đạt 100%, `9441/TB-BNV`, `22/08/2026` `annotate-swap`, `2030` banner, Giỗ Tổ `2007+`, `0` draft) |
| **`FR-07`** (`AC-07.1`–`AC-07.3`) — Can Chi, Tiết khí, Giờ Hoàng đạo | `P0*` | [engine-qa.md](../test/reports/engine-qa.md), [converter-holidays-e2e.md](../test/reports/converter-holidays-e2e.md), [engine-review.md](./engine-review.md) (`TC-002`, `TC-012`) | **`PASS`** (`3/3` sub-AC đạt 100%, `v2026.2` bật cả 3 thành phần sau Gate `C07`–`C09`/`C12`; nhánh `v2026.1` `unavailable` pass cô lập `TC-012`) |
| **`FR-12`** (`AC-12.1`–`AC-12.2`) — Light Mode, Zoom & Motion | `P0` | [visual-qa.md](../test/reports/visual-qa.md), [a11y.md](../test/reports/a11y.md) (`TC-015`, `TC-016`, `TC-022`, `NEG-SCOPE-01`) | **`PASS`** (`2/2` sub-AC đạt 100%, WCAG 2.2 AA, `200%` zoom, `reduced-motion`, `0` nút Dark Mode/cỡ chữ) |
| **Support & `/api/v1`** (§3.9 `SCR-07`, `10` paths OpenAPI) | `P0` | [navigation-e2e.md](../test/reports/navigation-e2e.md), [seo-performance.md](../test/reports/seo-performance.md), [security.md](../test/reports/security.md) (`CT-API-01..12`, `TC-003`, `TC-017`–`020`) | **`PASS`** (`100%` pass, HTTP `503` outage sạch sau `DEF-Q08-01`, `/gioi-thieu` & `/chinh-sach` đồng bộ `v2026.2`) |

### 3.2 Non-Functional Requirements (`NFR-01`–`NFR-14`)

| NFR ID | Tên Yêu cầu | Mục tiêu Thiết kế | Kết quả Thực tế tại `Q09` | Trạng thái |
|---|---|---|---|---|
| **`NFR-01`** | Correctness | `100%` verified fixtures độc lập pass; `0` Blocker/Critical; `0` `month=13` | `336/336` Engine tests pass (`249` `C03` + `32` `Q01` + `73,049` bijection + `2,474` Sóc + `4,800` Tiết khí) | **`PASS`** |
| **`NFR-02`** | Performance | `Lighthouse Performance >= 95` (theo profile chuẩn) | Chưa có Lighthouse CLI offline (`NO_LIGHTHOUSE_LOCAL`); đo lab đạt `FCP 148–296ms` warm, `LCP 152–1,108ms`, `TBT 15ms`, `JS 153.9–166.2 KB` | **`WAIVER (Staging R02/R03)`** |
| **`NFR-03`** | SEO | `Lighthouse SEO >= 95`, non-JS SSR, 6 tầng chọn lọc | Kiểm định kỹ thuật đạt `100%` (`109/109` URL sitemap `200`, `robots.txt` fix `DEF-Q07-01`, canonical/JSON-LD/noindex); điểm Lighthouse CLI chạy tại `R02`/`R03` | **`PASS (Tech) / WAIVER (CLI R02/R03)`** |
| **`NFR-04`** | Core Web Vitals | `LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1` | `LCP <= 1,108 ms`, `CLS <= 0.065` (`0` trên `6/8` route), click-to-paint `29.6–39.2 ms` | **`PASS (Lab)`** |
| **`NFR-05`** | Server / TTFB | `TTFB <= 200ms` (warm cache hit), `0` N+1, rollover đúng | Warm SSR median `9.18–23.10 ms` (p95 `<= 34.25 ms`), API `2.20–4.10 ms`; cold first hit `/` `308.53 ms` | **`PASS`** |
| **`NFR-06`** | Accessibility | WCAG 2.2 AA (`0` axe Critical/Serious, keyboard, zoom `200%`) | `0` lỗi axe (kể cả Moderate/Minor), keyboard/roving tabindex/focus trap/touch `>= 44px`/`200%` zoom pass | **`PASS`** |
| **`NFR-07`** | Responsive | `0` overflow ngang `360–1440px`, `0` clipping/overlap | `0` overflow, `0` clipping/overlap trên cả `5` viewports + `200%` zoom | **`PASS`** |
| **`NFR-08`** | Test Coverage | Engine `>= 95%` line & branch coverage | Engine: **`99.70%` Lines / `99.63%` Branches / `100.00%` Funcs** | **`PASS`** |
| **`NFR-09`** | Availability | `/healthz` (`ok`/`degraded` `15m`/`503`), rollback & restore drill | `T-DB-04`, `T-DB-06`, `T-DB-07` & `T-DB-08` pass; LKG `15m` & `RULE_REPO_MODE=file` pass; `99.9%` SLA theo dõi sau `R05`–`R06` | **`PASS (Pre-Prod)`** |
| **`NFR-10`** | Security | `0` secrets, `0` XSS/SQLi/Host Injection, Rate limit, `non-root` | `SEC-01`–`10`, `SEC-13` pass; `0` lỗi `Critical`/`High` khai thác được ở standalone runtime | **`PASS`** |
| **`NFR-11`** | Maintainability | Pure TS Engine, ESLint boundaries, TS strict `0` lỗi | `eslint .`, `prettier --check .`, `typecheck` exit `0`; `0` Engine/Prisma leak xuống client | **`PASS`** |
| **`NFR-12`** | Privacy | `0` tracking cookies/PII/3rd-party requests, log redaction | `0` cookies, `0` `localStorage`/`sessionStorage`, `0` external font/tracker requests, IP/DSN/token redacted | **`PASS`** |
| **`NFR-13`** | Internationalization | Tiếng Việt chuẩn dấu, `Be Vietnam Pro` self-host, `UTC+7` | Kiểm tra trực quan + `document.fonts` + `3` TZ server & `4` TZ client đồng nhất `Asia/Ho_Chi_Minh` | **`PASS`** |
| **`NFR-14`** | Compatibility | Cross-browser & responsive trên production build | Pass trên Chromium Desktop/Mobile (`5` viewports `360–1440px`) + Web standalone (`16.1.0` / `16.5.3` runtime); xác nhận thêm trên WebKit/Firefox thực địa tại Staging UAT `R03` | **`PASS (Chromium CI)`** |

### 3.3 Ma trận `TC-001`–`TC-023`, `SEC-01`–`SEC-14` & `NEG-SCOPE-01`–`03`

| Nhóm Kiểm thử | Số lượng | Kết quả | Chi tiết Thực thi |
|---|---|---|---|
| **`TC-001`–`TC-022`** | `22/22` | **`PASS (100%)`** | • `TC-001`–`TC-007`, `TC-013`, `TC-017`, `TC-018`: [navigation.spec.ts](../../apps/web/tests/e2e/navigation.spec.ts)<br>• `TC-008`–`TC-012`: [converter-holidays.spec.ts](../../apps/web/tests/e2e/converter-holidays.spec.ts)<br>• `TC-001`, `TC-021`: [clock-cache.spec.ts](../../apps/web/tests/e2e/clock-cache.spec.ts)<br>• `TC-014`–`TC-016`, `TC-022`: [visual-responsive.spec.ts](../../apps/web/tests/e2e/visual-responsive.spec.ts) & [a11y.spec.ts](../../apps/web/tests/e2e/a11y.spec.ts)<br>• `TC-017`–`TC-019`: [seo-performance.spec.ts](../../apps/web/tests/e2e/seo-performance.spec.ts)<br>• `TC-020`: [security-privacy.spec.ts](../../apps/web/tests/e2e/security-privacy.spec.ts) |
| **`TC-023`** *(Staging Deploy & UAT)* | `1/1` | **`GATED (R02/R03)`** | Phần App (`ALLOW_INDEXING=false`, `robots.txt` `Disallow: /`, `X-Robots-Tag: noindex, nofollow`, `sitemap.xml` rỗng, `T-DB-07` backup/restore, `T-DB-08` publish/rollback) đã **`PASS`**. Phần VPS Staging + Nginx Basic Auth + UAT Chủ dự án thực hiện tại **`R02`/`R03`**. |
| **`SEC-01`–`SEC-14`** | `14/14` | **`13 PASS` + `1 GATED (SEC-11 Nginx)`** | `SEC-01`–`SEC-10`, `SEC-12` (DB drill), `SEC-13` (non-root `runner` UID `1001` & port `3306` private), `SEC-14` (`0` bảng/route `P1`–`P3`) đều **`PASS`**. Riêng Nginx Edge Auth của `SEC-11` & chặn public `/api/internal/*` của `SEC-08` chạy tại `R02`/`R03`. |
| **`NEG-SCOPE-01`–`03`** | `3/3` | **`PASS (100%)`** | `0` menu/route/nút `P1`–`P3` (`NEG-SCOPE-01`), `0` *"việc nên làm / kiêng kỵ"* (`NEG-SCOPE-02`), `0` bảng DB `P1`/`P2` trong `SHOW TABLES` (`NEG-SCOPE-03`). |

---

## 4. Cập nhật Trạng thái `Blocked / Deferred Register` (`DEF-G02-01`..`08` từ `G02`)

| Mã `DEF-G02` | Nội dung | Trạng thái tại `Q09` | Bằng chứng & Ghi chú |
|---|---|---|---|
| **`DEF-G02-01`** | Pin versions & license (`Next.js`, `React`, `MySQL 8.4`, `Prisma 7`, `Zod`, `astronomy-engine@2.1.19` `MIT`) | **`Resolved`** | Lockfile `pnpm-lock.yaml`, `package.json`, [THIRD_PARTY_LICENSES.md](../../packages/calendar-engine/THIRD_PARTY_LICENSES.md) (`Q01`). |
| **`DEF-G02-02`** | Khóa danh mục lễ văn hóa, `HolidayOverride` & 5 JSON Schemas (`F03`) | **`Resolved`** | `v2026.1` & `v2026.2` pass `calendar:validate` & `T-DB-01`..`08` (`100%` parity `File ↔ MySQL`). |
| **`DEF-G02-03`** | Kiểm chứng 3 lớp & khóa `verifiedSolarRange` | **`Resolved` (`C12`/`Q01`)** | Công bố **`1901–2100`** trên `v2026.2` sau `336/336` Engine tests & `32` ca `Q01`. |
| **`DEF-G02-04`** | Cổng `FR-07` (`C07` Can Chi Hệ A, `C08` Tiết khí `UTC+7`, `C09` 12 Giờ Hoàng đạo `H1`) | **`Resolved` (`C12`/`Q01`)** | Bật cả 3 thành phần `verified` trên `v2026.2` kèm `10` nguồn `published`; `TC-012` verify cô lập `unavailable`. |
| **`DEF-G02-05`** | 6 minor notes triển khai (`MonthGrid` 42 ô, `18` tokens, `notFound`/`404`, `annotate-swap`, TOC `/chinh-sach`, CSP) | **`Resolved` (`W01`–`W15`, `Q05`–`Q08`)** | Đã triển khai & verify toàn bộ (`globals.css`, `proxy.ts`, [operations.md](../operations.md) §2). |
| **`DEF-G02-06`** | Địa chỉ email hỗ trợ chính thức (`SUPPORT_EMAIL`) | **`Open → R01`** | Đã sẵn sàng biến server-only `SUPPORT_EMAIL`; không bịa email giả; chờ Chủ dự án chốt tại `R01`. |
| **`DEF-G02-07`** | Domain chính thức (`SITE_URL`) & VPS/Ngân sách/CI Deploy (`R01`–`R05`) | **`Open → R01`–`R05`** | Không hardcode domain giả (`SITE_URL` env); chờ Chủ dự án phê duyệt ở Phase R. |
| **`DEF-G02-08`** | Kiểm thử tự động Responsive, A11y, SEO, Perf & Security trên Docker | **`Resolved` (`Q05`–`Q08`)** | Đã hoàn tất 100% trên Docker (`WAIVER-Q07-01` & `WAIVER-Q08-01` chuyển đo bổ sung Lighthouse CLI & Nginx trên Staging `R02`/`R03`). |

---

## 5. Đề xuất Waivers & Hạng mục Trình Chủ Dự án Duyệt tại Gate `Q09`

> Kính trình **Reviewer Agent** thẩm định độc lập và **Chủ dự án** xem xét phê duyệt 3 hạng mục sau để đóng Gate `Q09`:

1. **Waiver có điều kiện cho Lighthouse CLI scores (`NFR-02`, `NFR-03`) & Nginx Edge checks (`SEC-08`, `SEC-11`, `TC-023`):**
   - Chấp nhận kết quả đo lab CWV (`LCP <= 1,108 ms`, `CLS <= 0.065`, `TBT 15 ms`), HTTP TTFB standalone (`9.18–23.10 ms` warm SSR), kiểm định SEO 6 tầng (`109/109` URL sitemap), và Security suite tầng App (`SEC-01`–`10`, `SEC-13`) làm bằng chứng đủ cho môi trường Docker cục bộ (do container `node:22-alpine` offline không cài sẵn `lighthouse` CLI và chưa dựng Nginx VPS).
   - **Cam kết bắt buộc:** Chạy đầy đủ Lighthouse CLI (Mobile & Desktop) và kiểm thử Nginx Edge Auth + `limit_req` + chặn `/api/internal/*` ngay tại **`R02` / `R03` (Staging UAT)** trước khi mở `R05` Production.
2. **Chấp nhận đánh giá an toàn runtime cho 3 cảnh báo `pnpm audit --prod` (`zod@3.25.76`, `effect@3.20.0`, `mysql2@3.24.4`):**
   - Đã kiểm chứng `effect` và `mysql2` vắng mặt 100% trong `.next/standalone/node_modules/.pnpm` (runtime dùng `@prisma/adapter-mariadb` + parameterized Prisma + `lichviet_ro` chỉ `SELECT`), còn `zod` chỉ validate scalar ngắn sau lớp chặn `MAX_REQUEST_URL_LENGTH = 512` (`0` `z.array` collection).
   - Phê duyệt giữ bản ổn định hiện tại cho MVP và tách nâng cấp major `zod@3` → `zod@4` sang task bảo trì hậu MVP (`POST-MVP-ZOD4`).
3. **Đóng Phase Q (`Q09` — QA MVP Acceptance) & Chuyển tiếp Phase R (`R01`):**
   - Xác nhận MVP đạt chất lượng QA (`0` Blocker/Critical/Major/Minor mở) và cho phép chuyển sang **`R01` — Chốt hosting, domain (`SITE_URL`), email hỗ trợ (`SUPPORT_EMAIL`), CI/CD và budget** (vẫn giữ nguyên các Gate `R01`, `R03` Staging UAT, và `R05` Production Go-Live).

---

## 6. Kết quả Chạy Full Regression & Vệ sinh Môi trường tại `Q09` (`2026-12-24`)

1. **`docker compose exec -T app pnpm calendar:validate`** → **Exit `0`** (`v2026.1` & `v2026.2`, `activeVersion: "v2026.2"`).
2. **`docker compose exec -T -e NODE_ENV=production app pnpm check`** → **Exit `0`** (`eslint .` `0` lỗi, `prettier --check .` pass, `tsc --noEmit` `0` lỗi, `@lich-viet/calendar-engine` `18/18` files `336/336` tests `99.70%` Stmts/Lines / `99.63%` Branch / `100%` Funcs, `@lich-viet/web` `21/21` files `230/230` tests, `next build` standalone pass).
3. **`docker compose exec -T app pnpm --filter @lich-viet/web test:db`** → **Exit `0`** (`1` file, `8/8` tests `T-DB-01`..`T-DB-08` trên MySQL `8.4`).
4. **Timezone Invariance Engine (`TZ=UTC`, `TZ=Asia/Ho_Chi_Minh`, `TZ=America/Los_Angeles`):** Cả 3 lần chạy `pnpm --filter @lich-viet/calendar-engine test` đạt **`18/18` files, `336/336` tests PASS** (`Exit 0`).
5. **Full Playwright E2E (`docker compose exec -T app pnpm test:e2e` — `8` specs × `5` viewports):** **Exit `0` — `206 passed, 39 skipped, 0 failed` (`10.1m`)**:
   - `foundation.spec.ts`: `10 passed, 0 skipped, 0 failed`
   - `navigation.spec.ts`: `50 passed, 0 skipped, 0 failed`
   - `converter-holidays.spec.ts`: `25 passed, 0 skipped, 0 failed`
   - `clock-cache.spec.ts`: `25 passed, 0 skipped, 0 failed`
   - `visual-responsive.spec.ts`: `39 passed, 6 skipped, 0 failed` *(skip Mobile Drawer tại `>= 1024px` [2] & Zoom `200%` ngoài `desktop-1440` [4])*
   - `a11y.spec.ts`: `32 passed, 3 skipped, 0 failed` *(skip `TC-022` ngoài `desktop-1440`/`mobile-390` [3])*
   - `seo-performance.spec.ts`: `16 passed, 4 skipped, 0 failed` *(skip `TC-019` standalone server ngoài `desktop-1440` [4])*
   - `security-privacy.spec.ts`: `9 passed, 26 skipped, 0 failed` *(skip các ca standalone port `3118`/`3119`/`3120`, HTTP fuzzing/XSS trên non-`desktop-1440` [20] và browser outage/privacy trên `desktop-1024`/`tablet-768`/`mobile-360` [6])*
6. **Kiểm tra Bảo mật & Sạch sẽ Môi trường:**
   - `git ls-files -- '.env' '.env.*' ':!.env.example'` → rỗng (`0` secret tracked).
   - `.env.example` → `ALLOW_INDEXING=false`, `RULE_REPO_MODE=mysql`.
   - Không có `.pnpm-store` trên host (`OK: no host .pnpm-store`).
   - Container `app` chỉ còn `pnpm dev` / `next-server (v16.5.3)` bình thường, `0` standalone server tạm sót lại; `/healthz` trả `200 {"status":"ok","repositoryMode":"mysql","rulesVersion":"v2026.2"}`.
   - Rà soát liên kết Markdown trong `docs/test/`, `docs/test/reports/` & `docs/reviews/`: **`0` broken links**.

---

## 7. Xác nhận Thẩm định & Phê duyệt Gate `Q09`

- **Reviewer Agent Độc lập:** **`APPROVED` kỹ thuật bởi Independent Reviewer Agent (`fa3bbf73`, `2026-12-24`)** — `0` Blocker/Major/Minor, xác nhận lại toàn bộ `calendar:validate`, `NODE_ENV=production pnpm check`, `test:db` (`8/8`), `TZ=Asia/Ho_Chi_Minh` (`336/336`), full `pnpm test:e2e` (`206 passed, 39 skipped, 0 failed`), và `339/339` Markdown links hợp lệ.
- **Chủ dự án (Product Owner):** **`Chờ Chủ dự án phê duyệt Gate Q09`** *(cùng 2 waivers Staging `R02`/`R03` & `POST-MVP-ZOD4` tại §5 trước khi chốt `DONE` và mở khóa `R01`)*.
