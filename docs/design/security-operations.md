# Thiết kế Bảo mật, Quyền riêng tư và Vận hành — Lịch Việt

- **Task ID:** `S14`
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Proposed` (Chờ Reviewer Agent kiểm định độc lập và Chủ dự án phê duyệt tại `S15` / `G02`; các quyết định triển khai hạ tầng/ngân sách chốt tiếp tại `R01`–`R05`)**
- **Phạm vi Phase:** Design Phase trước `G02` — đặc tả Threat Model (date/route, resource abuse, XSS/SQLi, Host Header, secrets), kiểm soát ứng dụng & Edge (security headers, CSP, rate limiting, secret management, supply-chain/Docker), Privacy-by-Design & Logging (`NFR-12`), HTTPS/Stage-Prod isolation, Monitoring/`/healthz`, Backup/Rollback đa tầng, Hàng rào kích hoạt cho DB/Auth/CMS/API tương lai (`P1`–`P3`), và Ma trận `Risk → Control → Test`; **KHÔNG** viết production code, **KHÔNG** tạo config hạ tầng thật hay triển khai công khai trước `G02` / `R05`.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL, §4.1–§4.5, §6.2–§6.4, §7.1–§7.4, §15.2–§15.3)
  - [00-product-brief.md](../00-product-brief.md) (`A01` — `DONE`)
  - [traceability.md](../requirements/traceability.md) (`A03` — `DONE`: `NFR-09`, `NFR-10`, `NFR-12`, `TC-003`, `TC-010`, `TC-019`, `TC-020`, `TC-023`)
  - [decision-log.md](../project/decision-log.md) (`A04`, `S08` — `DONE`)
  - [01-system-design.md](../01-system-design.md) & [ADR-003-004.md](../adr/ADR-003-004.md) (`S06` — `DONE`)
  - [ADR-DB-001.md](../adr/ADR-DB-001.md) (`S08` — `DONE`, Chế độ B MySQL 8.x + Prisma `Accepted`)
  - [database-physical-design.md](./database-physical-design.md) (`S10` — `DONE`)
  - [interfaces.md](./interfaces.md) & [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml) (`S11` — `DONE`)
  - [routing-seo.md](./routing-seo.md) (`S12` — `DONE`)
  - [render-cache.md](./render-cache.md) (`S13` — `DONE`)

---

## 1. Mục tiêu, Phạm vi & Ranh giới Tin cậy (`Trust Boundaries`)

### 1.1 Mục tiêu Bảo mật, Riêng tư & Vận hành của MVP (`P0`)
Dựa trên kiến trúc **Next.js Full-stack Modular Monolith + Pure TypeScript Calendar Engine + MySQL 8.x (`ADR-DB-001` Chế độ B)** vận hành theo mô hình **Docker-first** trên **VPS + Docker + Nginx (`ADR-013`)**:

1. **Bề mặt tấn công tối giản, không dữ liệu nhạy cảm cá nhân (`NFR-12`):** MVP là ứng dụng tra cứu lịch công khai read-only, không có đăng nhập, không thu thập PII (tên, email, số điện thoại, vị trí chính xác), không chạy tác vụ ghi DB từ HTTP traffic công cộng (`lichviet_ro` chỉ có quyền `SELECT`).
2. **Bảo vệ tính đúng đắn & toàn vẹn dữ liệu lịch (`NFR-01`, `NFR-10`):** Chặn mọi đầu vào sai định dạng hoặc vượt phạm vi ngay ở ranh giới HTTP/Route (`404` SSR / `422` API), cấm silent date normalization, chống đầu độc canonical URL (`Host Header Injection`), và cách ly hoàn toàn `draft` rules khỏi runtime public.
3. **Sẵn sàng vận hành, phục hồi nhanh và không tự ý công khai (`NFR-09`, `AC 2`):** Thiết kế rõ `/healthz`, structured logging có `X-Request-Id` đã làm sạch PII/secrets, giới hạn tốc độ (`429`), bảo vệ Staging khỏi Google/người lạ, backup/rollback 3 lớp và thiết lập hàng rào phê duyệt bắt buộc trước mọi triển khai công khai hoặc mở rộng `P1`–`P3`.

### 1.2 Sơ đồ Vùng Tin cậy & Lưu lượng (`Trust Boundaries`)

```mermaid
flowchart TB
  subgraph Z0["Zone 0 — Untrusted Internet"]
    USR["Browser người dùng & Search Crawlers"]
    BOT["Automated Scrapers / Fuzzers / Attackers"]
  end

  subgraph Z1["Zone 1 — Public Edge (Nginx Reverse Proxy Container)"]
    NGINX["Nginx (TLS 1.2/1.3, Security Headers,\nRate Limit Tier 1, Host Allowlist,\nStaging Auth + X-Robots-Tag,\nChặn /api/internal/* -> 403/404)"]
  end

  subgraph Z2["Zone 2 — Private Docker Network (lich-viet-net)"]
    APP["Container: app (Next.js Runtime, non-root UID 1001)\n- WebRouteParser & Zod Validation\n- CalendarService + Pure CalendarEngine\n- Rate Limit Tier 2 & Sanitized ErrorMapper\n- /healthz & /api/internal/cache/invalidate"]
    SEED["Read-only Image Data (data/calendar/)\n(Audit source & fallback RULE_REPO_MODE=file)"]
  end

  subgraph Z3["Zone 3 — Data & Admin Plane (Private Only, Không Expose Internet)"]
    DB[("Container: mysql (MySQL 8.x LTS, Port 3306 nội bộ)\nUser runtime: lichviet_ro (SELECT only 7 bảng DATA-REF)")]
    OPS["Admin / CI Runner (SSH / Private Runner)\nUser: lichviet_migrator & lichviet_backup\n(migrate deploy, import, publish/rollback, mysqldump)"]
  end

  USR -- "HTTPS 443" --> NGINX
  BOT -- "HTTPS 443 (Blocked/Rate-Limited)" --> NGINX
  NGINX -- "HTTP nội bộ -> app:3000\n(Gắn X-Request-Id, X-Forwarded-For)" --> APP
  APP -- "SELECT only (lichviet_ro)\nTLS/Private Bridge TCP 3306" --> DB
  APP -. "Chỉ đọc khi RULE_REPO_MODE=file" .-> SEED
  OPS -- "Private SSH/Docker exec\n(lichviet_migrator / lichviet_backup)" --> DB
  OPS -- "Loopback/Private + X-Internal-Token" --> APP
