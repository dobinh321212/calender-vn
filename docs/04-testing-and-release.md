# Kế hoạch Kiểm thử Tổng thể, Quality Gates & Quy trình Phát hành — Lịch Việt

- **Task ID:** `G01` — Thiết kế test plan và ma trận nghiệm thu *(Phase G: Design Gate & Test Plan)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`APPROVED` / `DONE` (`G01` — Reviewer Agent `3d22a429` kiểm định độc lập vòng 1/3 `APPROVED`, 0 findings; đưa vào gói Design Gate `G02` trình Chủ dự án phê duyệt)**
- **Ràng buộc Giai đoạn Design (Pre-`G02`):**
  - Tài liệu này là bản thiết kế chiến lược kiểm thử, tiêu chí nghiệm thu, quy chuẩn bằng chứng và quy trình phát hành; **KHÔNG** scaffold source code (`apps/`, `packages/`), **KHÔNG** tạo `prisma/schema.prisma`, `Dockerfile`, hay database thật trước khi Design Gate `G02` được Chủ dự án duyệt.
  - **Cam kết toàn vẹn dữ liệu lịch:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay lịch nghỉ lễ chưa có nguồn đối chiếu trong Phase S; không dùng `month = 13` cho tháng nhuận (luôn dùng `isLeapMonth: boolean`); không coi dữ liệu `[Minh họa]` trong ảnh mockup/prototype là fixture kiểm thử.
- **Tài liệu nguồn & tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) · [MASTER_DESIGN.md](./MASTER_DESIGN.md) (v1.2, §3, §5–§9, §13–§15, §23) · [PLAN TASK.md](./PLAN%20TASK.md)
  - [00-product-brief.md](./00-product-brief.md) (`A01`) · [requirements/traceability.md](./requirements/traceability.md) (`A03`) · [project/decision-log.md](./project/decision-log.md) · [adr/index.md](./adr/index.md)
  - [research/lunar-calendar-sources.md](./research/lunar-calendar-sources.md) (`S01`) · [03-calendar-rules.md](./03-calendar-rules.md) (`S02`) · [design/calendar-engine.md](./design/calendar-engine.md) & [research/fixture-manifest.md](./research/fixture-manifest.md) (`S03`)
  - [design/cultural-rules.md](./design/cultural-rules.md) & [adr/ADR-008.md](./adr/ADR-008.md) (`S04`) · [design/holiday-rules.md](./design/holiday-rules.md) (`S05`) · [01-system-design.md](./01-system-design.md) (`S06`)
  - [adr/ADR-DB-001.md](./adr/ADR-DB-001.md) (`S08`) · [design/database-physical-design.md](./design/database-physical-design.md) (`S10`)
  - [design/interfaces.md](./design/interfaces.md) & [contracts/openapi/calendar-v1.yaml](../contracts/openapi/calendar-v1.yaml) (`S11`)
  - [design/routing-seo.md](./design/routing-seo.md) (`S12`) · [design/render-cache.md](./design/render-cache.md) (`S13`) · [design/security-operations.md](./design/security-operations.md) (`S14`)
  - [02-ui-ux-design.md](./02-ui-ux-design.md) & [design/flows.md](./design/flows.md) (`U01`) · [design/responsive-a11y.md](./design/responsive-a11y.md) & [design/state-matrix.md](./design/state-matrix.md) (`U11`)
  - [test/traceability.md](./test/traceability.md) *(Ma trận truy vết kiểm thử chi tiết — đồng đầu ra của `G01`)*

---

## 1. Mục tiêu, Phạm vi Kiểm thử & Nguyên tắc Bất biến

### 1.1 Mục tiêu của Kế hoạch Kiểm thử
Xây dựng hệ thống kiểm thử nhiều lớp, tự động hóa trong môi trường **Docker-first** cho nền tảng **Next.js Full-stack + TypeScript strict + MySQL 8.x (Prisma)** của dự án **Lịch Việt**, nhằm chứng minh một cách độc lập và có bằng chứng kiểm chứng được rằng:
1. **Độ chính xác lịch pháp tuyệt đối trong phạm vi công bố (`NFR-01`):** Mọi phép quy đổi dương–âm, thứ, tháng nhuận (`isLeapMonth: boolean`), ngày lễ và cấu trúc lưới tháng/năm khớp 100% với bộ **fixture nguồn độc lập 3 lớp** (NASA / HKO / Hoàng Xuân Hãn / Lê Thành Lân / Bộ luật Lao động 2019 / `chinhphu.vn`).
2. **Kiến trúc sạch & không trùng lặp tính toán (`NFR-11`):** Pure TypeScript `packages/calendar-engine` độc lập hoàn toàn với React/Next.js/Prisma/clock hệ thống; SSR và `/api/v1` dùng chung một `CalendarService` và một `RuleSnapshot` đang active trong MySQL 8.x.
3. **Minh bạch điều kiện `FR-07` (`P0*`, `ADR-016` Phương án A):** Dữ liệu văn hóa (`canChi`, `solarTerm`, `auspiciousHours`) mặc định ở trạng thái `unavailable` cho đến khi từng thành phần đạt đủ 4 điều kiện Gate (`C07`–`C09`); khi thiếu nguồn không bao giờ làm hỏng dữ liệu lõi (`DATA-CORE`) hay bịa giá trị giả.
4. **Sẵn sàng phát hành toàn diện (`NFR-02`–`NFR-14`):** Bảo đảm đồng nhất múi giờ `Asia/Ho_Chi_Minh` (`UTC+7`) qua nửa đêm, Responsive 5 breakpoint (`360–1440px`) + `200%` zoom, WCAG 2.2 AA, SEO 6 tầng chọn lọc, Staging 4 lớp `noindex`, bảo mật không lộ secrets/stack trace, và khả năng rollback dữ liệu/ứng dụng trong vài giây.

### 1.2 Phạm vi Kiểm thử (In-Scope vs Out-of-Scope)

| Nhóm Phạm vi | Mục tiêu Kiểm thử Bắt buộc | Mức ưu tiên | Ghi chú kiểm soát |
|---|---|---|---|
| **Lõi MVP (`DATA-CORE` & `DATA-REF`)** | `FR-01`–`FR-06`, `FR-12` (Light Mode), `SCR-00`–`SCR-07`, `UX-F01`–`UX-F08`, 10 endpoints OpenAPI 3.0.3 (`/api/v1/calendar/*` + `/healthz`), 7 bảng MySQL `DATA-REF` (`T-DB-01`–`T-DB-07`) | **`P0`** | Bắt buộc pass 100% trước `Q09` / `R03` / `R05`. |
| **Văn hóa ngày có điều kiện (`DATA-CULT`)** | `FR-07`: `solarTerm` (`24` Tiết khí `UTC+7`), `canChi` (Hệ A `vn-canchi-tet-lunar-v1`), `auspiciousHours` (`H1` `13` segments) | **`P0*`** | Mặc định `unavailable`; chỉ test + bật `verified` cho từng thành phần sau khi pass Gate `C07`–`C09` (§4). |
| **Ngoài phạm vi MVP (Negative Scope Guard)** | `FR-08` (xem ngày tốt + việc nên làm/kiêng kỵ), `FR-09`–`FR-11`, `FR-12` (Dark Mode & cỡ chữ), `FR-13`–`FR-16`, 7 bảng DB dự phòng `P1`/`P2`, Native Mobile App, Public 3rd-party API, Redis/Queue | **`P1`–`P3` (Out-of-Scope)** | **Không** test chức năng `P1`–`P3`; chạy negative test xác nhận `0` menu/route/nút giả và `0` bảng `P1`/`P2` trong migration `F03`. |

### 1.3 Sáu Nguyên tắc Bất biến trong Kiểm thử
1. **Chống thiên lệch Oracle (No Self-Oracle):** Cấm lấy output từ chính `packages/calendar-engine` (hoặc thư viện chưa kiểm định) để tạo `expected` cho Golden Fixture. Round-trip (`solarToLunar` ↔ `lunarToSolar`) chỉ là điều kiện cần (property test), không thay thế đối chiếu nguồn độc lập 3 lớp.
2. **Cấm bịa dữ liệu lịch & Cấm `month = 13`:** Mọi fixture phải có `sourceIds` đã kiểm tra license; tháng nhuận bắt buộc biểu diễn bằng `{ month: 1..12, isLeapMonth: boolean }`. Mọi input `month = 13` phải bị reject ở tầng Zod, Engine và DB `CHECK` constraint.
3. **Cấm hạ AC hoặc sửa Expected để che lỗi:** Nếu một fixture độc lập fail, bắt buộc dừng và sửa thuật toán/quy tắc nguồn, tuyệt đối không sửa giá trị `expected` để làm xanh CI.
4. **Cấm Silent Date Normalization:** Ngày sai lịch Gregorian (`31/02/2026`, `29/02/1900`, `29/02/2100`, `29/02/2025`) hay ngày âm không tồn tại (`day = 30` ở tháng 29 ngày, `isLeapMonth = true` ở tháng không nhuận) phải trả lỗi tường minh (`404` trên Web SSR, `422` kèm `error.fields` trên `/api/v1`), tuyệt đối không tự nắn sang `03/03` hay `01/03`.
5. **Trung thực hiệu năng & phạm vi năm:** Không tuyên bố đạt `Lighthouse >= 95` hay `TTFB <= 200ms` khi chưa có báo cáo đo thật trên production build; chỉ công bố `verifiedSolarRange` thực tế đã pass 100% đối chiếu `C03`–`C05` & `Q01` (dải mục tiêu đề xuất `1901–2100` theo `ADR-006`).
6. **Tách biệt Vai trò Kiểm định:** Developer thực thi test và cung cấp evidence (`IN_REVIEW`); Reviewer Agent kiểm định độc lập file, `git diff`, nguồn và chạy lại lệnh kiểm thử; Chủ dự án duyệt các Gate bắt buộc (`G02`, `Q09`, `R03`, `R05`).

