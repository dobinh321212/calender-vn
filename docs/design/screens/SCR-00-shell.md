# Đặc tả Màn hình `SCR-00` — App Shell (Header, Mobile Drawer, Breadcrumb, DateNavigator & Footer)

- **Task ID:** `U03` — Thiết kế App Shell và component shared *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Chờ Reviewer Agent kiểm định độc lập; đã có phê duyệt định hướng UI & 2 ảnh mockup `SCR-00` từ Chủ dự án tại `TASK/U03` §6 ngày `2026-12-18`)*
- **Ràng buộc Giai đoạn Design:** Tài liệu này chỉ đặc tả giao diện, kiến trúc thành phần, accessibility và hợp đồng dữ liệu **trước Design Gate `G02`**. **KHÔNG** tạo production TSX/CSS trong `apps/web/`, **KHÔNG** tạo database thật, và **KHÔNG** sử dụng ngày minh họa trong ảnh mockup (`Tháng 3 năm 2025`) làm dữ liệu thật hay fixture kiểm thử.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../../MASTER_DESIGN.md) (v1.2 — §10.2, §11.4, §11.5, §12, §13)
  - [02-ui-ux-design.md](../../02-ui-ux-design.md) & [flows.md](../flows.md) (`U01` — `DONE`)
  - [design-system.md](../design-system.md) & [ADR-009.md](../../adr/ADR-009.md) (`U02` — `DONE`)
  - [interfaces.md](../interfaces.md) (`S11` — `DONE`) & [routing-seo.md](../routing-seo.md) (`S12` — `DONE`)
  - [components.md](../components.md) *(đồng đầu ra của `U03`)*
  - [assets/manifest.md](../assets/manifest.md) *(đã cập nhật `AST-U03-01`, `AST-U03-02`)*
- **Ảnh mockup tham chiếu đã duyệt (`TASK/U03` §6):**
  - Desktop (`1440px` ref): [scr-00-shell-desktop.jpg](../assets/scr-00-shell-desktop.jpg) (`1075×771 px`, `sha256: 1acf1cfc10d6f95da0218036625605aff5d0c72b4be29c5ac0c302ef677e4d1d`)
  - Mobile (`390px` ref): [scr-00-shell-mobile.jpg](../assets/scr-00-shell-mobile.jpg) (`1145×764 px`, `sha256: 6feb977138284ca111cd9dadc29c235408ddd0ecfb12a4343f0e8c9a78042d1a`)

---

## 1. Mục tiêu, Phạm vi & Ranh giới `SCR-00`

`SCR-00` là lớp khung ứng dụng dùng chung (**App Shell**) bao bọc toàn bộ màn hình MVP (`SCR-01`–`SCR-07`). Nhiệm vụ của `SCR-00`:

1. **Điều hướng nhất quán 5 mục MVP (`FR-01`–`FR-06`):** Cung cấp lối vào trực tiếp tới `Hôm nay`, `Lịch tháng`, `Lịch năm`, `Đổi ngày`, `Ngày lễ` trên Desktop (`>= 1024px`) và qua Mobile Top Bar + Accessible Slide-over Drawer (`360px`–`1023px`).
2. **Định vị ngữ cảnh & điều hướng ngày dùng chung:** Cung cấp `Breadcrumb` (đồng bộ JSON-LD `BreadcrumbList` `S12` §6.2) và chuẩn bố cục `DateNavigator` tái sử dụng tại đầu vùng nội dung cho các màn hình lịch (`SCR-01`, `SCR-02`, `SCR-03`, `SCR-04`, `SCR-06`).
3. **Minh bạch nguồn & chính sách ở Footer:** Hiển thị các liên kết thật (`/gioi-thieu`, `/gioi-thieu#nguon-du-lieu`, `/chinh-sach`, `/gioi-thieu#lien-he`), phiên bản quy tắc (`rulesVersion`) và phạm vi năm thực tế (`verifiedSolarRange` / `supportedSolarRange`) lấy từ `CalendarMetaDto` (`S11`).
4. **Bảo đảm Accessibility & Responsive (`NFR-06`, `NFR-07`):** Skip link đầu trang, thứ tự heading chuẩn (logo **không** bọc trong `<h1>`), focus trap cho Mobile Drawer, vùng chạm `>= 44×44 CSS px`, không tràn ngang từ `360px` đến `1440px+`.
5. **Chống Filler & Khóa Phạm vi (`AC 2`, `ADR-002`):** Tuyệt đối không đặt `href="#"`, nút `"Sắp ra mắt"`, Dark Mode toggle, hoặc bất kỳ mục nào thuộc `P1`–`P3` (`FR-08`–`FR-16`) trong Header, Drawer hay Footer.

