# Báo cáo Kiểm toán QA Độc lập Calendar Engine & Data Provenance (`Q01`) — Lịch Việt

- **Task ID:** `Q01` — QA độc lập Calendar Engine và provenance *(Phase Q — Quality Assurance & UAT Preparation)*
- **Ngày lập:** `2026-12-23`
- **Trạng thái:** **`IN_REVIEW` (Báo cáo kiểm định độc lập từ Developer/QA Agent; chờ Reviewer Agent nghiệm thu và Chủ dự án xác nhận tại Gate `Q01`/`Q09`)**
- **Đối tượng kiểm định:**
  - Package lõi: `@lich-viet/calendar-engine` (`version: 0.1.0`, `ENGINE_SCHEMA_VERSION: 1.0.0`, `packages/calendar-engine/`)
  - Bộ dữ liệu nguồn kiểm duyệt: `apps/web/data/calendar/` (`manifest.json`, `v2026.1/*`, `v2026.2/*`, 5 JSON Schema Draft 2020-12) & MySQL 8.4 + Prisma 7 (`T-DB-01`..`T-DB-07`)
  - Bộ regression fixtures Q01 mới: [qa-regression-q01.json](../../../packages/calendar-engine/tests/fixtures/qa-regression-q01.json) (`SHA-256: 4257c2cf529529c299adcebe454bf0ba1d15ef633700bb222080b391b76131c0`, `32` ca)
  - Bộ kiểm định mới: [qa-provenance-audit.test.ts](../../../packages/calendar-engine/tests/integration/qa-provenance-audit.test.ts) (`26` tests) & [qa-provenance-runtime.test.ts](../../../apps/web/tests/qa-provenance-runtime.test.ts) (`2` tests)
- **Tài liệu tham chiếu gốc:**
  - [MASTER_DESIGN.md](../../MASTER_DESIGN.md) (v1.2, §5, §15) · [03-calendar-rules.md](../../03-calendar-rules.md) (`S02`) · [04-testing-and-release.md](../../04-testing-and-release.md) & [test/traceability.md](../traceability.md) (`G01`)
  - [fixture-manifest.md](../../research/fixture-manifest.md) (`C03`) · [engine-review.md](../../reviews/engine-review.md) (`C12`) · [decision-log.md](../../project/decision-log.md) (§9 `C12` Approved `2026-12-21`)
  - [THIRD_PARTY_LICENSES.md](../../../packages/calendar-engine/THIRD_PARTY_LICENSES.md) · [eslint.config.mjs](../../../eslint.config.mjs)

---

## 1. Phạm vi Kiểm định & Nguyên tắc Chống Thiên lệch Oracle (`No Self-Oracle`)

1. **Nguyên tắc kiểm toán độc lập:**
   - Tuyệt đối **không** dùng output của `packages/calendar-engine` để sinh giá trị `expected` làm oracle.
   - Toàn bộ `32` ca trong [qa-regression-q01.json](../../../packages/calendar-engine/tests/fixtures/qa-regression-q01.json) đều trích dẫn tường minh từ các nguồn độc lập đã kiểm chứng (`src-gregorian-iso`, `src-nasa-phases`, `src-hko-calendar`, `src-hko-solar-terms`, `src-astronomy-engine`, `src-hoang-xuan-han`, `src-le-thanh-lan`, `src-vn-laws-tz`, `src-vn-labor-code-2019`, `src-vn-historical-labor-laws`, `src-vn-gov-announcements`, `src-vn-editorial-commemorations`, `src-truyen-thong-hoang-dao`) lấy từ dữ liệu `C03` / `S01`–`S05` / `C07`–`C09` / `v2026.2`.
   - Tệp [qa-regression-q01.json](../../../packages/calendar-engine/tests/fixtures/qa-regression-q01.json) được tách biệt hoàn toàn khỏi [packages/calendar-engine/tests/fixtures/manifest.json](../../../packages/calendar-engine/tests/fixtures/manifest.json) để **bảo toàn nguyên vẹn `8/8` checksum SHA-256 của bộ `C03` (`249` cases)**.
