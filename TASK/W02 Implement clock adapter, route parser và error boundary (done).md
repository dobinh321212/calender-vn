# W02 — Implement clock adapter, route parser và error boundary

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W01,C12,S12,S13

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Inject today VN, parse strict ISO paths/month/year, invalid/out-of-range/canonical policy, clock/cache/hydrate behavior.
- **Đầu ra (Deliverables):** `apps/web/src/lib/date/; app/error.tsx; not-found.tsx`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Test timezone/midnight, malformed date, redirect/404, no fake value.
- [x] fixed routes không tự chuyển.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-21`): Dependencies `W01`, `C12`, `S12`, `S13` đã `DONE`. Giao Developer Agent triển khai `apps/web/src/lib/date/` (strict ISO route parser `YYYY-MM-DD`/`YYYY/MM`/`YYYY`, query `?day=DD` & canonical policy, `ClockAdapter` `Asia/Ho_Chi_Minh` xử lý qua nửa đêm, zero fake values), server service foundation (`apps/web/src/server/calendar/` nếu cần), và `apps/web/src/app/error.tsx` + `not-found.tsx` (không lộ stack/DB info, giữ nguyên route cố định) + tests.*
- *Bàn giao kiểm định (`IN_REVIEW`, `2026-12-21`):*
  - **Files đã tạo/sửa:**
    - `apps/web/src/lib/date/clock.ts`, `apps/web/src/lib/date/route-parser.ts`, `apps/web/src/lib/date/index.ts`
    - `apps/web/src/server/calendar/calendar-service.ts`, `apps/web/src/server/calendar/index.ts`
    - `apps/web/src/app/not-found.tsx`, `apps/web/src/app/error.tsx`, `apps/web/src/app/page.tsx`
    - `apps/web/tests/clock-route-parser.test.ts`, `apps/web/tests/calendar-service.test.ts`, `apps/web/tests/error-boundary.test.tsx`
  - **Bằng chứng kiểm tra Docker (`NODE_ENV=production`):**
    - `pnpm format && pnpm check && pnpm calendar:validate` → exit `0` (`eslint .` 0 lỗi boundary, `prettier --check .` pass, `pnpm -r typecheck` pass, `packages/calendar-engine` `17/17` files / `310/310` tests pass, `apps/web` `6/6` files / `53/53` tests pass, `next build` thành công với `/` dynamic & `/_not-found` static, `calendar:validate` `ok` trên `v2026.1` & `v2026.2`).
    - Multi-timezone invariance: `TZ=UTC`, `TZ=America/Los_Angeles`, `TZ=Asia/Ho_Chi_Minh` chạy `pnpm --filter @lich-viet/web test` đều pass `6/6` files / `53/53` tests (exit `0`).
    - `git ls-files -- '.env' '.env.*' ':!.env.example'` → rỗng (exit `0`).
  - **Nghiệm thu (`DONE`, `2026-12-21`):** Independent Reviewer Agent (`e99e1d4f`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major): `NODE_ENV=production pnpm check` exit `0` (`eslint .`, `prettier --check .`, `pnpm -r typecheck`, `310/310` Engine tests, `53/53` web tests gồm `clock-route-parser.test.ts` `11/11`, `calendar-service.test.ts` `5/5`, `error-boundary.test.tsx` `2/2`, `next build` thành công), `pnpm calendar:validate` pass, `TZ=UTC` / `America/Los_Angeles` / `Asia/Ho_Chi_Minh` đều pass `53/53` web tests, `0` `.env*` tracked. Mở khóa `W03`.