---

## 2. Cấu trúc Bố cục App Shell theo Breakpoint (`360px`–`1440px+`)

### 2.1 Khung Dựng Tổng thể (`AppShell` Layout Anatomy)

```text
<body> (bg: #F8F5EF, font: Be Vietnam Pro, min-height: 100dvh, flex-direction: column, overflow-x: clip)
├── <a href="#main-content" class="lv-skip-link">Bỏ qua đến nội dung chính</a>
├── <header> (bg: #FFFFFF, border-bottom: 1px solid #E1DBD0)
│   ├── Desktop (>= 1024px): [BrandLogo (<a> -> /)] | [Nav 5 mục MVP]
│   └── Mobile/Tablet (< 1024px): [BrandLogo (<a> -> /)] ···· [Button ☰ Menu (44×44)]
│       └── Slide-over Drawer (Portal / <div role="dialog" aria-modal="true">) khi mở
├── <div class="lv-container"> (max-width: 1240px, margin: 0 auto, padding theo breakpoint)
│   ├── [Optional] <Breadcrumb /> (Ẩn ở SCR-01 / và SCR-07 Error Views)
│   └── <main id="main-content" tabindex="-1">
│       ├── [Slot] Page Header & <DateNavigator /> (theo từng SCR)
│       └── [Slot] Nội dung chính màn hình (SCR-01 .. SCR-07)
└── <footer> (margin-top: auto, bg: #FFFFFF hoặc #F4EFE7 nhẹ, border-top: 1px solid #E1DBD0)
    └── [BrandLogo nhỏ] | [4 link minh bạch] | [Metadata động: rulesVersion + phạm vi năm]
```

### 2.2 Ma trận Responsive tại 5 Mốc Kiểm thử (`360`, `390`, `768`, `1024`, `1440px`)

| Mốc Viewport | Header | Container Padding | Breadcrumb | DateNavigator (khi hiển thị) | Footer | Kiểm soát Tràn ngang (`NFR-07`) |
|---|---|---|---|---|---|---|
| **`360px`** (`xs`) | Mobile Top Bar cao `60px`: Logo `28×28` + `"Lịch Việt"` bên trái; nút `☰ Menu` (`44×44px`) bên phải. | `12px` ngang (`--lv-space-3`) | `flex-wrap: wrap`, font `13px`–`14px`, tự xuống dòng gọn nếu dài. | Xếp 2 hàng linh hoạt (hàng 1: `[‹]` + Picker/Label co giãn + `[›]`; hàng 2: `[Hôm nay]` full/auto width `>= 44px`). Ẩn họa tiết góc trên thẻ nếu chật. | Các link xếp wrap thành 2 hàng / cột gọn (`gap: 12px 16px`), vùng chạm mỗi link `>= 44px` chiều cao; ẩn họa tiết biên thừa. | `min-width: 0` trên mọi flex/grid child; không đặt `white-space: nowrap` cho cả cụm link footer. |
| **`390px`** (`xs`, theo mockup mobile) | Mobile Top Bar cao `64px`: Logo + `"Lịch Việt"` bên trái, nút `☰ Menu` (`44×44px`) bên phải; đường kẻ trang trí đồng `#A77C3A` tiết chế dưới header (tùy chọn `aria-hidden="true"`). | `16px` ngang (`--lv-space-4`) | 1 dòng hoặc wrap tự nhiên khi breadcrumb dài (`SCR-02`). | Khớp `scr-00-shell-mobile.jpg`: hàng 1 `[‹]` + `[Tháng/Ngày ▼]` + `[›]`; hàng 2 nút `[Hôm nay]`. | 4 link tự wrap đều (`flex-wrap: wrap; justify-content: center`), khoảng cách chạm an toàn. | Drawer rộng `min(320px, 88vw)`, không tràn vượt `390px`. |
| **`768px`** (`md`, Tablet) | Giữ **Mobile Top Bar + Slide-over Drawer** (`< 1024px`) để chữ tiếng Việt 5 mục menu không bị chật hay rớt 2 dòng. | `24px` ngang (`--lv-space-6`) | 1 dòng ngang thoáng. | 1 hàng ngang nếu đủ chỗ (`[‹] [Nhãn] [›] | [Picker] [Hôm nay]`), hoặc wrap sạch không đè chữ. | 4 link hiển thị 1 hàng ngang; metadata `rulesVersion` căn dưới gọn. | Drawer rộng `340px` bám cạnh phải. |
| **`1024px`** (`lg`, Desktop nhỏ) | **Desktop Header** 1 hàng ngang: Logo trái + 5 mục menu (`gap: 20px`), ẩn nút `☰`. | `24px` ngang (`--lv-space-6`) | 1 dòng ngang. | 1 hàng ngang chuẩn, `gap: 12px`. | Logo + 4 link trên 1 hàng ngang + dòng ghi chú/metadata bên dưới. | Kiểm tra chuỗi `"Đổi ngày"` & `"Lịch tháng"` không wrap 2 dòng ở `1024px`. |
| **`1440px`** (`xl`, theo mockup desktop) | **Desktop Header** cao `72px`, container `1240px` căn giữa, Logo trái + vạch ngăn mảnh `#E1DBD0` + 5 mục menu (`gap: 28px–32px`). | `32px` ngang (`--lv-space-8`), max-width `1240px` | 1 dòng ngang (`margin-bottom: 16px`). | Thanh ngang bo góc `12px`, nền `#FFFFFF`, viền `1px #E1DBD0` khớp `scr-00-shell-desktop.jpg`. | Logo + 4 link trên 1 hàng căn giữa, họa tiết góc kỷ hà tối giản `#A77C3A` opacity `<= 15%` hai bên lề ngoài. | Độ rộng max `1240px` giữ tỷ lệ đọc tối ưu trên màn hình rộng. |