---

## 2. Chiến lược Phân tầng Kiểm thử (9 Lớp Kiểm thử & Kiến trúc CI/QA)

```mermaid
flowchart TB
  subgraph Pyramid["Chiến lược Kiểm thử 9 Lớp (Docker-first)"]
    direction TB
    L9["Lớp 9: SEO 6 tầng, Performance Baseline (Lighthouse/CWV/TTFB) & Security/Privacy (Q07, Q08, R02–R03)"]
    L8["Lớp 8: Visual Responsive (360/390/768/1024/1440px, 200% zoom) & WCAG 2.2 AA (Q05, Q06)"]
    L7["Lớp 7: Timezone Asia/Ho_Chi_Minh, Midnight Rollover & Cache Invalidation / LKG (Q04)"]
    L6["Lớp 6: Playwright E2E Functional & Cross-Browser TC-001..TC-023 (Q02, Q03, Q04)"]
    L5["Lớp 5: UI Components, State Matrix (G/CELL/NAV/CULT/HOL/CONV/COPY) & Hydration (W01–W13)"]
    L4["Lớp 4: OpenAPI 3.0.3 Contract (10 paths), Route Handlers & SSR↔API Parity (W02–W15, Q02–Q03)"]
    L3["Lớp 3: MySQL 8.x + Prisma Integration, CHECK Constraints & Backup/Restore T-DB-01..07 (F03, Q01, R02)"]
    L2["Lớp 2: Pure TS Calendar Engine — Unit, Property (P1–P5) & 3-Layer Golden Fixtures (C01–C12, Q01)"]
    L1["Lớp 1: Static Analysis (TS Strict, ESLint Boundaries, Bundle, License & pnpm audit) (F02, C12, Q08)"]
  end

  L1 --> L2 --> L3 --> L4 --> L5 --> L6 --> L7 --> L8 --> L9
```

### 2.1 Lớp 1 — Static Analysis, Import Boundaries, Bundle & License Audit (`F02`, `C12`, `Q08`)
- **Công cụ (pin version tại `F01`):** TypeScript strict (`tsc --noEmit`), ESLint (`no-restricted-imports`), Prettier, Next.js production build analyzer, `pnpm audit --audit-level=high`, secret scanner (`gitleaks` / regex CI check).
- **Quy tắc bắt buộc kiểm tra tự động trong CI:**
  1. `packages/calendar-engine/**` **không** được import `react`, `next/*`, `@prisma/client`, `mysql2`, `fs`, `http/fetch`, `process.env`, hoặc dùng `Date.now()` / `new Date()` trong các hàm tính lịch thuần (`ADR-004`).
  2. `apps/web/src/features/**`, `src/components/**`, `src/lib/**` **không** được import `@prisma/client`, `apps/web/src/server/**`, hoặc `packages/calendar-engine` (cấm bundle Engine/Prisma ra client JS).
  3. Server Components (`apps/web/src/app/**`) **không** gọi `fetch("/api/v1/...")` (cấm HTTP loopback nội bộ) và không query Prisma trực tiếp bỏ qua `CalendarService`.
  4. Cấm `$queryRawUnsafe` trong toàn bộ codebase (`RSK-05`); cấm tiền tố `NEXT_PUBLIC_` cho bất kỳ secret/credential nào (`RSK-07`).
  5. Kiểm tra `package.json` + `pnpm-lock.yaml`: mọi package production phải có license tương thích (`MIT`/`Apache-2.0`/`ISC`/`BSD`), giữ nguyên thông báo bản quyền `astronomy-engine` (`MIT`), `Be Vietnam Pro` (`OFL 1.1`), `lucide-react` (`ISC`).

