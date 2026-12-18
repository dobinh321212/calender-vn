# Đặc tả Màn hình `SCR-04` — Lịch năm (`/lich-nam/YYYY`)

- **Task ID:** `U07` — Thiết kế `SCR-04` Lịch năm *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Chờ Reviewer Agent kiểm định độc lập; đã nhận phê duyệt định hướng giao diện & 2 ảnh mockup `SCR-04` từ Chủ dự án tại `TASK/U07` §6 ngày `2026-12-18`)*
- **Ràng buộc Giai đoạn Design (Pre-`G02`):** Tài liệu này chỉ đặc tả thiết kế giao diện, hợp đồng dữ liệu, cấu trúc lưới 12 tháng, accessibility, kiểm soát tab stop và responsive **trước Design Gate `G02`**. **KHÔNG** tạo production TSX/CSS/DB trong `apps/web/` hay `packages/calendar-engine/`, **KHÔNG** dùng `month = 13`, và **KHÔNG** hardcode hay trích xuất dữ liệu lịch minh họa từ ảnh mockup (`2026`, `18/12 Hôm nay`, `25/12 Giáng sinh`, `01/01`, `30/04`, `01/05`, `02/09`) làm dữ liệu production hoặc fixture kiểm thử.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../../MASTER_DESIGN.md) (v1.2 — `FR-04`, `AC-04`, `FR-12`, §10–§13, §15.2)
  - [00-product-brief.md](../../00-product-brief.md) (`A01` — `DONE`)
  - [03-calendar-rules.md](../../03-calendar-rules.md) (`S02` — `DONE`) · [calendar-engine.md](../calendar-engine.md) (`S03` — `DONE`)
  - [02-ui-ux-design.md](../../02-ui-ux-design.md) & [flows.md](../flows.md) (`U01` — `DONE`, `UX-F04`)
  - [design-system.md](../design-system.md) & [ADR-009.md](../../adr/ADR-009.md) (`U02` — `DONE`)
  - [SCR-00-shell.md](./SCR-00-shell.md) & [components.md](../components.md) (`U03` — `DONE`)
  - [interfaces.md](../interfaces.md) (`S11` — `DONE`) · [routing-seo.md](../routing-seo.md) (`S12` — `DONE`) · [render-cache.md](../render-cache.md) (`S13` — `DONE`)
  - [assets/manifest.md](../assets/manifest.md) & [mockups/SCR-04/README.md](../mockups/SCR-04/README.md)
- **Ảnh mockup tham chiếu đã duyệt (`TASK/U07` §6):**
  - Desktop (`1440px` ref): [scr-04-year-desktop.jpg](../mockups/SCR-04/scr-04-year-desktop.jpg) (`1116×801 px`, `165,882 bytes`, `sha256: ae090cc94be87adb7b9ee26b6eda8af490b6b8941b6ea26fbd69c226b02a70d7`)
  - Mobile (`390px` ref): [scr-04-year-mobile.jpg](../mockups/SCR-04/scr-04-year-mobile.jpg) (`505×758 px`, `78,672 bytes`, `sha256: d832a1ab0cbac53cac82546f0b48fd99488f33663a944243944cba5d228d4370`)

---

## 1. Mục tiêu, Route, SEO & Liên kết `FR` / `AC`

| Hạng mục | Đặc tả Chính thức (`S11`, `S12`, `S13`, `U01`, `U03`, `TASK/U07`) |
|---|---|
| **Mục tiêu người dùng (`FR-04`)** | Người dùng mở Lịch năm để quan sát nhanh toàn cảnh **12 tháng dương lịch (`1`–`12`)**, nhận diện tháng hiện tại, ngày hôm nay (theo `Asia/Ho_Chi_Minh`), các mốc ngày lễ nổi bật trong năm, chuyển đổi giữa các năm trong phạm vi hỗ trợ và đi thẳng vào từng tháng (`SCR-03`) hoặc danh sách ngày lễ năm (`SCR-06`). |
| **Route Canonical (`S12`)** | `/lich-nam/YYYY` (`year` đúng 4 chữ số `^\d{4}$` nằm trong `[minSolarYear .. maxSolarYear]`, `200 OK`) · `<link rel="canonical" href="https://<SITE_URL>/lich-nam/YYYY" />`. |
| **Biến thể & Xử lý lỗi (`S11`, `S12`)** | • `/lich-nam` (không tham số) → **`307 Temporary Redirect`** tới `/lich-nam/{vnYear}` (`Asia/Ho_Chi_Minh`).<br>• `/lich-nam/YYYY/` (trailing slash) → **`308 Permanent Redirect`** về `/lich-nam/YYYY`.<br>• `/lich-nam/26`, `/lich-nam/20260`, `/lich-nam/abc`, `/lich-nam/2026/extra` → **`404 Not Found`** (`SCR-07 Invalid Route`, `noindex, nofollow`).<br>• Năm hợp lệ 4 chữ số nhưng ngoài `[minSolarYear .. maxSolarYear]` (vd: `/lich-nam/1900`, `/lich-nam/2101`, `/lich-nam/1850`, `/lich-nam/2200` khi range là `1901–2100`) → **`404 Not Found`** (`SCR-07 Out-of-Range`, `D-S12-01`, `noindex, nofollow`). **Tuyệt đối không** hiển thị ngày/năm ngoài phạm vi như ngày hợp lệ.<br>• Lỗi `DATA_UNAVAILABLE` → **`503`** (`SCR-07 Fallback`, `Cache-Control: no-store`). |
| **Chính sách Index SEO (`S12` §5.2)** | • Năm thuộc `Active Index Window ∩ verifiedSolarRange` (`[currentYear - 1 .. currentYear + 2]`, Tầng 2): `index, follow` + có trong `/sitemap-years.xml`.<br>• Năm hợp lệ trong `[minSolarYear .. maxSolarYear]` nhưng ngoài cửa sổ index (Tầng 4): `noindex, follow` (vẫn có SSR HTML & `<link rel="canonical">`). Staging luôn `noindex, nofollow`. |
| **Render & Cache (`S13` §3.2)** | **On-demand SSR + Versioned Cache** theo `(year, rulesVersion)`, gọi **1 lần** `CalendarService.getYearView(year)` + `CalendarService.getMeta()`. Bên trong `CalendarEngine.getYearOverview(year)` chỉ tính số học Gregorian (`firstWeekday`, `daysInMonth`) + `getHolidays(year)` — **cấm gọi `getDayInfo` `365`/`366` lần** (zero N+1).<br>• Cache HTTP: năm khác năm VN hiện tại dùng `public, max-age=300, s-maxage=3600, stale-while-revalidate=60` (kèm `ETag` chứa `rulesVersion`); **năm VN hiện tại (`year === todaySolar.year`)** giới hạn `s-maxage <= safeSecondsUntilVnMidnight` để marker `Hôm nay` & `Tháng này` không trễ qua nửa đêm `Asia/Ho_Chi_Minh`. |
| **JSON-LD (`S12` §6.2)** | `BreadcrumbList` **2 cấp** khớp 100% UI: `Trang chủ` (`/`) › `Lịch năm {YYYY}`. Không tạo `Event` schema giả. |
| **Liên kết AC gốc** | `AC-04.1` (đủ 12 tháng `1..12` không trùng/thiếu; năm nhuận có `29/02`, năm thường không có `29/02`), `AC-04.2` (reload/Back/Forward giữ đúng `/lich-nam/YYYY`, chọn tháng mở `/lich-thang/YYYY/MM`), `AC-04.3` (không tạo hàng trăm tab stop thừa, không tràn ngang `360px`–`1440px`), `FR-12` (Light Mode), `NFR-01`, `NFR-02`, `NFR-06`, `NFR-07`, `TC-007`, `TC-013`–`TC-018`. |

