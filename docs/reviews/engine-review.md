# Báo cáo Kiểm định & Nghiệm thu Calendar Engine (`C12`) — Lịch Việt

- **Task ID:** `C12` — Calendar Engine audit và public exports *(Exit Gate Phase C)*
- **Ngày lập:** `2026-12-21`
- **Trạng thái tài liệu:** **`IN_REVIEW` (Báo cáo kiểm toán kỹ thuật từ Developer Agent; chờ Reviewer Agent kiểm định độc lập và Chủ dự án quyết định các hạng mục tại Exit Gate `C12`)**
- **Package kiểm định:** `@lich-viet/calendar-engine` (`version: 0.1.0`, `ENGINE_SCHEMA_VERSION: 1.0.0`, biên dịch với `tsconfig.json` `strict: true`, `noUncheckedIndexedAccess: true`, `lib: ["ES2022"]`, `types: []`)
- **Tài liệu tham chiếu:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2, §5, §15) · [03-calendar-rules.md](../03-calendar-rules.md) (`S02`) · [04-testing-and-release.md](../04-testing-and-release.md) (`G01`)
  - [calendar-engine.md](../design/calendar-engine.md) (`S03`) · [cultural-rules.md](../design/cultural-rules.md) (`S04`) · [holiday-rules.md](../design/holiday-rules.md) (`S05`) · [interfaces.md](../design/interfaces.md) (`S11`)
  - [fixture-manifest.md](../research/fixture-manifest.md) (`C03`) · [design-gate.md](./design-gate.md) (`G02` / `DEF-G02-03` / `DEF-G02-04`)
  - [THIRD_PARTY_LICENSES.md](../../packages/calendar-engine/THIRD_PARTY_LICENSES.md) · [manifest.json](../../apps/web/data/calendar/manifest.json) · [cultural-rules.json](../../apps/web/data/calendar/v2026.1/cultural-rules.json)

---

## 1. Tóm tắt Điều hành (Executive Summary)

1. **Public API & Factory `createCalendarEngine(snapshot, options?)` (`S03` §5.1 / `S11` §2.2):**
   - Triển khai hoàn chỉnh tại [engine.ts](../../packages/calendar-engine/src/engine.ts) và export qua [index.ts](../../packages/calendar-engine/src/index.ts), trả về `Result<Readonly<CalendarEngine>>` với đầy đủ 9 phương thức (`validateSolarDate`, `validateLunarDate`, `solarToLunar`, `lunarToSolar`, `getLunarMonthOptions`, `getDayInfo`, `getMonthGrid`, `getYearOverview`, `getHolidays`), `config`, và `rulesVersion`.
   - Validate chặt chẽ `RuleSnapshot` (từ chối `draft`/`retired`, malformed `supportedSolarRange`/`verifiedSolarRange`, mismatch `rulesVersion`) và `options.config`/`options.provider`/`options.holidayOptions`/`options.monthGridOptions` bằng `DATA_UNAVAILABLE`; bind nhất quán `config`, `snapshot`, `provider`, và `verifiedSolarRange` (kế thừa `snapshot.verifiedSolarRange` hoặc override qua `options.config`).
   - Đã rà soát public entrypoint [index.ts](../../packages/calendar-engine/src/index.ts): không rò rỉ các helper nội bộ từ `src/holidays/snapshot-context.ts` (`isValidSupportedSolarRange`, `resolveEffectiveCalendarConfig`, `resolvePublishedSnapshotWithConfig`).
2. **Độ chính xác & Property Tests (`1901–2100`, `73,049` ngày):**
   - **`17/17` test files, `310/310` tests PASS** (0 skipped, 0 failed) nhất quán 100% dưới cả 3 múi giờ container: `TZ=Asia/Ho_Chi_Minh`, `TZ=UTC`, và `TZ=America/Los_Angeles`.
   - Toàn bộ **8 fixture files (`249` cases)** của `C03` ([manifest.json](../../packages/calendar-engine/tests/fixtures/manifest.json)) đều toàn vẹn SHA-256 và pass 100%; các property tests vét cạn **73,049 ngày (`1901–2100`)** (`P1`–`P4`, song ánh `solarToLunar` ↔ `lunarToSolar`, đơn điệu, `2,474` điểm Sóc, `4,800` tiết khí) pass 100%.
