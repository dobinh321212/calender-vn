# Hệ thống Thiết kế & Design Tokens (`Modern Vietnamese Calendar`) — Lịch Việt

- **Task ID:** `U02` — Thiết kế nhận diện và design tokens *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Concept `Modern Vietnamese Calendar`, palette, typography `Be Vietnam Pro`, Light Mode, logo tờ lịch + trăng khuyết theo moodboard Desktop và 2 ảnh moodboard tham chiếu đã được Chủ dự án duyệt tại `U02` ngày `2026-12-18`; đang chờ Reviewer Agent kiểm tra độc lập trước khi chuyển sang `U03`–`U13` và Gate `U13`/`G02`)*
- **Ràng buộc Giai đoạn Design:** Tài liệu này chỉ đặc tả nhận diện, design tokens, quy chuẩn accessibility/contrast và contract sample UI **trước Design Gate `G02`**. **KHÔNG** tạo production CSS/TSX trong `apps/web/`, **KHÔNG** tạo database thật, và **KHÔNG** sao chép hay bịa dữ liệu ngày âm/Can Chi/tiết khí/giờ hoàng đạo/ngày lễ.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — Phần C §10–§14)
  - [02-ui-ux-design.md](../02-ui-ux-design.md) & [flows.md](./flows.md) (`U01` — `DONE`)
  - [ADR-009.md](../adr/ADR-009.md) *(Chi tiết quyết định UI/UX, Palette, Font CSP)*
  - [security-operations.md](./security-operations.md) (`S14` — `D-S14-01`: self-hosted font & CSP `font-src 'self'`)
  - [assets/manifest.md](./assets/manifest.md) *(Đồng đầu ra của `U02`)*
  - Ảnh moodboard tham chiếu đã lưu trong repo:
    - [moodboard-desktop.jpg](./assets/moodboard-desktop.jpg) (`1008×703`, `sha256: a95c2a1ae5c21fa938e1668c3161b8c4101698cfe6b25ae43d566354abd47da8`)
    - [moodboard-mobile.jpg](./assets/moodboard-mobile.jpg) (`517×693`, `sha256: 3ab914f20f92e3a99509ec59cd19c220b4af466630f8865e63b2238a1d3ba18f`)

---

## 1. Đề xuất Concept, Lựa chọn Nhận diện & Quy tắc Khắc phục Moodboard AI

### 1.1 So sánh 3 Concept Đề xuất (Nguyên bản, Không Sao chép)

| Tiêu chí | Phương án A (Đã chọn): **`Modern Vietnamese Calendar`** | Phương án B: `Heritage Woodblock` | Phương án C: `Minimalist Utility` |
|---|---|---|---|
| **Cảm hứng thị giác** | Giấy lịch truyền thống tối giản hiện đại: nền kem giấy ấm (`#F8F5EF`), đỏ son (`#A52B33`), vàng đồng tiết chế (`#A77C3A`), chữ than (`#232522`). | Tranh khắc gỗ dân gian, giấy dó sẫm, tiêu đề serif trang trí, viền hoa văn đậm. | Bảng tra cứu trung tính trắng/xám lạnh, màu nhấn xanh chàm. |
| **Typography** | `Be Vietnam Pro` (sans-serif tối ưu dấu tiếng Việt, `tabular-nums`, self-hosted). | Kết hợp Serif + Sans; chữ số nhỏ dễ rối ở lưới lịch 360px. | Inter / System UI; thiếu chất liệu văn hóa Việt Nam. |
| **Khả năng đọc & WCAG** | Tương phản cao (`14.2:1`–`15.45:1`), không gian thoáng, thân thiện người lớn tuổi. | Nền giấy sẫm + họa tiết nền dễ làm giảm tương phản chữ phụ. | Đọc tốt nhưng mờ nhạt về nhận diện thương hiệu *Lịch Việt*. |
| **Tốc độ quét Mobile (`360px`)** | Cao — lưới 7 cột rõ, chỉ dùng họa tiết viền tiết chế ở mép trang. | Trung bình — khung viền dày chiếm diện tích màn hình hẹp. | Cao. |
| **Quyết định Chủ dự án** | **`APPROVED` tại `U02` (2026-12-18)** | Loại | Loại |

### 1.2 Quy tắc Tham chiếu Ảnh Moodboard & Khắc phục Sai lệch AI

Hai ảnh `moodboard-desktop.jpg` và `moodboard-mobile.jpg` là **tư liệu tham chiếu thị giác** do Chủ dự án duyệt cho concept `Modern Vietnamese Calendar`. Khi chuyển sang đặc tả màn hình (`U03`–`U12`) và triển khai code (`W01`–`W15`), bắt buộc tuân thủ 4 quy tắc sau:

