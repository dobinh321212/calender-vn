# U02 — Thiết kế nhận diện và design tokens

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `done` (`DONE`)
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
- [x] Chủ dự án chọn concept *(đã phê duyệt `Modern Vietnamese Calendar` + 2 ảnh moodboard tham chiếu ngày `2026-12-18`)*.
- [x] token semantic và sample UI có thể tái sử dụng *(hoàn thiện trong `docs/design/design-system.md` & `docs/adr/ADR-009.md` kèm kiểm định contrast WCAG 2.2 AA)*.
- [x] không sao chép giao diện *(thiết kế gốc Modern Vietnamese Calendar, asset manifest & license kiểm tra tại `docs/design/assets/manifest.md`)*.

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
- **Trạng thái:** `DONE` (2026-12-18 — Chủ dự án đã phê duyệt định hướng Design System `U02` (`Modern Vietnamese Calendar`) + 2 ảnh moodboard tham chiếu; **Reviewer Agent [`e8e1d09b`] đã `APPROVED` vòng 1/1**, đạt 3/3 AC, khớp 23/23 cặp màu WCAG 2.2 AA và `0` production code trước `G02`). *(Ghi chú minor: bổ sung biến CSS `--lv-space-10` và `--lv-space-16` vào `:root` khi triển khai `U03`/`W01`).*
- **Quyết định & Yêu cầu đã được Chủ dự án chốt cho `U02`:**
  1. **Concept:** `Modern Vietnamese Calendar`.
  2. **Palette & Chế độ:** Light Mode; đỏ son (`#A52B33`), kem giấy (`#F8F5EF`), trắng (`#FFFFFF`), vàng đồng (`#A77C3A`), chữ charcoal (`#232522`) — cần kiểm định contrast WCAG 2.2 AA (lưu ý nếu vàng đồng `#A77C3A` không đủ `4.5:1` cho chữ nhỏ thì chỉ dùng trang trí/nét/lớn và quy định token chữ tương phản chuẩn thay thế).
  3. **Typography:** Font `Be Vietnam Pro`, **self-hosted** (`next/font` / WOFF2 nội bộ, đồng bộ CSP `S14`).
  4. **Responsive:** Desktop / Tablet / Mobile Web (`360px`–`1440px+`).
  5. **Logo tạm thời:** Biểu tượng **lịch kết hợp trăng khuyết theo moodboard Desktop** (`docs/design/assets/moodboard-desktop.jpg`), **thống nhất trên mọi thiết bị** (khắc phục sự khác biệt logo giữa bản Desktop và Mobile).
  6. **Họa tiết văn hóa Việt Nam:** Sử dụng **tiết chế** (làm điểm nhấn nhẹ, không làm rối hoặc giảm tương phản nội dung).
  7. **Tài liệu tham chiếu hình ảnh đã lưu trong repo:**
     - [docs/design/assets/moodboard-desktop.jpg](../docs/design/assets/moodboard-desktop.jpg) (`sha256: a95c2a1ae5c21fa938e1668c3161b8c4101698cfe6b25ae43d566354abd47da8`)
     - [docs/design/assets/moodboard-mobile.jpg](../docs/design/assets/moodboard-mobile.jpg) (`sha256: 3ab914f20f92e3a99509ec59cd19c220b4af466630f8865e63b2238a1d3ba18f`)
  8. **Ràng buộc dữ liệu & Khắc phục lỗi moodboard AI:**
     - **Tuyệt đối không sao chép dữ liệu ngày âm/dương minh họa từ 2 ảnh** (ảnh chỉ là moodboard tham chiếu, ngày mẫu `17/03/2025` / `17/06/2025` / `Kỷ Mão` chưa được kiểm chứng và không dùng làm fixture).
     - Ghi nhận rõ các điểm moodboard AI chưa chuẩn để khắc phục ở UI chính thức: lưới tháng Desktop thiếu ngày `31/03`, logo hai bản khác nhau (chốt dùng bản Desktop), và thanh điều hướng Mobile ở ảnh mẫu chỉ có 3 mục (trong khi điều hướng chính thức `U01` dùng Mobile Top Bar + Accessible Drawer đủ `5` mục MVP).
  9. **Chuẩn hóa bắt buộc trong `design-system.md` & `assets/manifest.md`:** Trạng thái `selected`, `today`, `holiday`, `disabled`, `hover`, `focus`, `error` (và `unavailable`/`outside-month`); kiểm tra contrast WCAG AA, kích thước nút bấm (`>= 44x44px` trên mobile), khả năng điều hướng bàn phím; hoàn thiện design tokens, typography, spacing, component specifications và asset manifest. Không viết production code trước `G02`.