3. **Coverage (`NFR-08` mục tiêu `≥ 95%`):**
   - Đạt **`99.70%` Statements (`3,420/3,430`)**, **`99.63%` Branches (`1,095/1,099`)**, **`100%` Functions (`140/140`)**, **`99.70%` Lines (`3,420/3,430`)** — vượt xa ngưỡng `95%` mà không cần waiver.
4. **Trạng thái Gate `C12` (`DEF-G02-03` & `DEF-G02-04`):**
   - Giữ nguyên hiện trạng dữ liệu nguồn trước quyết định của Chủ dự án: [manifest.json](../../apps/web/data/calendar/manifest.json) giữ `verifiedSolarRange: null` và [cultural-rules.json](../../apps/web/data/calendar/v2026.1/cultural-rules.json) giữ `enabled: false`, `availability: "unavailable"` cho cả 3 thành phần `FR-07` (`canChi`, `solarTerm`, `auspiciousHours`). Phần §6 bên dưới trình bày rõ đề xuất quyết định tại Exit Gate `C12`.

---

## 2. Kết quả Kiểm thử Độc lập, Fixtures & Property Tests

### 2.1 Tổng hợp theo Bộ Test (`vitest run` trong Docker)

| File Test | Số Tests | Nội dung Kiểm chứng Chính | Kết quả |
|---|---:|---|---|
| `tests/index.test.ts` | `4` | Export baseline (`ENGINE_PACKAGE_NAME`, `ENGINE_SCHEMA_VERSION`, `SUPPORTED_TIMEZONE`, `CULTURAL_DISCLAIMER_VI`) | `PASS` |
| `tests/unit/domain/errors.test.ts` | `5` | `Result<T>`, 5 mã `CalendarErrorCode`, bất biến `Object.freeze` | `PASS` |
| `tests/unit/domain/config.test.ts` | `9` | `DEFAULT_CALENDAR_CONFIG`, `createCalendarConfig`, kiểm tra múi giờ/range/`verifiedSolarRange` | `PASS` |
| `tests/unit/domain/validators.test.ts` | `17` | Shape validators, cấm `month = 13`, yêu cầu `isLeapMonth: boolean`, `CulturalInfo<T>` | `PASS` |
| `tests/unit/solar/gregorian.test.ts` | `19` | Năm nhuận thế kỷ (`1900`, `2000`, `2100`), 28/29/30/31 ngày, JDN, round-trip & đơn điệu **73,049 ngày (`1901–2100`)** | `PASS` |
| `tests/unit/fixtures/fixture-integrity.test.ts` | `32` | SHA-256 `8/8` file fixture `C03` (`249` cases), `0` placeholder, `0` `month = 13`, live verify 28 ca Nhóm A (`solar-boundary.json`) | `PASS` |
| `tests/unit/astronomy/astronomy-engine-provider.test.ts` | `9` | Độc lập `AstronomyProvider`, đếm chính xác **`2,474` điểm Sóc** trong `1901–2100 UTC+7` khớp oracle NASA | `PASS` |
| `tests/unit/lunar/solar-to-lunar.test.ts` | `17` | Nhóm B/C (`82` Sóc `23:00–23:59 UTC+7` lệch VN–TQ)/D (`34` Sóc `23:50–00:10 UTC+7` $\Delta T$)/E/F + đơn điệu **73,049 ngày** | `PASS` |
| `tests/unit/lunar/lunar-to-solar.test.ts` | `14` | Nhóm B/E (`2033–2034` nhuận tháng 11, 16 năm nhuận), `INVALID_LEAP_MONTH`, `INVALID_LUNAR_DAY`, song ánh **P1–P4 `73,049` ngày & `201` năm âm (`1900–2100`)** | `PASS` |
| `tests/unit/holidays/holidays.test.ts` | `26` | `v2026.1` (`26` rules + `9` overrides `9441/TB-BNV`), `monthly-observance`, `annotate-swap`, `leapMonthPolicy`, chặn `draft`/`retired` | `PASS` |
| `tests/unit/can-chi/can-chi.test.ts` | `49` | Can Chi Hệ A (`vn-canchi-tet-lunar-v1`), Ngũ Hổ Độn, tháng nhuận giữ Can Chi tháng chính, đối chiếu HKO `1901–2100`, `unavailable` mặc định | `PASS` |
| `tests/unit/solar-terms/solar-terms.test.ts` | `40` | 24 Tiết khí `UTC+7`, **`4,800` lần chuyển tiết (`1901–2100`)**, biên `23:00–00:05 UTC+7`, đối chiếu HKO `UTC+8`, `unavailable` mặc định | `PASS` |
| `tests/unit/culture/auspicious-hours.test.ts` | `25` | 12 Giờ Hoàng đạo/Hắc đạo `H1-civil-day` (`13` segments `[0..1440)` tách giờ Tý `00:00–01:00` & `23:00–24:00`), 6 cặp Địa Chi, `unavailable` mặc định | `PASS` |
| `tests/integration/day/day-info.test.ts` | `17` | `getDayInfo`, Nhóm G* (`fr07-unavailable.json`), cô lập từng domain `FR-07`, đồng bộ `rulesVersion` | `PASS` |
| `tests/integration/month/month-grid.test.ts` | `13` | `getMonthGrid` `7×6` (42 ô) & minimal 4–6 tuần, đủ offset `0..6`, biên `1901-01` & `2100-12` (`lunar: null`), Nhóm G (`grid-year-clock.json`) | `PASS` |
| `tests/integration/year/year-overview.test.ts` | `7` | `getYearOverview` 12 tháng, phân tách `majorHolidays`, spy xác nhận **0 N+1** (`getDayInfo`/FR-07 không bị gọi), Nhóm G (`grid-year-clock.json`) | `PASS` |
| `tests/integration/engine-audit.test.ts` | `7` | `createCalendarEngine` đủ 9 methods, error guards `DATA_UNAVAILABLE`, `verifiedSolarRange` inherit/override, public exports, license pin, perf baseline | `PASS` |
| **Tổng cộng** | **`310`** | **17 test files** | **`310/310 PASS`** |

