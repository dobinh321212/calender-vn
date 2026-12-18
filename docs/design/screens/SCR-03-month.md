# Đặc tả Màn hình `SCR-03` — Lịch tháng (`/lich-thang/YYYY/MM`)

- **Task ID:** `U06` — Thiết kế `SCR-03` Lịch tháng *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Chờ Reviewer Agent kiểm định độc lập; đã nhận phê duyệt định hướng giao diện & 2 ảnh mockup `SCR-03` từ Chủ dự án tại `TASK/U06` §6 ngày `2026-12-18`)*
- **Ràng buộc Giai đoạn Design (Pre-`G02`):** Tài liệu này chỉ đặc tả thiết kế giao diện, hợp đồng dữ liệu, trạng thái ô lịch, query `?day=DD`, accessibility và responsive **trước Design Gate `G02`**. **KHÔNG** tạo production TSX/CSS/DB trong `apps/web/` hay `packages/calendar-engine/`, **KHÔNG** dùng `month = 13`, và **KHÔNG** hardcode hay trích xuất dữ liệu lịch minh họa từ ảnh mockup (`Tháng 12 năm 2026`, `18/12 Hôm nay`, `25/12 Giáng sinh`, `"Âm lịch: Ngày ... tháng ..."`) làm dữ liệu production hoặc fixture kiểm thử.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../../MASTER_DESIGN.md) (v1.2 — `FR-03`, `AC-03`, `FR-07`, `FR-12`, §10–§13, §15.2, `ADR-011`)
  - [00-product-brief.md](../../00-product-brief.md) (`A01` — `DONE`)
  - [03-calendar-rules.md](../../03-calendar-rules.md) (`S02` — `DONE`) · [calendar-engine.md](../calendar-engine.md) (`S03` — `DONE`)
  - [02-ui-ux-design.md](../../02-ui-ux-design.md) & [flows.md](../flows.md) (`U01` — `DONE`, `UX-F03`)
  - [design-system.md](../design-system.md) & [ADR-009.md](../../adr/ADR-009.md) (`U02` — `DONE`)
  - [SCR-00-shell.md](./SCR-00-shell.md) & [components.md](../components.md) (`U03` — `DONE`)
  - [interfaces.md](../interfaces.md) (`S11` — `DONE`) · [routing-seo.md](../routing-seo.md) (`S12` — `DONE`) · [render-cache.md](../render-cache.md) (`S13` — `DONE`)
  - [assets/manifest.md](../assets/manifest.md) & [mockups/SCR-03/README.md](../mockups/SCR-03/README.md)
- **Ảnh mockup tham chiếu đã duyệt (`TASK/U06` §6):**
  - Desktop (`1440px` ref): [scr-03-month-desktop.jpg](../mockups/SCR-03/scr-03-month-desktop.jpg) (`1065×767 px`, `129,320 bytes`, `sha256: a2c479dd26ce3b24233f0607a5d0ead104462be5dd2976c4eaa5c4b79581ee29`)
  - Mobile (`390px` ref): [scr-03-month-mobile.jpg](../mockups/SCR-03/scr-03-month-mobile.jpg) (`514×761 px`, `69,039 bytes`, `sha256: 9047909b0ea574b8cb5d5fc4d7991d99391a7e22b3d338a6982b49c6ddce0f6c`)

---

## 1. Mục tiêu, Route, SEO & Liên kết `FR` / `AC`

| Hạng mục | Đặc tả Chính thức (`S11`, `S12`, `S13`, `U01`, `U03`, `TASK/U06`) |
|---|---|
| **Mục tiêu người dùng (`FR-03`)** | Người dùng mở Lịch tháng để quan sát toàn cảnh một tháng dương lịch trên lưới 7 cột (`T2`–`CN`) kèm ngày âm tương ứng, dấu hiệu tháng nhuận (`isLeapMonth`), ngày lễ/sự kiện, chọn ngày xem nhanh ở `DayDetailPanel` và điều hướng tới `SCR-02` hoặc các tháng/năm lân cận. |
| **Route Canonical (`S12`)** | `/lich-thang/YYYY/MM` (`year` đúng 4 chữ số `^\d{4}$`, `month` đúng 2 chữ số `^(0[1-9]|1[0-2])$`, `200 OK`) · `<link rel="canonical" href="https://<SITE_URL>/lich-thang/YYYY/MM" />` *(luôn bỏ `?day=` khỏi canonical)*. |
| **Biến thể & Xử lý lỗi (`S11`, `S12`)** | • `/lich-thang` (không tham số) → **`307 Temporary Redirect`** tới `/lich-thang/{vnYear}/{vnMonth}` (`Asia/Ho_Chi_Minh`).<br>• `/lich-thang/YYYY/M` (`M` 1 chữ số `1..9`, `YYYY` trong range) → **`308 Permanent Redirect`** tới `/lich-thang/YYYY/0M` (giữ `?day=` nếu hợp lệ).<br>• `/lich-thang/YYYY/MM/` (trailing slash) → **`308 Permanent Redirect`** về `/lich-thang/YYYY/MM`.<br>• `/lich-thang/2026/00`, `/lich-thang/2026/13`, `/lich-thang/2026/02/15`, hoặc chữ cái → **`404 Not Found`** (`SCR-07 Invalid Route`, `noindex, nofollow`).<br>• Tháng ngoài `[minSolarYear..maxSolarYear]` (vd: `/lich-thang/1850/05`, `/lich-thang/2200/01`) → **`404 Not Found`** (`SCR-07 Out-of-Range`, `D-S12-01`, `noindex, nofollow`).<br>• Lỗi `DATA_UNAVAILABLE` → **`503`** (`SCR-07 Fallback`, `Cache-Control: no-store`). |
| **Query `?day=DD` (`D-S12-02` / `TBD-04`)** | • Hợp lệ (`1..daysInSolarMonth(year, month)`): SSR `200 OK` highlight sẵn ngày `DD` và render `DayDetailPanel` đúng ngày đó.<br>• Không hợp lệ (`?day=31` ở tháng 30 ngày, `?day=0`, `?day=abc`): SSR `200 OK`, fallback về ngày mặc định (`todaySolar.day` nếu cùng tháng VN hiện tại, else `1`) + đặt `invalidDayQuery = true` để hiện `StatusBanner` giải thích (*không* âm thầm đổi sang ngày khác mà không báo).<br>• URL có query `?day=...` luôn đặt `<meta name="robots" content="noindex, follow" />` và `canonical` trỏ về `/lich-thang/YYYY/MM`. |
| **Chính sách Index SEO (`S12` §5.2)** | • Tháng thuộc `Active Index Window ∩ verifiedSolarRange` (`[currentYear - 1 .. currentYear + 2]`, Tầng 2) và **không** có query `?day=`: `index, follow` + có trong `/sitemap-months.xml`.<br>• Tháng hợp lệ ngoài cửa sổ (Tầng 4) hoặc có `?day=`: `noindex, follow` (Staging luôn `noindex, nofollow`). |
| **Render & Cache (`S13` §4.3)** | **On-demand SSR + Versioned Cache** theo `(year, month, rulesVersion)` gọi **1 lần** `CalendarService.getMonthView(year, month, selectedDay)`. Cache HTTP: quá khứ `< currentMonth` cache `public, max-age=300, s-maxage=3600, stale-while-revalidate=60` (kèm `ETag` chứa `rulesVersion`); tháng hiện tại/tương lai giới hạn TTL `<= safeSecondsUntilVnMidnight`. Khi bấm ô ngày khác trong cùng tháng trên client: dùng ngay dữ liệu cell có sẵn + tối đa 1 request `GET /api/v1/calendar/days/{YYYY-MM-DD}` (cache `Map` theo `(date, rulesVersion)`). |
| **JSON-LD (`S12` §6.2)** | `BreadcrumbList` 3 cấp khớp 100% UI: `Trang chủ` (`/`) › `Lịch năm {YYYY}` (`/lich-nam/{YYYY}`) › `Tháng {M}/{YYYY}`. Không tạo `Event` schema giả. |
| **Liên kết AC gốc** | `AC-03` (28/29/30/31 ngày, 6 tuần, offset T2–CN, không lặp/mất ngày, ô tháng liền kề, today vs selected tách biệt, keyboard-only, không chỉ dựa vào màu), `FR-07` (`ADR-016`), `FR-12` (Light Mode), `NFR-06`, `NFR-07`, `TC-005`, `TC-006`, `TC-013`, `TC-014`, `TC-015`, `TC-018`. |

