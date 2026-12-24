# Báo cáo Kiểm định Bảo mật, Quyền riêng tư & Error Resilience QA (`Q08`) — Lịch Việt

- **Task ID:** `Q08` — Security/privacy QA và error test (`TC-020`, `SEC-01`–`SEC-14`)
- **Ngày thực thi:** `2026-12-24`
- **Trạng thái bàn giao:** `IN_REVIEW` *(chờ Reviewer Agent kiểm định độc lập; KHÔNG tự đánh dấu `DONE`)*
- **Tài liệu tham chiếu:** [docs/design/security-operations.md](../../design/security-operations.md) (`S14`) · [docs/operations.md](../../operations.md) (`W15`) · [docs/04-testing-and-release.md](../../04-testing-and-release.md) · [docs/test/traceability.md](../traceability.md) (`TC-020`, `SEC-01`–`SEC-14`)
- **Tệp nguồn & test liên quan:**
  - [apps/web/src/proxy.ts](../../../apps/web/src/proxy.ts) · [apps/web/src/app/trang-thai/unavailable/page.tsx](../../../apps/web/src/app/trang-thai/unavailable/page.tsx) · [apps/web/src/server/calendar/calendar-service.ts](../../../apps/web/src/server/calendar/calendar-service.ts)
  - [apps/web/src/app/api/v1/calendar/_shared.ts](../../../apps/web/src/app/api/v1/calendar/_shared.ts) · [apps/web/src/lib/security.ts](../../../apps/web/src/lib/security.ts) · [apps/web/next.config.ts](../../../apps/web/next.config.ts)
  - [apps/web/src/app/healthz/route.ts](../../../apps/web/src/app/healthz/route.ts) · [apps/web/src/app/api/internal/revalidate/route.ts](../../../apps/web/src/app/api/internal/revalidate/route.ts) · [apps/web/src/app/error.tsx](../../../apps/web/src/app/error.tsx)
  - [apps/web/src/server/observability/logger.ts](../../../apps/web/src/server/observability/logger.ts) · [apps/web/src/server/security/rate-limiter.ts](../../../apps/web/src/server/security/rate-limiter.ts) · [apps/web/src/server/calendar/support-config.ts](../../../apps/web/src/server/calendar/support-config.ts)
  - [apps/web/tests/security-resilience.test.ts](../../../apps/web/tests/security-resilience.test.ts) · [apps/web/tests/e2e/security-privacy.spec.ts](../../../apps/web/tests/e2e/security-privacy.spec.ts) · [apps/web/tests/db-repository.integration.test.ts](../../../apps/web/tests/db-repository.integration.test.ts)

---

## 1. Tóm tắt Kết quả Nghiệm thu & Bàn giao (`Q08`)

| Hạng mục | Kết quả | Ghi chú Kiểm chứng |
|---|---|---|
| **`TC-020` (Outage `503` / `500` / `SCR-05` Network Abort)** | **`PASS`** | Standalone production server (`APP_ENV=production`, `TRUST_PROXY=true`, port `3118`, MySQL DSN port đóng `59999`) trả HTTP **`503`** trên `/`, `/lich-ngay/2026-12-18`, `/api/v1/calendar/today` và `/healthz`; `SCR-07` hiển thị thông báo tiếng Việt + `Mã tham chiếu: req-...`, `0` stack/SQL/DSN leak; `SCR-05` mất mạng giữ nguyên input + nút `Thử lại` phục hồi thành công. |
| **Ma trận `SEC-01`–`SEC-10` & `SEC-13`** | **`PASS`** | Toàn bộ 11 hạng mục ứng dụng/container đã kiểm chứng tự động bằng unit, DB integration và Playwright E2E trên standalone production build. |
| **`SEC-11`, `SEC-12`, `SEC-14`** | **`PARTIAL / GATED`** | `T-DB-04` (rollback) và `T-DB-07` (backup + SHA-256 + clean restore drill) **`PASS`** trong `test:db`; phần Staging Edge Basic Auth/Nginx `SEC-11` chạy tại `R02`/`R03`; hàng rào post-MVP `SEC-14` giữ nguyên `0` bảng/route `P1`–`P3`. |
| **Dependency Audit (`pnpm audit --prod`)** | **`PASS (Mitigated, 0 Blocker/High hở)`** | `0` advisory `critical`; `3` advisory `high` (`zod@3.25.76`, `effect@3.20.0`, `mysql2@3.24.4`) đã truy vết qua `pnpm why` + kiểm tra `.next/standalone/node_modules/.pnpm` + kiểm soát runtime (`§3`). |
| **Defects phát hiện & khắc phục trong `Q08`** | **`2` fixes đã vá & verify** | `DEF-Q08-01` (SSR trả HTTP `503` thật + `SCR-07` + `noindex, nofollow` khi DB outage) và `DEF-Q08-02` (từ chối query param lặp `?day=1&day=2` trên toàn bộ `/api/v1/calendar/*` với `422 INVALID_QUERY_PARAM`). |