---

## 3. Đặc tả Chi tiết Các Vùng của `SCR-00`

### 3.1 Skip Link & Header Desktop (`>= 1024px`)

1. **Skip Link (`NFR-06`):**
   - Phần tử đầu tiên trong `<body>`: `<a href="#main-content">Bỏ qua đến nội dung chính</a>`.
   - Mặc định ẩn ngoài màn hình (`sr-only` / `clip-path`), khi nhận `:focus-visible` hiện nổi tại góc trên trái (`top: 12px; left: 12px; z-index: 60`), nền `#A52B33`, chữ `#FFFFFF`, viền focus `#1268B3` (`2px`, offset `2px`), vùng chạm `>= 44×44px`.
2. **Brand Identity (`BrandLogo`):**
   - Render trong `<a href="/" aria-label="Lịch Việt — Về trang chủ Hôm nay">`.
   - Gồm icon SVG nguyên bản **`lv-logo-mark.svg`** (`32×32px` trên Desktop, `28×28px` trên Mobile) + text **`Lịch Việt`** (`Be Vietnam Pro`, `700`, `20px` Desktop / `18px` Mobile, `#232522`).
   - **Cấm dùng `<h1>` cho Logo:** Giữ duy nhất một thẻ `<h1>` ngữ nghĩa cho tiêu đề nội dung chính của từng trang (`SCR-01`–`SCR-07`).
   - Đường phân cách dọc nhẹ (`1px solid #E1DBD0`, cao `24px`, `aria-hidden="true"`) tách Logo với cụm `<nav>` trên Desktop (khớp `scr-00-shell-desktop.jpg`).
3. **Danh mục Navigation Desktop (`<nav aria-label="Điều hướng chính">`):**
   - Bắt buộc **đúng 5 mục MVP** trong `<ul role="list">` → `<li>` → `<Link>`:

| Thứ tự | Nhãn hiển thị | `href` | Quy tắc Active (`aria-current="page"`) | Dấu hiệu Active Ngoài Màu sắc (`AC 2`) |
|---|---|---|---|---|
| 1 | `Hôm nay` | `/` | `pathname === "/"` | Chữ `#A52B33`, `font-weight: 700` + gạch chân `2px solid #A52B33` sát đáy thanh menu |
| 2 | `Lịch tháng` | `/lich-thang/{vnYear}/{vnMonth}` *(hoặc `/lich-thang` fallback)* | `pathname.startsWith("/lich-thang")` | Chữ `#A52B33`, `font-weight: 700` + gạch chân `2px solid #A52B33` |
| 3 | `Lịch năm` | `/lich-nam/{vnYear}` *(hoặc `/lich-nam` fallback)* | `pathname.startsWith("/lich-nam")` | Chữ `#A52B33`, `font-weight: 700` + gạch chân `2px solid #A52B33` |
| 4 | `Đổi ngày` | `/doi-ngay-am-duong` | `pathname.startsWith("/doi-ngay-am-duong")` | Chữ `#A52B33`, `font-weight: 700` + gạch chân `2px solid #A52B33` |
| 5 | `Ngày lễ` | `/ngay-le` | `pathname.startsWith("/ngay-le")` | Chữ `#A52B33`, `font-weight: 700` + gạch chân `2px solid #A52B33` |

   - **Lưu ý Anti-Loopback / Canonical (`02-ui-ux-design.md` §3.1):** Server Shell truyền `vnToday` (`{ year, month, day }` từ `ClockAdapter`) xuống Header để link `Lịch tháng` và `Lịch năm` trỏ thẳng URL canonical `/lich-thang/YYYY/MM` và `/lich-nam/YYYY`, tránh 1 hop `307` redirect mỗi lần bấm.
   - **Vùng chạm & Trạng thái:** Mỗi link nav có `min-height: 44px`, `padding: 0 12px`, `display: inline-flex; align-items: center`; hover đổi nền `#F2ECE1` hoặc chữ `#84232A`; focus ring `2px solid #1268B3`, `outline-offset: 2px`.

### 3.2 Mobile Header (`360px`–`1023px`) & Accessible Slide-over Drawer

Khớp theo `scr-00-shell-mobile.jpg` và quyết định `TASK/U03` §6.4–§6.7:

1. **Mobile Top Bar (`Menu đóng`):**
   - *(Tinh chỉnh từ phác thảo `U01` theo mockup `scr-00-shell-mobile.jpg` & quyết định `TASK/U03` §6.4: Top Bar giữ gọn 2 đầu `[BrandLogo]` + `[☰ Menu]` để tránh chật tại `360px`; mục `Đổi ngày` nằm ngay trong Slide-over Drawer ở vị trí dễ chạm).*
   - Bố cục ngang 2 đầu (`justify-content: space-between; align-items: center; min-height: 60px`):
     - Trái: `BrandLogo` (`<a href="/">`, chạm `>= 44×44px`).
     - Phải: `<button type="button" id="lv-mobile-menu-trigger" aria-expanded={isOpen} aria-controls="lv-mobile-drawer" aria-label="Mở menu điều hướng">` kích thước `44×44px`, bo góc `8px`, viền `1px solid #8C857A` (đạt `>= 3.0:1`), icon Hamburger `24×24px` màu `#232522`.
   - Đường phân cách nhẹ dưới thanh Top Bar (tùy chọn viền kỷ hà `#A77C3A` mỏng `opacity <= 0.15`, `aria-hidden="true"` — tắt nếu làm rối màn hình `360px`).
2. **Slide-over Drawer (`Menu mở`):**
   - Nền backdrop: `rgba(35, 37, 34, 0.45)`, bấm vào backdrop sẽ đóng Drawer.
   - Panel trượt từ cạnh phải: `width: min(320px, 88vw)`, `height: 100dvh`, nền `#FFFFFF`, bo góc trái `16px`, shadow `--lv-shadow-overlay`, `role="dialog"`, `aria-modal="true"`, `aria-labelledby="lv-drawer-title"`.
   - **Header của Drawer:** Logo `Lịch Việt` + `<h2 id="lv-drawer-title" class="sr-only">Menu điều hướng</h2>` bên trái; nút đóng `<button type="button" aria-label="Đóng menu điều hướng">` (`44×44px`, viền `1px solid #8C857A`, icon `X` `#A52B33`) bên phải.
   - **Nhóm 1 — 5 mục điều hướng MVP (`<nav aria-label="Menu di động">`):**
     - `Hôm nay` (`/`) · `Lịch tháng` (`/lich-thang/{vnY}/{vnM}`) · `Lịch năm` (`/lich-nam/{vnY}`) · `Đổi ngày` (`/doi-ngay-am-duong`) · `Ngày lễ` (`/ngay-le`).
     - Mỗi mục cao tối thiểu `48px` (`>= 44px`), icon `20px` bên trái + nhãn chữ `16px`.
     - **Trạng thái Active (`aria-current="page"`):** Nền `#F9E9E8` (`--lv-color-primary-soft`), viền `1px solid #E8C5C3` (hoặc thanh nhấn trái `3px solid #A52B33`), chữ `#A52B33`, `font-weight: 700` (bảo đảm phân biệt ngoài màu sắc).
   - **Đường ngăn cách ngang** (`1px solid #E1DBD0`).
   - **Nhóm 2 — 2 mục minh bạch (`Giới thiệu`, `Chính sách`):**
     - `Giới thiệu` (`/gioi-thieu`) · `Chính sách` (`/chinh-sach`), cao tối thiểu `44px`.
   - **Họa tiết góc dưới phải:** Họa tiết mây kỷ hà `#A77C3A`, `opacity <= 0.15`, `aria-hidden="true"`, không che chữ ở mọi độ cao màn hình (khi chiều cao màn hình thấp như landscape mobile, vùng nội dung Drawer bật `overflow-y: auto` và ẩn họa tiết nền nếu chạm text).
