# C06 — Implement holidays và versioned content rules

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** C05,F03,S05

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Resolve ngày dương/âm theo year và regular/leap policy, grouping/sort/dedup, official override từ nguồn; provenance.
- **Đầu ra (Deliverables):** `packages/calendar-engine/src/holidays/; tests/unit/holidays/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Fixture ngày lễ đúng.
- [x] không nhầm ngày nghỉ chính thức.
- [x] draft/thiếu nguồn không publish.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-19`): Dependencies `C05`, `F03`, `S05` đã `DONE`. Giao Developer Agent triển khai `packages/calendar-engine/src/holidays/` (resolve ngày dương/âm/`lunar-monthly` theo `leapMonthPolicy`, `effectiveFromYear`/`effectiveToYear`, `HolidayOverride` gồm `add-day-off`/`replace-date`/`annotate-swap`/`cancel-rule`, dedup/sort ổn định, provenance guard chặn `draft`/thiếu `sourceIds`) và `packages/calendar-engine/tests/unit/holidays/`.*
- *Bàn giao kiểm duyệt độc lập (`IN_REVIEW`, `2026-12-19`): Developer Agent hoàn tất triển khai:*
  - **Code:** `packages/calendar-engine/src/holidays/resolver.ts`, `packages/calendar-engine/src/holidays/index.ts`, re-export tại `packages/calendar-engine/src/index.ts`, và bổ sung trường tùy chọn `status?: RuleLifecycleStatus` trên `RuleSnapshot` (`packages/calendar-engine/src/data/types.ts`, tương thích ngược 100% với `F03`).
  - **Tests:** `packages/calendar-engine/tests/unit/holidays/v2026-snapshot.ts` (mirror chuẩn `v2026.1` không import `fs`/`apps/web`), `packages/calendar-engine/tests/unit/holidays/holidays.test.ts` (`26` test cases).
  - **Bằng chứng kiểm tra thật trong Docker:**
    - `sg docker -c "docker compose exec -T -e NODE_ENV=production app pnpm check"` → exit code `0` (`eslint .` pass toàn bộ 4 Boundary Rules, `prettier --check .` pass, `typecheck` pass cả `calendar-engine` lẫn `apps/web`, `test:coverage` pass `10/10` file / `152/152` tests tại `calendar-engine` với `100%` Stmts / `100%` Branch / `100%` Funcs / `100%` Lines cho `src/holidays/`, `2/2` file / `18/18` tests tại `apps/web`, `next build` pass).
    - `sg docker -c "docker compose exec -T -e TZ=Asia/Ho_Chi_Minh app pnpm --filter @lich-viet/calendar-engine test"` → exit code `0` (`152/152` passed).
    - `sg docker -c "docker compose exec -T -e TZ=America/Los_Angeles app pnpm --filter @lich-viet/calendar-engine test"` → exit code `0` (`152/152` passed).
  - **Chờ Reviewer Agent độc lập kiểm định trước khi chuyển `DONE`.**
- *Khắc phục findings Vòng 1 & bàn giao Vòng 2/3 (`IN_REVIEW`, `2026-12-19`):*
  - **Finding #1 (Major):** Siết rào chắn `effectiveIsOfficialDayOff` trong `packages/calendar-engine/src/holidays/resolver.ts` (base rule yêu cầu thêm `significance !== "monthly-observance" && recurrence !== "lunar-monthly"`; override `replace-rule` & `add-day-off` yêu cầu thêm `significance !== "monthly-observance"`) và bổ sung adversarial unit tests trong `packages/calendar-engine/tests/unit/holidays/holidays.test.ts` xác nhận mọi biến thể đều bị ép `isOfficialDayOff: false`.
  - **Finding #2 (Minor):** Căn chỉnh `compareHolidayOccurrences` & JSDoc khớp nguyên văn `S05` §4.1 Bước 6 (`solarDate` → `category` → `isOfficialDayOff` → `significance` → `ruleKey` → `id`) và bổ sung kiểm thử khẳng định `category` đứng trước `isOfficialDayOff`.
  - **Bằng chứng kiểm tra thật Vòng 2 trong Docker:**
    - `sg docker -c "docker compose exec -T -e NODE_ENV=production app pnpm check"` → exit code `0` (`eslint .`, `prettier --check .`, `typecheck`, `test:coverage` đạt **`100%` Stmts / `100%` Branch / `100%` Funcs / `100%` Lines** trên `src/holidays/`, `152/152` tests `calendar-engine`, `18/18` tests `apps/web`, `next build` pass).
    - `TZ=Asia/Ho_Chi_Minh` & `TZ=America/Los_Angeles` → đều exit code `0` (`152/152` tests passed).
  - **Chờ Reviewer Agent độc lập kiểm định Vòng 2/3.**
- *Nghiệm thu độc lập (`DONE`, `2026-12-19`):* **Reviewer Agent (`68cc3ceb`) kiểm định độc lập Vòng 2/3 `APPROVED`** (`3/3` AC pass, `0` Blocker/Major/Minor; `152/152` tests `calendar-engine` với `100%` Stmts/Branch/Funcs/Lines trên `src/holidays/`, `18/18` tests `apps/web`, `next build` & `TZ=Asia/Ho_Chi_Minh`/`America/Los_Angeles` pass, probe độc lập `0/28` rò rỉ `isOfficialDayOff` cho `monthly-observance`/`lunar-monthly`/`annotate-swap`). Coordinator chuyển `C06` sang `DONE`, mở khóa `C07`.
