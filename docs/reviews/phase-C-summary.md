# Báo cáo Tổng hợp Phase C — Calendar Engine (`C01`–`C12`)

- **Ngày lập:** `2026-12-21`
- **Mục tiêu Phase C:** Phát triển và xác minh độc lập toàn bộ lõi lịch Dương/Âm Việt Nam (`1901–2100`, hồi tố `UTC+7`), ngày lễ/override theo phiên bản (`DATA-REF`), 3 thành phần văn hóa tham khảo (`FR-07`: Can Chi, Tiết khí, 12 Giờ Hoàng đạo/Hắc đạo), aggregate (`DayInfo`, `MonthGrid`, `YearOverview`), và `createCalendarEngine` thuần ES2022 (`lib: ["ES2022"], types: []`).
- **Trạng thái Phase C:** **`DONE` (`12/12` task `C01`–`C12` đã hoàn tất, toàn bộ đều đạt kiểm định độc lập `APPROVED` từ Reviewer Agent và Exit Gate `C12` đã được Chủ dự án phê duyệt ngày `2026-12-21`; đã phát hành `v2026.2` trên MySQL & file nguồn, mở khóa Phase W: `W01`–`W15`).**

---

## 1. Tổng hợp Tiến độ 12 Task trong Phase C

| Task ID | Tiêu đề | Trạng thái | Reviewer Agent Độc lập | Đầu ra Chính |
|---|---|---|---|---|
| `C01` | Implement domain types, config và errors | **`DONE`** | `626b60df` (`APPROVED` vòng 1/3) | `packages/calendar-engine/src/domain/`, [THIRD_PARTY_LICENSES.md](../../packages/calendar-engine/THIRD_PARTY_LICENSES.md) |
| `C02` | Implement Gregorian date arithmetic | **`DONE`** | `235f591d` (`APPROVED` vòng 1/3) | `packages/calendar-engine/src/solar/`, `gregorian.test.ts` |
| `C03` | Xây dựng bộ fixture độc lập đã xác minh | **`DONE`** | `8b5ff70f` (`APPROVED` vòng 1/3) | `packages/calendar-engine/tests/fixtures/` (`8` files, `249` cases), [fixture-manifest.md](../research/fixture-manifest.md) |
| `C04` | Implement chuyển dương sang âm | **`DONE`** | `55573e30` (`APPROVED` vòng 1/3) | `packages/calendar-engine/src/astronomy/`, `src/lunar/solar-to-lunar.ts` |
| `C05` | Implement chuyển âm sang dương và month options | **`DONE`** | `f5361495` (`APPROVED` vòng 1/3) | `packages/calendar-engine/src/lunar/lunar-to-solar.ts`, `lunar-to-solar.test.ts` |
| `C06` | Implement holidays và versioned content rules | **`DONE`** | `68cc3ceb` (`APPROVED` vòng 2/3) | `packages/calendar-engine/src/holidays/`, `holidays.test.ts` |
| `C07` | Implement Can Chi đã duyệt (`FR-07`) | **`DONE`** | `fc389d7f` (`APPROVED` vòng 1/3) | `packages/calendar-engine/src/can-chi/`, `can-chi.test.ts` |
| `C08` | Implement tiết khí đã duyệt (`FR-07`) | **`DONE`** | `48a3fa6d` (`APPROVED` vòng 1/3) | `packages/calendar-engine/src/solar-terms/`, `solar-terms.test.ts` |
| `C09` | Implement giờ hoàng đạo/hắc đạo đã duyệt (`FR-07`) | **`DONE`** | `7dc8b1ad` (`APPROVED` vòng 1/3) | `packages/calendar-engine/src/culture/`, `auspicious-hours.test.ts` |
| `C10` | Implement DayInfo aggregate và trạng thái unavailable | **`DONE`** | `bb7227c7` (`APPROVED` vòng 1/3) | `packages/calendar-engine/src/day/`, `tests/integration/day/` |
| `C11` | Implement month grid và year overview | **`DONE`** | `10139b9d` (`APPROVED` vòng 1/3) | `packages/calendar-engine/src/month/`, `src/year/`, `src/holidays/snapshot-context.ts` |
| `C12` | Calendar Engine audit và public exports *(Exit Gate Phase C)* | **`DONE`** *(Gate `C12` Approved `2026-12-21`)* | `fa0286b4` (`APPROVED` vòng 1/3) | `packages/calendar-engine/src/engine.ts`, `src/index.ts`, [engine-review.md](./engine-review.md), `v2026.2` |

---

## 2. Kết quả Kiểm định Tổng thể Calendar Engine (`C12`)

