# Đặc tả Route, Điều hướng và SEO — Lịch Việt

- **Task ID:** `S12`
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Proposed` (Chờ Reviewer Agent kiểm định độc lập và Chủ dự án phê duyệt tại `S15` / `G02`; các quyết định `D-S12-01`..`D-S12-06` liên kết `TBD-04`, `TBD-05`, `TBD-06`, `ADR-010`, `ADR-011`, `ADR-012` chưa tự mặc định `Accepted`)**
- **Phạm vi Phase:** Design Phase trước `G02` — đặc tả ma trận route đầy đủ (`SCR-00`–`SCR-07` và route kỹ thuật/API), chuẩn hóa URL, xử lý `non-canonical`/`invalid`/`out-of-range`, quy tắc `?day=DD`, hành vi `Back`/`Forward`/`Reload` & deep link, chiến lược SSR/SSG/ISR, metadata/Open Graph/JSON-LD, chính sách SEO index có chọn lọc & sitemap index, và bảo vệ `noindex` cho môi trường staging; **KHÔNG** scaffold source code hay tạo DB thật trước Design Gate `G02`.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL, §3, §6.2–§6.4, §8–§12, §15.2, §18)
  - [00-product-brief.md](../00-product-brief.md) (`A01` — `DONE`)
  - [traceability.md](../requirements/traceability.md) (`A03` — `DONE`)
  - [ADR-001-002-016.md](../adr/ADR-001-002-016.md) & [decision-log.md](../project/decision-log.md) (`A04` — `DONE`)
  - [03-calendar-rules.md](../03-calendar-rules.md) & [ADR-005-006-007.md](../adr/ADR-005-006-007.md) (`S02` — `DONE`)
  - [01-system-design.md](../01-system-design.md) & [ADR-003-004.md](../adr/ADR-003-004.md) (`S06` — `DONE`)
  - [interfaces.md](./interfaces.md) & [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml) (`S11` — `DONE`)

---

## 1. Mục tiêu, Phạm vi & Nguyên tắc Bất biến

### 1.1 Mục tiêu của Đặc tả `S12`
1. **Chốt hợp đồng URL & HTTP status cho toàn bộ ứng dụng web MVP:** Bảo đảm mọi màn hình `SCR-00`–`SCR-07` và route kỹ thuật (`/robots.txt`, `/sitemap.xml`, `/api/v1/*`, `/healthz`) có đường dẫn chuẩn, trạng thái HTTP tường minh (`200`, `307`, `308`, `404`, `500`, `503`), và hành vi `Back`/`Forward`/`Reload` nhất quán.
2. **Bảo vệ tính đúng đắn lịch pháp ở tầng URL:** Đường dẫn ngày/tháng/năm đi qua `WebRouteParser` (`S11`) dùng chung logic Gregorian của `packages/calendar-engine`; tuyệt đối **không** tự nắn ngày không tồn tại (vd: `2026-02-31` → `404`, không đổi thành `2026-03-03`).
3. **SEO trung thực, không tạo mass thin pages hay dữ liệu giả (`AC 2`, `ADR-012`):** Không pre-render hay ép công cụ tìm kiếm index ~73.000+ trang ngày mỏng qua nhiều thế kỷ; không tạo structured data giả, title claim `"chính xác 100%"`, hay domain/liên hệ bịa đặt.
4. **Khóa phạm vi MVP (`ADR-002`):** Không tồn tại route, menu, sitemap entry hay link nội bộ nào dẫn tới tính năng `P1`–`P3` (`/xem-ngay-tot`, `/van-khan`, `/dem-nguoc`, `/phong-tuc`, `/cai-dat`, `/dang-nhap`).

### 1.2 Sơ đồ Luồng Xử lý Route & Điều phối HTTP trên Next.js App Router

```mermaid
flowchart TD
  REQ["HTTPS Request (Browser / Crawler)"] --> EDGE["Edge / Nginx\n(Gắn X-Robots-Tag noindex nếu Staging)"]
  EDGE --> NEXT["Next.js App Router"]

  NEXT -->|"Static / Robots / Sitemap"| TECH["/robots.txt, /sitemap*.xml,\n/gioi-thieu, /chinh-sach, /doi-ngay-am-duong"]
  NEXT -->|"API / Health"| API["/api/v1/calendar/* & /healthz\n(X-Robots-Tag: noindex, nofollow;\n422/404/429/500/503 JSON)"]
  NEXT -->|"Calendar SSR Routes"| PARSE["WebRouteParser (S11)\nKiểm tra cú pháp & Gregorian thô"]

  PARSE -->|"Không chuẩn cú pháp nhưng hợp lệ\n(vd: /lich-thang/2026/2, trailing slash)"| REDIR["HTTP 308 Permanent Redirect\ntới URL canonical"]
  PARSE -->|"Lối tắt không có tham số\n(/lich-ngay, /lich-thang, /lich-nam)"| TEMP["HTTP 307 Temporary Redirect\ntới trang VN hiện tại (ClockAdapter)"]
  PARSE -->|"Sai định dạng / ngày vô nghĩa\n(2026-02-31, 1900-02-29, month=13)"| NF["HTTP 404 Not Found\nSCR-07 Invalid Route/Date (noindex)"]
  PARSE -->|"Cú pháp & Gregorian hợp lệ"| SVC["CalendarService (Server-only)\nResolve RuleSnapshot & Range"]

  SVC -->|"OUT_OF_SUPPORTED_RANGE"| OOR["HTTP 404 + SCR-07 Out-of-Range UI\n(D-S12-01, noindex, nofollow)"]
  SVC -->|"DATA_UNAVAILABLE"| UNAVAIL["HTTP 503 + SCR-07 Fallback UI\n(Cache-Control: no-store, noindex)"]
  SVC -->|"OK"| RENDER["HTTP 200 SSR HTML + Metadata\n(canonical, robots, OG, JSON-LD)"]
```

---

## 2. Ma trận Route Đầy đủ theo Màn hình (`SCR-00`–`SCR-07` & Routes Kỹ thuật) (`AC 1`)

> **Quy ước tham số:**
> - `YYYY`: 4 chữ số thập phân (`^\d{4}$`), nằm trong `[minSolarYear .. maxSolarYear]` thực tế đã kiểm chứng của `RuleSnapshot` (mục tiêu đề xuất ở `S02`: `1901–2100`).
> - `MM`: 2 chữ số tháng (`01`..`12`).
> - `DD`: 2 chữ số ngày (`01`..`31`).
> - `YYYY-MM-DD`: Chuỗi ngày dân dụng ISO (`IsoCivilDateString`), hợp lệ trên lịch Gregorian thực tế.

| Screen ID | Chức năng / Màn hình | URL Canonical (`200 OK`) | Biến thể Non-canonical / Lối tắt & HTTP Status | Trường hợp Lỗi & HTTP Status | Render Mode (`S06`/`S13`) | Chính sách Index & Canonical | Hành vi `Back` / `Forward` / `Reload` & Deep Link |
|---|---|---|---|---|---|---|---|
| **`SCR-00`** | **App Shell** (Header, Mobile Menu, Footer, Breadcrumb) | Bao bọc mọi trang `SCR-01`–`SCR-07` | Link header trỏ trực tiếp tới `/` , `/lich-thang/{vnYear}/{vnMonth}`, `/lich-nam/{vnYear}`, `/doi-ngay-am-duong`, `/ngay-le` | Không chứa route `P1`–`P3`; route không tồn tại rơi vào `app/not-found.tsx` (`404`) | Kế thừa từng route con | Không tạo URL riêng | Đóng mobile drawer/picker khi chuyển route; `aria-current="page"` cập nhật theo pathname hiện tại; reload giữ nguyên trang đang mở |
| **`SCR-01`** | **Trang chủ "Hôm nay"** (`FR-01`) | `/` | Trailing slash không áp dụng với root; query lạ (vd: `?utm_*`) bị bỏ qua về canonical `/` | `DATA_UNAVAILABLE` → **`503`** (`SCR-07` fallback); lỗi bất ngờ → **`500`** | **Dynamic SSR** *(hoặc server cache TTL `<= secondsUntilVnMidnight` tại `S13`)* | `index, follow` · Canonical: `/` | **Reload:** luôn render ngày hôm nay theo `Asia/Ho_Chi_Minh`. **Chuyển ngày** (Trước/Sau/Picker) → `push` sang `/lich-ngay/YYYY-MM-DD`. **Back** từ `/lich-ngay/*` → về `/`. Mini-grid chuyển tháng giữ URL `/` (local state + nút mở `/lich-thang/YYYY/MM`). |
| **`SCR-02`** | **Lịch ngày chi tiết** (`FR-02`) | `/lich-ngay/YYYY-MM-DD` *(vd: `/lich-ngay/2026-12-18`)* | `/lich-ngay/2026-12-18/` → **`308`** `/lich-ngay/2026-12-18`<br>`/lich-ngay` (thiếu slug) → **`307`** `/`<br>Slug thiếu zero-pad (vd: `/lich-ngay/2026-2-5`) → **`404`** *(khớp `S11` §5.1)* | Ngày vô nghĩa (`2026-02-31`, `1900-02-29`, `2100-02-29`, `abc`) → **`404`**<br>Ngoài range (`1850-01-01`, `2200-01-01`) → **`404`** (`SCR-07` Out-of-Range, `D-S12-01`)<br>DB lỗi → **`503`** | **On-demand SSR + Versioned Cache/ISR** theo `(date, rulesVersion)` | **Chọn lọc (`D-S12-04`):** `index, follow` chỉ cho tập ngày giá trị trong cửa sổ xác minh; các ngày khác `noindex, follow`. Canonical luôn là `/lich-ngay/YYYY-MM-DD`. | **Deep link:** mở thẳng đúng ngày + trạng thái SSR đầy đủ (`TC-002`). **Reload:** giữ nguyên ngày trên URL (không tự đổi sang hôm nay qua nửa đêm VN, `AC-02.5`). **Prev/Next/Picker:** `push` lịch sử; **Back/Forward** đi qua từng ngày đã xem. |
| **`SCR-03`** | **Lịch tháng** (`FR-03`) | `/lich-thang/YYYY/MM` *(vd: `/lich-thang/2026/12`)*<br>Optional state: `?day=DD` | `/lich-thang/2026/2` (1 chữ số `1..9`) → **`308`** `/lich-thang/2026/02` *(giữ `?day` nếu hợp lệ)*<br>`/lich-thang/2026/02/` → **`308`** `/lich-thang/2026/02`<br>`/lich-thang` → **`307`** `/lich-thang/{vnYear}/{vnMonth}`<br>`/lich-thang/2026` (thiếu tháng) → **`307`** `/lich-thang/2026/01` *(nếu `2026` trong range, else `404`)* | Tháng `00`, `13`, chữ, hoặc thừa segment (`/lich-thang/2026/02/15`) → **`404`**<br>Ngoài range → **`404`** (`Out-of-Range`)<br>Query `?day=31` (tháng 30 ngày) hoặc `?day=abc` → **`200`** fallback ngày mặc định + cảnh báo không chặn (`D-S12-02`) | **On-demand SSR + Cache** theo `(year, month, rulesVersion)` *(không phân mảnh cache lưới tháng theo `?day`)* | **Chọn lọc (`D-S12-04`):** `index, follow` trong cửa sổ năm gần đã xác minh; `noindex, follow` ngoài cửa sổ hoặc khi có `?day=...`. Canonical luôn bỏ `?day`: `/lich-thang/YYYY/MM`. | **Chọn ô trong tháng:** cập nhật `?day=DD` bằng `router.replace` (`scroll: false`) → **Reload** hoặc **Back** từ `/lich-ngay/YYYY-MM-DD` khôi phục đúng `selectedDay` mà không làm rác History stack. **Đổi tháng (`‹`/`›`/Picker):** `push` sang `/lich-thang/YYYY/MM` (reset ngày chọn về `1`, `D-S12-02`); **Bấm ô tháng liền kề:** `push` sang `/lich-thang/{adjY}/{adjM}?day={adjD}`. |
| **`SCR-04`** | **Lịch năm** (`FR-04`) | `/lich-nam/YYYY` *(vd: `/lich-nam/2026`)* | `/lich-nam/2026/` → **`308`** `/lich-nam/2026`<br>`/lich-nam` → **`307`** `/lich-nam/{vnYear}`<br>`/lich-nam/26` (không đủ 4 chữ số) → **`404`** | Năm sai định dạng / chữ / thừa segment → **`404`**<br>Năm ngoài range → **`404`** (`Out-of-Range`)<br>DB lỗi → **`503`** | **On-demand SSR + Versioned Cache/ISR** theo `(year, rulesVersion)` | **Chọn lọc (`D-S12-04`):** `index, follow` trong cửa sổ năm gần đã xác minh; `noindex, follow` ngoài cửa sổ. Canonical: `/lich-nam/YYYY`. | **Deep link & Reload:** giữ nguyên năm `YYYY` (`AC-04.2`). **Prev/Next/YearPicker:** `push` sang `/lich-nam/{nextYear}`. **Chọn tiêu đề tháng:** `push` tới `/lich-thang/YYYY/MM`. **Back/Forward** khôi phục đúng năm đã xem. |
| **`SCR-05`** | **Đổi ngày âm – dương** (`FR-05`) | `/doi-ngay-am-duong` | `/doi-ngay-am-duong/` → **`308`** `/doi-ngay-am-duong`<br>Query theo dõi (`?utm_*`) bị bỏ qua khỏi canonical | Route con lạ (`/doi-ngay-am-duong/abc`) → **`404`**<br>Submit dữ liệu sai từ UI → gọi `/api/v1/calendar/convert/*` trả **`422`** JSON (giữ URL `/doi-ngay-am-duong`, focus về lỗi input) | **Static / Pre-rendered Shell** *(nạp `supportedRange` từ `CalendarService.getMeta()`)* + Client gọi same-origin `/api/v1` | `index, follow` · Canonical: `/doi-ngay-am-duong` | **Local component state** cho tab chiều chuyển đổi & các input (`MASTER_DESIGN.md` §6.3). **Reload:** reset form về trạng thái ban đầu sạch sẽ. **Bấm `"Xem lịch ngày"` trên kết quả:** `push` tới `/lich-ngay/YYYY-MM-DD`; **Back** quay lại `/doi-ngay-am-duong`. |
| **`SCR-06`** | **Ngày lễ & Sự kiện** (`FR-06`) | `/ngay-le` *(năm hiện tại VN)*<br>`/ngay-le/YYYY` *(vd: `/ngay-le/2026`)*<br>Optional filter: `?category=...` | `/ngay-le/` → **`308`** `/ngay-le`<br>`/ngay-le/2026/` → **`308`** `/ngay-le/2026`<br>`/ngay-le/26` → **`404`** | Năm sai định dạng → **`404`**<br>Năm ngoài range → **`404`** (`Out-of-Range`)<br>`?category=invalid` → **`200`** fallback `all` + cảnh báo nhẹ (`D-S12-03`) | `/ngay-le`: **Dynamic SSR** (theo năm VN, TTL `<= secondsUntilVnMidnight`)<br>`/ngay-le/YYYY`: **On-demand SSR + Cache** theo `(year, rulesVersion)` | **`D-S12-03` (`Proposed` / `TBD-05`):** `/ngay-le` trả `200 OK` + `<link rel="canonical" href=".../ngay-le/{currentVnYear}" />` + `noindex, follow` (tránh trùng lặp với `/ngay-le/{currentVnYear}`). `/ngay-le/YYYY` index chọn lọc theo cửa sổ năm; có `?category=` luôn `noindex, follow` & canonical về `/ngay-le/YYYY`. | **Chọn năm:** `push` tới `/ngay-le/{YYYY}`. **Đổi filter danh mục:** cập nhật `?category=public-holiday\|commemoration\|tradition` bằng `router.replace` → **Reload** & **Back** từ `/lich-ngay/YYYY-MM-DD` giữ nguyên bộ lọc đang xem. **Bấm `"Xóa bộ lọc"`:** xóa `?category` về URL sạch. |
| **`SCR-07`** | **Giới thiệu & Phương pháp** | `/gioi-thieu` | `/gioi-thieu/` → **`308`** `/gioi-thieu` | Route con lạ → **`404`** | **Static / Pre-rendered** *(gắn `rulesVersion`, `sources`, `verifiedSolarRange` khi build/revalidate)* | `index, follow` · Canonical: `/gioi-thieu` | Deep link, Back/Forward, Reload chuẩn tĩnh; chứa anchor nội bộ (`#nguon-du-lieu`, `#pham-vi-nam`, `#van-hoa`). |
| **`SCR-07`** | **Chính sách & Quyền riêng tư** | `/chinh-sach` | `/chinh-sach/` → **`308`** `/chinh-sach` | Route con lạ → **`404`** | **Static / Pre-rendered** | `index, follow` · Canonical: `/chinh-sach` | Deep link, Back/Forward, Reload chuẩn tĩnh. |
| **`SCR-07`** | **Trang Lỗi / Recovery** (`404`, `Out-of-Range`, `500`, `503`) | Render tại chính URL gây lỗi *(không redirect sang `/404`)* | — | Route không tồn tại / ngày vô nghĩa / ngoài range → **`404`**<br>Lỗi không lường trước → **`500`**<br>DB/Snapshot sập → **`503`** (`Cache-Control: no-store`) | **Dynamic Error Boundary / `notFound()`** | **`noindex, nofollow`** *(HTML meta + `X-Robots-Tag`)*; không đặt `<link rel="canonical">` trỏ về trang chủ | Giữ nguyên URL lỗi trên thanh địa chỉ để người dùng sửa hoặc bấm **Back**; cung cấp CTA hồi phục thực tế: `Về Hôm nay` (`/`), `Lịch tháng hiện tại`, `Đổi ngày` (`/doi-ngay-am-duong`), hoặc `Thử lại` (`503`/`500`). |
| **`TECH`** | **Robots & Sitemaps** | `/robots.txt`<br>`/sitemap.xml` (Index)<br>`/sitemap-*.xml` | — | Nếu `ALLOW_INDEXING=false` (Staging): `/robots.txt` chặn toàn bộ (`Disallow: /`); `/sitemap*.xml` gắn `X-Robots-Tag: noindex, nofollow` | **Dynamic / Versioned Cache** | Không index trong kết quả tìm kiếm; dùng chuẩn `text/plain` & `application/xml` | Crawler đọc trực tiếp; không dùng `robots.txt` để che giấu thông tin bí mật (`MASTER_DESIGN.md` §6.2). |
| **`API`** | **Same-origin API & Healthcheck** (`S11`) | `/api/v1/calendar/*` (9 endpoints)<br>`/healthz` | — | Đầu vào sai → **`422`** JSON; Unknown API → **`404`** JSON; Rate limit → **`429`**; Outage → **`503`**; Exception → **`500`** JSON | **Dynamic Node.js Route Handler** | **`X-Robots-Tag: noindex, nofollow`** trên mọi response; chặn trong `robots.txt` (`/api/`, `/healthz`) | Không phục vụ điều hướng trình duyệt trực tiếp; dùng cho client islands & monitoring (`S11`). |

---

## 3. Quy tắc Chuẩn hóa URL, Query Params & Xử lý Lỗi Chi tiết

### 3.1 Quy tắc Đường dẫn Ngày / Tháng / Năm & Nhất quán với `WebRouteParser` (`S11`)

Tất cả route tham số thời gian trên Next.js App Router phải gọi duy nhất bộ phân tích `WebRouteParser` ([interfaces.md §5.1](./interfaces.md)) — bộ phân tích này sử dụng `validateSolarDateRaw` và `validateSolarDateInRange` từ `packages/calendar-engine` để bảo đảm **không có logic lịch thứ hai ở tầng web**:

1. **Ngày (`/lich-ngay/[date]`):**
   - Chỉ chấp nhận đúng 10 ký tự `YYYY-MM-DD` (`^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$`).
   - Chuỗi thiếu số 0 ở đầu (vd: `/lich-ngay/2026-2-5`) **không** redirect, trả `404` nhất quán với `S11` `parseDaySlug`.
   - Ngày không tồn tại trên lịch Gregorian (vd: `2026-02-31`, `2025-02-29`, `1900-02-29`, `2100-02-29`) trả `404` kèm thông báo giải thích ngắn gọn trên `SCR-07`; **nghiêm cấm** tự đổi sang ngày kế tiếp (`03/03` hay `01/03`).
2. **Tháng (`/lich-thang/[year]/[month]`):**
   - `year` phải đúng 4 chữ số `^\d{4}$`.
   - Nếu `month` là 1 chữ số `"1"`..`"9"` (không có `0` ở đầu) và `year` nằm trong `[minSolarYear .. maxSolarYear]` → trả **`308 Permanent Redirect`** tới `/lich-thang/YYYY/0M` (giữ lại `?day=` nếu hợp lệ; nếu `?day=` không hợp lệ thì bỏ query khi redirect để tránh chuỗi chuyển hướng kép).
   - Nếu `month` là `"00"`, `"13"`, chữ cái, hoặc có segment thứ 3 (`/lich-thang/2026/02/15`) → trả **`404`**.
3. **Năm (`/lich-nam/[year]` & `/ngay-le/[year]`):**
   - `year` phải đúng 4 chữ số `^\d{4}$`. Mọi giá trị không phải 4 chữ số (`26`, `20260`, `abc`) trả **`404`**.
4. **Trailing Slash & Phân biệt Hoa/Thường:**
   - Cấu hình Next.js `trailingSlash: false`: mọi URL trừ `/` kết thúc bằng `/` (vd: `/lich-nam/2026/`) tự động **`308 Permanent Redirect`** về URL không có `/` cuối.
   - URL của Next.js phân biệt hoa/thường (`case-sensitive`): toàn bộ route chuẩn dùng chữ thường không dấu gạch ngang (`kebab-case`); truy cập `/Lich-Nam/2026` trả **`404`**.

### 3.2 Quyết định `D-S12-01` (`Proposed`): HTTP Status cho Route Hợp lệ Ngoài Phạm vi (`Out-of-Range`)

Trong `S11` ([interfaces.md §4.2](./interfaces.md)), trường hợp ngày/tháng/năm hợp lệ theo lịch Gregorian nhưng nằm ngoài `[minSolarYear .. maxSolarYear]` (vd: `/lich-ngay/1850-05-01`, `/lich-thang/2200/01`, `/lich-nam/1800`, `/ngay-le/2200`) được để mở giữa **`404`** và **`422`** cho trang Web SSR để chốt tại `S12`.

| Phương án | Cơ chế HTTP & Next.js | Ưu điểm | Nhược điểm | Kết luận (`S12`) |
|---|---|---|---|---|
| **Phương án A *(Đề xuất `D-S12-01`)*: HTTP `404` + Giao diện chuyên biệt `SCR-07 Out-of-Range`** | Server Page set status `404` (`X-Robots-Tag: noindex, nofollow`) và render component `OutOfRangeRecovery` hiển thị đúng phạm vi hỗ trợ `[minSolarYear..maxSolarYear]` + Date/Year Picker trong range. | Googlebot & các crawler hiểu dứt khoát trang không tồn tại và **không index** (`TC-019`); trình duyệt/proxy không xử lý lạ như `422` HTML; khớp nguyên văn `TC-003` (*"404 hoặc validation rõ"*). | Cần render custom view thay vì dùng chung trang `404` generic để người dùng phân biệt *"ngày sai"* vs *"vượt phạm vi hỗ trợ"* (`UX-F08`). | **Đề xuất chọn** |
| **Phương án B: HTTP `422 Unprocessable Entity` trả HTML** | Trả status `422` với body HTML `SCR-07 Out-of-Range`. | Khớp mã HTTP `422` của `/api/v1` JSON. | Một số CDN/crawler xử lý `422` HTML kém nhất quán hơn `404` cho URL path tĩnh; dễ bị nhầm với lỗi form WebDAV. | Không khuyến nghị cho Web SSR *(chỉ dùng `422` cho JSON `/api/v1`)* |

> **Lưu ý triển khai (`W02`, `W07`–`W09`, `W12`):** Trên Next.js App Router, để phân biệt nội dung hướng dẫn giữa `Invalid Date` (`2026-02-31`) và `Out-of-Range` (`1850-05-01`) mà vẫn giữ đúng HTTP `404`, Page hoặc Route boundary trả `SCR-07` với thông điệp theo mã lỗi (`INVALID_DATE` vs `OUT_OF_SUPPORTED_RANGE`) và status `404`, không redirect về `/`. *(Ghi chú kỹ thuật cho `W02`: kiểm tra behavior `notFound()` vs custom Route Handler/status wrapper trong phiên bản Next.js được pin ở `F01` để bảo đảm HTTP status thực tế luôn là `404` chứ không vô tình trả `200`.)*

### 3.3 Quyết định `D-S12-02` (`Proposed` — `TBD-04` / `ADR-011`): Quy tắc `?day=DD` và `selectedDay` trên `SCR-03`

1. **Giá trị mặc định khi mở `/lich-thang/YYYY/MM` (không có `?day`):**
   - Nếu `(YYYY, MM)` trùng tháng hiện tại theo `ClockAdapter` (`Asia/Ho_Chi_Minh`): `selectedDay = todaySolar.day`.
   - Nếu là tháng khác: `selectedDay = 1`.
2. **Khi chuyển sang tháng trước/sau bằng nút `‹` / `›` hoặc `MonthPicker` (`TBD-04`):**
   - Điều hướng (`push`) tới `/lich-thang/{targetYear}/{targetMM}` **không mang query `?day`**, do đó `selectedDay` đặt về **`1`** (trừ khi bấm nút **`Hôm nay`** sẽ điều hướng về tháng hiện tại với `selectedDay = todaySolar.day`). Quy tắc này khớp đề xuất của `MASTER_DESIGN.md` (§12 `SCR-03`), tránh nhập nhằng ngày `31` khi lùi từ tháng 3 về tháng 2.
3. **Khi người dùng bấm vào một ô ngày trên lưới (`SCR-03`):**
   - **Ô thuộc tháng hiện tại:** giữ nguyên pathname `/lich-thang/YYYY/MM`, cập nhật URL thành `/lich-thang/YYYY/MM?day=DD` (`DD` luôn pad 2 chữ số `01`..`31` khi app sinh URL) bằng `router.replace(..., { scroll: false })` để vừa cập nhật `DayDetailPanel` ngay lập tức, vừa bảo đảm **Reload** hoặc **Back** từ `/lich-ngay/YYYY-MM-DD` khôi phục đúng ngày đã chọn mà không tạo hàng chục bước History giả.
   - **Ô thuộc tháng trước/sau (nằm trong range):** điều hướng (`push`) tới `/lich-thang/{adjYear}/{adjMM}?day={adjDD}` (`AC-03`). Ô thuộc tháng liền kề vượt `[minSolarYear, maxSolarYear]` phải `disabled`, không có link.
4. **Xử lý khi nhận query `?day=...` lúc tải trang SSR:**
   - `parseMonthSelectedDayQuery` (`S11`) chấp nhận chuỗi `"1"`..`"31"` hoặc `"01"`..`"31"` miễn là số nguyên thuộc `[1 .. daysInSolarMonth(year, month)]`.
   - Nếu query `?day` **có mặt trên URL** nhưng không hợp lệ (vd: `?day=31` ở tháng 4/tháng 2, `?day=0`, `?day=-5`, `?day=abc`, hoặc lặp `?day=1&day=2`):
     - `parseMonthSelectedDayQuery` trả `null`; `CalendarService.getMonthView` dùng `selectedDay` mặc định (`today` hoặc `1`).
     - Server truyền thêm cờ `invalidDayQuery: true` xuống `SCR-03` để hiển thị **`StatusBanner` cảnh báo nhẹ không chặn** (vd: *"Ngày trên liên kết không tồn tại trong tháng này; đang hiển thị ngày mặc định."*), tuyệt đối **không** âm thầm biến `?day=31` thành ngày `30` mà không giải thích (`traceability.md` §3.3 Edge Case 3).
   - **Canonical & Index của `?day=DD`:** Mọi URL `/lich-thang/YYYY/MM?day=...` luôn đặt `<link rel="canonical" href=".../lich-thang/YYYY/MM" />` và `<meta name="robots" content="noindex, follow" />`.

### 3.4 Quyết định `D-S12-03` (`Proposed` — `TBD-05`): Canonical & Bộ lọc của `/ngay-le` (`SCR-06`)

Đối chiếu `MASTER_DESIGN.md` (§6.2 bảng route: *`/ngay-le | Năm hiện tại | SSR; canonical chính nhất quán với năm cụ thể được chọn`*) và `TBD-05` ([decision-log.md](../project/decision-log.md)):

| Phương án cho `/ngay-le` | Hành vi HTTP & Canonical | Ưu điểm | Nhược điểm | Kết luận (`S12`) |
|---|---|---|---|---|
| **Phương án A *(Đề xuất `D-S12-03`)*: `200 OK` SSR năm hiện tại + `canonical` trỏ về `/ngay-le/{currentVnYear}` (`noindex, follow`)** | Truy cập `/ngay-le` render ngay danh sách ngày lễ năm VN hiện tại (`200 OK`), không redirect; thẻ `<link rel="canonical">` trỏ về `/ngay-le/{currentVnYear}` và `<meta name="robots" content="noindex, follow" />`; `/ngay-le` không đưa vào sitemap (chỉ đưa `/ngay-le/{YYYY}`). | Không tốn 1 hop redirect mỗi lần bấm menu `"Ngày lễ"`; URL thanh địa chỉ gọn; dồn toàn bộ tín hiệu SEO về URL `/ngay-le/YYYY` không trùng lặp nội dung; khớp nguyên văn `MASTER_DESIGN.md` §6.2. | Khi bước sang năm mới `01/01 VN`, `/ngay-le` đổi nội dung và canonical sang năm mới (cần TTL `<= secondsUntilVnMidnight`). | **Đề xuất chọn** |
| **Phương án B: `307 Temporary Redirect` `/ngay-le` → `/ngay-le/{currentVnYear}`** | Luôn chuyển hướng `307` (cấm `301`/`308` vì năm hiện tại thay đổi hằng năm). | Không có hai URL cùng nội dung. | Phát sinh thêm 1 network redirect mỗi lần bấm link `"Ngày lễ"` trên App Header. | Dự phòng |
| **Phương án C: `200 OK` self-canonical `/ngay-le`** | Cả `/ngay-le` và `/ngay-le/2026` đều `index, follow` tự trỏ canonical về chính mình. | URL `/ngay-le` tự có hạng tìm kiếm evergreen. | Tạo 2 URL trùng lặp 100% nội dung trong cùng năm dương lịch (`/ngay-le` vs `/ngay-le/2026`). | Không khuyến nghị |

- **Quy tắc filter `?category=` trên `SCR-06`:** Hỗ trợ `?category=public-holiday|commemoration|tradition` (đồng bộ `router.replace`). URL có `?category=` luôn đặt canonical về `/ngay-le/YYYY` (không query) và `noindex, follow`; giá trị `category` lạ bỏ qua an toàn về `all` kèm thông báo nhẹ.

### 3.5 Liên kết Sâu (`Deep Link`) & Chia sẻ URL

| Nguồn chia sẻ / Điểm vào | Định dạng Deep Link Chuẩn | Bảo đảm Khi Mở |
|---|---|---|
| Nút `"Sao chép liên kết"` trên `SCR-02` | `https://<domain>/lich-ngay/YYYY-MM-DD` *(canonical tuyệt đối, không query `utm_*`)* | Mở ra đúng ngày đó dù người nhận ở múi giờ nào (`UTC-8` hay `UTC+9`), không đổi ngày sau nửa đêm VN. |
| Nút `"Sao chép"` kết quả trên `SCR-05` | Copy văn bản kết quả tiếng Việt (ghi rõ tháng nhuận) + URL `/lich-ngay/YYYY-MM-DD` | Không copy chuỗi `month=13` hoặc URL sai. |
| Deep link chọn sẵn ngày trong tháng (`SCR-03`) | `/lich-thang/YYYY/MM?day=DD` | Highlight ô ngày `DD` và nạp SSR `DayDetailPanel` đúng ngày `DD`. |
| Deep link năm & ngày lễ (`SCR-04`, `SCR-06`) | `/lich-nam/YYYY`, `/ngay-le/YYYY` *(hoặc `/ngay-le/YYYY?category=...`)* | Khôi phục nguyên trạng thái khi chia sẻ, tải lại trang (`F5`), hoặc Back/Forward (`TC-013`). |

---

## 4. Chiến lược Render SSR / SSG / ISR & Điểm nối sang `S13`

Chi tiết thuật toán tính TTL tới nửa đêm Việt Nam, tag invalidation theo `rulesVersion` và client midnight rollover thuộc phạm vi `S13` (`docs/design/render-cache.md`). Tại `S12` chốt cơ chế Next.js App Router theo nhóm route để khớp `S06` (`ADR-003` Phương án B1):

| Nhóm Route | Cơ chế Render Next.js | Chính sách Prebuild (`generateStaticParams`) | Khóa Cache & Quy tắc Đổi Mới |
|---|---|---|---|
| `/` (`SCR-01`) | **Dynamic SSR** (`force-dynamic` hoặc cache giới hạn tuyệt đối `<= secondsUntilVnMidnight`) | Không prebuild tĩnh | Không bao giờ cache qua `00:00:00 Asia/Ho_Chi_Minh`; làm mới khi `rulesVersion` đổi (`TC-021`). |
| `/ngay-le` (`SCR-06`) | **Dynamic SSR** (tương tự `/`, theo năm VN hiện tại) | Không prebuild tĩnh | Không cache qua `00:00:00` ngày `01/01 Asia/Ho_Chi_Minh` (áp dụng cùng ngưỡng `<= secondsUntilVnMidnight` cho an toàn). |
| `/lich-ngay/[date]` (`SCR-02`) | **On-demand SSR + Cache/ISR** | **Không** `generateStaticParams` toàn bộ 200 năm (`73.000+` ngày) để tránh phình build (`AC 2`, `NFR-02`) | Khóa cache: `(date, rulesVersion)`. Invalidate theo tag `rules:{rulesVersion}` khi publish snapshot mới. |
| `/lich-thang/[year]/[month]` (`SCR-03`) | **On-demand SSR + Cache/ISR** | Có thể bỏ trống hoặc chỉ prebuild rất gọn (`currentYear` 12 tháng nếu cần ở `S13`) | Lưới tháng cache theo `(year, month, rulesVersion)`; `?day=DD` chỉ chọn `selectedDayInfo` mà không tạo 31 bản cache trang khác nhau nếu không cần thiết (`S13`). |
| `/lich-nam/[year]` (`SCR-04`), `/ngay-le/[year]` (`SCR-06`) | **On-demand SSR + Cache/ISR** | Không prebuild cả 200 năm | Khóa cache: `(year, rulesVersion)`. |
| `/doi-ngay-am-duong` (`SCR-05`), `/gioi-thieu`, `/chinh-sach` (`SCR-07`) | **Static / Pre-rendered** (`revalidate` theo `rulesVersion` / deploy) | Prebuild 1 trang/route | Tự động cập nhật khi publish `RuleVersion` mới (`supportedRange`, `verifiedSolarRange`, `sources`). |
| `/robots.txt`, `/sitemap*.xml` | **Dynamic / Short-cached Route Handler** | Không | Đọc `APP_ENV`, `ALLOW_INDEXING`, `SITE_URL`, và `CalendarService.getMeta()` (`verifiedSolarRange`, `rulesVersion`). |

---

## 5. Chính sách SEO Index có Chọn lọc, Sitemap Index & `robots.txt` (`AC 2`, `ADR-012`, `TBD-06`)

### 5.1 Nguyên tắc Chống Mass Thin Pages & Dữ liệu Giả (`AC 2`)
Theo `MASTER_DESIGN.md` (§1.5, §6.2), `ADR-012` và `ADR-016` §3:
1. **Không xuất bản hàng loạt trang ngày mỏng:** 200 năm (`1901–2100`) tương ứng khoảng `73.049` URL `/lich-ngay/YYYY-MM-DD`. Nếu đưa toàn bộ vào sitemap hoặc mở `index` hàng loạt khi mỗi trang chỉ chứa dữ liệu chuyển đổi cơ bản, website sẽ rơi vào rủi ro *thin/scaled content*, lãng phí crawl budget và làm giảm chất lượng index tổng thể.
2. **Chỉ index tập con đã xác minh (`verifiedSolarRange`):** Nếu `verifiedSolarRange === null` (chưa vượt qua kiểm chứng độc lập `C03`–`Q01`) hoặc ngoài vùng đã kiểm chứng, tuyệt đối không đưa vào sitemap và không mở `index` công khai.
3. **Không dùng `lastmod` giả:** `lastmod` trong sitemap phải lấy từ `RuleVersion.publishedAt` (UTC ISO) hoặc ngày đầu năm/ngày xuất bản dữ liệu, **không** dùng `new Date()` mỗi lần crawl để giả mạo "nội dung mới hằng ngày".

### 5.2 Ma trận Phân tầng Index có Chọn lọc (`D-S12-04` `Proposed` — `TBD-06`)

> **Ngưỡng cửa sổ công bố đề xuất cho MVP (`Active Index Window`):** Tính từ `currentYear` theo `Asia/Ho_Chi_Minh`, cắt giao với `verifiedSolarRange` thực tế từ `RuleSnapshot`:
> - **Cửa sổ Năm/Tháng/Ngày lễ:** `[currentYear - 1 .. currentYear + 2]` (`4` năm liên tiếp — ví dụ tại `2026` là `2025–2028`, chỉ gồm `4` trang năm + `4` trang lễ năm + `48` trang tháng = `56` URL).
> - **Cửa sổ Trang Ngày chi tiết (`/lich-ngay/YYYY-MM-DD`):** Chỉ index & đưa vào sitemap các **ngày lễ, Tết Nguyên đán, Rằm/Mùng 1 tiêu biểu hoặc sự kiện có nội dung giải thích/provenance** trong `[currentYear - 1 .. currentYear + 1]` (khoảng `20–45` URL/năm, tối đa `<= 150` URL tại MVP). Toàn bộ các ngày còn lại vẫn phục vụ người dùng & Googlebot khi truy cập trực tiếp (`200 OK` SSR + `canonical`), nhưng gắn `<meta name="robots" content="noindex, follow" />` để bảo vệ crawl budget.

| Tầng | Nhóm URL | Meta `robots` (Production) | Có trong Sitemap? | Điều kiện Mở rộng Sau MVP |
|---|---|---|---|---|
| **Tầng 1 — Core Hubs** | `/`, `/doi-ngay-am-duong`, `/gioi-thieu`, `/chinh-sach` | `index, follow` | Có (`/sitemap-core.xml`) | Luôn giữ (trừ khi ở Staging). |
| **Tầng 2 — Selective Calendar Hubs** | `/lich-nam/YYYY`, `/ngay-le/YYYY`, `/lich-thang/YYYY/MM` thuộc `Active Index Window ∩ verifiedSolarRange` | `index, follow` | Có (`/sitemap-years.xml`, `/sitemap-months.xml`) | Chủ dự án có thể nới rộng cửa sổ (vd: `±5` năm hoặc theo thập kỷ) sau khi theo dõi Search Console ở `R06`. |
| **Tầng 3 — Curated Notable Days** | `/lich-ngay/YYYY-MM-DD` trùng `HolidayOccurrence` nhóm `public-holiday` hoặc `tradition` trọng điểm trong `[currentYear - 1 .. currentYear + 1] ∩ verifiedSolarRange` | `index, follow` | Có (`/sitemap-days.xml`) | Chỉ mở rộng sang nhiều ngày hơn nếu `P1` bổ sung nội dung văn hóa/lịch sử có nguồn đã duyệt (`ADR-012`). |
| **Tầng 4 — Deep Utility (Ngoài cửa sổ)** | `/lich-ngay/*`, `/lich-thang/*`, `/lich-nam/*`, `/ngay-le/*` hợp lệ trong `[minSolarYear..maxSolarYear]` nhưng ngoài Tầng 2/3 | **`noindex, follow`** | **Không** | Vẫn giữ SSR đầy đủ + `<link rel="canonical">` chuẩn cho người dùng & deep link. |
| **Tầng 5 — Query Variants & Alias** | `/ngay-le`, `/lich-thang/YYYY/MM?day=...`, `/ngay-le/YYYY?category=...` | **`noindex, follow`** | **Không** | Canonical trỏ về URL gốc không query (`/ngay-le/{currentVnYear}`, `/lich-thang/YYYY/MM`, `/ngay-le/YYYY`). |
| **Tầng 6 — Errors & Technical** | `404`, `Out-of-Range`, `500`, `503`, `/api/v1/*`, `/healthz` | **`noindex, nofollow`** | **Không** | Không bao giờ index. |

### 5.3 Kiến trúc Sitemap Index (`/sitemap.xml`)

Sử dụng chuẩn **Sitemap Index** phân tách theo loại tài nguyên (giúp mở rộng sạch sẽ về sau theo từng năm/thập kỷ mà không phải viết lại cấu trúc):

```xml
<!-- GET /sitemap.xml (Production khi ALLOW_INDEXING=true và verifiedSolarRange != null) -->
<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>https://SITE_URL/sitemap-core.xml</loc>
    <lastmod>2026-12-18T00:00:00Z</lastmod>
  </sitemap>
  <sitemap>
    <loc>https://SITE_URL/sitemap-years.xml</loc>
    <lastmod>2026-12-18T00:00:00Z</lastmod>
  </sitemap>
  <sitemap>
    <loc>https://SITE_URL/sitemap-months.xml</loc>
    <lastmod>2026-12-18T00:00:00Z</lastmod>
  </sitemap>
  <sitemap>
    <loc>https://SITE_URL/sitemap-days.xml</loc>
    <lastmod>2026-12-18T00:00:00Z</lastmod>
  </sitemap>
</sitemapindex>
```

- **Số lượng URL thực tế tại MVP (ước lượng theo `Active Index Window` 4 năm):** `~4` (core) + `~8` (years + holidays-by-year) + `~48` (months) + `~30–100` (curated days) ≈ **`90–160` URLs** — hoàn toàn gọn sạch, không có URL rác hay trang trắng.
- **Quy tắc build `<loc>`:** Bắt buộc lấy origin từ biến môi trường `SITE_URL` (`TBD-01` khi chốt domain); không dùng `req.headers.host` trực tiếp để tránh lỗi *Host Header Injection* đầu độc URL canonical/sitemap (`S14`).
- **Ngưỡng sharding tương lai:** Mỗi sub-sitemap giới hạn tối đa `10.000` URL (thấp hơn trần `50.000` của Google); nếu sau MVP mở rộng có kiểm chứng, tách `/sitemap-days-YYYY.xml` theo năm.

### 5.4 Đặc tả `robots.txt`

| Môi trường | Nội dung trả về tại `GET /robots.txt` (`Content-Type: text/plain; charset=utf-8`) | Ghi chú Quan trọng |
|---|---|---|
| **Production** (`APP_ENV=production` & `ALLOW_INDEXING=true`) | `User-agent: *`<br>`Allow: /`<br>`Disallow: /api/`<br>`Disallow: /healthz`<br>`Sitemap: https://<SITE_URL>/sitemap.xml` | **Không** chặn `/_next/static/` để Googlebot tải đầy đủ CSS/JS khi render kiểm tra mobile-friendly & CWV (`NFR-03`). **Không** chặn `/lich-ngay/` hay query `?day=` bằng `robots.txt` để bot vẫn đọc được `<meta name="robots" content="noindex, follow">` và thẻ `canonical`. |
| **Staging / Preview / Local** (`APP_ENV!=production` hoặc `ALLOW_INDEXING=false`) | `User-agent: *`<br>`Disallow: /` | Kết hợp với header `X-Robots-Tag: noindex, nofollow` ở cả Nginx và Next.js (`§6.4`). |

---

## 6. Metadata, Open Graph, Structured Data & Bảo vệ Staging `noindex`

### 6.1 Template Metadata (`<title>` & `<meta name="description">`) Theo Từng Màn hình

> **Nguyên tắc biên tập SEO trung thực:**
> - Không chèn từ khóa lặp lại, không dùng cụm *"chính xác 100%"* khi chưa hoàn tất `Q01` (`MASTER_DESIGN.md` §13).
> - Chỉ nhắc Can Chi / Tiết khí trong `description` khi `CulturalInfo.status === "verified"`; nếu `unavailable`, `description` chỉ mô tả ngày dương, ngày âm (`isLeapMonth` rõ ràng), thứ và ngày lễ (nếu có).
> - `metadataBase` cấu hình tập trung từ `SITE_URL` (`env`, không hardcode domain giả).

| Screen | Template `<title>` Đề xuất | Quy tắc `<meta name="description">` | `og:type` & `og:locale` |
|---|---|---|---|
| `SCR-01` (`/`) | `Lịch Việt — Lịch Âm Dương Hôm Nay ({DD}/{MM}/{YYYY})` | `Hôm nay {Thứ}, {DD}/{MM}/{YYYY} dương lịch nhằm ngày {lunarDay} tháng {lunarMonthLabel} âm lịch. Xem lịch tháng, đổi ngày âm dương và ngày lễ Việt Nam.` | `website` · `vi_VN` |
| `SCR-02` (`/lich-ngay/YYYY-MM-DD`) | `Lịch ngày {DD}/{MM}/{YYYY} ({lunarDay}/{lunarMonth}{Nhuận?} Âm lịch) — Lịch Việt` | `{Thứ}, ngày {DD}/{MM}/{YYYY} dương lịch tương ứng ngày {lunarDay} tháng {lunarMonthLabel} năm {lunarYear} âm lịch` + *(tên lễ nếu có; Can Chi chỉ thêm khi `verified`)*. | `article` hoặc `website` · `vi_VN` |
| `SCR-03` (`/lich-thang/YYYY/MM`) | `Lịch tháng {M} năm {YYYY} (Âm Dương) — Lịch Việt` | `Xem lịch vạn niên tháng {M} năm {YYYY} đầy đủ 7 ngày trong tuần (Thứ Hai – Chủ nhật), tra cứu ngày âm lịch, ngày rằm, mùng một và các ngày lễ trong tháng.` | `website` · `vi_VN` |
| `SCR-04` (`/lich-nam/YYYY`) | `Lịch năm {YYYY} — Tổng quan 12 tháng Âm Dương — Lịch Việt` | `Lịch tổng quan 12 tháng năm {YYYY} dương lịch, đánh dấu ngày lễ, sự kiện quan trọng và liên kết nhanh sang từng tháng âm dương.` | `website` · `vi_VN` |
| `SCR-05` (`/doi-ngay-am-duong`) | `Đổi ngày Âm Dương — Chuyển đổi lịch Việt Nam — Lịch Việt` | `Công cụ chuyển đổi ngày dương lịch sang âm lịch và âm lịch sang dương lịch (hỗ trợ đầy đủ tháng nhuận) trong phạm vi {minYear}–{maxYear} theo giờ Việt Nam.` | `website` · `vi_VN` |
| `SCR-06` (`/ngay-le`, `/ngay-le/YYYY`) | `Ngày lễ và sự kiện năm {YYYY} — Lịch Việt` | `Danh sách ngày lễ chính thức, ngày kỷ niệm và ngày truyền thống Việt Nam năm {YYYY} kèm ngày âm/dương quy đổi và nguồn tham chiếu.` | `website` · `vi_VN` |
| `SCR-07` (`/gioi-thieu`) | `Giới thiệu phương pháp & Nguồn dữ liệu — Lịch Việt` | `Phương pháp tính lịch âm dương Việt Nam (UTC+7), phạm vi năm hỗ trợ, nguồn dữ liệu đối chiếu (phiên bản {rulesVersion}) và nguyên tắc minh bạch.` | `website` · `vi_VN` |
| `SCR-07` (`/chinh-sach`) | `Chính sách bảo mật & Quyền riêng tư — Lịch Việt` | `Thông tin về quyền riêng tư, xử lý dữ liệu và nguyên tắc vận hành của Lịch Việt.` | `website` · `vi_VN` |
| `SCR-07` (`404` / `Out-of-Range` / `500` / `503`) | `Không tìm thấy ngày hoặc trang — Lịch Việt` *(hoặc `Ngoài phạm vi hỗ trợ — Lịch Việt`)* | Mô tả ngắn hướng quay về `Hôm nay` hoặc `Đổi ngày`; gắn `robots: { index: false, follow: false }`. | Không cần OG chia sẻ cho trang lỗi |

### 6.2 Chính sách Structured Data (`JSON-LD`) Trung thực

Theo `MASTER_DESIGN.md` (§6.2): *"Dữ liệu có cấu trúc chỉ dùng schema phù hợp nội dung thực tế; không tạo rating/review/event giả."*

| Schema.org Type | Trang Áp dụng | Nội dung Hợp lệ | Nghiêm cấm |
|---|---|---|---|
| `WebSite` | `/` (`SCR-01`) | `name: "Lịch Việt"`, `url: SITE_URL`, `inLanguage: "vi-VN"` | **Cấm** gắn `SearchAction` giả nếu site chưa có trang tìm kiếm toàn văn; **cấm** thêm `sameAs` mạng xã hội giả. |
| `BreadcrumbList` | `SCR-02`, `SCR-03`, `SCR-04`, `SCR-06`, `/gioi-thieu`, `/chinh-sach` | Khớp 100% breadcrumb hiển thị thật trên UI (vd: `Trang chủ > Lịch năm 2026 > Tháng 12 > Ngày 18/12/2026`). | Không tạo breadcrumb ẩn hoặc khác cấp bậc với UI. |
| `WebPage` | `SCR-05`, `/gioi-thieu`, `/chinh-sach` | `name`, `description`, `url`, `inLanguage: "vi-VN"`, `dateModified` từ `RuleVersion.publishedAt` (nếu có). | **Cấm** `AggregateRating`, `Review`, `FAQPage` không có nội dung FAQ thật, và **cấm** `Event` schema bịa giờ/địa điểm/vé cho ngày lễ truyền thống. |

### 6.3 Kiểm soát Ngăn Chặn Index Môi trường Staging (`TC-023`, `R02`)

Môi trường Staging / Preview (`APP_ENV=staging` hoặc `ALLOW_INDEXING=false`) áp dụng **phòng vệ 4 lớp** đồng thời:

1. **Tầng Edge / Nginx (`R02`, `S14`):** Luôn chèn HTTP header `X-Robots-Tag: noindex, nofollow, noarchive` vào mọi response; đồng thời bật kiểm soát truy cập (HTTP Basic Auth / VPN / IP allowlist) vì `robots.txt` và `noindex` không phải cơ chế bảo mật.
2. **Tầng Next.js HTTP Headers / Middleware (`W14`):** Khi `ALLOW_INDEXING !== "true"`, Next.js gắn `X-Robots-Tag: noindex, nofollow, noarchive` cho tất cả Pages, Route Handlers (`/api/v1/*`, `/healthz`), `/sitemap*.xml` và static routes.
3. **Tầng HTML Metadata:** `generateMetadata()` ép `<meta name="robots" content="noindex, nofollow" />` trên mọi trang nếu `ALLOW_INDEXING !== "true"`.
4. **Tầng `/robots.txt`:** Trả `User-agent: *\nDisallow: /` (không chứa dòng `Sitemap:`).

---

## 7. Hợp đồng Kiểm thử & Ma trận Truy vết (`TC-002`, `TC-003`, `TC-013`, `TC-017`–`TC-019`, `TC-023`)

| Test Case / Nhóm | Kịch bản Kiểm chứng cho `S12` (Thực thi ở `W02`, `W14`, `Q02`, `Q07`, `R02`) | Kết quả Mong đợi |
|---|---|---|
| **`TC-002`** | Mở deep link `/lich-ngay/YYYY-MM-DD` hợp lệ (từ fixture) không bật JS hoặc với JS | HTTP `200`, SSR HTML chứa đúng ngày dương/âm, `<title>` & `<link rel="canonical">` khớp `YYYY-MM-DD`. |
| **`TC-003`** | Truy cập `/lich-ngay/2026-02-31`, `/lich-ngay/1900-02-29`, `/lich-ngay/2026-2-5`, `/lich-thang/2026/13`, `/lich-ngay/1850-01-01` | Tất cả trả HTTP **`404`** + `SCR-07` recovery rõ ràng (`Invalid Date` vs `Out-of-Range`), `noindex, nofollow`, **không** tự sửa ngày sang `2026-03-03`. |
| **`TC-013`** | Chuỗi Back/Forward/Reload qua `/` → `/lich-ngay/...`, `/lich-thang/2026/12?day=18` → `/lich-ngay/2026-12-18` → Back, `/ngay-le/2026?category=public-holiday` → Reload | State `selectedDay` và `category` khôi phục chính xác; reload `/lich-ngay/YYYY-MM-DD` giữ nguyên ngày; reload `/` luôn là Hôm nay VN. |
| **`TC-017`** | Tắt JavaScript ở browser hoặc `curl` mọi route `SCR-01`–`SCR-07` | Toàn bộ nội dung lịch cốt lõi và các thẻ `<a href="...">` điều hướng chính có mặt nguyên vẹn trong HTML SSR. |
| **`TC-018`** | Truy cập `/lich-thang/2026/2`, `/lich-thang/2026/2?day=5`, `/lich-nam/2026/` | HTTP **`308`** tới `/lich-thang/2026/02`, `/lich-thang/2026/02?day=5`, `/lich-nam/2026`. Nếu `/lich-thang/2026/2?day=31` → `308` tới `/lich-thang/2026/02`. |
| **`TC-019`** | Kiểm tra `/robots.txt`, `/sitemap.xml`, `/sitemap-*.xml`, canonical & `meta robots` | Sitemap chỉ chứa URL canonical hợp lệ trong `Active Index Window ∩ verifiedSolarRange` (không chứa `73.000` ngày, không chứa `/api/*`, không chứa `404` hay `?day=`). Mọi URL có `?day=` / `?category=` và trang lỗi mang `noindex`. |
| **`TC-023`** | Triển khai với `APP_ENV=staging` / `ALLOW_INDEXING=false` | `robots.txt` trả `Disallow: /`, mọi route có header `X-Robots-Tag: noindex, nofollow`, HTML có `meta robots noindex`, và Edge yêu cầu xác thực truy cập. |
| **Zero-Dead-Link Audit** | Crawl toàn bộ link trên `SCR-00`–`SCR-07` | 0 link `href="#"`, 0 link tới `P1`–`P3`, 0 `404` nội bộ, mọi ô out-of-range trên `SCR-03` bị `disabled` (không tạo `<a href>`). |

---

## 8. Tổng hợp Quyết định Đề xuất (`Proposed`), Rủi ro & Checklist Tự kiểm tra

### 8.1 Danh sách Quyết định Đề xuất Thuộc `S12` (Chờ Duyệt tại `S15` / `U06` / `G02`)

| Mã quyết định | Tham chiếu `decision-log` | Nội dung Đề xuất (`Proposed`) | Mốc chốt |
|---|---|---|---|
| **`D-S12-01`** | `S11` §4.2, `ADR-010` | Trả **HTTP `404`** + giao diện chuyên biệt `SCR-07 Out-of-Range` (`noindex, nofollow`) cho đường dẫn ngày/tháng/năm vượt `[minSolarYear..maxSolarYear]` *(chỉ dùng `422` cho JSON `/api/v1`)*. | `S15`, `G02` |
| **`D-S12-02`** | `TBD-04`, `ADR-011` | Trên `SCR-03`: đổi tháng bằng `‹`/`›`/Picker đặt `selectedDay` về **`1`** (trừ `Hôm nay`); bấm ô trong tháng dùng `router.replace` cập nhật `?day=DD`; `?day` sai hiển thị `StatusBanner` không chặn + fallback mặc định; canonical bỏ `?day`. | `U06`, `S15` |
| **`D-S12-03`** | `TBD-05`, `ADR-010` | `/ngay-le` trả **`200 OK`** SSR cho năm VN hiện tại với `<link rel="canonical">` trỏ tới `/ngay-le/{currentVnYear}` và `noindex, follow`; `/ngay-le` không nằm trong sitemap để tránh trùng lặp. | `S15`, `G02` |
| **`D-S12-04`** | `TBD-06`, `ADR-012` | Áp dụng **SEO Index có chọn lọc 6 tầng**: chỉ `index` & đưa vào sitemap các hub cốt lõi + cửa sổ `[currentYear-1 .. currentYear+2]` (`years`, `months`, `holidays`) + ngày lễ/Tết tiêu biểu trong `[currentYear-1 .. currentYear+1]` giao với `verifiedSolarRange`; phần còn lại để `noindex, follow`. | `S15`, `G02` |
| **`D-S12-05`** | `ADR-010` | Lối tắt `/lich-ngay`, `/lich-thang`, `/lich-nam` (thiếu tham số) trả **`307 Temporary Redirect`** về trang thời gian VN hiện tại; `/lich-thang/YYYY/M` trả **`308`** về `0M`; `/lich-ngay/YYYY-M-D` trả **`404`** nhất quán `S11`. | `S15`, `G02` |
| **`D-S12-06`** | `TC-019`, `TC-023` | Dùng biến môi trường `SITE_URL` làm nguồn duy nhất cho `metadataBase`, canonical và sitemap; staging bật đồng thời `X-Robots-Tag: noindex, nofollow`, `meta noindex`, `Disallow: /` và Auth ở Nginx (`R02`). | `S14`, `S15`, `R02` |

### 8.2 Rủi ro & Điểm Cần Đồng bộ Sang `S13`, `S14`, `U01`, `U06`, `W02`

1. **Rủi ro `notFound()` vs Custom `Out-of-Range` Status trên Next.js App Router (`W02`):** Cần xác minh ở `F01`/`W02` cách render view `SCR-07 Out-of-Range` mà vẫn bảo đảm HTTP status code thực tế là `404` (không bị Next.js trả nhầm `200` khi render component lỗi trực tiếp trong Page).
2. **Đồng bộ `WebRouteParser` cho `?day=` không hợp lệ (`S11` → `W02`):** `interfaces.md` (§5.1) khai báo `parseMonthSelectedDayQuery(...): number | null`. Khi triển khai tại `W02`, Page của `SCR-03` chỉ cần kiểm tra thêm `rawDay !== undefined` khi `selectedDay === null` để kích hoạt `invalidDayQuery: true` cho `StatusBanner`, không phá vỡ chữ ký interface đã chốt ở `S11`.
3. **Phụ thuộc `TBD-01` (Domain chính thức) & `C03`–`Q01` (`verifiedSolarRange`):** Chưa chốt domain thật (`SITE_URL` giữ placeholder cấu hình env tại `F01`/`R01`); trước khi `verifiedSolarRange` khác `null`, hệ thống không được sinh sitemap công khai cho hàng loạt năm chưa kiểm chứng.
4. **Handoff sang `S13` (`render-cache.md`) & `S14` (`security-operations.md`):** `S13` cụ thể hóa TTL động tới `00:00:00 Asia/Ho_Chi_Minh` cho `/` và `/ngay-le`, cache tags theo `rulesVersion`, và tránh mismatch hydration; `S14` cụ thể hóa rate limit cho route động, bảo vệ Host header và auth cho staging.

### 8.3 Checklist Tự kiểm tra AC của `S12`

- [x] **AC 1 — Route matrix đủ mỗi SCR, HTTP status và back/forward/reload:** Đã lập đầy đủ cho `SCR-00`–`SCR-07`, `/robots.txt`, `/sitemap*.xml`, `/api/v1/calendar/*`, `/healthz` (§2), kèm quy tắc chuẩn hóa `308`/`307`/`404`/`503`/`500` (§3), `?day=DD` (§3.3), `/ngay-le` (§3.4) và hành vi `Back`/`Forward`/`Reload` & deep link (§2, §3.5).
- [x] **AC 2 — Không tạo mass thin pages hoặc dữ liệu giả:** Đã khóa không pre-render 73.000+ trang ngày (§4), thiết lập ma trận index có chọn lọc 6 tầng & sitemap index giới hạn theo `Active Index Window ∩ verifiedSolarRange` (§5), cấm `lastmod`/JSON-LD/domain/liên hệ giả (§5.3, §6.1–§6.2), và áp dụng 4 lớp `noindex` cho staging (§6.3).
- [x] **Tuân thủ Design Phase trước `G02`:** Chỉ tạo tài liệu đặc tả thiết kế `docs/design/routing-seo.md`; không scaffold source code, không cài package, không tạo DB/migration thật, không bịa dữ liệu lịch.
