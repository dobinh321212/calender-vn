# Đặc tả Kiểm định Responsive, Accessibility & Annotated Viewport Matrix — Lịch Việt

- **Task ID:** `U11` — Thiết kế responsive, accessibility và state matrix *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`DONE` (`U11`)** *(Tổng hợp và chuẩn hóa từ Design System `U02`, App Shell `U03` và `7` bộ mockup đã được Chủ dự án duyệt `U04`–`U10` [`AST-U02-01`..`AST-U10-02`] theo chỉ đạo tiếp tục `U11`–`U13` tại [TASK/U11](../../TASK/U11%20Thi%E1%BA%BFt%20k%E1%BA%BF%20responsive%2C%20accessibility%20v%C3%A0%20state%20matrix%20%28done%29.md); đã được Reviewer Agent [`d8199169`] kiểm định độc lập `APPROVED`)*
- **Ràng buộc Giai đoạn Design:** Tài liệu này chỉ phục vụ đặc tả thiết kế & kiểm định trước Design Gate `G02`. **KHÔNG** scaffold source code (`apps/web/`, `packages/calendar-engine/`), **KHÔNG** tạo database thật, và **KHÔNG** dùng ngày/dữ liệu minh họa trong ảnh mockup làm dữ liệu thật hay fixture kiểm thử.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — §8 `NFR-06`/`NFR-07`, §11.3–§11.5, §12, §14)
  - [02-ui-ux-design.md](../02-ui-ux-design.md) & [flows.md](./flows.md) (`U01` — `DONE`)
  - [design-system.md](./design-system.md) & [ADR-009.md](../adr/ADR-009.md) (`U02` — `DONE`)
  - [components.md](./components.md) & [SCR-00-shell.md](./screens/SCR-00-shell.md) (`U03` — `DONE`)
  - Screen Specs (`U04`–`U10` — `DONE`): [SCR-01-home.md](./screens/SCR-01-home.md) · [SCR-02-day.md](./screens/SCR-02-day.md) · [SCR-03-month.md](./screens/SCR-03-month.md) · [SCR-04-year.md](./screens/SCR-04-year.md) · [SCR-05-converter.md](./screens/SCR-05-converter.md) · [SCR-06-holidays.md](./screens/SCR-06-holidays.md) · [SCR-07-support.md](./screens/SCR-07-support.md)
  - [assets/manifest.md](./assets/manifest.md) (Quản lý `AST-U02-01`..`AST-U10-02`)
  - [state-matrix.md](./state-matrix.md) *(Đồng đầu ra của `U11`)*
  - [traceability.md](../requirements/traceability.md) (`FR-12`, `NFR-06`, `NFR-07`, `TC-001`–`TC-022`)

---

## 1. Phạm vi Kiểm định & Annotated Mockup Evidence (`AC 1`)

Tài liệu rà soát toàn bộ `8` màn hình MVP (`SCR-00`–`SCR-07`) dựa trên `18` ảnh mockup/moodboard đã được Chủ dự án phê duyệt trong các task `U02`–`U10`, bảo đảm:
1. Mọi khiếm khuyết thị giác trên ảnh AI sinh tự động đã có **quy tắc hiệu chỉnh CSS/DOM bắt buộc** trước khi chuyển sang Prototype (`U12`) và Code (`W01`–`W15`).
2. Không có **tràn ngang (`horizontal overflow`)**, **đè chữ (`overlap`)**, hay **cắt nội dung (`clipping`)** tại 5 mốc kiểm thử `360px`, `390px`, `768px`, `1024px`, `1440px` và ở độ phóng đại **`200%` zoom**.
3. Đạt chuẩn **WCAG 2.2 AA (`NFR-06`)** về độ tương phản, phân biệt ngoài màu sắc, bàn phím/focus, touch target `>= 44×44 CSS px`, thứ bậc heading, `prefers-reduced-motion` và SSR không cần JS (`TC-017`).

### 1.1 Bảng Kiểm kê & Chú giải (Annotation) Toàn bộ Mockup Đã Duyệt (`AST-U02-01`..`AST-U10-02`)

