# W10 — Implement converter form và validation

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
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
- [x] AC-05 validation.
- [x] tháng nhuận không ambiguous.
- [x] invalid days reject, result stale cleared/marked.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 5. Yêu cầu Tài nguyên UI/UX trước khi Code
- **Mockup / Design phụ thuộc:** Cần có thiết kế và ảnh mockup đã duyệt từ **U08 (SCR-05 Đổi ngày)**.
- **Hành động bắt buộc:** Khi bắt đầu task này, nếu chưa có ảnh/mockup hoặc asset đã duyệt từ Chủ dự án, **AI phải dừng lại hỏi Chủ dự án cung cấp/xác nhận** trước khi viết UI code.

## 6. Nhật ký & Kết quả nghiệm thu
- *Bàn giao kiểm định (`IN_REVIEW`, `2026-12-23`): Đã hoàn tất DTO (`LunarMonthOptionDto`, `SolarToLunarResultDto`, `LunarToSolarResultDto`), bổ sung `convertSolarToLunarView`, `convertLunarToSolarView`, `getLunarMonthOptionsView` trong `CalendarService`, 3 OpenAPI Route Handlers (`/api/v1/calendar/convert/solar-to-lunar`, `/api/v1/calendar/convert/lunar-to-solar`, `/api/v1/calendar/lunar-months/[lunarYear]`), shared form components (`apps/web/src/components/form/`), `apps/web/src/features/converter/` (`converter-state.ts`, `ConverterForm.tsx`), styles trong `apps/web/src/styles/globals.css`, và `apps/web/tests/converter-form.test.tsx`.*
- **Nghiệm thu (`DONE`, `2026-12-23`):** Independent Reviewer Agent (`bbbff2bd`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major; `1` Minor cải thiện focus async `422` server error chuyển xử lý kèm tại `W11`): `NODE_ENV=production pnpm check` exit `0` (`310/310` Engine tests, `158/158` Web tests gồm `12/12` `converter-form.test.tsx`, `next build` thành công), `pnpm calendar:validate` pass, `TZ=Asia/Ho_Chi_Minh` pass `158/158` Web tests, `0` `.env*` tracked, và live HTTP check trên `http://127.0.0.1:3000` xác nhận `GET /convert/solar-to-lunar` (`200`/`422`), `GET /convert/lunar-to-solar` (`200`/`422` chặn `month=13`), `GET /lunar-months/2033` (`200`) / `1800` (`422`), `POST` (`405`), kèm `X-Robots-Tag: noindex, nofollow`. Mở khóa `W11`.
