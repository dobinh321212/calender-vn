# C12 — Calendar Engine audit và public exports

## 1. Thông tin chung
- **Phase:** C — Calendar Engine (12 task)
- **Mục tiêu Phase:** Phát triển và xác minh lõi lịch dương/âm, dữ liệu văn hóa và aggregate.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** C03,C04,C05,C06,C10,C11

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Test fixtures toàn phạm vi được hỗ trợ nếu phù hợp, property, strict types, performance baseline, license và boundary imports; fix lỗi có regression.
- **Đầu ra (Deliverables):** `packages/calendar-engine/src/index.ts; coverage report; docs/reviews/engine-review.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Independent fixtures pass, range được công bố.
- [x] coverage target theo Master Design hoặc waiver được duyệt.
- [x] review source version/FR-07.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-21`): Dependencies `C03`, `C04`, `C05`, `C06`, `C10`, `C11` đã `DONE`. Giao Developer Agent triển khai `C12` — Calendar Engine audit & public exports (`createCalendarEngine(snapshot, options?)` khớp đầy đủ interface `CalendarEngine` tại `S03`/`C01`, rà soát public API `packages/calendar-engine/src/index.ts`, test contract & performance baseline + boundary imports + license check + toàn bộ independent fixtures, viết `docs/reviews/engine-review.md` và `docs/reviews/phase-C-summary.md` giữ `verifiedSolarRange` & `FR-07` chờ Chủ dự án duyệt Exit Gate `C12`).*
- *Bàn giao `IN_REVIEW` (`2026-12-21`): Developer Agent hoàn tất `packages/calendar-engine/src/engine.ts` (`createCalendarEngine`), rà soát public exports `src/index.ts`, bổ sung `tests/integration/engine-audit.test.ts` (`310/310` tests pass, coverage `99.70%` Lines/Stmts, `99.63%` Branches, `100%` Funcs) và lập `docs/reviews/engine-review.md`.*
- **Nghiệm thu & Exit Gate `C12` (`DONE`, `2026-12-21`):** Chủ dự án đã phê duyệt Exit Gate `C12` (công bố `verifiedSolarRange: 1901–2100` và bật cả 3 thành phần `FR-07` theo Phương án A). Đã phát hành phiên bản `v2026.2` (`apps/web/data/calendar/v2026.2/`, giữ nguyên `v2026.1`), chạy thực tế `pnpm calendar:validate`, `pnpm calendar:import --publish`, `pnpm test:db` (`7/7` `T-DB-01`..`07` pass), và `pnpm check` exit `0` (`310/310` Engine tests, `18/18` web tests, `next build`). Đóng Phase C (`12/12` `DONE`), mở khóa **Phase W (`W01`)**.