| Màn hình | Asset ID (`Desktop` / `Mobile`) | Kích thước ảnh gốc | Điểm Chuẩn Giữ Nguyên trên UI Thật | Lỗi Mockup AI Đã Phát hiện & Quy chuẩn Khắc phục Bắt buộc |
|---|---|---|---|---|
| **Tokens & Brand** (`U02`) | [moodboard-desktop.jpg](./assets/moodboard-desktop.jpg) (`AST-U02-01`)<br>[moodboard-mobile.jpg](./assets/moodboard-mobile.jpg) (`AST-U02-02`) | `1008×703 px`<br>`517×693 px` | Palette `#F8F5EF` / `#FFFFFF` / `#A52B33` / `#A77C3A`, font `Be Vietnam Pro`, **Logo tờ lịch + trăng khuyết** (bản Desktop). | 1. Sửa lưới tháng thiếu ngày `31/03` (100% từ Engine).<br>2. Bỏ logo trăng+mây ở bản Mobile, thống nhất `AST-BRAND-01`.<br>3. Bỏ bottom bar 3 mục, dùng Mobile Top Bar + Accessible Drawer 5 mục MVP (`U01`).<br>4. Cấm `#A77C3A` cho chữ nhỏ (`3.45:1`–`3.76:1` < `4.5:1`), thay bằng `#7B5822` (`5.68:1`–`5.92:1`). |
| **`SCR-00`** App Shell (`U03`) | [scr-00-shell-desktop.jpg](./assets/scr-00-shell-desktop.jpg) (`AST-U03-01`)<br>[scr-00-shell-mobile.jpg](./assets/scr-00-shell-mobile.jpg) (`AST-U03-02`) | `1075×771 px`<br>`1145×764 px` | Desktop Header 5 mục MVP, Breadcrumb, `DateNavigator`, Mobile Top Bar (`[Logo]` + `[☰ Menu]`), Slide-over Drawer (5 mục + `Giới thiệu`, `Chính sách`), Footer 4 link. | 1. Bỏ badge `"Minh họa"` và chuỗi `"Tháng 3 năm 2025"` trên production.<br>2. Bổ sung `--lv-space-10` (`40px`) và `--lv-space-16` (`64px`) vào `:root` ở `W01`.<br>3. Footer tự wrap ở `360px`–`390px` kèm metadata động `CalendarMetaDto`. |
| **`SCR-01`** Trang chủ (`U04`) | [scr-01-home-desktop.jpg](./mockups/SCR-01/scr-01-home-desktop.jpg) (`AST-U04-01`)<br>[scr-01-home-mobile.jpg](./mockups/SCR-01/scr-01-home-mobile.jpg) (`AST-U04-02`) | `1082×769 px`<br>`538×779 px` | Desktop 2 cột (`DayHero` trái, `CompactMonthGrid` + `UpcomingHolidays` phải); Mobile 1 cột `DayHero` nằm trọn *above-the-fold*. | 1. **Ẩn Breadcrumb** trên `/` (mockup Desktop vẽ nhầm).<br>2. Không làm mờ ngày `19`, `25`, `26` cùng tháng (chỉ `outside-month` dùng `#686B64`).<br>3. Bổ sung số âm trong ô `CompactMonthGrid`.<br>4. Tách `DateNavigator mode="day"` khỏi thanh điều hướng tháng của mini-grid.<br>5. Ẩn `AST-MOTIF-01` `< 768px`; kế thừa đầy đủ Footer `U03` trên Mobile. |
| **`SCR-02`** Lịch ngày (`U05`) | [scr-02-day-desktop.jpg](./mockups/SCR-02/scr-02-day-desktop.jpg) (`AST-U05-01`)<br>[scr-02-day-mobile.jpg](./mockups/SCR-02/scr-02-day-mobile.jpg) (`AST-U05-02`) | `719×778 px`<br>`513×761 px` | Desktop 2 cột (`DayHero` + `InfoCard`) & `HourTable` bên dưới; Mobile xếp dọc `DateNavigator` → `DayHero` → `InfoCard` → `HourTable`. | 1. Đặt **`activeNav="none"`** (sửa lỗi mockup gạch chân mục `Hôm nay`).<br>2. Breadcrumb 4 cấp đồng bộ JSON-LD.<br>3. Thêm CTA `[Xem lịch tháng]` cạnh `[Sao chép liên kết]`.<br>4. Ẩn `AST-MOTIF-01` `< 768px`; `DateNavigator` xếp 2 hàng `< 640px`.<br>5. `HourTable` đủ **13 segments** khi `verified` kèm chữ `"Giờ Hoàng đạo"`/`"Giờ Hắc đạo"`, hoặc `unavailable` không bịa giờ mẫu. |
| **`SCR-03`** Lịch tháng (`U06`) | [scr-03-month-desktop.jpg](./mockups/SCR-03/scr-03-month-desktop.jpg) (`AST-U06-01`)<br>[scr-03-month-mobile.jpg](./mockups/SCR-03/scr-03-month-mobile.jpg) (`AST-U06-02`) | `1065×767 px`<br>`514×761 px` | Desktop 70/30 (`7×6` grid trái + sticky `DayDetailPanel` phải + Legend); Mobile giữ đủ **7 cột** + panel ngay dưới lưới. | 1. **Sửa lỗi tô đỏ cột `T7` trên Mobile:** `T7` dùng `#232522`, chỉ `CN` dùng `#8A3438`.<br>2. Phân biệt rõ `Today`, `Selected`, `Today + Selected` (`inset 2px #FFFFFF`).<br>3. Thay `–` bằng số âm thật + badge `Tháng nhuận`.<br>4. Breadcrumb 3 cấp; bổ sung `Sự kiện trong tháng`; ẩn `AST-MOTIF-01` `< 768px`; Footer `U03` đầy đủ. |
| **`SCR-04`** Lịch năm (`U07`) | [scr-04-year-desktop.jpg](./mockups/SCR-04/scr-04-year-desktop.jpg) (`AST-U07-01`)<br>[scr-04-year-mobile.jpg](./mockups/SCR-04/scr-04-year-mobile.jpg) (`AST-U07-02`) | `1116×801 px`<br>`505×758 px` | Desktop 4 cột × 3 hàng + `MajorHolidays` 2 cột; Mobile `390px` 2 cột × 6 hàng. | 1. **Sửa lỗi tô đỏ cột `T7`** cả Desktop & Mobile.<br>2. **Cố định 6 hàng tuần** (`grid-template-rows: repeat(6, ...)`) + `padding-bottom: 12px` để `30`/`31` ở `Tháng 8`/`11` không chạm mép.<br>3. `360px` chuyển **1 cột × 12 thẻ** (bảo toàn cỡ chữ `>= 12px`).<br>4. Chỉ **12 tab stop** (`Tháng 1..12`), không biến 365 ngày thành button; chuẩn hóa `DateNavigator` & ẩn `AST-MOTIF-01` `< 768px`. |
| **`SCR-05`** Đổi ngày (`U08`) | [scr-05-converter-desktop.jpg](./mockups/SCR-05/scr-05-converter-desktop.jpg) (`AST-U08-01`)<br>[scr-05-converter-mobile.jpg](./mockups/SCR-05/scr-05-converter-mobile.jpg) (`AST-U08-02`) | `978×703 px`<br>`467×687 px` | Desktop 2 card căn giữa (Tab 2 chiều, 3 ô `Ngày`/`Tháng`/`Năm`, `Loại tháng`, card Kết quả); Mobile 1 cột stacked + inline error dưới trường. | 1. **Sửa contrast nút disabled Mobile** (`#EFECE6` / `#767972` thay vì chữ trắng trên `#B0B0B0`); giữ nút `Đổi ngày` bấm được khi có lỗi input để kích hoạt focus lỗi.<br>2. `Ngày`/`Năm` dùng `<input inputMode="numeric">`, `Tháng` dùng `<select>` (`1..12`, cấm `13`).<br>3. Nút hành động xếp **1 cột** tại `360px` (`< 385px`), 2 cột `>= 390px`.<br>4. Xóa kết quả cũ ngay khi sửa input; ẩn `AST-MOTIF-01` `< 768px`. |
| **`SCR-06`** Ngày lễ (`U09`) | [scr-06-holidays-desktop.jpg](./mockups/SCR-06/scr-06-holidays-desktop.jpg) (`AST-U09-01`)<br>[scr-06-holidays-mobile.jpg](./mockups/SCR-06/scr-06-holidays-mobile.jpg) (`AST-U09-02`) | `1036×747 px`<br>`525×762 px` | Desktop 4 pill lọc ngang + danh sách nhóm theo tháng; Mobile lưới lọc `2×2` + thẻ sự kiện 2 cột gọn. | 1. **Sửa icon external-link** ở `"Nguồn & phương pháp"` thành icon nội bộ (`ArrowRight`/`BookOpen`).<br>2. Chuẩn hóa **6 biến thể Badge** có nhãn chữ + icon + viền đạt WCAG AA.<br>3. Bổ sung toggle `Bao gồm Mùng 1 & Rằm` (`?includeMonthly=1`) & banner động khi thiếu override năm.<br>4. `DateNavigator` 2 hàng `< 640px`; ẩn `AST-MOTIF-01` `< 768px`. |
| **`SCR-07`** Hỗ trợ & Lỗi (`U10`) | [scr-07-support-desktop.jpg](./mockups/SCR-07/scr-07-support-desktop.jpg) (`AST-U10-01`)<br>[scr-07-support-mobile.jpg](./mockups/SCR-07/scr-07-support-mobile.jpg) (`AST-U10-02`) | `1072×769 px`<br>`1008×681 px` | `ArticleLayout` 5 mục (`/gioi-thieu`, `/chinh-sach`) + `ErrorState` card căn giữa (`404`, `Out-of-Range`, `500`, `503`). | 1. **Đặt `activeNav="none"`** (sửa lỗi mockup tô đỏ mục `Ngày lễ`).<br>2. Thay icon external-link của `/chinh-sach` bằng icon nội bộ; bỏ dấu phẩy thừa.<br>3. **Ẩn Breadcrumb trên mọi trang lỗi**.<br>4. Bổ sung `DatePicker`/`YearPicker` trong phạm vi trên `404 Out-of-Range`; bảng `RuleSource` chuyển stacked card ở `360px`; ẩn `AST-MOTIF-01` `< 768px`. |

