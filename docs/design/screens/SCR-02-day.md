# Đặc tả Màn hình `SCR-02` — Lịch ngày chi tiết (`/lich-ngay/YYYY-MM-DD`)

- **Task ID:** `U05` — Thiết kế `SCR-02` Lịch ngày *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Chờ Reviewer Agent kiểm định độc lập; đã nhận phê duyệt định hướng giao diện & 2 ảnh mockup `SCR-02` từ Chủ dự án tại `TASK/U05` §6 ngày `2026-12-18`)*
- **Ràng buộc Giai đoạn Design (Pre-`G02`):** Tài liệu này chỉ đặc tả thiết kế giao diện, hợp đồng dữ liệu, phân tách dữ liệu dân gian (`FR-07`), trạng thái, accessibility và responsive **trước Design Gate `G02`**. **KHÔNG** tạo production TSX/CSS/DB trong `apps/web/` hay `packages/calendar-engine/`, **KHÔNG** dùng `month = 13`, và **KHÔNG** hardcode hay trích xuất dữ liệu lịch minh họa từ ảnh mockup (`25/12/2026`, `Giáng sinh · Sự kiện`, `"Âm lịch – Ngày ... tháng ..."`) làm dữ liệu production hoặc fixture kiểm thử.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../../MASTER_DESIGN.md) (v1.2 — `FR-02`, `AC-02`, `FR-07`, `AC-07`, `FR-12`, §10–§13, §15.2)
  - [00-product-brief.md](../../00-product-brief.md) (`A01` — `DONE`)
  - [03-calendar-rules.md](../../03-calendar-rules.md) (`S02` — `DONE`) · [calendar-engine.md](../calendar-engine.md) (`S03` — `DONE`)
  - [cultural-rules.md](../cultural-rules.md) & [ADR-008.md](../../adr/ADR-008.md) (`S04` — `DONE`: Hệ A `vn-canchi-tet-lunar-v1` + `H1` `13` segments)
  - [holiday-rules.md](../holiday-rules.md) & [ADR-014.md](../../adr/ADR-014.md) (`S05` — `DONE`)
  - [02-ui-ux-design.md](../../02-ui-ux-design.md) & [flows.md](../flows.md) (`U01` — `DONE`, `UX-F02`)
  - [design-system.md](../design-system.md) & [ADR-009.md](../../adr/ADR-009.md) (`U02` — `DONE`)
  - [SCR-00-shell.md](./SCR-00-shell.md) & [components.md](../components.md) (`U03` — `DONE`)
  - [interfaces.md](../interfaces.md) (`S11` — `DONE`) · [routing-seo.md](../routing-seo.md) (`S12` — `DONE`) · [render-cache.md](../render-cache.md) (`S13` — `DONE`)
  - [assets/manifest.md](../assets/manifest.md) & [mockups/SCR-02/README.md](../mockups/SCR-02/README.md)
- **Ảnh mockup tham chiếu đã duyệt (`TASK/U05` §6):**
  - Desktop (`1440px` ref): [scr-02-day-desktop.jpg](../mockups/SCR-02/scr-02-day-desktop.jpg) (`719×778 px`, `100,644 bytes`, `sha256: 5be21da689a9fc94c57a0c4cd7429080c9bc34441de1fe611a7c5ce162108064`)
  - Mobile (`390px` ref): [scr-02-day-mobile.jpg](../mockups/SCR-02/scr-02-day-mobile.jpg) (`513×761 px`, `63,399 bytes`, `sha256: 89ee09f05c110991e4feec9e8a38882cbad512297af4d6f64cfd1368bd36cdc6`)

---

## 1. Mục tiêu, Route, SEO & Liên kết `FR` / `AC`

| Hạng mục | Đặc tả Chính thức (`S11`, `S12`, `S13`, `U01`, `U03`) |
|---|---|
| **Mục tiêu người dùng (`FR-02`, `FR-07`)** | Người dùng tra cứu chi tiết một ngày dương lịch cụ thể (đi từ `SCR-01`, `SCR-03`, `SCR-05`, `SCR-06` hoặc deep link / Google search): xem rõ ngày dương, thứ, ngày âm đầy đủ (`isLeapMonth` rõ ràng), sự kiện/ngày lễ đã công bố, thông tin Can Chi / Tiết khí / 12 Giờ Hoàng đạo-Hắc đạo (`13` segments theo `H1` khi `verified`, hoặc trạng thái `unavailable` an toàn theo `ADR-016`), sao chép liên kết canonical, và chuyển sang ngày trước/sau/bất kỳ/lịch tháng. |
| **Route Canonical (`S12`)** | `/lich-ngay/YYYY-MM-DD` (đúng 10 ký tự `^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$`, `200 OK`) · `<link rel="canonical" href="https://<SITE_URL>/lich-ngay/YYYY-MM-DD" />`. |
| **Biến thể & Xử lý lỗi (`S11`, `S12`)** | • `/lich-ngay/YYYY-MM-DD/` → **`308 Permanent Redirect`** tới `/lich-ngay/YYYY-MM-DD`.<br>• `/lich-ngay` (thiếu slug) → **`307 Temporary Redirect`** tới `/`.<br>• Thiếu zero-pad (`/lich-ngay/2026-2-5`) hoặc ngày vô nghĩa (`2026-02-31`, `1900-02-29`, `2100-02-29`, `abc`) → **`404 Not Found`** (`SCR-07 Invalid Date`, `noindex, nofollow`, **không** tự đổi sang ngày khác).<br>• Ngày hợp lệ nhưng ngoài `[minSolarYear..maxSolarYear]` (`1850-01-01`, `2200-01-01`) → **`404 Not Found`** (`SCR-07 Out-of-Range`, `D-S12-01`, `noindex, nofollow`).<br>• Lỗi `DATA_UNAVAILABLE` → **`503`** (`SCR-07 Fallback`, `Cache-Control: no-store`). |
| **Chính sách Index SEO (`S12` §5.2)** | **Chọn lọc (`D-S12-04`):** `index, follow` chỉ cho các ngày lễ / Tết / mốc tiêu biểu thuộc `Tầng 3` trong `[currentYear - 1 .. currentYear + 1] ∩ verifiedSolarRange`; các ngày hợp lệ khác trả `200 OK` SSR + `canonical` chuẩn nhưng gắn `<meta name="robots" content="noindex, follow" />` (Staging luôn `noindex, nofollow`). |
| **Render & Cache (`S13` §4.2)** | **On-demand SSR + Versioned Cache** theo `(date, rulesVersion)` (không prebuild `73.000+` ngày ở build time). Gọi đúng **1 lần** `CalendarService.getDayView(date)`. Tách `isToday` khỏi entry cache dữ liệu để không stale qua nửa đêm VN. Trang ngày cố định **không** tự nhảy sang ngày mới khi qua `00:00:00 Asia/Ho_Chi_Minh` (`AC-02.5`). |
| **JSON-LD (`S12` §6.2)** | `BreadcrumbList` khớp 100% mảng breadcrumb hiển thị trên UI (`Trang chủ` › `Lịch năm YYYY` › `Tháng M` › `Ngày DD/MM/YYYY`). Không tạo `Event` schema giả hay `AggregateRating`. |
| **Liên kết AC gốc** | `AC-02` (đầu/cuối tháng, năm nhuận dương, tháng nhuận âm, disabled ở biên range, `FR-07` `unavailable`, `404` URL sai, cố định qua nửa đêm), `AC-07` (`rulesVersion` + `UTC+7` + disclaimer), `FR-12` (Light Mode), `NFR-06`, `NFR-07`, `TC-002`, `TC-003`, `TC-012`, `TC-013`, `TC-017`. |

