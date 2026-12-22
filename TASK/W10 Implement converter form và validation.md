# W10 — Implement converter form và validation

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `inprogress` (`IN_PROGRESS`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W02,C12,U08

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Hai chiều, input ngày/tháng/năm, lunar month options, change invalid field, field errors, keyboard, reset.
- **Đầu ra (Deliverables):** `apps/web/src/features/converter/; components/form/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [ ] AC-05 validation.
- [ ] tháng nhuận không ambiguous.
- [ ] invalid days reject, result stale cleared/marked.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 5. Yêu cầu Tài nguyên UI/UX trước khi Code
- **Mockup / Design phụ thuộc:** Cần có thiết kế và ảnh mockup đã duyệt từ **U08 (SCR-05 Đổi ngày)**.
- **Hành động bắt buộc:** Khi bắt đầu task này, nếu chưa có ảnh/mockup hoặc asset đã duyệt từ Chủ dự án, **AI phải dừng lại hỏi Chủ dự án cung cấp/xác nhận** trước khi viết UI code.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-22`): Dependencies `W02`, `C12`, `U08` đã `DONE` (`SCR-05` mockups Desktop & Mobile Web đã duyệt tại `U08`/`U13`/`G02`). Giao Developer Agent triển khai `apps/web/src/components/form/` (shared form fields/error/segmented toggle touch `>= 44px`), `apps/web/src/features/converter/` (`ConverterForm` hai chiều Dương ↔ Âm, `LunarMonthOptions` thực tế từ `/api/v1/calendar/lunar-months/[lunarYear]`, selector `Tháng thường` / `Tháng nhuận` không dùng `month = 13`, validate theo số ngày thực tế & từ chối ngày sai ngay dưới trường nhập, xóa kết quả cũ khi sửa input/đổi chiều, chống race condition `AbortController` + `requestId`, nút `Đổi ngày` & `Đặt lại`), và API OpenAPI `/api/v1/calendar/convert/*` + `/lunar-months/[lunarYear]` + tests.*
