# Q01 — QA độc lập Calendar Engine và provenance

## 1. Thông tin chung
- **Phase:** Q — Quality Assurance & UAT Preparation (9 task)
- **Mục tiêu Phase:** Kiểm thử chức năng, dữ liệu, giao diện, accessibility, SEO, bảo mật và regression.
- **Status:** `done` (`APPROVED` bởi Reviewer Agent `c3053be9`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** C12,G01

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Review source, license, expected vs actual, edge/timezone/month leap, exhaustive/property where feasible; lập defects.
- **Đầu ra (Deliverables):** `docs/test/reports/engine-qa.md; regression fixtures`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] 100% verified fixture pass.
- [x] không lấy engine làm oracle.
- [x] lỗi trọng yếu block release và có regression.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-23`): Dependencies `C12` và `G01` đã `DONE` (`v2026.2` đã phát hành với `verifiedSolarRange: 1901–2100` và `FR-07` verified). Khởi chạy Developer/QA Agent triển khai `Q01`: kiểm toán nguồn độc lập, license, provenance `v2026.1`/`v2026.2`, expected vs actual toàn bộ fixtures `C03` + `C06`–`C09`, property `P1`–`P5` `73.049` ngày, timezone invariance, bổ sung regression fixtures `qa-regression-q01.json` kèm test kiểm chứng và xuất báo cáo `docs/test/reports/engine-qa.md`.*
- *Chờ review (`IN_REVIEW`, `2026-12-23`):* Đã hoàn tất kiểm toán QA độc lập và bàn giao `IN_REVIEW` tới Reviewer Agent với các deliverables: `packages/calendar-engine/tests/fixtures/qa-regression-q01.json` (`32` ca độc lập, SHA-256 `4257c2cf529529c299adcebe454bf0ba1d15ef633700bb222080b391b76131c0`, tách biệt khỏi `C03` `manifest.json`), `packages/calendar-engine/tests/integration/qa-provenance-audit.test.ts` (`26` tests), `apps/web/tests/qa-provenance-runtime.test.ts` (`2` tests cross-check `FileRuleRepository` ↔ `createCalendarEngine`), và báo cáo `docs/test/reports/engine-qa.md` (`0 Blocker / 0 High / 0 Medium`). Kiểm chứng Docker thực tế: `calendar:validate` pass (`v2026.1` & `v2026.2`, `0` dangling `sourceIds`), `NODE_ENV=production pnpm check` exit `0` (`@lich-viet/calendar-engine` `18/18` files `336/336` tests, coverage `99.70%` stmts/lines & `99.63%` branch; `@lich-viet/web` `20/20` files `224/224` tests), `test:db` (`7/7` `T-DB-01`..`07`), và `@lich-viet/calendar-engine test` pass `336/336` dưới cả 3 múi giờ `UTC`, `Asia/Ho_Chi_Minh`, `America/Los_Angeles`.
- *Nghiệm thu (`DONE`, `2026-12-23`):* **Reviewer Agent (`c3053be9`) kiểm tra độc lập `APPROVED`** (`0` Blocker/Major/Minor). Xác nhận trực tiếp commit `c68e7ff`, giữ nguyên 8/8 SHA-256 fixture `C03`, pin `astronomy-engine@2.1.19` (`MIT`), 100% fixture độc lập từ 13 nguồn không self-oracle, pass toàn bộ kiểm chứng Docker (`calendar:validate`, `check` `336/336` Engine `99.7%` Stmts/Lines & `224/224` Web, `test:db` `7/7`, timezone invariance `UTC`/`Asia/Ho_Chi_Minh`/`America/Los_Angeles`). Mở khóa `Q03` (và `Q02`/`Q04` đã đủ dependency).