3. **Quy tắc Keyboard, Focus & Scroll Lock bắt buộc (`TASK/U03` §6.6):**
   - **Khi mở Drawer:** Lưu `document.activeElement` (nút `☰ Menu`), đặt `inert` (hoặc `aria-hidden="true"`) cho phần trang nền bên ngoài Drawer, khóa cuộn `body` (`overflow: hidden` an toàn), và chuyển focus vào **nút Đóng `[✕]`** hoặc mục menu đầu tiên.
   - **Focus Trap:** Nhấn `Tab` ở phần tử cuối cùng trong Drawer vòng về nút Đóng `[✕]`; `Shift + Tab` ở nút Đóng vòng về link cuối cùng (`Chính sách`).
   - **Đóng Drawer:** Nhấn `Escape`, bấm backdrop, hoặc bấm nút `[✕]` → đóng Drawer, gỡ khóa cuộn và **khôi phục focus về nút `☰ Menu` (`#lv-mobile-menu-trigger`)**.
   - **Chọn một mục điều hướng:** Khi bấm link chuyển route (hoặc khi `pathname` thay đổi), Drawer **tự động đóng** ngay lập tức và giải phóng khóa cuộn nền.
   - **Reduced Motion:** Với `@media (prefers-reduced-motion: reduce)`, Drawer hiện/ẩn tức thì không trượt animation.

### 3.3 Breadcrumb (`SCR-02`–`SCR-07` trừ trang lỗi)

1. **Semantic & SEO (`S12` §6.2):**
   - Dùng `<nav aria-label="Breadcrumb">` → `<ol>` → `<li>`. Ký tự phân cách `/` hoặc `›` đặt trong `<span aria-hidden="true">`.
   - Mục cuối cùng (trang hiện tại) **không** phải thẻ `<a>`, dùng `<span>` với `aria-current="page"`, màu `#A52B33` (hoặc `#232522` SemiBold) đạt contrast `>= 6.45:1` trên nền `#F8F5EF`.
   - Dữ liệu `BreadcrumbItem[]` hiển thị trên UI phải trùng **100%** với `BreadcrumbList` JSON-LD (không tạo breadcrumb ẩn chỉ dành cho Googlebot).
2. **Quy tắc hiển thị theo màn hình:**
   - `SCR-01` (`/`): **Ẩn** (không hiển thị breadcrumb trên trang chủ).
   - `SCR-07` (Trang lỗi `404` / `Out-of-Range` / `500` / `503`): **Ẩn** để tránh link chứa tham số lỗi.
   - `SCR-02`..`SCR-07` (`/gioi-thieu`, `/chinh-sach`): Hiển thị theo bảng ánh xạ ở `02-ui-ux-design.md` §3.3 (ví dụ: `Trang chủ` `/` › `Lịch năm 2026` `/lich-nam/2026` › `Tháng 12` `/lich-thang/2026/12?day=18` › `Ngày 18/12/2026`).

### 3.4 DateNavigator & Hạn chế Dữ liệu Minh họa (`scr-00-shell-desktop.jpg`)