---

## 2. Phát hiện & Khắc phục Lỗi trong Quá trình QA (`Findings & Fixes`)

| Mã Defect | Mức độ | Mô tả Lỗi Phát hiện | Cách Khắc phục & Bằng chứng Kiểm chứng |
|---|---|---|---|
| **`DEF-Q08-01`** | `Critical` (`TC-020` / `S12` / `S14`) | Trước `Q08`, khi `RuleRepository`/MySQL gián đoạn (cold-start hoặc hết LKG 15 phút), `src/app/page.tsx` và các SSR pages trả về HTTP **`200`** kèm fallback nội bộ thay vì HTTP **`503`**, đồng thời khi `ALLOW_INDEXING=true` thì `proxy.ts` không gắn `X-Robots-Tag: noindex, nofollow`. | 1. Chia sẻ singleton `defaultCalendarService` qua `globalThis.__lichVietDefaultCalendarService` trong [calendar-service.ts](../../../apps/web/src/server/calendar/calendar-service.ts) để `proxy.ts`, SSR pages, `/api/v1/*`, `/healthz`, và `/api/internal/revalidate` dùng chung một bộ nhớ đệm LKG.<br>2. Tạo route nội bộ [apps/web/src/app/trang-thai/unavailable/page.tsx](../../../apps/web/src/app/trang-thai/unavailable/page.tsx) render `SCR-07` (`StatusErrorView kind="service-unavailable-503"`, đọc `x-request-id`).<br>3. Cập nhật [proxy.ts](../../../apps/web/src/proxy.ts) (`export async function proxy`) kiểm tra `getCalendarMeta()` cho các route phụ thuộc dữ liệu lịch: nếu `unavailable` thì rewrite sang `/trang-thai/unavailable` với HTTP **`503`**, `Cache-Control: no-store, must-revalidate`, `X-Robots-Tag: noindex, nofollow`, `X-Request-Id` và đầy đủ Security Headers (trong cửa sổ LKG 15 phút vẫn phục vụ `200 OK`). Verify pass 100% tại `TC-020 (2)` trên port `3118`. |
| **`DEF-Q08-02`** | `Major` (`SEC-01` / `TH-01`) | Các endpoint `/api/v1/calendar/convert/solar-to-lunar`, `convert/lunar-to-solar` và `month` dùng `searchParams.get(...)`, nên khi truyền tham số lặp (`?day=1&day=2`, `?date=2026-01-01&date=2026-01-02`) vẫn lấy giá trị đầu tiên và trả `200 OK` thay vì từ chối `422`. | Bổ sung `findDuplicateQueryKey` trong `guardCalendarApiRequest` tại [\_shared.ts](../../../apps/web/src/app/api/v1/calendar/_shared.ts) để từ chối mọi query param lặp với HTTP **`422 INVALID_QUERY_PARAM`** và `fields`. Verify pass trong `security-resilience.test.ts` và `SEC-01` (`security-privacy.spec.ts`). |

---

## 3. Kiểm định Dependency Security (`pnpm audit --prod` & Risk Triage)

Lệnh chạy thực tế trong container Docker `app`:
- `docker compose exec -T app pnpm audit --prod --audit-level=moderate` (`exit 1` do `3` cảnh báo `high` trong `223` production dependencies; `0` `critical`, `0` `moderate`, `0` `low`).
- `docker compose exec -T app pnpm --filter @lich-viet/web why zod effect mysql2`
- Kiểm tra runtime bundle thực tế tại `apps/web/.next/standalone/node_modules/.pnpm`: chỉ chứa `@img/*`, `@next/env`, `@prisma/client`, `@prisma/client-runtime-utils`, `@swc/helpers`, `client-only`, `detect-libc`, `next`, `react`, `react-dom`, `semver`, `sharp`, `styled-jsx`.