1. **Cấm sao chép dữ liệu lịch từ ảnh moodboard:** Các ngày xuất hiện trong ảnh (`17/03/2025`, `18/02/Ất Tỵ`, `17/06/2025`, `12/05`, `Kỷ Mão`) chỉ là chữ minh họa do công cụ AI sinh ảnh tạo ra (`Minh họa`), **chưa qua kiểm chứng thuật toán/nguồn** và **tuyệt đối không dùng làm fixture hay dữ liệu mẫu có tính khẳng định**.
2. **Sửa lỗi lưới tháng Desktop (`31/03`):** Trong `moodboard-desktop.jpg`, lưới "Tháng 3 năm 2025" bị dừng ở ngày `30` (thiếu ngày `31/03`). Trên UI thật (`SCR-03`, `U06`), toàn bộ số ngày `28–31`, offset Thứ Hai–Chủ nhật và ngày âm phải sinh 100% từ `CalendarEngine` đã pass fixture (`C02`–`C05`, `C11`).
3. **Thống nhất Logo toàn hệ thống:** `moodboard-desktop.jpg` dùng biểu tượng **tờ lịch kết hợp trăng khuyết**, còn `moodboard-mobile.jpg` vẽ trăng khuyết + mây. Theo quyết định của Chủ dự án tại `TASK/U02` §6, **biểu tượng tờ lịch + trăng khuyết (bản Desktop)** là nhận diện thống nhất trên mọi kích thước màn hình (`Desktop`, `Tablet`, `Mobile`).
4. **Thống nhất Điều hướng Mobile (`U01`):** `moodboard-mobile.jpg` chỉ vẽ thanh đáy 3 mục (`Lịch tháng`, `Lịch năm`, `Hôm nay`). Theo IA đã duyệt tại `U01` ([02-ui-ux-design.md §3.2](../02-ui-ux-design.md)), Mobile dùng **Top Bar (`Lịch Việt` · `Đổi ngày` · `☰ Menu`) + Accessible Drawer** chứa đầy đủ **5 mục MVP** (`Hôm nay`, `Lịch tháng`, `Lịch năm`, `Đổi ngày`, `Ngày lễ`) và 2 trang minh bạch (`Giới thiệu`, `Chính sách`), tuyệt đối không chèn mục `P1`–`P3`.

---

## 2. Hệ thống Màu sắc (Color Tokens) & Kiểm định Contrast WCAG 2.2 AA

### 2.1 Bảng màu Gốc (Primitive Palette)

| Token Gốc | Giá trị Hex | Tên gọi & Vai trò |
|---|---|---|
| `--lv-palette-cream-50` | `#F8F5EF` | Kem giấy ấm — nền trang chủ đạo |
| `--lv-palette-cream-100` | `#F4EFE7` | Kem trầm — nền khối phụ / ô ngoài tháng |
| `--lv-palette-cream-200` | `#EFECE6` | Kem xám — nền trạng thái vô hiệu hóa (`disabled`) |
| `--lv-palette-cream-300` | `#E1DBD0` | Viền giấy — divider, đường kẻ lưới |
| `--lv-palette-taupe-500` | `#8C857A` | Viền điều khiển — input/select/button outline đạt tương phản UI `>= 3.0:1` |
| `--lv-palette-white` | `#FFFFFF` | Trắng tinh — bề mặt card, panel, ô lịch |
| `--lv-palette-charcoal-900` | `#232522` | Than mực — chữ chính |
| `--lv-palette-charcoal-700` | `#5F625B` | Than trung — chữ phụ, mô tả |
| `--lv-palette-charcoal-600` | `#686B64` | Than nhạt kiểm định — chữ ô ngoài tháng (`>= 4.5:1` trên trắng & kem) |
| `--lv-palette-charcoal-500` | `#767972` | Xám than — chữ `disabled` (`>= 3.0:1` trên `#EFECE6`) |
| `--lv-palette-cinnabar-600` | `#A52B33` | Đỏ son chủ đạo — CTA chính, ngày đang chọn, số ngày nổi bật, vòng Hôm nay |
| `--lv-palette-cinnabar-700` | `#84232A` | Đỏ son đậm — hover CTA |
| `--lv-palette-cinnabar-800` | `#6D1C21` | Đỏ son sâu — active/pressed CTA |
| `--lv-palette-cinnabar-750` | `#8A3438` | Đỏ gạch trầm — chữ Chủ nhật / cuối tuần |
| `--lv-palette-cinnabar-50` | `#F9E9E8` | Đỏ son phấn — nền nhẹ highlight/badge |
| `--lv-palette-bronze-500` | `#A77C3A` | Vàng đồng trang trí — đường nét, họa tiết tiết chế, border nhấn (KHÔNG dùng cho chữ nhỏ) |
| `--lv-palette-bronze-700` | `#7B5822` | Vàng đồng đậm — chữ & badge vàng đồng đạt chuẩn `>= 4.5:1` |
| `--lv-palette-bronze-50` | `#F7F0E2` | Vàng kem phấn — nền badge ngày lễ / truyền thống |
| `--lv-palette-jade-700` | `#24664C` | Xanh ngọc — thành công / trạng thái `verified` / giờ tốt |
| `--lv-palette-jade-50` | `#EAF4EF` | Xanh ngọc phấn — nền thông báo thành công |
| `--lv-palette-amber-700` | `#8A5300` | Hổ phách đậm — cảnh báo |
| `--lv-palette-amber-50` | `#FEF5E6` | Hổ phách phấn — nền cảnh báo |
| `--lv-palette-cobalt-700` | `#125799` | Xanh chàm — thông tin (`info`) |
| `--lv-palette-cobalt-600` | `#1268B3` | Xanh tiêu điểm — vòng `focus-visible` |
| `--lv-palette-cobalt-50` | `#EAF3FC` | Xanh phấn — nền thông tin |
| `--lv-palette-crimson-700` | `#B42318` | Đỏ lỗi — validation error, HTTP error |
| `--lv-palette-crimson-50` | `#FDECEC` | Đỏ phấn lỗi — nền trường/banner lỗi |

### 2.2 Semantic Tokens (Light Mode — `P0` Bắt buộc)

