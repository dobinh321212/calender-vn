# Báo cáo Nghiệm thu System Design (`S15`) — Lịch Việt

- **Task ID:** `S15` (Exit Gate Phase S — System Design, Calendar Rules & Database Design)
- **Ngày lập:** `2026-12-18`
- **Trạng thái tài liệu:** **`IN_REVIEW`** *(Chờ Reviewer Agent kiểm định độc lập và **Chủ dự án phê duyệt Exit Gate `S15`** trước khi chuyển tiếp sang Phase U hoàn thiện / Design Gate `G02`.)*
- **Ràng buộc Giai đoạn Design:** Tài liệu này tổng hợp kết quả thiết kế từ `S01`–`S14`. Hệ thống **chưa** scaffold source code (`apps/web/`, `packages/calendar-engine/`), **chưa** tạo `prisma/schema.prisma`, `Dockerfile` hay database thật, và **chưa** tuyên bố phạm vi năm `1900–2100` đã được kiểm chứng thực nghiệm trước `C03`–`C05` & `Q01`.
- **Tài liệu gốc đối chiếu:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL, §4–§7, §15, §18–§20, §23)
  - [PLAN TASK.md](../PLAN%20TASK.md) (§2–§3, §5 `S01`–`S15`)
  - [00-product-brief.md](../00-product-brief.md) (`A01`) · [traceability.md](../requirements/traceability.md) (`A03`) · [decision-log.md](../project/decision-log.md) (`A04`, `S08`) · [phase-A-summary.md](./phase-A-summary.md)
  - [docs/adr/index.md](../adr/index.md) *(đồng đầu ra của `S15`)*

---

## 1. Tổng hợp Hoàn thành Phase S (`S01` – `S14`)

Tất cả **14 task tiền đề** trong Phase S (bao gồm toàn bộ `9` dependencies trực tiếp của `S15`: `S03, S04, S05, S06, S10, S11, S12, S13, S14`) đã hoàn tất kiểm định độc lập bởi Reviewer Agent và đạt trạng thái `DONE`:

| Task ID | Nhóm Nội dung | Trạng thái | Reviewer / Gate | Tài liệu Đầu ra Chính |
|---|---|---|---|---|
| `S01` | Nguồn lịch âm VN & License | `DONE` | Reviewer `78a32666` (`APPROVED` 1/3) | [lunar-calendar-sources.md](../research/lunar-calendar-sources.md) |
| `S02` | Phạm vi năm, Timezone & Civil Date | `DONE` | Reviewer `89d3a2d8` (`APPROVED` 1/3) | [03-calendar-rules.md](../03-calendar-rules.md), [ADR-005-006-007.md](../adr/ADR-005-006-007.md) |
| `S03` | Calendar Engine & Fixture Plan | `DONE` | Reviewer `adbcbbf7` (`APPROVED` 1/3) | [calendar-engine.md](../design/calendar-engine.md), [fixture-manifest.md](../research/fixture-manifest.md) |
| `S04` | Can Chi, Tiết khí & Giờ Hoàng đạo (`FR-07`) | `DONE` | Reviewer `afd7067a` (`APPROVED` 1/3) | [cultural-rules.md](../design/cultural-rules.md), [ADR-008.md](../adr/ADR-008.md) |
| `S05` | Ngày lễ, Quy tắc & Override (`FR-06`) | `DONE` | Reviewer `f47e67be` (`APPROVED` 1/3) | [holiday-rules.md](../design/holiday-rules.md), [ADR-014.md](../adr/ADR-014.md) |
| `S06` | Kiến trúc Tổng thể hệ thống | `DONE` | Reviewer `b0cd8cc6` (`APPROVED` 1/3) | [01-system-design.md](../01-system-design.md), [ADR-003-004.md](../adr/ADR-003-004.md) |
| `S07` | Data Model & Dictionary MVP (File tĩnh) | `DONE` | Reviewer `50fa8e47` (`APPROVED` 1/3) | [data-model.md](../design/data-model.md), [data-dictionary.md](../design/data-dictionary.md) |
| `S08` | Đánh giá & Quyết định Database | `DONE` | Chủ dự án duyệt **Chế độ B** + Reviewer `c6068cc9` (`APPROVED`) | [ADR-DB-001.md](../adr/ADR-DB-001.md) |
| `S09` | Logical ERD Database (`P0` & `P1`/`P2`) | `DONE` | Reviewer `f09c1b97` (`APPROVED` 1/3) | [database-erd.md](../design/database-erd.md) |
| `S10` | Schema Vật lý MySQL 8.x & Migration | `DONE` | Reviewer `8e26028d` (`APPROVED` 1/3) | [database-physical-design.md](../design/database-physical-design.md) |
| `S11` | Service Interface, Error Model & OpenAPI | `DONE` | Reviewer `fcb09087` (`APPROVED` 1/3) | [interfaces.md](../design/interfaces.md), [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml) |
| `S12` | Route, Điều hướng & SEO | `DONE` | Reviewer `3e5ab7f2` (`APPROVED` 1/3) | [routing-seo.md](../design/routing-seo.md) |
| `S13` | Clock, Render, State & Cache | `DONE` | Reviewer `d6b0af2f` (`APPROVED` 1/3) | [render-cache.md](../design/render-cache.md) |
| `S14` | Bảo mật, Privacy & Vận hành | `DONE` | Reviewer `7ce28c8f` (`APPROVED` 1/3) | [security-operations.md](../design/security-operations.md) |

