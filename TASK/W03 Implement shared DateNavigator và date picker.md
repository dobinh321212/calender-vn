# W03 — Implement shared DateNavigator và date picker

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `inprogress` (`IN_PROGRESS`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W01,W02,C12

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Previous/next/today, month/year picker, disabled biên, label, keyboard; dùng route + engine date arithmetic.
- **Đầu ra (Deliverables):** `apps/web/src/components/calendar/DateNavigator/; tests/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [ ] Tất cả nút làm đúng tác vụ, validate selection.
- [ ] không tràn hoặc mất focus.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-21`): Dependencies `W01`, `W02`, `C12` đã `DONE`. Giao Developer Agent triển khai `apps/web/src/components/calendar/DateNavigator/` (3 chế độ `day` | `month` | `year`, nút Trước/Sau/Hôm nay|Năm nay, Picker ngày/tháng/năm có validate & chặn chọn ngoài `[minSolarYear..maxSolarYear]`, disabled biên `1901-01-01` & `2100-12-31`, label rõ ràng, touch target `>= 44px`, keyboard/focus-visible không tràn `360–1440px`, tuân thủ Boundary Rule 2 không import `@lich-viet/calendar-engine` trực tiếp trong `components/`) + tests.*