### 2.2 Lớp 2 — Pure TS Calendar Engine: Unit, Property-Based & Đối chiếu 3 Lớp (`C01`–`C12`, `Q01`)
- **Runner:** Vitest chạy trong container `app` (Node.js LTS, đặt cả `TZ=UTC` và `TZ=Asia/Ho_Chi_Minh` để chứng minh kết quả bất biến 100%).
- **Phủ đủ 13 nhóm test theo [MASTER_DESIGN.md §15.1](./MASTER_DESIGN.md#151-calendar-engine-unit--property--verified-fixtures):**
  1. `Gregorian valid/invalid` (`1900-02-29`, `2000-02-29`, `2100-02-29`, `2024-02-29`, `2025-02-29`, `2026-02-31`, `2026-04-31`, `month=0/13`, `day=0`, `NaN`, float; ưu tiên `INVALID_DATE` trước `OUT_OF_SUPPORTED_RANGE`).
  2. `Gregorian weekday` (`1 = Thứ Hai .. 7 = Chủ nhật`, chuyển tuần, chuyển năm).
  3. `Lunar conversion` (hai chiều `solarToLunar`/`lunarToSolar`, đầu/cuối tháng âm, giao năm, 29/30 tháng Chạp).
  4. `Month leap` (`isLeapMonth: false` vs `true` ra hai ngày dương khác nhau; chu kỳ `2033–2034` nhuận tháng 11 `22/12/2033`–`19/01/2034`; `INVALID_LEAP_MONTH`; `INVALID_LUNAR_DAY` khi nhập ngày 30 cho tháng thiếu).
  5. `Boundary` (Solar-Bounded `[minSolarYear-01-01 .. maxSolarYear-12-31]` + Buffer nội bộ `±2`, `lunarYear = minSolarYear - 1`, ngày cuối tháng Chạp năm `maxSolarYear` vượt sang `maxSolarYear + 1` trả `OUT_OF_SUPPORTED_RANGE`, `addSolarDays` tại biên).
  6. `Round-trip` & **5 Property Invariants (`P1`–`P5`)** chạy vét cạn trên toàn bộ `~73.049` ngày (`1901–2100`):
     - `P1` Exhaustive Round-trip (`lunarToSolar(solarToLunar(s)) === s`).
     - `P2` Monotonicity (cộng 1 ngày dương tăng 1 ngày âm liền kề hoặc chuyển mùng 1 tháng kế đúng thứ tự `getLunarMonthOptions`).
     - `P3` Month Length & Option Consistency (`12` hoặc `13` tháng/năm âm; tối đa 1 `isLeapMonth=true`; `daysInMonth ∈ {29, 30}`; tháng nhuận trùng số tháng ngay trước nó).
     - `P4` Strict No-Normalization (100% input lỗi trả `ok: false`).
     - `P5` Grid Partition (mọi `MonthGrid` phủ đủ không trùng/không sót ngày trong tháng, luôn 7 cột bắt đầu Thứ Hai).
  7. `Injected clock` (`ClockAdapter` nhận `nowMsProvider` test qua mốc `23:59:50` → `00:00:05 UTC+7` dưới mọi `process.env.TZ`).
  8. `Can Chi` (`C07`, `P0*` — Hệ A `vn-canchi-tet-lunar-v1`, JDN invariant, Ngũ Hổ Độn, giao thừa Tết, tháng nhuận giữ Can Chi tháng chính, fallback `unavailable`).
  9. `Solar terms` (`C08`, `P0*` — 24 Tiết khí `UTC+7`, `isTransitionDay`, `transitionAt` `+07:00`, `previousTermName`, cửa sổ biên `23:00–00:05 UTC+7`, fallback `unavailable`).
  10. `Hours` (`C09`, `P0*` — 12 Giờ Hoàng đạo/Hắc đạo `H1`, 13 segments `[0..1440)` liên tục không chồng lấn/khe hở, 6 cặp Địa Chi ngày, 2 segment Tý `00:00–01:00` & `23:00–24:00`, fallback `unavailable`).
  11. `Holidays` (`C06` — `public-holiday`/`commemoration`/`tradition`, `monthly-observance`, `leapMonthPolicy` `regular-only` vs `both`, đa sự kiện cùng ngày + sort ổn định, `effectiveFromYear` như Giỗ Tổ từ `2007`, `HolidayOverride` `add-day-off`/`replace-rule`/`cancel`/`annotate-swap`, lọc bỏ `draft`/`retired`).
  12. `Grid` (`C11` — `MonthGrid` `4–6` hàng / `42` ô theo `DEF-U13-03`, ô liền kề ngoài range `isBoundaryDisabled: true`, `YearOverview` 12 tháng đủ `365`/`366` ngày, 0 N+1).
  13. `Provenance` (`rulesVersion`, `sourceIds` tồn tại trong `RuleSnapshot.sources` ở trạng thái `published`, chặn tuyệt đối bản ghi `draft`/`retired`).
- **Chiến lược Đối chiếu Độc lập 3 Lớp (`C03` & `Q01` — kế thừa [fixture-manifest.md §2](./research/fixture-manifest.md#2-nguồn-oracle-độc-lập--chiến-lược-đối-chiếu-3-lớp)):**
  - **Lớp 1 (`src-nasa-phases`):** Parse bảng pha Trăng NASA/Fred Espenak (`UT`) trong `[minSolarYear - 2 .. maxSolarYear + 2]`, cộng `+7h`, đối chiếu toàn bộ ~2.485 ngày Sóc với mùng 1 âm lịch của Engine; xuất toàn bộ điểm nhạy cảm `23:50–00:10 UTC+7` ($\Delta T$) và `23:00–23:59 UTC+7` (lệch VN–TQ).
  - **Lớp 2 (`src-hko-calendar` + `src-le-thanh-lan` + `src-hoang-xuan-han`):** Cross-check toàn bộ `~73.049` ngày `1901–2100` giữa Engine (`UTC+7`) và HKO (`UTC+8`). Mọi ngày ngoài cửa sổ lệch 1h phải trùng **100%**; mọi tháng lệch (gồm Tết `1985` VN `21/01/1985` vs TQ `20/02/1985`, Tết `2007` VN `17/02/2007` vs TQ `18/02/2007`, và các năm quét tự động) phải được giải thích bằng Sóc Lớp 1 và đối chiếu thủ công với *Lê Thành Lân* / *Hoàng Xuân Hãn*.
  - **Lớp 3 (Golden Fixtures bất biến):** Đóng băng 8 nhóm ca biên (`solar-boundary`, `lunar-boundary`, `lunar-vn-vs-cn`, `lunar-midnight-delta-t`, `lunar-leap-months`, `lunar-historical-tz`, `grid-year-clock`, `fr07-unavailable`) + `holidays-golden` + `fr07-verified` (nếu mở gate) trong `packages/calendar-engine/tests/fixtures/` kèm `manifest.json` chứa SHA-256 và chữ ký review.
- **Mục tiêu Coverage (`NFR-08`):** `>= 95%` line & branch cho `packages/calendar-engine` (ưu tiên branch biên nghiệp vụ, cấm viết test vô nghĩa để đẩy số).

### 2.3 Lớp 3 — Database, Migration & Repository Integration (`F03`, `Q01`, `Q08`, `R02`–`R03`)
- **Nguyên tắc:** Chạy hoàn toàn trên **isolated MySQL 8.x LTS Docker container** (`TZ=UTC`, `--default-time-zone='+00:00'`, `utf8mb4_0900_ai_ci`) — **không mock DB** ở lớp integration test của `PrismaMySqlRuleRepository`.
- **Bộ 7 nhóm kiểm thử DB bắt buộc (`T-DB-01`..`T-DB-07` từ [database-physical-design.md §9](./design/database-physical-design.md#9-kế-hoạch-kiểm-thử-cơ-sở-dữ-liệu-test-plan-cho-f03-q01-r02)):**
  - `T-DB-01`: `prisma migrate deploy` trên MySQL trắng + chạy lần 2 idempotent; xác nhận đủ 7 bảng `P0` (`rule_versions`, `rule_sources`, `rule_version_sources`, `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`, `active_rule_version`), đủ FK/UK/Index/`CONSTRAINT chk_*`, **0** bảng `P1`/`P2`.
  - `T-DB-02`: Negative Domain & Lunar Constraints — cố tình chèn 8 vi phạm (`month = 13`, `lunar day = 31`, `solar day = 32`, `commemoration` + `is_official_day_off = 1`, `override_type = 'cancel'` + `is_official_day_off = 1`, `target_year != YEAR(solar_date)`, `singleton_key = 2`, `source_keys_json = '[]'`) → MySQL 8.x phải từ chối 100% với `ER_CHECK_CONSTRAINT_VIOLATED` (`3819`).
  - `T-DB-03`: Idempotent Import & Immutability — `calendar:import` 2 lần cùng checksum (no-op `exit 0`), sửa 1 byte trên bản `published` mà không đổi version (bắt buộc abort `exit != 0`), bản ghi `draft` bị lọc sạch ở `getActiveSnapshot()`.
  - `T-DB-04`: Atomic Publish & Rollback — Publish `v1` → `v2` → Rollback về `v1`; mô phỏng lỗi giữa transaction bảo đảm 0 orphan pointer, `active_rule_version` luôn đúng 1 dòng.
  - `T-DB-05`: Dual-Repository Parity — deep-equality 100% giữa `FileRuleRepository` (`apps/web/data/calendar/`) và `PrismaMySqlRuleRepository` trên toàn bộ `RuleSnapshot` và suite `getHolidays`/`getDayInfo`.
  - `T-DB-06`: Least Privilege & Error Sanitization — tài khoản `lichviet_ro` bị từ chối `INSERT`/`UPDATE`/`DELETE`/`DROP` (`ER_TABLEACCESS_DENIED_ERROR`); tắt MySQL kiểm tra `503 DATA_UNAVAILABLE` không lộ SQL/stack trace; bật `RULE_REPO_MODE=file` phục vụ liên tục.
  - `T-DB-07`: Backup & Restore Drill (`R02`/`R03`) — `mysqldump --single-transaction` + `.sha256` → restore sang MySQL sạch → `prisma migrate status` sạch + `T-DB-05` pass 100%.

### 2.4 Lớp 4 — OpenAPI 3.0.3 Contract, Route Handlers & SSR↔API Parity (`W02`, `W10`–`W15`, `Q02`–`Q03`, `Q08`)
- Xác thực toàn bộ **10 paths & 41 schemas** của [contracts/openapi/calendar-v1.yaml](../contracts/openapi/calendar-v1.yaml) đối với response thực tế từ Next.js Route Handlers (chạy trong Docker):
  - `/api/v1/calendar/today`, `/days/{date}`, `/months/{year}/{month}`, `/years/{year}`, `/convert/solar-to-lunar`, `/convert/lunar-to-solar`, `/lunar-months/{year}`, `/holidays/{year}`, `/meta`, và `/healthz`.
- Kiểm thử wrapper `{ data, meta }` & `{ error, meta }`, header `X-Request-Id`, `X-Robots-Tag: noindex, nofollow`, `Cache-Control`, bắt buộc query `isLeapMonth=0|1` (thiếu → `422 INVALID_QUERY_PARAM`), từ chối `month=13` / `2026-02-31` (`422` + `error.fields`), `429 RATE_LIMITED` + `Retry-After`, `/healthz` (`200 ok`, `200 degraded` trong LKG `15 phút`, `503 unavailable`).
- Kiểm thử **SSR ↔ API Parity**: dữ liệu render trên `/lich-ngay/YYYY-MM-DD`, `/lich-thang/YYYY/MM`, `/lich-nam/YYYY`, `/ngay-le/YYYY` khớp 100% JSON từ `/api/v1/calendar/*` (cùng `rulesVersion`, cùng `CalendarService`).
- Kiểm thử **Zero N+1**: đếm số lượng query SQL và lệnh gọi Engine trong `getTodayView`, `getMonthView`, `getYearView` (`getYearView` không gọi `getDayInfo` `365` lần).

### 2.5 Lớp 5 — UI Component, State Matrix & Hydration Safety (`W01`–`W13`, `Q05`–`Q06`)
- Kiểm thử đơn vị & tích hợp component (Vitest + Testing Library / Playwright Component) cho **toàn bộ trạng thái trong [state-matrix.md](./design/state-matrix.md)**:
  - Global (`G-01`..`G-10`), `CalendarCell` 9 trạng thái + `leap-month-cell` (`CELL-01`..`CELL-09`), `DateNavigator`/`DatePicker` (`NAV-01`..`NAV-06`), `CulturalInfo<T>` (`CULT-01`..`CULT-03`), `HolidayOccurrence` (`HOL-01`..`HOL-07`, đủ 6 biến thể badge), `ConverterForm`/`ConverterResult` (`CONV-01`..`CONV-06` gồm stale result clear & race condition guard), `Copy` (`COPY-01`..`COPY-02`).
- Xác nhận **0 cảnh báo React Hydration Mismatch** trên console khi Server container chạy `TZ=UTC` còn Browser chạy `America/Los_Angeles` / `Asia/Tokyo` (`S13` §5.2).
- Xác nhận **100% Microcopy chuẩn hóa** ([state-matrix.md §5](./design/state-matrix.md#5-từ-điển-microcopy-chuẩn-hóa-tiếng-việt-master_designmd-13)): không xuất hiện `"Minh họa"`, `"Tháng 13"`, `"chính xác 100%"`, hay thông điệp kỹ thuật trên bản production build.

### 2.6 Lớp 6 — Playwright E2E Functional & Cross-Browser (`Q02`, `Q03`, `Q04`)
- Thực thi trọn bộ **`TC-001`–`TC-023`** và 8 hành trình **`UX-F01`–`UX-F08`** bằng Playwright chạy trong Docker/CI chống lại **Next.js production build (`next build && next start`) + MySQL 8.x seed thật**:
  - `Q02` (`navigation.spec.ts`): `TC-001`–`TC-007`, `TC-013`, `TC-017`, `TC-018` (Home, Day, Month, Year, Prev/Next/Boundary, Invalid/Out-of-Range `404`, Back/Forward/Reload, Non-JS SSR, `308`/`307` redirects, 0 dead links).
  - `Q03` (`converter-holidays.spec.ts`): `TC-008`–`TC-012` (Đổi ngày 2 chiều khớp fixture độc lập, tháng thường vs tháng nhuận, lỗi `422` gắn trường + stale clear, Ngày lễ 2 năm khác nhau + filter + empty state + `annotate-swap`, `FR-07 unavailable` không phá lõi).
  - `Q04` (`clock-cache.spec.ts`): `TC-001`, `TC-021`, Publish/Rollback invalidation, LKG grace window.

### 2.7 Lớp 7 — Timezone (`Asia/Ho_Chi_Minh`) & Midnight Cache Rollover (`Q04`)
- **Mô phỏng Clock & Timezone (`S13`):**
  1. Tiêm đồng hồ test qua `ClockAdapter` (hoặc harness nội bộ môi trường test, tuyệt đối không bật trên production) tại `2026-12-18T16:59:50Z` (`23:59:50 VN`) → bước sang `2026-12-18T17:00:05Z` (`00:00:05 VN` ngày `19/12/2026`).
  2. Chạy đồng thời ở 4 timezone browser (`Asia/Ho_Chi_Minh`, `UTC`, `America/Los_Angeles`, `Asia/Tokyo`) khi container app giữ `TZ=UTC`.
  3. Xác minh:
     - Trước `00:00 VN`: `Cache-Control` của `/api/v1/calendar/today` và `/` có `s-maxage <= safeSecondsUntilVnMidnight` (và `no-store` khi còn `<= 5s`).
     - Sau `00:00 VN`: Reload `/` hoặc giữ tab mở (timer `nextVnMidnightUtcMs + 1.5s + jitter` / sự kiện `visibilitychange` / `focus`) → `/` tự cập nhật sang `2026-12-19` đồng nhất Hero + MiniGrid + UpcomingHolidays.
     - Trang cố định `/lich-ngay/2026-12-18` khi reload hoặc qua nửa đêm **giữ nguyên ngày `2026-12-18`** trên URL và nội dung (chỉ cập nhật nhãn `isToday = false`).
     - Nếu `/api/v1/calendar/today` lỗi lúc rollover (`G-04`): hiện `StatusBanner` cảnh báo nhẹ + nút `Tải lại`, không xóa trắng dữ liệu đang xem.
  4. **Publish / Rollback Invalidation:** Chuyển `active_rule_version` từ `v1` → `v2` + gọi `POST /api/internal/cache/invalidate` → request kế tiếp trả `meta.rulesVersion === "v2"` trên cả SSR lẫn `/api/v1`, không trộn rule giữa `v1` và `v2`; rollback về `v1` xác nhận quay lại tức thì.

### 2.8 Lớp 8 — Visual Responsive (`360–1440px`) & Accessibility WCAG 2.2 AA (`Q05`, `Q06`)
- **Visual QA (`Q05`):**
  - Chụp screenshot tự động và đối chiếu với `18` mockup đã duyệt (`AST-U02-01`..`AST-U10-02`) + quy tắc hiệu chỉnh trong [responsive-a11y.md §1.1](./design/responsive-a11y.md#11-bảng-kiểm-kê--chú-giải-annotation-toàn-bộ-mockup-đã-duyệt-ast-u02-01ast-u10-02) cho toàn bộ `SCR-00`–`SCR-07` tại 5 viewport: **`360px`**, **`390px`**, **`768px`**, **`1024px`**, **`1440px`**.
  - Kiểm tra tự động `document.documentElement.scrollWidth <= window.innerWidth` (`0` overflow ngang); kiểm tra các ca biên nội dung: tháng 6 tuần (`42` ô), tháng nhuận (`Tháng 11 nhuận`), ngày đa sự kiện, tên ngày lễ dài tiếng Việt, trạng thái rỗng/lỗi/`unavailable`.
  - Xác nhận sửa triệt để các lỗi mockup AI: `T7` dùng `#232522` (chỉ `CN` `#8A3438`), `SCR-01` ẩn Breadcrumb, `SCR-02`/`SCR-07` `activeNav="none"`, `AST-MOTIF-01` ẩn `< 768px`, `SCR-04` xếp `1` cột ở `360px` và `2` cột ở `390px` cố định `6` hàng tuần, nút disabled mobile đạt contrast `#767972`/`#EFECE6`.
- **Accessibility QA (`Q06` — `TC-014`, `TC-015`, `TC-016`, `TC-022`):**
  - Automated scan bằng **`@axe-core/playwright`** trên mọi route `SCR-01`–`SCR-07` (kể cả trạng thái lỗi `404`/`503`, `SCR-05` lỗi `422`, Mobile Drawer mở): **`0` lỗi `Critical`/`Serious`**.
  - Manual Keyboard-Only walkthrough: `Skip link` → Header/Drawer (focus trap + `inert` + `Escape` + trả focus về trigger) → `DateNavigator` → `SCR-03` roving tabindex (`ArrowLeft/Right/Up/Down`, `Home`/`End`, `Enter`/`Space` giữ nguyên focus tại ô) → `SCR-04` đúng `12` tab stop cho 12 tháng → `SCR-05` `Arrow` chuyển tab + `Enter` submit + auto-focus trường `422` đầu tiên.
  - Kiểm tra **Contrast** (`>= 4.5:1` chữ thường, `>= 3.0:1` UI/focus, không dùng `#A77C3A` cho chữ nhỏ), **Use of Color** (6 badge lễ, `Today` vs `Selected` vs `Today + Selected` viền trắng trong `2px`, `HourTable` có nhãn chữ `"Giờ Hoàng đạo"`/`"Giờ Hắc đạo"`), **Touch Target `>= 44×44 CSS px`**, **Zoom `200%`** (Viewport & Text-only `32px`), **`prefers-reduced-motion: reduce`**, **Heading Hierarchy** (đúng `1` `<h1>` mỗi trang, không nhảy cấp), và **`aria-live`** kiểm soát.

### 2.9 Lớp 9 — SEO, Performance Baseline & Security / Privacy (`Q07`, `Q08`, `R02`–`R03`)
- **SEO Audit (`Q07` — `TC-017`, `TC-018`, `TC-019`, `TC-023`):**
  - Fetch HTML không JS (`curl` / Playwright `javaScriptEnabled: false`): nội dung dương/âm, lưới lịch, ngày lễ và `<a href>` điều hướng chính hiện diện 100%.
  - Kiểm tra ma trận SEO 6 tầng (`ADR-012`): `/sitemap.xml` Sitemap Index + sub-sitemaps chỉ chứa URL canonical trong `Active Index Window ∩ verifiedSolarRange` (`~90–160` URL ở MVP, cấm `73.000` trang mỏng, cấm `404`, cấm `?day=`/`?category=`, cấm `/api/*`, cấm `lastmod` giả bằng `new Date()`).
  - Kiểm tra `/robots.txt`, `<link rel="canonical">` (dựng từ `SITE_URL` env), `<title>`, `<meta name="description">` (không claim `"chính xác 100%"`, chỉ nhắc Can Chi/Tiết khí khi `verified`), Open Graph, và JSON-LD (`WebSite`, `BreadcrumbList`, `WebPage` — không có `SearchAction`/`AggregateRating`/`Event` giả, đã escape `<` thành `\u003c`).
  - Kiểm tra Staging 4 lớp `noindex`: Nginx `X-Robots-Tag: noindex, nofollow, noarchive` + Next.js header + HTML `meta robots` + `/robots.txt` `Disallow: /` + Edge Auth (`401` khi chưa xác thực).
- **Performance Baseline (`Q07` — `NFR-02`, `NFR-04`, `NFR-05`):**
  - Đo trên **production build trong Docker** (kèm Nginx reverse proxy giống Staging), ghi rõ cấu hình CPU/RAM, preset Lighthouse (`Mobile` & `Desktop`), warm vs cold cache:
    - Mục tiêu: `Lighthouse Performance >= 95`, `SEO >= 95`, `LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`, `TTFB <= 200ms` (warm cache hit).
    - Nếu lab benchmark trên máy cá nhân bị nhiễu CPU/mạng, ghi rõ số đo thực tế + phân tích nguyên nhân + đo lại trên Staging VPS (`R02`/`R03`); tuyệt đối không làm giả điểm số.
- **Security & Privacy Audit (`Q08` — `NFR-10`, `NFR-12`, `TC-020`, `RSK-01`..`RSK-14`):**
  - Fuzzing route/query/API (`31/02`, `month=13`, `<script>alert(1)</script>`, `</script>`, SQLi payload, param lặp `?day=1&day=2`, số siêu lớn/Unicode).
  - `Host Header Injection` test (`curl -H "Host: evil.com"` / `X-Forwarded-Host: evil.com` trên `/`, `/sitemap.xml`, `/lich-thang/2026/2`).
  - Rate Limit 2 tầng (`Nginx` + Route Handler) xác nhận trả `429 RATE_LIMITED` + `Retry-After` + `Cache-Control: no-store`.
  - Bảo vệ `/api/internal/cache/invalidate`: `403`/`404` qua Nginx public, `403` khi thiếu/sai `X-Internal-Token` nội bộ.
  - Kiểm tra toàn bộ Security Headers (`CSP`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `HSTS` trên Production HTTPS) và xác minh **0 network request ra `fonts.googleapis.com`/`fonts.gstatic.com`** hoặc third-party tracker.
  - Kiểm tra Privacy & Logging: `0` tracking cookies / `0` `localStorage` PII, log server dạng JSON có `requestId`, đã redact secrets/SQL và mask IP.
  - Kiểm tra `Dockerfile` & Runtime: `docker exec app id` trả non-root UID (`1001`), MySQL port `3306` không expose ra `0.0.0.0`.

---

## 3. Môi trường Kiểm thử Docker-first, Viewport, Timezone & Trình duyệt

### 3.1 Ma trận 4 Môi trường (`Local` → `CI` → `Staging` → `Production`)

| Môi trường | Hạ tầng & Dịch vụ Docker | Mục đích & Bộ Test Chạy | Ràng buộc Mạng, SEO & Quyền Dữ liệu |
|---|---|---|---|
| **`Local`** *(Dev Docker-first — `F01`+)* | `docker compose up -d`: `app` (`:3000`, `TZ=UTC`) + `mysql` (`3306` nội bộ, `TZ=UTC`, `utf8mb4_0900_ai_ci`) | Unit, Property, DB Integration (`T-DB-01`–`06`), Contract, Component, Playwright E2E cục bộ | Bind `127.0.0.1` only; `APP_ENV=local`, `ALLOW_INDEXING=false`; dùng `lichviet_ro` cho app, `lichviet_migrator` cho CLI. |
| **`CI`** *(Automated Pipeline — `F02`+)* | Isolated ephemeral containers (`app` + `mysql:8.x` service container) trên mỗi PR / push | Lớp 1 (Lint/TS/Boundary/Audit) + Lớp 2 (Engine + 3-Layer Fixtures + Coverage `>= 95%`) + Lớp 3 (`T-DB-01`–`06`) + Lớp 4 (Contract) + Production `next build` + Lớp 6 (Playwright E2E + axe-core) | 0 secrets hardcoded; fail build ngay khi 1 fixture/test/boundary/audit `high+` thất bại; xuất artifacts báo cáo coverage, JUnit, Playwright trace/screenshots. |
| **`Staging`** *(Pre-Prod UAT — `R02`–`R03`)* | VPS + Docker Compose (`nginx` + `app` + `mysql`), mô phỏng Production | Smoke test `TC-023`, `T-DB-07` Backup/Restore drill, Visual/A11y/SEO/Perf/Security audit đầy đủ (`Q05`–`Q08`), UAT Chủ dự án (`R03`), Rollback drill | **Bắt buộc Edge Auth (Basic Auth / IP Allowlist / VPN)** + **4 lớp `noindex`** (`S12` §6.3); MySQL 100% private network `lich-viet-net`; chỉ mở sau duyệt `R01`. |
| **`Production`** *(Go-Live — `R05`–`R06`)* | VPS + Docker + Nginx TLS 1.2/1.3 (`app` non-root + `mysql` private) | Chỉ chạy **Read-only Smoke Test**, kiểm tra `/healthz`, `/robots.txt`, `/sitemap.xml`, `TTFB`, giám sát lỗi `5xx`/`429` & CWV | **Bắt buộc phê duyệt tường minh Chủ dự án tại `R05`**; `APP_ENV=production`, `ALLOW_INDEXING=true` (khi `verifiedSolarRange != null`), HSTS bật sau verify HTTPS. |

### 3.2 Ma trận Viewport, Timezone & Trình duyệt Kiểm thử

| Trục kiểm thử | Giá trị Bắt buộc Kiểm thử | Áp dụng cho |
|---|---|---|
| **5 Breakpoints + Zoom** | `360×800` (`xs` hẹp), `390×844` (`xs` mobile chuẩn), `768×1024` (`md` tablet), `1024×768` (`lg` desktop nhỏ), `1440×900` (`xl` desktop chuẩn) + **Browser Zoom `200%`** (`1440px`/`1280px`/`1024px`) + **Text-only `200%`** (`32px` root font) | Toàn bộ `SCR-00`–`SCR-07` (`Q05`, `Q06`, `TC-015`, `TC-016`, `TC-022`). |
| **Timezone Matrix** | **Server/DB container:** `TZ=UTC` (cố định) + kiểm tra chéo `TZ=Asia/Ho_Chi_Minh`.<br>**Browser Context Playwright:** `Asia/Ho_Chi_Minh` (`UTC+7`), `UTC` (`UTC+0`), `America/Los_Angeles` (`UTC-8`/`-7`), `Asia/Tokyo` (`UTC+9`). | `C01`–`C12`, `W02`, `Q02`, `Q04` (`TC-001`, `TC-021`). |
| **Browser Matrix (`NFR-14`)** | **Tự động CI/QA:** Chromium Desktop & Mobile (Android emulation), WebKit Mobile/Desktop (iOS Safari emulation — quan trọng cho `font-size: 16px` tránh auto-zoom, `overflow-x: clip` + `position: sticky`, Clipboard fallback), Firefox Desktop.<br>**Xác nhận phiên bản cụ thể:** pin theo browser support của phiên bản Next.js/React chốt tại `F01` và xác nhận lại tại `Q05`/`R03`. | `Q02`, `Q03`, `Q05`, `Q06`, `R03`. |

---

## 4. Chính sách Kiểm thử & Nghiệm thu Điều kiện Đặc biệt cho `FR-07` (`P0*`)

Theo quyết định đã `Accepted` của Chủ dự án tại `A04` và `S15` ([ADR-016](./adr/ADR-001-002-016.md), [ADR-008](./adr/ADR-008.md), [cultural-rules.md](./design/cultural-rules.md)):
- **`FR-07` (`canChi`, `solarTerm`, `auspiciousHours`) là `P0*` có điều kiện**, mang trạng thái vận hành mặc định là **`unavailable`** cho tới khi từng thành phần con vượt qua đầy đủ **4 điều kiện Gate độc lập**:

| Thành phần `FR-07` | Điều kiện 1: Quy ước chốt (`S15`) | Điều kiện 2: Nguồn & License | Điều kiện 3: Bộ Fixture Độc lập (`C07`–`C09`) | Điều kiện 4: Phê duyệt bật cờ | Trạng thái nếu Chưa Đạt Gate |
|---|---|---|---|---|---|
| **`solarTerm`** (`24` Tiết khí) | Kinh độ Mặt Trời `15°`, ngày dân dụng & `transitionAt` `+07:00` (`S04` §3) | `astronomy-engine` (`MIT`) + đối chiếu `src-hko-solar-terms` (HKSARG Open Data) & `src-le-thanh-lan` | `C08` pass **100%** 24 tiết khí nhiều năm (gồm `1901`, `1985`, `2000`, `2007`, `2024`, `2026`, `2033`, `2100`) & ca sát nửa đêm `23:00–00:05 UTC+7` | Chủ dự án xác nhận bật `solarTermEnabled: true` trong `RuleSnapshot` (`C12`/`Q09`) | `status: "unavailable"`, ẩn/hiện thông báo trung lập, **không bịa tiết khí**. |
| **`canChi`** (Năm/Tháng/Ngày) | **Hệ A (`vn-canchi-tet-lunar-v1`)**: Năm đổi Mùng 1 Tết, Tháng Ngũ Hổ Độn theo `lunar.month`, tháng nhuận giữ Can Chi tháng chính, Ngày theo JDN (`00:00 UTC+7`) | Công thức toán học JDN/Ngũ Hổ Độn + đối chiếu thủ công `src-le-thanh-lan` & `src-hoang-xuan-han` | `C07` pass **100%** mốc `2000-01-01`, giao thừa → Mùng 1 Tết (`1985`, `2007`, v.v.), năm nhuận `2033–2034`, và tính bất biến `+1`/`+60` ngày | Chủ dự án xác nhận bật `canChiEnabled: true` (`C12`/`Q09`) | `status: "unavailable"`, **không trộn Hệ B**, **không bịa Can Chi**. |
| **`auspiciousHours`** (`12` Giờ Hoàng đạo) | **Phương án `H1` (`Civil-day Lookup`)**: `13` segments phủ kín `[0, 1440)` tách 2 đoạn Tý `00:00–01:00` & `23:00–24:00` | Quy tắc 12 Thần Sát cổ truyền (`src-truyen-thong-hoang-dao`) + đối chiếu `src-le-thanh-lan` | `C09` pass **100%** property invariants (`13` segments, 0 overlap/gap, `6` cung tốt/`6` cung khác) + golden fixtures đủ `6` cặp Địa Chi ngày | Chủ dự án xác nhận bật `auspiciousHoursEnabled: true` (`C12`/`Q09`) | `status: "unavailable"`, **không vẽ 12 giờ mẫu giả**. |

### Quy tắc Kiểm thử Bắt buộc cho Cả 3 Tổ hợp Trạng thái `FR-07`
1. **Chế độ `All Unavailable` (`CULT-03` — Bắt buộc pass ở mọi build):** Khi `canChiEnabled = solarTermEnabled = auspiciousHoursEnabled = false` (hoặc thiếu `sourceIds`), Engine trả `{ status: "unavailable", reason }`; UI `SCR-01`/`SCR-02`/`SCR-03` hiển thị `DATA-CORE` (`solar`, `lunar`, `weekday`, `holidays`) bình thường (`200 OK`), hiển thị thông báo *"Thông tin này đang được xác minh."* kèm link `/gioi-thieu#van-hoa` (`TC-012`, `AC-07.2`).
2. **Chế độ `Partial Verified` (`CULT-02` — Hỗ trợ phát hành từng phần theo Phương án A):** Ví dụ `solarTerm` và `canChi` đã pass `C08`/`C07` (`verified`), còn `auspiciousHours` chưa duyệt (`unavailable`). Test xác nhận phần `verified` hiển thị kèm `sourceIds` & `rulesVersion`, còn riêng phần chưa duyệt giữ `unavailable` không vỡ layout.
3. **Chế độ `All Verified` (`CULT-01` — Chỉ kích hoạt khi cả 3 phần pass `C07`–`C09`):** Bắt buộc hiển thị nguyên văn tuyên bố văn hóa dân gian (*"Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo."*) và `sourceIds`, đồng thời xác nhận **0** xuất hiện mục *"việc nên làm / kiêng kỵ"* (đã chuyển sang `P1` / `X01`).
4. **Nguyên tắc không hạ AC lõi:** Việc tạm giữ một phần hoặc toàn bộ `FR-07` ở `unavailable` theo `ADR-016` Phương án A **không** làm giảm tiêu chuẩn nghiệm thu của `FR-01`–`FR-06` (`100%` fixture lõi pass), và nếu một thành phần `FR-07` đã được bật `verified` nhưng có bug sai lệch so với nguồn độc lập thì bug đó bị xếp mức **`Blocker` (`S1`)** — phải sửa ngay hoặc chuyển riêng thành phần đó về `unavailable` (kèm phê duyệt Chủ dự án).

---

## 5. Tiêu chí Pass / Fail & Quality Gates Xuyên suốt (`G02` → `R05`)

| Mã Gate | Mốc WBS | Điều kiện Pass Bắt buộc (`Exit Criteria`) | Điều kiện Fail / Chặn Tiến độ | Quyền Phê duyệt |
|---|---|---|---|---|
| **Gate 0 — Design Gate** | `G02` | `A04`, `S15`, `U13`, `G01` đều `DONE`; toàn bộ checklist [MASTER_DESIGN.md §23](./MASTER_DESIGN.md#23-design-gate-checklist) khớp; 0 production code trước `G02`. | Thiếu bất kỳ duyệt nào ở `A04`/`S15`/`U13`/`G01` hoặc còn `TBD` quan trọng bị che giấu. | **Chủ dự án** |
| **Gate 1 — Foundation & DB Gate** | `F02`, `F03` | `make up` / `docker compose up -d` khởi động `app` + `mysql`; lint/typecheck/boundary/CI chạy thật; `T-DB-01`–`T-DB-06` pass 100%; JSON Schema Draft 2020-12 & `File ↔ MySQL` parity pass. | CI không fail khi có lỗi; `T-DB-02` cho lọt `month = 13`; lộ secrets; tạo bảng `P1`/`P2` trong MVP. | Reviewer Agent (`APPROVED`) |
| **Gate 2 — Independent Fixture Gate** | `C03` | `manifest.json` đủ `sourceIds`, license, SHA-256, chữ ký review; 0 ca `pending-c03` trong dải năm chọn; Lớp 1 (NASA) + Lớp 2 (HKO + *Lê Thành Lân*) giải thích 100% tháng lệch VN–TQ. | Dùng output Engine làm oracle; còn sai lệch chưa giải thích ở cửa sổ `23:00–00:10 UTC+7`. | Reviewer Agent (`APPROVED`) |
| **Gate 3 — Calendar Engine Audit** | `C12` | `C01`–`C11` pass 100%; 3 lớp đối chiếu + 5 Property tests (`P1`–`P5`) pass 100% toàn dải; Engine coverage **`>= 95%`** line/branch (`NFR-08`); 0 framework import; `verifiedSolarRange` chốt theo bằng chứng thực; kiểm tra rõ trạng thái `C07`–`C09` (`verified` vs `unavailable`). | Bất kỳ fixture độc lập nào fail; coverage `< 95%` không có waiver duyệt; import React/Next/Prisma/`Date.now`. | Reviewer Agent + **Chủ dự án** (xác nhận `verifiedSolarRange` & `FR-07`) |
| **Gate 4 — Independent Engine QA** | `Q01` | QA độc lập đối chiếu nguồn/license/expected vs actual + regression fixtures + `T-DB-02`/`T-DB-04`/`T-DB-05`; báo cáo `docs/test/reports/engine-qa.md`. | Bất kỳ lỗi sai ngày/tháng nhuận/ngày lễ nào còn mở. | Reviewer Agent + **Chủ dự án** |
| **Gate 5 — MVP QA Acceptance** | `Q09` | Toàn bộ `Q01`–`Q08` `DONE`: `TC-001`–`TC-022` pass 100%, `0` `Blocker`, `0` `Critical` mở, `0` lỗi `axe-core` `Critical/Serious`, `0` overflow `360–1440px`, SEO & Security pass, Perf baseline có số đo thật; `docs/reviews/mvp-acceptance.md` & `bug-log.md` hoàn chỉnh. | Còn bất kỳ test fail bị skip, còn bug `Blocker`/`Critical`, chưa có screenshot/report evidence. | Reviewer Agent + **Chủ dự án** |
| **Gate 6 — Staging UAT** | `R03` | Deploy Staging sạch (`R02`); `TC-023` pass (smoke test, Edge Auth, 4 lớp `noindex`, `T-DB-07` Backup/Restore drill & Rollback drill thành công); Chủ dự án nghiệm thu trực tiếp trên Staging. | Staging bị mở công khai thiếu auth hoặc thiếu `noindex`; rollback/restore chưa diễn tập thành công. | **Chủ dự án** |
| **Gate 7 — Production Go-Live** | `R05` | `R03` & `R04` (Runbook + Release Notes + Changelog `rulesVersion`/`engineVersion`) `DONE`; pre-change backup hoàn tất; smoke test production pass. | Chưa có lệnh phê duyệt tường minh của Chủ dự án; tự ý mua/triển khai phát sinh chi phí. | **Chủ dự án** |

---

## 6. Định nghĩa Mức độ Nghiêm trọng Lỗi (Severity) & Quy trình Xử lý Bug Lịch

### 6.1 Bảng Định nghĩa Severity (`Blocker` / `Critical` / `Major` / `Minor`)

| Mức độ (`Severity`) | Định nghĩa Chung | Ví dụ Cụ thể trong Dự án Lịch Việt | Chính sách Chặn Release (`Release Gate`) |
|---|---|---|---|
| **`Blocker` (`S1`)** | Làm sai bản chất dữ liệu lịch cốt lõi, vi phạm nguyên tắc chống bịa dữ liệu/bảo mật nghiêm trọng, làm sập hệ thống hoặc phá hủy dữ liệu DB. | • Sai ngày dương/âm, sai thứ, sai tháng nhuận, hoặc xuất hiện `month = 13` trong engine/API/DB/UI.<br>• Silent normalization ngày sai (`31/02` thành `03/03`).<br>• Hiển thị dữ liệu `FR-07` bịa/giả khi chưa pass gate, hoặc gắn nhầm `isOfficialDayOff = true` cho ngày kỷ niệm/hoán đổi chưa có nguồn.<br>• Lộ `DATABASE_URL`/secret/stack trace/SQL; XSS/SQLi; Staging bị Google index do thiếu `noindex`.<br>• Crash SSR/500 trên bất kỳ màn hình `SCR-01`–`SCR-07`, hoặc `/` không cập nhật qua nửa đêm VN (`TC-021`). | **CHẶN TUYỆT ĐỐI (`0` mở).** Không được qua `Q09`/`R03`/`R05`. Bắt buộc fix ngay + thêm regression fixture/test. |
| **`Critical` (`S2` / High)** | Chức năng `P0` chính không dùng được, sai contract API/route, lỗi A11y nghiêm trọng chặn người dùng bàn phím/screen reader, hoặc vỡ layout gây mất nội dung trên mobile/desktop. | • Không thể đổi ngày âm–dương (`SCR-05`), không chuyển tháng/năm được, hoặc Back/Forward/Reload làm sai ngày (`TC-013`).<br>• Sai HTTP status (`404`/`308`/`422`/`503`) hoặc vi phạm schema `calendar-v1.yaml`.<br>• Tràn ngang toàn trang (`horizontal overflow`) hoặc mất cột trên lịch tháng 7 cột tại `360px`/`390px` (`TC-015`).<br>• Bẫy bàn phím (keyboard trap) không thoát được Drawer, hoặc lỗi `axe-core` mức `Critical`/`Serious`, contrast chữ chính `< 4.5:1`.<br>• Non-JS SSR thiếu nội dung lịch chính (`TC-017`) hoặc sitemap chứa URL lỗi/73.000 trang mỏng (`TC-019`).<br>• LKG/Fallback hỏng khiến DB down làm lộ lỗi thô thay vì `503 SCR-07`. | **CHẶN RELEASE (`0` mở).** Phải khắc phục triệt để và re-test trước `Q09`/`R03`. |
| **`Major` (`S3` / Medium)** | Lỗi có giải pháp thay thế (workaround) hoặc sai lệch trải nghiệm/hiệu năng rõ rệt nhưng không làm sai dữ liệu lịch hay chặn hoàn toàn luồng `P0`. | • `CLS > 0.1` cục bộ khi đổi filter `SCR-06` hoặc tải panel `SCR-03`.<br>• Nút copy thất bại nhưng hiển thị thông báo chưa đúng microcopy chuẩn (`COPY-02`).<br>• Lỗi hiển thị nhẹ ở `200%` zoom làm badge xuống dòng xấu nhưng vẫn đọc và bấm được.<br>• `TTFB` vượt mục tiêu `200ms` ở cache hit nhưng hệ thống vẫn hoạt động đúng (`< 500ms`). | Khắc phục trong `Q09`; chỉ cho phép defer sau MVP nếu **Chủ dự án ký waiver rõ ràng** trong `docs/reviews/mvp-acceptance.md`. |
| **`Minor` (`S4` / Low)** | Lỗi thẩm mỹ nhỏ, chính tả không làm lệch nghĩa lịch, hoặc tối ưu phụ không ảnh hưởng AC/NFR. | • Khoảng cách padding lệch `2–4px` so với mockup nhưng không gây overlap/clipping.<br>• Sai chính tả nhỏ ở đoạn văn mô tả tĩnh trên `/gioi-thieu` (không ảnh hưởng ngày/nguồn/disclaimer). | Sửa nếu chi phí thấp trong `Q09`, hoặc đưa vào backlog hậu phát hành (`R06`). |

### 6.2 Quy trình 7 Bước Xử lý Bug Dữ liệu Lịch & Rollback (`ADR-016` §3 + `S10` + `S13`)

```mermaid
flowchart LR
  B1["1. Tiếp nhận & Đối chiếu\nNguồn độc lập (NASA/HKO/\nLê Thành Lân/chinhphu.vn)"] --> B2["2. Thêm Regression Fixture\n(regression.json) tái hiện lỗi\n(Red Test)"]
  B2 --> B3["3. Sửa Engine hoặc tạo\nRuleSnapshot mới trong\napps/web/data/calendar/"]
  B3 --> B4["4. Bump engineVersion /\nrulesVersion + Changelog\n+ SHA-256 Checksum"]
  B4 --> B5["5. Chạy Full CI Suite\n(C01–C12 + T-DB + Q01–Q04)\n100% Pass (Green)"]
  B5 --> B6["6. Atomic Publish MySQL\n(active_rule_version) +\nPOST /api/internal/cache/invalidate"]
  B6 --> B7{"Smoke Test\n& Giám sát OK?"}
  B7 -- "Đạt" --> DONE["Đóng Issue + Lưu Evidence\ntask-log.md & bug-log.md"]
  B7 -- "Sự cố" --> RB["7. Rollback tức thì:\ncalendar:rollback (<10s) /\nRULE_REPO_MODE=file (<1m) /\nPrev Docker Image (1–3m)"]
```

- **Quy tắc bất biến khi sửa bug lịch:**
  1. **Không bao giờ sửa đè snapshot đã `published`:** Bắt buộc tạo `rulesVersion` mới (vd: `vn-cal-2026.1` → `vn-cal-2026.2`); `calendar:import` sẽ từ chối (`exit 1`) nếu checksum bản `published` cũ bị thay đổi (`T-DB-03`).
  2. **Regression fixture là bắt buộc:** Mọi bug `Blocker`/`Critical` về ngày, tháng nhuận, lễ hoặc `FR-07` đều phải để lại ít nhất 1 ca bất biến trong `packages/calendar-engine/tests/fixtures/regression.json` có `sourceIds` và `bugId`.
  3. **Cache invalidation đồng bộ 3 tầng:** Ngay sau khi transaction MySQL cập nhật `active_rule_version`, CLI gọi `POST /api/internal/cache/invalidate` (xác thực private network + `X-Internal-Token` constant-time) xóa L1 RAM cache và gọi `revalidateTag("calendar-rules")` + `revalidateTag("rules:<oldVersion>")`. Trường hợp hook bị nghẽn, cơ chế `Pointer Probe 30s` và key namespace theo `rulesVersion` vẫn bảo đảm **Zero Version Mixing**.
  4. **Rollback đa tầng đã kiểm chứng:**
     - Lỗi dữ liệu snapshot: `calendar:rollback` trỏ `active_rule_version` về `previous_version_id`, đánh dấu bản lỗi `retired`, invalidate cache (`< 10 giây`, 0 rebuild).
     - Sự cố container `mysql` quá `15 phút` LKG: chuyển `RULE_REPO_MODE=file` + restart `app` đọc từ `apps/web/data/calendar/` đóng gói sẵn (`< 1 phút`).
     - Lỗi mã nguồn ứng dụng: re-deploy Docker image tag ổn định trước đó (`1–3 phút`; migration tuân thủ expand-and-contract tương thích ngược).

---

## 7. Định nghĩa Bằng chứng Kiểm thử Bắt buộc (Evidence Standards) & Release Checklist

### 7.1 Danh mục Bằng chứng Bắt buộc (`EV-*`)

Mọi task từ `F01` đến `R06` khi chuyển `IN_REVIEW` bắt buộc đính kèm bằng chứng thực tế theo bảng sau (không chấp nhận tuyên bố chung chung *"đã test xong"* mà thiếu lệnh/output):

| Mã Evidence | Loại Bằng chứng | Vị trí Lưu trữ / Định dạng Chuẩn | Task Tạo | Tiêu chí Reviewer Agent Kiểm định |
|---|---|---|---|---|
| **`EV-CI`** | Kết quả `lint`, `typecheck`, boundary check, `pnpm audit`, `next build` | CI workflow log + tóm tắt lệnh & actual exit code trong `docs/project/task-log.md` | `F02`, `C01`–`W15` | 0 lỗi TS/ESLint, 0 violation boundary, 0 CVE `Critical`/`High` chưa xử lý. |
| **`EV-FIX`** | Báo cáo đối chiếu 3 lớp (NASA `UT+7h`, HKO `UTC+8`, *Lê Thành Lân*) + `manifest.json` SHA-256 | `packages/calendar-engine/tests/fixtures/manifest.json` + `docs/test/reports/engine-qa.md` | `C03`, `C04`–`C09`, `Q01` | 100% pass, 0 ca `pending` trong phạm vi công bố, `sourceIds` & license đầy đủ. |
| **`EV-COV`** | Báo cáo Coverage Engine (`line`, `branch`, `function`) | Coverage HTML/JSON artifact + bảng số liệu trong `docs/reviews/engine-review.md` | `C12`, `Q01` | Đạt `>= 95%` line & branch cho `packages/calendar-engine` (`NFR-08`). |
| **`EV-DB`** | Output chạy `T-DB-01`–`T-DB-07` trong MySQL 8.x Docker container | Vitest/CLI logs + `SHOW CREATE TABLE` + checksum dump restore | `F03`, `Q01`, `Q08`, `R02` | 100% pass trên MySQL thật (không mock), `T-DB-02` chặn đủ 8 ca vi phạm. |
| **`EV-API`** | Output kiểm thử OpenAPI 3.0.3 (`10` paths) & SSR↔API Parity | Vitest contract report (JUnit/JSON) + log `T-DB-06` `503`/`200 degraded` | `W02`, `W10`–`W15`, `Q02`–`Q03` | 0 drift so với `contracts/openapi/calendar-v1.yaml`. |
| **`EV-E2E`** | Kết quả chạy Playwright `TC-001`–`TC-023` (HTML report, trace khi fail) | `apps/web/tests/e2e/*.spec.ts` + báo cáo tại `docs/test/reports/` | `Q02`, `Q03`, `Q04`, `R02` | 100% pass các TC trong phạm vi task, 0 test `.skip` che lỗi. |
| **`EV-VIS`** | Ảnh chụp thực tế Desktop/Tablet/Mobile tại 5 viewport (`360/390/768/1024/1440px`) + `200%` zoom | `docs/test/screenshots/<SCR>/<viewport>.png` + `docs/test/reports/visual-qa.md` | `Q05` | Đối chiếu từng điểm với `18` mockup đã duyệt; `0` overflow, `0` clipping/overlap. |
| **`EV-A11Y`** | Kết quả `axe-core` JSON + Checklist Manual Keyboard/Focus/Contrast/Reduced Motion | `docs/test/reports/a11y.md` + automated findings | `Q06` | `0` lỗi `Critical`/`Serious`, pass keyboard-only & `200%` zoom (`TC-014`, `TC-022`). |
| **`EV-SEO`** | Kết quả kiểm tra Non-JS HTML (`curl`), `robots.txt`, `sitemap*.xml`, canonical, JSON-LD, Staging `noindex` | `docs/test/reports/seo-performance.md` | `Q07`, `R02` | Pass `TC-017`–`TC-019`, `TC-023`; 0 thin pages, 0 schema giả. |
| **`EV-PERF`** | Báo cáo Lighthouse (Mobile & Desktop) + CWV lab (`LCP`/`INP`/`CLS`) + `TTFB` warm/cold | `docs/test/reports/seo-performance.md` (kèm profile máy/mạng/build SHA) | `Q07`, `R02` | Ghi số đo thật; so sánh trung thực với `NFR-02`, `NFR-04`, `NFR-05`. |
| **`EV-SEC`** | Báo cáo fuzzing, Host Header, Rate Limit `429`, CSP/Headers, log/bundle/cookie audit, `non-root` Docker | `docs/test/reports/security.md` | `Q08` | 0 `Blocker`/`High`, pass `TC-020` & `RSK-01`–`RSK-13`. |
| **`EV-UAT`** | Biên bản nghiệm thu MVP, `bug-log.md`, UAT Staging & phê duyệt Production của Chủ dự án | `docs/reviews/mvp-acceptance.md`, `docs/test/reports/bug-log.md`, `docs/project/task-log.md` | `Q09`, `R03`, `R05` | Chữ ký/xác nhận tường minh của Chủ dự án cho các Gate bắt buộc. |

### 7.2 Checklist Chuẩn bị Phát hành (`R01` → `R06`)
1. **`R01` (Hosting, Domain & Budget Gate):** Chủ dự án chốt domain chính thức (`SITE_URL` — `TBD-01`), địa chỉ email hỗ trợ (`SUPPORT_EMAIL` — `TBD-09`), cấu hình VPS & ngân sách (`ADR-013`).
2. **`R02` (Staging Deploy):** Triển khai Docker Compose (`nginx` + `app` + `mysql`) lên Staging với Edge Auth + 4 lớp `noindex`; chạy `prisma migrate deploy` + `calendar:import` + `calendar:publish`; chạy smoke test `TC-023` và diễn tập `T-DB-07` Backup/Restore.
3. **`R03` (Staging UAT & Release Checklist):** Chủ dự án nghiệm thu trực tiếp toàn bộ luồng trên Staging, xác nhận diễn tập rollback (`calendar:rollback`), và ký duyệt mở khóa `R04`/`R05`.
4. **`R04` (Runbook & Release Notes):** Hoàn thiện tài liệu vận hành (`docs/operations.md`), changelog ghi rõ `engineVersion`, `rulesVersion`, `verifiedSolarRange`, trạng thái từng mục `FR-07`, và quy trình xử lý sự cố 3 tầng.
5. **`R05` (Production Release Gate):** Chỉ chạy sau khi có lệnh duyệt tường minh của Chủ dự án; thực hiện pre-change backup, deploy artifact đã test từ Staging, verify HTTPS/HSTS, `/healthz`, `/robots.txt`, `/sitemap.xml` và smoke test read-only.
6. **`R06` (Post-Release Monitoring):** Bật cảnh báo `/healthz`, tỷ lệ `5xx`/`429`, `TTFB`, disk/RAM/TLS; theo dõi Search Console & field CWV; áp dụng quy trình 7 bước (§6.2) cho mọi phản hồi dữ liệu lịch.

---

## 8. Rủi ro, Giả định Còn mở & Đối chiếu AC của `G01`

### 8.1 Rủi ro & Giả định Cần Theo dõi Sau `G01`
1. **Khóa phạm vi năm thực tế (`verifiedSolarRange` — `ADR-006`):** Kế hoạch kiểm thử thiết kế cho dải mục tiêu `1901–2100` (Phương án A đã chốt tại `S15`), nhưng chỉ được phép công bố tập con liên tục đã pass 100% đối chiếu 3 lớp tại `C03`–`C05` và `Q01`.
2. **Trạng thái `FR-07` tại thời điểm ra mắt (`ADR-008`, `ADR-016`):** Toàn bộ `FR-07` giữ `unavailable` mặc định tới khi từng thành phần pass `C07`–`C09`; test plan bao phủ cả nhánh `unavailable` bắt buộc lẫn nhánh `verified` sau khi mở gate.
3. **Đo hiệu năng lab vs thực tế (`NFR-02`, `NFR-04`, `NFR-05`):** Điểm Lighthouse & TTFB phụ thuộc môi trường chạy; số đo ở `Q07` phải ghi rõ profile và được xác nhận lại trên Staging VPS (`R02`/`R03`).
4. **Pin phiên bản công cụ & ma trận trình duyệt (`TBD-10`):** Các phiên bản cụ thể của Next.js, React, Prisma, MySQL 8.x, Vitest, Playwright, `astronomy-engine` (`2.1.19` MIT) và danh sách phiên bản trình duyệt hỗ trợ chính thức sẽ được pin tại `F01`/`F02`.
5. **Điểm mở vận hành trước `R01`:** Domain chính thức (`TBD-01`) và email hỗ trợ (`TBD-09`) do Chủ dự án cung cấp trước Staging/Production; trong kiểm thử Local/CI dùng cấu hình env giả lập cục bộ (không hardcode domain/email giả trong code).

### 8.2 Checklist Đối chiếu Acceptance Criteria của `G01`
- **AC 1 — Mỗi P0 có test có expected result:** Đã thiết kế 9 lớp kiểm thử ở §2 và ánh xạ 100% `FR-01`–`FR-07`, `FR-12` (Light Mode), `AC-01`–`AC-07`, `NFR-01`–`NFR-14`, `SCR-00`–`SCR-07`, `UX-F01`–`UX-F08`, `T-DB-01`–`T-DB-07`, `TC-001`–`TC-023` với expected result cụ thể trong [docs/test/traceability.md](./test/traceability.md).
- **AC 2 — Fixture nguồn độc lập:** Áp dụng chiến lược đối chiếu 3 lớp (`src-nasa-phases`, `src-hko-calendar`, `src-hoang-xuan-han`, `src-le-thanh-lan`, `src-vn-labor-code-2019`, `src-vn-gov-announcements`, `src-hko-solar-terms`), cấm dùng Engine làm oracle và cấm bịa dữ liệu / `month = 13`.
- **AC 3 — Trường hợp `P0*` có điều kiện rõ:** §4 đặc tả đầy đủ 4 điều kiện Gate độc lập cho từng thành phần `FR-07` (`solarTerm`, `canChi`, `auspiciousHours`), 3 tổ hợp trạng thái (`All Unavailable`, `Partial Verified`, `All Verified`), cơ chế `ADR-016` Phương án A và quy tắc không hạ AC lõi.
- **AC 4 — Test plan được review:** Bàn giao tài liệu ở trạng thái `IN_REVIEW` để Reviewer Agent kiểm định độc lập trước khi trình Chủ dự án tại Design Gate `G02`.