---

## 2. Kết quả Kiểm định Tổng thể Theo Từng Trụ cột System Design

### 2.1 Kiến trúc Tổng thể & Tách biệt Boundary (`S06`, `S03`, `S11`)
- **Kiến trúc đã chốt:** Next.js Full-stack Modular Monolith + TypeScript strict + MySQL 8.x (`MASTER_DESIGN.md` v1.2, `A01`, `A04`, `S08`), vận hành **Docker-first** (`app` + `mysql` nội bộ; loại bỏ Laravel, Redis, Message Queue, Auth/CMS ở MVP).
- **Chiều phụ thuộc một chiều được bảo toàn xuyên suốt `S03`–`S14`:**
  - `Browser (Client Islands)` → `Same-origin /api/v1` → `Route Handlers` → `CalendarService` → `RuleRepository` / `ClockAdapter` / `packages/calendar-engine`.
  - `Next.js Server Components` → gọi trực tiếp `CalendarService` (**0 HTTP loopback**).
  - `packages/calendar-engine`: 11 module Pure TypeScript theo đồ thị DAG không chu trình (`domain`, `solar`, `astronomy`, `lunar`, `holidays`, `can-chi`, `solar-terms`, `culture`, `day`, `month`, `year`), **0 import** React/Next.js/Prisma/network/`Date.now()`.

### 2.2 Calendar Rules, Data Provenance & Chống Bịa Dữ liệu (`S01`–`S05`)
- **Âm lịch Việt Nam (`S01`, `S02`):** Chuẩn múi giờ `Asia/Ho_Chi_Minh` (`UTC+7`), tuần bắt đầu Thứ Hai (`A01`), tháng nhuận dùng `{ month: 1..12, isLeapMonth: boolean }` (**cấm `month = 13`**), cấm silent normalization (`2026-02-31`, `1900-02-29` → `INVALID_DATE`). Loại bỏ `lunar-typescript` (`UTC+8`, lệch Tết 1985/2007) và code phi thương mại `amlich-hnd.js`.
- **Kiểm chứng độc lập 3 lớp (`S03`):** Đối chiếu NASA `UT + 7h` (Lớp 1), HKO `1901–2100` `UTC+8` + Lê Thành Lân/Hoàng Xuân Hãn (Lớp 2), và Golden Fixtures + Exhaustive Property Tests (Lớp 3). Dải `1901–2100` (Phương án A) là đề xuất ưu tiên; `verifiedSolarRange` giữ `null` cho tới khi pass `C03`–`C05` & `Q01`.
- **Văn hóa `FR-07` (`S04` & `ADR-016`):** Phân tách `solarTerm` (thiên văn `15°`), `canChi` (đề xuất Hệ A Tết/tháng âm) và `auspiciousHours` (13 segments phủ `[0, 1440)`, đề xuất H1 Civil-day). Mặc định cả 3 trả `CulturalInfo.status = "unavailable"` cho tới khi đạt đủ 4 điều kiện Gate (`C07`–`C09` + duyệt `G02`). Việc nên làm/kiêng kỵ giữ ở `P1` (`X01`).
- **Ngày lễ `FR-06` (`S05`):** Mô hình 2 lớp `HolidayRule` (`BLLĐ 2019` + lịch sử `effectiveFromYear`) + `HolidayOverride` (Thông báo Chính phủ/BNV), cấm suy đoán nghỉ bù cho năm chưa có công văn, mặc định `leapMonthPolicy: "regular-only"`.