---

## 2. Wireframe, High-Fidelity Layout & Hiệu chỉnh Từ Mockup AI

### 2.1 Wireframe Cấu trúc Đọc & Bố cục Desktop vs Mobile

> **Quy ước `<h1>` (`SCR-00-shell.md` §5.1):** `SCR-02` có đúng **1 thẻ `<h1>`** đặt tại đầu vùng nội dung (hoặc tiêu đề chính trong `DayHero`): `"Lịch ngày {DD}/{MM}/{YYYY} — {weekdayVi}"` (hiển thị rõ hoặc `.lv-sr-only` trước lưới 2 cột tùy phương án card lịch xé; các tiêu đề card `Thông tin ngày`, `Sự kiện & Ngày lễ`, `Giờ hoàng đạo (tham khảo)` dùng `<h2>`; nhóm con dùng `<h3>`). Xem chi tiết §6.1.

#### A. Desktop (`>= 1024px`, tham chiếu `1440px`) — Bố cục 2 cột

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Header SCR-00] BrandLogo (/) | Hôm nay | Lịch tháng | Lịch năm | Đổi | Lễ   │
│                 (activeNav = "none" — KHÔNG gạch chân "Hôm nay" ở SCR-02!)   │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Breadcrumb] Trang chủ (/) › Lịch năm YYYY › Tháng M (day=DD) › Ngày DD/MM/Y │
├──────────────────────────────────────────────────────────────────────────────┤
│ <main id="main-content">                                                     │
│   <DateNavigator mode="day" />                                               │
│   [‹ Ngày trước] | [📅 DD/MM/YYYY ▼] | [📅 Hôm nay] | [Ngày sau ›]           │
│                                                                              │
│   Grid 2 cột (Desktop >= 1024px: minmax(0, 1fr) minmax(0, 1fr), gap: 24px)   │
│   ┌─────────────────────────────────┐  ┌──────────────────────────────────┐  │
│   │ CỘT TRÁI: DayHero (detail)      │  │ CỘT PHẢI: Thông tin ngày (InfoCard)│
│   │ [Badge "Hôm nay" nếu isToday]   │  │ <h2>Thông tin ngày</h2>          │  │
│   │                                 │  │ Can Chi năm   | {val / Chưa x.minh}│  │
│   │        SỐ NGÀY DƯƠNG LỚN        │  │ Can Chi tháng | {val / Chưa x.minh}│  │
│   │          (tabular-nums)         │  │ Can Chi ngày  | {val / Chưa x.minh}│  │
│   │           Thứ ...               │  │ Tiết khí      | {val / Chưa x.minh}│  │
│   │        Tháng M năm YYYY         │  │   (kèm giờ giao tiết +07:00 nếu có)│  │
│   │ ─────────────────────────────── │  │ ──────────────────────────────── │  │
│   │  Khối Âm lịch (`DATA-CORE`):    │  │ [i] Phương pháp & nguồn ->       │  │
│   │  Âm lịch: Ngày {lDay} tháng     │  │     (/gioi-thieu#nguon-du-lieu)  │  │
│   │  {lMonth}{ nhuận?} năm {lYear}  │  │ [Tham khảo văn hóa · #van-hoa]   │  │
│   │  [Badge "Tháng nhuận" nếu true] │  └──────────────────────────────────┘  │
│   │  [Danh sách HolidayOccurrence   │                                        │
│   │   hoặc câu trung lập không lễ]  │                                        │
│   │  [Sao chép liên kết] [Xem lịch  │                                        │
│   │   tháng ->]                     │                                        │
│   └─────────────────────────────────┘                                        │
│                                                                              │
│   Khối Ngang Đầy đủ (`HourTable` — `FR-07` `H1` 13 segments):                │
│   ┌────────────────────────────────────────────────────────────────────────┐ │
│   │ <h2>Giờ hoàng đạo (tham khảo)</h2>       Nguồn: Quan niệm dân gian     │ │
│   │ [i] Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian,   │ │
│   │     chỉ mang tính tham khảo.                                           │ │
│   │ ┌─ Khi status === "verified": Bảng 13 segments [0..1440) phút ───────┐ │ │
│   │ │ Khoảng giờ    | Giờ | Vai trò / Ghi chú        | Trạng thái (chữ)  │ │ │
│   │ │ 00:00 – 01:00 | Tý  | Tý đầu ngày (sau 00:00)  | Giờ Hoàng đạo/... │ │ │
│   │ │ 01:00 – 03:00 | Sửu | ...                      | ...               │ │ │
│   │ │ ...           | ... | ...                      | ...               │ │ │
│   │ │ 23:00 – 24:00 | Tý  | Tý cuối ngày (nối hôm sau)| Giờ Hoàng đạo/...│ │ │
│   │ └────────────────────────────────────────────────────────────────────┘ │ │
│   │ └─ Khi status === "unavailable": Thẻ trung lập đang xác minh + link ─┘ │ │
│   └────────────────────────────────────────────────────────────────────────┘ │
│   [SourceNote: rulesVersion · verifiedSolarRange · /gioi-thieu#van-hoa]      │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Footer SCR-00] BrandLogo | Giới thiệu · Phương pháp & nguồn · Chính sách ·  │
│                 Báo lỗi dữ liệu | rulesVersion · verifiedSolarRange          │
└──────────────────────────────────────────────────────────────────────────────┘
```

#### B. Mobile Web (`360px`–`1023px`, tham chiếu `390px`) — Bố cục 1 cột

```text
┌────────────────────────────────────────┐
│ [Header Mobile SCR-00] Lịch Việt  [☰]  │
├────────────────────────────────────────┤
│ [Breadcrumb] Trang chủ › Lịch năm ...  │
├────────────────────────────────────────┤
│ <main id="main-content">               │
│   1. DateNavigator (mode="day")        │
│      Hàng 1: [‹] [DD/MM/YYYY ▼] [›]    │
│      Hàng 2 (360px) / cùng hàng (390+):│
│      [Hôm nay]                         │
│   2. DayHero (detail)                  │
│      [Badge "Hôm nay" nếu isToday]     │
│      Số ngày lớn (56px) · Thứ · Tháng  │
│      [Ngày lễ / thông báo trung lập]   │
│      Âm lịch đầy đủ (+ Badge nhuận)    │
│      [Sao chép liên kết]               │
│      [Xem lịch tháng ->]               │
│   3. InfoCard: Thông tin ngày          │
│      Can Chi năm / tháng / ngày        │
│      Tiết khí                          │
│      [Phương pháp & nguồn ->]          │
│   4. HourTable: Giờ hoàng đạo          │
│      (verified: 13 segments + nhãn chữ;│
│       unavailable: thẻ đang xác minh)  │
│      Banner disclaimer dân gian        │
│   5. SourceNote                        │
├────────────────────────────────────────┤
│ [Footer SCR-00 ĐẦY ĐỦ]                 │
│ BrandLogo + 4 link thật (flex-wrap)    │
│ Disclaimer + rulesVersion + range      │
└────────────────────────────────────────┘
```

### 2.2 Bảng Hiệu chỉnh Bắt buộc Từ Mockup AI (`TASK/U05` §6)

Hai ảnh `scr-02-day-desktop.jpg` và `scr-02-day-mobile.jpg` là **tài liệu tham chiếu bố cục và phong cách đã duyệt**, nhưng khi đặc tả và lập trình (`U12`, `W07`) bắt buộc áp dụng **8 hiệu chỉnh sau**:

| STT | Điểm sai lệch trên Mockup AI | Quy chuẩn Chuẩn hóa cho `SCR-02` |
|---|---|---|
| 1 | Trên `scr-02-day-desktop.jpg`, mục **`Hôm nay`** trên Header bị gạch chân đỏ như đang active (`aria-current="page"`). | **Sửa lỗi Active Nav (`TASK/U05` §6.7):** Trên `/lich-ngay/YYYY-MM-DD`, `activeNav = "none"`. Không đánh dấu mục `Hôm nay` ở Header là active khi đang xem màn hình Lịch ngày cố định (chỉ trang `/` mới đánh dấu `Hôm nay`). |
| 2 | Breadcrumb trong cả 2 ảnh chỉ ghi ngắn `Trang chủ / Lịch ngày`. | **Đồng bộ Breadcrumb & JSON-LD (`02-ui-ux-design.md` §3.3, `S12` §6.2):** Hiển thị đầy đủ 4 cấp: `Trang chủ` (`/`) › `Lịch năm {YYYY}` (`/lich-nam/{YYYY}`) › `Tháng {M}` (`/lich-thang/{YYYY}/{MM}?day={DD}`) › `Ngày {DD}/{MM}/{YYYY}` (`aria-current="page"`, không phải link), trùng khớp 100% với `BreadcrumbList`. |
| 3 | Trên `DayHero` của 2 ảnh mockup mới có nút `[Sao chép liên kết]`, thiếu CTA trực tiếp `[Xem lịch tháng]`. | **Bổ sung CTA `[Xem lịch tháng]`** (`Soft` / `Secondary`, `<Link href="/lich-thang/{YYYY}/{MM}?day={DD}">`, `min-height: 44px`) ngay cạnh `[Sao chép liên kết]` theo `components.md` §3.4 & `UX-F02`. |
| 4 | Trên `scr-02-day-mobile.jpg`, `Footer` bị thiếu `BrandLogo`, thiếu disclaimer và thiếu metadata `rulesVersion` / `verifiedSolarRange`. | **Kế thừa nguyên vẹn Footer `U03` ([SCR-00-shell.md §3.5](./SCR-00-shell.md#35-footer-scr-00)):** Đủ `BrandLogo`, đủ **4 link thật** (`/gioi-thieu`, `/gioi-thieu#nguon-du-lieu`, `/chinh-sach`, `/gioi-thieu#lien-he`), disclaimer văn hóa và `rulesVersion` + phạm vi năm trên cả Desktop & Mobile (`flex-wrap: wrap`, 0 tràn ngang ở `360px`). |
| 5 | Ảnh mockup hiển thị nhãn `"Minh họa"`, ngày mẫu `25/12/2026`, `Giáng sinh · Sự kiện` và dòng trống `"Âm lịch – Ngày ... tháng ..."`. | Nhãn `"Minh họa"` **chỉ dùng trong tài liệu thiết kế / prototype `U12`**. Trên ứng dụng thật (`W07`), **cấm hardcode** ngày mẫu; toàn bộ dữ liệu đọc 100% từ `DayViewDto` & `CalendarMetaDto`. Nếu `holidays` rỗng, hiển thị câu trung lập *"Không có ngày lễ trong danh sách đã công bố."* |
| 6 | Ảnh `scr-02-day-mobile.jpg` hiển thị họa tiết mây `AST-MOTIF-01` hai bên số `25`. | Họa tiết `AST-MOTIF-01` (`opacity <= 0.15`, `aria-hidden="true"`) **chỉ hiển thị trên Desktop (`>= 1024px`)**; **ẩn trên `< 768px` (`360px`/`390px`)** để bảo đảm khoảng thở cho số ngày, badge và chữ tiếng Việt. |
| 7 | Bảng giờ trên ảnh mockup minh họa trạng thái `"Chưa xác minh"` bằng cách vẽ 13 dòng trống với chữ xám nhạt (và mobile có chú thích `— = Chưa xác minh`). | **Tuân thủ `ADR-016` & `components.md` §3.5:** Khi `auspiciousHours.status === "unavailable"`, không vẽ dữ liệu giả hay nhãn tốt/xấu; hiển thị **trạng thái `unavailable` rõ ràng** (thẻ trung lập *"Thông tin giờ hoàng đạo/hắc đạo đang được xác minh."* kèm link `/gioi-thieu#van-hoa`) hoặc giữ bảng 13 khung giờ dân dụng kèm nhãn `"Chưa xác minh"` đạt contrast `>= 4.5:1` (`#5F625B`). Khi `status === "verified"`, hiển thị đủ **13 segments** (`00:00–01:00` Tý `after-midnight` .. `23:00–24:00` Tý `before-midnight`) với nhãn **bằng chữ** (`"Giờ Hoàng đạo"` vs `"Giờ Hắc đạo"`), không chỉ dựa vào màu. |
| 8 | Trên Mobile `360px`, thanh `DateNavigator` 4 nút (`‹`, `DD/MM/YYYY ▼`, `›`, `Hôm nay`) trên cùng 1 hàng sẽ làm các nút bị hẹp dưới `44px`. | Tại `360px` (`xs`), `DateNavigator` xếp 2 hàng sạch theo `SCR-00` §2.2: Hàng 1 gồm `[‹]` (`44×44px`) + `DatePicker` (`flex: 1; min-width: 0`) + `[›]` (`44×44px`); Hàng 2 gồm nút `[Hôm nay]` (`min-height: 44px`). Từ `>= 420px` (hoặc `768px`+) có thể giữ 1 hàng nếu mọi nút vẫn `>= 44px`. |

### 2.3 Ma trận Responsive tại 5 Mốc Kiểm thử (`360`, `390`, `768`, `1024`, `1440px`)

| Mốc Viewport | Bố cục & Container | `DateNavigator` & `DayHero` (`detail`) | `InfoCard` (Can Chi & Tiết khí) | `HourTable` (`13` segments) & `Footer` | Bảo vệ Tràn ngang (`NFR-07`) |
|---|---|---|---|---|---|
| **`360px`** (`xs`) | 1 cột dọc, padding ngang `12px`, `gap: 16px` | `DateNavigator` 2 hàng (`‹` + picker + `›` / `Hôm nay`); số ngày `56px`; ẩn `AST-MOTIF-01`; `[Sao chép liên kết]` & `[Xem lịch tháng]` xếp dọc full-width `height: 44px`. | Danh sách 2 cột key–value (`minmax(115px, auto) 1fr`) hoặc wrap gọn; chữ `>= 14px`. | Bảng 3 cột (`Khoảng giờ`, `Giờ`, `Trạng thái`) `table-layout: fixed` hoặc flex-row; chữ `>= 13px` (`tabular-nums`), không cần scroll ngang bảng; Footer `U03` wrap 2 hàng. | `min-width: 0` mọi flex/grid item; 0 thanh cuộn ngang (`scrollWidth <= clientWidth`). |
| **`390px`** (`xs`, Mobile ref) | 1 cột dọc, padding ngang `16px`, `gap: 16px` | Khớp `scr-02-day-mobile.jpg` (cộng hiệu chỉnh ẩn motif & bổ sung `[Xem lịch tháng]`): Hero nằm gọn phía trên, đọc ngay ngày dương/âm/lễ. | Card `Thông tin ngày` đầy đủ 4 dòng Can Chi/Tiết khí + link `Phương pháp & nguồn`. | Bảng 13 dòng (khi `verified`) hoặc thẻ `unavailable` + banner disclaimer đầy đủ; Footer `U03` đủ 4 link + logo + metadata. | Toàn bộ nút chạm `>= 44×44px`. |
| **`768px`** (`md`, Tablet) | 1 cột tối ưu đọc (`max-width: 720px` căn giữa, hoặc 2 cột gọn cho Hero + InfoCard), padding `24px`, `gap: 20px` | `DateNavigator` nằm gọn **1 hàng ngang** (`Ngày trước` · `DD/MM/YYYY ▼` · `Hôm nay` · `Ngày sau`); số ngày `64px–72px`; 2 nút CTA nằm cạnh nhau. | Card `Thông tin ngày` thoáng, có thêm mô tả `startedOn` / `transitionAt` (`+07:00`) nếu `verified`. | Bảng `HourTable` 4 cột (`Khoảng giờ`, `Giờ`, `Liên kết qua nửa đêm`, `Trạng thái`); Header vẫn dùng Mobile Top Bar + Drawer (`< 1024px`). | Kiểm tra Breadcrumb 4 cấp `flex-wrap: wrap` không đè nút. |
| **`1024px`** (`lg`, Desktop nhỏ) | **2 cột** trên (`minmax(0, 1fr) minmax(0, 1fr)`, `gap: 20px`) + `HourTable` full-width bên dưới, padding `24px` | Desktop Header 5 mục (`activeNav = "none"`); `DayHero` cột trái số ngày `72px–80px`; `DateNavigator` 1 hàng ngang chuẩn. | `InfoCard` cột phải cao cân đối với `DayHero`. | `HourTable` ngang 100% container; `SourceNote` & Footer `U03` 1 hàng ngang. | `DayHero` 2 nút CTA tự wrap nếu hẹp ở `1024px`. |
| **`1440px`** (`xl`, Desktop ref) | Container `--lv-container-max: 1240px`, 2 cột `gap: 24px`, padding `32px` | Khớp `scr-02-day-desktop.jpg` (cộng sửa active nav, breadcrumb 4 cấp, thêm CTA tháng): `DayHero` trái (motif `AST-MOTIF-01` `opacity <= 0.15`), `InfoCard` phải. | Bố cục thoáng 2 cột, badge phân biệt rõ `verified` vs `unavailable`. | `HourTable` full-width `13` segments rõ ràng, banner disclaimer phía trên bảng, Footer `U03` đầy đủ. | Căn giữa `1240px`, khoảng thở đọc tối ưu. |

---

## 3. Đặc tả Chi tiết Từng Khối UI & Component Mapping (`U03`)

### 3.1 `AppShell` (`SCR-00`) trên Trang Lịch ngày `/lich-ngay/YYYY-MM-DD`
- **`activeNav = "none"`:** Khác với `/` (`SCR-01`), trang chi tiết một ngày cố định không tô active mục `Hôm nay` trên Header (ngay cả khi người dùng mở đúng URL ngày hôm nay `/lich-ngay/{todayIso}`, menu `Hôm nay` trỏ về `/` nên không gán `aria-current="page"` cho `/lich-ngay/...`).
- **`Breadcrumb` (4 cấp đồng bộ `BreadcrumbList` JSON-LD `S12` §6.2):**
  1. `Trang chủ` → `/`
  2. `Lịch năm {solar.year}` → `/lich-nam/{solar.year}`
  3. `Tháng {solar.month}` → `/lich-thang/{solar.year}/{MM}?day={DD}` *(giữ ngữ cảnh ngày đang xem khi quay về lưới tháng)*
  4. `Ngày {DD}/{MM}/{YYYY}` → *(text `<span>`, `aria-current="page"`, không link)*
- **`Footer`:** Kế thừa **100%** `Footer` từ [SCR-00-shell.md §3.5](./SCR-00-shell.md#35-footer-scr-00) trên cả Desktop và Mobile.

### 3.2 Thanh Điều hướng Ngày: `DateNavigator` (`mode="day"`)
- Vị trí: Ngay dưới `Breadcrumb`, đầu `<main id="main-content">`.
- Thành phần & Trạng thái:
  1. **Nút `Ngày trước`** (`aria-label="Ngày trước"`):
     - Khi `navigation.prevDate !== null`: render `<Link href="/lich-ngay/{prevIso}">` (`44px` min-height).
     - Khi `navigation.prevDate === null` (tại `{minSolarYear}-01-01`, `AC-02.2`): render `<button type="button" disabled aria-disabled="true">` nền `#EFECE6`, chữ `#767972`, title/mô tả biên phạm vi; **không** render `<a href="#">`.
  2. **Nút `DatePicker`** (`aria-haspopup="dialog"`, `aria-expanded`):
     - Hiển thị `{DD}/{MM}/{YYYY}` (Desktop có thể kèm `{weekdayVi}, {DD}/{MM}/{YYYY}` nếu đủ chỗ) + icon lịch `20px`.
     - Mở dialog chọn `Ngày` (`1..daysInSolarMonth`), `Tháng` (`1..12`), `Năm` (`minSolarYear..maxSolarYear`). Khi chọn hợp lệ → điều hướng `router.push("/lich-ngay/YYYY-MM-DD")`. Nếu user nhập ngày không tồn tại (vd `31/02`) → báo lỗi inline trong popover, không tự đổi ngày.
  3. **Nút `Hôm nay`** (`<Link href="/">`, `min-height: 44px`):
     - Luôn hoạt động để nhảy nhanh về trang chủ `/` (Hôm nay theo `Asia/Ho_Chi_Minh`). Khi `dayInfo.isToday === true`, vẫn giữ link về `/` hoặc hiển thị trạng thái nhẹ *"Đang xem Hôm nay"*.
  4. **Nút `Ngày sau`** (`aria-label="Ngày sau"`):
     - Khi `navigation.nextDate !== null`: render `<Link href="/lich-ngay/{nextIso}">`.
     - Khi `navigation.nextDate === null` (tại `{maxSolarYear}-12-31`, `AC-02.2`): render `<button type="button" disabled aria-disabled="true">`.

### 3.3 Cột Trái: `DayHero` (`variant="detail"`)
1. **Dòng ngữ cảnh trên:**
   - Khi `dayInfo.isToday === true`: hiển thị `Badge` **`Hôm nay`** (`#A52B33` trên `#F9E9E8`).
   - Khi `dayInfo.isToday === false`: không hiện badge `Hôm nay` (có thể hiện ngày ISO hoặc để khoảng sạch cho số ngày lớn).
   - *Lưu ý:* Badge `"Minh họa"` chỉ dùng trong mockup/prototype `U12`, cấm có mặt trên production (`W07`).
2. **Khối ngày dương lớn (`DATA-CORE`):**
   - Số ngày dương `dayInfo.solar.day` (`--lv-type-display-date`: `80px` Desktop / `56px` Mobile, `tabular-nums`, màu `#A52B33`).
   - Thứ tiếng Việt (`getWeekdayVi(dayInfo.weekday)`: `Thứ Hai`..`Chủ nhật`, riêng `Chủ nhật` dùng `--lv-color-weekend` `#8A3438`), cỡ chữ `24px–28px` Bold.
   - Tháng & Năm dương: `Tháng {solar.month} năm {solar.year}`.
3. **Khối ngày âm lịch đầy đủ (`DATA-CORE`):**
   - Nhãn `"Âm lịch"` + kết quả chuẩn từ `formatLunarDateVi(dayInfo.lunar)`: `"Ngày {lDay} tháng {lMonth}{ nhuận?} năm {lYear}"`.
   - Nếu `dayInfo.lunar.isLeapMonth === true`: hiển thị thêm `Badge` **`Tháng nhuận`** (`#7B5822` trên `#F7F0E2`, viền `1px solid #E6D6B8`) — **tuyệt đối không dùng `month = 13`**.
4. **Khối Sự kiện & Ngày lễ trong ngày (`DATA-REF` — `dayInfo.holidays[]`):**
   - Nếu `dayInfo.holidays.length > 0`: liệt kê từng `HolidayOccurrence` kèm badge phân loại trung thực (`AC-06`, `S05`, `TASK/U05` §6.5):
     - `category === "public-holiday"` + `isOfficialDayOff === true`: Badge **`Ngày nghỉ lễ chính thức`** (`#A52B33` trên `#F9E9E8`) + `announcementRef` (nếu có) + `appliesTo` (`"Áp dụng toàn quốc"` / `"Cán bộ, công chức"` nếu có).
     - `category === "public-holiday"` + `isOfficialDayOff === false`: Badge **`Ngày lễ`** (`#A52B33` trên `#F9E9E8`), nếu là `annotate-swap` hiển thị thêm badge **`Làm việc bù / Hoán đổi`** kèm `shortNote` & `announcementRef` (không nhầm là ngày nghỉ).
     - `category === "commemoration"`: Badge **`Ngày kỷ niệm`** (`#5F625B` trên `#F4EFE7`).
     - `category === "tradition"` + `significance === "monthly-observance"` (Mùng 1 / Rằm): Badge **`Mùng 1 / Rằm`** (`#7B5822` trên `#F7F0E2`).
     - `category === "tradition"` khác: Badge **`Truyền thống`** (`#7B5822` trên `#F7F0E2`).
     - Kèm `shortNote` (nếu có) và ghi rõ `isLeapMonthOccurrence` nếu sự kiện rơi vào tháng nhuận.
   - Nếu `dayInfo.holidays.length === 0`: hiển thị dòng trung lập *"Không có ngày lễ trong danh sách đã công bố."* (`MASTER_DESIGN.md` §12).
5. **Cụm hành động (`CTA` — tối thiểu `44×44px`):**
   - **`Sao chép liên kết`** (`Button variant="secondary"`): Copy `https://<SITE_URL>/lich-ngay/{YYYY-MM-DD}` (`canonicalUrl`, không query `utm_*`).
     - Thành công: thông báo `aria-live="polite"`: `"Đã sao chép."`.
     - Lỗi / không hỗ trợ Clipboard API (`MASTER_DESIGN.md` §13): hiển thị `"Không thể sao chép tự động. Bạn có thể sao chép liên kết."` + ô `<input type="text" readOnly value={canonicalUrl} />` auto-select để người dùng copy thủ công.
   - **`Xem lịch tháng →`** (`Button variant="soft-ghost"`, `<Link href="/lich-thang/{YYYY}/{MM}?day={DD}">`): Mở đúng lưới tháng chứa ngày đang xem và highlight sẵn ngày `DD`.

### 3.4 Cột Phải: `InfoCard` — `Thông tin ngày` (`Can Chi` & `Tiết khí` — `FR-07`)

> **Phân tách độc lập (`ADR-016`):** Trạng thái của `dayInfo.canChi` và `dayInfo.solarTerm` được kiểm tra **độc lập**. Nếu một trong hai (hoặc cả hai) có `status === "unavailable"`, không làm hỏng dữ liệu lõi và không tự điền giá trị mặc định giả.

| Trường hiển thị | Khi `status === "verified"` (`DATA-CULT`) | Khi `status === "unavailable"` (Mặc định trước `C07`–`C08`) |
|---|---|---|
| **Can Chi năm** | `canChi.value.year` (kèm chú thích quy ước `Hệ A` theo `conventionId`) | `"Chưa xác minh"` (hoặc thẻ trung lập *"Thông tin Can Chi đang được xác minh."*) |
| **Can Chi tháng** | `canChi.value.month` (nếu `lunar.isLeapMonth === true`, giữ nguyên Can Chi tháng chính theo `S04` §2.4 và không bịa nhãn mới) | `"Chưa xác minh"` |
| **Can Chi ngày** | `canChi.value.day` (đổi tại `00:00:00 UTC+7`) | `"Chưa xác minh"` |
| **Tiết khí** | • Nếu `solarTerm.value.isTransitionDay === true`: **`Bắt đầu tiết {name} lúc {HH:mm} (giờ VN)`** (từ `transitionAt` `+07:00`) + dòng phụ `"Trước {HH:mm}: {previousTermName}"` (nếu có).<br>• Nếu `isTransitionDay === false`: **`Tiết khí hiện tại: {name}`** (kèm `"Bắt đầu từ {DD/MM/YYYY}"` nếu có `startedOn`). | `"Chưa xác minh"` (hoặc *"Thông tin tiết khí đang được xác minh."*) |
| **Chân thẻ (`Footer` của `InfoCard`)** | Hiển thị nhãn `"Tham khảo"` + `sourceIds` + link **`Phương pháp & nguồn →`** (`/gioi-thieu#nguon-du-lieu` & `/gioi-thieu#van-hoa`). | Hiển thị link **`Phương pháp & nguồn →`** (`/gioi-thieu#van-hoa`) giải thích lý do và tiến độ kiểm chứng. |

### 3.5 Khối Ngang Đầy đủ: `HourTable` — `Giờ hoàng đạo (tham khảo)` (`FR-07` + `H1` `13` Segments)

1. **Tiêu đề & Disclaimer Bắt buộc (`ADR-016`, `MASTER_DESIGN.md` §3 `FR-07`):**
   - Tiêu đề `<h2>`: `Giờ hoàng đạo (tham khảo)` · Nguồn tóm tắt bên phải: `Theo quan niệm dân gian (tham khảo)`.
   - Banner thông tin (`#EAF3FC` hoặc `#F4EFE7` viền `#E1DBD0`) luôn hiển thị nguyên văn:
     > *"Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo."*
2. **Hiển thị theo trạng thái `dayInfo.auspiciousHours.status`:**
   - **Trường hợp A — `status === "unavailable"` (mặc định trước `C09` & Gate `G02`):**
     - **Tuyệt đối không** phân loại bất kỳ khung giờ nào là Hoàng đạo hay Hắc đạo, và **không** xuất giá trị tốt/xấu giả (`components.md` §3.5, `TASK/U05` §6.6).
     - Hiển thị thẻ trạng thái trung lập (`#F4EFE7`, viền `1px solid #E1DBD0`): *"Bảng 12 giờ hoàng đạo/hắc đạo cho ngày này hiện đang ở trạng thái chưa xác minh (chỉ công bố sau khi đối chiếu nguồn và kiểm thử độc lập)."* kèm liên kết **`Xem tiêu chuẩn kiểm chứng →`** (`/gioi-thieu#van-hoa`). *(Ghi chú: trong 2 ảnh mockup `scr-02-day-desktop.jpg` và `scr-02-day-mobile.jpg`, bảng 13 dòng chỉ dùng để minh họa trực quan bố cục 13 segment Tý `00:00–01:00` .. Tý `23:00–24:00` với toàn bộ cột Trạng thái là `"Chưa xác minh"`).*
   - **Trường hợp B — `status === "verified"` (sau khi pass `C09` & được duyệt):**
     - Render bảng ngữ nghĩa `<table>` (`<caption>` ẩn `.lv-sr-only`, `<th scope="col">`) với đủ **13 segments** phủ kín `[0, 1440)` phút theo quy ước **`H1 Civil-day Lookup`** (`S04` §4.3–§4.4):
       - Hàng 1 (`segmentRole: "after-midnight"`, `hourGroupKey: "ty"`): `00:00 – 01:00` | `Tý (đầu ngày)` | nhãn chữ **`Giờ Hoàng đạo`** (`#24664C` trên `#EAF4EF`, kèm icon check) hoặc **`Giờ Hắc đạo`** (`#5F625B` trên `#F4EFE7`, kèm icon trung tính).
       - Hàng 2..12 (`segmentRole: "full"`): `01:00 – 03:00` (`Sửu`) .. `21:00 – 23:00` (`Hợi`).
       - Hàng 13 (`segmentRole: "before-midnight"`, `hourGroupKey: "ty"`): `23:00 – 24:00` | `Tý (cuối ngày)` | cùng `type` ngày `D` theo `H1`, kèm chú thích dưới bảng: *"Theo quy ước Lịch ngày dân dụng (H1), giờ Tý được tách làm hai đoạn 00:00–01:00 và 23:00–24:00 và tra theo Địa Chi ngày đang xem."*
     - **Quy tắc WCAG Không chỉ dựa vào màu (`AC 2`, `TASK/U05` §6.6):** Mọi dòng bắt buộc hiển thị **nhãn chữ đầy đủ** (`"Giờ Hoàng đạo"` vs `"Giờ Hắc đạo"`), không dùng dấu chấm màu đơn lẻ thay cho chữ.
     - Chân bảng hiển thị `sourceIds` và link `/gioi-thieu#van-hoa`.

### 3.6 Khối `SourceNote` (Cuối `<main>`)
- Nền `#F4EFE7`, viền `1px solid #E1DBD0`, chữ `#5F625B` (`5.42:1`):
  - Tuyên bố nguồn dữ liệu lõi & dân gian: *"Dữ liệu dương/âm lịch và ngày lễ tính theo múi giờ Asia/Ho_Chi_Minh (UTC+7). Thông tin Can Chi, tiết khí và giờ hoàng đạo thuộc nhóm tham khảo văn hóa."*
  - Metadata: `rulesVersion`, `verifiedSolarRange` (hoặc trạng thái đang kiểm chứng nếu `null`) + link `/gioi-thieu#nguon-du-lieu`.

---

## 4. Data Mapping & Hợp đồng Dữ liệu (`DayViewDto` + `CalendarMetaDto` — `S11`)

> **Ràng buộc (`S13` §4.2):** Server Component của `/lich-ngay/[date]` gọi `WebRouteParser.parseDaySlug(params.date)`, sau đó gọi đúng **1 lần** `CalendarService.getDayView(solarDate)` + `CalendarService.getMeta()` (của `AppShell`). **Cấm** gọi `new Date()` ở Client Component để tính `isToday` hoặc âm lịch.

| Thành phần UI trên `SCR-02` | Trường DTO Nguồn (`interfaces.md` §2.1, §3.2) | Lớp Dữ liệu (`S07`) | Quy tắc Hiển thị & Kiểm soát Biên |
|---|---|---|---|
| **Badge `Hôm nay` (khi trùng ngày)** | `DayViewDto.dayInfo.isToday` | `ClockAdapter` (`UTC+7`) | `true` → hiện badge `Hôm nay`; `false` → ẩn badge. Không cached cứng theo ngày (`S13` §6.2). |
| **Ngày dương lớn, Thứ, Tháng/Năm** | `DayViewDto.dayInfo.solar` (`day`, `month`, `year`) & `dayInfo.weekday` | `DATA-CORE` | `tabular-nums`, weekday `1..7` map sang `Thứ Hai`..`Chủ nhật`. |
| **Ngày âm lịch & Tháng nhuận** | `DayViewDto.dayInfo.lunar` (`day`, `month`, `year`, `isLeapMonth`) | `DATA-CORE` | Format qua `formatLunarDateVi()`. Khi `isLeapMonth === true` bắt buộc ghi `"nhuận"` và hiện `Badge` `Tháng nhuận`. Cấm `month = 13`. |
| **Ngày lễ / sự kiện trong ngày** | `DayViewDto.dayInfo.holidays[]` (`HolidayOccurrence[]`) | `DATA-REF` | Dùng `title`, `category`, `significance`, `isOfficialDayOff`, `appliesTo`, `announcementRef`, `shortNote`, `isLeapMonthOccurrence`, `sourceIds`. Rỗng `[]` → hiện câu trung lập. |
| **Nút `Ngày trước` / `Ngày sau`** | `DayViewDto.navigation.prevDate` & `nextDate` | `DATA-CORE` (`addSolarDays`) | `null` tại `minSolarYear-01-01` / `maxSolarYear-12-31` → `disabled` (`aria-disabled="true"`). |
| **Link `Xem lịch tháng`** | `DayViewDto.navigation.monthPath` + `dayInfo.solar.day` | `DATA-CORE` | Ghép `/lich-thang/{YYYY}/{MM}?day={DD}` (`MM`, `DD` zero-padded 2 chữ số). |
| **DatePicker giới hạn biên** | `CalendarMetaDto.supportedSolarRange` (`minSolarYear`, `maxSolarYear`) | `DATA-REF` | Chỉ cho chọn trong `[minSolarYear .. maxSolarYear]`, kiểm tra số ngày Gregorian của tháng. |
| **Can Chi Năm / Tháng / Ngày** | `DayViewDto.dayInfo.canChi` (`CulturalInfo<CanChi>`) | `DATA-CULT` (`FR-07`) | Đọc độc lập `status` (`verified` vs `unavailable`). Khi `verified` hiển thị `value.{year, month, day}`, `conventionId`, `sourceIds`. |
| **Tiết khí** | `DayViewDto.dayInfo.solarTerm` (`CulturalInfo<SolarTermInfo>`) | `DATA-CULT` (`FR-07`) | Đọc độc lập `status`. Khi `verified` hiển thị `name`, `isTransitionDay`, `transitionAt` (`+07:00`), `previousTermName`, `startedOn`, `sourceIds`. |
| **Bảng 12 Giờ (13 segments)** | `DayViewDto.dayInfo.auspiciousHours` (`CulturalInfo<HourRange[]>`) | `DATA-CULT` (`FR-07`) | Đọc độc lập `status`. Khi `verified` yêu cầu đủ `13` items `[0, 1440)` theo `H1`, hiển thị `label`, `chiName`, `type` (`good`/`other`), `segmentRole`, `sourceIds`. |
| **URL Sao chép liên kết** | Canonical route `/lich-ngay/{YYYY-MM-DD}` + `SITE_URL` | `S12` (`env`) | Tuyệt đối không gắn query `utm_*`; build từ `SITE_URL` + canonical date slug. |
| **Phiên bản & Nguồn tổng thể** | `DayViewDto.dayInfo.rulesVersion`, `CalendarMetaDto.sources`, `verifiedSolarRange` | `DATA-REF` | Đồng bộ một `rulesVersion` duy nhất cho toàn trang ngày. |

---

## 5. Ma trận Trạng thái, Điều hướng & Cố định Qua Nửa đêm (`AC-02`, `S12`, `S13`)

### 5.1 Ma trận Trạng thái UI Đầy đủ của `SCR-02`

| Trạng thái | Điều kiện Kích hoạt | Hiển thị Giao diện & Hành vi Phục hồi |
|---|---|---|
| **`default` (Ngày bình thường)** | SSR `200 OK`, `holidays = []`, ngày trong range | `DayHero` dương/âm rõ ràng, câu *"Không có ngày lễ trong danh sách đã công bố."*, `InfoCard` & `HourTable` theo từng `CulturalInfo.status`. |
| **`is-today`** | `dayInfo.isToday === true` | Hiển thị badge `Hôm nay` trên `DayHero`; nút `[Hôm nay]` trên `DateNavigator` vẫn về `/` (hoặc có chỉ báo đang xem ngày hôm nay). |
| **`with-holidays` / `annotate-swap`** | `dayInfo.holidays.length > 0` | Hiển thị badge phân loại đúng (`Ngày nghỉ lễ chính thức` / `Ngày lễ` / `Ngày kỷ niệm` / `Truyền thống` / `Mùng 1-Rằm` / `Làm việc bù · Hoán đổi`) kèm `announcementRef` nếu có. |
| **`leap-month` (Tháng nhuận âm lịch)** | `dayInfo.lunar.isLeapMonth === true` | Chuỗi âm lịch ghi rõ `"nhuận"` (vd: *"Tháng 11 nhuận"*) + `Badge` vàng đồng `Tháng nhuận` (`#7B5822` trên `#F7F0E2`). |
| **`solar-leap-day` (`29/02`)** | Năm dương nhuận (vd: `2024-02-29`) | Hiển thị `29/02/YYYY` hợp lệ; năm không nhuận (`2025-02-29`, `1900-02-29`, `2100-02-29`) trả `404` `SCR-07` (`INVALID_DATE`). |
| **`cultural-partial-verified` / `all-unavailable`** | Từng thành phần `canChi`, `solarTerm`, `auspiciousHours` độc lập `"verified"` hoặc `"unavailable"` | Phần `verified` hiện đầy đủ kèm `sourceIds` & disclaimer; phần `unavailable` hiển thị trạng thái trung lập đang xác minh + link `/gioi-thieu#van-hoa`. **Dữ liệu dương/âm/lễ cốt lõi luôn giữ nguyên (`AC-02.4`).** |
| **`boundary-prev-disabled` / `boundary-next-disabled`** | `date === "{minSolarYear}-01-01"` hoặc `"{maxSolarYear}-12-31"` | Nút `Ngày trước` (hoặc `Ngày sau`) chuyển sang `<button disabled aria-disabled="true">` (`#EFECE6` / `#767972`), không cho đi ra ngoài phạm vi hỗ trợ (`AC-02.2`). |
| **`copy-success` / `copy-fallback`** | Người dùng bấm `Sao chép liên kết` | Success: `"Đã sao chép."` (`aria-live="polite"`). Clipboard bị chặn: `"Không thể sao chép tự động. Bạn có thể sao chép liên kết."` + input chứa canonical URL sẵn sàng bôi đen copy. |
| **`invalid-date-404` / `invalid-format-404`** | URL `/lich-ngay/2026-02-31`, `/lich-ngay/1900-02-29`, `/lich-ngay/2026-2-5` | Trả **HTTP `404`** tại chính URL đó (`noindex, nofollow`), render `SCR-07` `ErrorState` giải thích ngày không tồn tại trên lịch Gregorian + 3 CTA phục hồi (`Về Hôm nay`, `Lịch tháng hiện tại`, `Đổi ngày âm dương`). **Cấm redirect sang `03/03`.** |
| **`out-of-range-404`** | URL `/lich-ngay/1850-05-01`, `/lich-ngay/2200-01-01` | Trả **HTTP `404`** (`D-S12-01`, `noindex, nofollow`), render `SCR-07 Out-of-Range` nêu rõ `[minSolarYear..maxSolarYear]` + `DatePicker` trong range để chọn lại ngày hợp lệ. |
| **`service-unavailable-503` / `500`** | Lỗi `DATA_UNAVAILABLE` (DB/Snapshot lỗi) hoặc exception server | Trả **HTTP `503`/`500`** (`Cache-Control: no-store`, `noindex`), render `SCR-07` nút `Thử lại` + `Về Hôm nay`, **0 lộ stack trace, 0 ngày âm giả**. |

### 5.2 Quy tắc Cố định Ngày qua Nửa đêm (`AC-02.5`, `S13` §4.2)
- Khác với `SCR-01` (`/`), trang `/lich-ngay/YYYY-MM-DD` biểu diễn **một ngày lịch cố định trên URL**.
- Khi đồng hồ `Asia/Ho_Chi_Minh` bước qua `00:00:00`:
  - Tab đang mở hoặc khi người dùng bấm `F5` / Reload **tuyệt đối không** đổi URL hay nội dung sang ngày hôm nay mới; vẫn giữ nguyên đúng `YYYY-MM-DD` trên URL.
  - Chỉ liên kết `Hôm nay` trên `DateNavigator` và Header luôn đưa người dùng về `/` (ngày hôm nay mới).

---

## 6. Accessibility, Keyboard, Contrast & Non-JS SSR (`NFR-06`, `NFR-07`, `TC-002`, `TC-017`)

1. **Heading Hierarchy (`SCR-00-shell.md` §5.1):**
   - `<h1>`: `"Lịch ngày {DD}/{MM}/{YYYY} — {weekdayVi}"` (đặt trong vùng đầu `<main>` hoặc tiêu đề chính của `DayHero`, đảm bảo chỉ có **1 `<h1>` duy nhất** mỗi trang).
   - `<h2>`: `"Âm lịch & Sự kiện"`, `"Thông tin ngày"`, `"Giờ hoàng đạo (tham khảo)"`.
   - `<h3>`: Nhãn nhóm con bên trong thẻ (khi cần chia nhóm Can Chi / Tiết khí).
2. **Thứ tự Tab & Keyboard Navigation:**
   - `Skip link` → `Header Nav` (hoặc `☰ Menu`) → `Breadcrumb` links → `DateNavigator` (`Ngày trước` → `Chọn ngày` → `Hôm nay` → `Ngày sau`) → `DayHero` CTAs (`Sao chép liên kết` → `Xem lịch tháng`) → `InfoCard` link (`Phương pháp & nguồn`) → `HourTable` link (nếu có) → `SourceNote` link → `Footer` links.
   - `DatePicker` popover hỗ trợ mở bằng `Enter`/`Space`, đóng bằng `Escape` hoặc click ngoài, và **trả focus về nút trigger** (`components.md` §3.2).
   - Focus ring chuẩn: `outline: 2px solid #1268B3; outline-offset: 2px` trên mọi link/button/input.
3. **Vùng chạm & Tương phản WCAG 2.2 AA (`U02`):**
   - Tất cả nút trong `DateNavigator`, `Sao chép liên kết`, `Xem lịch tháng`, link `Breadcrumb` (hoặc padding chạm mobile), link `Phương pháp & nguồn`, link `Footer` đạt **`min-height: 44px`** (`>= 44×44px` cho nút điều hướng vuông).
   - Toàn bộ cặp màu lấy từ [design-system.md §2.3](../design-system.md#23-bảng-kiểm-định-tương-phản-wcag-22-aa-đo-trực-tiếp): chữ chính `#232522` (`15.45:1` trên trắng), chữ phụ `#5F625B` (`6.20:1` trên trắng, `5.42:1` trên `#F4EFE7`), đỏ son `#A52B33` (`7.02:1` trên trắng), vàng đồng chữ `#7B5822` (`5.68:1` trên `#F7F0E2` — **không dùng `#A77C3A` cho chữ nhỏ**), xanh ngọc giờ tốt `#24664C` (`6.07:1` trên `#EAF4EF`).
   - Tôn trọng `@media (prefers-reduced-motion: reduce)`.
4. **SSR Không cần JavaScript (`TC-002`, `TC-017`):**
   - Toàn bộ `Breadcrumb`, `DateNavigator` (link `Ngày trước` / `Ngày sau` / `Hôm nay` bằng `<a href>` thật), `DayHero` (dương/âm/lễ/`Xem lịch tháng`), `InfoCard`, `HourTable` và `Footer` được render đầy đủ trong SSR HTML ban đầu không cần JS client. Chỉ `DatePicker` nâng cao và nút `Sao chép liên kết` cần JS tăng cường tiến bộ (progressive enhancement — URL canonical trên address bar vẫn cho phép người dùng copy trực tiếp nếu tắt JS).

---

## 7. Checklist Tự kiểm tra Acceptance Criteria (`TASK/U05` & `PLAN TASK.md`)

- [x] **AC 1 — Mỗi dữ liệu hiển thị có nguồn contract:** Toàn bộ trường trên `SCR-02` (§4) ánh xạ 1-1 tới `DayViewDto`, `DayInfo`, `CulturalInfo<T>`, `HourRange[]`, `HolidayOccurrence[]`, `DayNavigationLinks` và `CalendarMetaDto` (`S11`), đồng bộ `RouteParser` & cache `S12`/`S13`.
- [x] **AC 2 — Thông tin dân gian tách rõ (`FR-07`, `ADR-016`):** Phân tách rạch ròi dữ liệu lõi (`DATA-CORE`, `DATA-REF`) với `Can Chi` (`Hệ A`), `Tiết khí` (`UTC+7`) và `12 Giờ Hoàng đạo/Hắc đạo` (`H1` `13` segments từ `00:00–01:00` đến `23:00–24:00`); hiển thị nhãn **bằng chữ** khi `verified`, trạng thái trung lập `unavailable` khi chưa xác minh, luôn kèm `sourceIds` và tuyên bố miễn trừ văn hóa dân gian.
- [x] **AC 3 — CTA/keyboard/focus/disabled đúng, desktop/mobile được duyệt:** Có đủ 2 mockup đã duyệt từ Chủ dự án (`scr-02-day-desktop.jpg`, `scr-02-day-mobile.jpg`), bảng 8 hiệu chỉnh từ mockup AI (gồm sửa active nav Header `Hôm nay`, Breadcrumb 4 cấp, CTA `Xem lịch tháng`, kế thừa đầy đủ Footer `U03`), nút biên `disabled` (`aria-disabled="true"`), xử lý `404`/`Out-of-Range`/`503`, `44×44px` touch target và kiểm soát tràn ngang `360`–`1440px`.
- [x] **Tuân thủ Pre-`G02` & Anti-Fake-Data:** Không viết production code trong `apps/web/` hay `packages/calendar-engine/`, không dùng `month = 13`, không hardcode ngày minh họa `25/12/2026`.