---

## 2. Kiến trúc Breakpoint & Toán học Chống Tràn Ngang (`360px`–`1440px+`)

### 2.1 Thang Breakpoint Chính thức (`design-system.md` §4.2)

| Token / Nhóm | Khoảng rộng (`CSS px`) | Mốc Audit | Cấu trúc Header | Container Max & Padding Ngang | Quy tắc Họa tiết `AST-MOTIF-01` |
|---|---|---|---|---|---|
| **`xs` (Mobile hẹp)** | `360px` – `384px` | **`360px`** | Mobile Top Bar (`60px`) + Drawer | `100%`, padding **`12px`** (bề ngang khả dụng **`336px`**) | **Ẩn hoàn toàn (`display: none`)** |
| **`xs` (Mobile chuẩn)** | `385px` – `639px` | **`390px`** | Mobile Top Bar (`64px`) + Drawer | `100%`, padding **`16px`** (bề ngang khả dụng **`358px`**) | **Ẩn hoàn toàn (`display: none`)** |
| **`sm` (Mobile lớn)** | `640px` – `767px` | *(Chuyển tiếp)* | Mobile Top Bar (`64px`) + Drawer | `100%`, padding **`16px–20px`** | **Ẩn (`< 768px`)** |
| **`md` (Tablet)** | `768px` – `1023px` | **`768px`** | Mobile Top Bar + Drawer (`< 1024px` tránh chật 5 mục TV) | `100%`, padding **`24px`** (bề ngang khả dụng **`720px`**) | Hiện tiết chế góc card (`opacity <= 0.15`, `aria-hidden="true"`) |
| **`lg` (Desktop nhỏ)** | `1024px` – `1279px` | **`1024px`** | **Desktop Header ngang 5 mục** | `100%`, padding **`24px`** (bề ngang khả dụng **`976px`**) | Hiện tiết chế (`opacity <= 0.15`, `aria-hidden="true"`) |
| **`xl` (Desktop chuẩn)** | `>= 1280px` | **`1440px`** | **Desktop Header ngang 5 mục** (`72px`) | `max-width: 1240px` căn giữa, padding **`32px`** (khả dụng **`1176px`**) | Hiện tiết chế (`opacity <= 0.15`, `aria-hidden="true"`) |

### 2.2 Quy tắc CSS Bất biến Chống Tràn Ngang & Chồng Lấn (`NFR-07`)

1. **Khung gốc `body`:** `overflow-x: clip;` *(không dùng `overflow-x: hidden` trên `body` hoặc ancestor của `DayDetailPanel` để không vô hiệu hóa `position: sticky` trên Desktop `SCR-03`!)*.
2. **Co giãn lưới & flex an toàn:** Mọi phần tử con trực tiếp của `display: grid` hoặc `display: flex` phải đặt `min-width: 0; max-width: 100%;` và dùng `minmax(0, 1fr)` thay vì `1fr` đơn thuần để văn bản dài không kéo giãn cột.
3. **Ngắt dòng chuỗi dài tiếng Việt & URL kỹ thuật:**
   - Tiêu đề sự kiện, `appliesTo`, `announcementRef`: `overflow-wrap: break-word;`.
   - Chuỗi không dấu cách (URL canonical dài trong ô copy fallback, `requestId` dài): `overflow-wrap: anywhere;`.
4. **Cấm chiều cao cứng gây cắt chữ khi zoom 200%:** Không đặt `height: ...px; overflow: hidden;` trên button, badge, cell hoặc card; luôn dùng `min-height` kết hợp `padding` để nội dung tự mở rộng chiều cao khi phóng chữ.

### 2.3 Chứng minh Toán học Kích thước tại Mốc Khắc nghiệt Nhất (`360px`)

| Thành phần tại `360px` | Phép tính Chiều rộng Khả dụng (`360 - 2×12 = 336px`) | Kết luận Touch & Overflow |
|---|---|---|
| **Mobile Header (`SCR-00`)** | Logo + chữ `"Lịch Việt"` (~`140px`) + khoảng trống + nút `☰ Menu` (`44×44px`) = `184px <= 336px`. | **0 overflow**, chạm `>= 44×44px`. |
| **Slide-over Drawer (`SCR-00`)** | `width: min(320px, 88vw)` → tại `360px` bằng `316.8px < 360px`; chiều cao mỗi mục `>= 48px`. | **0 overflow**, nút Đóng `44×44px`. |
| **`DateNavigator` (`SCR-01`–`04`, `06`)** | **Hàng 1:** `[‹]` (`44px`) + gap `8px` + `Picker` (`flex: 1; min-width: 0` = `232px`) + gap `8px` + `[›]` (`44px`) = `336px`. **Hàng 2:** `[Hôm nay / Năm nay]` (`min-width: 140px; min-height: 44px`). | **0 overflow**, mọi nút `>= 44×44px`. |
| **Lưới 7 cột (`SCR-03` Full Grid)** | Không bọc lồng 2 lần padding lớn (card padding ngang `0` ở lưới full-bleed trong container `336px`, hoặc padding `8px` -> lưới `320px`):<br>• Với `336px`, `gap: 2px` (`6 × 2 = 12px`) → chiều rộng mỗi ô = `(336 - 12) / 7 =` **`46.28px`**.<br>• Chiều cao mỗi ô: `min-height: 56px` (`SCR-03`) hoặc `44px` (`SCR-01`). | **`46.28 × 56px >= 44 × 44px`** — giữ đủ **7 cột** + **0 overflow**! |
| **`SCR-04` 12 Mini-months** | Dưới `385px` (mốc **`360px`**): xếp **1 cột × 12 thẻ** (`336px` / thẻ → `~46px`/cột số ngày, cỡ số `14px`). Từ `385px`–`767px` (mốc **`390px`**): xếp **2 cột × 6 hàng** (`(358 - 10) / 2 = 174px`/thẻ → `~22px`/cột số ngày, cỡ số `12px`, **chỉ tiêu đề `Tháng M` là tab stop `>= 44px`**). | Đạt sàn chữ `>= 12px` và `0` overlap ở cả `360px` & `390px`. |
| **`SCR-05` Converter Form** | Input `Ngày`/`Tháng`/`Năm` xếp **1 cột** (`304px` trong card padding `16px`), `min-height: 44px`, `font-size: 16px`. Hai nút `Đổi ngày` / `Đặt lại` (và `Xem lịch ngày` / `Sao chép`) xếp **1 cột** ở `< 385px`, sang `>= 390px` xếp `1fr 1fr` (`~158px`/nút). | Không chèn ép chữ, tránh iOS auto-zoom (`font >= 16px`). |
| **`SCR-06` Filter & HolidayItem** | 4 pill lọc xếp lưới **`2×2`** (`(336 - 8) / 2 = 164px`/pill × `44px`). Thẻ lễ: `[Pill ngày 72px]` + gap `10px` + `[Nội dung flex:1 (~206px)]` + `[Chevron 20px]` + padding `28px` = `336px`. | Chữ `"Ngày lễ · Nghỉ chính thức"` wrap sạch trong `206px`, **0 overflow**. |
| **`SCR-02` `HourTable` (13 segments)** | Card padding `12px` (`312px` khả dụng), 3 cột (`Khoảng giờ 108px`, `Giờ 84px`, `Trạng thái 120px`), `table-layout: fixed`, font `13px tabular-nums`. | **0 horizontal scroll** trên bảng giờ. |

