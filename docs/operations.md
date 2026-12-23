# Tài liệu Bảo mật, Giám sát & Vận hành — Lịch Việt (`W15`)

- **Task ID:** `W15` — Implement security, logging và resilience
- **Phạm vi áp dụng:** Ứng dụng web Next.js 16 (`apps/web`), Pure TS Calendar Engine (`packages/calendar-engine`), MySQL 8.4 + Prisma 7 (`DATA-REF` 7 bảng) theo mô hình Docker-first ([docs/design/security-operations.md](./design/security-operations.md) `S14` & [docs/reviews/design-gate.md](./reviews/design-gate.md)).

---

## 1. Kiến trúc Bảo mật & Ranh giới Tin cậy

Ứng dụng tuân thủ mô hình Modular Monolith read-only ở MVP (`P0` + `P0*` `FR-07`):
- **Không thu thập PII / Zero Auth ở MVP:** Không tài khoản, không cookie phiên, không tracking script bên thứ ba.
- **Tách quyền DB tối thiểu (`S10` §6.1 / `F03`):**
  - `DATABASE_URL` (`lichviet_ro`): **chỉ quyền `SELECT`** trên đúng 7 bảng `DATA-REF` cho HTTP runtime.
  - `MIGRATOR_DATABASE_URL` (`lichviet_migrator`): chỉ dùng cho CLI (`migrate`, `calendar:import`, `calendar:publish`, `calendar:rollback`), **không** cấp cho luồng HTTP request.
- **ESLint Architecture & Security Boundaries (`eslint.config.mjs`):**
  - Cấm `packages/calendar-engine` import React, Next.js, Prisma, MySQL, filesystem, network, `process`, `Date.now()`, `new Date()`.
  - Cấm `apps/web/src/components/**`, `features/**`, `lib/**` import `@prisma/*`, `mysql2`, `src/server/**`, hoặc `@lich-viet/calendar-engine`.
  - Cấm `apps/web/src/app/**` import `@prisma/*`, `mysql2`, hoặc `src/server/db/**` (chỉ đi qua Server Services `@/server/calendar`).
  - Cấm `$queryRawUnsafe` / `$executeRawUnsafe` và cấm mọi biến `NEXT_PUBLIC_*` chứa `SECRET`, `PASSWORD`, `TOKEN`, `PRIVATE`, `DATABASE`, `CREDENTIAL`, `API_KEY`, `PASSPHRASE`.
- **Anti-Host Header Injection & XSS:**
  - Canonical URL, OpenGraph, `robots.txt` và Sitemap XML chỉ đọc `SITE_URL` env (`src/lib/seo`), tuyệt đối không tin `Host` / `X-Forwarded-Host`.
  - JSON-LD dùng `serializeJsonLd` escape `<` → `\u003c`; error pages (`not-found.tsx`, `error.tsx`) không phản chiếu input người dùng hay stack trace.

---

## 2. Security Headers & Đánh giá CSP cho Next.js 16 (`DEF-G02-05`)

### 2.1 Quyết định CSP: Strict Static CSP vs Per-Request Nonce (`x-nonce`)

Trong `W15`, đã đánh giá hai phương án trên **Next.js `16.5.3` App Router** + **Tailwind CSS v4** + **self-hosted `Be Vietnam Pro`** (`next/font/google` đóng gói asset font local lúc build):

| Tiêu chí | Phương án A: Dynamic Nonce (`x-nonce` trong `proxy.ts`) | Phương án B (Đã chốt): Documented Strict Static CSP |
|---|---|---|
| Tương thích `/_not-found` tĩnh & trang static/ISR | Không tương thích nếu không ép dynamic mọi boundary (Next.js static `/_not-found` không có request nonce trong HTML hydration `<script>`) | **Tương thích 100%** với cả `force-dynamic` SSR lẫn static `/_not-found` |
| Tương thích Edge / Nginx `s-maxage` caching (`S13`) | **Xung đột:** HTML cache chứa nonce cũ sẽ mismatch với header `Content-Security-Policy` mới trên request tiếp theo | **Tương thích 100%** với `Cache-Control: public, s-maxage=...` |
| Kiểm soát nguồn ngoài & XSS bề mặt | Chặt cho script nếu bỏ `'unsafe-inline'`, nhưng `style=""` inline attributes vẫn không dùng được nonce | Chặn hoàn toàn script/font/connect từ domain ngoài (`default-src 'self'`, `font-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`) |