> **Lưu ý Mockup:** Trong `scr-00-shell-desktop.jpg` và `scr-00-shell-mobile.jpg`, thanh `DateNavigator` hiển thị badge `"Minh họa"` và chuỗi `"Tháng 3 năm 2025"` nhằm minh họa vị trí đặt component trên khung chung. Trên giao diện production (`W01`+), **không hiển thị badge `"Minh họa"`** và mọi giá trị ngày/tháng/năm/biên range đều đọc từ `CalendarService` (`CalendarMetaDto` / `DayNavigationLinks`).

1. **Vị trí trong App Shell:** Nằm ngay dưới `Breadcrumb` (hoặc đầu `<main>`), trong thanh card trắng (`#FFFFFF`, viền `1px solid #E1DBD0`, radius `12px`, padding `12px 16px`), phân biệt rõ:
   - Trên **`SCR-01` (`/`)** & **`SCR-02` (`/lich-ngay/YYYY-MM-DD`)**: Biến thể `mode="day"` (`[‹ Ngày trước]` · `[Chọn ngày ▼]` · `[Ngày sau ›]` · `[Hôm nay]`).
   - Trên **`SCR-03` (`/lich-thang/YYYY/MM`)**: Biến thể `mode="month"` (`[‹]` · `Tháng {M} năm {YYYY}` · `[›]` · `[Chọn tháng/năm ▼]` · `[Hôm nay]`).
   - Trên **`SCR-04` (`/lich-nam/YYYY`)** & **`SCR-06` (`/ngay-le/YYYY`)**: Biến thể `mode="year"` (`[‹ Năm trước]` · `Năm {YYYY}` · `[Năm sau ›]` · `[Chọn năm ▼]` · `[Năm nay]`).
   - Trên **`SCR-05`** & **`SCR-07`**: Không hiển thị thanh `DateNavigator` ở shell (nhường chỗ cho `ConverterForm` / nội dung tĩnh).