---

## 3. Annotated Viewport Matrix cho Toàn bộ `SCR-00`–`SCR-07` (`AC 1`)

### 3.1 Sơ đồ Chú giải Bố cục (Annotated Layout Blueprint) tại `360px` / `390px` vs `1440px`

```text
[ANNOTATION A — MOBILE 360px / 390px (1 Cột, Zero Overflow, AST-MOTIF-01 ẨN)]
┌─ 360px (pad 12px -> 336px) / 390px (pad 16px -> 358px) ─────────────────────┐
│ Header (60–64px): [Logo 28px + Lịch Việt (<a> >=44px)]       [☰ Menu 44×44]│
├─────────────────────────────────────────────────────────────────────────────┤
│ Breadcrumb (Ẩn trên SCR-01 & SCR-07 Error; wrap tự nhiên trên SCR-02..07)   │
│ DateNavigator (2 hàng < 640px):                                             │
│   Hàng 1: [‹ 44×44]  [   Picker / Nhãn (flex:1, min-width:0)   ]  [› 44×44] │
│   Hàng 2: [                     Hôm nay / Năm nay (>= 44px)               ] │
├─────────────────────────────────────────────────────────────────────────────┤
│ Main Content (1 cột, gap 16px, min-width: 0 mọi child):                     │
│  • SCR-01: DayHero (56px date, above-the-fold) -> CompactGrid 7c -> Lễ      │
│  • SCR-02: DayHero (2 nút dọc 360px) -> InfoCard -> HourTable 3c (13 dòng)  │
│  • SCR-03: Grid 7×6 (46.3×56px @360px, T7=#232522) -> DayDetailPanel -> Lễ  │
│  • SCR-04: 1 cột @360px | 2 cột @390px (6 hàng cố định) -> Lễ nổi bật       │
│  • SCR-05: Tabs -> Input dọc (16px) -> Nút (1c @360 / 2c @390) -> Kết quả   │
│  • SCR-06: Lưới lọc 2×2 (>=44px) -> Toggle Mùng 1/Rằm -> Thẻ lễ xếp dọc     │
│  • SCR-07: Mục lục wrap -> 5 mục (70ch max) / Card lỗi + CTA dọc >=44px     │
├─────────────────────────────────────────────────────────────────────────────┤
│ Footer U03 (đầy đủ ở mọi mobile screen):                                    │
│   [BrandLogo] · [4 link thật flex-wrap >=44px] · Disclaimer + rulesVersion  │
└─────────────────────────────────────────────────────────────────────────────┘

[ANNOTATION B — DESKTOP 1024px / 1440px (Container 1240px, Header 5 mục, AST-MOTIF-01 <= 15%)]
┌─ 1440px (Container max 1240px căn giữa, pad 32px) ──────────────────────────┐
│ Header (72px): [Logo + Lịch Việt] | [Hôm nay | Lịch tháng | Lịch năm | ...] │
├─────────────────────────────────────────────────────────────────────────────┤
│ Breadcrumb (1 dòng, ẩn ở SCR-01 & Error) + DateNavigator (1 hàng ngang)     │
├─────────────────────────────────────────────────────────────────────────────┤
│ Main Content:                                                               │
│  • SCR-01: 2 cột (DayHero trái 80px + motif góc | CompactGrid + Lễ phải)    │
│  • SCR-02: 2 cột trên (DayHero | InfoCard) + HourTable full-width bên dưới  │
│  • SCR-03: 70/30 (Grid 7×6 trái ~108×80px/ô | Sticky DayDetailPanel phải)   │
│  • SCR-04: 4 cột × 3 hàng (6 hàng tuần đều nhau) + MajorHolidays 2 cột      │
│  • SCR-05: Card Form max 760px căn giữa (Input 3 cột ngang) + Card Kết quả  │
│  • SCR-06: Card max 960px (4 pill 1 hàng + Toggle + HolidayItem ngang)      │
│  • SCR-07: ArticleLayout max 960px (prose <=70ch) / ErrorState max 720px    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Ma trận Kiểm định 5 Breakpoint Theo Từng Màn hình (`SCR-00`–`SCR-07`)

| Màn hình | `360px` (`xs` hẹp) | `390px` (`xs` Mobile ref) | `768px` (`md` Tablet) | `1024px` (`lg` Desktop nhỏ) | `1440px` (`xl` Desktop ref) |
|---|---|---|---|---|---|
| **`SCR-00`** App Shell | Top Bar `60px` (`28px` logo + `44×44` menu); padding `12px`; Drawer `min(320px, 88vw)`; Footer wrap 2 hàng `>= 44px`. | Top Bar `64px`; padding `16px`; `DateNavigator` 2 hàng; Footer 4 link wrap đều. | Vẫn dùng Top Bar + Drawer (`< 1024px`); padding `24px`; `DateNavigator` & Footer 1 hàng ngang. | **Header ngang 5 mục** (`gap: 20px`, không rớt 2 dòng); padding `24px`; `DateNavigator` 1 hàng. | Header `72px` (`gap: 28–32px`); container `1240px` căn giữa; padding `32px`; motif biên mờ `<= 15%`. |
| **`SCR-01`** Trang chủ | 1 cột; `DayHero` `56px` date, CTA `44px` full-width; `CompactGrid` 7 cột (`46.3×44px`), âm `12px`; **ẩn Breadcrumb & motif**. | 1 cột; `DayHero` gọn *above-the-fold*; `CompactGrid` 7 cột (`~49×48px`); `UpcomingHolidays` + Footer `U03`. | 1 cột max `680px` căn giữa; `DateNavigator` 1 hàng; `DayHero` `64–72px`; `CompactGrid` ô `52px`. | **2 cột** (`1fr` / `1.05fr`, `gap: 20px`); kiểm tra `DateNavigator` không ép cột trái `~470px`. | **2 cột** cân đối (`520–580px` trái); số ngày `80px` + motif góc nhẹ; mini-grid + lễ bên phải. |
| **`SCR-02`** Lịch ngày | 1 cột; Breadcrumb 4 cấp wrap; `DateNavigator` 2 hàng; 2 CTA xếp dọc `44px`; `HourTable` 3 cột (`312px`) **0 cuộn ngang**. | 1 cột; `DayHero` + `InfoCard` (Can Chi/Tiết khí) + `HourTable` 13 dòng; **ẩn motif**, **activeNav `none`**. | 1 cột max `720px` căn giữa; `DateNavigator` 1 hàng; 2 CTA nằm ngang; `HourTable` 4 cột (`có cột qua nửa đêm`). | **2 cột trên** (`DayHero` | `InfoCard`) + `HourTable` full-width; 2 CTA wrap an toàn nếu hẹp. | 2 cột thoáng `gap: 24px` + `HourTable` full-width + `SourceNote` + Footer `U03`. |
| **`SCR-03`** Lịch tháng | 1 cột; lưới `7×6` (`46.3×56px`/ô, `T7=#232522`, `CN=#8A3438`); `DayDetailPanel` xếp dưới lưới; Legend wrap 2–3 dòng. | 1 cột; lưới 7 cột (`~49×58px`/ô), hiện số dương + số âm + dot lễ; `DayDetailPanel` & `Sự kiện trong tháng` bên dưới. | 1 cột max `720px`; lưới `~96×68px`/ô hiện thêm tên lễ rút gọn `1 dòng ellipsis`; `DayDetailPanel` chia 2 cột nội bộ. | **2 cột** (`1.9fr` | `minmax(300px, 1fr)`); panel `sticky`; kiểm tra chuỗi `"Chưa xác minh"` không tràn cột `300px`. | **2 cột 70/30** (`~810px` grid, `~108×80px`/ô | `~350px` sticky panel); `Sự kiện trong tháng` full bên dưới. |
| **`SCR-04`** Lịch năm | **1 cột × 12 thẻ** (`336px`/thẻ, số `14px`, 6 hàng đều); `DateNavigator` 2 hàng; **ẩn motif**; danh sách lễ 1 cột. | **2 cột × 6 hàng** (`174px`/thẻ, số **`12px`**, `T7=#232522`, 6 hàng đều không chạm đáy); lễ 1 cột + CTA `/ngay-le`. | **3 cột × 4 hàng** (`~224px`/thẻ, số `13px`); `DateNavigator` 1 hàng; lễ 2 cột gọn; motif nhẹ góc. | **4 cột × 3 hàng** (`~228px`/thẻ, số `13px`); `Tháng 12` + badge `Tháng này` vừa 1 dòng; lễ 2 cột. | **4 cột × 3 hàng** (`~275px`/thẻ, số `13–14px`, `gap: 20px`); 12 tab stop duy nhất ở lưới; lễ 2 cột. |
| **`SCR-05`** Đổi ngày | 1 cột; input `Ngày`/`Tháng`/`Năm` xếp **dọc** (`font 16px`, cao `44px`); nút `Đổi ngày`/`Đặt lại` **xếp dọc**; kết quả `0` stale. | 1 cột; input dọc, inline error ngay dưới field; nút 2 cột `1fr 1fr`; sửa contrast nút disabled (`#EFECE6`/`#767972`). | Card max `680px`; input **3 cột ngang** (`align-items: start` tránh lệch khi có lỗi dưới 1 cột); nút căn giữa. | Card max `740px`; input **3 cột ngang** (`gap: 16px`); `Loại tháng` ngay dưới khi ở `Âm → Dương`. | Card max `760px` căn giữa; Desktop Header `72px` + motif nhẹ + `CLS <= 0.1` giữa Empty ↔ Result. |
| **`SCR-06`** Ngày lễ | 1 cột; `DateNavigator` 2 hàng; filter **lưới 2×2** (`>= 44px`) + toggle; `HolidayItem` dọc gọn (`72px` pill trái); **ẩn motif**. | 1 cột; filter `2×2`; toggle `Mùng 1 & Rằm`; badge có icon + viền không đẩy chevron `›` ra ngoài thẻ. | `DateNavigator` 1 hàng; 4 pill lọc 1 hàng ngang; `HolidayItem` hàng ngang 3 vùng; motif nhẹ. | Max `920px`; 4 pill + toggle gọn 1 hàng; `HolidayItem` thẳng hàng (`124px` | `flex:1` | `badge+chevron`). | Max `960px` căn giữa; khoảng thở rộng `min-height: 64px`/item; `CLS <= 0.1` khi đổi filter. |
| **`SCR-07`** Hỗ trợ & Lỗi | 1 cột; mục lục anchor wrap `>= 44px`; bảng `RuleSource` chuyển **stacked card 1 cột**; Error CTA xếp dọc full-width. | 1 cột; `ArticleLayout` 5 khối; Error card ẩn Breadcrumb, **ẩn motif**, **activeNav `none`**, icon nội bộ. | `ArticleLayout` `70ch`, bảng `RuleSource` gọn; Error card max `680px`, 2 CTA nằm ngang. | `ArticleLayout` max `920px`; Error card max `720px` (2 cột `[Icon 96px | Nội dung + Picker + CTA]`). | `ArticleLayout` max `960px` (`70ch` đọc dài); Error card max `720px` gọn *above-the-fold*. |