**Kết luận `DEF-G02-05`:** Chốt **Phương án B (Strict Static CSP)** tại `apps/web/src/lib/security.ts` + `apps/web/src/proxy.ts` vì:
1. Toàn bộ ứng dụng MVP **không** có nội dung HTML do người dùng nhập, **không** có auth session/cookie, **không** dùng `eval()`, và serialize JSON-LD đã escape `\u003c`.
2. Giữ tương thích tuyệt đối với Next.js 16 RSC inline hydration scripts (`self.__next_f.push`), static `/_not-found`, Tailwind CSS v4, và chiến lược Nginx Edge Cache `s-maxage` của `S13`.
3. Self-host font `Be Vietnam Pro` qua `next/font/google` giúp giữ `font-src 'self'` (zero request tới `fonts.googleapis.com` / `fonts.gstatic.com` ở runtime).
4. Khi tiến tới `P2` (có tài khoản/session hoặc nội dung biên tập), xem xét nâng cấp sang Next.js experimental SRI hash (`experimental.sri`) hoặc per-request nonce cho các route private.

### 2.2 Bảng Security Headers Đang Áp dụng

Triển khai thống nhất tại `apps/web/src/lib/security.ts`, `apps/web/next.config.ts` (`headers()` cho các header bất biến trên `/(.*)`), `apps/web/src/proxy.ts`, `/healthz`, `/api/v1/calendar/*`, và `/api/internal/revalidate`:

| Header | Giá trị | Ghi chú môi trường |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` | + `'unsafe-eval'` chỉ khi `NODE_ENV === "development"`; + `upgrade-insecure-requests` **chỉ khi `APP_ENV === "production"`**. |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | **Chỉ bật khi `APP_ENV === "production"`** để không làm hỏng HTTP `local`/`staging`. |
| `X-Content-Type-Options` | `nosniff` | Mọi response. |
| `X-Frame-Options` | `DENY` | Mọi response. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Mọi response. |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Tắt API phần cứng/vị trí chưa dùng ở MVP. |
| `Cross-Origin-Opener-Policy` | `same-origin` | Cách ly browsing context. |
| `X-Robots-Tag` | `noindex, nofollow` (API, `/healthz`, lỗi `404`, non-production) hoặc `noindex, follow` (`?day=`, `?category=`, `?includeMonthly=` ở prod) | Tuân thủ `S12` §6.3. |

---

## 3. Rate Limiting & Chống Abuse URL/Input

- **Rate Limiter (`apps/web/src/server/security/rate-limiter.ts`):**
  - Thuật toán **sliding-window in-memory** với `Map` giới hạn kích thước LRU tối đa **`maxEntries = 10_000`** để chống cạn kiệt bộ nhớ khi bị flood IP giả mạo.
  - Mặc định **`120 req / 60s`** per client key (`S14` §3.2), có thể cấu hình qua `RATE_LIMIT_ENABLED`, `RATE_LIMIT_MAX_REQUESTS`, `RATE_LIMIT_WINDOW_MS`.
  - Chỉ đọc `x-real-ip` / hop đầu tiên của `x-forwarded-for` khi `TRUST_PROXY=true`; bucket key dùng **SHA-256 hash 24 hex chars** (không lưu hoặc log IP thô).
  - Khi vượt ngưỡng, toàn bộ `/api/v1/calendar/*` trả chuẩn OpenAPI HTTP **`429`**:
    - Headers: `Retry-After: <seconds>`, `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, `X-Request-Id`.
    - JSON: `{ "error": { "code": "RATE_LIMITED", "message": "..." }, "meta": { "requestId": "..." } }`.
- **URL & Input Abuse Guard (`validateRequestUrlSafety`):**
  - Từ chối mọi `pathname + search` dài **`> 512` ký tự**, chứa ký tự điều khiển (`0x00–0x1F`, `0x7F`, `\r`, `\n`), hoặc percent-encoding lỗi:
    - Trên SSR Web (`proxy.ts`): rewrite graceful sang trang lỗi `SCR-07` với HTTP **`404`**, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store, must-revalidate`.
    - Trên API (`/api/v1/calendar/*`): trả HTTP **`422 INVALID_QUERY_PARAM`** có `X-Request-Id` và `no-store`.
- **Internal Cache Invalidation (`POST /api/internal/revalidate`):**
  - Xác thực constant-time (`crypto.timingSafeEqual` trên SHA-256 digest) với `INTERNAL_REVALIDATE_TOKEN` (tối thiểu 16 ký tự; từ chối placeholder `CHANGE_ME*` ngoài `local`). Tại Edge Nginx Production/Staging phải chặn `/api/internal/*` từ Internet công cộng.

---

## 4. Chính sách Structured Logging & Redaction (Zero PII)

Triển khai tại `apps/web/src/server/observability/logger.ts`:
- Xuất JSON 1 dòng chứa: `timestamp`, `level`, `event`, `requestId`, `route` (đã cắt bỏ query string), `method`, `status`, `latencyMs`, `errorCode`, `meta`.
- **Tự động che/băm (`redactSensitiveText` & `redactLogPayload`):**
  - Chuỗi DSN (`mysql://...`, `mariadb://...`, `postgres://...`, `redis://...`) → `[REDACTED_DSN]`.
  - `Bearer ...` → `Bearer [REDACTED]`.
  - Mọi khóa nhạy cảm (`password`, `passwd`, `secret`, `token`, `authorization`, `cookie`, `database_url`, `migrator_database_url`, `internal_revalidate_token`, `support_email`, `email`, `ip`, `clientIp`, `x-forwarded-for`, `x-real-ip`, `user-agent`) → `[REDACTED]`.
  - Email trong chuỗi → `[REDACTED_EMAIL]`, IPv4 trong chuỗi → `[REDACTED_IP]`, CRLF `\r\n` → khoảng trắng (chống Log Injection).
  - **Production (`NODE_ENV === "production"`):** tự động loại bỏ/che stack trace (`[REDACTED_STACK]` / `[REDACTED_FRAME]`).
- **Chống Log Flooding (`logThrottledEvent`):** Khi MySQL gián đoạn hoặc chuyển sang LKG, các sự kiện `calendar.repository.lkg_fallback`, `calendar.repository.unavailable`, `healthz.degraded`, `healthz.unavailable` chỉ ghi tối đa **1 lần mỗi `60` giây** cho mỗi `dedupKey`.

---

## 5. Rà soát Dependencies & Kiểm tra Bảo mật (`W15`)

Kiểm tra thực tế trong container Docker (`node:22-alpine`, `pnpm@10.11.0`):
1. **Tracked `.env` guard:** `git ls-files -- '.env' '.env.*' ':!.env.example'` trả rỗng (`0` file secret bị commit).
2. **`NEXT_PUBLIC_*` secret guard:** Kiểm tra tĩnh bởi `eslint.config.mjs` (`GLOBAL_RESTRICTED_SYNTAX`) và `.github/workflows/ci.yml` (`0` vi phạm).
3. **Kết quả `pnpm audit --prod --audit-level=moderate`:**
   - **Core runtime frameworks (`next@16.5.3`, `react@19`, `lucide-react`, `astronomy-engine`, `ajv`):** `0` lỗ hổng được báo cáo.
   - **3 cảnh báo `high` gián tiếp/tồn đọng đã đánh giá rủi ro:**
     - `zod < 4.6.6` (`GHSA-mrhx-c7xc-m3w5` — oversized collections memory exhaustion): `apps/web` chỉ dùng `zod@3` để validate các scalar string ngắn (`year`, `month`, `lunarYear`) sau lớp chặn `MAX_REQUEST_URL_LENGTH = 512` nên không bị kích hoạt vector collection lớn; lộ trình nâng cấp `zod@4` ghi nhận làm task nâng cấp phụ thuộc riêng để tránh breaking changes trong MVP.
     - `mysql2 <= 3.24.6` (`GHSA-f763-mv98-7rv9` — transitive qua `prisma`): runtime MySQL dùng `@prisma/adapter-mariadb` với truy vấn parameterized của Prisma, `NO_BACKSLASH_ESCAPES` không bật mặc định trên MySQL 8.4, và user runtime `lichviet_ro` chỉ có quyền `SELECT`.
     - `effect <= 3.22.0` (`GHSA-7589-6fvf-x4pw` — transitive qua `@prisma/config` CLI): chỉ nằm ở lớp CLI cấu hình Prisma, không chạy trong HTTP request path.
   - **10 cảnh báo trong `devDependencies` (`vitest`, `tinypool`, `@vitest/mocker`, `glob`, `minimatch`):** chỉ phục vụ test runner ở dev/CI, không có mặt trong production image (`Dockerfile` multi-stage `runner`).

---

## 6. Kế hoạch Giám sát (`/healthz` & Monitoring Plan)

### 6.1 Endpoint `GET /healthz`
- Đánh dấu `force-dynamic`, luôn trả `Cache-Control: no-store` và `X-Robots-Tag: noindex, nofollow`, không bao giờ trả `DATABASE_URL`, host, port hay stack trace:

| Trạng thái hệ thống | HTTP Status | `status` | `reason` | Header bổ sung | Hành vi vận hành |
|---|---|---|---|---|---|
| Engine & `RuleRepository` bình thường | **`200`** | `"ok"` | — | — | Phục vụ bình thường. |
| Repository lỗi nhưng còn LKG hợp lệ `<= 15 phút` | **`200`** | `"degraded"` | `"lkg-active"` | `X-Health-Status: degraded` | Docker/orchestrator **không** restart làm mất LKG RAM; monitor bắt JSON `.status !== "ok"` phát cảnh báo ngay. |
| Cold-start lỗi, quá `15 phút` LKG, hoặc repository lỗi không có LKG | **`503`** | `"unavailable"` | — | — | Cảnh báo Critical; web trả `503 DATA_UNAVAILABLE`, **tuyệt đối không bịa ngày âm giả**. |

### 6.2 Ngưỡng Cảnh báo Đề xuất
- **Critical (1–2 phút):** `/healthz` trả HTTP `503` liên tiếp 2 lần hoặc `.status === "unavailable"`.
- **Warning / High (ngay lập tức):** `/healthz` trả `.status === "degraded"` (`X-Health-Status: degraded`), hoặc tỷ lệ `500`/`503` vượt `1%` trong 5 phút.
- **Abuse Warning:** Log `api.rate_limit.exceeded` hoặc `api.request.rejected_abuse` tăng đột biến → kiểm tra access log (đã ẩn danh IP) tại Edge Nginx để siết `limit_req`.
- **Capacity & TLS:** Disk volume > `80%`, RAM container > `85%`, chứng chỉ TLS còn `< 14` ngày.

---

## 7. Runbooks Xử lý Sự cố (`Docker-first`)

### Runbook A — MySQL Gián đoạn hoặc Hết hạn LKG (`15 phút`)
1. Kiểm tra trạng thái container và `/healthz`:
   ```bash
   docker compose ps
   docker compose exec -T app wget -qO- http://127.0.0.1:3000/healthz
   ```
2. Kiểm tra log `mysql` và `app` (đã redacted): `docker compose logs --tail=100 mysql app`.
3. Nếu MySQL cần thời gian phục hồi > `15 phút`, bật chế độ fallback file tĩnh khẩn cấp (`ADR-DB-001`):
   - Cập nhật `RULE_REPO_MODE=file` cho service `app` và khởi động lại `app`:
     `docker compose up -d app`
   - Xác minh `/healthz` trả `"status": "ok"`, `"repositoryMode": "file"` và trang `/` hiển thị đúng `rulesVersion` đang hoạt động.
4. Sau khi MySQL khỏe lại và vượt qua `make test-db` / kiểm tra dữ liệu, đưa `RULE_REPO_MODE=mysql` trở lại.

### Runbook B — Rollback Dữ liệu Lễ / `FR-07` (`< 10 giây`, Zero Downtime)
1. Rollback `active_rule_version` về phiên bản `published` ổn định liền trước (dùng `MIGRATOR_DATABASE_URL` từ terminal quản trị):
   ```bash
   make calendar-rollback ARGS="--to <previous_version> --retire-current --actor ops"
   ```
2. Làm mới snapshot RAM & Next.js cache ngay lập tức qua endpoint nội bộ (từ loopback/mạng nội bộ):
   ```bash
   curl -fsS -X POST http://127.0.0.1:3000/api/internal/revalidate \
     -H "Authorization: Bearer ${INTERNAL_REVALIDATE_TOKEN}"
   ```
3. Kiểm tra `/api/v1/calendar/meta` xác nhận `data.rulesVersion` đã quay về phiên bản mục tiêu.

### Runbook C — Backup & Restore Drill (`make db-backup-drill`)
- Chạy diễn tập định kỳ trước mỗi đợt nâng cấp schema hoặc thay đổi dữ liệu lớn:
  ```bash
  make db-backup-drill
  ```
- Script kiểm tra kết xuất `mysqldump`, xác minh checksum SHA-256, phục hồi vào database kiểm thử sạch (`lich_viet_restore_test`), đối chiếu dữ liệu và tự dọn dẹp.

---

## 8. Danh mục Biến Môi trường An toàn (Tham chiếu `.env.example`)

| Biến | Nhạy cảm? | Mặc định an toàn | Ghi chú bảo mật |
|---|---|---|---|
| `APP_ENV` | Không | `local` | Chỉ chấp nhận `local \| staging \| production`; giá trị lạ fallback về `local`. |
| `SITE_URL` | Không | `http://localhost:3000` | Origin canonical duy nhất cho SEO/sitemap. |
| `ALLOW_INDEXING` | Không | `false` | Chỉ `true` khi `APP_ENV=production` và đã qua `R03`/`R05`. |
| `RULE_REPO_MODE` | Không | `mysql` | Chuyển `file` chỉ khi fallback sự cố DB. |
| `TRUST_PROXY` | Không | `false` | Chỉ đặt `true` khi chạy sau Nginx reverse proxy tin cậy thiết lập `X-Real-IP` / `X-Forwarded-For`. |
| `RATE_LIMIT_ENABLED` | Không | `true` | Đặt `false` chỉ cho benchmark/test nội bộ có kiểm soát. |
| `RATE_LIMIT_MAX_REQUESTS` | Không | `120` | Giới hạn request mỗi cửa sổ thời gian per client key. |
| `RATE_LIMIT_WINDOW_MS` | Không | `60000` | Độ dài cửa sổ trượt (ms). |
| `SUPPORT_EMAIL` | Tùy chọn | *(unset)* | Chỉ đọc phía server (`readSupportEmailFromEnv`); không dùng `NEXT_PUBLIC_`. |
| `DATABASE_URL` | **Secret** | — | Tài khoản `lichviet_ro` (`SELECT` only 7 bảng `DATA-REF`). |
| `MIGRATOR_DATABASE_URL` | **Secret** | — | Tài khoản `lichviet_migrator`; **chỉ** dùng cho CLI migrate/import/publish/rollback. |
| `INTERNAL_REVALIDATE_TOKEN` | **Secret** | — | Token >= 32 ký tự cho `POST /api/internal/revalidate`. |