```

---

## 2. Threat Model Chi tiết (`Date`, `Route`, `Resource Abuse`, `XSS`, `Supply Chain`)

Áp dụng mô hình **STRIDE** thu gọn cho từng bề mặt tấn công thực tế của Lịch Việt ở MVP:

| Mã Threat | Nhóm đe dọa | Kịch bản Tấn công Cụ thể | Mức độ Rủi ro | Biện pháp Kiểm soát Bắt buộc (`Controls`) |
|---|---|---|---|---|
| **`TH-01`** | **Date & Route Tampering / Validation Bypass** | Gửi `/lich-ngay/2026-02-31`, `/lich-ngay/1900-02-29`, `/lich-thang/2026/13`, `/api/v1/calendar/convert/lunar-to-solar?year=2026&month=13&day=35` hoặc thiếu `isLeapMonth`; gửi `Infinity`, `NaN`, số thập phân `2026.5`, Unicode digits, hoặc `?day=1&day=2` lặp param. | **Cao** *(làm sai lịch hoặc crash engine)* | 1. **Lớp 1 (`WebRouteParser` & `Zod`):** Regex chặt (`^\d{4}-\d{2}-\d{2}$`, `^\d{4}$`, `^(0[1-9]\|1[0-2])$`), `Number.isSafeInteger`, reject mảng query lặp (`?day=1&day=2`).<br>2. **Lớp 2–4 (`CalendarEngine`):** Validate Gregorian & lịch âm strict; **cấm silent normalize**; cấm `month = 13`. Trả `404` (SSR) / `422` (API). |
| **`TH-02`** | **Host Header Injection & Open Redirect** | Giả mạo header `Host: evil.com` hoặc `X-Forwarded-Host: evil.com` để đầu độc `<link rel="canonical">`, `og:url`, `<loc>` trong `/sitemap.xml`, hoặc biến redirect `308` (`/lich-thang/2026/2` → `/lich-thang/2026/02`) thành Open Redirect sang domain lạ (vd: `//evil.com`). | **Cao** *(SEO poisoning & phishing)* | 1. Canonical, `metadataBase`, OG và Sitemap **tuyệt đối chỉ dùng biến môi trường `SITE_URL`**, cấm đọc `req.headers.host` (`S12` §5.3).<br>2. Nginx từ chối request có `Host` không nằm trong `server_name` allowlist (`444`/`400`).<br>3. Redirect `308` của Next.js chỉ dựng relative path bắt đầu bằng `/` đơn (không bắt đầu bằng `//` hay `http`). |
| **`TH-03`** | **Resource Abuse / DoS qua 200 năm & Cache Busting** | Bot cào hàng loạt `73.049` URL `/lich-ngay/1901-01-01`..`2100-12-31`, gọi liên tục `/api/v1/calendar/years/2026`, hoặc thêm query ngẫu nhiên (`/?cb=1`, `/?cb=2`, `/lich-ngay/2026-12-18?v=999`) để xuyên thủng Proxy Cache và làm quá tải CPU/Next.js Data Cache. | **Cao** *(Availability `NFR-09`)* | 1. **Rate Limit 2 tầng** (Nginx `limit_req` + App Route Handler limiter) trả `429 RATE_LIMITED`.<br>2. **Không `generateStaticParams` 73.000 ngày** (`S12`); Next.js Data Cache lưu theo `(date, rulesVersion)` đã chuẩn hóa, **bỏ qua query rác** không nằm trong whitelist (`day`, `category`) khi tính cache key.<br>3. Giới hạn kích thước Data Cache Next.js & memory container (`mem_limit`).<br>4. `getYearOverview` dùng tính toán nhẹ, cấm vòng lặp `getDayInfo` 365 lần (`S13`). |
| **`TH-04`** | **Midnight & Publish Thundering Herd** | Hàng nghìn browser đang mở `/` đồng loạt gọi `/api/v1/calendar/today` đúng `00:00:01 VN`, hoặc 100 request đồng thời gặp cache miss sau publish `RuleVersion` mới gây nghẽn MySQL. | **Trung bình** | 1. Client midnight timer cộng thêm **random jitter `0..2000ms`** (`S13` §10.2).<br>2. Tầng 1 `RuleSnapshotResolver` dùng **`singleflight` (in-flight Promise dedup)** và `POINTER_PROBE_TTL_MS = 30s` (`S13` §6.2). |
| **`TH-05`** | **XSS (Reflected / Stored) & JSON-LD Script Injection** | Phản chiếu chuỗi query lỗi (`?day=<script>...`, `?category="><img...>`) hoặc tham số URL vào HTML/metadata/JSON-LD, hoặc nội dung từ `RuleSource.title`/`HolidayRule.title` (nếu bị chỉnh sửa xấu) chèn HTML/script. | **Trung bình–Cao** | 1. **Cấm phản chiếu input thô** từ URL/query vào DOM, `<title>`, thông báo lỗi, hoặc `metadata`. Mọi error message là **chuỗi hằng tiếng Việt định sẵn** theo `ApiErrorCode` (`S11`).<br>2. Không dùng `dangerouslySetInnerHTML` cho dữ liệu lịch/lễ.<br>3. Khi serialize JSON-LD (`<script type="application/ld+json">`), bắt buộc escape `<` thành `\u003c` (và `>`/`&` hoặc `</script>`).<br>4. Áp dụng **CSP** chặt (`§3.2`). |
| **`TH-06`** | **SQL Injection & Lộ Thông tin Nội bộ (`500`/`503`)** | Chèn payload SQL vào params API hoặc kích hoạt lỗi kết nối MySQL/Prisma để dò tên bảng, version DB, `DATABASE_URL`, đường dẫn file server qua response lỗi. | **Cao** | 1. **100% Prisma parameterized queries**; cấm `$queryRawUnsafe` (`S10` §6.2).<br>2. Tài khoản runtime `lichviet_ro` chỉ có `SELECT` trên 7 bảng `DATA-REF` (không có quyền ghi/DDL).<br>3. Mọi exception Prisma/MySQL bị bắt tại `RuleRepository`/`ErrorMapper` và sanitize thành `503 DATA_UNAVAILABLE` hoặc `500 INTERNAL_ERROR` chỉ kèm `requestId` (`TC-020`). |
| **`TH-07`** | **Lạm dụng Endpoint Nội bộ & Giả mạo Cache Invalidation** | Kẻ tấn công bên ngoài gọi `POST /api/internal/cache/invalidate` để ép xóa cache liên tục (Cache Purge DoS) hoặc dò `/healthz` để thu thập chi tiết hạ tầng. | **Trung bình** | 1. Nginx **chặn cứng `403`/`404`** mọi path `/api/internal/*` từ ngoài Internet.<br>2. Route Handler kiểm tra IP nguồn (loopback/private CIDR) **và** xác thực header `X-Internal-Token` bằng `crypto.timingSafeEqual` với `INTERNAL_REVALIDATE_TOKEN` (`S13` §7.1).<br>3. `/healthz` chỉ trả `status`, `checks.engine/repository`, `repositoryMode`, `rulesVersion`, `timestampUtc` — không trả `DATABASE_URL`, host, port hay error stack (`calendar-v1.yaml`). |
| **`TH-08`** | **Secret / Credential Leak & Bundle Exposure** | Lộ `DATABASE_URL`, `MIGRATOR_DATABASE_URL`, `INTERNAL_REVALIDATE_TOKEN` qua Git commit `.env`, qua tiền tố `NEXT_PUBLIC_`, qua log ứng dụng, hoặc import nhầm `@prisma/client` / `src/server/*` vào Client Component. | **Cao** | 1. `.env` trong `.gitignore`; chỉ commit `.env.example` placeholder; pre-commit/CI secret scan (`gitleaks` hoặc pattern check).<br>2. ESLint `no-restricted-imports` cấm client layers & `calendar-engine` import `@prisma/client`, `src/server/*`, `fs`, `process.env`.<br>3. Redact toàn bộ secret/connection string trong logger (`§4.2`). |
| **`TH-09`** | **Supply Chain, Dependency CVE & Container Breakout** | Thư viện npm có mã độc/CVE nghiêm trọng, license không tương thích (`GPL` nhúng vào app hoặc phi thương mại như `astronomy` copy sai), hoặc container `app` chạy quyền `root`. | **Trung bình** | 1. Khóa phiên bản qua `pnpm-lock.yaml`, chạy `pnpm install --frozen-lockfile` và `pnpm audit` trong CI (`F02`).<br>2. Kiểm duyệt license trước khi thêm package (ưu tiên `MIT`/`Apache-2.0`/`ISC`; như đã kiểm tra `astronomy-engine` MIT ở `S02`/`S06`).<br>3. Container `app` chạy **non-root user** (`UID 1001`), multi-stage Dockerfile không chứa toolchain thừa, `data/calendar/` gắn read-only (`0444`/`0555`). |
| **`TH-10`** | **Staging Exposure & Premature Indexing** | Search engine hoặc người dùng công cộng truy cập vào môi trường Staging/Preview khi dữ liệu lịch/UI chưa qua UAT (`Q09`/`R03`), gây index sai hoặc lộ bản chưa duyệt. | **Trung bình** | Phòng vệ **4 lớp `noindex`** (`S12` §6.3) + **Edge Access Control** (HTTP Basic Auth / VPN / IP allowlist tại Nginx Staging) + không công khai domain/IP staging trước khi được duyệt (`§5.1`). |