2. **Toàn bộ chuỗi thực thi kiểm chứng (Docker-first):**
   - Chạy trong container `app` (`node:22-alpine`, `pnpm@10.11.0`) kết nối `mysql:8.4` (`TZ=UTC`, `utf8mb4_0900_ai_ci`):
     - `pnpm calendar:validate`
     - `NODE_ENV=production pnpm check` (`eslint .`, `prettier --check .`, `pnpm -r typecheck`, `pnpm -r test:coverage`, `prisma generate && NODE_ENV=production next build`)
     - `pnpm --filter @lich-viet/web test:db` (`T-DB-01`..`T-DB-07`)
     - `pnpm --filter @lich-viet/calendar-engine test` dưới cả 3 múi giờ `TZ=UTC`, `TZ=Asia/Ho_Chi_Minh`, `TZ=America/Los_Angeles`.

---

## 2. Kiểm toán Nguồn Độc lập, License & Dependency Pinning

### 2.1 Audit Dependency & License (`packages/calendar-engine`)

| Hạng mục | Kết quả Kiểm toán Thực tế | Đối chiếu Chuẩn | Trạng thái |
|---|---|---|---|
| **Runtime dependency duy nhất** | `"astronomy-engine": "2.1.19"` (exact pin trong [packages/calendar-engine/package.json](../../../packages/calendar-engine/package.json)) | `ADR-007` (`4B`) & `DEF-G02-01` | **`Đạt`** |
| **Lockfile & Integrity** | `pnpm-lock.yaml` khóa `astronomy-engine@2.1.19` với integrity `sha512-8yWKNf7UeNbH458h3sAJ6ZgAjE5jTXp/mNNRFoC20j2SHwZIjAQeEsBB2Q3uCFRaTCCJRv33K2XhkhZQMXoX6w==` | Khớp 100% `package.json` | **`Đạt`** |
| **Installed package & License** | `packages/calendar-engine/node_modules/astronomy-engine/package.json`: `"name": "astronomy-engine"`, `"version": "2.1.19"`, `"license": "MIT"` | Khớp [THIRD_PARTY_LICENSES.md](../../../packages/calendar-engine/THIRD_PARTY_LICENSES.md) (bản quyền gốc Don Cross 2019–2023) | **`Đạt`** |
| **`pnpm licenses list --prod --long`** | Gặp `ERR_PNPM_MISSING_PACKAGE_INDEX_FILE` cho `@prisma/adapter-mariadb@7.10.1` trong `/workspace/.pnpm-store/v10` (store container offline); `packages/calendar-engine` chỉ có 1 runtime dep là `astronomy-engine@2.1.19` (`MIT`) đã xác minh trực tiếp qua lockfile + `node_modules` | Đã ghi nhận tại mục Observation §7 (không có rủi ro license) | **`Đạt (có Observation)`** |
| **Cô lập `astronomy-engine`** | Chỉ import trong `packages/calendar-engine/src/astronomy/` sau cổng `AstronomyProvider` | `ADR-007` & `04-testing-and-release.md` §2.1 | **`Đạt`** |

### 2.2 Audit Danh mục Nguồn Dữ liệu Độc lập

- **Bộ `C03` ([manifest.json](../../../packages/calendar-engine/tests/fixtures/manifest.json), `7` nguồn):** `src-gregorian-iso`, `src-nasa-phases`, `src-hko-calendar`, `src-hoang-xuan-han`, `src-le-thanh-lan`, `src-vn-laws-tz`, `src-vn-bnv-2026-9441` — tất cả có `title`, `license`, `accessedAt` hợp lệ, không bịa nguồn, không còn `pending-verification` hay `TBD_AT_C03`.
- **Bộ `v2026.1` (`4` nguồn `published`):** `src-vn-bnv-2026-9441`, `src-vn-editorial-commemorations`, `src-vn-historical-labor-laws`, `src-vn-labor-code-2019`.
- **Bộ `v2026.2` (`10` nguồn `published`):** Bổ sung `6` nguồn đã duyệt tại Exit Gate `C12`: `src-astronomy-engine`, `src-hko-solar-terms`, `src-hoang-xuan-han`, `src-le-thanh-lan`, `src-truyen-thong-hoang-dao`, `src-vn-laws-tz`.
- **Bộ `qa-regression-q01.json` (`13` nguồn):** Bảo toàn đầy đủ các nguồn trên và bổ sung `src-vn-gov-announcements` (liên kết `9441/TB-BNV`, tương ứng `src-vn-bnv-2026-9441` trên `v2026.2`).

