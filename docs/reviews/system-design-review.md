# Báo cáo Nghiệm thu System Design (`S15`) — Lịch Việt

- **Task ID:** `S15` (Exit Gate Phase S — System Design, Calendar Rules & Database Design)
- **Ngày lập:** `2026-12-18`
- **Trạng thái tài liệu:** **`IN_REVIEW` (Đã ghi nhận phê duyệt Exit Gate `S15` của Chủ dự án ngày `2026-12-18`; chờ Reviewer Agent xác nhận đồng bộ trước khi chuyển `S15` → `DONE`)**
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
| **`Accepted` toàn phần** | `8` | `ADR-001`, `ADR-002`, `ADR-004`, `ADR-005`, `ADR-010`, `ADR-012`, `ADR-016`, `ADR-API-001` | Chốt tại `A01`, `A04` và Exit Gate `S15` (`2026-12-18`). |
| **`Accepted` phần thiết kế/chính sách + Gate/TBD thực thi** | `10` | `ADR-003` (`TBD-10` pin `F01`), `ADR-006` (verify `C03`–`C05`/`Q01`), `ADR-007` (pin `F01`/`C01`, verify `C03`–`C05`), `ADR-008` (gate `C07`–`C09`), `ADR-009` (`U02`/`U13`), `ADR-011` (`U06`/`U13`), `ADR-013` (`R01`/`R05`), `ADR-014` (`F03`), `ADR-015` (`U02`/`R01`), `ADR-DB-001` (pin `F01`/`F03`) | Các quy ước & kiến trúc lõi đã chốt tại `S08`/`S15`; vẫn giữ rõ điều kiện kiểm chứng độc lập, pin version, danh mục biên tập `F03`, mockup UI và hạ tầng phát hành đúng gate. |
| **`Proposed` / `TBD` chưa chốt kiến trúc** | `0` | — | Không còn hạng mục `Blocking` kiến trúc nào treo sau Exit Gate `S15`. |

- **Ghi nhận cấu trúc file ADR:** `6` tài liệu ADR độc lập đã tồn tại trong `docs/adr/` (`ADR-001-002-016.md`, `ADR-003-004.md`, `ADR-005-006-007.md`, `ADR-008.md`, `ADR-014.md`, `ADR-DB-001.md`). Các `ADR-009`, `ADR-010`, `ADR-011`, `ADR-012`, `ADR-013`, `ADR-API-001` hiện được đặc tả tập trung trong `decision-log.md` và các tài liệu `S11`–`S14` (hoặc Phase `U` / `R01`), và đã được lập chỉ mục đầy đủ trong [docs/adr/index.md](../adr/index.md) (không tự chế trạng thái `Accepted`).

---

## 4. Các Vấn đề Chưa Chốt (`Unresolved Issues`): `Blocking` vs `Deferred`

> Tuân thủ tiêu chí `S15`: **tuyệt đối không che giấu `TBD` hoặc tự động duyệt ngầm**. Mọi điểm chưa chốt được phân loại dứt khoát thành **Blocking** (cần quyết định tại `S15` / `G02`) hoặc **Deferred** (chuyển có điều kiện sang Phase `U`, `F`, `W`, hoặc `R`).

### 4.1 Danh sách `Blocking` (`BLK-S15-01`..`07` — Đã được Chủ dự án chốt tại Exit Gate `S15` `2026-12-18`)

