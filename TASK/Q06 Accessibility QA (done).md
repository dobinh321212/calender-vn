# Q06 — Accessibility QA

## 1. Thông tin chung
- **Phase:** Q — Quality Assurance & UAT Preparation (9 task)
- **Mục tiêu Phase:** Kiểm thử chức năng, dữ liệu, giao diện, accessibility, SEO, bảo mật và regression.
- **Status:** `done` (`APPROVED` bởi Reviewer Agent `9a5cc367`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** Q05

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Scan + manual keyboard, focus, screen-reader labels, contrast, touch target, semantic, reduced motion, 200% zoom.
- **Đầu ra (Deliverables):** `docs/test/reports/a11y.md; automated findings`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] TC-014/015/016/022 pass theo scope.
- [x] các lỗi accessibility nghiêm trọng fixed.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Bàn giao kiểm định độc lập (`IN_REVIEW`, `2026-12-24`):* Đã cài `@axe-core/playwright@4.14.1` trong container Docker (`make install`), chạy kiểm chứng [apps/web/tests/e2e/a11y.spec.ts](../apps/web/tests/e2e/a11y.spec.ts) (`32 passed, 3 skipped` có chủ đích theo viewport cho `TC-022`, `0` violations `Critical/Serious` và `0` violations `Moderate/Minor` trên toàn bộ `SCR-00`–`SCR-07` qua 5 viewports) và lập báo cáo [docs/test/reports/a11y.md](../docs/test/reports/a11y.md). Chờ Reviewer Agent kiểm định độc lập.
- *Nghiệm thu (`DONE`, `2026-12-24`):* **Reviewer Agent (`9a5cc367`) kiểm tra độc lập `APPROVED`** (`0` Blocker/Major/Minor). Tự chạy lại kiểm thử trong Docker: `pnpm calendar:validate` exit `0`, `NODE_ENV=production pnpm check` exit `0` (`336/336` Engine tests, `226/226` Web tests, `next build` pass), `playwright test tests/e2e/a11y.spec.ts` exit `0` (`32 passed, 3 skipped` có chủ đích theo scope `TC-022`), `0` lỗi `axe-core` WCAG 2.2 AA trên toàn bộ `SCR-00`–`SCR-07` và overlay/error states. Mở khóa tiếp tục `Q07` & `Q08`.