---

## 3. Kiểm toán Kiến trúc, TypeScript Strict & ESLint Boundary Rule 1

| Kiểm tra | Cơ chế Xác minh Thực tế | Kết quả |
|---|---|---|
| **Pure ES2022 Target (`packages/calendar-engine/tsconfig.json`)** | `extends: "../../tsconfig.base.json"` (`strict: true`, `noUncheckedIndexedAccess: true`), `lib: ["ES2022"]`, `types: []` | **`PASS`** (`tsc --noEmit` & `tsc -p tsconfig.test.json --noEmit` exit `0`) |
| **ESLint Boundary Rule 1 (`packages/calendar-engine/**`)** | Cấm import `react`, `react-dom`, `next`/`next/*`, `prisma`/`@prisma/*`, `mysql2`/`mariadb`, `fs`/`node:fs`, `http`/`https`/`net`/`tls`/`dns`/`child_process`/`os`/`process`, `@lich-viet/web`, `apps/web/**`, `@/*` | **`PASS`** (`pnpm lint` / `eslint .` exit `0`, `0` violations) |
| **Boundary Rule 1 Runtime Purity (`packages/calendar-engine/src/**`)** | Cấm globals `window`, `document`, `navigator`, `localStorage`, `sessionStorage`, `fetch`, `process` cùng `Date.now()`, `new Date()`, `Date()`, `process.*` | **`PASS`** (`0` violations) |
| **Global Security Syntax (`GLOBAL_RESTRICTED_SYNTAX`)** | Cấm `NEXT_PUBLIC_*` chứa secret/credential và cấm `$queryRawUnsafe` / `$executeRawUnsafe` | **`PASS`** (`0` violations) |
| **Zero Tracked Secrets & Zero Host `.pnpm-store`** | `git ls-files -- '.env' '.env.*' ':!.env.example'` trả rỗng; không có `.pnpm-store` trên host | **`PASS`** |

---

## 4. Kiểm toán Provenance Dữ liệu (`v2026.1` vs `v2026.2` & Runtime Cross-Check)

Kiểm toán trực tiếp qua `pnpm calendar:validate`, [qa-provenance-audit.test.ts](../../../packages/calendar-engine/tests/integration/qa-provenance-audit.test.ts), và [qa-provenance-runtime.test.ts](../../../apps/web/tests/qa-provenance-runtime.test.ts):

| Phiên bản | Trạng thái & Checksum (`apps/web/data/calendar/manifest.json`) | `supportedSolarRange` / `verifiedSolarRange` | `sources` (`published`) | `holidayRules` / `holidayOverrides` | Cấu hình `FR-07` (`cultural-rules.json`) | Dangling `sourceIds` / `draft` lọt runtime |
|---|---|---|---|---|---|---|
| **`v2026.1`** | `published` · `sha256:a7fefb2e88bb734dba9c760112beb6a9ee7b4b155c5742d3257b41e901e10da8` | `1901–2100` / **`null`** | `4` (`0` non-published) | `26` rules / `9` overrides (`2026`) | `canChi: false/unavailable`, `solarTerm: false/unavailable`, `auspiciousHours: false/unavailable` | **`0`** (`DATA-CORE` giữ `ok: true`) |
| **`v2026.2`** *(active)* | `published` · `sha256:afa34a1d311008afec03d0d151516d6f9e7b98aef5286dd8f6f80bfb077e3241` | `1901–2100` / **`1901–2100`** | `10` (`0` non-published) | `26` rules / `9` overrides (`2026`) | `canChi: true/verified` (`vn-canchi-tet-lunar-v1`), `solarTerm: true/verified` (`astronomy-engine-2.1.19`), `auspiciousHours: true/verified` (`H1-civil-day` + `CULTURAL_DISCLAIMER_VI`) | **`0`** (cross-check `FileRuleRepository` ↔ `createCalendarEngine` trên mọi mốc trọng tâm) |