| Package & Version | Advisory / CVE | Mức độ | Chuỗi Phụ thuộc (`pnpm why`) | Hiện diện trong Standalone Runtime? | Đánh giá Khả năng Khai thác & Biện pháp Kiểm soát |
|---|---|---|---|---|---|
| **`zod@3.25.76`** | `GHSA-mrhx-c7xc-m3w5` (`CVE-2023-54404`, patched `>=4.6.6`) — OOM khi validate collection (`$ZodArray`) không giới hạn độ dài | `High` | `apps__web > zod` (direct dependency trong `apps/web/package.json`) | Đóng gói chọn lọc vào các route dùng `zod` | **Không khai thác được ở MVP:** Grep toàn bộ `apps/web/src` xác nhận `zod` chỉ được dùng ở 4 route (`years/[year]`, `month`, `months/[year]/[month]`, `lunar-months/[lunarYear]`) và **chỉ validate các scalar string ngắn** (`year`, `month`, `lunarYear`), **0 schema `z.array(...)`/collection** nào tồn tại. Ngoài ra `guardCalendarApiRequest` chặn mọi URL `> 512` ký tự trước khi gọi `safeParse()`. Nâng cấp `zod@3` → `zod@4` là major breaking bump nên giữ tách thành task nâng cấp phụ thuộc riêng, không ép bump trong `Q08`. |
| **`effect@3.20.0`** | `GHSA-7589-6fvf-x4pw` (`CVE-2026-121707`, patched `>=3.22.1`) — ReDoS trong `Schema.TemplateLiteral` | `High` | `apps__web > @prisma/client > prisma (peer) > @prisma/config > effect` | **Không** (vắng mặt 100% trong `.next/standalone/node_modules/.pnpm`) | **Không phơi nhiễm ở runtime:** `effect` chỉ nằm trong `@prisma/config` phục vụ CLI `prisma` lúc migrate/build; không được import ở bất kỳ file runtime Next.js nào và không nằm trong standalone image. |
| **`mysql2@3.24.4`** | `GHSA-f763-mv98-7rv9` (`CVE-2026-139877`, patched `>=3.25.0`) — SQLi trong `connection.query()` khi MySQL bật `NO_BACKSLASH_ESCAPES` | `High` | `apps__web > @prisma/client > prisma (peer) > mysql2` | **Không** (vắng mặt 100% trong `.next/standalone/node_modules/.pnpm`) | **Không phơi nhiễm ở runtime:** Runtime kết nối MySQL bằng `@prisma/adapter-mariadb` (`PrismaMariaDb`), không dùng `mysql2`; truy vấn 100% parameterized qua Prisma (`eslint.config.mjs` cấm `$queryRawUnsafe`/`$executeRawUnsafe`); xác nhận trực tiếp trên container `mysql:8.4` `@@GLOBAL.sql_mode` = `ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION` (**không** bật `NO_BACKSLASH_ESCAPES`); tài khoản runtime `lichviet_ro` chỉ có quyền `SELECT` (`T-DB-06`). |

**Kết luận Dependency Security:** Không tồn tại lỗ hổng `Critical` hoặc `High` nào có thể khai thác ở production standalone runtime (`0` Blocker/High hở chưa kiểm soát).

---

## 4. Ma trận Kết quả Kiểm thử `TC-020` & `SEC-01`–`SEC-14`