### 2.3 Data Model, Database & Physical Design (`S07`–`S10`)
- **Quyết định Gate `S08` (`ADR-DB-001` Chế độ B `Accepted`):** Dùng **MySQL 8.x + Prisma ORM** ngay từ MVP cho **7 bảng `DATA-REF`** (`rule_versions`, `rule_sources`, `rule_version_sources`, `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`, `active_rule_version`). File tĩnh JSON (`S07`) đóng vai trò nguồn kiểm duyệt/import (có SHA-256 + 6 bước validate) và fallback khẩn cấp (`RULE_REPO_MODE=file`).
- **Không lưu 73.049 ngày vào SQL:** Toàn bộ `SolarDate`/`LunarDate`/`DayInfo`/`MonthGrid`/`YearOverview` tính động bởi Engine; 7 bảng `P1`/`P2` (`content_articles`, `users`, `user_settings`, `reminders`, `user_devices`, `notifications`, `audit_logs`) chỉ ở mức blueprint tham khảo (`S09`–`S10`), **không** tạo migration ở MVP.
- **Bảo toàn dữ liệu & toàn vẹn:** `Civil Date` (`DATE`, `SMALLINT`, `TINYINT`) tách khỏi `DATETIME(3) UTC`; ràng buộc `CHECK (month IS NULL OR month BETWEEN 1 AND 12)` cấm `month = 13`; tách quyền `lichviet_ro` (`SELECT` only) vs `lichviet_migrator`; thiết kế đầy đủ `T-DB-01`..`T-DB-07` và quy trình backup/restore `mysqldump`.

### 2.4 Service Contracts, Routing/SEO, Clock/Render/Cache & Security/Ops (`S11`–`S14`)
- **API Contract (`S11`):** [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml) chuẩn **OpenAPI 3.0.3** với **10 endpoints** (`/api/v1/calendar/*` + `/healthz`), **41 schemas**, `isLeapMonth=0|1` bắt buộc, đồng bộ hoàn toàn 4 optional fields của `S04`, `RuleSource.sourceKey` (`S07`), `HolidayOccurrence.ruleKey` (`D-S07-03`), và ánh xạ lỗi thống nhất (`422` API vs `404`/`503` SSR).
- **Routing & SEO (`S12`):** Đủ route `SCR-00`–`SCR-07`, `308` chuẩn hóa cú pháp (`/lich-thang/YYYY/0M`, trailing slash), `307` cho lối tắt (`/lich-ngay`, `/lich-thang`, `/lich-nam`), `404` cho ngày vô nghĩa & Out-of-Range SSR (`D-S12-01`), `?day=DD` không làm rác History (`router.replace`), và chính sách **SEO chọn lọc 6 tầng** (`Active Index Window ∩ verifiedSolarRange`, ~90–160 URLs thay vì ~73.000 trang mỏng).
- **Clock, Render & Cache (`S13`):** `ClockAdapter` dùng `Intl.DateTimeFormat(..., { timeZone: "Asia/Ho_Chi_Minh" }).formatToParts`; 6 guardrails chống SSR hydration mismatch; zero N+1 (`getYearOverview` tách khỏi `getDayInfo`); Cache 3 tầng theo `rulesVersion` + cap `s-maxage <= safeSecondsUntilVnMidnight` + client midnight sync + LKG `15 phút` + atomic publish/rollback `revalidateTag`.
- **Bảo mật, Privacy & Vận hành (`S14`):** Threat Model `TH-01`–`TH-10`, `Risk → Control → Test` `RSK-01`–`RSK-14`, CSP + self-host font, Rate Limit 2 tầng (`429`), Zero PII/tracking ở MVP, JSON structured logs redact secrets & mask IP, `/healthz` trả `200 degraded` trong grace window `15 phút` & `503 unavailable` khi quá hạn/cold-start, 4 lớp `noindex` + Edge Auth cho Staging, và 5 nhóm hàng rào bảo mật trước khi mở `P1`–`P3`.