| Nhóm | Semantic Token | Giá trị | Mục đích sử dụng |
|---|---|---|---|
| **Nền & Bề mặt** | `--lv-color-bg` | `#F8F5EF` | Nền toàn trang (`body`) |
| | `--lv-color-surface` | `#FFFFFF` | Card chính, `DayHero`, `DayDetailPanel`, ô lịch tháng |
| | `--lv-color-surface-muted` | `#F4EFE7` | Khối thông tin phụ (`SourceNote`), ô ngoài tháng |
| | `--lv-color-surface-hover` | `#F2ECE1` | Trạng thái hover của nút nhẹ (`Soft/Ghost`) và ô lịch mặc định |
| **Chữ** | `--lv-color-text-primary` | `#232522` | Tiêu đề, ngày dương, nội dung chính |
| | `--lv-color-text-secondary` | `#5F625B` | Nhãn phụ, mô tả, ngày âm thường trong ô lịch |
| | `--lv-color-text-outside` | `#686B64` | Ngày thuộc tháng liền kề trong lưới 7 cột |
| | `--lv-color-text-disabled` | `#767972` | Chữ trên control/ô `disabled` |
| | `--lv-color-text-on-primary` | `#FFFFFF` | Chữ/icon trên nền `--lv-color-primary` |
| | `--lv-color-text-accent` | `#7B5822` | Chữ/nhãn màu đồng (thay `#A77C3A` để đạt AA `>= 4.5:1`) |
| **Viền & Focus** | `--lv-color-border-subtle` | `#E1DBD0` | Đường phân cách card, viền ô lịch thường |
| | `--lv-color-border-control` | `#8C857A` | Viền input, select, nút phụ outline (đạt `>= 3.0:1` WCAG 1.4.11) |
| | `--lv-color-focus-ring` | `#1268B3` | Outline `2px solid` (`offset: 2px`) cho mọi phần tử tương tác |
| **Thương hiệu & Lịch** | `--lv-color-primary` | `#A52B33` | Nút chính, số ngày hero, nền ô `selected`, viền ô `today` |
| | `--lv-color-primary-hover` | `#84232A` | Hover nút chính / link CTA |
| | `--lv-color-primary-active` | `#6D1C21` | Pressed/Active nút chính |
| | `--lv-color-primary-soft` | `#F9E9E8` | Nền badge `Hôm nay`, nền nhấn nhẹ |
| | `--lv-color-accent-decor` | `#A77C3A` | Đường gạch trang trí, họa tiết tiết chế, heading lớn (`>= 18pt bold`) |
| | `--lv-color-accent-soft` | `#F7F0E2` | Nền badge ngày lễ / ngày truyền thống |
| | `--lv-color-weekend` | `#8A3438` | Nhãn cột `CN` (và chữ số Chủ nhật trong ô không chọn) |
| **Trạng thái Phản hồi** | `--lv-color-success` / `-soft` | `#24664C` / `#EAF4EF` | Thông báo thành công (`Đã sao chép`), `verified`, giờ tốt |
| | `--lv-color-info` / `-soft` | `#125799` / `#EAF3FC` | Banner giải thích (`?day` fallback, ghi chú tham khảo) |
| | `--lv-color-warning` / `-soft` | `#8A5300` / `#FEF5E6` | Cảnh báo dữ liệu chưa sẵn sàng (`unavailable`), biên năm |
| | `--lv-color-danger` / `-soft` | `#B42318` / `#FDECEC` | Lỗi form (`422`), lỗi trang (`404`/`500`/`503`) |
| | `--lv-color-disabled-bg` | `#EFECE6` | Nền nút hoặc ô ngày ngoài phạm vi (`disabled`) |

### 2.3 Bảng Kiểm định Tương phản WCAG 2.2 AA (Đo trực tiếp)

Mọi cặp màu chữ thường phải đạt tối thiểu **`4.5:1`**, chữ lớn (`>= 24px` thường hoặc `>= 18.67px` đậm) và thành phần UI/viền tương tác (WCAG 1.4.11) đạt tối thiểu **`3.0:1`**:

| Cặp màu (`Foreground` / `Background`) | Mã Hex | Tỷ lệ đo thực tế | Chuẩn WCAG 2.2 AA | Kết luận & Quy tắc áp dụng |
|---|---|---|---|---|
| `text-primary` / `bg` | `#232522` / `#F8F5EF` | **`14.20 : 1`** | `>= 4.5:1` | **PASS (AAA)** — Chữ chính trên nền trang |
| `text-primary` / `surface` | `#232522` / `#FFFFFF` | **`15.45 : 1`** | `>= 4.5:1` | **PASS (AAA)** — Chữ chính trong card |
| `text-secondary` / `bg` | `#5F625B` / `#F8F5EF` | **`5.70 : 1`** | `>= 4.5:1` | **PASS** — Chữ phụ trên nền trang |
| `text-secondary` / `surface` | `#5F625B` / `#FFFFFF` | **`6.20 : 1`** | `>= 4.5:1` | **PASS** — Chữ phụ/ngày âm trong card & ô lịch |
| `text-secondary` / `surface-muted` | `#5F625B` / `#F4EFE7` | **`5.42 : 1`** | `>= 4.5:1` | **PASS** — Chữ phụ trong `SourceNote` |
| `text-outside` / `surface` | `#686B64` / `#FFFFFF` | **`5.42 : 1`** | `>= 4.5:1` | **PASS** — Chữ ô tháng liền kề |
| `text-outside` / `surface-muted` | `#686B64` / `#F4EFE7` | **`4.73 : 1`** | `>= 4.5:1` | **PASS** — Chữ ô tháng liền kề có nền trầm |
| `primary` / `bg` | `#A52B33` / `#F8F5EF` | **`6.45 : 1`** | `>= 4.5:1` | **PASS** — Số ngày/link đỏ son trên nền kem |
| `primary` / `surface` | `#A52B33` / `#FFFFFF` | **`7.02 : 1`** | `>= 4.5:1` | **PASS** — Số ngày hero, nút phụ outline, viền `today` |
| `primary` / `primary-soft` | `#A52B33` / `#F9E9E8` | **`5.96 : 1`** | `>= 4.5:1` | **PASS** — Badge `Hôm nay` |
| `white` / `primary` | `#FFFFFF` / `#A52B33` | **`7.02 : 1`** | `>= 4.5:1` | **PASS** — Chữ trắng trên nút chính & ô `selected` |
| `white` / `primary-hover` | `#FFFFFF` / `#84232A` | **`9.31 : 1`** | `>= 4.5:1` | **PASS (AAA)** — Hover nút chính |
| `weekend` / `surface` | `#8A3438` / `#FFFFFF` | **`7.99 : 1`** | `>= 4.5:1` | **PASS** — Chủ nhật trên nền trắng |
| `accent-decor` / `bg` | `#A77C3A` / `#F8F5EF` | **`3.45 : 1`** | `>= 4.5:1` (**FAIL** chữ nhỏ) / `>= 3.0:1` (**PASS** nét/lớn) | **CHỈ DÙNG TRANG TRÍ / ĐƯỜNG NÉT / TIÊU ĐỀ LỚN** |
| `accent-decor` / `surface` | `#A77C3A` / `#FFFFFF` | **`3.76 : 1`** | `>= 4.5:1` (**FAIL** chữ nhỏ) / `>= 3.0:1` (**PASS** nét/lớn) | **CẤM DÙNG CHO CHỮ NHỎ `<= 16px`** |
| `accent-text` / `bg` | `#7B5822` / `#F8F5EF` | **`5.92 : 1`** | `>= 4.5:1` | **PASS** — Thay thế `#A77C3A` cho chữ/nhãn màu đồng |
| `accent-text` / `accent-soft` | `#7B5822` / `#F7F0E2` | **`5.68 : 1`** | `>= 4.5:1` | **PASS** — Badge `Ngày lễ` / `Tháng nhuận` tông đồng |
| `success` / `success-soft` | `#24664C` / `#EAF4EF` | **`6.07 : 1`** | `>= 4.5:1` | **PASS** — Banner thành công / `verified` |
| `info` / `info-soft` | `#125799` / `#EAF3FC` | **`6.57 : 1`** | `>= 4.5:1` | **PASS** — Banner thông tin |
| `warning` / `warning-soft` | `#8A5300` / `#FEF5E6` | **`5.85 : 1`** | `>= 4.5:1` | **PASS** — Banner cảnh báo / `unavailable` |
| `danger` / `danger-soft` | `#B42318` / `#FDECEC` | **`5.76 : 1`** | `>= 4.5:1` | **PASS** — Banner & input lỗi (`422`) |
| `focus-ring` / `surface` | `#1268B3` / `#FFFFFF` | **`5.74 : 1`** | `>= 3.0:1` (UI) | **PASS** — Vòng focus bàn phím trên card |
| `border-control` / `surface` | `#8C857A` / `#FFFFFF` | **`3.65 : 1`** | `>= 3.0:1` (UI 1.4.11) | **PASS** — Viền input/select/nút outline |

### 2.4 Chuẩn bị Kiến trúc Token cho Dark Mode (`P1` — Chưa bật ở MVP)

Theo `A01` & `ADR-009`, **MVP (`P0`) chỉ phát hành Light Mode** và **không có nút chuyển Dark Mode** trong UI. Hệ thống token chỉ chuẩn bị sẵn quy ước ánh xạ semantic cho giai đoạn `P1` (`X04`) dưới selector `[data-theme="dark"]` (tông nền than ấm `#171614`, surface `#21201D`, chữ trắng ngà `#F2EFE9`, đỏ son sáng tương phản `#E06B70`) để không phải đổi tên biến semantic khi nâng cấp sau MVP.

---

## 3. Typography & Khả năng Đọc Tiếng Việt (`Be Vietnam Pro` Self-Hosted)

### 3.1 Cấu hình Font & Tuân thủ CSP (`D-S14-01`)

- **Font chính thức:** `Be Vietnam Pro` (Google Fonts / SIL Open Font License 1.1), thiết kế tối ưu dấu thanh tiếng Việt và độ thoáng giữa các ký tự có dấu kép (vd: `ế`, `ộ`, `ử`, `ư`, `đ`).
- **Chiến lược tải font (Bắt buộc self-host):** Nạp qua `next/font/google` (tự tải & đóng gói WOFF2 local lúc build tại `/_next/static/media`) hoặc WOFF2 nội bộ; **tuyệt đối không gọi `fonts.googleapis.com` hay `fonts.gstatic.com` lúc runtime**, giữ nguyên CSP `font-src 'self'` (`security-operations.md` §3.2).
- **Subsets & Weights tối giản (tối ưu LCP/CLS):** Subsets `["vietnamese", "latin"]`; Weights `400` (Regular), `500` (Medium), `600` (SemiBold), `700` (Bold); `display: "swap"`.
- **Fallback stack:** `'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`.
- **Chữ số thẳng hàng:** Áp dụng `font-variant-numeric: tabular-nums` (`--lv-font-numeric: tabular-nums`) cho ngày lớn, ô lịch tháng/năm, giờ hoàng đạo và kết quả đổi ngày.