- **Kiểm chứng chéo `FileRuleRepository` ↔ `PrismaMySqlRuleRepository` (`T-DB-03` / `T-DB-05`):**
  - Toàn bộ `RuleSnapshot` (`v2026.2`), `getSnapshotByVersion("v2026.2")`, và `listPublishedVersions()` khớp **deep-equality 100%** giữa nguồn file JSON `apps/web/data/calendar/` và MySQL 8.4 thật.

---

## 5. Bảng Đối chiếu Expected vs Actual Toàn diện

### 5.1 Tổng hợp Bộ Test `@lich-viet/calendar-engine` (`18/18` files, `336/336` tests PASS)

| Nhóm Test (`traceability.md` / `C01`–`C12` + `Q01`) | File Kiểm thử | Số Cases / Tests | Expected vs Actual | Kết quả |
|---|---|---|---|---|
| **Public Exports & Baseline** | `tests/index.test.ts` | `4` tests | Package name, schema `1.0.0`, `Asia/Ho_Chi_Minh`, `CULTURAL_DISCLAIMER_VI` khớp 100% | **`PASS (4/4)`** |
| **`UT-DOM-*` (Domain, Config, Errors, Validators)** | `tests/unit/domain/{config,errors,validators}.test.ts` | `31` tests (`9+5+17`) | Bất biến `Object.freeze`, 5 error codes, cấm `month=13`, ưu tiên `INVALID_DATE` trước `OUT_OF_SUPPORTED_RANGE` | **`PASS (31/31)`** |
| **`UT-SOL-*` (Gregorian Arithmetic & Century Leap)** | `tests/unit/solar/gregorian.test.ts` | `19` tests | `1900`/`2100` không nhuận, `2000`/`2024` nhuận, `31/02` reject, JDN round-trip & đơn điệu `73,049` ngày (`1901–2100`) | **`PASS (19/19)`** |
| **`C03` Integrity & Group A (`249` cases / `8` files)** | `tests/unit/fixtures/fixture-integrity.test.ts` | `32` tests | SHA-256 `8/8` file khớp 100%, `0` placeholder, `0` `month=13`, `28` ca Group A `solar-boundary.json` pass 100% | **`PASS (32/32)`** |
| **Astronomy Provider (`UT + 7h`)** | `tests/unit/astronomy/astronomy-engine-provider.test.ts` | `9` tests | Đếm chính xác `2,474` điểm Sóc `1901–2100 UTC+7` khớp NASA `C03` | **`PASS (9/9)`** |
| **`UT-LUN-*` & `PROP-ENG-P1..P4` (`73,049` ngày)** | `tests/unit/lunar/{solar-to-lunar,lunar-to-solar}.test.ts` | `31` tests (`17+14`) | Nhóm B/C (`82` Sóc VN–TQ `23:00–23:59 UTC+7` + `1968`/`1985`/`2007`/`2030`/`2053`), Nhóm D (`34` Sóc $\Delta T$ `23:50–00:10 UTC+7`), Nhóm E (`2033–2034` nhuận T11, `16` năm nhuận), Nhóm F (`1967`/`1968`/`1975`), song ánh `P1`–`P4` `73,049/73,049` ngày & `201` năm âm (`1900–2100`) | **`PASS (31/31)`** |
| **`UT-HOL-*` (`C06` Holidays & Overrides)** | `tests/unit/holidays/holidays.test.ts` | `26` tests | `26` rules + `9` overrides `9441/TB-BNV`, Giỗ Tổ `< 2007` vs `>= 2007`, `2026-08-22` `annotate-swap` `isOfficialDayOff: false`, `monthly-observance`, `regular-only` vs `both`, chặn `draft`/`retired` | **`PASS (26/26)`** |
| **`UT-CULT-01..07` (`C07` Can Chi Hệ A)** | `tests/unit/can-chi/can-chi.test.ts` | `49` tests | `vn-canchi-tet-lunar-v1`, đối chiếu HKO `200` năm (`1901–2100`), JDN `2000-01-01`, Ngũ Hổ Độn, tháng nhuận giữ Can Chi tháng chính, `unavailable` mặc định | **`PASS (49/49)`** |
| **`UT-CULT-01..07` (`C08` 24 Tiết khí `UTC+7`)** | `tests/unit/solar-terms/solar-terms.test.ts` | `40` tests | `4,800/4,800` tiết khí (`1901–2100`), đối chiếu HKO `T1901e`/`T2000e`/`T2024e`/`T2026e`/`T2100e`, biên `23:00–00:05 UTC+7`, `unavailable` mặc định | **`PASS (40/40)`** |
| **`UT-CULT-01..07` (`C09` 12 Giờ Hoàng đạo `H1`)** | `tests/unit/culture/auspicious-hours.test.ts` | `25` tests | `H1-civil-day` `13` segments `[0, 1440)` không overlap/gap trên đủ `12` Địa Chi ngày, tách Tý `00:00–01:00` & `23:00–24:00`, `720` phút tốt / `720` phút khác, `unavailable` mặc định | **`PASS (25/25)`** |
| **`UT-AGG-01` & `FR-07` Isolation (`C10`)** | `tests/integration/day/day-info.test.ts` | `17` tests | `getDayInfo`, Nhóm G* `fr07-unavailable.json`, cô lập từng domain `FR-07`, đồng bộ `rulesVersion` | **`PASS (17/17)`** |
| **`UT-AGG-02..03` & `PROP-ENG-P5` (`C11`)** | `tests/integration/{month/month-grid,year/year-overview}.test.ts` | `20` tests (`13+7`) | Nhóm G `grid-year-clock.json`, lưới Thứ Hai `7` cột (`42` ô & minimal 4–6 tuần), ô biên `1901-01`/`2100-12` (`lunar: null`, `isBoundaryDisabled: true`), `YearOverview` `0` N+1 | **`PASS (20/20)`** |
| **`C12` Public Engine Factory & Audit** | `tests/integration/engine-audit.test.ts` | `7` tests | `createCalendarEngine` đủ 9 methods, `verifiedSolarRange`, guard `DATA_UNAVAILABLE`, zero leak helper nội bộ, perf baseline | **`PASS (7/7)`** |
| **`Q01` Independent Regression & Provenance** | `tests/integration/qa-provenance-audit.test.ts` | `26` tests | Kiểm chứng `32` ca `qa-regression-q01.json` (VN vs TQ, `2033-11` nhuận, thế kỷ/biên, Giỗ Tổ `2006` vs `2007+`, `9441/TB-BNV`, `2030` zero-guess, `draft`/`retired`, `v2026.1` vs `v2026.2`, `0` dangling `sourceIds`) | **`PASS (26/26)`** |
| **Tổng `@lich-viet/calendar-engine`** | **18 test files** | **`336` tests** | **100% khớp Expected (0 failed, 0 skipped)** | **`PASS (336/336)`** |