---

## 3. Kiểm soát Ứng dụng, Security Headers, Rate Limiting & Secrets

### 3.1 Chính sách Security Headers (Nginx Edge + Next.js `next.config`)
Mọi HTTP response từ Lịch Việt phải mang các header bảo mật sau (cấu hình thống nhất tại Nginx hoặc Next.js `headers()` ở `W15`, tránh phát trùng lặp xung đột):

| Header | Giá trị Đề xuất (`MVP P0`) | Phạm vi Áp dụng | Mục đích & Lưu ý Triển khai |
|---|---|---|---|
| **`Content-Security-Policy`** | `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests` *(tiến tới nonce-based `script-src` nếu Next.js SSR dynamic hoàn toàn không cần `'unsafe-inline'`; xem `D-S14-01`)* | Tất cả trang HTML `SCR-00`–`SCR-07` | Chống XSS, chặn nhúng iframe (`Clickjacking`), chặn exfiltration qua `connect-src` lạ. Font tiếng Việt (`Be Vietnam Pro` đề xuất ở `U02`) nên **self-host** qua `next/font/google` (tự đóng gói local lúc build) để không cần mở `fonts.googleapis.com` / `fonts.gstatic.com` ở runtime (`NFR-09`, `NFR-12`)! |
| **`Strict-Transport-Security`** | `max-age=31536000; includeSubDomains` *(chỉ bật ở **Production** sau khi verify HTTPS ổn định tại `R03`–`R05`; không bật `preload` vội)* | Production HTTPS | Ép trình duyệt luôn dùng HTTPS, chống SSL stripping. |
| **`X-Content-Type-Options`** | `nosniff` | Toàn bộ Web + `/api/v1/*` | Ngăn browser đoán MIME type sai. |
| **`X-Frame-Options`** | `DENY` | Toàn bộ Web | Bảo vệ lớp 2 bên cạnh CSP `frame-ancestors 'none'`. |
| **`Referrer-Policy`** | `strict-origin-when-cross-origin` | Toàn bộ Web + API | Không rò rỉ URL query (`?day=`, `?category=`) sang domain ngoài nếu có link tham chiếu nguồn (`RuleSource.referenceUrl`). |
| **`Permissions-Policy`** | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` | Toàn bộ Web | Tắt các API nhạy cảm chưa dùng ở MVP (`FR-13` Weather thuộc `P2` chưa bật `geolocation`). |
| **`X-Robots-Tag`** | - API/Health: `noindex, nofollow`<br>- Error `404`/`500`/`503`: `noindex, nofollow`<br>- Staging/Preview: `noindex, nofollow, noarchive` | Theo route & môi trường (`S12`) | Ngăn crawler index JSON API, trang lỗi và bản Staging. |
| **`Cross-Origin-Opener-Policy`** | `same-origin` | Trang HTML Web | Cách ly browsing context. |

> **Lưu ý về CSRF & CORS (`S11`, `S14`):**
> - Ở MVP (`P0`), toàn bộ `/api/v1/calendar/*` là **GET read-only, không có cookie phiên/auth, không có mutation**. Không bật wildcard `Access-Control-Allow-Origin: *` ở MVP để giữ đúng phạm vi `same-origin` (`ADR-API-001`).
> - Riêng `POST /api/internal/cache/invalidate` không dành cho browser; xác thực bằng private network + `X-Internal-Token` (không dùng cookie), nên miễn nhiễm CSRF trình duyệt.

### 3.2 Chiến lược Rate Limiting 2 Tầng (`Nginx` + `Route Handler`) (`D-S14-01` `Proposed`)

Để vừa chống scrape/DoS hiệu quả ở ranh giới mạng, vừa đảm bảo `/api/v1` trả đúng JSON chuẩn `429 RATE_LIMITED` (kèm `Retry-After` và `X-Request-Id` theo `calendar-v1.yaml`), áp dụng kiến trúc 2 tầng (không dùng Redis ở MVP theo `ADR-003`):

| Tầng | Nhóm Route / Endpoint | Ngưỡng Đề xuất (`Proposed`) | Phản hồi Khi Vượt ngưỡng |
|---|---|---|---|
| **Tầng 1 — Edge (Nginx `limit_req_zone`)** | **Group A — API (`/api/v1/calendar/*`)** | `20 req/s` per IP, `burst=40`, `nodelay` *(trung bình ~120–300 req/phút cho tương tác UI/converter)* | HTTP **`429`** JSON `{"error":{"code":"RATE_LIMITED","message":"Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút."},"meta":{"requestId":"$request_id"}}` + `Retry-After: 60` + `Cache-Control: no-store`. |
| **Tầng 1 — Edge (Nginx)** | **Group B — SSR Calendar Pages (`/`, `/lich-ngay/*`, `/lich-thang/*`, `/lich-nam/*`, `/ngay-le/*`)** | `30 req/s` per IP, `burst=60` *(cho phép tải song song tài nguyên + crawl hợp lý; không chặn nhầm Googlebot hợp lệ — cấu hình allow/ngưỡng cao hơn nếu verified crawler)* | HTTP **`429`** (trang thông báo tiếng Việt nhẹ + `Retry-After: 30`, `Cache-Control: no-store`). |
| **Tầng 1 — Edge (Nginx)** | **Group C — `/api/internal/*`** | **Chặn `100%`** (`location ^~ /api/internal/ { return 404; }`) tại server block công khai. | Không thể tiếp cận từ Internet. |
| **Tầng 1 — Edge (Nginx)** | **Group D — `/healthz`** | Chỉ cho phép `127.0.0.1` + dải IP monitoring nội bộ/trusted (hoặc giới hạn chặt `10 req/min` nếu uptime monitor từ ngoài). | `403` hoặc `429`. |
| **Tầng 2 — App (`apps/web` Route Handler)** | **`/api/v1/calendar/convert/*` & `/days/*`, `/months/*`, `/years/*`, `/holidays/*`** | Sliding-window / Token-bucket in-memory nhẹ (LRU giới hạn tối đa `10_000` keys chống OOM): `120 req/min` per client key (chỉ tin cậy `X-Real-IP` từ Nginx proxy nội bộ). | Gọi `ErrorMapper` trả chuẩn `429 RATE_LIMITED` + `Retry-After` + `X-Request-Id` (đảm bảo kể cả khi chạy dev/staging không qua Nginx hoặc test E2E vẫn có contract `429` test được). |

### 3.3 Quản lý Secrets, Biến Môi trường & Kiểm soát Ranh giới Code (`D-S14-02` `Proposed`)

1. **Nguyên tắc bất biến:**
   - Tuyệt đối **không** commit `.env`, file dump DB chứa credential, private key TLS, hoặc token vào Git. Chỉ commit `.env.example` với giá trị placeholder rõ ràng (vd: `CHANGE_ME_LOCAL_ONLY`).
   - Tuyệt đối **không** gắn tiền tố `NEXT_PUBLIC_` cho bất kỳ secret, URL database hay internal token nào.
2. **Danh mục Biến Môi trường Chính thức (MVP):**

| Tên Biến | Phân loại | Nơi sử dụng | Yêu cầu Bảo mật & Xác thực |
|---|---|---|---|
| `APP_ENV` | Config | Next.js + SEO | `local \| staging \| production` (mặc định an toàn: `local` nếu thiếu, không bật `index` nếu khác `production`). |
| `SITE_URL` | Config | Canonical, OG, Sitemap, `robots.txt` | URL gốc hợp lệ (`https://...` ở staging/prod); bắt buộc thay cho `req.headers.host`. |
| `ALLOW_INDEXING` | Config | Next.js metadata, `robots.txt`, Middleware | `"true"` chỉ khi `APP_ENV=production` và đã qua UAT `R03`; mặc định `"false"`. |
| `RULE_REPO_MODE` | Config | `RuleRepository` factory | `"mysql"` (mặc định `ADR-DB-001` Chế độ B) hoặc `"file"` (fallback khẩn cấp). |
| `DATABASE_URL` | **Secret** | Next.js Server runtime (`app` container) | Dùng tài khoản **`lichviet_ro`** (`SELECT` only trên 7 bảng `DATA-REF`). |
| `MIGRATOR_DATABASE_URL` | **Secret (Privileged)** | Chỉ CLI `migrate`, `calendar:import`, `publish`, `rollback` | Dùng tài khoản **`lichviet_migrator`**; **KHÔNG** cấp vào env container web runtime phục vụ HTTP traffic thường ngày. |
| `MYSQL_ROOT_PASSWORD` / `MYSQL_PASSWORD` | **Secret** | Chỉ container `mysql` lúc init | Mật khẩu mạnh ngẫu nhiên tối thiểu 24 ký tự; nạp qua `.env` trên VPS (`chmod 600`) hoặc Docker secrets, không hardcode trong `docker-compose.yml`. |
| `INTERNAL_REVALIDATE_TOKEN` | **Secret** | Next.js `/api/internal/cache/invalidate` & Release CLI | Chuỗi ngẫu nhiên >= 32 bytes hex/base64; rotate định kỳ hoặc sau mỗi sự cố; so sánh constant-time (`timingSafeEqual`). |
| `BACKUP_ENCRYPTION_PASSPHRASE` | **Secret (Future `P2`)** | Cron/Script backup khi bật `P2` | Chưa bắt buộc ở MVP (chỉ có `DATA-REF` công khai), **bắt buộc** trước khi lưu bất kỳ PII nào (`users`, `reminders`). |

3. **Kiểm soát Supply Chain & Docker Security (`F01`, `F02`, `R02`):**
   - **ESLint Boundary Rule (`F02`):** Chặn cứng `apps/web/src/features/**`, `apps/web/src/components/**`, `apps/web/src/lib/**`, `packages/calendar-engine/**` import `@prisma/client`, `mysql2`, `apps/web/src/server/**`, hoặc đọc `process.env` trực tiếp (trừ cấu hình client an toàn đã whitelist).
   - **Dependency & License Gate:** Mọi PR thêm dependency vào `package.json` phải kiểm tra license (`MIT`/`Apache-2.0`/`ISC`/`BSD`) và chạy `pnpm audit --audit-level=high`; CI fail khi có lỗ hổng `critical`/`high` chưa có bản vá hoặc ngoại lệ có thời hạn được ghi nhận.
   - **Container Hardening (`F01` / `R02`):**
     - `Dockerfile` dùng multi-stage build với Node.js LTS slim/alpine pin theo version ổn định; stage runner chạy với user non-root (`nextjs:nodejs`, UID/GID `1001`), bỏ package manager/build cache không cần thiết.
     - Thư mục `apps/web/data/calendar/` trong container `app` mang quyền read-only; container `app` có thể chạy `read_only: true` kết hợp `tmpfs` cho `/tmp` và thư mục cache Next.js `.next/cache` nếu triển khai VPS nâng cao ở `R02`.
     - Container `mysql` cấu hình `TZ=UTC` và `--default-time-zone='+00:00'` (`S10`), tuyệt đối **không** mở `ports: ["3306:3306"]` ra `0.0.0.0`.

---

## 4. Quyền riêng tư (`Privacy-by-Design`) & Chính sách Logging (`NFR-12`, `AC 1`)

### 4.1 Nguyên tắc Không Thu thập PII Không Cần thiết (`NFR-12`)
1. **Zero Auth / Zero Tracking PII ở MVP:**
   - Không có đăng ký, đăng nhập, hồ sơ người dùng, bình luận hay biểu mẫu thu thập email/SĐT.
   - Không nhúng SDK quảng cáo, pixel theo dõi bên thứ ba, hay Google Analytics/analytics script thu thập fingerprint ở MVP (`00-product-brief.md` §3.1).
   - Không dùng cookie phiên hay `localStorage` để lưu định danh người dùng (`S13` §5.1).
2. **Minh bạch tại `/chinh-sach` (`SCR-07`):**
   - Trang `/chinh-sach` phải mô tả đúng sự thật kỹ thuật: ứng dụng không yêu cầu tài khoản, không lưu lịch sử tra cứu cá nhân lên máy chủ, chỉ ghi nhận nhật ký kỹ thuật hệ thống tối thiểu để đảm bảo an toàn và khắc phục sự cố trong thời gian ngắn hạn; khi có kênh email báo lỗi (`TBD-09`), nêu rõ người dùng chủ động gửi email mới phát sinh thông tin liên hệ.

### 4.2 Chuẩn Structured Logging, Correlation ID & Redaction (`D-S14-03` `Proposed`)

Mọi log từ Next.js server (`CalendarService`, Route Handlers, `RuleRepository`) xuất ra `stdout`/`stderr` dưới dạng **JSON 1 dòng (`structured logging`)** để Docker/VPS thu thập và lọc nhanh mà **không chứa PII hay secrets**:

```json
{
  "timestampUtc": "2026-12-18T02:21:51.123Z",
  "level": "WARN",
  "requestId": "req-9c1f2e3a-7d4b-4b2c-8f1a",
  "event": "calendar.repository.lkg_fallback",
  "route": "/api/v1/calendar/today",
  "method": "GET",
  "statusCode": 200,
  "durationMs": 14,
  "rulesVersion": "vn-cal-2026.1",
  "errorCode": "DATA_UNAVAILABLE"
}
```

**Quy tắc bắt buộc khi ghi Log:**
1. **Correlation ID (`X-Request-Id`):**
   - Nginx sinh `$request_id` (hoặc truyền tiếp nếu hợp lệ `^[a-zA-Z0-9-]{8,64}$`, từ chối ký tự lạ tránh Log Injection / CRLF Injection); Next.js Route Handler luôn trả header `X-Request-Id` và nhúng vào `meta.requestId` của JSON response (`S11`).
   - Khi người dùng gặp lỗi `500`/`503` trên `SCR-07`, màn hình hiển thị mã `requestId` ngắn để đối chiếu sự cố mà **không** hiển thị stack trace, SQL query hay đường dẫn mã nguồn (`TC-020`).
2. **Danh sách Cấm ghi vào Log (`Log Redaction Policy`):**
   - **Cấm tuyệt đối:** `DATABASE_URL`, `MIGRATOR_DATABASE_URL`, `X-Internal-Token`, `Authorization`, `Cookie`, mật khẩu, nội dung raw stack trace ra response HTTP.
   - **Ẩn danh hóa IP & Input:**
     - Application JSON logs **không** lưu địa chỉ IP đầy đủ, `User-Agent` thô chi tiết dễ fingerprint, hay full query string chưa lọc.
     - Nginx access log phục vụ bảo mật/chống DDoS áp dụng **mask IPv4 octet cuối** (`/24`, vd `203.113.152.0`) và **IPv6 `/48`** hoặc **rotation/xóa tự động sau tối đa `14–30` ngày** (`R02`–`R04`).
3. **Chống Log Flooding khi DB Outage:**
   - Khi MySQL gián đoạn và hệ thống chuyển sang LKG (`S13`), logger áp dụng **rate-limit log lỗi** (ví dụ ghi mức `ERROR` tối đa `1` lần mỗi `60` giây cho cùng loại lỗi kết nối DB) để tránh đầy ổ đĩa VPS vì hàng nghìn dòng log Prisma lặp lại.

---

## 5. Vận hành, Cô lập Môi trường, Monitoring, Backup & Rollback (`AC 2`)

### 5.1 Ma trận Cô lập Môi trường & Ràng buộc Không Tự ý Công khai (`AC 2`)

| Thuộc tính | `Local` (Docker-first Dev) | `Staging` (UAT nội bộ — `R02`/`R03`) | `Production` (`R05` — Sau duyệt) |
|---|---|---|---|
| **Mục đích** | Phát triển & test tự động (`F01`–`Q08`) | Kiểm thử tích hợp, `TC-023`, UAT Chủ dự án | Phục vụ người dùng & SEO công khai |
| **Cách truy cập mạng** | `127.0.0.1:3000` trên máy dev | **Bắt buộc bảo vệ Edge:** HTTP Basic Auth / IP Allowlist / VPN (không mở tự do cho công chúng) | Public HTTPS `443` (`HTTP 80` redirect `308` → `HTTPS`) |
| **Chính sách Index SEO** | `ALLOW_INDEXING=false` | **4 lớp `noindex`** (`S12` §6.3: Nginx header + Middleware + Meta + `Disallow: /`) | `ALLOW_INDEXING=true` theo ma trận chọn lọc 6 tầng (`S12` §5.2) |
| **MySQL Port `3306`** | Mạng Docker nội bộ (debug local tối đa `127.0.0.1:3306` qua override không commit làm default) | **Private Docker network `lich-viet-net` 100%** | **Private Docker network `lich-viet-net` 100%** |
| **Điều kiện Mở / Triển khai** | Developer chạy local qua `Makefile` | Sau `G02`, `W15`, `F02` và **`R01` được Chủ dự án duyệt ngân sách/server** | **BẮT BUỘC có phê duyệt tường minh của Chủ dự án tại Gate `R05`** (`PLAN TASK.md` §7) |

> **Cam kết Chống Tự ý Công khai & Phát sinh Chi phí (`AGENTS.md`, `workflow.md`, `TASK/S14` AC):**
> - AI / Developer tuyệt đối **không** tự ý tạo VPS, đăng ký domain, mua chứng chỉ/dịch vụ trả phí, mở port public hoặc triển khai Staging/Production công khai khi chưa có phê duyệt rõ ràng của Chủ dự án tại `R01`, `R03` và `R05`.

### 5.2 Giám sát (`Monitoring`), Alerting & Quy ước `/healthz` (`D-S14-04` `Proposed`)

1. **Chuẩn hóa `/healthz` đồng bộ giữa `S10`, `S11` (`calendar-v1.yaml`) và `S13` (LKG Grace Window):**
   Mục tiêu tránh tình huống Docker `HEALTHCHECK` tự động restart container `app` trong lúc MySQL chập chờn ngắn (`< 15 phút`), vì restart `app` sẽ xóa mất **Last-Known-Good (LKG) `RuleSnapshot`** trong RAM (`S13` §8.2):

   | Trạng thái Hệ thống | `checks.engine` | `checks.repository` *(probe trực tiếp `SELECT 1` + `active_rule_version`)* | `HealthResponse.status` | HTTP Status `/healthz` | Hành vi Container & Alerting |
   |---|---|---|---|---|---|
   | **Khỏe mạnh bình thường** | `"up"` | `"up"` | `"ok"` | **`200`** | Bình thường. |
   | **DB gián đoạn ngắn nhưng `app` còn LKG hợp lệ trong `15 phút` (`LKG_GRACE_MS`)** | `"up"` | `"down"` | `"degraded"` | **`200`** *(kèm header `X-Health-Status: degraded`)* | Docker/Nginx **giữ container `app` sống** để phục vụ liên tục không rớt LKG; hệ thống monitoring kiểm tra JSON `.status !== "ok"` phát **Alert Warning/High ngay lập tức**. |
   | **Cold-start không có LKG, quá `15 phút` DB down, file fallback lỗi, hoặc Engine lỗi** | `"up"` hoặc `"down"` | `"down"` (hoặc `"up"` nếu lỗi Engine) | `"unavailable"` | **`503`** | Nginx/Uptime monitor báo **Critical Outage**; Traffic người dùng nhận `503 DATA_UNAVAILABLE` (`SCR-07`), **tuyệt đối không bịa ngày âm giả**. |

   *(Ghi chú tương thích `calendar-v1.yaml`: Schema `HealthResponse` của `S11` đã định nghĩa sẵn `status: enum [ok, degraded, unavailable]` và response `200` / `503`; quy ước trên khớp 100% schema OpenAPI hiện có và giải quyết điểm để mở của `S13` §8.2.)*

2. **Chỉ số Giám sát & Ngưỡng Cảnh báo Đề xuất (`R02`–`R06`):**

| Nhóm Chỉ số | Chỉ số Theo dõi | Ngưỡng Cảnh báo (`Alert`) | Cách Xử lý Ban đầu |
|---|---|---|---|
| **Availability** | `/healthz` (`status !== "ok"` hoặc `503` liên tiếp `2` lần / `60s`) | **Critical** (trong vòng 1–2 phút) | Kiểm tra container `mysql`, disk/OOM; nếu DB lỗi kéo dài chuyển `RULE_REPO_MODE=file` (`§5.3`). |
| **Error Rate** | Tỷ lệ HTTP `500` / `503` trên tổng request `> 1%` trong `5 phút` | **High / Critical** | Tra `requestId` trong JSON logs, xác định lỗi Engine hay DB. |
| **Abuse / Traffic** | Tỷ lệ HTTP `429` tăng đột biến (`> 50 req/phút` từ 1 subnet) hoặc `404` bất thường | **Warning** | Kiểm tra log Nginx đã mask IP; siết `limit_req` hoặc chặn pattern bot tại Edge. |
| **Latency / Performance** | `TTFB` p95 trên `/` hoặc `/api/v1/calendar/*` vượt `500ms` liên tục `5 phút` | **Warning** | Kiểm tra hit/miss cache L1/L2, CPU/RAM VPS, slow query MySQL (`Q1`–`Q7`). |
| **Infrastructure** | Dung lượng ổ đĩa VPS/Volume `> 80%`, RAM `> 85%`, chứng chỉ TLS còn `< 14 ngày` | **Warning / High** | Dọn log/backup cũ theo retention policy, kiểm tra Let's Encrypt/Certbot auto-renew. |

### 5.3 Chiến lược Backup, Restore & Rollback Đa tầng (`S10`, `S13`, `R04`)

| Tình huống Sự cố | Tầng Phục hồi / Rollback | Quy trình Thực thi (`Docker-first`) | Thời gian Phục hồi Mục tiêu |
|---|---|---|---|
| **1. Dữ liệu lễ/văn hóa vừa publish có sai sót** (`HolidayOverride` sai công văn, `FR-07` lỗi) | **Tầng Dữ liệu Snapshot (`active_rule_version`)** | Chạy CLI `calendar:rollback` (`lichviet_migrator`): chuyển `active_rule_version.rule_version_id` về `previous_version_id` trong 1 transaction, chuyển bản lỗi sang `retired`, gọi `POST /api/internal/cache/invalidate` (`S10` §7.3, `S13` §7). Bổ sung regression fixture trước khi phát hành bản vá mới. | **`< 10 giây`** (0 downtime, không rebuild app) |
| **2. Container `mysql` hỏng/treo quá `15 phút` LKG** | **Tầng Dự phòng Repository (`ADR-DB-001`)** | Chuyển biến môi trường `RULE_REPO_MODE=file` cho container `app` và restart `app` → đọc trực tiếp từ `data/calendar/` bản `published` đã đóng gói read-only trong image; sau đó phục hồi MySQL từ bản `mysqldump` gần nhất có kiểm `.sha256` (`S10` §8). | **`< 1 phút`** |
| **3. Bản phát hành code `app` mới lỗi / regression / broken migration** | **Tầng Ứng dụng & Container Image** | Nhờ quy ước migration **backward-compatible (expand-and-contract)** ở `S10` §7.1, ops chỉ cần re-deploy Docker image tag ổn định liền trước (`lichviet-web:<prev-sha>`) và gọi cache invalidation. Nếu buộc phải hạ DB, restore bản pre-change `mysqldump` trên DB sạch kiểm chứng rồi switch (`S10` §8.2). | **`1–3 phút`** |

---

## 6. Hàng rào Bảo vệ cho DB Mở rộng, Auth, CMS & API Tương lai (`AC 2` — Post-MVP Barriers)

Theo `ADR-DB-001` (`S08`), `S10` (§4 — 7 bảng dự phòng `P1`/`P2`), `S11` (§7 — `TRG-API-01..03`) và `PLAN TASK.md` (`X01`–`X11`), **tuyệt đối không triển khai các thành phần mở rộng này trong MVP**. Khi Chủ dự án chính thức phê duyệt kích hoạt từng Phase sau MVP, bắt buộc phải vượt qua **Hàng rào Bảo mật & Quyền riêng tư riêng (`Security & Privacy Barrier`)** tương ứng dưới đây trước khi viết dòng code hay tạo migration đầu tiên:

| Trigger / Backlog | Bảng DB / Chức năng Kích hoạt (`S10` / `S11`) | Hàng rào Bảo mật & Privacy Bắt buộc Phải Duyệt Trước Khi Code (`Gate`) |
|---|---|---|
| **`TRG-DB-03`** (`X03` / `FR-10`, `FR-11`) | **`content_articles`** (CMS Văn khấn, Phong tục) | 1. Markdown/HTML pipeline **bắt buộc qua sanitizer nghiêm ngặt** (hoặc render AST thuần React, cấm raw `<script>`/`<iframe>`/inline event) để chống **Stored XSS**.<br>2. Quy trình biên tập phân quyền rõ `draft → published → archived` + kiểm duyệt bản quyền nguồn (`RuleSource`). |
| **`TRG-DB-01` & `TRG-DB-05`** (`X05`–`X07` / `FR-15`) | **`users`**, **`user_settings`**, **`audit_logs`** (Tài khoản, RBAC, Admin) | 1. **Lập ADR Auth & Threat Model riêng (`X07`):** Chốt cơ chế xác thực (OIDC/Passkey/Email-OTP hoặc Argon2id + MFA bắt buộc cho `editor`/`admin`), `HttpOnly; Secure; SameSite=Lax` session cookie + CSRF token cho mọi mutation (`POST`/`PUT`/`DELETE`).<br>2. **Phân tách tài khoản MySQL mới (`lichviet_app_rw`):** Tuyệt đối không dùng chung user `lichviet_ro` của phần tra cứu lịch công khai; tách quyền theo bảng (chỉ được `INSERT`/`UPDATE` trên `users`/`user_settings`/`reminders`, chỉ `INSERT` append-only trên `audit_logs`, vẫn chỉ `SELECT` trên 7 bảng `DATA-REF`).<br>3. **Chính sách PII & Xóa tài khoản:** Quy trình xác minh email, ẩn danh/băm PII (`email`, `display_name`) sau thời hạn ân hạn `30` ngày khi user xóa tài khoản (`S10` §4.2), và cập nhật `/chinh-sach`. |
| **`TRG-DB-02`** (`X08` / `FR-14`) | **`reminders`**, **`user_devices`**, **`notifications`** (Nhắc lịch & Push) | 1. **Mã hóa Token Thiết bị (`endpoint_or_token_encrypted`):** Áp dụng AEAD (`AES-256-GCM`) với khóa quản lý tập trung & có cơ chế key rotation; tra cứu chỉ qua `token_hash` (SHA-256).<br>2. **Bảo vệ IDOR:** Mọi endpoint CRUD nhắc lịch phải kiểm tra ownership `WHERE id = ? AND user_id = session.userId`.<br>3. **Mã hóa Backup bắt buộc:** Mọi file `mysqldump` chứa bảng user/reminder **phải được mã hóa** (`age`/`GPG`) trước khi lưu ra volume/off-site (`S10` §8.1).<br>4. **Chống spam thông báo:** Dùng `dedup_key` unique và giới hạn quota nhắc lịch trên mỗi user/device. |
| **`TRG-API-01..03`** (`X10` / `P3`) | **Native Mobile App & Public Third-party REST API** | 1. **CORS Allowlist tường minh** (không bật `*` bừa bãi nếu kèm credentials).<br>2. **API Key / OAuth2 + Client Attestation** + tiered quota & rate limiting riêng cho từng consumer.<br>3. **Kiểm tra điều khoản bản quyền (`RuleSource.license`)** trước khi cho phép bên thứ ba tái phân phối dữ liệu lịch/lễ. |
| **`FR-13` / `FR-16`** (`X09`, `X11`) | **Thời tiết & Trợ lý AI / Quảng cáo** | 1. **Thời tiết (`X09`):** Chỉ dùng vị trí gần đúng (tỉnh/thành) khi có **opt-in consent rõ ràng**, không lưu lịch sử tọa độ chính xác.<br>2. **Trợ lý AI (`X11`):** AI chỉ đọc kết quả từ `CalendarEngine` và nguồn `published` (chống prompt injection, không tự bịa ngày âm); quảng cáo (nếu có) tách khỏi nội dung chính, đảm bảo CSP & không làm giảm CLS. |

---

## 7. Ma trận Truy vết `Risk → Control → Verification / Test Mapping` (`AC 1`)

| Risk ID | Mô tả Rủi ro / Threat | NFR / TC Gốc | Kiểm soát Thiết kế (`Control`) | Phương thức Kiểm chứng / Test (`F02`–`Q08`–`R03`) | Task Chịu trách nhiệm |
|---|---|---|---|---|---|
| **`RSK-01`** | Path/input ngày sai (`31/02`, `29/02/1900`, `month=13`, thiếu `isLeapMonth`) bị silent normalize | `NFR-01`, `NFR-10`, `TC-003`, `TC-010` | `WebRouteParser` + `Zod` + `CalendarEngine` validate 4 lớp, reject `404` (SSR) / `422` (API); DB `CHECK (month BETWEEN 1 AND 12)` (`S10`) | Unit/fuzz test route & converter (`C01`–`C05`, `W02`, `W10`, `Q08`), negative constraint test **`T-DB-02`** (`F03`) | `F03`, `C01`–`C05`, `W02`, `W10`, `Q08` |
| **`RSK-02`** | `Host Header Injection` đầu độc canonical, OG, sitemap hoặc Open Redirect | `NFR-03`, `NFR-10`, `TC-019` | Dùng duy nhất `SITE_URL` env; Nginx allowlist `server_name`; redirect `308` chỉ sinh relative path đơn `/` | Gửi `curl -H "Host: evil.com"` và `X-Forwarded-Host: evil.com` tới `/`, `/sitemap.xml`, `/lich-thang/2026/2` kiểm tra canonical/Location không chứa `evil.com` (`W14`, `Q08`) | `W14`, `W15`, `Q08`, `R02` |
| **`RSK-03`** | DoS / Scrape 200 năm hoặc cache-busting `?rand=1` làm sập app/DB | `NFR-05`, `NFR-09` | Rate limit 2 tầng (Nginx + Route Handler) trả `429 RATE_LIMITED`; Data Cache bỏ qua query ngoài whitelist; `singleflight` L1 + jitter midnight | Load/burst test `/api/v1/calendar/convert/*` & `/lich-ngay/*` xác nhận trả `429` + `Retry-After`; kiểm tra cache hit khi truyền `?utm_test=123` (`W15`, `Q08`) | `W15`, `Q08`, `R02` |
| **`RSK-04`** | XSS qua query URL (`?day=`, `?category=`), error page, hoặc JSON-LD injection | `NFR-10`, `TC-003` | Cấm phản chiếu raw input vào DOM/lỗi; escape `<` → `\u003c` trong JSON-LD; CSP + `X-Content-Type-Options: nosniff` | Payload fuzzing `<script>alert(1)</script>`, `</script><script>...` trên URL, `?day=`, `?category=`, API params; verify header CSP & escaped JSON-LD (`Q08`) | `W02`, `W14`, `W15`, `Q08` |
| **`RSK-05`** | SQL Injection hoặc dùng nhầm quyền DB ghi từ web traffic | `NFR-10` | 100% Prisma parameterized queries (cấm `$queryRawUnsafe`); user runtime `lichviet_ro` chỉ có `SELECT` trên 7 bảng `DATA-REF` | Static grep/ESLint check cấm `$queryRawUnsafe`; integration test **`T-DB-06`** thử `INSERT`/`UPDATE`/`DELETE`/`DROP` qua `lichviet_ro` phải thất bại (`F03`, `Q08`) | `F03`, `Q08` |
| **`RSK-06`** | Lộ stack trace, SQL query, tên bảng hay `DATABASE_URL` khi lỗi `500`/`503` | `NFR-10`, `TC-020` | Sanitize mọi error trong `RuleRepository` / `ErrorMapper` / `error.tsx`; chỉ trả mã chuẩn + `requestId` | Tắt container `mysql` (khi quá LKG/cold-start) & ép lỗi runtime; assert HTTP `503`/`500` HTML & JSON không chứa `prisma`, `SELECT`, `ECONNREFUSED`, `/app/` (`T-DB-06`, `Q08`) | `F03`, `W02`, `W15`, `Q08` |
| **`RSK-07`** | Lộ secrets (`DATABASE_URL`, `INTERNAL_REVALIDATE_TOKEN`) hoặc `@prisma/client` vào client bundle/Git | `NFR-10`, `NFR-11` | `.gitignore` chặn `.env`; cấm `NEXT_PUBLIC_` cho secrets; ESLint `no-restricted-imports`; scan build chunks | CI secret scan + `eslint` boundary check + inspect `.next/static/chunks/*` xác nhận vắng `@prisma/client`, `calendar-engine`, `DATABASE_URL` (`F02`, `Q07`, `Q08`) | `F01`, `F02`, `W15`, `Q08` |
| **`RSK-08`** | Truy cập trái phép `/api/internal/cache/invalidate` từ ngoài Internet | `NFR-10` | Nginx chặn `403`/`404` ở Edge; App kiểm tra private CIDR + `timingSafeEqual(INTERNAL_REVALIDATE_TOKEN)` | Test gọi `/api/internal/cache/invalidate` qua Edge (phải `403`/`404`) và gọi nội bộ thiếu/sai token (phải `403`) (`W15`, `Q08`, `R02`) | `W15`, `Q08`, `R02` |
| **`RSK-09`** | Thu thập/lưu PII trái phép trong app hoặc log (vi phạm Privacy MVP) | `NFR-12` | Zero auth/tracking cookies/third-party trackers; structured logs ẩn danh IP & redact headers; `/chinh-sach` trung thực | Audit browser cookies/localStorage/network requests (0 third-party tracker); inspect log output xác nhận 0 email/IP thô/secret (`Q08`) | `W13`, `W15`, `Q08` |
| **`RSK-10`** | Docker `HEALTHCHECK` restart `app` khi DB chập chờn ngắn làm mất LKG RAM | `NFR-09`, `TC-020` | `/healthz` trả HTTP `200` + `status: "degraded"` trong `15 phút` LKG grace window; chỉ trả `503` khi hết LKG hoặc cold-start lỗi | Simulation test ngắt MySQL 2 phút khi warm: `/` vẫn `200`, `/healthz` trả `200 degraded` (`repository: "down"`), quá grace hoặc cold-start trả `503` (`W15`, `Q04`, `Q08`) | `W15`, `Q08`, `R02` |
| **`RSK-11`** | Staging bị Google index hoặc người lạ truy cập trước UAT; tự ý deploy public | `NFR-03`, `TC-023` | 4 lớp `noindex` (`S12`) + Edge Auth/IP allowlist ở Staging; Gate `R01`/`R03`/`R05` bắt buộc Chủ dự án duyệt | Smoke test Staging kiểm tra `401` khi chưa auth, `robots.txt Disallow: /`, header `X-Robots-Tag: noindex`, `meta robots` (`R02`, `R03`) | `W14`, `R02`, `R03`, `R05` |
| **`RSK-12`** | Dữ liệu lịch/lễ bị hỏng khi publish hoặc mất DB mà không phục hồi được | `NFR-01`, `NFR-09` | Atomic `calendar:rollback` + `RULE_REPO_MODE=file` + `mysqldump` pre-change & `.sha256` | Diễn tập **`T-DB-04`** (rollback) và **`T-DB-07`** (backup/restore drill trên DB sạch) (`F03`, `R02`, `R03`) | `F03`, `R02`, `R03` |
| **`RSK-13`** | Lỗ hổng dependency npm hoặc container chạy quyền `root` | `NFR-10` | `pnpm-lock.yaml`, `pnpm audit` trong CI, license review, non-root UID `1001` trong `Dockerfile` | CI chạy `pnpm audit` & kiểm tra `docker exec app id` trả UID non-root (`F01`, `F02`, `Q08`) | `F01`, `F02`, `Q08` |
| **`RSK-14`** | Kích hoạt `P1`–`P3` (Auth, CMS, Reminders, Public API) thiếu kiểm soát bảo mật/PII | `NFR-10`, `NFR-12` | Hàng rào 5 nhóm Barrier ở `§6` (ADR Auth/RBAC, mã hóa token/backup, HTML sanitizer, CORS/API key) | Kiểm tra review Gate trước khi duyệt `X03`, `X05`–`X11` | `X03`, `X05`–`X11` |

---

## 8. Quyết định Đề xuất (`D-S14`), Rủi ro Còn lại & Checklist Tự kiểm tra AC

### 8.1 Các Quyết định Đề xuất (`Proposed` — Chờ Duyệt tại `S15` / `G02` / `R01`)

| Mã quyết định | Liên kết NFR / ADR | Nội dung Đề xuất (`Proposed`) | Mốc chốt |
|---|---|---|---|
| **`D-S14-01`** | `NFR-10`, `S11` | Áp dụng **Rate Limit 2 tầng** (Nginx Edge `limit_req` + Route Handler sliding-window fallback) trả `429 RATE_LIMITED` + `Retry-After`, và **self-host font tiếng Việt** (`next/font`) để siết CSP không cần mở domain ngoài ở runtime. *(Cân nhắc nâng CSP lên strict nonce ở `W15`/`Q08` nếu tương thích Next.js App Router.)* | `S15`, `G02`, `W15` |
| **`D-S14-02`** | `NFR-10`, `ADR-DB-001` | Tách biệt hoàn toàn `DATABASE_URL` (`lichviet_ro` cho web runtime) khỏi `MIGRATOR_DATABASE_URL` (`lichviet_migrator` chỉ cho CLI), cấm `NEXT_PUBLIC_` cho mọi secret, bảo vệ `/api/internal/cache/invalidate` bằng chặn Nginx + private network + `timingSafeEqual(INTERNAL_REVALIDATE_TOKEN)`. | `S15`, `G02`, `F01`, `F03` |
| **`D-S14-03`** | `NFR-12`, `TC-020` | Zero tracking cookies/PII ở MVP; chuẩn hóa JSON structured logging gắn `X-Request-Id` đã redact secrets/SQL và mask IP (Nginx retention `14–30` ngày), kèm rate-limit log lỗi khi DB outage để chống đầy disk. | `S15`, `W15` |
| **`D-S14-04`** | `NFR-09`, `S11`, `S13` | Quy ước `/healthz`: trả HTTP **`200`** với `status: "degraded"` (và `checks.repository: "down"`) khi đang sống bằng `LKG` hợp lệ trong `15 phút` grace window để tránh orchestrator restart làm mất RAM LKG, đồng thời monitoring bắt `status !== "ok"` để alert ngay; trả HTTP **`503`** `unavailable` khi cold-start lỗi, quá grace window, hoặc Engine lỗi. | `S15`, `G02`, `W15` |
| **`D-S14-05`** | `ADR-013`, `TC-023` | Staging luôn bảo vệ bằng Edge Auth/IP allowlist + 4 lớp `noindex`; mọi triển khai public và phát sinh chi phí hạ tầng/domain đều bị khóa sau phê duyệt tường minh của Chủ dự án (`R01`, `R03`, `R05`). | `R01`, `R02`, `R05` |

### 8.2 Rủi ro & Giả định Mở
1. **CSP `'unsafe-inline'` cho script/style trên Next.js App Router:** Ở `D-S14-01` ghi nhận cần đánh giá giữa static-friendly CSP (`'unsafe-inline'` cho hydration inline script của Next.js) vs dynamic nonce CSP (`Middleware` ép dynamic rendering làm giảm hiệu quả `Static/ISR` của `/gioi-thieu`, `/chinh-sach`, `/doi-ngay-am-duong`). Quyết định kỹ thuật cụ thể chốt tại `W15` sau khi có cấu hình Next.js đã pin ở `F01`.
2. **Hosting cụ thể (`VPS` vs `Managed Hosting`):** Tài liệu giả định mô hình **VPS + Docker + Nginx** đã định hướng ở `ADR-013` (`A04`), nhưng nếu Chủ dự án chọn Managed PaaS ở `R01`, phần `Nginx` ở Zone 1 sẽ chuyển tương đương sang Edge/WAF của nền tảng đó (giữ nguyên các quy tắc ở Tầng 2 Next.js).
3. **Kênh báo lỗi (`TBD-09`) & Domain chính thức (`TBD-01`):** Vẫn giữ trạng thái `TBD` theo `decision-log.md`; mọi cấu hình `SITE_URL` và email liên hệ trên `/chinh-sach` sẽ dùng giá trị được Chủ dự án cung cấp ở `U10`/`R01`.

### 8.3 Checklist Tự kiểm tra Acceptance Criteria (`TASK/S14` & `PLAN TASK.md`)
- [x] **AC 1 — Risk/control/test mapping, không PII không cần thiết:**
  - Hoàn tất Threat Model 10 nhóm (`TH-01`..`TH-10`) bao phủ date/route, Host Header, resource abuse, XSS/JSON-LD, SQLi, internal endpoint, secrets, supply chain, staging exposure (`§2`–`§3`).
  - Xác lập chính sách Privacy-by-Design zero unnecessary PII, log redaction, mask IP (`§4`), và bảng truy vết đầy đủ `RSK-01`..`RSK-14` → `Control` → `Test/Verification` (`§7`).
- [x] **AC 2 — Future DB/auth có barrier riêng, deployment không tự ý công khai:**
  - Thiết lập rõ 5 nhóm hàng rào kích hoạt cho `P1`/`P2`/`P3` (`content_articles`, `users`/`user_settings`/`audit_logs`, `reminders`/`user_devices`/`notifications`, Public API/Mobile, Weather/AI) tại `§6`.
  - Chốt cô lập Staging (Edge Auth + 4 lớp `noindex`) và rào cản phê duyệt Chủ dự án trước khi phát sinh chi phí hoặc public release (`R01`, `R03`, `R05`) tại `§5.1`.
- [x] **Tuân thủ ràng buộc Design Phase trước `G02`:**
  - Không scaffold source code, không tạo `Dockerfile`/`nginx.conf`, không tạo DB/migration thật, không bịa dữ liệu lịch hay dùng `month = 13`.