### 3.2 Thang đo Chữ (Type Scale Tokens)

> **Quy tắc sàn tối thiểu:** Không dùng cỡ chữ nhỏ hơn `12px` (`0.75rem`) cho nội dung có nghĩa hoặc số âm lịch có dấu tiếng Việt; độ rộng dòng văn bản dài (`SCR-07` `/gioi-thieu`, `/chinh-sach`) giới hạn `max-width: 70ch`.

| Token | Desktop (`>= 1024px`) | Mobile (`360px`–`639px`) | Weight | Line-Height | Tracking | Ứng dụng thực tế |
|---|---|---|---|---|---|---|
| `--lv-type-display-date` | `80px` (`5rem`) | `56px` (`3.5rem`) | `700` | `1.0` | `-0.03em` | Số ngày dương lớn trong `DayHero` (`SCR-01`, `SCR-02`) |
| `--lv-type-h1` | `32px` (`2rem`) | `24px` (`1.5rem`) | `700` | `1.25` | `-0.02em` | Tiêu đề chính mỗi trang (`<h1>` duy nhất/trang) |
| `--lv-type-h2` | `24px` (`1.5rem`) | `20px` (`1.25rem`) | `700` | `1.3` | `-0.015em` | Tiêu đề khối (`Lịch tháng`, `Thông tin ngày`, `Ngày lễ`) |
| `--lv-type-h3` | `18px` (`1.125rem`) | `18px` (`1.125rem`) | `600` | `1.35` | `-0.01em` | Tiêu đề card nhỏ, tháng trong `SCR-04` |
| `--lv-type-h4` | `16px` (`1rem`) | `16px` (`1rem`) | `600` | `1.4` | `0` | Nhãn nhóm trong `DayDetailPanel`, bảng giờ |
| `--lv-type-body` | `16px` (`1rem`) | `16px` (`1rem`) | `400` | `1.6` | `0` | Nội dung giải thích, danh sách sự kiện, form input |
| `--lv-type-label` | `14px` (`0.875rem`) | `14px` (`0.875rem`) | `500`–`600` | `1.4` | `0` | Nhãn trường form, nút nhỏ, breadcrumb, ngày âm ở hero phụ |
| `--lv-type-cell-solar` | `18px` (`1.125rem`) | `16px` (`1rem`) | `600`–`700` | `1.2` | `0` | Số dương lịch trong ô `SCR-03` |
| `--lv-type-cell-lunar` | `13px` (`0.8125rem`) | `12px` (`0.75rem`) | `400`–`500` | `1.2` | `0` | Số âm lịch & `1/M` trong ô `SCR-03` |
| `--lv-type-caption` | `12px` (`0.75rem`) | `12px` (`0.75rem`) | `500` | `1.35` | `0.01em` | Badge nhỏ, chú giải, `SourceNote` |

---

## 4. Spacing, Layout Grid, Breakpoints, Radius, Shadow & Motion

### 4.1 Spacing Scale (Bội số `4px`)

| Token | Giá trị | Công dụng chính |
|---|---|---|
| `--lv-space-1` | `4px` (`0.25rem`) | Khoảng cách giữa số dương và số âm trong ô lịch, khoảng icon nhỏ |
| `--lv-space-2` | `8px` (`0.5rem`) | Gap giữa các badge, padding nội bộ chip/tab |
| `--lv-space-3` | `12px` (`0.75rem`) | Gap giữa nút điều hướng, padding ngang mobile |
| `--lv-space-4` | `16px` (`1rem`) | Padding card mobile, gap giữa các ô form |
| `--lv-space-5` | `20px` (`1.25rem`) | Padding card tablet / desktop vừa |
| `--lv-space-6` | `24px` (`1.5rem`) | Padding card desktop, gap cột lưới chính (`SCR-01`, `SCR-03`) |
| `--lv-space-8` | `32px` (`2rem`) | Khoảng cách giữa các section chính |
| `--lv-space-10` | `40px` (`2.5rem`) | Khoảng đệm trên/dưới khu vực nội dung |
| `--lv-space-12` | `48px` (`3rem`) | Khoảng cách tách Footer với phần nội dung |
| `--lv-space-16` | `64px` (`4rem`) | Khoảng đệm lớn desktop (`>= 1280px`) |

### 4.2 Breakpoints & Container Grid (`360px`–`1440px+`)

| Breakpoint Token | Khoảng chiều rộng | Cấu trúc cột & Padding ngang | Quy tắc chống tràn (`NFR-07`) |
|---|---|---|---|
| `xs` (Mobile chuẩn) | `360px` – `639px` | 1 cột, padding ngang `12px` (ở `360px`) / `16px` (`>= 390px`) | Lưới tháng giữ đủ 7 cột (`grid-template-columns: repeat(7, minmax(0, 1fr))`), `min-width: 0` trên mọi grid item, không scroll ngang. |
| `sm` (Mobile lớn) | `640px` – `767px` | 1 cột (hoặc 2 cột cho `SCR-04` mini-months), padding `16px` | Đảm bảo nút & ô ngày đủ vùng chạm `>= 44×44px`. |
| `md` (Tablet) | `768px` – `1023px` | 1–2 cột linh hoạt (`SCR-04`: 2–3 cột), padding `24px` | Header vẫn dùng Mobile Top Bar + Drawer tới `1023px` để tránh chật chữ tiếng Việt. |
| `lg` (Desktop nhỏ) | `1024px` – `1279px` | Header ngang 5 mục, bố cục 2 cột (`SCR-01`: 5/7 hoặc 6/6; `SCR-03`: 8/4), padding `24px` | Không cắt chữ menu ở `1024px`. |
| `xl` (Desktop chuẩn) | `>= 1280px` (kiểm thử `1440px`) | Container `--lv-container-max: 1240px` căn giữa, padding `32px` | Không kéo dài card vượt quá `1240px`, giữ khả năng quét mắt thoải mái. |