### 5.2 Coverage `@lich-viet/calendar-engine` (`@vitest/coverage-v8`, Mục tiêu `NFR-08 >= 95%`)

| Chỉ số Coverage | Thực tế Đo được | Mục tiêu `NFR-08` | Đánh giá |
|---|---:|---:|---|
| **Statements** | **`99.70%`** | `>= 95%` | **Đạt vượt ngưỡng** |
| **Branches** | **`99.63%`** | `>= 95%` | **Đạt vượt ngưỡng** |
| **Functions** | **`100.00%`** | `>= 95%` | **Đạt tuyệt đối** |
| **Lines** | **`99.70%`** | `>= 95%` | **Đạt vượt ngưỡng** |

### 5.3 Kiểm định Database & Runtime Cross-Check (`T-DB-01`–`T-DB-07` & `@lich-viet/web`)

| Bộ Kiểm thử | File & Môi trường | Số Tests | Expected vs Actual | Kết quả |
|---|---|---|---|---|
| **`T-DB-01`..`T-DB-07`** | `apps/web/tests/db-repository.integration.test.ts` (MySQL 8.4 thật) | `7` tests | Đúng `7` bảng `P0` (`0` bảng `P1`/`P2`), `TZ=+00:00`, `utf8mb4_0900_ai_ci`, MySQL `CHECK` `3819` (`month=13`, `lunar day=31`, `commemoration+day_off`, `annotate-swap+day_off`, `singleton=2`), idempotent import `v2026.2` & block tamper, parity 100% `FileRuleRepository` ↔ `PrismaMySqlRuleRepository`, draft isolation & atomic publish/rollback, `RULE_REPO_MODE=file`, `lichviet_ro` `1142` write denied & error sanitization, backup/restore drill `lich_viet_restore_test` | **`PASS (7/7)`** |
| **`Q01` Runtime Provenance Cross-Check** | `apps/web/tests/qa-provenance-runtime.test.ts` | `2` tests | Xác minh `apps/web/data/calendar` (`v2026.1` & `v2026.2`) qua `FileRuleRepository` + `createCalendarEngine`: `0` dangling `sourceIds`, `0` non-published sources, parity runtime trên `1968-01-29`, `1985-01-21`, `2007-02-17`, `2026-02-17`, `2026-03-20`, `2033-12-22`, Giỗ Tổ `2006` vs `2007+`, `9441/TB-BNV`, `v2026.1` `unavailable` | **`PASS (2/2)`** |
| **Toàn bộ Unit/Integration `@lich-viet/web`** | `20` test files trong `apps/web/tests/` | `224` tests | Bao gồm `calendar-service`, `calendar-validator`, `clock-route-parser`, `security-resilience`, `seo-caching`, `healthz`, `home/day/month/year/converter/holidays/support` | **`PASS (224/224)`** |

