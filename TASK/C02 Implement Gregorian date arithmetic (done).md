# C02 — Implement Gregorian date arithmetic

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** C01

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Tính số ngày/tháng, leap year, weekday, compare/add day, strict validation; dùng civil date deterministic.
- **Đầu ra (Deliverables):** `packages/calendar-engine/src/solar/; tests/unit/solar/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Test 28/29/30/31, century, year/month transitions và range.
- [x] invalid không normalize.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-19`): Dependency `C01` đã `DONE`. Giao Developer Agent triển khai `packages/calendar-engine/src/solar/` (JDN, leap year, daysInMonth, weekday Mon=1..Sun=7, compare/diff/add days, strict validation & ISO/VN formatting) và `packages/calendar-engine/tests/unit/solar/`.*
- *Chuyển `IN_REVIEW` (`2026-12-19`):*
  - **Deliverables đã hoàn thành:**
    - [`packages/calendar-engine/src/solar/gregorian.ts`](../packages/calendar-engine/src/solar/gregorian.ts): triển khai thuần ES2022 (`isLeapSolarYear`, `getDaysInSolarMonth`, `validateSolarDateUnbounded`, `validateSolarDate`, `solarToJdn`, `jdnToSolar`, `getSolarWeekdayUnbounded`, `getSolarWeekday`, `compareSolarDates`, `diffSolarDays`, `addSolarDays`, `formatSolarDateIso`, `parseSolarDateIso`, `formatSolarDateVi`, `getWeekdayLabelVi`, `WEEKDAY_LABELS_VI`, `JDN_EPOCH_2000_01_01`, `JDN_EPOCH_1970_01_01`).
    - [`packages/calendar-engine/src/solar/index.ts`](../packages/calendar-engine/src/solar/index.ts) & [`packages/calendar-engine/src/index.ts`](../packages/calendar-engine/src/index.ts): barrel export & re-export sạch.
    - [`packages/calendar-engine/tests/unit/solar/gregorian.test.ts`](../packages/calendar-engine/tests/unit/solar/gregorian.test.ts): 19 unit & property tests (gồm round-trip + monotonicity + weekday continuity toàn bộ `73.049` ngày `1901-01-01`..`2100-12-31`, thế kỷ `1900`/`2000`/`2100`/`2400`, không normalize ngày sai, ưu tiên `INVALID_DATE` trước `OUT_OF_SUPPORTED_RANGE`).
  - **Bằng chứng kiểm chứng thực tế trong Docker (`2026-12-19`):**
    - `sg docker -c "docker compose exec -T -e NODE_ENV=production app pnpm check"` → exit code `0` (`eslint .`, `prettier --check .`, `pnpm -r typecheck`, `pnpm -r test:coverage` đạt **54/54** test `@lich-viet/calendar-engine` với **100% Stmts/Branch/Funcs/Lines** cho `src/solar/gregorian.ts` & `src/solar/index.ts`, `apps/web` **18/18** test, `prisma generate && NODE_ENV=production next build` pass).
    - `sg docker -c "docker compose exec -T -e TZ=Asia/Ho_Chi_Minh app pnpm --filter @lich-viet/calendar-engine test"` → exit code `0` (**54/54** passed, `gregorian.test.ts` 159ms).
    - `sg docker -c "docker compose exec -T -e TZ=America/Los_Angeles app pnpm --filter @lich-viet/calendar-engine test"` → exit code `0` (**54/54** passed, `gregorian.test.ts` 145ms).
    - `sg docker -c "docker compose exec -T -e TZ=UTC app pnpm --filter @lich-viet/calendar-engine test"` → exit code `0` (**54/54** passed, `gregorian.test.ts` 155ms).
    - Chờ Reviewer Agent kiểm tra độc lập trước khi đánh dấu AC / `DONE`.
- *Nghiệm thu Reviewer Agent (`DONE`, `2026-12-19`):* **Reviewer Agent (`235f591d`) kiểm định độc lập Vòng 1/3 `APPROVED`** (`2/2` AC pass, `0` Blocker/Major; `54/54` tests `100%` Stmts/Branch/Funcs/Lines gồm full property test `73.049` ngày `1901–2100`, pass `TZ=Asia/Ho_Chi_Minh`/`America/Los_Angeles`/`UTC`, `pnpm check` exit `0`). Coordinator chuyển `C02` → `DONE`, mở khóa **`C03`**.