### 2.5 Kiểm tra Sơ đồ & Liên kết Tài liệu Phase S (Kết quả Kiểm tra Thực tế)
- **Kiểm tra thư mục gốc (`2026-12-18`):** Chỉ có `.agents`, `.git`, `.gitattributes`, `AGENTS.md`, `TASK`, `contracts`, `docs`, `gemini` — **không** tồn tại production code (`apps/`, `packages/`), `prisma/schema.prisma`, `Dockerfile`, hay DB thật trước Gate `G02`.
- **Kiểm tra toàn vẹn liên kết & sơ đồ trên `23` file Phase S & ADR:**
  - Tổng số sơ đồ **Mermaid:** **`22` sơ đồ** across `11` tài liệu (`01-system-design.md`: 3, `ADR-DB-001.md`: 1, `calendar-engine.md`: 1, `holiday-rules.md`: 1, `data-model.md`: 1, `database-erd.md`: 4, `database-physical-design.md`: 1, `interfaces.md`: 1, `routing-seo.md`: 1, `render-cache.md`: 7, `security-operations.md`: 1).
  - Liên kết Markdown nội bộ bị gãy: **`0` lỗi** trên toàn bộ `23` file kiểm tra.
  - Hợp đồng OpenAPI `contracts/openapi/calendar-v1.yaml`: parse YAML hợp lệ, chuẩn `3.0.3`, `10` paths, `41` schemas.

---

## 3. Kiểm tra ADR & Chủ sở hữu (`ADR-001`–`ADR-016`, `ADR-DB-001`, `ADR-API-001`)

Chi tiết đầy đủ trạng thái, tài liệu nguồn, Owner và 48 quyết định con (`D-S02-01`..`D-S14-05`) được tổng hợp tại **[docs/adr/index.md](../adr/index.md)**. Tóm tắt theo mức độ phê duyệt:

| Nhóm Trạng thái ADR | Số lượng | Danh sách ADR | Ghi chú Minh bạch |
|---|---:|---|---|
| **`Accepted` toàn phần** | `3` | `ADR-001`, `ADR-002`, `ADR-016` | Đã chốt tại `A01` và Exit Gate `A04`. |
| **`Accepted` phần lõi / `Proposed` hoặc `TBD` phần chi tiết** | `11` | `ADR-003`, `ADR-005`, `ADR-006`, `ADR-009`, `ADR-010`, `ADR-011`, `ADR-012`, `ADR-013`, `ADR-015`, `ADR-DB-001`, `ADR-API-001` | Nền tảng (Next.js+TS+MySQL, Docker-first, UTC+7, Thứ Hai, SEO chọn lọc, Light Mode, tên "Lịch Việt", Chế độ B DB, `/api/v1` same-origin) đã `Accepted`; các tham số thiết kế/hạ tầng giữ nguyên trạng thái `Proposed` / `TBD` có Owner. |
| **`Proposed` / `TBD` toàn phần** | `4` | `ADR-004`, `ADR-007`, `ADR-008`, `ADR-014` | Các quyết định kiến trúc Engine, phương pháp/nguồn lịch âm, quy ước `FR-07`, nguồn/danh mục ngày lễ `FR-06` — chờ Chủ dự án chốt tại **`S15`** / **`G02`**. |

- **Ghi nhận cấu trúc file ADR:** `6` tài liệu ADR độc lập đã tồn tại trong `docs/adr/` (`ADR-001-002-016.md`, `ADR-003-004.md`, `ADR-005-006-007.md`, `ADR-008.md`, `ADR-014.md`, `ADR-DB-001.md`). Các `ADR-009`, `ADR-010`, `ADR-011`, `ADR-012`, `ADR-013`, `ADR-API-001` hiện được đặc tả tập trung trong `decision-log.md` và các tài liệu `S11`–`S14` (hoặc Phase `U` / `R01`), và đã được lập chỉ mục đầy đủ trong [docs/adr/index.md](../adr/index.md) (không tự chế trạng thái `Accepted`).