### 4.3 Border Radius, Elevation & Motion

- **Radius:**
  - `--lv-radius-sm: 8px` (input, select, nút bấm, ô lịch tháng).
  - `--lv-radius-md: 12px` (card nội dung, banner trạng thái, `DayDetailPanel`).
  - `--lv-radius-lg: 16px` (`DayHero`, mobile navigation drawer, modal picker).
  - `--lv-radius-full: 9999px` (pill badge `Hôm nay`, chấm dấu lễ).
- **Border & Elevation (ưu tiên viền giấy mỏng thay cho đổ bóng nặng):**
  - `--lv-border-width: 1px` (card/input mặc định), `--lv-border-focus: 2px` (focus ring).
  - `--lv-shadow-none: none` (ô lịch thường, banner phẳng).
  - `--lv-shadow-card: 0 1px 3px rgba(35, 37, 34, 0.06), 0 1px 2px rgba(35, 37, 34, 0.04)` (`DayHero`, card nổi nhẹ).
  - `--lv-shadow-overlay: 0 10px 25px rgba(35, 37, 34, 0.12)` (DatePicker popover, Mobile Drawer).
- **Touch Target & Motion:**
  - `--lv-touch-min: 44px` (bắt buộc cho nút điều hướng, ô ngày lưới tháng trên mobile, input, link menu).
  - `--lv-transition-fast: 150ms cubic-bezier(0.2, 0, 0, 1)` (hover/focus màu nền, viền).
  - **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` đặt `transition-duration: 0.01ms` và tắt hoàn toàn hiệu ứng trượt drawer/highlight.

---

## 5. Logo, Hệ thống Icon & Họa tiết Văn hóa Tiết chế

### 5.1 Logo Thống nhất (`Lịch Việt`)

- **Hình khối (theo moodboard Desktop đã duyệt):** Tờ lịch bo góc (`#A52B33`) có 2 khuy gài phía trên, bên trong là **trăng khuyết âm bản** (`#FFFFFF`) kết hợp wordmark **`Lịch Việt`** (`Be Vietnam Pro`, Bold `700`, `#232522`).
- **Quy chuẩn kích thước & Semantic HTML:**
  - Kích thước icon mark: `32×32px` trên Desktop Header, `28×28px` trên Mobile Top Bar (nằm trong thẻ `<a>` có vùng chạm tối thiểu `44×44px`).
  - **Không bọc logo trong `<h1>`** để giữ duy nhất một `<h1>` ngữ nghĩa cho tiêu đề trang hiện tại (`SCR-01`–`SCR-07`).
  - Phiên bản đơn sắc: hỗ trợ `currentColor` cho favicon/print.

### 5.2 Hệ thống Icon & Họa tiết Văn hóa Tiết chế

- **Icon giao diện (`lucide-react` hoặc SVG inline tương đương):** Nét đều `1.75px`, kích thước chuẩn `20px` (nút/banner) và `24px` (header/menu). Mọi icon hành động (`‹`, `›`, sao chép, lịch, đóng menu) bắt buộc đi kèm nhãn chữ hoặc `aria-label` tiếng Việt rõ ràng (`"Ngày trước"`, `"Ngày sau"`, `"Mở menu điều hướng"`).
- **Họa tiết Việt Nam tiết chế (chỉ làm điểm nhấn biên):**
  - Lấy cảm hứng nét kỷ hà đồng tâm / cánh chim Lạc / mây tối giản như `moodboard-desktop.jpg`, nhưng **giảm mật độ xuống tối đa 1 điểm nhấn nhẹ** ở góc trên phải của `DayHero` Desktop hoặc đường kẻ phân tách thanh mảnh màu `#A77C3A` ở độ mờ `<= 15%`.
  - **Cấm:** đặt hoa văn chìm phía sau bảng số, ô lịch tháng, chữ `12px–16px` hay banner thông báo; ẩn họa tiết trang trí ở viewport `360px` nếu làm hẹp vùng hiển thị ngày âm/dương.
  - Mọi SVG trang trí bắt buộc gắn `aria-hidden="true"` và `focusable="false"`.

---

## 6. Bộ Token Tái sử dụng & Đặc tả Sample UI (`AC 2`)

> **Lưu ý:** Đoạn CSS Custom Properties dưới đây là **đặc tả kỹ thuật thiết kế (Design Contract)** để sử dụng trong prototype (`U12`) và triển khai vào `apps/web/src/styles/tokens.css` tại `W01` **sau khi qua Gate `G02`**.

### 6.1 Contract CSS Custom Properties (`:root`)

