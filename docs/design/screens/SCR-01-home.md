# Đặc tả Màn hình `SCR-01` — Trang chủ "Hôm nay" (`/`)

- **Task ID:** `U04` — Thiết kế `SCR-01` Trang chủ Hôm nay *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Chờ Reviewer Agent kiểm định độc lập; đã nhận phê duyệt định hướng giao diện & 2 ảnh mockup `SCR-01` từ Chủ dự án tại `TASK/U04` §6 ngày `2026-12-18`)*
- **Ràng buộc Giai đoạn Design (Pre-`G02`):** Tài liệu này chỉ đặc tả thiết kế giao diện, hợp đồng dữ liệu, trạng thái, accessibility và responsive **trước Design Gate `G02`**. **KHÔNG** tạo production TSX/CSS/DB trong `apps/web/` hay `packages/calendar-engine/`, **KHÔNG** dùng `month = 13`, và **KHÔNG** hardcode hay trích xuất dữ liệu lịch minh họa từ ảnh mockup (`18/12/2026`, `25/12 Giáng sinh`, `01/01 Tết Dương lịch`) làm dữ liệu production hoặc fixture kiểm thử.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../../MASTER_DESIGN.md) (v1.2 — `FR-01`, `AC-01`, `FR-07`, `FR-12`, §10–§13, §15.2)
  - [00-product-brief.md](../../00-product-brief.md) (`A01` — `DONE`)
  - [02-ui-ux-design.md](../../02-ui-ux-design.md) & [flows.md](../flows.md) (`U01` — `DONE`, `UX-F01`)
  - [design-system.md](../design-system.md) & [ADR-009.md](../../adr/ADR-009.md) (`U02` — `DONE`)
  - [SCR-00-shell.md](./SCR-00-shell.md) & [components.md](../components.md) (`U03` — `DONE`)
  - [interfaces.md](../interfaces.md) (`S11` — `DONE`) · [routing-seo.md](../routing-seo.md) (`S12` — `DONE`) · [render-cache.md](../render-cache.md) (`S13` — `DONE`)
  - [assets/manifest.md](../assets/manifest.md) & [mockups/SCR-01/README.md](../mockups/SCR-01/README.md)
- **Ảnh mockup tham chiếu đã duyệt (`TASK/U04` §6):**
  - Desktop (`1440px` ref): [scr-01-home-desktop.jpg](../mockups/SCR-01/scr-01-home-desktop.jpg) (`1082×769 px`, `sha256: a836ff4d6037ffa0c058d67722eb0e68ef24a1ba1d32f6df699cef3105686932`)
  - Mobile (`390px` ref): [scr-01-home-mobile.jpg](../mockups/SCR-01/scr-01-home-mobile.jpg) (`538×779 px`, `sha256: 471df49a7317b5e3caaad151a618fd4eefa41e666db80c0edec009b04296894e`)

---

## 1. Mục tiêu, Route, SEO & Liên kết `FR` / `AC`

| Hạng mục | Đặc tả Chính thức (`S12`, `S13`, `U01`, `U03`) |
|---|---|
| **Mục tiêu người dùng (`FR-01`)** | Người dùng mở `/` (không cần đăng nhập) nhìn thấy ngay ngày dương lịch, thứ, ngày âm lịch đầy đủ (`isLeapMonth` rõ ràng), thông tin Can Chi / Tiết khí (nếu `verified`), lưới tháng rút gọn 7 cột (`T2`–`CN`) và các ngày lễ sắp tới theo chuẩn múi giờ `Asia/Ho_Chi_Minh` (`UTC+7`). |
| **Route & Canonical (`S12`)** | `/` · `200 OK` (bỏ qua query theo dõi `?utm_*` khỏi canonical) · `<link rel="canonical" href="https://<SITE_URL>/" />` · `index, follow` (trừ Staging `ALLOW_INDEXING=false`). |
| **Render & Cache (`S13`)** | **Dynamic SSR** (`force-dynamic` hoặc cache TTL `<= safeSecondsUntilVnMidnight`) gọi đúng 1 lần `CalendarService.getTodayView()`. `Cache-Control: private, no-cache, must-revalidate` (hoặc `s-maxage <= safeSecondsUntilVnMidnight`). **Không** cache qua `00:00:00 Asia/Ho_Chi_Minh` (`TC-021`). |
| **User Journey (`UX-F01`)** | Vào `/` → đọc ngay `DayHero` Hôm nay → rẽ nhánh sang `SCR-02` (`/lich-ngay/YYYY-MM-DD` qua CTA, nút Trước/Sau/Chọn ngày, ô mini-grid hoặc ngày lễ) hoặc `SCR-03` (`/lich-thang/YYYY/MM` qua nút `Xem lịch tháng`). |
| **JSON-LD (`S12` §6.2)** | `WebSite` (`name: "Lịch Việt"`, `url: SITE_URL`, `inLanguage: "vi-VN"`). Không gắn `SearchAction` hay `sameAs` giả. |
| **Liên kết AC gốc** | `AC-01` (giờ VN không theo TZ máy, qua nửa đêm tự đồng bộ, chuyển ngày nhất quán), `FR-07` (`ADR-016`: tách `DATA-CORE` & `DATA-CULT`), `FR-12` (Light Mode), `NFR-06` (A11y/Keyboard), `NFR-07` (Responsive `360px`–`1440px+`), `TC-001`, `TC-017`, `TC-021`. |

---

## 2. Wireframe, High-Fidelity Layout & Khắc phục Sai lệch Mockup AI

### 2.1 Wireframe Cấu trúc Đọc & Bố cục Desktop vs Mobile

> **Quy ước `<h1>` (`SCR-00-shell.md` §5.1):** Trang `/` có đúng **1 thẻ `<h1>`** là `"Hôm nay"` (hiển thị gọn hoặc `.sr-only` gắn ngữ cảnh đầu `<main>` theo `SCR-00` §5.1 — xem §6.1), các tiêu đề khối (`DayHero` ngày, `Lịch tháng`, `Ngày lễ sắp tới`) dùng `<h2>` và tiêu đề nhóm con (`Can Chi`, `Tiết khí`) dùng `<h3>` để bảo đảm thứ tự đọc và cây heading `h1 > h2 > h3` không bị nhảy cấp.

