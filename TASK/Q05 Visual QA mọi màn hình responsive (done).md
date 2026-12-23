# Q05 — Visual QA mọi màn hình responsive

## 1. Thông tin chung
- **Phase:** Q — Quality Assurance & UAT Preparation (9 task)
- **Mục tiêu Phase:** Kiểm thử chức năng, dữ liệu, giao diện, accessibility, SEO, bảo mật và regression.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** Q02,Q03,U13

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Browser screenshots desktop/tablet/mobile; compare approved mockups; inspect 360,390,768,1024,1440, long text, zoom, leap/empty/error.
- **Đầu ra (Deliverables):** `docs/test/screenshots/; docs/test/reports/visual-qa.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Không overlap/clipping/horizontal scroll ngoài component được thiết kế.
- [x] defects fixed và re-test có screenshot.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-23`): Dependencies `Q02`, `Q03`, `U13` đã `DONE`. Giao Developer Agent thực hiện Visual QA trên Playwright Docker-first (`360px`, `390px`, `768px`, `1024px`, `1440px` + zoom `200%`) cho toàn bộ `SCR-00`–`SCR-07` và các trạng thái biên (tháng 6 tuần, tháng nhuận `2033/12`, ngày lễ dài, empty/error `404`/`422`), chụp screenshots vào `docs/test/screenshots/`, đối chiếu trực quan với mockup đã duyệt (`U13`), sửa mọi lỗi layout/overlap/clipping nếu có, và xuất báo cáo `docs/test/reports/visual-qa.md`.*
- *Nghiệm thu độc lập (`DONE`, `2026-12-23`):* **Reviewer Agent (`72e98055`) kiểm định độc lập Vòng 1/3 `APPROVED`** (`2/2` AC pass, `0` Blocker/Major/Minor; kiểm tra trực quan `14` ảnh chụp thật + `35/35` ảnh tồn tại, `39 passed / 6 skipped / 0 failed` `visual-responsive.spec.ts` không ghi đè ảnh mặc định, xác minh 5 bản sửa root-cause `DEF-Q05-01`..`DEF-Q05-05`, `86/86` links hợp lệ, `8/8` SHA-256 `manifest.json` nguyên vẹn, `pnpm check` exit `0`). Coordinator chuyển `Q05` sang `DONE`, mở khóa `Q06`.