```css
/* Design Token Specification — Lịch Việt (Light Mode P0)
 * Concept: Modern Vietnamese Calendar (U02)
 * Note: Reference spec only prior to Design Gate G02.
 */
:root {
  /* Typography */
  --lv-font-sans: 'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif;
  --lv-font-numeric: tabular-nums;

  /* Colors — Surfaces & Text */
  --lv-color-bg: #F8F5EF;
  --lv-color-surface: #FFFFFF;
  --lv-color-surface-muted: #F4EFE7;
  --lv-color-surface-hover: #F2ECE1;
  --lv-color-text-primary: #232522;
  --lv-color-text-secondary: #5F625B;
  --lv-color-text-outside: #686B64;
  --lv-color-text-disabled: #767972;
  --lv-color-text-on-primary: #FFFFFF;
  --lv-color-text-accent: #7B5822;

  /* Colors — Brand, Borders & Focus */
  --lv-color-primary: #A52B33;
  --lv-color-primary-hover: #84232A;
  --lv-color-primary-active: #6D1C21;
  --lv-color-primary-soft: #F9E9E8;
  --lv-color-accent-decor: #A77C3A;
  --lv-color-accent-soft: #F7F0E2;
  --lv-color-weekend: #8A3438;
  --lv-color-border-subtle: #E1DBD0;
  --lv-color-border-control: #8C857A;
  --lv-color-focus-ring: #1268B3;

  /* Colors — Semantic Feedback */
  --lv-color-success: #24664C;
  --lv-color-success-soft: #EAF4EF;
  --lv-color-info: #125799;
  --lv-color-info-soft: #EAF3FC;
  --lv-color-warning: #8A5300;
  --lv-color-warning-soft: #FEF5E6;
  --lv-color-danger: #B42318;
  --lv-color-danger-soft: #FDECEC;
  --lv-color-disabled-bg: #EFECE6;

  /* Spacing & Layout */
  --lv-space-1: 0.25rem;  /* 4px */
  --lv-space-2: 0.5rem;   /* 8px */
  --lv-space-3: 0.75rem;  /* 12px */
  --lv-space-4: 1rem;     /* 16px */
  --lv-space-5: 1.25rem;  /* 20px */
  --lv-space-6: 1.5rem;   /* 24px */
  --lv-space-8: 2rem;     /* 32px */
  --lv-space-12: 3rem;    /* 48px */
  --lv-container-max: 77.5rem; /* 1240px */
  --lv-touch-min: 2.75rem;     /* 44px */

  /* Radius & Elevation */
  --lv-radius-sm: 0.5rem;   /* 8px */
  --lv-radius-md: 0.75rem;  /* 12px */
  --lv-radius-lg: 1rem;     /* 16px */
  --lv-radius-full: 9999px;
  --lv-shadow-card: 0 1px 3px rgba(35, 37, 34, 0.06), 0 1px 2px rgba(35, 37, 34, 0.04);
  --lv-shadow-overlay: 0 10px 25px rgba(35, 37, 34, 0.12);

  /* Focus & Motion */
  --lv-focus-outline: 2px solid var(--lv-color-focus-ring);
  --lv-focus-offset: 2px;
  --lv-transition-fast: 150ms cubic-bezier(0.2, 0, 0, 1);
}
```

### 6.2 Sample UI & Ma trận Trạng thái Chuẩn (`selected`, `today`, `holiday`, `disabled`, `hover`, `focus`, `error`, `unavailable`, `outside-month`)

#### A. Nút bấm (Button Variants & States)

| Biến thể | Default | Hover | Focus-Visible | Disabled (`disabled` / `aria-disabled`) | Kích thước & Touch Target |
|---|---|---|---|---|---|
| **Chính (`Primary`)** | Nền `#A52B33`, chữ `#FFFFFF`, radius `8px` | Nền `#84232A` | Outline `2px #1268B3`, offset `2px` | Nền `#EFECE6`, chữ `#767972`, không đổi cursor click | `min-height: 44px`, `padding: 10px 18px`, font `15px`–`16px` SemiBold |
| **Phụ (`Secondary`)** | Nền `#FFFFFF`, viền `1px #A52B33`, chữ `#A52B33` | Nền `#F9E9E8` | Outline `2px #1268B3`, offset `2px` | Nền `#EFECE6`, viền `#E1DBD0`, chữ `#767972` | `min-height: 44px`, `padding: 10px 16px` |
| **Nhẹ (`Soft / Ghost`)** | Nền `#F4EFE7` (hoặc trong suốt), chữ `#232522` | Nền `#F2ECE1` | Outline `2px #1268B3`, offset `2px` | Nền `#EFECE6`, chữ `#767972` | `min-height: 44px`, nút icon vuông tối thiểu `44×44px` |

#### B. Trường nhập liệu & Điều hướng ngày (Form Input / Select / DateNavigator)

| Trạng thái | Kiểu hiển thị | Quy tắc Accessibility |
|---|---|---|
| **Default** | Nền `#FFFFFF`, viền `1px solid #8C857A`, chữ `#232522`, cao `>= 44px`, radius `8px` | Luôn gắn `<label for="...">` thật, không dùng placeholder thay label. |
| **Hover** | Viền đậm hơn (`#5F625B`) | Con trỏ chuẩn theo loại control. |
| **Focus** | Viền `#1268B3` + `outline: 2px solid #1268B3; outline-offset: 2px` | Tab order tự nhiên từ trái qua phải, trên xuống dưới. |
| **Error (`422` / Validation)** | Nền `#FDECEC`, viền `2px solid #B42318`, chữ lỗi `#B42318` kèm icon cảnh báo ngay dưới trường | Liên kết `aria-invalid="true"` + `aria-describedby="err-id"`, auto-focus vào trường lỗi đầu tiên khi submit (`AC-05`). |
| **Disabled** | Nền `#EFECE6`, viền `1px solid #E1DBD0`, chữ `#767972` | Áp dụng cho nút `Ngày trước`/`Ngày sau` tại biên `minSolarYear-01-01` / `maxSolarYear-12-31`. |