---

## 4. Kiểm định Phóng đại `200%` Zoom & Text Resize (WCAG 1.4.4 & 1.4.10)

Theo chuẩn WCAG 2.2 AA (`FR-12`, `TC-022`), người dùng phóng to **`200%` Browser Zoom** (hoặc tăng `root font-size` lên `32px`) không được mất chức năng, không xuất hiện thanh cuộn ngang ở màn hình Desktop chuẩn (`>= 1280px`) và không bị đè/cắt chữ:

| Kịch bản Zoom `200%` | Viewport CSS Tương đương | Cơ chế Đáp ứng Tự động của Hệ thống Breakpoint | Điểm Rủi ro Tiềm ẩn & Ràng buộc Phòng ngừa (`W01`–`W13`) |
|---|---|---|---|
| **Desktop `1440px` @ `200%` zoom** | **`720px` CSS px** (`sm`) | Tự động kích hoạt chế độ Tablet/Mobile Header (**`☰ Menu` + Drawer** `< 1024px`) thay vì ép 5 mục nav tiếng Việt tràn/rớt dòng; lưới `SCR-01`/`SCR-03` chuyển sang 1 cột (`DayDetailPanel` xuống dưới lưới); `SCR-04` chuyển `2 cột`; `SCR-05` giữ input 3 cột hoặc tự wrap. | **Không** đặt `min-width: 800px` cho lưới `SCR-03` hay bảng `SCR-02`; `DateNavigator` cho phép `flex-wrap: wrap` nếu chữ `"Tháng 12 năm 2026"` quá rộng ở `720px`. |
| **Desktop `1280px` @ `200%` zoom** | **`640px` CSS px** (`sm`) | Tương đương ranh giới `sm`: `DateNavigator` tự chuyển sang 2 hàng nếu chật (`< 640px` / wrap); `SCR-03` lưới 7 cột có `~86px`/ô vẫn đọc cực rõ cả dương lẫn âm; `SCR-06` filter 4 pill `flex-wrap: wrap` thành 2 hàng sạch. | Dùng `rem` (`0.75rem`..`2rem`) cho toàn bộ cỡ chữ và `min-height: 2.75rem` (`44px`) cho nút bấm để khi zoom chữ không đâm xuyên khung nút. |
| **Desktop nhỏ `1024px` @ `200%` zoom** | **`512px` CSS px** (`xs`) | Khớp hoàn toàn bố cục `xs` Mobile (`385–639px`): Top Bar + Drawer, `DateNavigator` 2 hàng, `SCR-04` `2 cột`, `SCR-05` input xếp dọc, `SCR-06` lưới `2×2`. | Cấm dùng media query theo `device-width` hay User-Agent; **bắt buộc** dùng `min-width` CSS viewport chuẩn (`rem` hoặc `px`). |
| **Text-only Zoom `200%` (Browser Font Size `32px`)** | Viewport giữ `1440px` nhưng `1rem = 32px` | Mọi token typography dùng `rem` co giãn đồng bộ; `height` thay bằng `min-height` trên Card, Pill, `CalendarCell`, `HolidayItem`, `Button` để khối tự cao lên khi chữ lớn gấp đôi. | Kiểm tra `SCR-03` legend bar, `SCR-06` `HolidayItem` (ngày dương + badge + chevron) và `SCR-04` tiêu đề `Tháng 12` + badge `Tháng này` dùng `flex-wrap: wrap` để badge tự xuống dòng khi chữ `200%`. |