1. **Test Suite & Timezone Invariance (Docker `app` container):**
   - `NODE_ENV=production pnpm check` (gồm `eslint .`, `prettier --check .`, `pnpm -r typecheck`, `pnpm -r test:coverage`, `prisma generate && next build`): **Exit `0`**.
   - `@lich-viet/calendar-engine`: **`17/17` test files, `310/310` tests PASS** (cùng kết quả `310/310 PASS` trên cả 3 múi giờ `TZ=Asia/Ho_Chi_Minh`, `TZ=UTC`, và `TZ=America/Los_Angeles`).
   - `@lich-viet/web`: **`2/2` test files, `18/18` tests PASS**.
2. **Coverage (`@vitest/coverage-v8`, mục tiêu Master Design `NFR-08` ≥ 95%):**
   - Toàn package `@lich-viet/calendar-engine`: **`99.70%` Statements (`3,420/3,430`)**, **`99.63%` Branches (`1,095/1,099`)**, **`100%` Functions (`140/140`)**, **`99.70%` Lines (`3,420/3,430`)** — không cần waiver.
3. **Kiểm chứng Dữ liệu Độc lập (`1901–2100`, `73,049` ngày):**
   - `8/8` file fixture độc lập `C03` (`249` cases, verified SHA-256) pass 100%, gồm `82` điểm Sóc VN–TQ (`23:00–23:59 UTC+7`) và `34` điểm Sóc nhạy cảm $\Delta T$ (`0` lệch ngày).
   - `2,474` điểm Sóc `1901–2100 UTC+7` khớp oracle NASA; song ánh `P1`–`P4` khớp toàn bộ **`73,049/73,049` ngày** & `201` năm âm (`1900–2100`); không tồn tại `month = 13`.
   - `C07` Can Chi khớp `200` năm HKO; `C08` Tiết khí khớp `4,800/4,800` mốc tên tiết khí `1901–2100`; `C09` Giờ Hoàng đạo/Hắc đạo (`H1-civil-day`) phủ kín `13` segments `[0..1440)` qua đủ `12` Địa Chi ngày.
4. **Ranh giới Kiến trúc, License & Secrets:**
   - Pass `100%` ESLint Boundary Rule 1 (`lib: ["ES2022"], types: []`, không JS `Date`, không I/O, không React/Next/Prisma).
   - Runtime dependency duy nhất: `astronomy-engine@2.1.19` (`MIT`), pin chính xác và khớp [THIRD_PARTY_LICENSES.md](../../packages/calendar-engine/THIRD_PARTY_LICENSES.md).
   - `0` file `.env*` ngoài `.env.example` bị track trong Git; `pnpm calendar:validate` pass (`v2026.1`, SHA-256 hợp lệ).

---

## 3. Quyết định Đã Chốt tại Exit Gate `C12` (`2026-12-21` — `APPROVED`)

Chủ dự án đã phê duyệt phương án khuyến nghị tại [engine-review.md](./engine-review.md) (§6) và ghi nhận tại [decision-log.md](../project/decision-log.md) (§9):

1. **Quyết định 1 — Công bố `verifiedSolarRange` (`DEF-G02-03` / `ADR-006`):** Chốt `{ "minSolarYear": 1901, "maxSolarYear": 2100 }` trên phiên bản **`v2026.2`** ([manifest.json](../../apps/web/data/calendar/manifest.json)), giữ nguyên `v2026.1` (`verifiedSolarRange: null`) làm bản gốc bất biến.
2. **Quyết định 2 — Bật cờ `FR-07` (`DEF-G02-04` / `ADR-008` / `ADR-016` Phương án A):** Kích hoạt cả 3 thành phần (`canChi`: `vn-canchi-tet-lunar-v1`, `solarTerm`: `astronomy-engine-2.1.19`, `auspiciousHours`: `H1-civil-day` + `CULTURAL_DISCLAIMER_VI`) trên **`v2026.2`** kèm `10` nguồn `published` trong [sources.json](../../apps/web/data/calendar/v2026.2/sources.json).
3. **Đồng bộ & Kiểm chứng Docker sau phê duyệt (`v2026.2`):**
   - `pnpm calendar:validate`: pass (`activeVersion: "v2026.2"`, `checksum: sha256:afa34a1d311008afec03d0d151516d6f9e7b98aef5286dd8f6f80bfb077e3241`, `fr07Enabled: true/true/true`).
   - `pnpm calendar:import --publish` & `pnpm test:db`: pass **7/7** real MySQL 8.4 integration tests (`T-DB-01`..`T-DB-07`) xác nhận 100% parity `FileRuleRepository` ↔ `PrismaMySqlRuleRepository` và backup/restore drill với `v2026.2`.
   - `pnpm check`: exit `0` (`eslint .`, `prettier --check .`, `pnpm -r typecheck`, `310/310` Engine tests, `18/18` web tests, `next build`).
4. **Chuyển tiếp:** Đóng Phase C (`DONE` — `50/91` task `A01`–`C12`), mở khóa **Phase W (`W01` — Implement design tokens, typography và App Shell)**.