---

## 4. Các Vấn đề Chưa Chốt (`Unresolved Issues`): `Blocking` vs `Deferred`

> Tuân thủ tiêu chí `S15`: **tuyệt đối không che giấu `TBD` hoặc tự động duyệt ngầm**. Mọi điểm chưa chốt được phân loại dứt khoát thành **Blocking** (cần quyết định tại `S15` / `G02`) hoặc **Deferred** (chuyển có điều kiện sang Phase `U`, `F`, `W`, hoặc `R`).

### 4.1 Danh sách `Blocking` (Cần Chủ dự án quyết định tại `S15` hoặc trước/tại Design Gate `G02`)

| Mã | Nguồn / ADR | Vấn đề Cần Quyết định | Phương án Đề xuất (`Proposed`) | Phương án Thay thế | Owner | Mốc Phải Chốt |
|---|---|---|---|---|---|---|
| **`BLK-S15-01`** (`BLK-02`) | `ADR-006`, `D-S02-01`, `D-S02-02` | **Dải năm phát hành đề xuất & quy ước múi giờ lịch sử trước `1975`** *(chỉ công bố sau khi pass `C03`–`C05` & `Q01`)* | **Phương án A (`1901–2100`, `200` năm)** + hồi tố đồng nhất `UTC+7` kèm giải thích trên `/gioi-thieu`. | **Phương án B (`1900–2100`)** (thêm đối chiếu thủ công năm `1900`) hoặc **Phương án C (`1976–2100`)** (thuần sau `13/06/1975`). | Chủ dự án + System Designer | **`S15` / `G02`** |
| **`BLK-S15-02`** (`BLK-02`) | `ADR-007`, `D-S02-04`, `D-S02-03` | **Nhân thiên văn trong kiến trúc Hybrid & chính sách biên `±2`** | **Phương án 4B (`astronomy-engine` `MIT`)** bọc sau `AstronomyProvider` + `Solar-Bounded Range ±2`. | **Phương án 4A:** Tự viết 100% Meeus + $\Delta T$ (0 dependency ngoài). | Chủ dự án + System Designer | **`S15` / `G02`** |
| **`BLK-S15-03`** (`BLK-03`) | `ADR-008`, `ADR-016`, `D-S04-01`..`03` | **Quy ước `FR-07` & phạm vi bật ở MVP** *(mặc định `unavailable` trước `C07`–`C09`)* | Can Chi **Hệ A (`vn-canchi-tet-lunar-v1`)**, Tiết khí `UTC+7`, Giờ Tý **H1 Civil-day (`13` segments)**; ưu tiên bật `solarTerm` + `canChi` + xem xét `auspiciousHours` kèm disclaimer sau khi pass `C07`–`C09`. | Can Chi **Hệ B** (Lập Xuân); Giờ Tý **H2** (Next-day Dạ Tý); hoặc giữ một phần/toàn bộ `FR-07` ở `unavailable` nếu thiếu fixture. | Chủ dự án + System Designer | **`S15` / `G02`** |
| **`BLK-S15-04`** (`BLK-04`) | `ADR-014`, `D-S05-01`..`04` | **Nguồn ngày lễ, Mùng 1/Rằm, danh mục Kỷ niệm/Truyền thống & ngày hoán đổi** | Nguồn BLLĐ 2019 + Thông báo `chinhphu.vn`; Mùng 1/Rằm mô hình `lunar-monthly` (`monthly-observance`); danh mục tự biên tập **15–25 mốc** chốt chi tiết trước `F03`; hiển thị `annotate-swap` với `isOfficialDayOff: false`. | Chỉ phát hành ~10 mốc lớn ban đầu hoặc ẩn `annotate-swap` trên lịch ngày. | Chủ dự án + System Designer | **`S15` / `G02`** *(danh sách chi tiết trước `F03`)* |
| **`BLK-S15-05`** | `ADR-003`, `ADR-004`, `D-S06-01`..`04`, `D-S03-01`..`03` | **Xác nhận kiến trúc Modular Monolith, Pure TS Engine & Hybrid Render** | Duyệt mô hình 1 app Next.js + `packages/calendar-engine` pure TS + `CalendarService` chung cho SSR & `/api/v1` + `INVALID_DATE` trước `OUT_OF_SUPPORTED_RANGE`. | — *(bắt buộc chốt làm nền tảng code sau `G02`)* | Chủ dự án + System Designer | **`S15` / `G02`** |
| **`BLK-S15-06`** | `ADR-DB-001`, `D-S07-01`, `D-S10-01`..`04` | **Chi tiết Schema Vật lý MySQL 8.x & Vị trí duy nhất file nguồn tĩnh** | Duyệt 7 bảng `DATA-REF` (`source_keys_json`), collation `utf8mb4_0900_ai_ci`, `UTC` session, `--create-only` + `CHECK`/`GRANT`, retention `>= 5` version. **Thống nhất 1 đường dẫn file tĩnh: `apps/web/data/calendar/`** (khớp `S06`/`S14`/`PLAN TASK.md` `F03`; `packages/calendar-engine` không giữ bản copy có `fs`). | Đặt ở `data/calendar/` tại root workspace (cần chú ý COPY vào Docker image `app`). | Chủ dự án + System Designer | **`S15` / `G02`** *(chốt đường dẫn trước `F01`/`F03`)* |
| **`BLK-S15-07`** | `ADR-API-001`, `ADR-010`, `ADR-012`, `D-S11`..`D-S14` | **Chính sách API, Routing, SEO chọn lọc, Cache nửa đêm VN & Bảo mật/Healthz** | Duyệt OpenAPI `v1` (`{ data, meta }`, `isLeapMonth=0\|1`), `404` Out-of-Range SSR, `/ngay-le` `200` canonical `/ngay-le/{currentVnYear}`, SEO 6 tầng, TTL `<= secondsUntilVnMidnight`, LKG `15 phút` + `/healthz` `200 degraded` vs `503`, Rate limit 2 tầng & tách `lichviet_ro`/`lichviet_migrator`. | `/ngay-le` dùng `307` redirect (`S12` Phương án B); không dùng LKG grace window (rớt DB trả `503` ngay). | Chủ dự án + System Designer | **`S15` / `G02`** |