---

## 5. Kiểm định Accessibility WCAG 2.2 AA Toàn Hệ thống (`NFR-06`)

### 5.1 Ma trận Độ tương phản Màu sắc (Contrast Audit — Kế thừa `design-system.md` §2.3)

Mọi văn bản thường đạt **`>= 4.5:1`**, văn bản lớn (`>= 24px` thường hoặc `>= 18.67px` đậm) và viền điều khiển/icon UI (WCAG 1.4.11) đạt **`>= 3.0:1`**:

| Nhóm Thành phần | Token Foreground / Background | Mã Hex | Tỷ lệ Đo Thực tế | Chuẩn WCAG AA | Quy tắc Bắt buộc |
|---|---|---|---|---|---|
| **Văn bản chính & phụ** | `--lv-color-text-primary` / `surface` | `#232522` / `#FFFFFF` | **`15.45 : 1`** | `>= 4.5:1` | **PASS (AAA)** — Tiêu đề, ngày dương, nội dung chính |
| | `--lv-color-text-primary` / `bg` | `#232522` / `#F8F5EF` | **`14.20 : 1`** | `>= 4.5:1` | **PASS (AAA)** — Văn bản trên nền trang |
| | `--lv-color-text-secondary` / `surface` | `#5F625B` / `#FFFFFF` | **`6.20 : 1`** | `>= 4.5:1` | **PASS** — Số âm, nhãn phụ, giờ hắc đạo |
| | `--lv-color-text-secondary` / `bg` | `#5F625B` / `#F8F5EF` | **`5.70 : 1`** | `>= 4.5:1` | **PASS** — Breadcrumb không active, phụ đề |
| | `--lv-color-text-secondary` / `surface-muted` | `#5F625B` / `#F4EFE7` | **`5.42 : 1`** | `>= 4.5:1` | **PASS** — `SourceNote`, khối `unavailable`, badge Kỷ niệm |
| | `--lv-color-text-outside` / `surface-muted` | `#686B64` / `#F4EFE7` | **`4.73 : 1`** | `>= 4.5:1` | **PASS** — Ô tháng liền kề (`OutsideMonth`) |
| **Thương hiệu & Lịch** | `--lv-color-weekend` / `surface` | `#8A3438` / `#FFFFFF` | **`7.99 : 1`** | `>= 4.5:1` | **PASS** — Cột `CN` (**không áp cho `T7`**) |
| | `--lv-color-primary` / `surface` | `#A52B33` / `#FFFFFF` | **`7.02 : 1`** | `>= 4.5:1` | **PASS** — Số ngày hero, link nội bộ, viền `Today` |
| | `--lv-color-text-on-primary` / `primary` | `#FFFFFF` / `#A52B33` | **`7.02 : 1`** | `>= 4.5:1` | **PASS** — Nút Primary, ô `Selected`, filter active |
| | `--lv-color-text-on-primary` / `primary-hover` | `#FFFFFF` / `#84232A` | **`9.31 : 1`** | `>= 4.5:1` | **PASS (AAA)** — Hover nút Primary |
| | `--lv-color-primary` / `primary-soft` | `#A52B33` / `#F9E9E8` | **`5.96 : 1`** | `>= 4.5:1` | **PASS** — Badge `Hôm nay`, active Drawer, `Nghỉ chính thức` |
| | `--lv-color-text-accent` / `accent-soft` | `#7B5822` / `#F7F0E2` | **`5.68 : 1`** | `>= 4.5:1` | **PASS** — Badge `Tháng nhuận` / `Truyền thống` |
| | `--lv-color-accent-decor` / `bg` | `#A77C3A` / `#F8F5EF` | **`3.45 : 1`** | `>= 3.0:1` UI only | **CẤM dùng cho chữ nhỏ `<= 16px`** (chỉ viền/motif) |
| **Phản hồi & Lỗi** | `--lv-color-success` / `success-soft` | `#24664C` / `#EAF4EF` | **`6.07 : 1`** | `>= 4.5:1` | **PASS** — `Đã sao chép`, `verified`, `Giờ Hoàng đạo` |
| | `--lv-color-info` / `info-soft` | `#125799` / `#EAF3FC` | **`6.57 : 1`** | `>= 4.5:1` | **PASS** — `Ngày làm việc (Hoán đổi)`, banner info |
| | `--lv-color-warning` / `warning-soft` | `#8A5300` / `#FEF5E6` | **`5.85 : 1`** | `>= 4.5:1` | **PASS** — Cảnh báo thiếu override, `unavailable` |
| | `--lv-color-danger` / `danger-soft` | `#B42318` / `#FDECEC` | **`5.76 : 1`** | `>= 4.5:1` | **PASS** — Inline error `422`, pill lỗi `404`/`500`/`503` |
| **Viền & Focus & Disabled** | `--lv-color-focus-ring` / `surface` | `#1268B3` / `#FFFFFF` | **`5.74 : 1`** | `>= 3.0:1` (UI) | **PASS** — Vòng focus `2px solid #1268B3` |
| | `--lv-color-border-control` / `surface` | `#8C857A` / `#FFFFFF` | **`3.65 : 1`** | `>= 3.0:1` (1.4.11) | **PASS** — Viền input, select, nút outline |
| | `--lv-color-text-disabled` / `disabled-bg` | `#767972` / `#EFECE6` | **`3.88 : 1`** | Ngoại lệ control disabled WCAG | **PASS** — Thay thế lỗi `#FFFFFF` trên `#B0B0B0` (`2.18:1`) ở mockup `SCR-05` |

