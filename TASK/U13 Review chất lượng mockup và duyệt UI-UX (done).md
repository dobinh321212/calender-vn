# U13 — Review chất lượng mockup và duyệt UI/UX

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `S`
- **Depends on:** U12

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** So sánh prototype với từng SCR/AC; review typography, bố cục, navigation, nguồn/license assets, data mapping; thu feedback và sửa các lỗi.
- **Đầu ra (Deliverables):** `docs/reviews/ui-ux-review.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Chủ dự án duyệt phiên bản mockup.
- [x] asset manifest và screen specs đồng bộ, vấn đề chưa duyệt thành blocker rõ.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 5. Yêu cầu Thiết kế UI/UX & Prompt Tạo Ảnh (Dành cho Chủ dự án)
- **Màn hình / Phạm vi:** `UI/UX Final Review & Asset Manifest` (Design Gate UI/UX)
- **Lưu ý khi thực hiện:** Khi triển khai đến task này, **AI phải thông báo và yêu cầu Chủ dự án tạo/cung cấp hoặc duyệt ảnh design/mockup** trước khi chốt tài liệu hoặc chuyển tiếp.
- **Quy chuẩn màu & font (Proposed):** Nền kem `#F8F5EF`, card trắng `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, chữ `#232522`, font `Be Vietnam Pro`, Light Mode, nhãn `"Minh họa"` nếu dùng ngày mẫu.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-18`): Tổng hợp kiểm định toàn bộ `U01`–`U12` (`SCR-00`–`SCR-07`, `18` assets trong `manifest.md`, `responsive-a11y.md`, `state-matrix.md`, `docs/design/prototype/`), xuất báo cáo `docs/reviews/ui-ux-review.md` ở trạng thái **`IN_REVIEW`** (vì `U13` là Exit Gate Phase U đòi hỏi Chủ dự án nghiệm thu cuối cùng trước `G01`/`G02`, tuyệt đối không tự duyệt `DONE`).*
- *Bàn giao Developer (`IN_REVIEW`, `2026-12-18`):*
  - **Deliverables đã tạo/cập nhật:**
    - [docs/reviews/ui-ux-review.md](../docs/reviews/ui-ux-review.md) *(báo cáo tổng hợp kiểm định Phase U & danh sách `BLK-U13-01`..`03` / `DEF-U13-01`..`04`)*
    - [docs/design/assets/manifest.md](../docs/design/assets/manifest.md) *(đồng bộ `U02`–`U13`, bổ sung `AST-PROTO-01`, sửa liên kết gãy)*
    - [docs/design/responsive-a11y.md](../docs/design/responsive-a11y.md) *(sửa liên kết gãy tới `TASK/U11`)*
  - **Kết quả Reviewer Agent (`IN_REVIEW`, `2026-12-18`):** **Reviewer Agent [`67f2c6ce`] đã kiểm tra độc lập vòng 1/3 `APPROVED` về mặt kỹ thuật & tài liệu** (`30/30` route prototype render chuẩn, `18/18` SHA-256 asset khớp, `50/50` CSS variables khớp, `690/690` links hợp lệ trên `38` file, `0` code/DB trước `G02`) và giữ nguyên `requires_owner_approval: true`. Đã lập [docs/reviews/phase-U-summary.md](../docs/reviews/phase-U-summary.md).
  - **Phê duyệt Exit Gate `U13` (`DONE`, `2026-12-18`):** Chủ dự án đã chính thức phê duyệt Exit Gate `U13` (`BLK-U13-01`, `BLK-U13-02`, `BLK-U13-03`). Đã đồng bộ `docs/reviews/ui-ux-review.md`, `docs/reviews/phase-U-summary.md`, `docs/design/assets/manifest.md`, `docs/adr/ADR-009.md`, `docs/adr/index.md`, `docs/project/decision-log.md`, `docs/MASTER_DESIGN.md`, `docs/PLAN TASK.md`, `docs/project/task-log.md`, `TASK/README.md`, và chuyển `U13` → `DONE` để mở khóa `G01` → `G02`.