### 2.2 Đối chiếu 8 Nhóm Fixture Độc lập `C03` (`249` cases) & Cổng `C07`–`C09`

- **8 nhóm fixture `C03` (`packages/calendar-engine/tests/fixtures/`):**
  1. `solar-boundary.json` (`28` cases): Gregorian validation, năm nhuận thế kỷ `1900`/`2000`/`2100`, `INVALID_DATE` trước `OUT_OF_SUPPORTED_RANGE`.
  2. `lunar-boundary.json` (`14` cases): Biên `1901-01-01` (`11/11/1900` âm) và `2100-12-31` (`01/12/2100` âm), từ chối ngày âm tràn biên (`1900-11-10`, `2100-12-02`).
  3. `lunar-vn-vs-cn.json` (`94` cases): Gồm **82** điểm Sóc trong cửa sổ `23:00–23:59 UTC+7` cùng các mốc lệch lịch sử Việt Nam–Trung Quốc (`Tết 1968`, `Tết 1985` `21/01/1985` vs `20/02/1985`, `Tết 2007` `17/02/2007` vs `18/02/2007`, `2030`, `2053`).
  4. `lunar-midnight-delta-t.json` (`34` cases): Điểm Sóc sát nửa đêm `23:50–00:10 UTC+7` nhạy cảm $\Delta T$ (`0` lệch ngày).
  5. `lunar-leap-months.json` (`53` cases): 16 năm nhuận gồm chu kỳ `2033–2034` nhuận tháng 11 (`22/12/2033`), `INVALID_LEAP_MONTH`, `INVALID_LUNAR_DAY`.
  6. `lunar-historical-tz.json` (`12` cases): Các mốc lịch sử múi giờ Việt Nam `1960–1975` theo quy ước hồi tố `UTC+7`.
  7. `grid-year-clock.json` (`10` cases): `MonthGrid` (4/5/6 tuần + ô biên), `YearOverview` (năm thường/nhuận/thế kỷ) và bất biến múi giờ `Asia/Ho_Chi_Minh`.
  8. `fr07-unavailable.json` (`4` cases): Hợp đồng `unavailable` cho `canChi`, `solarTerm`, `auspiciousHours` không làm hỏng `DATA-CORE`.