### 5.2 Quy tắc Không Phụ thuộc Chỉ Màu sắc (WCAG 1.4.1 Use of Color)

| Khu vực UI | Dấu hiệu Bổ trợ Ngoài Màu sắc Bắt buộc |
|---|---|
| **`CalendarCell` (`SCR-01`, `SCR-03`)** | • `Today`: viền `2px solid #A52B33` + badge/chấm có nhãn `"Hôm nay"` + `aria-label` chứa `"Hôm nay"`.<br>• `Selected`: nền đặc `#A52B33` chữ trắng + `aria-selected="true"` (hoặc `aria-current="date"`).<br>• `Today + Selected`: nền đặc `#A52B33` + **viền trong trắng `2px`** (`box-shadow: inset 0 0 0 2px #FFFFFF`) + nhãn `"Hôm nay"`.<br>• `Holiday`: nền `#F7F0E2` + dot/icon ngôi sao/cờ + tên lễ trong `DayDetailPanel` & `aria-label` (không ẩn trong hover tooltip).<br>• `Disabled`: nền `#EFECE6`, gạch chéo nhẹ hoặc opacity giảm + `aria-disabled="true"` + bỏ thẻ `<a>`. |
| **`HolidayItem` (`SCR-06`)** | 6 biến thể badge phân biệt đồng thời bằng **Nhãn chữ + Icon `14px` + Kiểu viền**: `CalendarCheck` + viền solid (`Nghỉ chính thức`), `Calendar` (`Chưa nghỉ luật định`), `Flag` (`Kỷ niệm`), `Sparkles` (`Truyền thống`), `Moon` + viền dashed (`Mùng 1 / Rằm`), `Briefcase` (`Ngày làm việc (Hoán đổi)`). |
| **`HourTable` (`SCR-02`)** | Không dùng chấm xanh/xám đơn thuần; bắt buộc có cột/nhãn chữ **`"Giờ Hoàng đạo"`** và **`"Giờ Hắc đạo"`** (hoặc `"Chưa xác minh"` nếu `unavailable`). |
| **`ConverterForm` Error (`SCR-05`)** | Viền `2px solid #B42318` + nền `#FDECEC` + **icon tam giác cảnh báo** + **thông báo lỗi tiếng Việt ngay dưới trường** (`aria-invalid="true"`, `aria-describedby`). |
| **Liên kết trong Văn bản (`SCR-07`, `SourceNote`)** | Luôn có **`text-decoration: underline`** hoặc icon `ArrowRight` nội bộ (không chỉ đổi chữ sang màu đỏ `#A52B33`). |
| **Active Menu (`SCR-00`)** | Desktop: chữ Bold `700` + gạch chân `2px solid #A52B33` + `aria-current="page"`. Mobile Drawer: nền `#F9E9E8` + viền/thanh nhấn `3px solid #A52B33` + Bold `700`. |

### 5.3 Kiểm định Vùng chạm (`Touch Target >= 44×44 CSS px` — WCAG 2.5.8 / `NFR-06`, `NFR-07`)

- Mọi phần tử tương tác trên toàn site bắt buộc đạt tối thiểu **`44×44 CSS px`** (hoặc `min-height: 44px` với phần tử dạng thanh ngang rộng hơn `44px`):
  - **App Shell (`SCR-00`):** Logo link, nút `☰ Menu` (`44×44px`), nút Đóng Drawer `[✕]` (`44×44px`), 5 mục Nav + 2 mục Info trong Drawer (`min-height: 48px`), tất cả 4 link Footer trên Mobile (`min-height: 44px; display: inline-flex; align-items: center`), các mục `Breadcrumb` trên Mobile có padding chạm an toàn.
  - **Điều hướng ngày (`DateNavigator` & `DatePicker`):** Nút `‹`, `›` tối thiểu `44×44px`; nút mở Picker, nút `Hôm nay`/`Năm nay`, các nút trong dialog Picker `>= 44px`.
  - **Lưới lịch (`SCR-01`, `SCR-03`, `SCR-04`):** Ô `SCR-01` `>= 46×44px` (`360px`); ô `SCR-03` `>= 46×56px` (`360px`); trên `SCR-04` chỉ 12 tiêu đề `"Tháng 1"`..`"Tháng 12"` là link (`min-height: 44px`), không tạo nút nhỏ `21×21px` cho 365 ngày.
  - **Form & Danh sách (`SCR-05`, `SCR-06`, `SCR-07`):** Tab `role="tab"`, input, select, label radio `Tháng thường`/`Tháng nhuận`, nút `Đổi ngày`/`Đặt lại`/`Xem lịch ngày`/`Sao chép`/`Xóa bộ lọc`/`Thử lại`, pill lọc danh mục, toggle `Bao gồm Mùng 1 & Rằm`, từng thẻ `HolidayItem`, và thanh mục lục anchor `/gioi-thieu` đều `min-height: 44px`.

### 5.4 Điều hướng Bàn phím, Focus Management & Ngân sách Tab Stop

1. **Focus Ring Thống nhất (`WCAG 2.4.7`, `2.4.11`):**
   - Mọi phần tử tương tác dùng `:focus-visible { outline: 2px solid #1268B3; outline-offset: 2px; }`.
   - Riêng các ô liền kề trong `CalendarGrid` (`SCR-01`, `SCR-03`) dùng `outline-offset: -2px; position: relative; z-index: 2;` để viền focus xanh không bị ô kề cắt mất.
2. **Thứ tự Tab Tự nhiên & Skip Link:**
   - Phần tử focus đầu tiên: `<a href="#main-content" class="lv-skip-link">Bỏ qua đến nội dung chính</a>` (khi focus hiện nổi góc trên trái `z-index: 60`, vùng chạm `>= 44×44px`, chuyển focus vào `<main id="main-content" tabindex="-1">`).
   - Thứ tự chuẩn: `Skip link` → `BrandLogo (/)` → `5 mục Nav` (Desktop) hoặc `☰ Menu` (Mobile) → `Breadcrumb` (nếu có) → `DateNavigator` / `Filter` → `Nội dung chính (#main-content)` → `Footer`.
3. **Focus Trap & Focus Return:**
   - **Mobile Drawer (`SCR-00`):** Mở → lưu trigger `#lv-mobile-menu-trigger`, đặt `inert` cho nền ngoài, chuyển focus vào nút Đóng `[✕]` (hoặc mục đầu), giữ vòng `Tab`/`Shift+Tab` bên trong Drawer; `Escape` / click backdrop / `[✕]` → đóng và trả focus về `#lv-mobile-menu-trigger`; chọn link chuyển trang → đóng Drawer và mở khóa cuộn `body`.
   - **`DatePicker` Popover/Dialog (`SCR-01`–`04`, `06`):** Mở bằng `Enter`/`Space`, `Escape` đóng và trả focus về nút mở Picker.