2. **Chi tiết props, states, keyboard & boundary (`minSolarYear` / `maxSolarYear`)** được đặc tả đầy đủ tại [components.md §3.2](../components.md#32-datenavigator--datepicker).

### 3.5 Footer (`SCR-00`)

Khớp `scr-00-shell-desktop.jpg`, `scr-00-shell-mobile.jpg`, `02-ui-ux-design.md` §3.4 và `TASK/U03` §6.5:

1. **Cấu trúc Responsive:**
   - Nền `#FFFFFF` (hoặc `#F4EFE7` nhẹ), viền trên `1px solid #E1DBD0`, padding dọc `24px`.
   - **Hàng chính:**
     - `BrandLogo` thu gọn (`Lịch Việt`) — hiển thị gọn bên trái trên Desktop (`>= 1024px`) hoặc căn giữa phía trên ở Mobile nếu cần.
     - **4 liên kết minh bạch MVP** (`<nav aria-label="Liên kết thông tin và chính sách">`):
       1. `Giới thiệu` → `/gioi-thieu`
       2. `Phương pháp & nguồn` → `/gioi-thieu#nguon-du-lieu` *(đồng bộ anchor tại `U10`)*
       3. `Chính sách` → `/chinh-sach`
       4. `Báo lỗi dữ liệu` → `/gioi-thieu#lien-he` *(theo `TBD-09`, không đặt `mailto:` giả)*
     - **Quy tắc xuống dòng Mobile (`360px`–`639px`):** Dùng `display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 16px`, mỗi `<a>` có `min-height: 44px; display: inline-flex; align-items: center`, tuyệt đối không gây tràn ngang.
   - **Hàng phụ (Metadata & Disclaimer động từ `CalendarMetaDto`):**
     - Ghi chú ngắn: *"Nội dung văn hóa dân gian (Can Chi, tiết khí, giờ tốt) chỉ mang tính tham khảo."*
     - Hiển thị động `Phiên bản quy tắc: {meta.rulesVersion}` và `Phạm vi: {meta.verifiedSolarRange ? `${meta.verifiedSolarRange.minSolarYear}–${meta.verifiedSolarRange.maxSolarYear}` : `${meta.supportedSolarRange.minSolarYear}–${meta.supportedSolarRange.maxSolarYear} (đang kiểm chứng)`}`, tránh mọi dòng chữ bịa đặt `"chính xác 100%"`.
2. **Kiểm soát Anti-Filler:** Cấm `href="#"`, cấm link mạng xã hội giả, cấm menu `P1`–`P3`.

---

## 4. Đặc tả Tài nguyên Vector Thương hiệu `U03` (`AST-BRAND-01` & `AST-MOTIF-01`)

> **Lưu ý Pre-G02:** Đây là **đặc tả hình học SVG nguyên bản** (design spec) để dùng trong Prototype `U12` và đóng gói vào `apps/web/` tại `W01` sau `G02`. Không tạo file code trong `apps/web/` trước `G02`.

### 4.1 Logo Thống nhất `lv-logo-mark.svg` (`AST-BRAND-01`)

- **Nguồn hình khối:** Thống nhất theo mockup Desktop (`AST-U02-01` & `AST-U03-01`: tờ lịch bo góc đỏ son `#A52B33`, 2 khuy gài phía trên, vầng trăng khuyết âm bản `#FFFFFF` hướng lên/nghiêng phải bên trong).
- **Thông số kỹ thuật Vector (`viewBox="0 0 32 32"`):**
  - Không chứa text nhúng trong `<svg>` (chữ `"Lịch Việt"` render bằng HTML text `Be Vietnam Pro` để sắc nét mọi DPI và đổi màu linh hoạt).
  - Hỗ trợ `aria-hidden="true"` khi nằm cạnh text `"Lịch Việt"` trong `<a href="/">` (hoặc `role="img"` nếu đứng độc lập).

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" fill="none" aria-hidden="true" focusable="false">
  <!-- Hai khuy gài lịch -->
  <rect x="9" y="2.5" width="3" height="5" rx="1.5" fill="#A52B33" />
  <rect x="20" y="2.5" width="3" height="5" rx="1.5" fill="#A52B33" />
  <!-- Thân tờ lịch bo góc -->
  <rect x="4" y="5.5" width="24" height="23" rx="4.5" fill="#A52B33" />
  <!-- Gáy trên tờ lịch (tách nhẹ tạo chiều sâu) -->
  <path d="M4 10C4 7.51472 6.01472 5.5 8.5 5.5H23.5C25.9853 5.5 28 7.51472 28 10V11.5H4V10Z" fill="#84232A" />
  <!-- Vầng trăng khuyết âm bản (Lịch âm Việt Nam) -->
  <path d="M18.2 14.5C15.1072 14.5 12.6 17.0072 12.6 20.1C12.6 23.1928 15.1072 25.7 18.2 25.7C19.62 25.7 20.916 25.171 21.903 24.299C20.986 24.621 19.991 24.797 18.953 24.797C15.86 24.797 13.353 22.29 13.353 19.197C13.353 17.326 14.271 15.669 15.68 14.649C16.469 14.551 17.323 14.5 18.2 14.5Z" fill="#FFFFFF" />
  <!-- Chấm tròn nhỏ cân bố cục góc phải dưới trăng -->
  <circle cx="20.8" cy="18.2" r="1.2" fill="#FFFFFF" />
</svg>
```

### 4.2 Họa tiết Kỷ hà Tiết chế `AST-MOTIF-01`

- **Quy chuẩn sử dụng (`ADR-009`):** Chỉ dùng nét mảnh `stroke="#A77C3A"`, `stroke-width="1"`, `opacity <= 0.15` (khi trang trí biên Footer/Header/Drawer) hoặc `opacity <= 0.25` (nếu nằm ngoài vùng chứa chữ); **bắt buộc `aria-hidden="true" focusable="false"`**, và **ẩn ở `360px`** nếu không gian ngang chật.
- **Cấm:** Đặt hoa văn chìm dưới bảng số, ô lịch tháng hoặc đoạn văn `12px–16px`.

---

## 5. Quy tắc Heading Hierarchy & Accessibility Toàn Shell (`AC 1`)

### 5.1 Quy chuẩn Thứ tự Heading (`<h1>` – `<h4>`)

| Thành phần / Màn hình | Thẻ Heading Chuẩn | Nội dung Ví dụ | Ràng buộc Nghiêm ngặt |
|---|---|---|---|
| **Logo Header (`SCR-00`)** | `<a href="/">` + `<span>` | `Lịch Việt` | **Không dùng `<h1>`** trong Header hay Footer. |
| **Mobile Drawer Title (`SCR-00`)** | `<h2 class="sr-only">` | `Menu điều hướng` | Nằm trong `<div role="dialog">`, không cạnh tranh `<h1>` trang. |
| **Tiêu đề chính trang (`SCR-01`–`SCR-07`)** | **`<h1>`** *(duy nhất 1 thẻ/trang)* | Vd: `Hôm nay` (`SCR-01`), `Lịch ngày 18/12/2026` (`SCR-02`), `Lịch tháng 12 năm 2026` (`SCR-03`), `Lịch năm 2026` (`SCR-04`), `Đổi ngày âm dương` (`SCR-05`), `Ngày lễ và sự kiện năm 2026` (`SCR-06`), `Giới thiệu phương pháp & Nguồn dữ liệu` (`SCR-07`). | Cỡ chữ `--lv-type-h1` (`32px` desktop / `24px` mobile), không nhảy cấp trực tiếp xuống `<h4>`. |
| **Tiêu đề các khối chính (`DayHero`, `MonthGrid`, `DayDetailPanel`, `HolidayList`)** | **`<h2>`** | `Thông tin ngày`, `Lịch tháng 12/2026`, `Giờ hoàng đạo (tham khảo)` | Khi component `DayDetailPanel` dùng ở `SCR-02` (ngang hàng `<h2>`) hoặc `SCR-03` (dưới `<h1>` tháng), hỗ trợ prop `headingLevel?: 2 \| 3` để không nhảy cấp! |
| **Tiêu đề nhóm con bên trong Card** | **`<h3>`** / **`<h4>`** | `Can Chi`, `Tiết khí`, `Tháng 1` (trên `SCR-04`) | Tuân thủ đúng cây phân cấp `h1 > h2 > h3 > h4`. |

### 5.2 Thứ tự Tab & Bàn phím trên `SCR-00`

1. `Skip link` (`Bỏ qua đến nội dung chính`) → 2. `BrandLogo` (`/`) → 3. `5 mục Nav` (Desktop) hoặc `Nút ☰ Menu` (Mobile) → 4. `Breadcrumb` links (nếu có) → 5. `DateNavigator` controls (`Ngày trước`, `Chọn ngày`, `Ngày sau`, `Hôm nay`) → 6. Nội dung `#main-content` → 7. `Footer` links.

---

## 6. Đồng bộ Token Thiếu Từ Review `U02` (Cho `W01`)

Ghi nhận từ mục Minor của `U02` ([task-log.md](../../project/task-log.md)): tại [design-system.md §4.1](../design-system.md#41-spacing-scale-bội-số-4px) có định nghĩa `--lv-space-10` (`40px`) và `--lv-space-16` (`64px`) nhưng khối code `:root` ở §6.1 chưa liệt kê 2 biến này. Trong đặc tả `SCR-00` và khi triển khai `apps/web/src/styles/tokens.css` tại `W01`, bổ sung đầy đủ vào `:root`:

- `--lv-space-10: 2.5rem; /* 40px */`
- `--lv-space-16: 4rem;   /* 64px */`

---

## 7. Checklist Tự kiểm tra AC của `U03` (`SCR-00-shell.md`)

- [x] Khớp hoàn toàn với 2 ảnh mockup đã duyệt (`scr-00-shell-desktop.jpg`, `scr-00-shell-mobile.jpg`), giữ nguyên logo tờ lịch + trăng khuyết thống nhất cho Desktop & Mobile.
- [x] Desktop Header gồm đúng 5 mục MVP (`Hôm nay`, `Lịch tháng`, `Lịch năm`, `Đổi ngày`, `Ngày lễ`), không chứa mục `P1`–`P3`, không có `href="#"`.
- [x] Mobile Header dùng Hamburger Menu + Slide-over Drawer (5 mục MVP + `Giới thiệu`, `Chính sách`), đủ quy tắc Escape, focus trap, focus return, close on select, touch target `>= 44px`.
- [x] Footer responsive tự xuống dòng ở `360px`–`390px` không tràn ngang, link thật, metadata động từ `CalendarMetaDto`.
- [x] Heading hierarchy rõ ràng: logo không dùng `<h1>`, chỉ 1 `<h1>` mỗi trang.
- [x] Ghi nhãn rõ phần minh họa mockup (`Tháng 3 năm 2025`, badge `Minh họa`), không đưa dữ liệu giả vào production, không viết code `apps/web/` trước `G02`.