- **Kiểm chứng độc lập `C07`–`C09` (`FR-07`):**
  - `C07` (`canChi`): Pass 100% đối chiếu `200` năm `1901–2100` theo HKO & `22` mốc biên Can Chi Hệ A (`vn-canchi-tet-lunar-v1`).
  - `C08` (`solarTerm`): Pass `4,800/4,800` tên tiết khí `1901–2100` và đối chiếu chéo HKO `UTC+8` (`4,794/4,800` khớp ngày dân dụng sau quy đổi múi giờ, `6` ca cách nửa đêm VN $\ge 53$ phút được giải thích rõ tại `C08`).
  - `C09` (`auspiciousHours`): Pass 100% bất biến `13` segments `[0..1440)` liên tục (không chồng lấn, không khe hở) cho toàn bộ 12 Địa Chi ngày theo quy ước `H1-civil-day`.

---

## 3. Báo cáo Coverage Chi tiết (`@vitest/coverage-v8`)

Kết quả chạy thực tế lệnh `docker compose exec -T -e NODE_ENV=production app pnpm check`:

| Module / File | % Stmts | % Branch | % Funcs | % Lines | Dòng chưa phủ & Lý do |
|---|---:|---:|---:|---:|---|
| `src/engine.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| `src/index.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| `src/astronomy/astronomy-engine-provider.ts` | `98.13%` | `94.59%` | `100.00%` | `98.13%` | `205–206`, `250–251` (guard `SearchMoonPhase`/`SearchSunLongitude === null` ngoài vùng thực) |
| `src/can-chi/can-chi.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| `src/culture/auspicious-hours.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| `src/data/types.ts` & `index.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| `src/day/day-info.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| `src/domain/config.ts`, `errors.ts`, `validators.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | `types.ts` thuần TypeScript interface (`0` runtime lines) |
| `src/holidays/resolver.ts` & `snapshot-context.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| `src/lunar/lunar-structure.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| `src/lunar/lunar-to-solar.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| `src/lunar/solar-to-lunar.ts` | `92.77%` | `93.33%` | `100.00%` | `92.77%` | `84–89` (guard phòng thủ nếu `AstronomyProvider` giả trả cấu trúc Sóc gãy) |
| `src/month/month-grid.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| `src/solar/gregorian.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| `src/solar-terms/solar-terms.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| `src/year/year-overview.ts` | `100.00%` | `100.00%` | `100.00%` | `100.00%` | — |
| **Toàn package (`All files`)** | **`99.70%`** | **`99.63%`** | **`100.00%`** | **`99.70%`** | **Đạt vượt mức mục tiêu `≥ 95%` (`3,420/3,430` lines, `1,095/1,099` branches)** |

---

## 4. Performance Baseline Đo Thực tế (Docker Node.js Container)

Đo trực tiếp bằng `performance.now()` trong `tests/integration/engine-audit.test.ts` (sử dụng `createAstronomyEngineProvider()` riêng để tách riêng chi phí khởi tạo cache thiên văn lần đầu vs steady-state):

| Phép đo Batch | Số lần gọi | Lần chạy 1 (`NODE_ENV=production pnpm check` + V8 coverage) | Lần chạy 2 (`TZ=Asia/Ho_Chi_Minh`) | Lần chạy 3 (`TZ=UTC`) | Lần chạy 4 (`TZ=America/Los_Angeles`) | Trung bình mỗi thao tác (steady-state) |
|---|---:|---:|---:|---:|---:|---:|
| `solarToLunar` (cold 200 năm `1901–2100`) | `1,000` | `4,523.08 ms` | `1,076.75 ms` | `1,393.24 ms` | `1,410.34 ms` | `~1.1–4.5 ms` *(tính cả dựng 200 `SuiStructure`)* |
| `solarToLunar` (warm cache 200 năm) | `1,000` | `81.20 ms` | `52.95 ms` | `44.35 ms` | `64.85 ms` | **`~0.04–0.08 ms/call`** |
| `lunarToSolar` (warm cache 199 năm) | `1,000` | `79.98 ms` | `72.53 ms` | `69.92 ms` | `80.80 ms` | **`~0.07–0.08 ms/call`** |
| `getDayInfo` (mặc định `FR-07` `unavailable`) | `336` | `84.12 ms` | `68.93 ms` | `51.96 ms` | `83.65 ms` | **`~0.15–0.25 ms/day`** |
| `getDayInfo` (`FR-07` cả 3 domain `verified`) | `336` | `103.40 ms` | `69.22 ms` | `33.61 ms` | `49.58 ms` | **`~0.10–0.31 ms/day`** |
| `getMonthGrid` (12 tháng năm `2026`, `7×6`) | `12` | `13.72 ms` | `28.57 ms` | `23.80 ms` | `19.58 ms` | **`~1.1–2.4 ms/month`** |
| `getYearOverview` (10 năm `2021–2030`, `0` N+1) | `10` | `15.82 ms` | `16.50 ms` | `8.09 ms` | `9.01 ms` | **`~0.8–1.7 ms/year`** |

> **Nhận xét hiệu năng:** Sau khi cache `SuiStructure` được nạp cho năm mục tiêu, toàn bộ các truy vấn SSR/API (`getDayInfo`, `getMonthGrid`, `getYearOverview`, chuyển đổi hai chiều) chạy dưới **`2.5 ms`** trong Node.js container, không có điểm nghẽn thuật toán hay vòng lặp N+1. *(Chi phí cold run `~1.1–4.5 s` cho toàn bộ 200 năm `1901–2100` chỉ xảy ra một lần duy nhất trên mỗi `AstronomyProvider` instance; khi phục vụ năm hiện tại chỉ cần tối đa 2 chu kỳ Đông chí `~10–20 ms`.)*

---

## 5. Audit ESLint Boundaries, Strict Types, Licenses & Secrets

1. **TypeScript Strict & Pure Environment (`packages/calendar-engine/tsconfig.json`):**
   - `src/**/*.ts` biên dịch sạch với `strict: true`, `noUncheckedIndexedAccess: true`, `lib: ["ES2022"]`, `types: []` (`pnpm typecheck` exit `0`).
2. **ESLint Architecture Boundaries ([eslint.config.mjs](../../eslint.config.mjs)):**
   - Pass **100%** Boundary Rule 1 (`packages/calendar-engine/**` cấm `react`, `next/*`, `@prisma/*`, `mysql2`, `fs`, `http/https/net`, `process`, `@lich-viet/web`, `@/*`) và Boundary Rule 1 Runtime Purity (`src/**` cấm `window`, `document`, `fetch`, `process`, `Date.now()`, `new Date()`, `Date()`) (`pnpm lint` exit `0`).
3. **Audit License & Dependencies (`DEF-G02-01`):**
   - Runtime dependency duy nhất trong [packages/calendar-engine/package.json](../../packages/calendar-engine/package.json): `"astronomy-engine": "2.1.19"` (exact pin).
   - Xác minh trực tiếp trong `packages/calendar-engine/node_modules/astronomy-engine/package.json` và `pnpm-lock.yaml`: `name: "astronomy-engine"`, `version: "2.1.19"`, `license: "MIT"`, integrity `sha512-8yWKNf7UeNbH458h3sAJ6ZgAjE5jTXp/mNNRFoC20j2SHwZIjAQeEsBB2Q3uCFRaTCCJRv33K2XhkhZQMXoX6w==`.
   - Khớp 100% với [THIRD_PARTY_LICENSES.md](../../packages/calendar-engine/THIRD_PARTY_LICENSES.md) (có bản quyền gốc đầy đủ của Don Cross).
4. **Timezone Invariance & Clean Repo Guard:**
   - `TZ=Asia/Ho_Chi_Minh`, `TZ=UTC`, `TZ=America/Los_Angeles`: cả 3 lần chạy `310/310` tests đều PASS.
   - `pnpm calendar:validate`: `status: "ok"` (`v2026.1`, `4` sources, `26` holidayRules, `9` holidayOverrides, checksum `sha256:a7fefb2e...`).
   - `NODE_ENV=production pnpm check` (gồm `lint`, `format:check`, `typecheck`, `test:coverage`, `prisma generate`, `next build`): **exit `0`**.
   - `git ls-files -- '.env' '.env.*' ':!.env.example'`: rỗng (`0` secret tracked).

---

## 6. Đánh giá `source version / FR-07` & Đề xuất Quyết định tại Exit Gate `C12`

### 6.1 Hiện trạng Dữ liệu Nguồn `v2026.1` (Giữ nguyên Chờ Phê duyệt)
- [apps/web/data/calendar/manifest.json](../../apps/web/data/calendar/manifest.json) hiện vẫn giữ **`verifiedSolarRange: null`** (`supportedSolarRange: { minSolarYear: 1901, maxSolarYear: 2100 }`).
- [apps/web/data/calendar/v2026.1/cultural-rules.json](../../apps/web/data/calendar/v2026.1/cultural-rules.json) hiện vẫn giữ **`enabled: false`, `availability: "unavailable"`** cho cả 3 thành phần `canChi`, `solarTerm`, và `auspiciousHours`.

### 6.2 Đề xuất Quyết định Trình Chủ Dự án tại Exit Gate `C12` (`DEF-G02-03` & `DEF-G02-04`)

> Theo `AGENTS.md`, `ADR-006`, `ADR-008`, và `ADR-016`, các thay đổi trên `manifest.json` và `cultural-rules.json` **không được tự ý áp dụng** bởi Developer Agent mà phải được **Chủ dự án phê duyệt tường minh tại Exit Gate `C12` / `Q01` / `Q09`**:

1. **Quyết định 1 — Chốt `verifiedSolarRange` (`DEF-G02-03` / `ADR-006` Phương án A):**
   - **Đề xuất phê duyệt:** Cập nhật `verifiedSolarRange` thành **`{ "minSolarYear": 1901, "maxSolarYear": 2100 }`** trong [manifest.json](../../apps/web/data/calendar/manifest.json) (hoặc nâng version `v2026.2` khi đồng bộ DB `F03`).
   - **Cơ sở bằng chứng:** Đã pass 100% đối chiếu 3 lớp (`C03` 249 golden cases + 2,474 Sóc NASA + 73,049 ngày HKO + song ánh `P1`–`P4` `73,049/73,049` ngày).
2. **Quyết định 2 — Chính sách Bật/Tắt từng thành phần `FR-07` (`DEF-G02-04` / `ADR-008` / `ADR-016` Phương án A):**
   - **Phương án 2A (Khuyến nghị bật cả 3 thành phần `FR-07` sau `C07`–`C09`):**
     - `canChi`: bật `enabled: true`, `availability: "verified"`, `conventionId: "vn-canchi-tet-lunar-v1"`, gắn `sourceIds` đã publish (`src-le-thanh-lan`, `src-hoang-xuan-han` hoặc nguồn được Chủ dự án duyệt bổ sung vào `sources.json`).
     - `solarTerm`: bật `enabled: true`, `availability: "verified"`, `astronomyProviderId: "astronomy-engine-2.1.19"`, gắn `sourceIds` đã publish (`src-astronomy-engine`, `src-hko-solar-terms` hoặc nguồn thiên văn đã duyệt trong `sources.json`).
     - `auspiciousHours`: bật `enabled: true`, `availability: "verified"`, `midnightConvention: "H1-civil-day"`, kèm `CULTURAL_DISCLAIMER_VI`, gắn `sourceIds` đã publish trong `sources.json`.
   - **Phương án 2B (Thận trọng — Bật từng phần hoặc giữ `unavailable`):** Chỉ bật các domain Chủ dự án chấp thuận (ví dụ chỉ bật `canChi` & `solarTerm`, giữ `auspiciousHours` ở `unavailable`) — Engine đã chứng minh cô lập hoàn toàn từng thành phần trong `getDayInfo`.
   - **Lưu ý triển khai sau khi Chủ dự án duyệt:** Nếu bật bất kỳ thành phần `FR-07` nào hoặc cập nhật `verifiedSolarRange`, cần cập nhật `sources.json` / `cultural-rules.json` / `manifest.json` + SHA-256 + `make calendar-validate` + re-import MySQL (`make calendar-import` / `make test-db`) ở bước thực hiện quyết định Gate (hoặc `W02`/`Q01`).
