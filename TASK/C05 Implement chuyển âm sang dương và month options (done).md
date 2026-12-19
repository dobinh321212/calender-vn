# C05 — Implement chuyển âm sang dương và month options

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `L`
- **Depends on:** C04,C03

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Validate năm/tháng/ngày âm, tháng nhuận có thật, month length; chuyển ngược, getLunarMonthOptions; test round-trip.
- **Đầu ra (Deliverables):** `packages/calendar-engine/src/lunar/lunar-to-solar.ts; tests/unit/lunar/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Tháng thường/nhuận khác nhau, ngày 30 tháng thiếu bị reject.
- [x] fixtures độc lập và round-trip pass.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-19`): Dependencies `C04` & `C03` đã `DONE`. Giao Developer Agent triển khai `packages/calendar-engine/src/lunar/lunar-to-solar.ts` (`validateLunarDate`, `lunarToSolar`, `getLunarMonthOptions`, `lunarToSolarUnbounded`), đối chiếu toàn bộ Golden Fixtures `lunarToSolar` & `getLunarMonthOptions` của `C03` và chạy exhaustive round-trip property tests `P1`–`P4` trên toàn bộ `73.049` ngày `1901–2100`.*
- *Chờ review (`IN_REVIEW`, `2026-12-19` — Developer Agent):*
  - Đã tạo [lunar-to-solar.ts](../packages/calendar-engine/src/lunar/lunar-to-solar.ts), cập nhật export tại [lunar/index.ts](../packages/calendar-engine/src/lunar/index.ts) (tự động re-export qua [src/index.ts](../packages/calendar-engine/src/index.ts)), và bổ sung bộ kiểm thử [lunar-to-solar.test.ts](../packages/calendar-engine/tests/unit/lunar/lunar-to-solar.test.ts).
  - Không chỉnh sửa bất kỳ file nào trong `packages/calendar-engine/tests/fixtures/`.
  - **Bằng chứng kiểm tra trong Docker:**
    - `sg docker -c "docker compose exec -T -e NODE_ENV=production app pnpm check"` → exit `0` (`eslint`, `prettier --check`, `typecheck` cả 2 workspace, `vitest run --coverage` pass `126/126` tests trên `9` file của `@lich-viet/calendar-engine` và `18/18` tests của `@lich-viet/web`, `next build` thành công).
    - Coverage `src/lunar/lunar-to-solar.ts`: **`100%` Stmts / `100%` Branch / `100%` Funcs / `100%` Lines** (toàn package `@lich-viet/calendar-engine`: `99.25%` Stmts / `99.02%` Branch / `100%` Funcs / `99.25%` Lines).
    - `sg docker -c "docker compose exec -T -e TZ=Asia/Ho_Chi_Minh app pnpm --filter @lich-viet/calendar-engine test"` → exit `0` (`9` file, `126/126` pass).
    - `sg docker -c "docker compose exec -T -e TZ=America/Los_Angeles app pnpm --filter @lich-viet/calendar-engine test"` → exit `0` (`9` file, `126/126` pass).
    - Golden Fixtures `C03`: `53/53` ca `lunarToSolar` (`8` trong `lunar-boundary.json`, `3` trong `lunar-vn-vs-cn.json`, `42` trong `lunar-leap-months.json`) và `2/2` ca `getLunarMonthOptions` (`1900`, `2100`) pass 100%; Property tests `P1`–`P4` pass toàn bộ `73.049` ngày (`1901–2100`) và `201` năm âm (`1900–2100`).
- *Nghiệm thu Reviewer Agent (`DONE`, `2026-12-19`):* **Reviewer Agent (`f5361495`) kiểm định độc lập Vòng 1/3 `APPROVED`** (`2/2` AC pass, `0` findings; `lunar-to-solar.ts` đạt `100%` Stmts/Branch/Funcs/Lines, `126/126` tests pass, `53/53` `lunarToSolar` + `2/2` `getLunarMonthOptions` + song ánh `73.049/73.049` ngày, `8/8` fixture SHA-256 nguyên vẹn, `0` JS `Date`). Coordinator chuyển `C05` → `DONE`, mở khóa **`C06`**.
