# U02 — Thiết kế nhận diện và design tokens

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `inprogress` (`IN_PROGRESS` — chờ Chủ dự án chọn concept & tạo/duyệt hình ảnh UI)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** U01

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Đề xuất 2–3 concept riêng, palette đỏ son/kem hoặc phương án khác, font tiếng Việt, spacing, grid, radius, logo/icon; review license/contrast.
- **Đầu ra (Deliverables):** `docs/design/design-system.md; docs/design/assets/manifest.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [ ] Chủ dự án chọn concept.
- [ ] token semantic và sample UI có thể tái sử dụng.
- [ ] không sao chép giao diện.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 5. Yêu cầu Thiết kế UI/UX & Prompt Tạo Ảnh (Dành cho Chủ dự án)
- **Màn hình / Phạm vi:** `Design System & Brand Concept` (NFR-06, NFR-07, Mục 11 MASTER_DESIGN)
- **Lưu ý khi thực hiện:** Khi triển khai đến task này, **AI phải thông báo và yêu cầu Chủ dự án tạo/cung cấp hoặc duyệt ảnh design/mockup** trước khi chốt tài liệu hoặc chuyển tiếp.
- **Quy chuẩn màu & font (Proposed):** Nền kem `#F8F5EF`, card trắng `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, chữ `#232522`, font `Be Vietnam Pro`, Light Mode, nhãn `"Minh họa"` nếu dùng ngày mẫu.

### Prompt tạo ảnh Desktop (`1440px`)
```text
Modern Vietnamese Perpetual Calendar (Lịch Việt) design system moodboard and UI kit, warm cream paper background #F8F5EF, cinnabar red primary #A52B33, muted bronze gold accent #A77C3A, dark charcoal text #232522, Be Vietnam Pro clean Vietnamese typography, buttons, calendar cells, date cards, badges, light mode, minimalist editorial aesthetic, high contrast WCAG AA, flat UI presentation.
```

### Prompt tạo ảnh Mobile Web (`390px`)
```text
Mobile UI component sheet for Vietnamese Perpetual Calendar (Lịch Việt), 390px width, warm cream #F8F5EF, cinnabar red #A52B33, touch-friendly 44px buttons, date navigator, lunar/solar card components, clean Vietnamese typography, light mode.
```

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang tạm dừng (`IN_PROGRESS`) tại bước yêu cầu Chủ dự án chọn concept và tạo/cung cấp hoặc duyệt hình ảnh UI Desktop (`1440px`) & Mobile (`390px`) theo Mục 5 trước khi triển khai `docs/design/design-system.md` và `docs/design/assets/manifest.md`.*