---

## 2. Wireframe, High-Fidelity Layout & Hiệu chỉnh Từ Mockup AI

### 2.1 Wireframe Cấu trúc Đọc & Bố cục Desktop vs Mobile

> **Quy ước `<h1>` (`SCR-00-shell.md` §5.1):** `SCR-04` có đúng **1 thẻ `<h1>`** là `"Lịch năm {YYYY}"` ở đầu khung tổng quan 12 tháng; tiêu đề khối `"Ngày lễ và sự kiện nổi bật năm {YYYY}"` dùng `<h2>`; tiêu đề 12 thẻ tháng (`"Tháng 1"` .. `"Tháng 12"`) dùng `<h3>` (nằm dưới cấu trúc `<h1>` và tách khỏi danh sách sự kiện dùng `<h2>` — hoặc đặt `<h2>` ẩn ngữ nghĩa `"Tổng quan 12 tháng"` ngay trên lưới để cây `h1 > h2 > h3` hoàn chỉnh 100%, không nhảy cấp!).

#### A. Desktop (`>= 1024px`, tham chiếu `1440px`) — Lưới 4 cột × 3 hàng (12 Mini-Months)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Header SCR-00] BrandLogo (/) | Hôm nay | Lịch tháng | Lịch năm* | Đổi | Lễ  │
│                 (activeNav = "year" — gạch chân đỏ dưới "Lịch năm")          │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Breadcrumb] Trang chủ (/) › Lịch năm {YYYY}  (2 cấp khớp JSON-LD)           │
├──────────────────────────────────────────────────────────────────────────────┤
│ <main id="main-content">                                                     │
│   <DateNavigator mode="year" />                                              │
│   [‹ Năm trước] | [📅 Năm {YYYY} ▼] | [Năm sau ›] | [📅 Năm nay]            │
│                                                                              │
│   ┌────────────────────────────────────────────────────────────────────────┐ │
│   │ <h1>📅 Lịch năm {YYYY}</h1>                   [Họa tiết AST-MOTIF-01]  │ │
│   │ <h2 class="lv-sr-only">Tổng quan 12 tháng</h2>                         │ │
│   │                                                                        │ │
│   │ ┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌──────────────┐ │ │
│   │ │<h3>Tháng 1 ›</h3>││<h3>Tháng 2 ›</h3>││<h3>Tháng 3 ›</h3>││<h3>Tháng 4 ›│ │ │
│   │ │T2..T6 T7  CN  │ │T2..T6 T7  CN  │ │T2..T6 T7  CN  │ │T2..T6 T7  CN │ │ │
│   │ │(T7 #232522)   │ │(29/02 nếu     │ │(6 hàng cố định│ │      ...     │ │ │
│   │ │(CN #8A3438)   │ │ năm nhuận)    │ │ không sát đáy)│ │      30●     │ │ │
│   │ └───────────────┘ └───────────────┘ └───────────────┘ └──────────────┘ │ │
│   │ ┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌──────────────┐ │ │
│   │ │<h3>Tháng 5 ›</h3>││<h3>Tháng 6 ›</h3>││<h3>Tháng 7 ›</h3>││<h3>Tháng 8 ›│ │ │
│   │ └───────────────┘ └───────────────┘ └───────────────┘ └──────────────┘ │ │
│   │ ┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌──────────────┐ │ │
│   │ │<h3>Tháng 9 ›</h3>││<h3>Tháng 10›</h3>││<h3>Tháng 11›</h3>││<h3>Tháng 12›│ │ │
│   │ │               │ │               │ │               │ │(Tháng hiện tại│ │ │
│   │ │               │ │               │ │               │ │viền 2px #A52B33│ │ │
│   │ │               │ │               │ │               │ │+ badge+ô Hôm nay│ │
│   │ └───────────────┘ └───────────────┘ └───────────────┘ └──────────────┘ │ │
│   │ Chú giải: [■ Hôm nay]  [□ Tháng hiện tại]  [● Ngày lễ / Sự kiện]       │ │
│   └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│   ┌────────────────────────────────────────────────────────────────────────┐ │
│   │ <h2>📅 Ngày lễ và sự kiện nổi bật năm {YYYY}</h2>  [Xem tất cả ngày lễ ->]│ │
│   │  • DD/MM (Âm lịch) · Tên sự kiện [Badge phân loại] -> /lich-ngay/...   │ │
│   │  • ... (2 cột gọn trên Desktop)                                        │ │
│   └────────────────────────────────────────────────────────────────────────┘ │
│   [SourceNote: UTC+7 · rulesVersion · verifiedSolarRange · /gioi-thieu]      │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Footer SCR-00] BrandLogo | Giới thiệu · Phương pháp & nguồn · Chính sách ·  │
│                 Báo lỗi dữ liệu | rulesVersion · verifiedSolarRange          │
└──────────────────────────────────────────────────────────────────────────────┘
```

#### B. Mobile Web (`360px`–`767px`, tham chiếu `390px`) — `2` cột (`>= 385px`) / `1` cột (`360px`), ẩn họa tiết

```text
┌────────────────────────────────────────┐
│ [Header Mobile SCR-00] Lịch Việt  [☰]  │
├────────────────────────────────────────┤
│ [Breadcrumb] Trang chủ › Lịch năm YYYY │
├────────────────────────────────────────┤
│ <main id="main-content">               │
│   1. DateNavigator (mode="year")       │
│      Hàng 1 (<640px): [‹] [Năm YYYY▼][›]
│      Hàng 2 (<640px): [   Năm nay   ]  │
│   2. <h1>📅 Lịch năm {YYYY}</h1>       │
│      (Ẩn AST-MOTIF-01 dưới 768px)      │
│   3. Lưới 12 MiniMonthCalendar:        │
│      • >= 385px (390px ref): 2 cột × 6 │
│      • < 385px (360px): 1 cột × 12     │
│      ┌──────────────┐ ┌──────────────┐ │
│      │Tháng 1     › │ │Tháng 2     › │ │
│      │T2 T3..T7 CN  │ │T2 T3..T7 CN  │ │
│      │(T7 #232522)  │ │(6 hàng đều)  │ │
│      └──────────────┘ └──────────────┘ │
│      ... (đủ 12 tháng, 0 tràn ngang)   │
│      [Chú giải: Hôm nay · Tháng này ·  │
│       Ngày lễ / Sự kiện]               │
│   4. <h2>Ngày lễ và sự kiện nổi bật</h2>│
│      • DD/MM (Âm lịch) · Tên + Badge   │
│      [   Xem tất cả ngày lễ năm ->   ] │
│   5. SourceNote                        │
├────────────────────────────────────────┤
│ [Footer SCR-00 ĐẦY ĐỦ]                 │
│ BrandLogo + 4 link thật (flex-wrap)    │
│ Disclaimer + rulesVersion + range      │
└────────────────────────────────────────┘
```

### 2.2 Bảng Hiệu chỉnh Bắt buộc Từ Mockup AI (`TASK/U07` §6)

Hai ảnh `scr-04-year-desktop.jpg` và `scr-04-year-mobile.jpg` là **tài liệu tham chiếu bố cục tổng quan 12 tháng đã duyệt**, nhưng khi đặc tả và lập trình (`U12`, `W09`) bắt buộc áp dụng **8 hiệu chỉnh sau**:

| STT | Điểm sai lệch trên Mockup AI | Quy chuẩn Chuẩn hóa cho `SCR-04` |
|---|---|---|
| 1 | Trên cả `scr-04-year-desktop.jpg` và `scr-04-year-mobile.jpg`, **cả cột `T7` và cột `CN`** đều bị tô chữ màu đỏ. | **Khắc phục tuyệt đối (`TASK/U07` §6.6):** Cột **`T7`** giữ màu chữ chuẩn **`#232522`** (`--lv-color-text-primary`); **chỉ cột `CN`** dùng màu đỏ cuối tuần **`--lv-color-weekend`** (`#8A3438`). |
| 2 | Trên cả 2 ảnh, `Tháng 8` và `Tháng 11` (các tháng trải dài 6 tuần) có số ngày `30`/`31` rớt sát mép dưới thẻ, thiếu khoảng đệm và làm độ cao hàng không đều. | **Cố định chiều cao 6 hàng tuần (`TASK/U07` §6.6):** Mỗi `MiniMonthCalendar` cấp sẵn `grid-template-rows: repeat(6, minmax(24px, 1fr))` (`22px` trên Mobile) + `padding-bottom: 12px` và `align-items: stretch` cho grid cha. Nhờ vậy các tháng `4`/`5`/`6` tuần có chiều cao đồng đều tuyệt đối và ngày `30`/`31` ở hàng 6 không bao giờ chạm viền. |
| 3 | Breadcrumb trong 2 ảnh chỉ ghi `Trang chủ / Lịch năm` (thiếu `{YYYY}`). | **Chuẩn hóa 2 cấp đồng bộ JSON-LD (`02-ui-ux-design.md` §3.3, `S12` §6.2):** `Trang chủ` (`/`) › `Lịch năm {YYYY}` (`aria-current="page"`, không link). |
| 4 | Thứ tự nút trên `DateNavigator` trong mockup đặt `Năm nay` xen giữa `2026` và `Năm sau`, đồng thời Mobile xếp cả 4 nút trên 1 hàng dễ bị bóp tại `360px`. | **Chuẩn hóa theo `components.md` §3.2:** `[‹ Năm trước]` · `[Năm {YYYY} ▼]` · `[Năm sau ›]` · `[Năm nay]`. Trên `< 640px` (`360px`/`390px`) tách 2 hàng: Hàng 1 `[‹]` + `YearPicker` (`flex: 1`) + `[›]`; Hàng 2 `[Năm nay]` (`min-height: 44px`). |
| 5 | Mockup ghi chữ nhỏ `"Hôm nay"` lọt bên trong ô số `18` (dễ vỡ/nhỏ hơn `12px` trên mobile) và chưa phân biệt đủ nhãn chữ cho tháng hiện tại. | Giữ chữ số ngày `tabular-nums >= 12px` gọn gàng. Phân biệt ngoài màu bằng: **(a)** Tháng hiện tại có viền thẻ `2px solid #A52B33` + badge pill **`Tháng này`** ở tiêu đề thẻ; **(b)** Ô `Hôm nay` dùng nền đặc **`#A52B33`**, chữ trắng đậm + viền bao `2px` (hoặc khung vuông đậm); **(c)** Ngày lễ có dấu chấm **`●`** + đường gạch chân `2px`. Nếu `Hôm nay` trùng `Ngày lễ`, giữ nền `#A52B33` + viền kép/vạch đồng dưới chân. |
| 6 | Họa tiết mây `AST-MOTIF-01` xuất hiện ở góc phải đầu thẻ trên `scr-04-year-mobile.jpg`. | `AST-MOTIF-01` (`opacity <= 0.15`, `aria-hidden="true"`) chỉ giữ trên Desktop/Tablet (`>= 768px`) tại góc phải tiêu đề `Lịch năm {YYYY}`; **ẩn hoàn toàn dưới `768px`** (`360px`/`390px`, `TASK/U07` §6.6). |
| 7 | Mockup hiển thị badge `"Minh họa"` và chỉ liệt kê 5 ngày lễ dương lịch (`01/01`, `30/04`, `01/05`, `02/09`, `25/12`), chưa có phân loại lễ (`isOfficialDayOff` vs `tradition`), chưa có ngày âm lịch kèm theo và thiếu CTA sang `SCR-06`. | Bỏ badge `"Minh họa"` trên production (`W09`); danh sách `Ngày lễ và sự kiện nổi bật` đọc 100% từ `YearOverview.majorHolidays` (gồm cả Tết Nguyên đán, Giỗ Tổ Hùng Vương... theo nguồn đã xác minh), gắn `Badge` phân loại trung thực, hiển thị ngày âm tương ứng, từng dòng là `<Link href="/lich-ngay/{YYYY-MM-DD}">`, và bổ sung CTA **`Xem tất cả ngày lễ →`** (`/ngay-le/{YYYY}`). |
| 8 | Thanh Footer trên mockup chưa hiện disclaimer văn hóa, `rulesVersion` và `verifiedSolarRange`. | **Kế thừa nguyên vẹn Footer `U03` ([SCR-00-shell.md §3.5](./SCR-00-shell.md#35-footer-scr-00)):** `BrandLogo` + 4 link thật (`/gioi-thieu`, `/gioi-thieu#nguon-du-lieu`, `/chinh-sach`, `/gioi-thieu#lien-he`) + disclaimer + `rulesVersion` + phạm vi năm trên cả Desktop & Mobile. |

### 2.3 Ma trận Responsive tại 5 Mốc Kiểm thử (`360`, `390`, `768`, `1024`, `1440px`)

| Mốc Viewport | Bố cục Lưới 12 Tháng | Kích thước & Độ đọc Số ngày | `DateNavigator` & `AST-MOTIF-01` | `MajorHolidaysSummary` & `Footer` | Bảo vệ Tràn ngang (`NFR-07`) |
|---|---|---|---|---|---|
| **`360px`** (`xs` hẹp) | **1 cột × 12 thẻ** (`minmax(0, 1fr)`), `gap: 12px`, padding ngang `12px` *(theo `MASTER_DESIGN.md` §12 & `TASK/U07` §6.2 để số ngày luôn đọc rất rõ ở `360px`)* | Rộng thẻ ~`336px` (`~44px`/cột ngày): số ngày `14px` `tabular-nums`, tiêu đề `Tháng M` chạm `>= 44px` cao, 6 hàng đều đặn. | `DateNavigator` **2 hàng**; mỗi nút `>= 44×44px`; **ẩn `AST-MOTIF-01`**. | Danh sách lễ xếp **1 cột**, mỗi dòng link cao `>= 44px`; Footer `U03` wrap gọn 2 hàng. | **0 thanh cuộn ngang** (`scrollWidth <= clientWidth`), `min-width: 0` trên mọi grid item. |
| **`390px`** (`xs`, Mobile ref) | **2 cột × 6 hàng** (`385px–767px`: `repeat(2, minmax(0, 1fr))`, `gap: 10px`, padding ngang `16px`, bỏ viền card bọc ngoài lồng 2 lớp để giữ tối đa bề ngang `174px`/thẻ) | Rộng thẻ `174px` (~`21px`/cột ngày): số ngày **`12px` `tabular-nums`** đạt sàn tối thiểu `design-system.md` §3.2, hàng `T2`–`CN` gọn 1 dòng, 6 hàng không dính đáy. | Khớp `scr-04-year-mobile.jpg` (cộng sửa `T7` `#232522`, `DateNavigator` 2 hàng `>= 44px`, **ẩn `AST-MOTIF-01`**). | Khớp `scr-04-year-mobile.jpg` (bổ sung `Badge` loại lễ + ngày âm + CTA `/ngay-le/{YYYY}` + Footer `U03` đầy đủ). | Kiểm tra thẻ có badge `"Tháng này"` không làm rớt chữ `Tháng 12`. |
| **`768px`** (`md`, Tablet) | **3 cột × 4 hàng** (`repeat(3, minmax(0, 1fr))`, `gap: 16px`), padding `24px` | Rộng thẻ ~`224px` (`~28px`/cột ngày): số ngày `13px`, rất thoáng. | `DateNavigator` nằm gọn **1 hàng ngang** (`44px`); Mobile Top Bar + Drawer (`< 1024px`); `AST-MOTIF-01` có thể hiển thị nhẹ góc phải. | Khối lễ hiển thị **2 cột** gọn nếu đủ rộng hoặc 1 cột thoáng; Footer 1 hàng. | `scrollWidth <= clientWidth`. |
| **`1024px`** (`lg`, Desktop nhỏ) | **4 cột × 3 hàng** (`repeat(4, minmax(0, 1fr))`, `gap: 16px`), padding `24px` | Rộng thẻ ~`228px` (`~29px`/cột ngày): số ngày `13px`, chữ `Tháng 12` + badge `"Tháng này"` vừa 1 dòng. | Desktop Header 5 mục (`activeNav="year"`); `DateNavigator` 1 hàng ngang; `AST-MOTIF-01` góc phải (`opacity <= 0.15`). | Khối lễ **2 cột** + nút `Xem tất cả ngày lễ ->`; Footer `U03` 1 hàng ngang. | Kiểm tra chuỗi `"Ngày lễ và sự kiện nổi bật năm YYYY"` không đè nút CTA bên phải. |
| **`1440px`** (`xl`, Desktop ref) | Container `1240px` căn giữa, **4 cột × 3 hàng** (`repeat(4, minmax(0, 1fr))`, `gap: 20px`), padding `32px` | Khớp `scr-04-year-desktop.jpg` (rộng thẻ ~`275px`, số ngày `13px–14px`, khoảng thở thoáng, 6 hàng đều). | Khớp `scr-04-year-desktop.jpg` (với thứ tự `Prev | YearPicker | Next | Năm nay`, sửa `T7` đen, Breadcrumb 2 cấp). | Khối lễ **2 cột** có ngày âm + badge phân loại + link ngày + CTA `/ngay-le/{YYYY}` + Footer `U03` đầy đủ. | Căn giữa `1240px`, 0 dịch chuyển bố cục (`CLS <= 0.1`). |

---

## 3. Đặc tả Chi tiết Từng Khối UI & Component Mapping (`U03`)

### 3.1 `AppShell` (`SCR-00`) trên Trang Lịch năm `/lich-nam/YYYY`
- **`activeNav = "year"`:** Mục `Lịch năm` trên Desktop Header gắn `aria-current="page"`, chữ `#A52B33` Bold `700` + gạch chân `2px solid #A52B33` (Mobile Drawer nền `#F9E9E8` + viền nhấn).
- **`Breadcrumb` (2 cấp đồng bộ `BreadcrumbList` JSON-LD `S12` §6.2):**
  1. `Trang chủ` → `/`
  2. `Lịch năm {year}` → *(text `<span>`, `aria-current="page"`, không link)*
- **`Footer`:** Kế thừa **100%** `Footer` từ [SCR-00-shell.md §3.5](./SCR-00-shell.md#35-footer-scr-00) trên cả Desktop và Mobile.

### 3.2 Thanh Điều hướng Năm: `DateNavigator` (`mode="year"`) & `YearPicker`
- Thành phần & Trạng thái:
  1. **Nút `Năm trước`** (`aria-label="Năm trước"`):
     - Nếu `year > supportedRange.minSolarYear`: `<Link href="/lich-nam/{year - 1}">` (`min-height: 44px`).
     - Nếu `year === supportedRange.minSolarYear` (biên dưới): `<button type="button" disabled aria-disabled="true">` nền `#EFECE6`, chữ `#767972` (**không** render `<a href="#">`).
  2. **Nút `YearPicker`** (`aria-haspopup="dialog"`, `aria-expanded`):
     - Hiển thị `Năm {year}` (Mobile `< 640px` dùng `{year}` gọn kèm icon lịch `20px`).
     - Mở dialog chọn năm trong phạm vi `[minSolarYear .. maxSolarYear]` (vd: `1901–2100`): hỗ trợ **nhập số năm 4 chữ số trực tiếp** (`inputMode="numeric"` + validate range ngay tại chỗ nếu ngoài `[minSolarYear..maxSolarYear]`) **hoặc chọn theo thập kỷ / danh sách năm** để điều hướng nhanh qua 200 năm mà không phải cuộn 200 dòng bất tiện. Xác nhận hợp lệ → `router.push("/lich-nam/{targetYear}")`.
  3. **Nút `Năm sau`** (`aria-label="Năm sau"`):
     - Nếu `year < supportedRange.maxSolarYear`: `<Link href="/lich-nam/{year + 1}">` (`min-height: 44px`).
     - Nếu `year === supportedRange.maxSolarYear` (biên trên): `<button type="button" disabled aria-disabled="true">`.
  4. **Nút `Năm nay`** (`<Link href="/lich-nam/{todaySolar.year}">`):
     - Đưa người dùng về đúng năm hiện tại theo `Asia/Ho_Chi_Minh` (`todaySolar.year` từ Server).

### 3.3 Lưới 12 Tháng: `YearOverviewGrid` & `MiniMonthCalendar` (`CalendarGrid variant="mini-year"`)

1. **Đủ 12 tháng (`months.length === 12`):**
   - Render tuần tự từ `month = 1` đến `month = 12` theo `YearOverview.months`, không lặp, không thiếu tháng (`AC-04.1`).
2. **Thẻ từng tháng (`MiniMonthCalendar`):**
   - **Thẻ tháng hiện tại (`isCurrentVnMonth`: `year === todaySolar.year && monthSummary.month === todaySolar.month`):**
     - Viền card `2px solid #A52B33` + badge pill **`Tháng này`** (`#A52B33` trên `#F9E9E8`) ngay cạnh tiêu đề tháng để phân biệt ngoài màu sắc.
   - **Tiêu đề tháng (`<h3>` — điểm tương tác duy nhất trong thẻ):**
     - Toàn bộ hàng tiêu đề (`"Tháng {M}"` + badge `"Tháng này"` nếu có + icon `›`) là **1 thẻ `<Link href="/lich-thang/{year}/{MM}">`** (`min-height: 44px`, padding `8px 12px`, `display: flex; align-items: center; justify-content: space-between`), hover nền `#F2ECE1`, focus ring `2px solid #1268B3`.
     - Khi bấm vào tháng đang xem (hoặc tháng khác), chuyển sang `SCR-03` (`/lich-thang/{year}/{MM}`).
   - **Lưới ngày 7 cột (`T2` → `CN`, `weekStartsOn === 1`):**
     - Hàng tiêu đề cột: `T2`, `T3`, `T4`, `T5`, `T6`, `T7` (`#232522`, `600`), `CN` (`#8A3438`, `600`).
     - Các ô trống đầu tháng: `(monthSummary.firstWeekday - 1)` ô `<span aria-hidden="true" />` (`firstWeekday: 1..7`, Thứ Hai = `1` không có ô trống đầu).
     - Các ngày `1 .. monthSummary.daysInMonth`: render **`<span>` hiển thị tĩnh** (`tabular-nums`), **tuyệt đối không** gắn `<a>`, `<button>` hay `tabIndex={0}` cho 365/366 ngày (`AC-04.3`).
     - Kiểm soát năm nhuận Gregorian: `29/02` **chỉ** xuất hiện khi `overview.isSolarLeapYear === true` (`2024`, `2000` có `29/02`; `1900`, `2026`, `2100` không có `29/02`).
     - **Cấu trúc 6 hàng cố định:** CSS Grid đặt `grid-template-rows: repeat(6, minmax(24px, 1fr))` (Desktop) / `repeat(6, minmax(22px, 1fr))` (Mobile) để mọi thẻ tháng (4, 5 hay 6 tuần) đều có chiều cao đồng nhất và ngày `30`/`31` ở hàng 6 luôn cách đáy thẻ ít nhất `10px–12px`.
3. **Trạng thái ô ngày trong `MiniMonthCalendar` (dễ phân biệt ngoài màu):**
   - **`default`:** Chữ `#232522` (`#8A3438` nếu rơi vào cột `CN`), nền trong suốt.
   - **`today` (`year === todaySolar.year && month === todaySolar.month && day === todaySolar.day`):** Nền đặc **`#A52B33`**, chữ **`#FFFFFF`** Bold `700`, bo góc `6px` + viền nhấn `2px solid #84232A` + `aria-label` (hoặc `<span class="lv-sr-only"> (Hôm nay)</span>`).
   - **`holiday` (`monthSummary.holidayDates` chứa ngày đó, `!isToday`):** Nền ấm nhẹ `#F7F0E2`, chữ `#232522` (`700`), kèm **chấm tròn `●` (`4px`, `#A52B33`) và đường gạch chân `2px solid #A52B33` (hoặc `#7B5822`)** ngay dưới chữ số; kết hợp `<span class="lv-sr-only"> (Có ngày lễ)</span>`.
   - **`today + holiday`:** Nền đặc `#A52B33`, chữ `#FFFFFF`, **viền trong trắng `1.5px`** (`box-shadow: inset 0 0 0 1.5px #FFFFFF`) + đường gạch chân vàng kem `#F7F0E2` và nhãn `.lv-sr-only` `" (Hôm nay, Có ngày lễ)"`.
4. **Thanh Chú giải (`Chú giải:`):** Đặt ở đáy khối lưới 12 tháng, giải thích đúng 3 ký hiệu: `Hôm nay` (ô đặc `#A52B33`), `Tháng hiện tại` (khung viền `#A52B33`), `Ngày lễ / Sự kiện` (chấm `●` + gạch chân).

### 3.4 Khối `Ngày lễ và sự kiện nổi bật năm {YYYY}` & `SourceNote`
- **Tiêu đề khối (`<h2>`):** `"Ngày lễ và sự kiện nổi bật năm {year}"` bên trái + CTA Secondary **`Xem tất cả ngày lễ →`** (`<Link href="/ngay-le/{year}">`, `min-height: 44px`) bên phải (`SCR-06`).
- **Nội dung (`YearOverview.majorHolidays`):**
  - Hiển thị danh sách 2 cột trên Desktop (`>= 1024px`) và 1 cột trên Mobile/Tablet (`< 1024px`).
  - Mỗi mục render `<li>` chứa `<Link href="/lich-ngay/{YYYY-MM-DD}">` (`min-height: 44px`):
    - Pill ngày dương `{DD}/{MM}` (`tabular-nums`, nền `#F9E9E8` chữ `#A52B33` cho `public-holiday`, nền `#F7F0E2` chữ `#7B5822` cho `tradition`/`commemoration`).
    - Tên sự kiện (`occurrence.title`) + ngày âm tương ứng (nếu là lễ theo âm lịch hoặc kèm đối chiếu âm lịch từ `occurrence.lunarDate`, ghi rõ `"nhuận"` khi `isLeapMonth === true`).
    - `Badge` phân loại trung thực: **chỉ** gắn `"Ngày nghỉ chính thức"` khi `occurrence.isOfficialDayOff === true`; các mục khác gắn `"Ngày lễ"`, `"Ngày kỷ niệm"`, `"Truyền thống"`, hoặc `"Làm việc bù / Hoán đổi"` (`annotate-swap`).
  - Nếu `majorHolidays.length === 0`: hiển thị dòng trung lập *"Chưa có ngày lễ nổi bật trong danh sách công bố cho năm này."* kèm link `Xem danh sách ngày lễ năm {year}` (`/ngay-le/{year}`).
- **`SourceNote`:** Hiển thị múi giờ chuẩn `UTC+7`, ghi chú dữ liệu từ Calendar Engine & `DATA-REF`, `rulesVersion`, `verifiedSolarRange` và link `/gioi-thieu#nguon-du-lieu`.

---

## 4. Data Mapping & Hợp đồng Dữ liệu (`YearViewDto` + `CalendarMetaDto` — `S11`, `S13`)

> **Ràng buộc (`S13` §3.2):** Server Component của `/lich-nam/[year]` gọi `WebRouteParser.parseYearParam(rawYear)`, sau đó gọi đúng **1 lần** `CalendarService.getYearView(year)` + `CalendarService.getMeta()`. **Tuyệt đối cấm** gọi `getDayInfo` `365`/`366` lần hoặc dùng `new Date()` trên browser để xác định năm nhuận / `today`.

| Thành phần UI trên `SCR-04` | Trường DTO Nguồn (`interfaces.md`, `calendar-engine.md`) | Lớp Dữ liệu (`S07`) | Quy tắc Hiển thị & Kiểm soát Biên |
|---|---|---|---|
| **Tiêu đề `<h1>` & Breadcrumb** | `YearViewDto.overview.year` | `DATA-CORE` | `Lịch năm {year}`; kiểm tra `year ∈ [minSolarYear .. maxSolarYear]`. |
| **`DateNavigator mode="year"`** | `overview.year`, `todaySolar.year`, `CalendarMetaDto.supportedSolarRange` | `DATA-CORE` + `ClockAdapter` + `DATA-REF` | Disable `Năm trước` tại `minSolarYear` và `Năm sau` tại `maxSolarYear`; nút `Năm nay` trỏ `/lich-nam/{todaySolar.year}`. |
| **12 Thẻ `MiniMonthCalendar`** | `YearViewDto.overview.months` (`YearMonthSummary[12]`) | `DATA-CORE` | Duyệt đủ `months` theo thứ tự `month: 1..12`; dựng offset từ `firstWeekday` (`1..7`), độ dài `daysInMonth` (`28..31`), đánh dấu lễ từ `holidayDates`. |
| **Năm nhuận & `29/02`** | `overview.isSolarLeapYear`, `months[1].daysInMonth` | `DATA-CORE` | `29/02` chỉ xuất hiện khi `daysInMonth === 29` (`overview.isSolarLeapYear === true`). |
| **`Tháng hiện tại` & `Hôm nay`** | `YearViewDto.todaySolar` (`year`, `month`, `day`) | `ClockAdapter` (`UTC+7`) | Đánh dấu khi `overview.year === todaySolar.year`; **không** đọc giờ máy người dùng. |
| **`Ngày lễ và sự kiện nổi bật`** | `YearViewDto.overview.majorHolidays` (`HolidayOccurrence[]`) | `DATA-REF` | Hiển thị `title`, `solarDate`, `lunarDate` (`isLeapMonth` rõ ràng), `category`, `isOfficialDayOff`, liên kết `/lich-ngay/{YYYY-MM-DD}`. |
| **Phiên bản & Phạm vi hỗ trợ** | `overview.rulesVersion`, `CalendarMetaDto` (`rulesVersion`, `supportedSolarRange`, `verifiedSolarRange`) | `DATA-REF` | Hiển thị minh bạch ở `SourceNote` và `Footer` (`SCR-00`). |

---

## 5. Ma trận Trạng thái UI, Edge Cases & Kiểm soát Biên (`AC-04`, `S12`, `S13`)

| Trạng thái | Điều kiện Kích hoạt | Hiển thị Giao diện & Hành vi HTTP/Cache |
|---|---|---|
| **`common-year` (`365` ngày)** | Năm thường (vd `2026`, hoặc năm thế kỷ không chia hết `400` như `1900`, `2100` nếu trong range) | Đủ 12 tháng `1..12`, Tháng 2 chỉ có `28` ngày (`1..28`), không có `29/02` (`TC-007`). |
| **`leap-year-29-feb` (`366` ngày)** | Năm nhuận Gregorian (vd `2024`, hoặc năm thế kỷ chia hết `400` như `2000`) | Đủ 12 tháng `1..12`, Tháng 2 hiển thị đầy đủ `29` ngày (`1..29`, `AC-04.1`). |
| **`current-vn-year`** | `overview.year === todaySolar.year` | Thẻ tháng hiện tại có viền `#A52B33` + badge `Tháng này`, ô ngày hôm nay nổi bật; `s-maxage <= safeSecondsUntilVnMidnight`. |
| **`today-and-holiday-coincide`** | `todaySolar` trùng với ngày trong `holidayDates` | Ô ngày hôm nay giữ nền `#A52B33` chữ trắng + viền trong trắng + gạch chân lễ; không mất dấu hiệu nào. |
| **`boundary-min-year` / `boundary-max-year`** | `year === minSolarYear` (vd `1901`) hoặc `year === maxSolarYear` (vd `2100`) | Nút `Năm trước` (hoặc `Năm sau`) chuyển thành `<button disabled aria-disabled="true">`; `YearPicker` chặn chọn ngoài `[minSolarYear..maxSolarYear]`. |
| **`year-alias-307` / `trailing-slash-308`** | Truy cập `/lich-nam` hoặc `/lich-nam/2026/` | `/lich-nam` → **`307`** tới `/lich-nam/{vnYear}`; `/lich-nam/2026/` → **`308`** tới `/lich-nam/2026`. |
| **`invalid-route-404`** | `/lich-nam/26`, `/lich-nam/20260`, `/lich-nam/abc`, `/lich-nam/2026/01` | Trả **HTTP `404`** (`noindex, nofollow`) render `SCR-07 Invalid Route` kèm CTA về `Hôm nay` & `Lịch năm hiện tại`. |
| **`out-of-range-404`** | `/lich-nam/1900`, `/lich-nam/2101`, `/lich-nam/1850`, `/lich-nam/2200` (ngoài `[minSolarYear..maxSolarYear]`) | Trả **HTTP `404`** (`noindex, nofollow`) render `SCR-07 Out-of-Range` (`D-S12-01`) nêu rõ dải năm hỗ trợ thực tế + `YearPicker` hợp lệ; **không** render lưới năm giả ngoài phạm vi. |
| **`service-unavailable-503` / `500`** | Lỗi `DATA_UNAVAILABLE` hoặc lỗi server | Trả **HTTP `503`/`500`** (`Cache-Control: no-store`, `noindex`), render `SCR-07 Fallback` (`Thử lại` + `Về Hôm nay`), không lộ stack trace. |

---

## 6. Accessibility, Kiểm soát Tab Stop, Touch & Non-JS SSR (`AC-04.3`, `NFR-06`, `NFR-07`, `TC-017`)

1. **Heading Hierarchy (`SCR-00-shell.md` §5.1):**
   - `<h1>`: `"Lịch năm {year}"` (duy nhất 1 thẻ `<h1>`).
   - `<h2>`: `<h2 class="lv-sr-only">Tổng quan 12 tháng năm {year}</h2>` (ngay trên lưới 12 thẻ tháng để giữ cây phân cấp liền mạch) và `<h2>Ngày lễ và sự kiện nổi bật năm {year}</h2>`.
   - `<h3>`: `"Tháng 1"` .. `"Tháng 12"` (nằm trong `<Link>` mở `SCR-03`).
2. **Ngân sách Tab Stop (Chống 365+ Tab Stop Thừa — `AC-04.3`, `flows.md` §4):**
   - Toàn bộ `365`/`366` ô số ngày trong 12 `MiniMonthCalendar` là **ô hiển thị tĩnh** (`<span>`, `tabIndex` không đặt, không gắn `<a>` hay `<button>`).
   - Bên trong khu vực lưới 12 tháng chỉ có **đúng `12` tab stop** là 12 liên kết tiêu đề `"Tháng 1"` .. `"Tháng 12"` (`<a href="/lich-thang/{year}/{MM}">`).
   - Tổng số tab stop trên trang (trừ header/footer): `Breadcrumb` (`1`) + `DateNavigator` (`4`) + `12` tiêu đề tháng (`12`) + `MajorHolidays` (`~5–10`) + CTA `Xem tất cả ngày lễ` (`1`) + `SourceNote` (`1`) ≈ **`24–29` tab stops** (giảm > 90% so với việc biến 365 ngày thành button).
3. **Vùng chạm & Tương phản WCAG 2.2 AA (`U02`):**
   - Mọi link tiêu đề `"Tháng M"`, các nút `DateNavigator`, các dòng trong `Ngày lễ và sự kiện nổi bật`, CTA `Xem tất cả ngày lễ`, và link `Footer` đều đạt chiều cao tối thiểu **`44px`** (`>= 44×44px` với nút vuông `‹`/`›`).
   - Focus ring chuẩn `2px solid #1268B3; outline-offset: 2px`.
   - Mọi cặp màu đạt WCAG 2.2 AA (`#232522` trên `#FFFFFF` = `15.45:1`; `#8A3438` `CN` trên `#FFFFFF` = `7.99:1`; `#FFFFFF` trên `#A52B33` = `7.02:1`; `#7B5822` trên `#F7F0E2` = `5.68:1`).
   - Tôn trọng `@media (prefers-reduced-motion: reduce)`.
4. **SSR Không cần JavaScript (`TC-017`):**
   - Toàn bộ lưới 12 tháng (`12` thẻ `MiniMonthCalendar`), `12` đường dẫn `<a href="/lich-thang/{year}/{MM}">`, các nút điều hướng `<a href="/lich-nam/{prev|next|today}">` (khi không disabled), danh sách `majorHolidays` và `Footer` được render đầy đủ trong HTML SSR từ server — hoạt động hoàn chỉnh khi tắt JS.

---

## 7. Checklist Tự kiểm tra Acceptance Criteria (`TASK/U07` & `PLAN TASK.md`)

- [x] **AC 1 — Có đủ 12 tháng:** Đặc tả render tuần tự đúng 12 `MiniMonthCalendar` (`1`–`12`) từ `YearOverview.months`, không lặp/thiếu tháng, bắt đầu Thứ Hai (`T2`–`CN`), xử lý đúng năm thường (`28/02`) vs năm nhuận Gregorian (`29/02` cho `2024`/`2000`, không có ở `1900`/`2100`), và chặn/báo `404` `Out-of-Range` ngoài `[minSolarYear..maxSolarYear]`.
- [x] **AC 2 — Số ngày đọc được:** Khắc phục lỗi mockup AI tô đỏ cột `T7` (giữ `T7` màu `#232522`, chỉ `CN` `#8A3438`), sửa lỗi hàng 6 (`30`/`31` ở `Tháng 8`/`Tháng 11`) bằng chiều cao 6 hàng cố định + padding đáy, quy định `1` cột ở `360px` / `2` cột ở `390px` / `3` cột ở `768px` / `4` cột ở `>= 1024px`, cỡ số `>= 12px` `tabular-nums`, ẩn `AST-MOTIF-01` dưới `768px`, 0 tràn ngang.
- [x] **AC 3 — Không tạo hàng trăm tab stop thừa, điều hướng rõ:** Chỉ 12 link tiêu đề tháng (`min-height: 44px`, dẫn tới `/lich-thang/YYYY/MM`) là focusable trong lưới 12 tháng; 365/366 ngày hiển thị tĩnh; `YearNavigator` có `Năm trước`/`Chọn năm`/`Năm sau`/`Năm nay` với trạng thái disabled ở biên; CTA tới `/ngay-le/{YYYY}` và `/lich-ngay/{YYYY-MM-DD}` rõ ràng; 0 N+1 (`CalendarService.getYearView`), 0 code/DB trước `G02`.