4. **Ngân sách Tab Stop & Roving Tabindex:**
   - **`SCR-03` (`CalendarGrid` `7×6 = 42` ô):** Dùng `role="grid"`, `role="row"`, `role="columnheader"`, `role="gridcell"` với **Roving Tabindex**: chỉ ô đang chọn (hoặc ô đầu hợp lệ) có `tabIndex={0}`, `41` ô còn lại `tabIndex={-1}`. Phím `ArrowLeft`/`ArrowRight` (±1 ngày), `ArrowUp`/`ArrowDown` (±7 ngày), `Home`/`End` (đầu/cuối tuần), `Enter`/`Space` chọn ô (**giữ nguyên focus tại ô đang đứng, không giật scroll/focus xuống `DayDetailPanel`**). Nhấn `Tab` từ ô đang focus đi thẳng tới `DayDetailPanel` → `Xem chi tiết ngày`.
   - **`SCR-04` (`YearOverview` `365/366` ngày):** **365/366 ô số ngày là `<span>` tĩnh** (không focusable). Toàn lưới 12 tháng chỉ có **12 tab stop** (`Tháng 1`..`Tháng 12`), giữ tổng tab stop trang `~24–29` điểm.
   - **`SCR-05` (`ConverterForm`):** `role="tablist"` hỗ trợ `ArrowLeft`/`ArrowRight` đổi chiều; `Enter` submit form; **khi submit lỗi `422` → tự động `focus()` vào trường lỗi đầu tiên (`aria-invalid="true"`)**.
   - **`SCR-06` (`HolidayList`):** Mỗi `HolidayItem` chỉ dùng **1 `<Link href="/lich-ngay/YYYY-MM-DD">` bao trọn thẻ** (1 tab stop/sự kiện).

### 5.5 Thứ bậc Heading (`<h1>`–`<h4>`), ARIA Live Regions & Reduced Motion

| Màn hình | `<h1>` Duy nhất trên Trang | `<h2>` (Các khối chính) | `<h3>` (Nhóm con) | `aria-live` & Role Kiểm soát |
|---|---|---|---|---|
| **`SCR-01`** | `"Hôm nay — {weekdayVi}, {DD}/{MM}/{YYYY}"` *(hiển thị gọn hoặc `.lv-sr-only`)* | `DayHero` ngày chính · `Lịch tháng {M} năm {YYYY}` · `Ngày lễ sắp tới` | `Can Chi` · `Tiết khí` *(trong `InfoCard`)* | `StatusBanner` lỗi mini-grid dùng `role="alert"`; cảnh báo rollover dùng `role="status"` (`aria-live="polite"`). |
| **`SCR-02`** | `"Lịch ngày {DD}/{MM}/{YYYY} — {weekdayVi}"` | `Âm lịch & Sự kiện` · `Thông tin ngày` · `Giờ hoàng đạo (tham khảo)` | Nhóm con Can Chi / Tiết khí (nếu tách) | Nút `Sao chép liên kết` thông báo `"Đã sao chép."` trong vùng `aria-live="polite"`. |
| **`SCR-03`** | `"Lịch tháng {M} năm {YYYY}"` | `Chi tiết ngày đã chọn` · `Sự kiện trong tháng {M}/{YYYY}` | Nhãn con trong `DayDetailPanel` | Thay đổi ngày trong panel cập nhật vùng `aria-live="polite"` nhẹ; banner `?day` sai dùng `role="status"`. |
| **`SCR-04`** | `"Lịch năm {YYYY}"` | `<h2 class="lv-sr-only">Tổng quan 12 tháng năm {YYYY}</h2>` · `Ngày lễ và sự kiện nổi bật năm {YYYY}` | `Tháng 1` .. `Tháng 12` | Không có live region tự động làm nhiễu. |
| **`SCR-05`** | `"Đổi ngày âm dương"` | `Kết quả chuyển đổi` | Nhóm phụ Can Chi / Ngày lễ trong kết quả | Kết quả mới dùng `aria-live="polite"`; lỗi API `5xx`/`429`/mạng dùng `role="alert"`. |
| **`SCR-06`** | `"Ngày lễ và sự kiện năm {YYYY}"` | `Tháng 1` .. `Tháng 12` *(nhóm có sự kiện)* · `Nguồn dữ liệu & Quy ước lịch nghỉ` | *(Không nhảy cấp)* | Banner `?category` sai dùng `role="status"`; lỗi toggle client dùng `role="alert"`. |
| **`SCR-07`** | Tiêu đề trang (`/gioi-thieu`, `/chinh-sach`, hoặc `id="lv-error-title"` ở trang lỗi) | 5 mục `/gioi-thieu` (`#phuong-phap`..`#lien-he`) hoặc các mục `/chinh-sach` | Mục con bảng nguồn / quy ước | Trang lỗi tĩnh **không** lạm dụng `role="alert"` cho đoạn văn bản dài. |

- **Reduced Motion (`@media (prefers-reduced-motion: reduce)`):**
  - Đặt `transition-duration: 0.01ms !important; animation-duration: 0.01ms !important;` cho hover/focus, tắt hiệu ứng trượt Slide-over Drawer (hiện/ẩn tức thì) và tắt hiệu ứng shimmer của `Skeleton` (giữ khối nền xám kem tĩnh `#EFECE6`).
- **SSR Không Cần JavaScript (`TC-017`):**
  - Toàn bộ nội dung lõi (`SCR-01`–`SCR-04`, `SCR-06`, `SCR-07`) cùng `<a href>` của `DateNavigator`, `CalendarCell`, `HolidayItem`, `Breadcrumb`, `Footer` được render hoàn chỉnh trong HTML SSR ban đầu. Chỉ `DatePicker` nâng cao, `Sao chép liên kết` (URL trên address bar vẫn copy được), client filter/rollover và `SCR-05` tương tác cần JS tiến bộ (progressive enhancement).

---

## 6. Checklist Nghiệm thu `U11` (Phần Responsive & Accessibility)

- [x] **AC 1 — Annotated mockup/evidence theo 5 viewport (`360/390/768/1024/1440px`):** Đầy đủ kiểm kê `18` ảnh đã duyệt (`AST-U02-01`..`AST-U10-02`), quy chuẩn khắc phục toàn bộ sai lệch AI mockup, sơ đồ chú giải bố cục và chứng minh toán học không overflow / overlap tại `360px`.
- [x] **AC 1 — Kiểm định `200%` Zoom, Contrast, Keyboard, Focus, Touch & Reduced Motion:** Đầy đủ ma trận phóng đại `200%`, bảng contrast đo thực tế WCAG 2.2 AA, dấu hiệu ngoài màu, touch `>= 44×44px`, roving tabindex (`SCR-03`), tab-stop budget `12` mục (`SCR-04`), focus trap Drawer (`SCR-00`), heading `h1`–`h4`, `aria-live`, `prefers-reduced-motion` và Non-JS SSR (`TC-017`).
- [x] **Tuân thủ Pre-`G02` & Anti-Fake-Data:** Không viết production code/CSS thật trong `apps/web/`, không tạo DB, không trích xuất ngày mẫu minh họa làm dữ liệu thật.