### 4.2 Danh sách `Deferred` (Có chủ ý chuyển tiếp sang Phase U / F / W / R, không chặn kết thúc Phase S)

| Mã | Nguồn / ADR | Hạng mục Chuyển tiếp (`Deferred`) | Lý do Hoãn & Ràng buộc | Owner | Mốc Giải quyết |
|---|---|---|---|---|---|
| **`DEF-S15-01`** (`TBD-01`) | `ADR-015`, `D-S12-06` | Domain chính thức (`SITE_URL`), logo và bộ nhận diện đồ họa | Chưa chốt thương hiệu/domain trước Phase U & R01; sử dụng `SITE_URL` env, cấm hardcode domain giả. | Chủ dự án + UI/UX Designer | **`U02`**, **`U13`**, **`R01`** |
| **`DEF-S15-02`** | `ADR-009`, `D-S14-01` | Hệ thống Design Tokens, Palette đỏ son/kem, Typography (`Be Vietnam Pro` self-hosted) | Thuộc phạm vi Phase U (`U02`–`U13`), không thuộc phạm vi System Design. | UI/UX Designer + Chủ dự án | **`U02`**, **`U13`** |
| **`DEF-S15-03`** (`TBD-04`) | `ADR-011`, `D-S12-02` | Xác nhận cuối cùng hành vi `selectedDay` khi đổi tháng trên `SCR-03` | `S12` đã đề xuất đặt về ngày `1` (trừ `Hôm nay`); cần đối chiếu với prototype tương tác của `SCR-03`. | UI/UX Designer + Chủ dự án | **`U06`**, **`U13`**, **`G02`** |
| **`DEF-S15-04`** (`TBD-09`) | `A04`, `S14` | Địa chỉ email hỗ trợ cụ thể tại Footer & `SCR-07` (`/chinh-sach`) | Kênh email đã `Accepted` tại `A04`; địa chỉ cụ thể chỉ cần trước khi dựng UI trang tĩnh & công bố. | Chủ dự án + UI/UX Designer | **`U10`**, **`R01`** |
| **`DEF-S15-05`** (`TBD-10`) | `ADR-003`, `ADR-DB-001`, `D-S06-05` | Pin phiên bản chính thức của `Next.js`, `React`, `MySQL 8.x`, `Prisma`, `Tailwind`, `shadcn/ui`, `Zod`, `Vitest`, `Playwright`, `pnpm` | Cấm cài dependency/scaffold trước `G02`; kiểm tra version tương thích & license chính thức khi chạy `F01`. | System Designer / Developer | **`F01`** *(sau `G02`)* |
| **`DEF-S15-06`** | `S07`, `S12`, `S14` | Các chi tiết triển khai đã nhận diện sẵn ở `F03`/`W02`/`W15`:<br>1) 2 JSON Schemas còn lại (`holiday-override`, `cultural-rules` — minor `S07`)<br>2) Kiểm chứng `notFound()` status `404` cho `Out-of-Range` & `invalidDayQuery` (`W02`)<br>3) Đánh giá static CSP (`'unsafe-inline'`) vs dynamic nonce (`W15`) | Phụ thuộc version Next.js/validator thực tế sau `G02`; không làm thay đổi kiến trúc hoặc contract đã thiết kế. | Developer Agent | **`F03`**, **`W02`**, **`W15`** |
| **`DEF-S15-07`** (`ADR-013`) | `ADR-013`, `D-S14-05` | Chọn nhà cung cấp VPS / Managed Hosting, cấu hình server, ngân sách, domain & CI/CD thực tế | Định hướng VPS + Docker + Nginx đã `Accepted`; ngân sách & deploy công khai thuộc Gate riêng sau `G02`. | Chủ dự án + DevOps | **`R01`**, **`R03`**, **`R05`** |
| **`DEF-S15-08`** | `ADR-002`, `S09`, `S11`, `S14` | Toàn bộ tính năng `P1`–`P3` (`X01`–`X11`), `7` bảng DB mở rộng & `TRG-API-01..03` | Ngoài phạm vi MVP; bị khóa bởi 5 nhóm hàng rào bảo mật/pháp lý (`S14` §6) và chỉ mở khi Chủ dự án duyệt scope mới. | Chủ dự án | **Post-MVP (`X01`–`X11`)** |
| **`DEF-S15-09`** *(Housekeeping)* | `TASK/` | File `TASK/S08 Đánh giá và quyết định nhu cầu database.md` còn tồn song song với bản `(done).md` | Tồn dư thao tác ở `S08`; không ảnh hưởng nội dung thiết kế; bàn giao Coordinator dọn khi đóng Phase S. | Coordinator | **Đóng Phase S (`S15`)** |

