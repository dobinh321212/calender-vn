# Q08 — Security/privacy QA và error test

## 1. Thông tin chung
- **Phase:** Q — Quality Assurance & UAT Preparation (9 task)
- **Mục tiêu Phase:** Kiểm thử chức năng, dữ liệu, giao diện, accessibility, SEO, bảo mật và regression.
- **Status:** `done` (`APPROVED` bởi Reviewer Agent `6640e61d`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W15,Q02,Q03

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Test route fuzz/out-of-range, injection/content escape, secrets, logs, dependencies, 5xx safe fallback, staging access; không thêm dữ liệu cá nhân.
- **Đầu ra (Deliverables):** `docs/test/reports/security.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] TC-020 pass.
- [x] không blocker/high, không leak, findings và fix evidence.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang chờ review (`IN_REVIEW`, `2026-12-24`): Đã hoàn tất kiểm định `TC-020`, `SEC-01`–`SEC-14`, triage `pnpm audit --prod` (`zod`, `effect`, `mysql2`), vá 2 defects (`DEF-Q08-01` SSR `503` rewrite + `globalThis` LKG singleton, `DEF-Q08-02` API duplicate query guard), bổ sung test tại `apps/web/tests/security-resilience.test.ts` & `apps/web/tests/e2e/security-privacy.spec.ts`, và lập báo cáo `docs/test/reports/security.md`. Chờ Reviewer Agent kiểm định độc lập.*
- *Nghiệm thu (`DONE`, `2026-12-24`):* **Reviewer Agent (`6640e61d`) kiểm tra độc lập `APPROVED`** (`0` Blocker/Major/Minor). Tự chạy lại trong Docker xác nhận pass 100%: `pnpm calendar:validate` exit `0`, `NODE_ENV=production pnpm check` exit `0` (`336/336` Engine `99.7%` lines/`99.63%` branches, `230/230` Web, `next build` pass), `test:db` `8/8` pass, `playwright test tests/e2e/security-privacy.spec.ts` exit `0` (`9 passed, 26 skipped`), xác minh `effect`/`mysql2` vắng mặt trong standalone runtime & `zod` không dùng collection. Toàn bộ `Q01`–`Q08` đã hoàn tất, mở khóa Gate `Q09`.