#### A. Desktop (`>= 1024px`, tham chiếu `1440px`) — Bố cục 2 cột

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Header SCR-00] BrandLogo (Lịch Việt -> /) | Hôm nay* | Lịch tháng | ...     │
├──────────────────────────────────────────────────────────────────────────────┤
│ <main id="main-content">  (Breadcrumb ẨN trên SCR-01 /)                      │
│   <h1 class="lv-sr-only">Hôm nay — Lịch Việt</h1> (hoặc tiêu đề đầu vùng)   │
│                                                                              │
│   Grid 2 cột (Desktop >= 1024px: 6/6 hoặc 5.5fr / 6.5fr, gap: 24px)          │
│   ┌─────────────────────────────────┐  ┌──────────────────────────────────┐  │
│   │ CỘT TRÁI: DayHero (home)        │  │ CỘT PHẢI (Trên): CompactMonthGrid│  │
│   │ [‹] [Thứ..., DD/MM/YYYY ▼] [›]  │  │ [‹]   Tháng M năm YYYY [▼]   [›] │  │
│   │ [Hôm nay] (badge trạng thái)    │  │  T2   T3   T4   T5   T6   T7  CN  │  │
│   │                                 │  │ ┌───┬───┬───┬───┬───┬───┬───┐    │  │
│   │        SỐ NGÀY DƯƠNG LỚN        │  │ │D/Â│D/Â│...│   │   │   │   │    │  │
│   │         (tabular-nums)          │  │ └───┴───┴───┴───┴───┴───┴───┘    │  │
│   │            Thứ ...              │  │ [■ Hôm nay] [□ Ngày liền kề]     │  │
│   │        Tháng M năm YYYY         │  │            [Xem lịch tháng]      │  │
│   │ ─────────────────────────────── │  └──────────────────────────────────┘  │
│   │  Khối Âm lịch & Văn hóa:        │                                        │
│   │  Ngày {lDay} tháng {lMonth}     │  ┌──────────────────────────────────┐  │
│   │  {nhuận?} Âm lịch               │  │ CỘT PHẢI (Dưới): Ngày lễ sắp tới │  │
│   │  [Badge lễ hôm nay nếu có]      │  │ <h2>Ngày lễ sắp tới</h2> [Xem ->]│  │
│   │  Can Chi | Tiết khí (FR-07)     │  │ • DD/MM · Tên sự kiện [Loại lễ]  │  │
│   │                                 │  │   (Ngày âm kèm theo nếu có)      │  │
│   │     [Xem chi tiết ngày ->]      │  │ • ...                            │  │
│   └─────────────────────────────────┘  └──────────────────────────────────┘  │
│   [SourceNote: Nội dung văn hóa dân gian chỉ mang tính tham khảo · Nguồn]    │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Footer SCR-00] Lịch Việt | Giới thiệu · Phương pháp & nguồn · Chính sách ·  │
│                 Báo lỗi dữ liệu | rulesVersion · verifiedSolarRange          │
└──────────────────────────────────────────────────────────────────────────────┘
```

#### B. Mobile Web (`360px`–`1023px`, tham chiếu `390px`) — Bố cục 1 cột

```text
┌────────────────────────────────────────┐
│ [Header Mobile SCR-00] Lịch Việt  [☰]  │
├────────────────────────────────────────┤
│ <main id="main-content">               │
│   1. DateNavigator (mode="day")        │
│      [‹] [DD/MM/YYYY - Chọn ngày ▼][›] │
│   2. DayHero (home)                    │
│      [Ngày lớn] | Thứ ..., Tháng/Năm   │
│      Badge: Hôm nay | Âm lịch          │
│      Ngày {lDay} tháng {lMonth}{nhuận?}│
│      Can Chi  | status / giá trị       │
│      Tiết khí | status / giá trị       │
│      [     Xem chi tiết ngày     ]     │
│   3. CompactMonthGrid (7 cột T2–CN)    │
│      [‹]  Tháng M năm YYYY [▼]   [›]   │
│      T2  T3  T4  T5  T6  T7  CN        │
│      (Mỗi ô: số dương + số âm nhỏ)     │
│      [Chú giải]     [Xem lịch tháng]   │
│   4. Ngày lễ sắp tới                   │
│      • DD/MM · Tên sự kiện [Loại]      │
│      [Xem tất cả ->]                   │
│   5. SourceNote (tham khảo & nguồn)    │
├────────────────────────────────────────┤
│ [Footer SCR-00 ĐẦY ĐỦ]                 │
│ Lịch Việt · 4 link thật (flex-wrap)    │
│ rulesVersion · verifiedSolarRange      │
└────────────────────────────────────────┘
```

### 2.2 Bảng Hiệu chỉnh Bắt buộc Từ Mockup AI (`TASK/U04` §6)

Hai ảnh `scr-01-home-desktop.jpg` và `scr-01-home-mobile.jpg` là **tài liệu tham chiếu bố cục và phong cách đã duyệt**, nhưng khi đặc tả và lập trình (`U12`, `W06`) bắt buộc áp dụng **8 hiệu chỉnh sau**:

| STT | Điểm sai lệch trên Mockup AI | Quy chuẩn Chuẩn hóa cho `SCR-01` |
|---|---|---|
| 1 | Trên lưới tháng Desktop (`scr-01-home-desktop.jpg`), các ngày `19`, `25`, `26` thuộc tháng hiện tại bị tô xám mờ giống ngày ngoài tháng (`30`, `1`, `2`, `3`). | **Khắc phục tuyệt đối:** Chỉ ngày thuộc tháng trước/sau (`cell.isCurrentMonth === false`) mới dùng state `outside-month` (`#F4EFE7` / `#686B64`). Toàn bộ các ngày trong tháng hiện tại (bao gồm `19`, `25`, `26`) phải dùng màu chuẩn `#232522` (hoặc `#8A3438` nếu là `CN`). |
| 2 | Ảnh `scr-01-home-desktop.jpg` có hiển thị thanh Breadcrumb `Trang chủ / Hôm nay` phía trên 2 cột. | **Ẩn Breadcrumb trên `/`:** Tuân thủ [SCR-00-shell.md §3.3](./SCR-00-shell.md#33-breadcrumb-scr-02scr-07-trừ-trang-lỗi) và `§3.1` bên dưới — trang chủ `SCR-01` (`/`) là gốc cấp 0 nên **không** render `<Breadcrumb />`. |
| 3 | Ô lịch tháng trên mockup chỉ hiện số dương, chưa có số âm nhỏ kèm theo. | **Bổ sung ngày âm trong từng ô lịch** khi `cell.lunar !== null` (`cell.lunar.day`, ngày Mùng 1 ghi `1/M` hoặc `1/MN`, cỡ chữ `--lv-type-cell-lunar` `12px`, `tabular-nums`), vẫn giữ đủ `7` cột không tràn ngang từ `360px`. |
| 4 | Trên `scr-01-home-mobile.jpg`, thanh điều hướng đầu trang ghi `"Tháng 12 năm 2026"` dễ gây nhầm giữa điều hướng ngày và điều hướng tháng. | **Tách biệt rõ 2 điều hướng:** Thanh `DateNavigator` của `DayHero` dùng `mode="day"` (`[‹ Ngày trước]`, `[DD/MM/YYYY — Chọn ngày ▼]`, `[Ngày sau ›]`); khối `CompactMonthGrid` có thanh điều hướng tháng riêng (`[‹]`, `Tháng M năm YYYY`, `[›]`) ở ngay đầu thẻ lưới tháng. |
| 5 | Trên `scr-01-home-mobile.jpg`, Footer bị thu gọn chỉ còn 3 link (`Giới thiệu`, `Phương pháp & nguồn`, `Chính sách`), thiếu logo, thiếu link thứ 4 (`Báo lỗi dữ liệu`) và thiếu metadata. | **Kế thừa nguyên vẹn Footer `U03` ([SCR-00-shell.md §3.5](./SCR-00-shell.md#35-footer-scr-00)):** Đủ `BrandLogo`, đủ **4 link thật**, ghi chú tham khảo văn hóa và metadata động `rulesVersion` + `verifiedSolarRange` trên cả Desktop và Mobile (`flex-wrap: wrap`, không tràn ngang ở `360px`). |
| 6 | Ảnh mockup hiển thị nhãn `"Minh họa"` và ngày mẫu (`18/12/2026`, `25/12 Giáng sinh`, `01/01 Tết Dương lịch`). | Nhãn `"Minh họa"` **chỉ dùng trong tư liệu thiết kế / prototype `U12`**. Trên ứng dụng production (`W06`), **cấm hardcode** bất kỳ ngày mẫu nào; toàn bộ ngày, âm lịch, lễ, Can Chi đọc 100% từ `TodayViewDto` & `CalendarMetaDto`. |
| 7 | Họa tiết mây kỷ hà trên `DayHero` Mobile đặt cạnh khối chữ âm lịch có thể chạm text tại `360px`. | `AST-MOTIF-01` (`opacity <= 0.15`, `aria-hidden="true"`) **chỉ hiển thị trên Desktop (`>= 1024px`)** hoặc khu vực trống an toàn; **ẩn trên `< 768px` (`360px`/`390px`)** để bảo đảm tương phản và khoảng thở cho chữ tiếng Việt. |
| 8 | Chữ `18` và tiêu đề thứ/ngày cần gắn với semantic `<h1>`–`<h3>` và vùng chạm `>= 44px`. | Nút `‹`/`›`, nút mở `DatePicker`, CTA `Xem chi tiết ngày`, `Xem lịch tháng`, `Xem tất cả`, từng ô ngày trên mini-grid và từng dòng ngày lễ đều đạt `min-height: 44px` (`>= 44×44px` cho nút vuông/ô lịch). |

### 2.3 Ma trận Responsive tại 5 Mốc Kiểm thử (`360`, `390`, `768`, `1024`, `1440px`)

| Mốc Viewport | Bố cục Cột & Container | `DayHero` (`SCR-01`) | `CompactMonthGrid` (7 cột `T2`–`CN`) | `UpcomingHolidays` & `SourceNote` | Bảo vệ Tràn ngang (`NFR-07`) |
|---|---|---|---|---|---|
| **`360px`** (`xs`) | 1 cột dọc, padding `12px`, `gap: 16px` | `DateNavigator` chế độ ngày xếp gọn (`[‹]` + picker `flex: 1; min-width: 0` + `[›]`); số ngày `56px`; ẩn `AST-MOTIF-01`; CTA full-width `height: 44px`. | Rộng `336px`: `repeat(7, minmax(0, 1fr))`, `gap: 2px`; mỗi ô `min-height: 44px`, số dương `14px`–`15px`, số âm `12px` (`min-font-size >= 12px`). | Mỗi `HolidayItem` cao `>= 44px`, `flex-wrap` nếu tên lễ dài (`overflow-wrap: break-word`). | `min-width: 0` mọi flex/grid item; 0 thanh cuộn ngang (`scrollWidth <= clientWidth`). |
| **`390px`** (`xs`, Mobile ref) | 1 cột dọc, padding `16px`, `gap: 16px` | Khớp `scr-01-home-mobile.jpg` (cộng chỉnh sửa tách `DateNavigator mode="day"`): số ngày `56px` đặt cạnh Thứ/Tháng/Năm; khối âm lịch + `FR-07` ngay dưới; toàn bộ `DayHero` nằm gọn trong màn hình đầu tiên (`above the fold`). | Rộng `358px`: 7 cột thoáng (~`48px`/ô), hiện đủ số dương + số âm + chấm lễ + chú giải wrap gọn 2 mục. | Card `Ngày lễ sắp tới` + Footer `U03` đầy đủ 4 link wrap 2 hàng. | Tất cả vùng chạm `>= 44×44px`. |
| **`768px`** (`md`, Tablet) | 1 cột (max-width nội dung `680px` căn giữa) hoặc 2 cột gọn tùy mật độ — ưu tiên **1 cột thoáng** (`gap: 20px`) để lưới 7 cột và `DayHero` không bị bóp | `DateNavigator` `mode="day"` nằm gọn 1 hàng ngang; số ngày `64px`–`72px`. | Lưới 7 cột rộng rãi (`min-height: 52px`/ô), hiển thị số dương + số âm + badge/chấm lễ rõ ràng. | Danh sách lễ 1 dòng/mục có badge phân loại rõ ràng. | Header giữ Mobile Top Bar + Drawer (`< 1024px`). |
| **`1024px`** (`lg`, Desktop nhỏ) | **2 cột** (`grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr)`, `gap: 20px`), padding `24px` | Cột trái: `DayHero` đầy đủ, số ngày `72px`–`80px`, `DateNavigator` 1 hàng trong card hoặc đầu hero. | Cột phải trên: lưới 7 cột `min-height: 48px`/ô, chú giải + nút `Xem lịch tháng` cùng hàng không vỡ. | Cột phải dưới: `Ngày lễ sắp tới`; `SourceNote` kéo ngang đáy 2 cột. | Kiểm tra chuỗi `Thứ Tư, 18/12/2026` trong `DateNavigator` không làm vỡ layout ở cột `~470px`. |
| **`1440px`** (`xl`, Desktop ref) | **2 cột** cân đối trong `--lv-container-max: 1240px`, `gap: 24px`, padding `32px` | Khớp `scr-01-home-desktop.jpg`: Cột trái `DayHero` (`520px`–`580px`), số ngày `80px`, họa tiết `AST-MOTIF-01` (`opacity <= 0.15`) hai góc phụ nhẹ nhàng. | Cột phải trên: `CompactMonthGrid` (`T2`–`CN`), ô `min-height: 52px`, ngày dương + ngày âm + dot lễ, chú giải + `Xem lịch tháng`. | Cột phải dưới: `Ngày lễ sắp tới`; `SourceNote` + Footer `U03` đầy đủ. | Căn giữa tối đa `1240px`, tỷ lệ đọc tối ưu. |

---

## 3. Đặc tả Chi tiết Từng Khối UI & Component Mapping (`U03`)

### 3.1 `AppShell` (`SCR-00`) trên Trang chủ `/`
- `activeNav = "today"` (mục `Hôm nay` gắn `aria-current="page"`, gạch chân `2px solid #A52B33` + Bold `700` trên Desktop, nền `#F9E9E8` + viền trên Mobile Drawer).
- **`Breadcrumb`:** **Ẩn** trên `SCR-01` (`breadcrumbs={undefined}`, theo `SCR-00-shell.md` §3.3).
- **`Footer`:** Kế thừa **100%** `Footer` từ `SCR-00-shell.md` §3.5 trên cả Desktop và Mobile (`BrandLogo` thu gọn + 4 link `/gioi-thieu`, `/gioi-thieu#nguon-du-lieu`, `/chinh-sach`, `/gioi-thieu#lien-he` + disclaimer + `rulesVersion` + `verifiedSolarRange` động từ `CalendarMetaDto`).

### 3.2 Khối Cột Trái: `DayHero` (`variant="home"`) + `DateNavigator` (`mode="day"`)

1. **Thanh `DateNavigator` (`mode="day"`):**
   - Đặt ở đỉnh `DayHero` (Desktop) hoặc ngay trên `DayHero` (Mobile, chỉnh lại nhãn thành ngày hiện tại thay vì `"Tháng 12 năm 2026"` như mockup AI).
   - Thành phần:
     - Nút **`‹`** (`aria-label="Ngày trước"`, `44×44px`): điều hướng tới `/lich-ngay/{prevDateIso}` (khi `navigation.prevDate !== null`, else `disabled`).
     - Nút trung tâm **`DatePicker`** (`aria-haspopup="dialog"`, `aria-expanded`): hiển thị `{weekdayVi}, {DD}/{MM}/{YYYY}` (Mobile gọn `{DD}/{MM}/{YYYY}` + icon lịch/chevron nếu cần), bấm mở popover chọn ngày bất kỳ trong `[minSolarYear..maxSolarYear]` rồi chuyển tới `/lich-ngay/YYYY-MM-DD`.
     - Nút **`›`** (`aria-label="Ngày sau"`, `44×44px`): điều hướng tới `/lich-ngay/{nextDateIso}` (khi `navigation.nextDate !== null`, else `disabled`).
     - Lưu ý: Trên `SCR-01` đang xem chính Hôm nay, không cần nút `[Hôm nay]` dư thừa gây trùng lặp (hoặc chỉ hiện trạng thái `Hôm nay` dạng badge trong Hero; khi mở `DatePicker` có nút tắt `Về Hôm nay` đóng popover).
2. **Thứ tự đọc trong `DayHero` (`AC-01`):**
   1. **Dòng ngữ cảnh:** Badge `Hôm nay` (`#A52B33` trên `#F9E9E8`, kèm ngày dương chuẩn VN) — *Lưu ý: nhãn `"Minh họa"` chỉ xuất hiện trong bản prototype/mockup `U12`, bị loại bỏ ở production `W06`*.
   2. **Khối ngày dương lớn:** Số ngày dương (`dayInfo.solar.day`, `--lv-type-display-date`, `tabular-nums`, màu `#A52B33`), Thứ (`Thứ Hai`..`Chủ nhật`, màu `#232522` hoặc `#8A3438` nếu `Chủ nhật`), Tháng & Năm (`Tháng {M} năm {YYYY}`).
   3. **Khối ngày âm nổi bật (`DATA-CORE`):**
      - Nhãn `"Âm lịch"` + chuỗi ngày âm đầy đủ từ `formatLunarDateVi(dayInfo.lunar)`: `"Ngày {lDay} tháng {lMonth}{ nhuận?} năm {lYear}"` (hoặc kèm tên năm âm lịch nếu có).
      - Nếu `dayInfo.lunar.isLeapMonth === true`: hiển thị thêm `Badge` **`Tháng nhuận`** (`#7B5822` trên `#F7F0E2`, viền `1px #E6D6B8`) — **tuyệt đối không dùng `month = 13`**.
      - Nếu ngày hiện tại có sự kiện trong `dayInfo.holidays` (vd: ngày lễ chính thức, Mùng 1, Rằm): hiển thị ngay badge tên sự kiện tại khối Hero kèm link hoặc phân loại rõ (`Ngày lễ` / `Kỷ niệm` / `Truyền thống`).
   4. **Tóm tắt Văn hóa Tham khảo (`FR-07` / `DATA-CULT` — Tách biệt rõ theo `ADR-016`):**
      - Hiển thị 2 ô ngang (Desktop) / 2 dòng gọn (Mobile): **`Can Chi`** và **`Tiết khí`**.
      - Khi `status === "verified"`: hiển thị giá trị (`canChi.value.year`, `month`, `day`; `solarTerm.value.name` + giờ giao tiết nếu `isTransitionDay`) + nhãn phụ *"Tham khảo"* + `sourceIds`.
      - Khi `status === "unavailable"`: hiển thị nền `#F4EFE7`, chữ `#5F625B`: *"Thông tin này đang được xác minh."* kèm link `"Tìm hiểu quy chuẩn"` → `/gioi-thieu#van-hoa`. **Tuyệt đối không hiển thị dữ liệu Can Chi/Tiết khí giả.**
   5. **CTA Chính:** Nút `Primary` **`Xem chi tiết ngày →`** (`min-height: 44px`, nền `#A52B33`, chữ `#FFFFFF`, `<Link href="/lich-ngay/{todayIso}">`) dẫn tới `SCR-02` để xem đầy đủ Can Chi, Tiết khí, 12 Giờ Hoàng đạo/Hắc đạo (`13` segments) và chi tiết sự kiện.

### 3.3 Khối Cột Phải (Trên): `CompactMonthGrid` (`CalendarGrid variant="compact"`)

1. **Header điều hướng tháng độc lập của lưới rút gọn:**
   - Gồm nút **`‹`** (`aria-label="Tháng trước"`), nhãn **`Tháng {M} năm {YYYY}`** (kèm nút chọn nhanh tháng/năm hoặc bấm chuyển tháng), nút **`›`** (`aria-label="Tháng sau"`).
   - **Ràng buộc `UX-F01` & `S13` §5.1:** Đổi tháng trên `CompactMonthGrid` dùng **React Local State** (khởi tạo từ `todaySolar.year`, `todaySolar.month`) và gọi tối đa 1 request `GET /api/v1/calendar/months/{YYYY}/{MM}` (với `{MM}` 2 chữ số zero-padded `01`..`12` theo `calendar-v1.yaml`; lưu in-memory `Map` cache theo `(year, month, rulesVersion)`). **Không làm thay đổi URL `/`** và **không làm thay đổi nội dung `DayHero` Hôm nay** bên cột trái.
   - Khi đang xem tháng khác với tháng của `todaySolar`, hiển thị thêm nút nhỏ `Về tháng này` (`min-height: 44px`) để reset state mini-grid về `todaySolar.year/month` trong `0ms` (không cần reload).
   - Disable nút `‹` tại `{minSolarYear}-01` và `›` tại `{maxSolarYear}-12` (`disabled`, `aria-disabled="true"`).
2. **Lưới 7 cột (`T2` → `CN`):**
   - Bắt buộc 7 cột cố định `T2`, `T3`, `T4`, `T5`, `T6`, `T7`, `CN` (tuần bắt đầu **Thứ Hai** theo `ADR-005` / `ADR-011`). Cột `CN` dùng `--lv-color-weekend` (`#8A3438`).
   - Đủ `4`–`6` hàng tuần phủ trọn vẹn tháng (hiển thị chính xác 28/29/30/31 ngày của tháng và các ô liền kề tháng trước/sau).
   - **Nội dung mỗi ô (`CalendarCell variant="compact"`):**
     - **Số dương** (`tabular-nums`, đậm vừa).
     - **Số âm nhỏ** (`cell.lunar.day` hoặc `1/{lunarMonth}{N}` khi là ngày mùng 1 âm; ẩn khi `cell.lunar === null`).
     - **Dấu hiệu ngày lễ (`cell.hasHoliday`):** chấm tròn nhỏ `#A52B33` (hoặc `#7B5822` cho truyền thống) ở góc ô + mô tả đầy đủ trong `aria-label` (không phụ thuộc hover).
     - **Trạng thái ô:** `today` (nền `#A52B33` chữ `#FFFFFF` hoặc viền nổi `#A52B33` + chấm trắng rõ ràng khi là ô hôm nay), `holiday` (nền nhấn nhẹ `#F7F0E2` + dot lễ), `outside-month` (chỉ áp dụng cho `cell.isCurrentMonth === false`: nền `#F4EFE7`, chữ `#686B64`), `disabled` (`cell.isBoundaryDisabled === true`: nền `#EFECE6`, chữ `#767972`, không render `<a>`).
     - **Hành động khi bấm ô hợp lệ:** Điều hướng `<Link href="/lich-ngay/{YYYY-MM-DD}">` tới `SCR-02` đúng ngày đó.
3. **Chú giải & CTA:**
   - Chú giải ký hiệu ngay dưới lưới: `Hôm nay`, `Ngày lễ` (nếu có), `Ngày liền kề (tháng trước/sau)` — dùng hình khối + nhãn chữ rõ ràng (không chỉ phân biệt bằng màu).
   - Nút `Secondary` **`Xem lịch tháng`** (`min-height: 44px`, `<Link href="/lich-thang/{gridYear}/{gridMM}">`) dẫn thẳng tới `SCR-03` của tháng đang hiển thị trên mini-grid.

### 3.4 Khối Cột Phải (Dưới): `UpcomingHolidays` (`HolidayList variant="upcoming-compact"`)

- **Tiêu đề khối (`<h2>`):** `Ngày lễ sắp tới` + link phụ **`Xem tất cả →`** (`min-height: 44px`, `<Link href="/ngay-le/{todaySolar.year}">`).
- **Nguồn dữ liệu:** `TodayViewDto.upcomingHolidays` (đã lọc từ `engine.getHolidays` trên server, tối đa `3–5` sự kiện gần nhất tính từ `todaySolar`, không gồm Mùng 1/Rằm lặp hằng tháng trừ khi cấu hình riêng để tránh chiếm chỗ danh sách lễ chính).
- **Nội dung mỗi dòng (`HolidayItem`):**
  - Link `<Link href="/lich-ngay/{YYYY-MM-DD}">` vùng chạm `min-height: 44px`.
  - Hiển thị: **Ngày dương (`DD/MM`)** · **Tên sự kiện** · **Ngày âm tương ứng** (nếu sự kiện gốc âm lịch hoặc cần tham chiếu, ghi rõ `"nhuận"` nếu có) · **Badge phân loại trung thực (`AC-06`, `S05`):**
    - `public-holiday` → `"Ngày lễ"` (kèm `"Nghỉ chính thức"` chỉ khi `isOfficialDayOff === true`).
    - `commemoration` → `"Ngày kỷ niệm"`.
    - `tradition` → `"Truyền thống"`.
    - Nếu `isOfficialDayOff === false` và có ghi chú hoán đổi (`annotate-swap`) → hiển thị badge `"Làm việc bù / Hoán đổi"` (`shortNote`), không hiển thị nhầm là ngày nghỉ.
- **Trạng thái rỗng hợp lệ:** Nếu không có sự kiện lễ sắp tới trong cửa sổ lọc → hiển thị thông báo trung lập *"Không có ngày lễ sắp tới trong thời gian gần."* kèm link `Xem lịch ngày lễ cả năm` → `/ngay-le/{todaySolar.year}`.

### 3.5 Khối `SourceNote` (Cuối `<main>`)

- Hiển thị gọn 1 dòng/thẻ nhẹ (`#F4EFE7`, viền `1px #E1DBD0`) cuối nội dung:
  - Tuyên bố bắt buộc (`ADR-016`): *"Thông tin văn hóa dân gian (Can Chi, tiết khí) chỉ mang tính tham khảo."*
  - Liên kết minh bạch tới `/gioi-thieu#nguon-du-lieu` (*"Nguồn & phương pháp tính lịch"*), hiển thị `rulesVersion` thực tế.

---

## 4. Data Mapping & Hợp đồng Dữ liệu (`TodayViewDto` + `CalendarMetaDto` — `S11`)

> **Ràng buộc:** Toàn bộ dữ liệu render SSR của `SCR-01` đi qua **1 lời gọi duy nhất** `CalendarService.getTodayView()` + `CalendarService.getMeta()` (lấy sẵn trong `AppShell`). Tuyệt đối không gọi `new Date()` ở Client Component để tính `todaySolar` hoặc `isToday` (`S13` §5.2).

| Thành phần UI trên `SCR-01` | Trường DTO Nguồn (`interfaces.md` §3.2) | Lớp Dữ liệu (`S07`) | Quy tắc Hiển thị & Kiểm soát Sai số |
|---|---|---|---|
| **Badge `Hôm nay` & Ngày dương lớn** | `TodayViewDto.dayInfo.solar` (`day`, `month`, `year`) & `dayInfo.isToday` | `ClockAdapter` (`UTC+7`) + `DATA-CORE` | `day` hiển thị nguyên văn (`1..31`, `tabular-nums`); `isToday` luôn `true` trên Hero trang chủ. |
| **Thứ trong tuần** | `TodayViewDto.dayInfo.weekday` | `DATA-CORE` | Render nhãn tiếng Việt từ helper thuần (`Thứ Hai`..`Chủ nhật`). |
| **Ngày âm lịch & Tháng nhuận** | `TodayViewDto.dayInfo.lunar` (`day`, `month`, `year`, `isLeapMonth`) | `DATA-CORE` | Format qua `formatLunarDateVi()`. Khi `isLeapMonth === true` bắt buộc ghi `"nhuận"` và hiện Badge `Tháng nhuận`. Cấm `month = 13`. |
| **Sự kiện trong ngày hôm nay** | `TodayViewDto.dayInfo.holidays[]` | `DATA-REF` (`HolidayOccurrence`) | Hiển thị tối đa các badge sự kiện trùng hôm nay (`title`, `category`, `isOfficialDayOff`, `isLeapMonthOccurrence`). |
| **Tóm tắt Can Chi** | `TodayViewDto.dayInfo.canChi` (`CulturalInfo<CanChi>`) | `DATA-CULT` (`FR-07`) | Chỉ hiện giá trị + `sourceIds` khi `status === "verified"`; khi `"unavailable"` hiện thẻ đang xác minh + link `/gioi-thieu#van-hoa`. |
| **Tóm tắt Tiết khí** | `TodayViewDto.dayInfo.solarTerm` (`CulturalInfo<SolarTermInfo>`) | `DATA-CULT` (`FR-07`) | Chỉ hiện tên tiết khí / `transitionAt` (`+07:00`) khi `status === "verified"`; khi `"unavailable"` hiện trạng thái trung lập. |
| **Nút `Ngày trước` / `Ngày sau` & Biên** | `TodayViewDto.navigation` (`prevDate`, `nextDate`) & `CalendarMetaDto.supportedSolarRange` | `DATA-CORE` + `DATA-REF` | `prevDate === null` hoặc `nextDate === null` → nút `disabled` (`aria-disabled="true"`). `DatePicker` giới hạn trong `[minSolarYear..maxSolarYear]`. |
| **Lưới tháng rút gọn (`7×4..6`)** | `TodayViewDto.monthGrid` *(hoặc `MonthGrid` từ `GET /api/v1/calendar/months/{YYYY}/{MM}`)* | `DATA-CORE` + `DATA-REF` | Duyệt `monthGrid.weeks` (`MonthCell[][]`, 4–6 tuần × 7 ô): `cell.solar.day`, `cell.lunar?.day`, `cell.lunar?.isLeapMonth`, `cell.isCurrentMonth`, `cell.hasHoliday`, `cell.isBoundaryDisabled`. |
| **Ngày lễ sắp tới** | `TodayViewDto.upcomingHolidays[]` | `DATA-REF` (`HolidayOccurrence`) | `solarDate`, `lunarDate`, `title`, `category`, `isOfficialDayOff`, `isLeapMonthOccurrence`, `shortNote`. |
| **Đồng bộ qua nửa đêm VN** | `nextVnMidnightUtcMs` (từ `ClockAdapter.getSecondsUntilVnMidnight()`) | `ClockAdapter` (`S13`) | UTC epoch ms chuẩn; Client dùng `useEffect` đặt timer + `visibilitychange`/`focus` gọi `GET /api/v1/calendar/today` (`cache: "no-store"`). |
| **Phiên bản & Phạm vi công bố** | `CalendarMetaDto.rulesVersion`, `verifiedSolarRange`, `supportedSolarRange` | `DATA-REF` | Hiển thị ở `SourceNote` & `Footer`; nếu `verifiedSolarRange === null`, ghi rõ *"đang kiểm chứng"*. |

---

## 5. Ma trận Trạng thái, Chuyển ngày & Cơ chế Rollover Nửa đêm (`S13`)

### 5.1 Tương tác Chuyển ngày vs Chuyển tháng trên `SCR-01`
- **Bấm `‹ Ngày trước` / `Ngày sau ›` / Chọn ngày trên `DatePicker` / Bấm ô ngày trên `CompactMonthGrid` / Bấm ngày lễ sắp tới:**
  - Thực hiện điều hướng chuẩn (`<Link>` / `router.push`) sang `/lich-ngay/YYYY-MM-DD` (`SCR-02`).
  - Trang `/` **không** giữ trạng thái "đang xem ngày khác" để bảo đảm URL `/` luôn đại diện chính xác cho *"Hôm nay"* theo giờ Việt Nam (`AC-01`, `flows.md` §1.2).
- **Bấm `‹` / `›` trên `CompactMonthGrid`:**
  - Cập nhật riêng lưới tháng qua `GET /api/v1/calendar/months/{YYYY}/{MM}` (`{MM}` 2 chữ số `01`..`12`; cache `Map` theo `(year, month, rulesVersion)`). Hero `"Hôm nay"` và URL `/` giữ nguyên.

### 5.2 Cơ chế Cập nhật qua Nửa đêm `00:00:00 Asia/Ho_Chi_Minh` (`AC-01.3`, `TC-021`)
1. Server truyền `initialTodayIso` (từ `TodayViewDto.todaySolar`) và `nextVnMidnightUtcMs` xuống Client Island của `SCR-01`.
2. Client (`useEffect`) thiết lập 2 cơ chế:
   - **Timer chính xác:** `delayMs = Math.max(1000, nextVnMidnightUtcMs - Date.now() + 1500 + randomJitter(0..2000))` (tránh thundering herd đúng `00:00:01` theo `S13` §10.2).
   - **Wake-up listener:** Lắng nghe `visibilitychange` (khi `document.visibilityState === "visible"`) và `window` `focus` nếu `Date.now() >= nextVnMidnightUtcMs`.
3. Khi kích hoạt, gọi `fetch("/api/v1/calendar/today", { cache: "no-store" })`. Nếu ngày trả về khác `initialTodayIso` → gọi `router.refresh()` để RSC cập nhật **đồng nhất toàn trang** (`DayHero`, `CompactMonthGrid` nếu sang tháng mới, `UpcomingHolidays`, `<title>`).

### 5.3 Ma trận Đầy đủ Trạng thái UI của `SCR-01`

| Trạng thái | Điều kiện Kích hoạt | Hiển thị Giao diện & Phục hồi |
|---|---|---|
| **`default` (Today Normal)** | SSR `200 OK`, ngày hôm nay bình thường | `DayHero` nổi bật ngày dương/âm VN, badge `Hôm nay`, lưới tháng highlight ô hôm nay, danh sách lễ sắp tới. |
| **`with-holiday`** | `dayInfo.holidays.length > 0` | Hiện badge sự kiện ngay trong `DayHero` + tô sáng ô hôm nay/lễ trên mini-grid theo phân loại `public-holiday`/`commemoration`/`tradition`. |
| **`leap-month`** | `dayInfo.lunar.isLeapMonth === true` (hoặc ô trong mini-grid thuộc tháng nhuận) | Hiển thị rõ chữ **`"nhuận"`** (vd: *"Tháng 6 nhuận"*) + `Badge` vàng đồng `#7B5822` trên `#F7F0E2`. |
| **`cultural-verified`** | `canChi.status === "verified"` / `solarTerm.status === "verified"` | Hiển thị Can Chi/Tiết khí kèm nhãn *"Tham khảo"* và `SourceNote` dẫn nguồn `sourceIds`. |
| **`cultural-unavailable`** | `FR-07` chưa qua Gate hoặc thiếu nguồn (`status === "unavailable"`) | Giữ nguyên ngày dương/âm/lễ cốt lõi (`200 OK`), chỉ thay khối Can Chi / Tiết khí bằng thẻ trung lập *"Thông tin này đang được xác minh."* + link `/gioi-thieu#van-hoa`. |
| **`mini-grid-loading`** | User bấm `‹`/`›` sang tháng chưa có trong cache `Map` | Hiển thị `Skeleton` (`month-grid`) giữ nguyên chiều cao lưới (`CLS <= 0.1`), disable tạm nút mũi tên trong lúc tải, giữ nguyên `DayHero`. |
| **`mini-grid-error`** | `GET /api/v1/calendar/months/{YYYY}/{MM}` lỗi mạng/`5xx`/`429` | Giữ nguyên lưới tháng trước đó, hiển thị `StatusBanner` (`tone="error"`) trong card mini-grid: *"Không thể tải lưới tháng. Vui lòng thử lại."* + nút **`Thử lại`** + link mở trực tiếp `/lich-thang/{YYYY}/{MM}`. |
| **`midnight-sync-failed`** | Qua `00:00 VN`, gọi `/api/v1/calendar/today` lỗi mạng/`5xx` | Không xóa trắng dữ liệu đang hiển thị; hiện `StatusBanner` (`tone="warning"`) ở đầu trang: *"Đã sang ngày mới theo giờ Việt Nam nhưng chưa thể tự động cập nhật. Vui lòng tải lại trang."* + nút **`Thử lại`** / **`Tải lại`**. |
| **`boundary-date` / `out-of-range`** | Hôm nay hoặc tháng đang xem chạm `minSolarYear` / `maxSolarYear`, hoặc user nhập năm ngoài range vào `DatePicker` | Nút `‹`/`›` tại biên chuyển sang `disabled` (`aria-disabled="true"`). Nếu chọn năm ngoài range trong `DatePicker`: báo lỗi inline ngay trong popover (*"Chỉ hỗ trợ từ năm {min} đến {max}."*), không cho điều hướng sai. |
| **`service-unavailable-503` / `500`** | Lỗi `DATA_UNAVAILABLE` (DB/LKG quá hạn) hoặc exception server | Render `SCR-07` `ErrorState` (`503`/`500`, `Cache-Control: no-store`, `noindex`), nút **`Thử lại`** + link `/doi-ngay-am-duong` hoặc `/gioi-thieu`; **tuyệt đối không hiện ngày âm giả**. |

---

## 6. Accessibility, Keyboard, Contrast & Non-JS SSR (`NFR-06`, `NFR-07`, `TC-017`)

1. **Heading Hierarchy (`SCR-00-shell.md` §5.1):**
   - `<h1>`: `"Hôm nay — {weekdayVi}, {DD}/{MM}/{YYYY}"` (có thể hiển thị gọn hoặc `.lv-sr-only` trước `DayHero` để không phá bố cục thẻ lịch xé trong mockup, nhưng vẫn đảm bảo mọi screen reader & cấu trúc DOM có đúng 1 `<h1>`).
   - `<h2>`: Tiêu đề ngày trong `DayHero`, tiêu đề `Lịch tháng {M} năm {YYYY}`, tiêu đề `Ngày lễ sắp tới`.
   - `<h3>`: Nhãn con `Can Chi`, `Tiết khí`.
2. **Thứ tự Tab & Keyboard Navigation:**
   - `Skip link` → `Header Nav` (hoặc `☰ Menu`) → `DateNavigator` (`‹ Ngày trước` → `Chọn ngày` → `Ngày sau ›`) → CTA `Xem chi tiết ngày` → `CompactMonthGrid` (`‹ Tháng trước` → `› Tháng sau` → các ô ngày hợp lệ → `Xem lịch tháng`) → `UpcomingHolidays` (`Xem tất cả` → từng `HolidayItem`) → `SourceNote` link → `Footer` links.
   - Focus ring đồng nhất `2px solid #1268B3; outline-offset: 2px` (`-2px` hoặc `z-index: 2` trên ô lưới để không bị ô kề che khuất).
3. **Vùng chạm & Tương phản (`U02`):**
   - Toàn bộ nút điều hướng, ô ngày trên `CompactMonthGrid` (`min-height: 44px`), link ngày lễ, CTA và link Footer đều đạt tối thiểu **`44×44 CSS px`**.
   - Các cặp màu kế thừa từ [design-system.md §2.3](../design-system.md#23-bảng-kiểm-định-tương-phản-wcag-22-aa-đo-trực-tiếp) (đều `>= 4.5:1` cho chữ và `>= 3.0:1` cho viền/icon UI; mọi nhãn đồng dùng `#7B5822` thay cho `#A77C3A`).
   - Tôn trọng `@media (prefers-reduced-motion: reduce)` cho skeleton và chuyển trạng thái hover/focus.
4. **SSR Không cần JavaScript (`TC-017`):**
   - `DayHero`, `DateNavigator` (links `Ngày trước` / `Ngày sau` dùng `<a href>` thật), `CompactMonthGrid` (các ô ngày dùng `<a href>` thật), `UpcomingHolidays` và `Footer` đều render đầy đủ trong SSR HTML ban đầu mà không phụ thuộc JS client mới hiện nội dung.

---

## 7. Checklist Tự kiểm tra Acceptance Criteria (`TASK/U04` & `PLAN TASK.md`)

- [x] **AC 1 — Ngày âm/dương nổi bật, đúng thứ tự đọc:** `DayHero` đặt ngày dương lớn (`80px`/`56px`) + thứ + ngày âm nổi bật (`isLeapMonth` rõ ràng) ngay đầu vùng nhìn `above the fold`, kết hợp tóm tắt `FR-07` (`verified`/`unavailable`) và CTA `Xem chi tiết ngày` → `/lich-ngay/YYYY-MM-DD`.
- [x] **AC 1 — Flow chọn ngày/CTA & Đổi ngày/Đổi tháng tách biệt:** Đã phân tách rạch ròi `DateNavigator mode="day"` (chuyển sang `/lich-ngay/YYYY-MM-DD`) với thanh điều hướng tháng của `CompactMonthGrid` (cập nhật cục bộ qua `/api/v1/calendar/months/{YYYY}/{MM}` + CTA `Xem lịch tháng` → `/lich-thang/YYYY/MM`), cùng cơ chế cập nhật qua nửa đêm `00:00 Asia/Ho_Chi_Minh`.
- [x] **AC 1 — Responsive 360/390/768/1024/1440 không tràn:** Đầy đủ ma trận 5 mốc (§2.3), lưới 7 cột `T2`–`CN` giữ đủ số âm + số dương, touch target `>= 44px`, kế thừa đầy đủ Footer `U03` trên cả Mobile và Desktop.
- [x] **AC 2 — Mock data ghi rõ minh họa & Không bịa dữ liệu:** Đã ghi rõ trạng thái `Minh họa` cho các ảnh mockup AI (`scr-01-home-desktop.jpg`, `scr-01-home-mobile.jpg`), chỉ rõ 8 điểm hiệu chỉnh (bao gồm ẩn Breadcrumb trên `/` và sửa lỗi làm mờ ngày `19`, `25`, `26`), tuân thủ `ADR-016` (`unavailable` khi chưa qua gate), không dùng `month = 13`, và không viết production code trước `G02`.