| Mã | Nguồn / ADR | Vấn đề Cần Quyết định | Quyết định Đã Chốt (`2026-12-18`) | Điều kiện Thực thi / Gate Tiếp theo | Owner | Trạng thái |
|---|---|---|---|---|---|---|
| **`BLK-S15-01`** (`BLK-02`) | `ADR-006`, `D-S02-01`, `D-S02-02` | **Dải năm & quy ước múi giờ lịch sử trước `1975`** | Chốt **Phương án A (`1901–2100`)** + **hồi tố `UTC+7`**, ghi rõ đây là quy ước tính toán, không cam kết tái hiện lịch sử. | Kiểm chứng độc lập (tháng nhuận, giao năm, biên nửa đêm, 2 đầu phạm vi) & **chỉ công bố phạm vi thực tế đã kiểm chứng** (`C03`–`C05`, `Q01`). | Chủ dự án + System Designer | **`Approved at S15`** |
| **`BLK-S15-02`** (`BLK-02`) | `ADR-007`, `D-S02-04`, `D-S02-03` | **Nhân thiên văn trong kiến trúc Hybrid & chính sách biên `±2`** | Chốt **Phương án 4B (`astronomy-engine`)** qua `AstronomyProvider` + `Solar-Bounded Range ±2`. | Pin phiên bản thư viện & lưu thông tin license (`F01`/`C01`); nghiệm thu đối chiếu 3 lớp (`C03`–`C05`, `Q01`). | Chủ dự án + System Designer | **`Approved at S15`** |
| **`BLK-S15-03`** (`BLK-03`) | `ADR-008`, `ADR-016`, `D-S04-01`..`03` | **Quy ước `FR-07` & lộ trình bật ở MVP** | Chốt Can Chi **Hệ A (`vn-canchi-tet-lunar-v1`)**, Giờ Tý **`H1` (`Civil-day Lookup`, `13` segments)**, đồng ý lộ trình `solarTerm`, `canChi`, `auspiciousHours`. | Giữ **`unavailable`** cho từng thành phần chưa đạt gate (`C07`–`C09`); không hiển thị dữ liệu chưa kiểm chứng. | Chủ dự án + System Designer | **`Approved at S15`** |
| **`BLK-S15-04`** (`BLK-04`) | `ADR-014`, `D-S05-01`..`04` | **Nguồn ngày lễ, Mùng 1/Rằm, mốc văn hóa & ngày hoán đổi** | Chốt `HolidayOverride`, `monthly-observance`, `annotate-swap` và hướng biên tập `15–25` mốc văn hóa. | Kiểm tra hiệu lực văn bản, năm & đối tượng áp dụng; không đánh đồng ngày hoán đổi/kỷ niệm/nghỉ lễ theo luật; không suy đoán tương lai hay hồi tố luật (`F03`). | Chủ dự án + System Designer | **`Approved at S15`** |
| **`BLK-S15-05`** | `ADR-003`, `ADR-004`, `D-S06-01`..`04`, `D-S03-01`..`03` | **Kiến trúc Modular Monolith, Pure TS Engine & Hybrid Render** | Duyệt Next.js Full-stack Modular Monolith + `packages/calendar-engine` pure TS + `CalendarService` chung cho SSR & `/api/v1`. | Tuân thủ boundary & `INVALID_DATE` trước `OUT_OF_SUPPORTED_RANGE`; chưa code trước `G02`. | Chủ dự án + System Designer | **`Approved at S15`** |
| **`BLK-S15-06`** | `ADR-DB-001`, `D-S07-01`, `D-S10-01`..`04` | **Schema vật lý MySQL 8.x & Vị trí file nguồn tĩnh** | Duyệt MySQL 8.x + Prisma với 7 bảng `DATA-REF` và chốt 1 đường dẫn nguồn tĩnh **`apps/web/data/calendar/`**. | Pin version MySQL/Prisma tại `F01`; tạo migration/seed tại `F01`/`F03` sau `G02`. | Chủ dự án + System Designer | **`Approved at S15`** |
| **`BLK-S15-07`** | `ADR-API-001`, `ADR-010`, `ADR-012`, `D-S11`..`D-S14` | **API v1, Routing, SEO 6 tầng, Cache nửa đêm VN, LKG & Bảo mật** | Duyệt bộ thiết kế `S03`–`S14`: API v1, SEO 6 tầng, cache, rate limit 2 tầng, `lichviet_ro`/`lichviet_migrator`, **LKG tối đa `15 phút` chỉ dùng snapshot còn hợp lệ**. | Xử lý `DEF-S15-01`..`08` đúng lịch đã hẹn. | Chủ dự án + System Designer | **`Approved at S15`** |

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
| **`DEF-S15-09`** *(Housekeeping)* | `TASK/` | File trùng `TASK/S08 Đánh giá và quyết định nhu cầu database.md` | **Đã dọn:** đã xóa file trùng khi lập `S15`; trong `TASK/` hiện chỉ còn bản `(done).md`. | Coordinator | **Đã dọn (`S15`)** |