---

## 5. Đối chiếu Design Gate Checklist (`MASTER_DESIGN.md` §23 — Phần System Design)

| Hạng mục Checklist (`MASTER_DESIGN.md` §23) | Mức độ Đáp ứng Hiện tại | Trạng thái Duyệt |
|---|---|---|
| 1. Architecture/module diagram, routes, interfaces, state/data/cache contracts được duyệt. | Đã hoàn thiện đầy đủ tại `S03`, `S06`, `S07`, `S09`–`S13` (kèm `calendar-v1.yaml` và `22` sơ đồ Mermaid). | **Chờ Chủ dự án duyệt tại `S15` / `G02`** |
| 2. Nguồn lịch, license, phương pháp, phạm vi năm và fixture độc lập được xác nhận. | Đã khảo sát, kiểm tra license và lập kế hoạch 3 lớp + manifest tại `S01`–`S03`. Cần Chủ dự án chốt `BLK-S15-01` & `BLK-S15-02`. | **Chờ Chủ dự án duyệt tại `S15` / `G02`** |
| 3. Quy ước timezone, Can Chi, tiết khí, giờ tốt, ngày lễ đã ghi rõ. | `UTC+7` & tuần Thứ Hai đã `Accepted`; quy ước Can Chi, Tiết khí, Giờ Tý (`S04`) và Ngày lễ/Override (`S05`) đã đặc tả rõ. Cần Chủ dự án chốt `BLK-S15-03` & `BLK-S15-04`. | **Chờ Chủ dự án duyệt tại `S15` / `G02`** |
| 4. Security/privacy/SEO/performance/observability/release strategy có phương án test. | Đã phủ đầy đủ `TC-001`–`TC-023`, `T-DB-01`–`T-DB-07`, `RSK-01`–`RSK-14` và `S12`–`S14`. | **Chờ Chủ dự án duyệt tại `S15` / `G02`** *(phối hợp chốt Test Plan `G01`)* |
| 5. ADR accepted được ghi rõ, TBD không ẩn. | Đã lập [docs/adr/index.md](../adr/index.md) phân tầng `Accepted` / `Proposed` / `TBD` cho cả `18` ADR và `48` mã `D-S*`, không che giấu bất kỳ `TBD` nào (§4). | **Chờ Reviewer xác nhận & Chủ dự án duyệt `S15`** |