### 5.4 Chi tiết Đối chiếu Các Ca Trọng tâm trong `qa-regression-q01.json` (`32/32` ca PASS)

| Nhóm Ca (`qa-regression-q01.json`) | Ca Tiêu biểu | Expected (Nguồn Độc lập) | Actual (`createCalendarEngine`) | Nguồn (`sourceIds`) |
|---|---|---|---|---|
| **1. VN vs TQ** (`6` ca) | `1968-01-29` / `1968-01-30` / `1985-01-21` / `2007-02-17` | `1968-01-29` = `1/1/1968` VN (`1968-01-30` = `2/1/1968` VN vs `1/1` TQ); `1985-01-21` = `1/1/1985` VN (`1985-02-20` TQ); `2007-02-17` = `1/1/2007` VN (`2007-02-18` TQ) | Khớp 100% cả 2 chiều `solarToLunar` & `lunarToSolar` | `src-nasa-phases`, `src-hko-calendar`, `src-le-thanh-lan`, `src-hoang-xuan-han`, `src-vn-laws-tz` |
| **2. Tháng nhuận** (`7` ca) | `2033-12-22`, `2034-01-19`, `30/11N/2033`, `month=13`, `2026-06N`, `1984-10N` | `2033-12-22` = `01/11 nhuận/2033` (`isLeapMonth: true`), `2034-01-19` = `29/11 nhuận/2033`, `30/11N/2033` → `INVALID_LUNAR_DAY`, `month=13` → `INVALID_DATE`, `2026-06N` & `1984-10N` → `INVALID_LEAP_MONTH` | Khớp 100% | `src-nasa-phases`, `src-hko-calendar`, `src-hoang-xuan-han`, `src-le-thanh-lan` |
| **3. Biên & Năm nhuận Thế kỷ** (`8` ca) | `1900-02-29`, `2000-02-29`, `2100-02-29`, `2026-02-31`, `1901-01-01`, `1900-11-10`, `2100-12-31`, `2100-12-02` | `1900`/`2100-02-29` & `2026-02-31` → `INVALID_DATE`; `2000-02-29` valid; `1901-01-01` (`1900-11-11` âm, `prev` OOR, ô `1900-12-31` `isBoundaryDisabled: true`); `1900-11-10` âm → `OUT_OF_SUPPORTED_RANGE`; `2100-12-31` (`2100-12-01` âm, `next` OOR, ô `2101-01-01` `isBoundaryDisabled: true`); `2100-12-02` âm → `OUT_OF_SUPPORTED_RANGE` | Khớp 100% | `src-gregorian-iso`, `src-nasa-phases`, `src-hko-calendar`, `src-le-thanh-lan` |
| **4. Holidays & Overrides `v2026.2`** (`7` ca) | Giỗ Tổ `2006` vs `2007+`, Tết `2026`, `2026-08-22`, `2030`, `draft`/`retired` | `2006` không có `vn-gio-to-hung-vuong` (`isOfficialDayOff: false` tại `10/3` âm); `2007-04-26` & `2026-04-26` `isOfficialDayOff: true`; Tết `2026` 5 ngày `16..20/02` (`Thông báo 9441/TB-BNV`); `2026-08-22` `annotate-swap` `isOfficialDayOff: false`; `2030` `hasOfficialOverridesForYear: false` & `0` guessed announcements; `0` `draft`/`retired` | Khớp 100% | `src-vn-labor-code-2019`, `src-vn-historical-labor-laws`, `src-vn-gov-announcements`, `src-vn-editorial-commemorations`, `src-hko-calendar` |
| **5. `FR-07` Provenance** (`4` ca) | `v2026.1` (`2026-02-17`) vs `v2026.2` (`2026-02-17`, `2026-03-20`, `2000-01-01`) | `v2026.1`: `DATA-CORE` `ok: true`, 3 phần `FR-07` `unavailable`; `v2026.2`: Can Chi Hệ A (`2026-02-17` `Bính Ngọ`/`Canh Dần`/`Nhâm Tuất`; `2026-03-20` `Bính Ngọ`/`Tân Mão`/`Quý Tỵ`; `2000-01-01` `Kỷ Mão`/`Bính Tý`/`Mậu Ngọ`), Tiết khí (`Lập xuân`, `Xuân phân` `2026-03-20T21:45:36+07:00`, `Đông chí`), `13` segments `H1` `[0, 1440)` `0` overlap/gap, disclaimer chuẩn, `0` dangling `sourceIds` | Khớp 100% | `src-astronomy-engine`, `src-hko-solar-terms`, `src-le-thanh-lan`, `src-hoang-xuan-han`, `src-truyen-thong-hoang-dao`, `src-vn-laws-tz` |