| Mã Kiểm thử | Phạm vi & Kịch bản Đã Chạy Thực tế | Kết quả | Bằng chứng / Vị trí Test |
|---|---|---|---|
| **`TC-020` (1)** | `SCR-05` (`/doi-ngay-am-duong`) chặn mạng `**/api/v1/calendar/convert/*` (`route.abort("failed")`) trên Chromium `desktop-1440` & `mobile-390` → giữ nguyên input (`21/1/1985`), hiển thị thông báo lỗi tiếng Việt + nút `Thử lại`, bỏ chặn và bấm `Thử lại` → trả về `01/01/1985` bình thường (`0` `pageerror`). | **`PASS`** | `security-privacy.spec.ts` |
| **`TC-020` (2)** | Spawn standalone production build (`APP_ENV=production`, `ALLOW_INDEXING=true`, `TRUST_PROXY=true`, port `3118`) với `DATABASE_URL` port đóng (`59999`): `/`, `/lich-ngay/2026-12-18`, `/api/v1/calendar/today`, `/healthz` đều trả HTTP **`503`** (`Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, `X-Request-Id: req-...`); HTML render `SCR-07` tiếng Việt (`503 · Tạm thời gián đoạn dữ liệu`, `Chưa thể tải dữ liệu từ máy chủ`, `Mã tham chiếu: req-...`); `0` `ECONNREFUSED` / `PrismaClient` / `mysql://` / `SELECT` / DSN / file path nội bộ trong HTML, JSON và server logs. | **`PASS`** | `security-privacy.spec.ts`, `proxy.ts`, `trang-thai/unavailable/page.tsx` |
| **`SEC-01`** | Fuzz SSR & API với `2026-02-31`, `1900-02-29`, `2100-02-29`, `2026.5`, `NaN`, `month=13`, thiếu `isLeapMonth`, Unicode digits (`٢٠٢٦`), `?day=1&day=2`, `?date=...&date=...`, `?category=all&category=tradition`, URL `> 512` chars, `%00`, `%E0%A4%A`: SSR trả `404`, API trả `422` (và `400`/`422` cho path `%E0%A4%A` ở router), `0` silent normalization, `0` `500`. | **`PASS`** | `security-privacy.spec.ts`, `security-resilience.test.ts` |
| **`SEC-02`** | Gửi `Host: evil.com` + `X-Forwarded-Host: evil.com` tới `/`, `/robots.txt`, `/sitemap.xml`, `/lich-thang/2026/2`: `0` phản chiếu `evil.com`, `308` redirect giữ nguyên relative `Location: /lich-thang/2026/02`. | **`PASS`** | `security-privacy.spec.ts`, `seo-performance.spec.ts` |
| **`SEC-03`** | Standalone `APP_ENV=production` + `TRUST_PROXY=true` + `RATE_LIMIT_MAX_REQUESTS=5` (port `3119`): IP A (`X-Forwarded-For: 203.113.152.10`) bị **`429 RATE_LIMITED`** + `Retry-After` + `Cache-Control: no-store` + `X-Robots-Tag: noindex, nofollow` ở request thứ 6, IP B (`198.51.100.42`) vẫn `200 OK`; LRU cap `maxEntries = 10_000` pass unit test. | **`PASS`** | `security-privacy.spec.ts`, `security-resilience.test.ts` |
| **`SEC-04`** | Fuzz XSS (`<script>window.__lvXss=1</script>`, `"><img src=x onerror=...>`, `</script><script>...`) trên `/lich-thang/2026/12?day=`, `/ngay-le/2026?category=`, `/lich-ngay/*`, API converter: `0` script thực thi, `0` dialog/pageerror, `0` raw HTML reflection, `<script type="application/ld+json">` escape `<` → `\u003c`; verify đầy đủ CSP (`default-src 'self'`, `font-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`, không có `'unsafe-eval'`) & Security Headers (`HSTS`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, không có `X-Powered-By`). | **`PASS`** | `security-privacy.spec.ts`, `security-resilience.test.ts` |
| **`SEC-05`** | ESLint `no-restricted-syntax` cấm `$queryRawUnsafe`/`$executeRawUnsafe` (`0` lỗi); `T-DB-06` kiểm chứng `lichviet_ro` bị MySQL từ chối `1142` cho `INSERT`, `UPDATE`, `DELETE`, `DROP`. | **`PASS`** | `eslint.config.mjs`, `db-repository.integration.test.ts` |
| **`SEC-06`** | `GlobalError` (`500`) bỏ qua `error.message`/`stack` và render `SCR-07` an toàn; `TC-020 (2)` (`503`) và `T-DB-06` không lộ DSN/SQL/stack trace. | **`PASS`** | `security-resilience.test.ts`, `security-privacy.spec.ts` |
| **`SEC-07`** | `git ls-files -- '.env' '.env.*' ':!.env.example'` trả rỗng (`0` secret tracked); ESLint boundary rules pass `0` lỗi; scan toàn bộ **`18`** client JS chunks trong `.next/static/chunks/*.js` xác nhận `0` chuỗi `PrismaClient`, `@prisma/adapter-mariadb`, `INTERNAL_REVALIDATE_TOKEN`, `MIGRATOR_DATABASE_URL`, `CHANGE_ME_LOCAL`. | **`PASS`** | `security-privacy.spec.ts`, `eslint.config.mjs` |
| **`SEC-08`** | Standalone `POST /api/internal/revalidate` (`APP_ENV=production`): thiếu token / sai token trả **`401 UNAUTHORIZED`**; cấu hình placeholder `CHANGE_ME*` ở production trả **`503 REVALIDATE_NOT_CONFIGURED`**; token hợp lệ (`timingSafeEqual`) trả **`200`**. | **`PASS`** | `security-privacy.spec.ts` |
| **`SEC-09`** | Playwright Privacy Audit trên toàn bộ 8 màn hình chính (`desktop-1440` & `mobile-390`): **`0` cookies**, **`0` `localStorage` keys**, **`0` `sessionStorage` keys**, **`0` 3rd-party requests** (Google Fonts/Analytics); `SUPPORT_EMAIL` unset không bịa email giả; server logs `APP_ENV=production` khi `429` và `503` có sự kiện JSON hợp lệ nhưng **`0` raw IP (`203.113.152.10`), `0` token, `0` DSN**. | **`PASS`** | `security-privacy.spec.ts`, `security-resilience.test.ts`, `logger.ts` |
| **`SEC-10`** | Unit/service test LKG grace window (`15 phút`): trong cửa sổ 15 phút DB down vẫn phục vụ `200` + `/healthz` `degraded` (`lkg-active`); sau 15 phút chuyển sang `503 DATA_UNAVAILABLE` + `/healthz` `503 unavailable`. | **`PASS`** | `security-resilience.test.ts`, `healthz.test.ts` |
| **`SEC-11`** | Ứng dụng mặc định `.env.example` đặt `ALLOW_INDEXING=false`; `robots.txt` & `X-Robots-Tag: noindex, nofollow` đã kiểm tra (`Q07`). Riêng tầng Edge Nginx Basic Auth / IP Allowlist trên VPS Staging chạy tại `R02`/`R03`. | **`GATED (R02/R03)`** | `.env.example`, `seo-performance.spec.ts` |
| **`SEC-12`** | `T-DB-04` (atomic publish & rollback `v2026.2` ↔ `v2026.1`), `T-DB-05` (`RULE_REPO_MODE=file` parity), và `T-DB-07` (`mysqldump` + `.sha256` + restore sạch `lich_viet_restore_test` + cleanup) đều **`PASS`**. | **`PASS (DB Drill)`** | `db-repository.integration.test.ts` |
| **`SEC-13`** | `Dockerfile` stage `runner` cấu hình user non-root `nextjs` (`UID 1001` / `GID 1001`, `USER nextjs`); `docker-compose.yml` dùng `expose: ["3306"]` nội bộ mạng `lich-viet-net` (không map port `3306` ra host). *(Lưu ý: container `app` hiện chạy `target: dev` phục vụ Docker dev nên `id` trong dev là `uid=0`, ảnh production sử dụng stage `runner` UID `1001`.)* | **`PASS`** | `Dockerfile`, `docker-compose.yml` |
| **`SEC-14`** | `SHOW TABLES` trong `T-DB-01` xác nhận đúng `7` bảng `P0` (`0` bảng `P1`/`P2`). | **`PASS`** | `db-repository.integration.test.ts` |

---

## 5. Bằng chứng Lệnh Kiểm tra Thực tế (Chạy trong Docker sau chỉnh sửa cuối)

| Lệnh Thực thi | Kết quả Thực tế |
|---|---|
| `docker compose exec -T app pnpm calendar:validate` | `exit 0` — `status: "ok"`, `activeVersion: "v2026.2"`, `v2026.1` (`fr07Enabled: false/false/false`) & `v2026.2` (`fr07Enabled: true/true/true`) hợp lệ. |
| `docker compose exec -T -e NODE_ENV=production app pnpm check` | `exit 0` — `eslint .` (`0` lỗi), `prettier --check .` (`All matched files use Prettier code style!`), `tsc --noEmit` (`0` lỗi), `packages/calendar-engine`: `18` files / `336` tests passed (`99.7%` lines, `99.63%` branches), `apps/web`: `21` files / `230` tests passed, `next build` standalone thành công. |
| `docker compose exec -T app pnpm --filter @lich-viet/web test:db` | `exit 0` — `1` file / `8` tests passed (`T-DB-01`..`T-DB-08`, gồm `CHECK` `month=13`, `lichviet_ro` denied `1142`, backup/restore drill `lich_viet_restore_test`). |
| `docker compose exec -T app pnpm --filter @lich-viet/web exec playwright test tests/e2e/security-privacy.spec.ts --reporter=list` | `exit 0` — `9` passed (`26` skipped across non-target viewport projects), `0` failed (`33.1s`). |
| `docker compose exec -T app pnpm audit --prod --audit-level=moderate` | `exit 1` — `3 high` (`zod`, `effect`, `mysql2`), `0 critical`, đã phân tích và chứng minh không phơi nhiễm/không khai thác được ở standalone runtime (`§3`). |
| `git ls-files -- '.env' '.env.*' ':!.env.example'` | `exit 0`, output rỗng (`0` file `.env` secret trong Git). |
| `grep -E "ALLOW_INDEXING\|RULE_REPO_MODE" .env.example` | `ALLOW_INDEXING=false`, `RULE_REPO_MODE=mysql`. |