---

## 5. Đối chiếu Design Gate Checklist (`MASTER_DESIGN.md` §23 — Phần System Design)

| Hạng mục Checklist (`MASTER_DESIGN.md` §23) | Mức độ Đáp ứng Hiện tại | Trạng thái Duyệt |
|---|---|---|
| 1. Architecture/module diagram, routes, interfaces, state/data/cache contracts được duyệt. | Đã hoàn thiện đầy đủ tại `S03`, `S06`, `S07`, `S09`–`S13` (kèm `calendar-v1.yaml` và `22` sơ đồ Mermaid). | **Approved tại Exit Gate `S15`** (`2026-12-18`) |
| 2. Nguồn lịch, license, phương pháp, phạm vi năm và fixture độc lập được xác nhận. | Chốt `1901–2100` (A), hồi tố `UTC+7` tính toán, `astronomy-engine` (`4B`) qua `AstronomyProvider`; pin version/license ở `F01`/`C01`, verify độc lập tại `C03`–`C05`/`Q01`. | **Approved chính sách tại `S15`** *(verify tại `C03`–`C05`/`Q01`)* |
| 3. Quy ước timezone, Can Chi, tiết khí, giờ tốt, ngày lễ đã ghi rõ. | Chốt Can Chi Hệ A, Giờ Tý `H1` (`13` segments), lộ trình `FR-07` (giữ `unavailable` tới khi pass `C07`–`C09`), `HolidayOverride` + `monthly-observance` + `annotate-swap` + `15–25` mốc văn hóa. | **Approved chính sách tại `S15`** *(seed `F03`, verify `C07`–`C09`)* |
| 4. Security/privacy/SEO/performance/observability/release strategy có phương án test. | Đã phủ đầy đủ `TC-001`–`TC-023`, `T-DB-01`–`T-DB-07`, `RSK-01`–`RSK-14` và `S12`–`S14`; LKG max `15 phút` chỉ dùng snapshot hợp lệ. | **Approved tại Exit Gate `S15`** *(Test Plan chốt tại `G01`)* |
| 5. ADR accepted được ghi rõ, TBD không ẩn. | Đã đồng bộ [docs/adr/index.md](../adr/index.md) và [decision-log.md](../project/decision-log.md) cho cả `18` ADR và `48` mã `D-S*` sau phê duyệt `S15`. | **Chờ Reviewer xác nhận đồng bộ** |

---

## 6. Kết quả Phê duyệt Exit Gate `S15` của Chủ Dự án (`2026-12-18`)

Chủ dự án đã chính thức phê duyệt **Exit Gate `S15`** với đầy đủ các quyết định cho `BLK-S15-01`..`07` và lịch xử lý `DEF-S15-01`..`08` (đã dọn `DEF-S15-09`).

> **Bước tiếp theo theo quy trình (`workflow.md`):**
> 1. Reviewer Agent kiểm tra độc lập toàn bộ bản cập nhật Exit Gate `S15` trên các ADR, `decision-log.md`, `MASTER_DESIGN.md`, `system-design-review.md`, `phase-S-summary.md` và `task-log.md`.
> 2. Ngay sau khi Reviewer `APPROVED`, Coordinator đánh dấu `S15` → `DONE`, và khởi chạy **Phase U (`U01`–`U13`)** theo dependency, tự động review chéo các task thông thường và **dừng lại tại các task cần Chủ dự án tạo hoặc duyệt hình ảnh UI** (không viết production code trước `G02`).