---

## 2. Wireframe, High-Fidelity Layout & Hiệu chỉnh Từ Mockup AI

### 2.1 Wireframe Cấu trúc Đọc & Bố cục Desktop vs Mobile

> **Quy ước `<h1>` (`SCR-00-shell.md` §5.1):** `SCR-03` có đúng **1 thẻ `<h1>`** là tiêu đề chính của tháng: `"Lịch tháng {M} năm {YYYY}"` đặt ở đầu vùng nội dung / card lưới tháng; tiêu đề `DayDetailPanel` (`"Chi tiết ngày đã chọn"`), khối `"Sự kiện trong tháng"` dùng `<h2>`; nhóm con bên trong panel (Can Chi / Tiết khí) dùng `<h3>`.

#### A. Desktop (`>= 1024px`, tham chiếu `1440px`) — Bố cục 70/30 (`MonthGrid` trái + `DayDetailPanel` phải)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Header SCR-00] BrandLogo (/) | Hôm nay | Lịch tháng* | Lịch năm | Đổi | Lễ  │
│                 (activeNav = "month" — gạch chân đỏ dưới "Lịch tháng")       │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Breadcrumb] Trang chủ (/) › Lịch năm YYYY (/lich-nam/YYYY) › Tháng M/YYYY   │
├──────────────────────────────────────────────────────────────────────────────┤
│ <main id="main-content">                                                     │
│   [Optional StatusBanner nếu invalidDayQuery=true hoặc lỗi fetch panel]      │
│                                                                              │
│   <DateNavigator mode="month" />                                             │
│   [‹ Tháng trước] | [📅 Tháng M năm YYYY ▼] | [Tháng sau ›] | [📅 Hôm nay]  │
│                                                                              │
│   Grid 2 cột (~70% / ~30%: minmax(0, 7fr) minmax(0, 3fr), gap: 24px)         │
│   ┌──────────────────────────────────────────┐ ┌───────────────────────────┐ │
│   │ CỘT TRÁI (70%): CalendarGrid ("full")    │ │ CỘT PHẢI (30%, sticky):   │ │
│   │ <h1>📅 Lịch tháng {M} năm {YYYY}</h1>    │ │ DayDetailPanel (<h2>)     │ │
│   │ ┌────┬────┬────┬────┬────┬────┬────┐     │ │ Chi tiết ngày đã chọn     │ │
│   │ │ T2 │ T3 │ T4 │ T5 │ T6 │ T7 │ CN │     │ │   [Số ngày dương lớn]     │ │
│   │ ├────┼────┼────┼────┼────┼────┼────┤     │ │   Thứ ... · DD/MM/YYYY    │ │
│   │ │ (Lưới cố định 7 cột × 6 hàng = 42 ô)   │ │   ─────────────────────   │ │
│   │ │ Mỗi ô: Số dương (chính)                │ │   [Badge lễ nếu có]       │ │
│   │ │        Số âm (1/M hoặc 1/MN nếu Mùng 1)│ │   Âm lịch: Ngày ... tháng │ │
│   │ │        [Badge nhuận] + [Chấm/Tên lễ]   │ │   ... (Badge Tháng nhuận) │ │
│   │ │   • Today: viền #A52B33 + "Hôm nay"    │ │   ─────────────────────   │ │
│   │ │   • Selected: nền #A52B33, chữ #FFF    │ │   Can Chi năm / tháng /   │ │
│   │ │   • Today+Selected: nền #A52B33 +      │ │   ngày & Tiết khí (FR-07) │ │
│   │ │     viền trong #FFF + "Hôm nay"        │ │   (verified / unavailable)  │ │
│   │ │   • OutsideMonth: #F4EFE7 (bấm chuyển) │ │                           │ │
│   │ │   • Disabled (ngoài range): không link │ │   [ Xem chi tiết ngày -> ]│ │
│   │ └────┴────┴────┴────┴────┴────┴────┘     │ └───────────────────────────┘ │
│   │ Chú giải: [□ Hôm nay] [■ Đang chọn]      │                               │
│   │   [◩ Hôm nay & đang chọn] [░ Liền kề]    │                               │
│   │   [● Sự kiện] [Nhuận]                    │                               │
│   └──────────────────────────────────────────┘                               │
│                                                                              │
│   Khối Ngang Đầy đủ: <h2>Sự kiện trong tháng {M}/{YYYY}</h2>                 │
│   ┌────────────────────────────────────────────────────────────────────────┐ │
│   │ • DD/MM (Âm lịch) · Tên sự kiện [Badge phân loại] -> /lich-ngay/...    │ │
│   └────────────────────────────────────────────────────────────────────────┘ │
│   [SourceNote: rulesVersion · verifiedSolarRange · /gioi-thieu#nguon-du-lieu]│
├──────────────────────────────────────────────────────────────────────────────┤
│ [Footer SCR-00] BrandLogo | Giới thiệu · Phương pháp & nguồn · Chính sách ·  │
│                 Báo lỗi dữ liệu | rulesVersion · verifiedSolarRange          │
└──────────────────────────────────────────────────────────────────────────────┘
```

#### B. Mobile Web (`360px`–`1023px`, tham chiếu `390px`) — Bố cục 1 cột, giữ đủ 7 cột, Panel dưới Grid

```text
┌────────────────────────────────────────┐
│ [Header Mobile SCR-00] Lịch Việt  [☰]  │
├────────────────────────────────────────┤
│ [Breadcrumb] Trang chủ › Lịch năm YYYY │
│              › Tháng M/YYYY            │
├────────────────────────────────────────┤
│ <main id="main-content">               │
│   [Optional StatusBanner]              │
│   1. DateNavigator (mode="month")      │
│      Hàng 1 (<640px): [‹] [Tháng M/Y▼][›]
│      Hàng 2 (<640px): [  Hôm nay  ]    │
│   2. Card Lịch tháng (full width, 7 cột)
│      <h1>Lịch tháng {M} năm {YYYY}</h1>│
│      T2  T3  T4  T5  T6  T7  CN        │
│      (T7 màu #232522; CN màu #8A3438)  │
│      ┌──┬──┬──┬──┬──┬──┬──┐            │
│      │42 ô (7 cột × 6 hàng)            │
│      │Số dương (16px) + Số âm (12px)   │
│      │Dot/ký hiệu lễ + Mùng 1 nhuận    │
│      └──┴──┴──┴──┴──┴──┴──┘            │
│      [Chú giải ký hiệu wrap gọn]       │
│   3. DayDetailPanel (xếp dưới Grid)    │
│      <h2>Chi tiết ngày đã chọn</h2>    │
│      Số dương · Thứ · DD/MM/YYYY       │
│      Âm lịch đầy đủ (+ Badge nhuận)    │
│      Sự kiện · Can Chi / Tiết khí      │
│      [    Xem chi tiết ngày ->    ]    │
│   4. Sự kiện trong tháng (HolidayList) │
│   5. SourceNote                        │
├────────────────────────────────────────┤
│ [Footer SCR-00 ĐẦY ĐỦ]                 │
│ BrandLogo + 4 link thật (flex-wrap)    │
│ Disclaimer + rulesVersion + range      │
└────────────────────────────────────────┘
```

### 2.2 Bảng Hiệu chỉnh Bắt buộc Từ Mockup AI (`TASK/U06` §6)

Hai ảnh `scr-03-month-desktop.jpg` và `scr-03-month-mobile.jpg` là **tài liệu tham chiếu bố cục 70/30 (Desktop) và 1 cột panel dưới grid (Mobile) đã duyệt**, nhưng khi đặc tả và lập trình (`U12`, `W08`) bắt buộc áp dụng **9 hiệu chỉnh sau**:

| STT | Điểm sai lệch trên Mockup AI | Quy chuẩn Chuẩn hóa cho `SCR-03` |
|---|---|---|
| 1 | Trên `scr-03-month-mobile.jpg`, **cả cột `T7`** (`5`, `12`, `19`, `26`) bị tô màu đỏ giống cột `CN`. | **Khắc phục tuyệt đối (`TASK/U06` §6.4):** Cột **`T7`** dùng màu chữ chuẩn **`#232522`** (`--lv-color-text-primary`). Chỉ cột **`CN`** dùng màu đỏ cuối tuần **`--lv-color-weekend`** (`#8A3438` hoặc `#A52B33`, riêng ngày ngoài tháng `OutsideMonth` dùng `#686B64`). |
| 2 | Breadcrumb trong cả 2 ảnh chỉ ghi ngắn `Trang chủ / Lịch tháng`. | **Chuẩn hóa 3 cấp đồng bộ JSON-LD (`02-ui-ux-design.md` §3.3, `S12` §6.2):** `Trang chủ` (`/`) › `Lịch năm {YYYY}` (`/lich-nam/{YYYY}`) › `Tháng {M}/{YYYY}` (`aria-current="page"`, không link), khớp 100% `BreadcrumbList`. |
| 3 | Trong `scr-03-month-desktop.jpg`, thanh Chú giải dùng 2 ô bo viền gần giống nhau cho `Hôm nay` và `Đang chọn`, và chưa có trạng thái `Today + Selected`. | **Đồng bộ bộ class state `U02` / `U03` ([design-system.md §6.2C](../design-system.md#c-ô-lịch-tháng-calendarcell--không-bao-giờ-chỉ-dựa-vào-màu-sắc-ac-03)):** `Today` = nền trắng (hoặc `#F7F0E2` nếu lễ), viền `2px solid #A52B33` + pill/nhãn `"Hôm nay"`; `Selected` = nền đặc **`#A52B33`** chữ **`#FFFFFF`**; `Today + Selected` = nền đặc **`#A52B33`**, chữ **`#FFFFFF`**, kèm **viền trong trắng `2px`** (`box-shadow: inset 0 0 0 2px #FFFFFF`) và nhãn/chấm `"Hôm nay"`. |
| 4 | Ô ngày trên mockup dùng ký tự `–` thay cho số âm và panel ghi `"Âm lịch: Ngày ... tháng ..."`. | Đọc 100% từ `MonthGrid` & `DayInfo`: mỗi ô trong range hiển thị **số âm** (`cell.lunar.day`, ngày Mùng 1 ghi `1/{lunarMonth}` hoặc `1/{lunarMonth}N` + badge/marker khi `isLeapMonth === true`); `DayDetailPanel` hiển thị chuỗi `formatLunarDateVi(dayInfo.lunar)` và `Badge` **`Tháng nhuận`** khi `isLeapMonth === true` (cấm `month = 13`). |
| 5 | Nhãn `"Minh họa · Âm lịch chưa xác minh"` và ngày mẫu (`Tháng 12 năm 2026`, `18/12 Hôm nay`, `25/12 Giáng sinh`) xuất hiện trên mockup. | Nhãn `"Minh họa"` **chỉ dùng trong mockup / prototype `U12`**. Trên ứng dụng production (`W08`), **cấm hardcode** ngày mẫu hay nhãn này; dữ liệu lịch đọc 100% từ `MonthViewDto`. |
| 6 | Họa tiết mây `AST-MOTIF-01` xuất hiện trong header card và cạnh số `25` trên `scr-03-month-mobile.jpg`. | `AST-MOTIF-01` (`opacity <= 0.15`, `aria-hidden="true"`) chỉ dùng tiết chế trên **Desktop (`>= 1024px`)** tại vùng trống của `DayDetailPanel`; **ẩn trên `< 768px`** (`360px`/`390px`) để tránh rối chữ. |
| 7 | `scr-03-month-mobile.jpg` thiếu `BrandLogo`, disclaimer và `rulesVersion`/`verifiedSolarRange` ở Footer. | **Kế thừa nguyên vẹn Footer `U03` ([SCR-00-shell.md §3.5](./SCR-00-shell.md#35-footer-scr-00)):** Đủ `BrandLogo`, đủ **4 link thật**, disclaimer văn hóa và `rulesVersion` + phạm vi năm trên cả Desktop và Mobile (`flex-wrap: wrap`). |
| 8 | Hai ảnh mockup chưa hiển thị khối `[Sự kiện trong tháng]` theo `MASTER_DESIGN.md` §12 và `MonthViewDto.monthHolidays`. | **Bổ sung khối `Sự kiện trong tháng {M}/{YYYY}`** ngay dưới hàng lưới + panel (hiển thị toàn bộ `monthHolidays` kèm ngày dương, ngày âm, badge phân loại trung thực, hoặc câu trung lập nếu tháng không có lễ). |
| 9 | Tại `360px`, nếu `DateNavigator mode="month"` ép 4 nút (`‹`, `Tháng MM/YYYY ▼`, `›`, `Hôm nay`) trên 1 hàng sẽ bị bóp dưới `44px`. | Dưới `640px` (`360px`/`390px`), `DateNavigator` xếp **2 hàng** theo `components.md` §3.2: Hàng 1 `[‹]` (`44×44px`) + `MonthPicker` (`flex: 1; min-width: 0`) + `[›]` (`44×44px`); Hàng 2 `[Hôm nay]` (`min-height: 44px`). |

### 2.3 Ma trận Responsive tại 5 Mốc Kiểm thử (`360`, `390`, `768`, `1024`, `1440px`)

| Mốc Viewport | Bố cục & Container | `DateNavigator` & `Breadcrumb` | `CalendarGrid variant="full"` (`7×6 = 42 ô`) | `DayDetailPanel` & `MonthHolidays` | Bảo vệ Tràn ngang (`NFR-07`) |
|---|---|---|---|---|---|
| **`360px`** (`xs`) | 1 cột dọc, padding `12px`, `gap: 16px` | `DateNavigator` 2 hàng; Breadcrumb 3 cấp `flex-wrap: wrap` (`13px`). | Rộng `336px`: `repeat(7, minmax(0, 1fr))`, `gap: 2px`; mỗi ô ~`46×56px` (`>= 44×44px`); số dương `15px–16px`, số âm `12px`, dot lễ + ký hiệu `N` nếu Mùng 1 nhuận; chú giải wrap 2–3 dòng. | `DayDetailPanel` xếp **ngay dưới lưới**, padding `16px`, ẩn `AST-MOTIF-01`, CTA full-width `44px`; `MonthHolidays` & `Footer U03` wrap sạch. | `min-width: 0` mọi ô lưới & flex child; **0 thanh cuộn ngang** (`scrollWidth <= clientWidth`). |
| **`390px`** (`xs`, Mobile ref) | 1 cột dọc, padding `16px`, `gap: 16px` | Khớp `scr-03-month-mobile.jpg` (cộng `T7` màu `#232522`, ẩn motif, Footer `U03` đầy đủ). | Rộng `358px`: 7 cột (~`48×58px`/ô), hiện số dương + số âm (`1/M` ở mùng 1) + dot lễ + nhãn ngắn hoặc icon; không cuộn ngang. | `DayDetailPanel` nằm gọn ngay dưới lưới, hiển thị đủ ngày dương, âm lịch, lễ, Can Chi/Tiết khí & nút `Xem chi tiết ngày`. | Mọi nút/ô hợp lệ chạm `>= 44×44px`. |
| **`768px`** (`md`, Tablet) | 1 cột thoáng (`max-width: 720px` căn giữa hoặc full container `padding: 24px`), `gap: 20px` | `DateNavigator` nằm gọn **1 hàng ngang** (`[‹] [Tháng M năm YYYY ▼] [›] [Hôm nay]`). | Lưới 7 cột rộng (~`96×68px`/ô): hiện được tên lễ rút gọn (`1 dòng ellipsis`) + badge `Hôm nay` / `Nhuận` rõ ràng. | `DayDetailPanel` xếp dưới lưới dạng 2 cột nội bộ gọn (Hero ngày trái, Can Chi/Tiết khí phải) để tận dụng bề ngang Tablet; Header giữ Mobile Top Bar + Drawer (`< 1024px`). | Kiểm tra chú giải dưới lưới không dính sát mép. |
| **`1024px`** (`lg`, Desktop nhỏ) | **2 cột** (`minmax(0, 1.9fr) minmax(300px, 1fr)`, `gap: 20px`), padding `24px` | Desktop Header 5 mục (`activeNav = "month"`); `DateNavigator` 1 hàng ngang. | Cột trái (~`640px`): 7 cột (~`84×74px`/ô), hiện đủ dương/âm/chấm lễ/tên lễ 1 dòng + `Hôm nay`/`Nhuận`. | Cột phải (~`310px`, `position: sticky; top: 24px`): `DayDetailPanel` đủ chỗ cho 4 dòng Can Chi/Tiết khí và CTA `Xem chi tiết ngày`. | Kiểm tra cột `300px` không làm tràn chuỗi `"Chi tiết ngày đã chọn"` hoặc `"Chưa xác minh"`. |
| **`1440px`** (`xl`, Desktop ref) | Container `--lv-container-max: 1240px`, **2 cột 70/30** (`minmax(0, 7fr) minmax(0, 3fr)`), `gap: 24px`, padding `32px` | Khớp `scr-03-month-desktop.jpg` (cộng Breadcrumb 3 cấp & bảng state chuẩn). | Cột trái (~`810px`): 7 cột × 6 hàng (`~108×80px`/ô), đọc rất thoáng, legend bar 1 hàng ngang ở chân thẻ lưới. | Cột phải (~`350px`, sticky): khớp `scr-03-month-desktop.jpg`, số ngày `64px–72px`, motif `AST-MOTIF-01` tiết chế `<= 15%`; bên dưới là `Sự kiện trong tháng` & Footer `U03`. | Căn giữa `1240px`, 0 xô lệch khi chọn ngày khác (`Skeleton` giữ nguyên chiều cao). |

---

## 3. Đặc tả Chi tiết Từng Khối UI & Component Mapping (`U03`)

### 3.1 `AppShell` (`SCR-00`) trên Trang Lịch tháng `/lich-thang/YYYY/MM`
- **`activeNav = "month"`:** Mục `Lịch tháng` trên Desktop Header gắn `aria-current="page"`, chữ `#A52B33` Bold `700` + gạch chân `2px solid #A52B33` (Mobile Drawer nền `#F9E9E8` + viền nhấn).
- **`Breadcrumb` (3 cấp đồng bộ `BreadcrumbList` JSON-LD `S12` §6.2):**
  1. `Trang chủ` → `/`
  2. `Lịch năm {year}` → `/lich-nam/{year}`
  3. `Tháng {month}/{year}` → *(text `<span>`, `aria-current="page"`, không link)*
- **`Footer`:** Kế thừa **100%** `Footer` từ [SCR-00-shell.md §3.5](./SCR-00-shell.md#35-footer-scr-00) trên cả Desktop và Mobile.

### 3.2 Thanh Điều hướng Tháng: `DateNavigator` (`mode="month"`)
- Thành phần & Trạng thái:
  1. **Nút `Tháng trước`** (`aria-label="Tháng trước"`):
     - Nếu `(year, month) > (minSolarYear, 1)`: render `<Link href="/lich-thang/{prevYear}/{prevMM}">` (`44×44px`).
     - Nếu `year === minSolarYear && month === 1` (`AC-03` biên phạm vi): render `<button type="button" disabled aria-disabled="true">` (`#EFECE6` / `#767972`).
  2. **Nút `MonthPicker`** (`aria-haspopup="dialog"`, `aria-expanded`):
     - Hiển thị `Tháng {month} năm {year}` (Mobile `< 640px` dùng `Tháng {MM}/{year}` gọn) + icon lịch `20px`.
     - Mở dialog chọn **Tháng (`1..12`)** và **Năm (`minSolarYear..maxSolarYear`)** → bấm xác nhận điều hướng `router.push("/lich-thang/{targetYear}/{targetMM}")` (reset `selectedDay = 1` theo `D-S12-02`).
  3. **Nút `Tháng sau`** (`aria-label="Tháng sau"`):
     - Nếu `(year, month) < (maxSolarYear, 12)`: render `<Link href="/lich-thang/{nextYear}/{nextMM}">`.
     - Nếu `year === maxSolarYear && month === 12`: render `<button type="button" disabled aria-disabled="true">`.
  4. **Nút `Hôm nay`** (`<Link href="/lich-thang/{vnToday.year}/{vnToday.MM}?day={vnToday.DD}">` hoặc `/lich-thang/{vnToday.year}/{vnToday.MM}`):
     - Theo `D-S12-02`: Bấm **`Hôm nay`** đưa về đúng tháng hiện tại theo `Asia/Ho_Chi_Minh` và chọn đúng `todaySolar.day` (nếu đang ở chính tháng hiện tại trên URL, bấm `Hôm nay` đặt lại `selectedDay = todaySolar.day`).

### 3.3 Lưới Lịch Tháng: `CalendarGrid` (`variant="full"`) & `CalendarCell`

#### A. Cấu trúc 7 Cột & 6 Tuần (`42` Ô) cho Mọi Tháng `28–31` Ngày (`TASK/U06` §3, §6.3)
- **Header cột cố định:** `T2`, `T3`, `T4`, `T5`, `T6`, `T7`, `CN` (tuần luôn bắt đầu **Thứ Hai** theo `ADR-005` / `ADR-011`).
  - `T2`–`T7`: chữ `#232522`, SemiBold `600`.
  - `CN`: chữ `#8A3438` (`--lv-color-weekend`), SemiBold `600`.
- **Phủ đủ 28/29/30/31 ngày & 6 tuần (`42` ô):**
  - Tháng `28` ngày (vd `02/2021` bắt đầu Thứ Hai), `29` ngày (`02/2024`), `30` ngày (`04/2026`), `31` ngày (`12/2026`) đều hiển thị chính xác toàn bộ ngày trong tháng (`isCurrentMonth: true`), không lặp, không thiếu ngày, và các ô đầu/cuối tuần là ngày của tháng trước/tháng sau (`isCurrentMonth: false`).
  - **Đồng bộ `6` hàng (`42` ô) giữa `SCR-03` và `CalendarEngine` (`C11`/`W08`):** Trong `calendar-engine.md` §5.2 (`S03`), `getMonthGrid` trả tối thiểu `4..6` tuần tùy tháng; để đáp ứng phê duyệt **lưới cố định 6 hàng (`42` ô)** tại `TASK/U06` §6.3 giúp chiều cao bảng không nhảy giữa tháng 4/5/6 tuần (`CLS = 0`), `CalendarService.getMonthView` / `getMonthGrid` (triển khai ở `C11`/`W08`) cấp đủ `6` hàng (`weeks.length === 6`, mỗi hàng `7` ô) bằng các ngày đầu tháng kế tiếp từ chính `CalendarEngine` (kiểm tra `isInSupportedRange` & `isBoundaryDisabled` cho từng ô ở biên `maxSolarYear-12`, tuyệt đối **không** tự tính ngày ở Client Component).

#### B. Nội dung & Cấu trúc Mỗi Ô (`CalendarCell variant="full"`)
1. **Dòng trên (Số dương + Trạng thái góc):**
   - Số ngày dương `cell.solar.day` (`1..31`, `--lv-type-cell-solar`, `tabular-nums`).
   - Nhãn phụ trên Desktop (hoặc dot/badge nhỏ trên Mobile): badge `"Hôm nay"` khi `isToday === true` (hoặc icon chấm/dấu lễ khi `cell.hasHoliday === true`).
2. **Dòng dưới (Số âm + Tháng nhuận):**
   - Khi `cell.lunar !== null`:
     - Ngày bình thường (`cell.lunar.day > 1`): hiển thị `cell.lunar.day` (`2..30`, `--lv-type-cell-lunar`, `tabular-nums`).
     - **Ngày Mùng 1 âm (`cell.lunar.day === 1`):** Hiển thị kèm tháng: **`1/{lunar.month}`** khi `isLeapMonth === false`, và **`1/{lunar.month}N`** (Desktop có thể hiện `1/{lunar.month} nhuận` hoặc badge pill `Nhuận`) khi **`isLeapMonth === true`** — **tuyệt đối cấm `month = 13`**.
     - Khi ngày thuộc tháng nhuận (`isLeapMonth === true`) nhưng không phải mùng 1: nếu là `selected` thì `DayDetailPanel` hiển thị đầy đủ `Tháng {M} nhuận`, đồng thời trên ô Mùng 1 âm hoặc chỉ báo tháng nhuận ở header/chú giải giúp nhận diện tức thì.
   - Khi `cell.lunar === null` (ô liền kề ngoài `[minSolarYear..maxSolarYear]`): không hiển thị số âm giả (hiển thị `—` hoặc trống, `isBoundaryDisabled === true`).
3. **Dấu hiệu Ngày lễ / Sự kiện (`cell.hasHoliday === true`):**
   - **Desktop (`>= 1024px`) / Tablet (`768px`):** Chấm tròn `#A52B33` (lễ chính thức `public-holiday`) hoặc `#7B5822` (kỷ niệm / truyền thống / Mùng 1-Rằm) + tên sự kiện rút gọn `1 dòng` (`text-overflow: ellipsis`, hoặc `+N` nếu cùng ngày có > 1 sự kiện).
   - **Mobile (`360px`–`639px`):** Chấm tròn + biểu tượng nhỏ/đường gạch chân phân loại để không tràn 7 cột; tên sự kiện đầy đủ đọc ngay ở `DayDetailPanel` bên dưới lưới, khối `Sự kiện trong tháng` và `aria-label` (**không** phụ thuộc hover tooltip theo `MASTER_DESIGN.md` §12).

#### C. Bảng Ma trận Trạng thái Ô lịch (Dễ Phân biệt Ngoài Màu — `AC-03`, `U02` §6.2C)

| Class / State | Điều kiện | Nền & Viền | Màu chữ | Dấu hiệu Bổ sung Ngoài Màu sắc (`AC-03`) | Thẻ HTML & ARIA |
|---|---|---|---|---|---|
| **`lv-cell--default`** | Trong tháng, không phải today/selected/holiday | `#FFFFFF`, viền `1px solid #E1DBD0` | Dương `#232522` (`#8A3438` nếu `CN`), Âm `#5F625B` | Cỡ chữ dương đậm (`600`), âm mảnh (`400`) | `<a href="/lich-thang/YYYY/MM?day=DD">` (intercept click bằng `router.replace`) |
| **`lv-cell--hover`** | Con trỏ hover ô hợp lệ (không selected) | `#F2ECE1`, viền `1px solid #8C857A` | Giữ nguyên | Đổi viền đậm hơn, `cursor: pointer`, không nhảy layout | — |
| **`lv-cell--focus`** | `:focus-visible` bằng bàn phím | Giữ nền state | Giữ nguyên | `outline: 2px solid #1268B3; outline-offset: -2px; z-index: 2` | Không bị ô bên cạnh che mất focus ring |
| **`lv-cell--today`** | `isToday && !isSelected` | `#FFFFFF` (hoặc `#F7F0E2` nếu trùng lễ), **viền `2px solid #A52B33`** | Dương `#A52B33` Bold `700`, Âm `#5F625B` | **Badge/nhãn chữ `"Hôm nay"`** (`#A52B33` trên `#F9E9E8`) + viền dày `2px` | `aria-label` có `", Hôm nay"` |
| **`lv-cell--selected`** | `isSelected && !isToday` | **Nền đặc `#A52B33`**, viền `2px solid #84232A` | **Dương `#FFFFFF`, Âm `#FFFFFF`** | Nền đảo ngược hoàn toàn + góc/nhãn `"Đang chọn"` cho screen reader | `aria-current="date"` (hoặc `aria-pressed="true"` khi đóng vai trò nút chọn) + `aria-label` có `", Đang chọn"` |
| **`lv-cell--today-selected`** | `isToday && isSelected` | **Nền đặc `#A52B33`**, viền ngoài `2px solid #6D1C21`, **viền trong trắng `2px`** (`box-shadow: inset 0 0 0 2px #FFFFFF`) | **Dương `#FFFFFF`, Âm `#FFFFFF`** | Vòng kép (đỏ + trắng trong) **cùng badge/chấm `"Hôm nay"`** nền `#FFFFFF` chữ `#A52B33` để phân biệt đồng thời cả 2 | `aria-label` chứa cả `", Hôm nay, Đang chọn"` |
| **`lv-cell--holiday`** | `cell.hasHoliday && !isSelected` | Nền ấm `#F7F0E2`, viền `1px solid #E6D6B8` | Dương `#232522` (`#8A3438` `CN`), Âm `#7B5822` | **Chấm tròn / biểu tượng sao nhỏ** + tên sự kiện ngắn (Desktop) hoặc đường nhấn dưới (Mobile) | `aria-label` liệt kê tên các sự kiện trong ngày |
| **`lv-cell--outside-month`** | `!cell.isCurrentMonth && !cell.isBoundaryDisabled` | Nền trầm `#F4EFE7`, viền `1px solid #E1DBD0` | Dương & Âm `#686B64` (kể cả `CN`) | Nền tối hơn vùng trong tháng + font weight mảnh (`400`) + không phải chữ đen đậm | `<a href="/lich-thang/{adjY}/{adjMM}?day={adjDD}">` (bấm chuyển sang tháng liền kề!) |
| **`lv-cell--disabled`** | `cell.isBoundaryDisabled === true` (ngoài `[minSolarYear..maxSolarYear]`) | Nền `#EFECE6`, viền `1px dashed #D2CCC0` | `#767972` | Viền nét đứt + không có số âm giả + `cursor: not-allowed` | Render **`<span>` hoặc `<button type="button" disabled aria-disabled="true">`**, **tuyệt đối không tạo `<a href>`** |

> **Chú giải (Legend Bar) ở đáy Card Lịch:** Hiển thị đúng các ký hiệu trực quan tương ứng với bảng trên: `Hôm nay` (khung viền `2px #A52B33`), `Đang chọn` (ô đặc `#A52B33`), `Hôm nay & đang chọn` (ô đặc `#A52B33` có viền trong trắng), `Ngày liền kề` (ô `#F4EFE7`), `Sự kiện` (chấm `#A52B33` / `#7B5822`), `Tháng nhuận` (pill `#F7F0E2` chữ `Nhuận`).

### 3.4 Cột Phải / Bên Dưới Lưới: `DayDetailPanel` (`SelectedDayDetailPanel`)
Khớp `scr-03-month-desktop.jpg`, `scr-03-month-mobile.jpg` và [components.md §3.5](../components.md#35-infocard-daydetailpanel-hourtable--sourcenote):
1. **Tiêu đề panel (`<h2>`):** `Chi tiết ngày đã chọn` (hoặc `Thông tin ngày đã chọn`).
2. **Đầu ngày đang chọn (`selectedDayInfo`):**
   - Badge `Hôm nay` nếu `selectedDayInfo.isToday === true`.
   - Số ngày dương lớn (`64px–72px` Desktop, `48px–56px` Mobile, `tabular-nums`, màu `#A52B33` hoặc `#232522`).
   - Thứ (`Thứ Hai`..`Chủ nhật`) và ngày đầy đủ `{DD}/{MM}/{YYYY}`.
   - Họa tiết `AST-MOTIF-01` (`opacity <= 0.15`, `aria-hidden="true"`) chỉ đặt tiết chế ở 2 bên số ngày trên **Desktop (`>= 1024px`)**; **ẩn trên `< 768px`**.
3. **Khối Sự kiện trong ngày (`selectedDayInfo.holidays`):**
   - Nếu có lễ/sự kiện: liệt kê từng badge theo đúng phân loại (`public-holiday`/`isOfficialDayOff`/`commemoration`/`tradition`/`annotate-swap`).
   - Nếu rỗng: có thể ẩn gọn hoặc hiện dòng phụ nhẹ *"Không có ngày lễ trong danh sách đã công bố."*
4. **Khối Âm lịch (`selectedDayInfo.lunar`):**
   - Nền `#F4EFE7`, chữ `#232522`: `Âm lịch: {formatLunarDateVi(selectedDayInfo.lunar)}` (ví dụ: *"Ngày 10 tháng 11 năm 2026"* hoặc *"Ngày 01 tháng 6 nhuận năm 2025"*).
   - Nếu `isLeapMonth === true`: hiển thị thêm `Badge` **`Tháng nhuận`** (`#7B5822` trên `#F7F0E2`).
5. **Tóm tắt Văn hóa (`FR-07` / `ADR-016` — 4 dòng `Can Chi` & `Tiết khí`):**
   - Hiển thị 4 dòng key–value gọn: `Can Chi năm`, `Can Chi tháng`, `Can Chi ngày`, `Tiết khí`.
   - Khi `status === "verified"`: hiển thị giá trị kèm nhãn nhỏ `"Tham khảo"` + `sourceIds`.
   - Khi `status === "unavailable"`: hiển thị nhãn chữ `"Chưa xác minh"` (contrast `>= 4.5:1` trên `#F4EFE7`) + link `"Tìm hiểu quy chuẩn"` → `/gioi-thieu#van-hoa`. **Tuyệt đối không tự điền giá trị giả.**
6. **CTA Chính:** Nút `Primary` **`Xem chi tiết ngày →`** (`min-height: 44px`, nền `#A52B33`, chữ `#FFFFFF`, `<Link href="/lich-ngay/{YYYY-MM-DD}">`) dẫn tới `SCR-02` (bao gồm bảng 12 Giờ Hoàng đạo/Hắc đạo).
7. **Trạng thái Loading khi đổi ô (`isLoading === true`):** Giữ khung `Skeleton` cùng chiều cao panel (`CLS <= 0.1`), nhưng **hiển thị ngay tức thì** ngày dương, thứ, ngày âm và sự kiện đã có sẵn trên `MonthCell` để người dùng không bị chớp trắng trong lúc chờ `GET /api/v1/calendar/days/{YYYY-MM-DD}` nạp phần `FR-07` (nếu có).

### 3.5 Khối `Sự kiện trong tháng` (`HolidayList`) & `SourceNote`
- **Khối `Sự kiện trong tháng {M}/{YYYY}` (`<h2>`):**
  - Đọc từ `MonthViewDto.monthHolidays`.
  - Liệt kê theo thứ tự ngày dương trong tháng: `DD/MM` (kèm ngày âm tương ứng, ghi rõ `"nhuận"` nếu có) · `Tên sự kiện` · `Badge phân loại` (`Ngày nghỉ lễ chính thức` / `Ngày lễ` / `Ngày kỷ niệm` / `Truyền thống` / `Mùng 1-Rằm` / `Làm việc bù · Hoán đổi`).
  - Mỗi dòng là link `<Link href="/lich-ngay/{YYYY-MM-DD}">` (`min-height: 44px`) để nhảy thẳng tới chi tiết ngày.
  - Nếu `monthHolidays.length === 0`: hiển thị câu trung lập *"Không có ngày lễ hoặc sự kiện nổi bật trong tháng này."* kèm link `Xem ngày lễ cả năm {YYYY}` → `/ngay-le/{YYYY}`.
- **`SourceNote`:** Hiển thị thông báo nguồn tính lịch `UTC+7`, tuyên bố tham khảo văn hóa dân gian, `rulesVersion`, `verifiedSolarRange` và link `/gioi-thieu#nguon-du-lieu`.

---

## 4. Data Mapping & Hợp đồng Dữ liệu (`MonthViewDto` + `CalendarMetaDto` — `S11`)

> **Ràng buộc (`S13` §4.3):** Server Component của `/lich-thang/[year]/[month]` gọi `WebRouteParser.parseMonthParams(year, month)` và `parseMonthSelectedDayQuery(searchParams.day, year, month)`, sau đó gọi đúng **1 lần** `CalendarService.getMonthView(year, month, selectedDay)` + `CalendarService.getMeta()`. **Cấm** tính âm lịch, đếm ngày trong tháng hoặc xác định `today` bằng `new Date()` ở Client Component.

| Thành phần UI trên `SCR-03` | Trường DTO Nguồn (`interfaces.md`, `calendar-engine.md`) | Lớp Dữ liệu (`S07`) | Quy tắc Hiển thị & Kiểm soát Biên |
|---|---|---|---|
| **Tiêu đề tháng & `DateNavigator`** | `MonthViewDto.grid.year`, `grid.month`, `CalendarMetaDto.supportedSolarRange` | `DATA-CORE` + `DATA-REF` | Disable `Tháng trước` tại `{minSolarYear}-01` và `Tháng sau` tại `{maxSolarYear}-12`. |
| **Lưới `42` ô (`7` cột × `6` hàng)** | `MonthViewDto.grid.weeks` (`MonthCell[][]`) | `DATA-CORE` + `DATA-REF` | `weekStartsOn === 1` (`T2`–`CN`); đọc `cell.solar`, `cell.lunar`, `cell.weekday`, `cell.isCurrentMonth`, `cell.isBoundaryDisabled`, `cell.holidays`, `cell.hasHoliday`. |
| **Trạng thái `Today` trên ô & nút `Hôm nay`** | `MonthViewDto.todaySolar` vs `cell.solar` | `ClockAdapter` (`UTC+7`) | So sánh bình đẳng `(year, month, day)` theo `todaySolar` từ Server (không dùng TZ trình duyệt). |
| **Trạng thái `Selected` & URL `?day=DD`** | `MonthViewDto.selectedDay` (SSR) + Client state đồng bộ `router.replace` | `URL Query` + `RouteParser` | Mặc định `todaySolar.day` (nếu trùng tháng VN hiện tại) else `1`. Bấm ô cùng tháng cập nhật `?day=DD`. |
| **`DayDetailPanel` (Initial SSR)** | `MonthViewDto.selectedDayInfo` (`DayInfo`) | `DATA-CORE` + `DATA-REF` + `DATA-CULT` | Render ngay trong SSR HTML cho `selectedDay`, 0 waterfall request khi mở trang. |
| **`DayDetailPanel` (Khi bấm ô ngày khác)** | `GET /api/v1/calendar/days/{YYYY-MM-DD}` (`DayInfo` JSON) | `TypedCalendarApiClient` | Cache theo `(dateIso, rulesVersion)` trong `Map` phiên; lỗi mạng vẫn hiển thị phần lõi từ `MonthCell` + `StatusBanner` thử lại. |
| **`Sự kiện trong tháng`** | `MonthViewDto.monthHolidays[]` (`HolidayOccurrence[]`) | `DATA-REF` | Lọc/sắp xếp ổn định từ Engine; mỗi mục liên kết `/lich-ngay/YYYY-MM-DD`. |
| **Phiên bản & Nguồn tổng thể** | `MonthViewDto.grid.rulesVersion`, `CalendarMetaDto` | `DATA-REF` | Đồng bộ một `rulesVersion` duy nhất giữa grid, panel và client cache key. |

---

## 5. Ma trận Trạng thái, Điều hướng `?day=DD` & Quy tắc Rời Tháng (`AC-03`, `S12`, `S13`)

### 5.1 Quy tắc Chọn ngày & Điều hướng (Chốt `D-S12-02` / `TBD-04` theo `TASK/U06` §6.5)

| Hành động Người dùng | Thay đổi URL & History | Cập nhật `selectedDay` & `DayDetailPanel` |
|---|---|---|
| **Mở `/lich-thang/YYYY/MM` (không có `?day`)** | Giữ `/lich-thang/YYYY/MM` | Nếu `(YYYY, MM)` là tháng VN hiện tại → `todaySolar.day`; nếu là tháng khác → `1`. |
| **Mở `/lich-thang/YYYY/MM?day=DD` hợp lệ** | Giữ `/lich-thang/YYYY/MM?day=DD` (`canonical` bỏ `?day=`) | Chọn đúng `DD` trên lưới và render SSR `DayDetailPanel` của ngày `DD`. |
| **Bấm ô thuộc tháng hiện tại (`isCurrentMonth === true`)** | `router.replace("/lich-thang/YYYY/MM?day=DD", { scroll: false })` *(không làm rác Browser History)* | Cập nhật tức thì highlight trên lưới + `DayDetailPanel` (đọc cache `Map` hoặc fetch tối đa 1 request `/api/v1/calendar/days/{YYYY-MM-DD}`). **Không** cuộn trang ép hay giật focus. |
| **Bấm ô thuộc tháng liền kề hợp lệ (`isCurrentMonth === false && !isBoundaryDisabled`)** | `router.push("/lich-thang/{adjYear}/{adjMM}?day={adjDD}")` | Chuyển hẳn sang tháng liền kề và chọn sẵn đúng ngày `{adjDD}` đã bấm (`AC-03`). |
| **Bấm `‹ Tháng trước` / `Tháng sau ›` / `MonthPicker`** | `router.push("/lich-thang/{targetYear}/{targetMM}")` *(không mang `?day=` cũ)* | Đặt `selectedDay = 1` (`D-S12-02` — tránh lỗi kẹt ngày `31` khi chuyển sang tháng `02` hoặc tháng `30` ngày). |
| **Bấm nút `Hôm nay`** | `router.push("/lich-thang/{vnToday.year}/{vnToday.MM}?day={vnToday.DD}")` *(hoặc cập nhật state nếu đã ở tháng hiện tại)* | Chọn đúng `todaySolar.day` (hôm nay theo giờ VN). |
| **Bấm `Xem chi tiết ngày` từ `DayDetailPanel`, rồi bấm `Back`** | `router.push("/lich-ngay/{YYYY-MM-DD}")` → `Back` | Quay về đúng `/lich-thang/YYYY/MM?day=DD` và khôi phục chính xác ô đang chọn (`TC-013`). |

### 5.2 Ma trận Đầy đủ Trạng thái UI của `SCR-03`

| Trạng thái | Điều kiện Kích hoạt | Hiển thị Giao diện & Phục hồi |
|---|---|---|
| **`default` / `with-holiday`** | SSR `200 OK`, ngày hợp lệ | Lưới 7×6 đầy đủ dương/âm, đánh dấu lễ trên ô và khối `Sự kiện trong tháng`, `DayDetailPanel` khớp `selectedDay`. |
| **`today-vs-selected-separate`** | `selectedDay !== todaySolar.day` (hoặc tháng khác) | Ô `today` giữ viền đỏ + nhãn `"Hôm nay"`, ô `selected` dùng nền đỏ đặc `#A52B33` chữ trắng — hai ô phân biệt rõ ràng (`AC-03`). |
| **`today-and-selected-same`** | `selectedDay === todaySolar.day` trong tháng VN hiện tại | Ô dùng nền đỏ đặc `#A52B33`, chữ trắng, **viền trong trắng `2px`** và nhãn/chấm `"Hôm nay"`. |
| **`leap-month-cell`** | Trong tháng dương có ngày Mùng 1 âm thuộc tháng nhuận (`isLeapMonth === true`) | Ô Mùng 1 hiện `1/{M}N` (hoặc badge `Nhuận`), `DayDetailPanel` hiện đầy đủ `"Tháng {M} nhuận"` + `Badge` vàng đồng `#7B5822` trên `#F7F0E2`. |
| **`invalid-day-query`** | URL có `?day=31` (ở tháng 30 ngày), `?day=0`, `?day=abc` | Trả **HTTP `200 OK`**, dùng `selectedDay` mặc định + hiển thị **`StatusBanner` (`tone="warning"`, `role="status"`)** phía trên lưới: *"Ngày trên liên kết không tồn tại trong tháng này; đang hiển thị ngày mặc định."* |
| **`boundary-month-disabled`** | Đang xem `{minSolarYear}/01` hoặc `{maxSolarYear}/12` | Nút `Tháng trước` (hoặc `Tháng sau`) bị `disabled`; các ô thuộc `{minSolarYear - 1}/12` hoặc `{maxSolarYear + 1}/01` mang state `lv-cell--disabled` (không link, `aria-disabled="true"`). |
| **`panel-loading` / `panel-error`** | Fetch `/api/v1/calendar/days/{YYYY-MM-DD}` đang tải hoặc lỗi mạng/`429`/`5xx` | Hiển thị ngay dữ liệu dương/âm/lễ có sẵn từ `MonthCell`; vùng `FR-07` hiện `Skeleton` (khi loading) hoặc `StatusBanner` nhỏ *"Không thể tải đầy đủ thông tin chi tiết. Vui lòng thử lại."* + nút **`Thử lại`** + link trực tiếp `/lich-ngay/YYYY-MM-DD`. |
| **`month-redirect-308` / `alias-307`** | `/lich-thang` hoặc `/lich-thang/2026/2` | `/lich-thang` → `307` tới `/lich-thang/{vnY}/{vnMM}`; `/lich-thang/2026/2` → `308` tới `/lich-thang/2026/02`. |
| **`invalid-route-404` / `out-of-range-404`** | `/lich-thang/2026/13`, `/lich-thang/2026/00`, `/lich-thang/1850/05`, `/lich-thang/2200/01` | Trả **HTTP `404`** (`noindex, nofollow`) render `SCR-07` tương ứng (`Invalid Route` vs `Out-of-Range` kèm Month/Year Picker hợp lệ trong range). |
| **`service-unavailable-503` / `500`** | Lỗi `DATA_UNAVAILABLE` hoặc exception server | Trả **HTTP `503`/`500`** (`Cache-Control: no-store`, `noindex`), render `SCR-07` nút `Thử lại` + `Về Hôm nay`, **0 lộ stack trace, 0 ngày âm giả**. |

---

## 6. Accessibility, Keyboard Grid Navigation, Touch & Non-JS SSR (`NFR-06`, `NFR-07`, `TC-017`)

1. **Heading Hierarchy (`SCR-00-shell.md` §5.1):**
   - `<h1>`: `"Lịch tháng {month} năm {year}"` (duy nhất 1 thẻ `<h1>` trên trang).
   - `<h2>`: `"Chi tiết ngày đã chọn"`, `"Sự kiện trong tháng {month}/{year}"`.
   - `<h3>`: Nhãn nhóm con trong `DayDetailPanel` (nếu chia nhóm `Âm lịch` / `Thông tin văn hóa`).
2. **Điều hướng Bàn phím trong Lưới (`Roving Tabindex` + `Arrow Keys` — `AC-03`, `TASK/U06` §6.5):**
   - Container lưới gắn `role="grid"` (`aria-labelledby="lv-month-heading"`), mỗi hàng tuần `role="row"`, tiêu đề thứ `role="columnheader"` (`abbr="Thứ Hai"`..`"Chủ nhật"`), mỗi ô `role="gridcell"`.
   - **Thứ tự `Tab` hợp lý:** Thay vì bắt người dùng nhấn `Tab` 42 lần mới xuống tới `DayDetailPanel`, lưới áp dụng **Roving Tabindex**:
     - Chỉ **1 ô đang chọn** (hoặc ngày đầu tiên hợp lệ) có `tabIndex={0}`, các ô khác có `tabIndex={-1}`.
     - Khi focus đang ở trong lưới:
       - **`ArrowRight` / `ArrowLeft`:** di chuyển focus sang ngày kế tiếp / trước đó trong lưới `42` ô (bỏ qua ô `disabled` ở biên range hoặc giữ phản hồi rõ; sang tuần trước/sau tự nhiên).
       - **`ArrowDown` / `ArrowUp`:** di chuyển focus xuống / lên đúng `7` ngày (cùng thứ trong tuần).
       - **`Home` / `End`:** nhảy về đầu tuần (`T2`) / cuối tuần (`CN`); **`PageUp` / `PageDown`** (tùy chọn bổ trợ): chuyển tháng trước / tháng sau.
       - **`Enter` hoặc `Space`:** chọn ô đang focus (cùng tháng → `router.replace(?day=DD)` và **giữ nguyên focus tại ô đó**, không giật focus sang `DayDetailPanel`; ô tháng liền kề → điều hướng sang tháng liền kề).
     - Nhấn `Tab` từ ô đang có `tabIndex={0}` đi thẳng tới `DayDetailPanel` → CTA **`Xem chi tiết ngày`** → `Sự kiện trong tháng` → `SourceNote` → `Footer`!
3. **Vùng chạm & Tương phản WCAG 2.2 AA (`U02`):**
   - Mọi ô hợp lệ trên lưới (`>= 46×56px` ở `360px` và `>= 108×80px` ở `1440px`), nút `‹`/`›`/`Hôm nay`/`MonthPicker`, CTA `Xem chi tiết ngày` và dòng `Sự kiện trong tháng` đều đạt tối thiểu **`44×44 CSS px`**.
   - Focus ring chuẩn `2px solid #1268B3; outline-offset: -2px` (với `z-index: 2` trên ô lưới để không bị viền ô bên cạnh che khuất).
   - Mọi cặp màu lấy từ [design-system.md §2.3](../design-system.md#23-bảng-kiểm-định-tương-phản-wcag-22-aa-đo-trực-tiếp): `#FFFFFF` trên `#A52B33` (`7.02:1`), `#232522` trên `#FFFFFF` (`15.45:1`), `#686B64` trên `#F4EFE7` (`4.73:1` cho `OutsideMonth`), `#7B5822` trên `#F7F0E2` (`5.68:1` cho badge `Tháng nhuận` / ngày lễ).
   - Tôn trọng `@media (prefers-reduced-motion: reduce)`.
4. **SSR Không cần JavaScript (`TC-017`):**
   - Toàn bộ lưới tháng (`42` ô dùng thẻ `<a href="/lich-thang/{cellY}/{cellMM}?day={cellDD}">` cho các ô hợp lệ trong range), thanh `DateNavigator` (`<a href>` cho `Tháng trước`/`Tháng sau`/`Hôm nay`), `DayDetailPanel` cho `selectedDay` ban đầu, `Sự kiện trong tháng` và `Footer` được render đầy đủ trong SSR HTML.
   - Khi tắt JS, bấm vào bất kỳ ô ngày nào vẫn kích hoạt GET request chuẩn `/lich-thang/YYYY/MM?day=DD` và render đúng `DayDetailPanel` phía server!

---

## 7. Checklist Tự kiểm tra Acceptance Criteria (`TASK/U06` & `PLAN TASK.md`)

- [x] **AC 1 — Tháng 28–31 ngày, 6 tuần, date boundary:** Đặc tả rõ lưới cố định `7` cột × `6` hàng (`42` ô, bắt đầu `T2` → `CN`) cho mọi tháng `28/29/30/31` ngày, ô tháng liền kề điều hướng sang `/lich-thang/{adjY}/{adjMM}?day={adjDD}`, vô hiệu hóa nút/ô vượt biên `[minSolarYear..maxSolarYear]` (`disabled` + `aria-disabled="true"` + không gắn `<a>`), ghi rõ điểm phối hợp padding `6` hàng từ `CalendarEngine` tại `C11`/`W08`.
- [x] **AC 1 — Class state dễ phân biệt ngoài màu:** Đặc tả đầy đủ 9 trạng thái ô (`default`, `hover`, `focus`, `today`, `selected`, `today+selected`, `holiday`, `outside-month`, `disabled`) với dấu hiệu hình khối, viền kép (`inset 2px #FFFFFF` cho `today+selected`), badge chữ (`"Hôm nay"`, `"Nhuận"`, chấm/tên sự kiện) và ARIA attributes; khắc phục lỗi `T7` tô đỏ trên mockup Mobile.
- [x] **AC 2 — Mobile giữ đủ 7 cột, panel dưới grid:** Ma trận 5 mốc `360/390/768/1024/1440px` bảo đảm Mobile giữ đủ `7` cột không tràn ngang, touch target `>= 44×44px`, `DayDetailPanel` xếp ngay dưới grid không giật focus, Desktop bố cục `70/30` với panel sticky bên phải.
- [x] **Điều hướng, Query State & Anti-Fake-Data:** Chốt `D-S12-02`/`TBD-04` (`?day=DD` qua `router.replace`, đổi tháng reset về `1` trừ nút `Hôm nay`, `?day` sai hiện `StatusBanner` + fallback), roving tabindex + arrow keys, `ADR-016` (`unavailable` mặc định cho `FR-07`), cấm `month = 13`, và không viết code trước `G02`.