---

## 6. Bất biến Múi giờ & Kiểm tra Hiệu năng trong Docker

- **Timezone Invariance (`@lich-viet/calendar-engine test`):**
  - `TZ=UTC`: **`18/18` files, `336/336` tests PASS**
  - `TZ=Asia/Ho_Chi_Minh`: **`18/18` files, `336/336` tests PASS**
  - `TZ=America/Los_Angeles`: **`18/18` files, `336/336` tests PASS**
- **Performance Baseline (`engine-audit.test.ts` trong lần chạy `NODE_ENV=production pnpm check`):**
  - `solarToLunar` cold `200` năm (`1,000` calls): `3,467.94 ms`
  - `solarToLunar` warm (`1,000` calls): `37.59 ms` (`~0.038 ms/call`)
  - `lunarToSolar` warm (`1,000` calls): `49.98 ms` (`~0.050 ms/call`)
  - `getDayInfo` default `unavailable` (`336` calls): `35.16 ms` (`~0.105 ms/day`)
  - `getDayInfo` `FR-07 verified` (`336` calls): `46.81 ms` (`~0.139 ms/day`)
  - `getMonthGrid` (`12` tháng `2026`): `6.44 ms` (`~0.54 ms/month`)
  - `getYearOverview` (`10` năm `2021–2030`, `0` N+1): `7.19 ms` (`~0.72 ms/year`)