#### C. Ô lịch tháng (`CalendarCell` — Không bao giờ chỉ dựa vào màu sắc `AC-03`)

| Trạng thái ô | Dấu hiệu Thị giác (Màu + Hình khối + Nhãn) | Semantics & Keyboard |
|---|---|---|
| **Default** | Nền `#FFFFFF`, viền `1px solid #E1DBD0`, số dương `#232522` (`#8A3438` nếu `CN`), số âm `#5F625B` | `min-height: 56px` (mobile) / `72px` (desktop), `min-width >= 44px`. |
| **Hover** | Nền `#F2ECE1`, viền `#8C857A` | Không làm dịch layout (`no layout shift`). |
| **Focus** | Outline `2px solid #1268B3` (`offset: -2px` hoặc `2px` z-index nổi) | `Enter`/`Space` chọn ô; hỗ trợ mũi tên hoặc `Tab` theo `U06`. |
| **Today (Hôm nay)** | Viền `2px solid #A52B33` + chấm/nhãn nhỏ `"Hôm nay"` (`#A52B33` trên `#F9E9E8`) | `aria-label` chứa `"Hôm nay"`. |
| **Selected (Đang chọn)** | Nền đặc `#A52B33`, chữ dương & âm `#FFFFFF` | `aria-selected="true"` hoặc `aria-pressed="true"` tùy pattern `U06`. |
| **Today + Selected** | Nền đặc `#A52B33`, chữ `#FFFFFF`, kèm **viền trong trắng `2px`** (`box-shadow: inset 0 0 0 2px #FFFFFF`) + nhãn/chấm Hôm nay | Bảo đảm nhận biết đồng thời cả 2 trạng thái không bị trộn lẫn. |
| **Holiday (Ngày lễ)** | Nền nhẹ `#F7F0E2` (nếu không selected), chấm đỏ/đồng + nhãn tên ngắn hoặc biểu tượng cờ/sao | Tên lễ đọc được trong `DayDetailPanel` & `aria-label` (không phụ thuộc hover tooltip). |
| **Outside-month (Tháng liền kề)** | Nền `#F4EFE7`, số dương & âm `#686B64` (đạt `4.73:1`), chữ mảnh hơn | Bấm được để chuyển sang tháng liền kề nếu trong range. |
| **Disabled (Ngoài range)** | Nền `#EFECE6`, chữ `#767972`, không có hover/link điều hướng | `aria-disabled="true"`, không render thẻ `<a>` chết. |

#### D. Huy hiệu (Badges), Banner Trạng thái & Khối `Unavailable`

| Thành phần | Biến thể | Styling & Microcopy chuẩn |
|---|---|---|
| **Badge (`Pill`)** | `Hôm nay` | Nền `#F9E9E8`, chữ `#A52B33`, viền `1px #E8C5C3` |
| | `Ngày lễ` / `Tháng nhuận` | Nền `#F7F0E2`, chữ `#7B5822`, viền `1px #E6D6B8` |
| | `Kỷ niệm` / `Truyền thống` | Nền `#F4EFE7`, chữ `#5F625B`, viền `1px #E1DBD0` |
| | `Minh họa` *(chỉ trong Prototype `U12`)* | Nền `#FEF5E6`, chữ `#8A5300`, viền dashed `1px #A77C3A` |
| **StatusBanner** | `success` / `info` / `warning` / `error` | Bo góc `12px`, padding `12px 16px`, icon bên trái + chữ tương phản `>= 5.7:1`, không dùng `role="alert"` cho mọi text tĩnh. |
| **Cultural `unavailable`** | `FR-07` chưa qua gate hoặc thiếu nguồn | Card nền `#F4EFE7`, viền `1px solid #E1DBD0`, chữ `#5F625B`: *"Thông tin này đang được xác minh."* + link tới `/gioi-thieu#van-hoa`. Dữ liệu âm/dương cốt lõi giữ nguyên. |

---

## 7. Checklist Nghiệm thu `U02` (Self-Check trước `IN_REVIEW`)

- [x] **AC 1 — Chủ dự án chọn concept:** Đã ghi nhận lựa chọn chính thức `Modern Vietnamese Calendar` cùng 2 ảnh moodboard và các quy tắc hiệu chỉnh (logo Desktop thống nhất, sửa thiếu ngày `31/03`, giữ Mobile Drawer 5 mục MVP, cấm dùng ngày minh họa làm dữ liệu thật).
- [x] **AC 2 — Token semantic & Sample UI tái sử dụng:** Đầy đủ bảng Primitive/Semantic tokens, thông số đo WCAG 2.2 AA cho mọi cặp màu, quy chuẩn `#7B5822` thay `#A77C3A` cho chữ nhỏ, typography `Be Vietnam Pro` self-hosted, spacing/grid/radius, CSS custom properties contract và ma trận trạng thái (`selected`, `today`, `holiday`, `disabled`, `hover`, `focus`, `error`, `unavailable`, `outside-month`).
- [x] **AC 3 — Không sao chép giao diện & Phạm vi:** Thiết kế gốc cho *Lịch Việt*, tuân thủ Light Mode `P0`, không nhồi Dark Mode toggle hay menu `P1`–`P3`, không viết production code trước `G02`.