---

## 6. Đề xuất Phê duyệt dành cho Chủ Dự án tại Exit Gate `S15`

Để hoàn tất **Exit Gate Phase S (`S15`)** và chuẩn bị cho **Design Gate `G02`** (sau khi hoàn tất Phase `U` `U01`–`U13` và `G01`), đề nghị Chủ dự án xem xét và xác nhận các quyết định sau:

1. **Dải năm & Phương pháp Âm lịch (`BLK-S15-01`, `BLK-S15-02`):**
   - Chọn **`1901–2100` (Phương án A)** *(khuyến nghị)* hay `1900–2100` (B) / `1976–2100` (C)?
   - Đồng ý hồi tố `UTC+7` trước `1975` kèm giải thích trên `/gioi-thieu`?
   - Chọn **`astronomy-engine` (`MIT`, `4B`)** *(khuyến nghị)* hay tự cài đặt Meeus `4A`?
2. **Phạm vi & Quy ước `FR-07` (`BLK-S15-03`):**
   - Chọn Can Chi **Hệ A (Mùng 1 Tết & tháng âm)** *(khuyến nghị)* hay Hệ B (Lập Xuân)?
   - Chọn Giờ Tý **H1 (Civil-day Lookup)** *(khuyến nghị)* hay H2 (Next-day Dạ Tý)?
   - Đồng ý lộ trình bật `solarTerm` + `canChi` + `auspiciousHours` sau khi pass `C07`–`C09` (giữ `unavailable` cho phần chưa đạt)?
3. **Ngày lễ `FR-06` (`BLK-S15-04`):**
   - Duyệt mô hình BLLĐ 2019 + `HolidayOverride` `chinhphu.vn`, Mùng 1/Rằm `lunar-monthly`, hiển thị `annotate-swap`, và hướng biên tập 15–25 mốc `commemoration`/`tradition` chốt danh sách trước `F03`?
4. **Kiến trúc, DB vật lý, API, SEO, Cache & Security (`BLK-S15-05`, `BLK-S15-06`, `BLK-S15-07`):**
   - Duyệt bộ đặc tả `S03`–`S14` (gồm OpenAPI `v1`, `404` Out-of-Range, `/ngay-le` canonical, SEO chọn lọc 6 tầng, Cache nửa đêm VN + LKG `15 phút`, `/healthz` `degraded`, Rate limit 2 tầng, và chốt 1 đường dẫn file nguồn tĩnh `apps/web/data/calendar/`)?
   - Ghi nhận các mục `DEF-S15-01`..`DEF-S15-09` tiếp tục xử lý đúng mốc (`U02`–`U13`, `F01`/`F03`, `W02`/`W15`, `R01`–`R05`)?

> **Bước tiếp theo theo quy trình (`workflow.md`):**
> 1. Reviewer Agent kiểm tra độc lập `S15` (`docs/reviews/system-design-review.md` và `docs/adr/index.md`).
> 2. Sau khi Reviewer `APPROVED` và Chủ dự án phê duyệt Exit Gate `S15`, Coordinator đánh dấu `S15` `DONE`, tạo `docs/reviews/phase-S-summary.md`, và triển khai/hoàn tất **Phase U (`U01`–`U13`)** → **`G01`** → **Design Gate `G02`** (vẫn không viết code production trước `G02`).
