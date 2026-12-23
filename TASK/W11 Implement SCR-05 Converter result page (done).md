# W11 — Implement SCR-05 Converter result page

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W10,W03

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Gọi engine cùng contract, render result, copy, link lịch ngày, region announce, methodology note.
- **Đầu ra (Deliverables):** `apps/web/src/app/doi-ngay-am-duong/page.tsx; features/converter/result/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] AC-05 round-trip fixtures, links/copy đúng, result không fake.
- [x] touch/keyboard và responsive pass.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 5. Yêu cầu Tài nguyên UI/UX trước khi Code
- **Mockup / Design phụ thuộc:** Cần có thiết kế và ảnh mockup đã duyệt từ **U08 (SCR-05 Đổi ngày - validation & kết quả)**.
- **Hành động bắt buộc:** Khi bắt đầu task này, nếu chưa có ảnh/mockup hoặc asset đã duyệt từ Chủ dự án, **AI phải dừng lại hỏi Chủ dự án cung cấp/xác nhận** trước khi viết UI code.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-23`): Dependencies `W10`, `W03` đã `DONE` (`SCR-05` mockups Desktop & Mobile Web đã duyệt tại `U08`/`U13`/`G02`). Giao Developer Agent triển khai `SCR-05` Converter Result Page (`apps/web/src/app/doi-ngay-am-duong/page.tsx`, `apps/web/src/features/converter/ConverterResultCard.tsx` + `ConverterPageView.tsx` + `ConverterInteractiveClient.tsx`, kết nối `ConverterForm` + xử lý `useEffect` focus lỗi `422` server theo Minor `W10`, hiển thị 6 trạng thái `Empty`/`Loading`/`Success`/`Validation Error`/`API Error`/`Out-of-Range`, kết quả không giả, nút `Xem lịch ngày` `/lich-ngay/YYYY-MM-DD` & `Sao chép kết quả` `aria-live="polite"` chỉ bật khi có kết quả hợp lệ, ghi chú phương pháp tính & `SourceNote`, SEO metadata + `BreadcrumbList` 2 cấp) + tests.*
- *Bàn giao Review (`IN_REVIEW`, `2026-12-23` — Developer Agent):*
  - Đã hoàn tất triển khai `SCR-05` (`/doi-ngay-am-duong`) gồm: `apps/web/src/app/doi-ngay-am-duong/page.tsx`, `apps/web/src/features/converter/ConverterResultCard.tsx`, `ConverterInteractiveClient.tsx`, `ConverterPageView.tsx`, cập nhật `ConverterForm.tsx` (sửa Minor `W10` focus lỗi `422` bằng `pendingFocusFieldRef` + `useEffect`, hỗ trợ `initialLunarMonths`, `adjustDate` & motif `AST-MOTIF-01`), `apps/web/src/features/converter/index.ts`, `apps/web/src/lib/seo.ts` (`resolveStaticPageRobotsMetadata`), `apps/web/src/styles/globals.css`, và `apps/web/tests/converter-page.test.tsx`.
- **Nghiệm thu (`DONE`, `2026-12-23`):** Independent Reviewer Agent (`3088b77c`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major/Minor): `NODE_ENV=production pnpm check` exit `0` (`310/310` Engine tests, `163/163` Web tests gồm `5/5` `converter-page.test.tsx`, `next build` thành công), `pnpm calendar:validate` pass, `TZ=Asia/Ho_Chi_Minh` pass `163/163` Web tests, `0` `.env*` tracked, live HTTP `/doi-ngay-am-duong` (`200`, `1` `<h1>`, canonical, `0` `"Minh họa"`) & `/doi-ngay-am-duong/` (`308`), sửa triệt để Minor `W10` focus lỗi `422`. Mở khóa `W12`.