---

## 7. Bảng Defects & Observations

### 7.1 Defects (`Blocker` / `High` / `Medium`)

| Defect ID | Mức độ | Mô tả | Trạng thái |
|---|---|---|---|
| — | **`0 Blocker / 0 High (Critical) / 0 Medium (Major)`** | Không phát hiện bất kỳ lỗi sai lệch ngày âm/dương, tháng nhuận, biên thế kỷ, ngày lễ/override, provenance hay rò rỉ boundary nào trong toàn bộ phạm vi `1901–2100` và bộ dữ liệu `v2026.1` / `v2026.2`. | **Không có defect mở** |

### 7.2 Observations Nhỏ (Minor / Informational — Không chặn release)

| Obs ID | Nội dung Ghi nhận Thực tế | Tác động & Hướng theo dõi |
|---|---|---|
| **`OBS-Q01-01`** | Lệnh `pnpm licenses list --prod --long` trong container `app` báo `ERR_PNPM_MISSING_PACKAGE_INDEX_FILE` cho `@prisma/adapter-mariadb@7.10.1` trong volume store `/workspace/.pnpm-store/v10` (chưa có file index metadata trong store cục bộ). | Không ảnh hưởng runtime hay `@lich-viet/calendar-engine`; đã xác minh trực tiếp dependency duy nhất của Engine (`astronomy-engine@2.1.19`, `MIT`) qua `package.json`, `pnpm-lock.yaml`, `node_modules/astronomy-engine/package.json` và `THIRD_PARTY_LICENSES.md`. Có thể chạy `pnpm licenses list` sau một lần `make install` có mạng ở bước CI/release (`Q08`/`R02`). |
| **`OBS-Q01-02`** | Trong `qa-regression-q01.json`, thông báo nghỉ lễ `9441/TB-BNV` được định danh là `src-vn-gov-announcements` theo đặc tả QA, tương ứng trực tiếp với khóa `src-vn-bnv-2026-9441` trong `apps/web/data/calendar/v2026.2/sources.json` (đã ánh xạ rõ bằng trường `v2026SourceKey` và kiểm chứng 0 dangling `sourceId` trên dữ liệu thật tại `qa-provenance-runtime.test.ts`). | Chỉ là quy ước đặt tên giữa fixture QA và dataset cụ thể `2026`; không gây lỗi mapping. |
| **`OBS-Q01-03`** | Cảnh báo static analysis khi chạy `next build` đối với `path.join` động trong `apps/web/src/server/db/calendar-data-validator.ts` (đã có từ Phase F/W, không thuộc Calendar Engine). | Không phải lỗi build (`next build` exit `0`); theo dõi tối ưu tracing nếu cần ở `Q07`/`R02`. |

---

## 8. Kết luận Kiến nghị (`Q01` Gate)

- Toàn bộ tiêu chí nghiệm thu của **Task `Q01`** đã được đáp ứng đầy đủ với bằng chứng thực tế trong Docker (`100%` verified fixtures `C03` + `C06`–`C09` + `qa-regression-q01.json` pass, không dùng engine làm oracle, `0` lỗi `Blocker`/`High`/`Medium`, `0` dangling `sourceId`, `99.70%` line / `99.63%` branch coverage, bất biến hoàn toàn dưới `UTC`, `Asia/Ho_Chi_Minh`, `America/Los_Angeles`).
- Trình **Reviewer Agent** kiểm định độc lập và **Chủ dự án** xem xét tại Gate `Q01`/`Q09`.
