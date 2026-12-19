# W01 — Implement design tokens, typography và App Shell

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** F02,U02,U03

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Apply approved colors/font, responsive container, header/footer/mobile menu, skip link, semantic markup, asset/font license.
- **Đầu ra (Deliverables):** `apps/web/src/styles/; components/layout/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Khớp mockup SCR-00, focus/menu keyboard đúng.
- [x] không overflow 360–1440.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 5. Yêu cầu Tài nguyên UI/UX trước khi Code
- **Mockup / Design phụ thuộc:** Cần có thiết kế và ảnh mockup đã duyệt từ **U02, U03 (App Shell & Design Tokens)**.
- **Hành động bắt buộc:** Khi bắt đầu task này, nếu chưa có ảnh/mockup hoặc asset đã duyệt từ Chủ dự án, **AI phải dừng lại hỏi Chủ dự án cung cấp/xác nhận** trước khi viết UI code.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-21`): Dependencies `F02`, `U02` (Concept `Modern Vietnamese Calendar`, palette/tokens đã duyệt), `U03` (App Shell `SCR-00` mockups Desktop & Mobile Web đã duyệt tại `U13`/`G02`) đã `DONE`. Giao Developer Agent triển khai `W01` (`apps/web/src/styles/`, self-hosted `Be Vietnam Pro` + assets `AST-BRAND-01` & `AST-MOTIF-01`, `apps/web/src/components/layout/` App Shell Desktop/Mobile Drawer/Breadcrumb/Footer, skip link, a11y/touch target `44px`, tests `360–1440px` không tràn ngang).*
- **Nghiệm thu (`DONE`, `2026-12-21`):** Independent Reviewer Agent (`e1e764d9`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major): `NODE_ENV=production pnpm check` exit `0` (`eslint .`, `prettier --check .`, `pnpm -r typecheck`, `310/310` Engine tests, `35/35` web tests gồm `17/17` `layout-shell.test.tsx`, `next build` đóng gói 12 file `.woff2` `Be Vietnam Pro` self-hosted với `0` tham chiếu Google Fonts CDN runtime), `pnpm calendar:validate` pass, `0` `.env*` tracked. *(Playwright Chromium runtime `scrollWidth`/`@axe-core` tiếp tục được phủ ở `Q05`–`Q06` theo `DEF-G02-08`).* Mở khóa `W02`.
