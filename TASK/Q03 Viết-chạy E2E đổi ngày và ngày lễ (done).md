# Q03 — Viết/chạy E2E đổi ngày và ngày lễ

## 1. Thông tin chung
- **Phase:** Q — Quality Assurance & UAT Preparation (9 task)
- **Mục tiêu Phase:** Kiểm thử chức năng, dữ liệu, giao diện, accessibility, SEO, bảo mật và regression.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W11,W12,C12,G01

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Hai chiều, regular/leap, invalid, bound, submit/copy/link, holiday filters, source missing.
- **Đầu ra (Deliverables):** `apps/web/tests/e2e/converter-holidays.spec.ts; report`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] TC-008–012 pass.
- [x] expected từ fixtures.
- [x] không tự điều chỉnh expected khi fail.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-23`): Dependencies `W11`, `W12`, `C12`, `Q01`, `G01` đã `DONE`. Giao Developer Agent viết & chạy `apps/web/tests/e2e/converter-holidays.spec.ts` bao phủ `TC-008`–`TC-012` trên Playwright Docker-first (`5` viewports) đối chiếu expected từ fixtures độc lập và xuất báo cáo `docs/test/reports/converter-holidays-e2e.md`.*
- *Nghiệm thu độc lập (`DONE`, `2026-12-23`):* **Reviewer Agent (`4b3bbeb7`) kiểm định độc lập Vòng 1/3 `APPROVED`** (`3/3` AC pass, `0` Blocker/Major/Minor; `25/25` tests `converter-holidays.spec.ts` pass trên 5 viewports, nạp `27` fixture case IDs trực tiếp từ `6` tệp fixture độc lập, `8/8` SHA-256 `manifest.json` nguyên vẹn, `pnpm check` & `calendar:validate` exit `0`, `15/15` links hợp lệ). Coordinator chuyển `Q03` sang `DONE`, mở khóa `Q04`.
