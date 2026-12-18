# Đặc tả Màn hình `SCR-06` — Ngày lễ & Sự kiện (`/ngay-le`, `/ngay-le/YYYY`)

- **Task ID:** `U09` — Thiết kế `SCR-06` Ngày lễ *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Chờ Reviewer Agent kiểm định độc lập; đã nhận phê duyệt định hướng giao diện & 2 ảnh mockup `SCR-06` từ Chủ dự án tại `TASK/U09` §6 ngày `2026-12-18`)*
- **Ràng buộc Giai đoạn Design (Pre-`G02`):** Tài liệu này chỉ đặc tả thiết kế giao diện, hợp đồng dữ liệu, quy tắc phân biệt pháp lý ngày lễ/kỷ niệm/truyền thống/hoán đổi, bộ lọc URL state, accessibility và responsive **trước Design Gate `G02`**. **KHÔNG** tạo production TSX/CSS/DB trong `apps/web/` hay `packages/calendar-engine/`, **KHÔNG** dùng `month = 13` cho tháng nhuận âm lịch, **KHÔNG** suy đoán lịch nghỉ bù/hoán đổi khi thiếu thông báo chính thức, và **KHÔNG** hardcode hay trích xuất dữ liệu minh họa từ ảnh mockup (`01/01/2026`, `TB 12590/TB-BNV`, `17/02/2026`, `03/03/2026`, `08/03/2026`) làm dữ liệu production hoặc fixture kiểm thử.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../../MASTER_DESIGN.md) (v1.2 — `FR-06`, `AC-06`, `FR-12`, §6.2–§6.3, §10–§13, §15.2)
  - [00-product-brief.md](../../00-product-brief.md) (`A01` — `DONE`)
  - [03-calendar-rules.md](../../03-calendar-rules.md) (`S02` — `DONE`) · [holiday-rules.md](../holiday-rules.md) & [ADR-014.md](../../adr/ADR-014.md) (`S05` — `DONE`, `D-S05-01`..`D-S05-04`)
  - [02-ui-ux-design.md](../../02-ui-ux-design.md) & [flows.md](../flows.md) (`U01` — `DONE`, `UX-F07`)
  - [design-system.md](../design-system.md) & [ADR-009.md](../../adr/ADR-009.md) (`U02` — `DONE`)
  - [SCR-00-shell.md](./SCR-00-shell.md) & [components.md](../components.md) (`U03` — `DONE`)
  - [interfaces.md](../interfaces.md) & [calendar-v1.yaml](../../../contracts/openapi/calendar-v1.yaml) (`S11` — `DONE`)
  - [routing-seo.md](../routing-seo.md) (`S12` — `DONE`, `D-S12-01`, `D-S12-03`, `D-S12-04`) · [render-cache.md](../render-cache.md) (`S13` — `DONE`)
  - [assets/manifest.md](../assets/manifest.md) & [mockups/SCR-06/README.md](../mockups/SCR-06/README.md)
- **Ảnh mockup tham chiếu đã duyệt (`TASK/U09` §6):**
  - Desktop (`1440px` ref): [scr-06-holidays-desktop.jpg](../mockups/SCR-06/scr-06-holidays-desktop.jpg) (`1036×747 px`, `117,583 bytes`, `sha256: 4fcfc92244d6a562024184a2569d1263f0bfb271c2720aa6476420d966ba43bf`)
  - Mobile (`390px` ref): [scr-06-holidays-mobile.jpg](../mockups/SCR-06/scr-06-holidays-mobile.jpg) (`525×762 px`, `72,818 bytes`, `sha256: 02bb732afe54f5875443a7a669f67ba872146957d536bf5fc420d78fc9ce8ffe`)

---

## 1. Mục tiêu, Route, SEO & Liên kết `FR` / `AC`

| Hạng mục | Đặc tả Chính thức (`S05`, `S11`, `S12`, `S13`, `U01`, `U03`, `TASK/U09`) |
|---|---|
| **Mục tiêu người dùng (`FR-06`)** | Người dùng tra cứu danh sách **ngày lễ chính thức**, **ngày kỷ niệm**, **ngày truyền thống** (và tùy chọn **Mùng 1 / Rằm âm lịch**) theo từng năm dương lịch trên dòng thời gian nhóm theo 12 tháng, lọc nhanh theo nhóm sự kiện, nhận biết rõ ngày nghỉ hưởng lương hợp pháp vs ngày kỷ niệm/truyền thống/ngày làm việc hoán đổi kèm nguồn tham chiếu minh bạch, và đi thẳng tới chi tiết lịch ngày (`SCR-02`). |
| **Route Canonical (`S12`)** | • **`/ngay-le`** (`200 OK` SSR cho năm hiện tại theo `Asia/Ho_Chi_Minh`, `ClockAdapter.getTodaySolar().year`) — đặt `<link rel="canonical" href="https://<SITE_URL>/ngay-le/{currentVnYear}" />` (`D-S12-03`).<br>• **`/ngay-le/YYYY`** (`year` đúng 4 chữ số `^\d{4}$` trong `[minSolarYear .. maxSolarYear]`, `200 OK`) — `<link rel="canonical" href="https://<SITE_URL>/ngay-le/YYYY" />`.<br>• Query trạng thái tùy chọn: `?category=public-holiday\|commemoration\|tradition` và `?includeMonthly=0\|1`. |
| **Biến thể & Xử lý lỗi (`S11`, `S12`)** | • `/ngay-le/` hoặc `/ngay-le/2026/` (trailing slash) → **`308 Permanent Redirect`** về URL không có `/` cuối.<br>• `/ngay-le/26`, `/ngay-le/20260`, `/ngay-le/abc`, `/ngay-le/2026/extra` → **`404 Not Found`** (`SCR-07 Invalid Route`, `noindex, nofollow`).<br>• Năm đúng 4 chữ số nhưng ngoài `[minSolarYear .. maxSolarYear]` (vd: `/ngay-le/1900`, `/ngay-le/2101`, `/ngay-le/1850`, `/ngay-le/2200` khi range là `1901–2100`) → **`404 Not Found`** (`SCR-07 Out-of-Range`, `D-S12-01`, `noindex, nofollow`).<br>• Query `?category=xyz` hoặc `?includeMonthly=abc` không hợp lệ → **`200 OK`** fallback an toàn về mặc định (`category = "all"`, `includeMonthly = false`) + hiển thị `StatusBanner tone="info"` nhẹ không chặn (`D-S12-03`).<br>• Lỗi `DATA_UNAVAILABLE` → **`503`** (`SCR-07 Fallback`, `Cache-Control: no-store`). |
| **Chính sách Index SEO (`S12` §5.2)** | • **`/ngay-le` (Tầng 5 Alias):** `noindex, follow`, canonical về `/ngay-le/{currentVnYear}`, không có trong sitemap.<br>• **`/ngay-le/YYYY` trong `Active Index Window ∩ verifiedSolarRange` (`[currentYear - 1 .. currentYear + 2]`, Tầng 2):** `index, follow` + có trong `/sitemap-years.xml`.<br>• **`/ngay-le/YYYY` ngoài cửa sổ (Tầng 4) hoặc có query `?category=` / `?includeMonthly=` (Tầng 5):** `noindex, follow`, `<link rel="canonical">` luôn trỏ về `/ngay-le/YYYY` sạch (không query). Staging luôn `noindex, nofollow`. |
| **Render & Cache (`S13`)** | • **Server Component (`/ngay-le` & `/ngay-le/[year]`):** Gọi trực tiếp `CalendarService.getHolidaysByYear(year, query)` + `CalendarService.getMeta()` (0 HTTP loopback, 0 N+1). Toàn bộ quy đổi âm → dương cho ngày lễ âm lịch thực hiện trong `CalendarEngine.getHolidays(year)` (`AC-06.1`).<br>• **`/ngay-le`:** Dynamic SSR hoặc cache giới hạn `<= secondsUntilVnMidnight` để chuyển sang năm mới đúng `00:00:00` ngày `01/01 Asia/Ho_Chi_Minh`.<br>• **`/ngay-le/YYYY`:** On-demand SSR + Versioned Cache theo `(year, rulesVersion)` (năm hiện tại VN giữ `s-maxage <= safeSecondsUntilVnMidnight`).<br>• **Client Island (`HolidaysFilterWorkspace`):** Nhận `initialOccurrences` (hoặc fetch cùng origin `/api/v1/calendar/holidays/{year}` qua `TypedCalendarApiClient` khi đổi toggle `includeMonthly`), đồng bộ URL bằng `router.replace` (`scroll: false`) mà **không** tự tính ngày âm/dương ở trình duyệt. |
| **JSON-LD (`S12` §6.2)** | `BreadcrumbList` **2 cấp** khớp 100% UI: `Trang chủ` (`/`) › `Ngày lễ năm {YYYY}`. **Cấm** tạo schema `Event` giả (bịa giờ bắt đầu/địa điểm/giá vé cho ngày lễ). |
| **Liên kết AC gốc** | `AC-06.1` (lễ âm quy đổi đúng sang ngày dương qua cùng engine), `AC-06.2` (đổi năm cập nhật danh sách), `AC-06.3` (tách biệt ngày nghỉ chính thức vs kỷ niệm/truyền thống; dữ liệu thiếu nguồn không gắn nhãn ngày nghỉ chính thức; không suy đoán nghỉ bù/hoán đổi), `TASK/U09` AC 1–3, `D-S05-01`..`D-S05-04`, `D-S12-03`, `FR-12` (Light Mode), `NFR-03`, `NFR-06`, `NFR-07`, `TC-011`, `TC-013`, `TC-017`, `TC-019`. |

---

## 2. Wireframe, High-Fidelity Layout & Hiệu chỉnh Từ Mockup AI

### 2.1 Wireframe Cấu trúc Đọc & Bố cục Desktop vs Mobile

> **Quy ước `<h1>` (`SCR-00-shell.md` §5.1):** `SCR-06` có đúng **1 thẻ `<h1>`** là `"Ngày lễ và sự kiện năm {YYYY}"` ở đầu khung chính; mỗi nhóm tháng (`"Tháng 1"` .. `"Tháng 12"`) và khối nguồn/quy ước dùng **`<h2>`**; nếu cần đặt tiêu đề cho từng thẻ sự kiện dùng **`<h3>`** hoặc thẻ semantic `<Link>` trong `<ul>`/`<li>` để cây heading `h1 > h2 (> h3)` liền mạch, không nhảy cấp.

#### A. Desktop (`>= 1024px`, tham chiếu `1440px`) — Card Danh sách Căn giữa (`max-width: 960px` trong Container `1240px`)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Header SCR-00] BrandLogo (/) | Hôm nay | Lịch tháng | Lịch năm | Đổi | Lễ*  │
│                 (activeNav = "holidays" — gạch chân đỏ dưới "Ngày lễ")       │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Breadcrumb] Trang chủ (/) › Ngày lễ năm {YYYY}  (2 cấp khớp JSON-LD)        │
├──────────────────────────────────────────────────────────────────────────────┤
│ <main id="main-content">                                                     │
│   <div class="lv-holidays-column"> (max-width: 960px, margin: 0 auto)        │
│     ┌──────────────────────────────────────────────────────────────────────┐ │
│     │ <h1>📅 Ngày lễ và sự kiện năm {YYYY}</h1>     [Họa tiết AST-MOTIF-01] │ │
│     │ ──────────────────────────────────────────────────────────────────── │ │
│     │ <DateNavigator mode="year" />                                        │ │
│     │ [‹ Năm trước]   [📅 Năm {YYYY} ▼]   [Năm sau ›]   [📅 Năm nay]       │ │
│     │                                                                      │ │
│     │ [Filter Pills: role="group" aria-label="Lọc theo loại sự kiện"]      │ │
│     │  ( Tất cả* )  ( Ngày lễ )  ( Kỷ niệm )  ( Truyền thống )             │ │
│     │  [ ] Bao gồm Mùng 1 & Rằm hàng tháng (?includeMonthly=1)             │ │
│     │                                                                      │ │
│     │ ┌──────────────────────────────────────────────────────────────────┐ │ │
│     │ │ (i) Banner Minh bạch Nguồn & Lịch nghỉ (StatusBanner tone="info")│ │ │
│     │ │     • Khi thiếu override: "Chưa có thông báo lịch nghỉ bổ sung / │ │ │
│     │ │       nghỉ bù chính thức từ cơ quan Nhà nước cho năm {YYYY}."    │ │ │
│     │ │     • Khi có override: "Lịch nghỉ bù và hoán đổi chỉ hiển thị    │ │ │
│     │ │       theo thông báo chính thức, đúng đối tượng áp dụng."        │ │ │
│     │ │                                    [Nguồn & phương pháp →] (nội) │ │ │
│     │ └──────────────────────────────────────────────────────────────────┘ │ │
│     │                                                                      │ │
│     │ <h2>THÁNG 1</h2> ─────────────────────────────────────────────────── │ │
│     │ ┌──────────────────────────────────────────────────────────────────┐ │ │
│     │ │ [DD/MM/YYYY] | Tên sự kiện (vd: ngày dương/âm)   [Badge + Icon] ›│ │ │
│     │ │              | (Nhãn ngày âm + "nhuận" nếu có)                   │ │ │
│     │ └──────────────────────────────────────────────────────────────────┘ │ │
│     │ ┌──────────────────────────────────────────────────────────────────┐ │ │
│     │ │ [DD/MM/YYYY] | Ngày làm việc hoán đổi (nếu có override năm)      │ │ │
│     │ │              | Đối tượng áp dụng · 📄 Số hiệu TB   [Ngày làm việc]›│ │ │
│     │ └──────────────────────────────────────────────────────────────────┘ │ │
│     │                                                                      │ │
│     │ <h2>THÁNG 2</h2> ─────────────────────────────────────────────────── │ │
│     │ ... (Chỉ render các tháng có sự kiện khớp bộ lọc; hoặc EmptyState)   │ │
│     │                                                                      │ │
│     │ [Khối SourceNote: BLLĐ 2019 · Thông báo năm (nếu có) · Nguồn biên   │ │
│     │  tập · Phân biệt ngày nghỉ chính thức vs kỷ niệm · rulesVersion]    │ │
│     └──────────────────────────────────────────────────────────────────────┘ │
│   </div>                                                                     │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Footer SCR-00] BrandLogo | Giới thiệu · Phương pháp & nguồn · Chính sách ·  │
│                 Báo lỗi dữ liệu | rulesVersion · verifiedSolarRange          │
└──────────────────────────────────────────────────────────────────────────────┘
```

#### B. Mobile Web (`360px`–`639px`, tham chiếu `390px`) — Xếp 1 Cột, Lưới Bộ lọc 2×2, Ẩn Họa tiết

```text
┌────────────────────────────────────────┐
│ [Header Mobile SCR-00] Lịch Việt  [☰]  │
├────────────────────────────────────────┤
│ [Breadcrumb] Trang chủ ›               │
│              Ngày lễ năm {YYYY}        │
├────────────────────────────────────────┤
│ <main id="main-content">               │
│   ┌──────────────────────────────────┐ │
│   │ <h1>📅 Ngày lễ và sự kiện        │ │
│   │     năm {YYYY}</h1>              │ │
│   │ (Ẩn AST-MOTIF-01 dưới 768px)     │ │
│   │ ──────────────────────────────── │ │
│   │ DateNavigator mode="year" (2hàng)│ │
│   │ Hàng 1: [‹] [Năm {YYYY} ▼] [›]   │ │
│   │ Hàng 2: [      Năm nay      ]    │ │
│   │                                  │ │
│   │ Bộ lọc danh mục (2 cột × 2 hàng) │ │
│   │ [   Tất cả*   ] [   Ngày lễ   ]  │ │
│   │ [   Kỷ niệm   ] [ Truyền thống]  │ │
│   │ [ ] Bao gồm Mùng 1 & Rằm         │ │
│   │                                  │ │
│   │ ┌──────────────────────────────┐ │ │
│   │ │ (i) Ghi chú nguồn lịch nghỉ  │ │ │
│   │ │     (tách rõ khi thiếu TB)   │ │ │
│   │ │     Nguồn & phương pháp →    │ │ │
│   │ └──────────────────────────────┘ │ │
│   │                                  │ │
│   │ <h2>📅 THÁNG 1</h2> ──────────── │ │
│   │ ┌──────────────────────────────┐ │ │
│   │ │ [DD/MM/ | Tên sự kiện     › │ │ │
│   │ │  YYYY]  | DD/MM Âm lịch      │ │ │
│   │ │         | [Badge + Icon]     │ │ │
│   │ └──────────────────────────────┘ │ │
│   │ ┌──────────────────────────────┐ │ │
│   │ │ [DD/MM/ | Sự kiện hoán đổi › │ │ │
│   │ │  YYYY]  | Đối tượng áp dụng  │ │ │
│   │ │         | [Ngày làm việc]    │ │ │
│   │ │         | 📄 Số thông báo     │ │ │
│   │ └──────────────────────────────┘ │ │
│   │ ...                              │ │
│   │ [SourceNote đầy đủ nguồn]        │ │
│   └──────────────────────────────────┘ │
├────────────────────────────────────────┤
│ [Footer SCR-00 ĐẦY ĐỦ]                 │
│ BrandLogo + 4 link thật (flex-wrap)    │
│ Disclaimer + rulesVersion + range      │
└────────────────────────────────────────┘
```

### 2.2 Bảng Hiệu chỉnh Bắt buộc Từ Mockup AI (`TASK/U09` §6)

Hai ảnh `scr-06-holidays-desktop.jpg` và `scr-06-holidays-mobile.jpg` là **tài liệu tham chiếu bố cục đã duyệt**, nhưng khi đặc tả và lập trình (`U12`, `W12`) bắt buộc áp dụng **8 hiệu chỉnh chuẩn hóa sau**:

| STT | Điểm sai lệch / minh họa trên Mockup AI | Quy chuẩn Chuẩn hóa cho `SCR-06` |
|---|---|---|
| 1 | **Icon external-link trên liên kết `Nguồn & phương pháp`:** Cả Desktop và Mobile mockup vẽ biểu tượng mũi tên mở tab ngoài bên cạnh `"Nguồn & phương pháp"`. | **Sửa bắt buộc (`TASK/U09` §6.5):** Đường dẫn đích là **`/gioi-thieu#nguon-du-lieu`** (trang nội bộ của *Lịch Việt*). Thay icon external-link bằng icon điều hướng nội bộ **`ArrowRight` (`→`)** hoặc **`BookOpen`** từ `lucide-react` (`AST-ICON-01`) để không gây hiểu nhầm rời trang. |
| 2 | **Breadcrumb thiếu năm:** Cả 2 ảnh chỉ ghi `Trang chủ / Ngày lễ`. | Chuẩn hóa **2 cấp khớp `02-ui-ux-design.md` §3.3 & JSON-LD `BreadcrumbList` (`S12` §6.2)**: `Trang chủ` (`/`) › `Ngày lễ năm {year}` (`aria-current="page"`, không gắn link). |
| 3 | **Họa tiết `AST-MOTIF-01` trên Mobile:** `scr-06-holidays-mobile.jpg` vẫn vẽ họa tiết mây ở góc trên phải card. | Chỉ hiển thị họa tiết tiết chế (`opacity <= 0.15`, `aria-hidden="true"`) ở **`>= 768px`**; **ẩn hoàn toàn dưới `768px`** (`360px`/`390px`, `TASK/U09` §6.5) để không làm chật tiêu đề `<h1>`. |
| 4 | **Thứ tự & Responsive `DateNavigator mode="year"`:** Desktop mockup đặt `Năm nay` xen giữa `2026` và `Năm sau`; Mobile mockup nén cả 4 nút (`< Năm trước`, `2026`, `Năm nay`, `Năm sau >`) trên cùng 1 hàng hẹp. | Chuẩn hóa theo [components.md §3.2](../components.md#32-datenavigator--datepicker):<br>• Desktop (`>= 640px`): `[‹ Năm trước]` · `[Năm {year} ▼]` · `[Năm sau ›]` · `[Năm nay]`.<br>• Mobile (`< 640px`, `360px`–`390px`): tách **2 hàng** — Hàng 1 `[‹]` (`44×44px`) + `[Năm {year} ▼]` (`flex: 1`) + `[›]` (`44×44px`); Hàng 2 `[Năm nay]` (`min-height: 44px`).<br>• Tại biên `minSolarYear` / `maxSolarYear`, nút tương ứng chuyển `<button disabled aria-disabled="true">` (`#EFECE6`/`#767972`). |
| 5 | **Contrast & Phân biệt Badge không chỉ bằng màu sắc:** Mockup dùng màu hồng/tím/xanh nhạt chưa kèm biểu tượng/viền phân tách và chưa gắn token kiểm định WCAG AA. | Chuẩn hóa **5 biến thể Badge** với cặp màu WCAG 2.2 AA (`>= 4.5:1`) + **nhãn chữ + icon `14px` + viền rõ** (`TASK/U09` §6.4–6.5, `U02` §2.3):<br>1. `public-holiday` (`isOfficialDayOff === true`): `"Ngày lễ · Nghỉ chính thức"` (`#A52B33` trên `#F9E9E8` = `5.96:1`, viền `1px solid #E8C5C3`, icon `CalendarCheck`).<br>2. `public-holiday` trước hiệu lực luật (`isOfficialDayOff === false`): `"Ngày lễ (Chưa nghỉ luật định)"` (`#5F625B` trên `#F4EFE7` = `5.42:1`, viền `1px solid #E1DBD0`, icon `Calendar`).<br>3. `commemoration`: `"Kỷ niệm"` (`#5F625B` trên `#F4EFE7` = `5.42:1`, viền `1px solid #E1DBD0`, icon `Flag`).<br>4. `tradition` (`annual`): `"Truyền thống"` (`#7B5822` trên `#F7F0E2` = `5.68:1`, viền `1px solid #E6D6B8`, icon `Sparkles`).<br>5. `monthly-observance` (Mùng 1 / Rằm): `"Mùng 1 / Rằm"` (`#5F625B` trên `#F4EFE7` = `5.42:1`, viền `1px dashed #8C857A`, icon `Moon`).<br>6. `annotate-swap` (`isOfficialDayOff === false`): `"Ngày làm việc (Hoán đổi)"` (`#125799` trên `#EAF3FC` = `6.57:1`, viền `1px solid #B6D4F2`, icon `Briefcase`). |
| 6 | **Thiếu bộ lọc Mùng 1 / Rằm (`includeMonthly`) & xử lý năm chưa có Override:** Mockup chỉ có 4 pill danh mục và 1 câu ghi chú tĩnh. | Bổ sung điều khiển **`Bao gồm Mùng 1 & Rằm`** (đồng bộ `?includeMonthly=1`, mặc định `0` để không ngập danh sách chính bằng 24–26 dòng mỗi năm theo `S05` §2.3). Banner thông báo tự thích ứng theo `hasOfficialOverridesForYear`: khi `false`, hiển thị rõ cảnh báo chưa có thông báo lịch nghỉ bổ sung/hoán đổi chính thức cho năm này (`S05` §1.2). |
| 7 | **Badge `"Minh họa"` & Dữ liệu mẫu cố định:** Mockup gắn `"Minh họa"` và các dòng mẫu (`01/01/2026`, `TB 12590/TB-BNV`, `17/02/2026`, `03/03/2026`, `08/03/2026`). | Bỏ hoàn toàn `"Minh họa"` trên production (`W12`). **Cấm hardcode** các sự kiện hoặc số thông báo từ mockup; toàn bộ dữ liệu nạp từ `CalendarService.getHolidaysByYear` (`CalendarEngine` + `DATA-REF` bản `published`). |
| 8 | **Footer `SCR-00`:** Mockup thiếu cultural disclaimer, `rulesVersion` và phạm vi năm hỗ trợ. | **Kế thừa nguyên vẹn Footer `U03` ([SCR-00-shell.md §3.5](./SCR-00-shell.md#35-footer-scr-00)):** `BrandLogo` + 4 link thật (`/gioi-thieu`, `/gioi-thieu#nguon-du-lieu`, `/chinh-sach`, `/gioi-thieu#lien-he`) + disclaimer + `rulesVersion` + `verifiedSolarRange` / `supportedSolarRange`. |

### 2.3 Ma trận Responsive tại 5 Mốc Kiểm thử (`360`, `390`, `768`, `1024`, `1440px`)

| Mốc Viewport | Khung & `DateNavigator` | Thanh Lọc Danh mục & Mùng 1/Rằm | Thẻ Sự kiện (`HolidayItem`) | `AST-MOTIF-01` & Header/Footer | Bảo vệ Tràn ngang (`NFR-07`) |
|---|---|---|---|---|---|
| **`360px`** (`xs` hẹp) | 1 cột, padding trang `12px`, padding card `14px`. `DateNavigator` **2 hàng**, nút `>= 44×44px`. | Lưới **2 cột × 2 hàng** (`repeat(2, minmax(0, 1fr))`, `gap: 8px`), nút cao `>= 44px`, font `14px`; toggle `Bao gồm Mùng 1 & Rằm` xuống hàng riêng cao `>= 44px`. | Xếp dọc gọn: cột trái pill ngày dương (`72px`, 2 dòng `DD/MM/` + `YYYY`), cột giữa tiêu đề + ngày âm + badge wrap dưới + `announcementRef`, phải chevron `›`. | Mobile Top Bar + Drawer (`U03`), **ẩn `AST-MOTIF-01`**, Footer `U03` wrap 2 hàng. | **0 tràn ngang** (`scrollWidth <= clientWidth`), `min-width: 0`, `overflow-wrap: break-word` cho tên lễ & `appliesTo` dài. |
| **`390px`** (`xs`, Mobile ref) | Khớp `scr-06-holidays-mobile.jpg` (cộng `DateNavigator` 2 hàng `>= 44px`), padding trang `16px`. | Lưới **2 cột × 2 hàng** (`Tất cả` / `Ngày lễ` / `Kỷ niệm` / `Truyền thống`), cao `>= 44px` + toggle `Bao gồm Mùng 1 & Rằm`. | Khớp `scr-06-holidays-mobile.jpg` với icon nội bộ, badge có viền + icon đạt AA, touch target cả thẻ `>= 44px`. | Mobile Top Bar + Drawer (`U03`), **ẩn `AST-MOTIF-01`**, Footer `U03` đầy đủ. | Kiểm tra badge dài `"Ngày lễ · Nghỉ chính thức"` không đẩy chevron ra khỏi thẻ. |
| **`768px`** (`md`, Tablet) | Padding trang `24px`, `DateNavigator` **1 hàng ngang** (`[‹ Năm trước] [Năm YYYY ▼] [Năm sau ›] [Năm nay]`). | **4 pill trên 1 hàng ngang** (`flex-wrap: wrap; gap: 8px`) + toggle `Bao gồm Mùng 1 & Rằm` bên phải hoặc ngay dưới. | Bố cục hàng ngang như Desktop (`[Pill ngày] | [Tiêu đề & Âm lịch] | [Badge] [›]`), giữ tối thiểu `16px` khoảng thở. | Mobile Top Bar + Drawer (`< 1024px`), `AST-MOTIF-01` hiện nhẹ góc phải (`opacity <= 0.15`). | `scrollWidth <= clientWidth`. |
| **`1024px`** (`lg`, Desktop nhỏ) | Padding `24px`, cột nội dung `max-width: 920px` căn giữa; `DateNavigator` 1 hàng ngang. | 4 pill lọc + toggle `Bao gồm Mùng 1 & Rằm` gọn 1 hàng (hoặc wrap sạch nếu zoom 200%). | Hàng ngang 3 vùng rõ: ngày dương `124px`, nội dung chính `flex: 1`, badge & chevron `flex-shrink: 0`. | Desktop Header 5 mục (`activeNav="holidays"`), `AST-MOTIF-01` góc phải, Footer `U03` 1 hàng. | 5 mục nav Desktop không rớt 2 dòng; badge không ép vỡ dòng ngày. |
| **`1440px`** (`xl`, Desktop ref) | Container `1240px`, cột nội dung `max-width: 960px` căn giữa, padding card `32px`, khớp `scr-06-holidays-desktop.jpg`. | 4 pill lọc ngang (`gap: 12px`) + toggle `Bao gồm Mùng 1 & Rằm`, `min-height: 44px`. | Hàng ngang `min-height: 64px`, badge `Ngày lễ · Nghỉ chính thức` / `Kỷ niệm` / `Truyền thống` / `Ngày làm việc (Hoán đổi)` căn phải thẳng hàng. | Desktop Header `72px` + `AST-MOTIF-01` tiết chế + Footer `U03` đầy đủ. | `CLS <= 0.1` khi đổi filter danh mục. |

---

## 3. Đặc tả Chi tiết Từng Khối UI, Phân biệt Pháp lý & Bộ lọc

### 3.1 `AppShell` (`SCR-00`) trên Trang Ngày lễ `/ngay-le` và `/ngay-le/YYYY`
- **`activeNav = "holidays"`:** Mục `Ngày lễ` trên Desktop Header gắn `aria-current="page"`, chữ `#A52B33` Bold `700` + gạch chân `2px solid #A52B33` (Mobile Drawer nền `#F9E9E8` + viền nhấn).
- **`Breadcrumb` (2 cấp đồng bộ `BreadcrumbList` JSON-LD `S12` §6.2):**
  1. `Trang chủ` → `/`
  2. `Ngày lễ năm {year}` → *(text `<span>`, `aria-current="page"`, không link)*
- **`Footer`:** Kế thừa **100%** `Footer` từ [SCR-00-shell.md §3.5](./SCR-00-shell.md#35-footer-scr-00) trên cả Desktop và Mobile.

### 3.2 `DateNavigator` (`mode="year"`) & `YearPicker`
- Thành phần & Trạng thái (kế thừa `components.md` §3.2):
  1. **`Năm trước`:** `<Link href="/ngay-le/{year - 1}">` (`aria-label="Năm trước"`, `min-height: 44px`). Tại `year === supportedRange.minSolarYear`, render `<button type="button" disabled aria-disabled="true">` (`#EFECE6` / `#767972`).
  2. **`YearPicker`:** Hiển thị `Năm {year}` (Mobile hẹp `{year}` kèm icon lịch `20px`), `aria-haspopup="dialog"`, hỗ trợ nhập trực tiếp 4 chữ số hoặc chọn năm trong `[minSolarYear .. maxSolarYear]` → xác nhận hợp lệ điều hướng `router.push("/ngay-le/{targetYear}")` (nếu đang có filter `?category=` hợp lệ có thể giữ hoặc mở năm sạch — khuyến nghị giữ `?category` nếu hợp lệ hoặc reset sạch theo kỳ vọng; mặc định `push` `/ngay-le/{targetYear}`).
  3. **`Năm sau`:** `<Link href="/ngay-le/{year + 1}">` (`aria-label="Năm sau"`). Tại `year === supportedRange.maxSolarYear`, render `<button type="button" disabled aria-disabled="true">`.
  4. **`Năm nay`:** `<Link href="/ngay-le/{todaySolar.year}">` — đưa về đúng năm hiện tại theo `Asia/Ho_Chi_Minh`.

### 3.3 Bộ lọc Danh mục & Tùy chọn Mùng 1 / Rằm (`?category=` & `?includeMonthly=`)

1. **Thanh lọc 4 nhóm chính (`role="group"`, `aria-label="Lọc theo nhóm ngày lễ"`):**
   - Dùng thẻ **`<Link>` được nâng cấp client bằng `router.replace(..., { scroll: false })`** (hoặc `<button aria-pressed>` khi JS bật kèm fallback `<a href>` cho Progressive Enhancement `TC-017` — khuyến nghị dùng `<a href={buildFilterHref(...)} aria-current={isActive ? "true" : undefined}>` kết hợp `onClick` `e.preventDefault(); router.replace(...)` để **hoạt động 100% cả khi tắt JavaScript** mà vẫn giữ mượt `router.replace` khi bật JS!):
     1. **`Tất cả`** (`category = "all"`, URL không chứa `?category=`) — mặc định.
     2. **`Ngày lễ`** (`category = "public-holiday"`, `?category=public-holiday`) — các ngày lễ/Tết theo luật lao động & thông báo Nhà nước.
     3. **`Kỷ niệm`** (`category = "commemoration"`, `?category=commemoration`) — ngày kỷ niệm lịch sử, ngành nghề, quốc tế.
     4. **`Truyền thống`** (`category = "tradition"`, `?category=tradition`) — Tết cổ truyền, lễ dân gian (và Mùng 1/Rằm khi bật `includeMonthly`).
   - **Trạng thái Active:** Nền `#A52B33`, chữ `#FFFFFF`, `font-weight: 600` (contrast `7.02:1`), `aria-pressed="true"` (hoặc `aria-current="true"`). Nút không active: nền `#FFFFFF`, viền `1px solid #8C857A`, chữ `#232522`, hover `#F2ECE1`, cao tối thiểu `44px`.
2. **Tùy chọn `Bao gồm Mùng 1 & Rằm` (`?includeMonthly=0|1` — `S05` §2.3 & `S11` §3.2):**
   - Mặc định `includeMonthly = false` (`"0"`) trên UI `SCR-06` để danh sách lễ chính không bị ngập bởi 24–26 dòng Mùng 1 & Rằm lặp lại hằng tháng (`S05` §2.3).
   - Khi người dùng bật checkbox/switch **`Bao gồm Mùng 1 & Rằm (âm lịch)`** (`min-height: 44px`, cập nhật `?includeMonthly=1` qua `router.replace`), hệ thống hiển thị thêm các bản ghi `significance === "monthly-observance"` (`category === "tradition"`) đã publish trong năm `year` (kể cả khi rơi vào tháng nhuận nếu `leapMonthPolicy === "both"`, gắn nhãn `"nhuận"` rõ ràng).
   - Khi lọc riêng `Ngày lễ` (`public-holiday`) hoặc `Kỷ niệm` (`commemoration`), mục `Bao gồm Mùng 1 & Rằm` vẫn có thể giữ trạng thái nhưng ghi chú nhẹ hoặc không làm lẫn nhóm `public-holiday`.
3. **Xử lý Query Sai (`D-S12-03`):**
   - Nếu URL nhận `?category=xyz` không thuộc `public-holiday | commemoration | tradition` hoặc `?includeMonthly=abc`: Server trả `200 OK`, fallback `category = "all"` / `includeMonthly = false`, và hiển thị `StatusBanner tone="info"` dismissible: *"Bộ lọc trên liên kết không hợp lệ; đang hiển thị tất cả sự kiện năm {year}."*

### 3.4 Quy tắc Minh bạch Pháp lý, Nguồn & Cấm Suy đoán (`AC-06.3`, `S05`, `ADR-014`, `TASK/U09` §6.4)

1. **Banner Thông báo Nguồn & Lịch nghỉ (`HolidayNoticeBanner`):**
   - Đặt ngay dưới thanh lọc danh mục, bên trên danh sách tháng:
   - **Trường hợp `hasOfficialOverridesForYear === true`:**
     - Nền `#FEF5E6` / `#F4EFE7`, viền `1px solid #E1DBD0`, icon `(i)`:
     - *"Lịch nghỉ bù và hoán đổi chỉ hiển thị khi có thông báo chính thức, đúng đối tượng áp dụng (cơ quan hành chính nhà nước vs khối doanh nghiệp)."* + link **`Nguồn & phương pháp →`** (`/gioi-thieu#nguon-du-lieu`, dùng icon nội bộ `ArrowRight`).
   - **Trường hợp `hasOfficialOverridesForYear === false` (`S05` §1.2, bắt buộc!):**
     - Nền `#FEF5E6` (`--lv-color-warning-soft`), viền `1px solid #E6D6B8`, icon cảnh báo thông tin:
     - *"Chưa có thông báo lịch nghỉ bổ sung/nghỉ bù chính thức từ cơ quan Nhà nước cho năm {year}. Danh sách dưới đây chỉ hiển thị các mốc ngày lễ cố định theo luật và ngày kỷ niệm/truyền thống; hệ thống không tự suy đoán lịch nghỉ bù hay hoán đổi."* + link **`Nguồn & phương pháp →`** (`/gioi-thieu#nguon-du-lieu`).
2. **Quy tắc Hiển thị Từng Dòng Sự kiện (`HolidayItem`):**
   - Nhóm theo **12 tháng dương lịch (`Tháng 1` .. `Tháng 12`)** theo `occurrence.solarDate.month`, sắp xếp bên trong theo thứ tự từ `CalendarEngine.getHolidays(year)` (`solarDate` tăng dần, `public-holiday` trước `commemoration` trước `tradition`, `isOfficialDayOff: true` trước `false`). Chỉ render các tháng có ít nhất 1 mục khớp bộ lọc hiện tại.
   - Mỗi dòng là `<li>` chứa `<Link href="/lich-ngay/{YYYY-MM-DD}">` (`min-height: 44px`, padding `12px 16px`, hover `#F2ECE1`, focus ring `2px solid #1268B3`):
     - **Cột ngày dương (`tabular-nums`):** Pill `{DD}/{MM}/{YYYY}` (Desktop 1 dòng; Mobile `< 640px` 2 dòng `{DD}/{MM}/` + `{YYYY}` khớp mockup). Màu pill: `#F9E9E8` / `#A52B33` cho `public-holiday` (`isOfficialDayOff === true`); `#F7F0E2` / `#7B5822` cho `tradition`; `#F4EFE7` / `#232522` cho `commemoration`; `#EAF3FC` / `#125799` cho `annotate-swap`.
     - **Cột thông tin chính:**
       - Tên sự kiện (`occurrence.title`) — giữ nguyên chính tả chuẩn từ `DATA-REF`.
       - Dòng phụ 1 (Ngày âm): Hiển thị ngày âm tương ứng từ `occurrence.lunarDate` (vd: `01/01 Âm lịch`, hoặc **`15/06 Âm lịch (Tháng nhuận)`** khi `isLeapMonthOccurrence === true` / `lunarDate.isLeapMonth === true` — **tuyệt đối không dùng `month = 13`**). Với sự kiện cố định dương lịch, vẫn hiển thị kèm ngày âm quy đổi của năm đó để người dùng đối chiếu, hoặc `shortNote` nếu có.
       - Dòng phụ 2 (Bắt buộc cho `HolidayOverride` & `annotate-swap`):
         - Nếu `appliesTo` tồn tại: hiển thị rõ đối tượng áp dụng bằng tiếng Việt (`"public-sector"` → `"Cơ quan hành chính nhà nước, đơn vị sự nghiệp công lập"`; `"all"` → `"Áp dụng chung toàn quốc"`; `"note-enterprise"` → `"Khối doanh nghiệp (tham khảo thông báo)"`).
         - Nếu `announcementRef` tồn tại: hiển thị icon tài liệu (`FileText` `14px`) + `{announcementRef}` + năm hiệu lực `{solarDate.year}` (vd: `"TB ... · Hiệu lực năm 2026"`).
     - **Cột phân loại (`Badge` + icon + viền):**
       - **`public-holiday` + `isOfficialDayOff === true`:** `[✓ Ngày lễ · Nghỉ chính thức]` (không bao giờ gắn nhãn này cho `commemoration` hay `tradition`).
       - **`public-holiday` + `isOfficialDayOff === false` (trước `effectiveFromYear` lịch sử):** `[Ngày lễ (Chưa áp dụng nghỉ luật định)]`.
       - **`commemoration` (`isOfficialDayOff === false`):** `[⚑ Kỷ niệm]`.
       - **`tradition` (`annual`, `isOfficialDayOff === false`):** `[✦ Truyền thống]`.
       - **`monthly-observance` (`isOfficialDayOff === false`):** `[☾ Mùng 1 / Rằm]`.
       - **`annotate-swap` (`isOfficialDayOff === false`):** `[⇄ Ngày làm việc (Hoán đổi)]` — tách biệt hoàn toàn với ngày nghỉ, không bao giờ gắn `"Nghỉ lễ"`.
     - **Mũi tên điều hướng:** Chevron `›` (`20px`, `#A52B33`, `aria-hidden="true"`), dẫn tới `SCR-02` (`/lich-ngay/YYYY-MM-DD`).
3. **Khối `SourceNote` (`variant="holiday-disclaimer"`):**
   - Đặt ở cuối danh sách trước Footer:
   - Hiển thị danh sách nguồn thực tế từ `HolidaysYearDto.sources` (`RuleSource.title`, `publisher`, `version`, `accessedAt`) + giải thích ngắn: *"Ngày âm lịch được quy đổi theo múi giờ chuẩn Việt Nam (UTC+7) bằng Calendar Engine. Ngày kỷ niệm và truyền thống không mặc nhiên là ngày nghỉ hưởng lương theo Bộ luật Lao động."* + link **`Tìm hiểu phương pháp & nguồn dữ liệu →`** (`/gioi-thieu#nguon-du-lieu`, icon nội bộ).

---

## 4. Data Mapping & Hợp đồng Dữ liệu (`HolidaysYearDto` + `CalendarMetaDto` — `S05`, `S11`, `calendar-v1.yaml`)

> **Ràng buộc (`S11` §1.3, `S13` §3.1):** Server Component của `/ngay-le` và `/ngay-le/[year]` gọi `WebRouteParser.parseYearParam(rawYear)` (hoặc `ClockAdapter.getTodaySolar().year`), sau đó gọi trực tiếp `CalendarService.getHolidaysByYear(year, query)` + `CalendarService.getMeta()`. Khi người dùng bật `Bao gồm Mùng 1 & Rằm` hoặc lọc trên browser, Client Island có thể gọi `TypedCalendarApiClient.getHolidaysByYear(year, { category, includeMonthly })` tới `/api/v1/calendar/holidays/{year}` — **tuyệt đối không** tính âm lịch hay lọc quy tắc `draft`/`retired` ở trình duyệt.

| Thành phần UI trên `SCR-06` | Trường DTO Nguồn (`interfaces.md`, `calendar-v1.yaml`) | Lớp Dữ liệu (`S07`) | Quy tắc Hiển thị & Ràng buộc |
|---|---|---|---|
| **Tiêu đề `<h1>` & Breadcrumb** | `HolidaysYearDto.year` | `DATA-CORE` | `Ngày lễ và sự kiện năm {year}`; kiểm tra `year ∈ [minSolarYear .. maxSolarYear]`. |
| **`DateNavigator mode="year"`** | `HolidaysYearDto.year`, `todaySolar.year`, `CalendarMetaDto.supportedSolarRange` | `DATA-CORE` + `ClockAdapter` + `DATA-REF` | Disable `Năm trước` tại `minSolarYear` và `Năm sau` tại `maxSolarYear`; nút `Năm nay` trỏ `/ngay-le/{todaySolar.year}`. |
| **Banner Thông báo Lịch nghỉ** | `HolidaysYearDto.hasOfficialOverridesForYear` | `DATA-REF` | `true`: nhắc tuân thủ đối tượng áp dụng & `announcementRef`; `false`: thông báo rõ **chưa có thông báo nghỉ bổ sung/hoán đổi chính thức**, cấm suy đoán. |
| **Nhóm Tháng Dương lịch (`Tháng 1..12`)** | `HolidaysYearDto.occurrences[].solarDate.month` | `DATA-CORE` + `DATA-REF` | Nhóm tuần tự từ `1` đến `12`, giữ nguyên thứ tự sort ổn định từ `CalendarEngine.getHolidays`. |
| **Pill Ngày Dương & Link Chi tiết** | `occurrence.solarDate` (`year`, `month`, `day`) | `DATA-CORE` | Định dạng `DD/MM/YYYY` (`tabular-nums`), tạo `<Link href="/lich-ngay/YYYY-MM-DD">`. |
| **Tên sự kiện & Ghi chú** | `occurrence.title`, `occurrence.shortNote` | `DATA-REF` | Chỉ dữ liệu có `status === "published"` (Engine đã lọc bỏ `draft`/`retired`). |
| **Ngày Âm lịch tương ứng** | `occurrence.lunarDate`, `occurrence.isLeapMonthOccurrence` | `DATA-CORE` | Quy đổi qua cùng `CalendarEngine`; nếu `isLeapMonth === true` hoặc `isLeapMonthOccurrence === true` bắt buộc ghi rõ **`"nhuận"`**; cấm `month = 13`. |
| **Badge Phân loại & Pháp lý** | `occurrence.category`, `occurrence.dateBasis`, `occurrence.significance`, `occurrence.isOfficialDayOff` | `DATA-REF` | Phân biệt 6 biến thể bằng **chữ + icon + viền**; chỉ gắn `"Nghỉ chính thức"` khi `isOfficialDayOff === true`; `annotate-swap` luôn có `isOfficialDayOff === false`. |
| **Ngữ cảnh Công văn Override** | `occurrence.appliesTo`, `occurrence.announcementRef`, `occurrence.solarDate.year` | `DATA-REF` | Bắt buộc hiển thị nguồn, số văn bản (`announcementRef`), năm hiệu lực và đối tượng áp dụng (`appliesTo`) cho `HolidayOverride` / `annotate-swap`. |
| **Khối Nguồn Tham chiếu (`SourceNote`)** | `HolidaysYearDto.sources` (`RuleSource[]`), `CalendarMetaDto.rulesVersion` | `DATA-REF` | Liệt kê các `RuleSource` bản `published` của năm đó + link nội bộ `/gioi-thieu#nguon-du-lieu`. |

---

## 5. Ma trận Trạng thái UI & Edge Cases (`AC-06`, `S05`, `S12`, `S13`)

| Trạng thái | Điều kiện Kích hoạt | Hiển thị Giao diện & Hành vi HTTP/Cache |
|---|---|---|
| **`default-with-overrides`** | Năm có `HolidayOverride` đã publish (`hasOfficialOverridesForYear === true`) | Banner thông báo nhắc đối tượng áp dụng + danh sách đầy đủ theo tháng; mỗi override kèm `announcementRef`, `appliesTo`, năm hiệu lực; `annotate-swap` gắn nhãn `"Ngày làm việc (Hoán đổi)"`. |
| **`no-official-overrides`** | Năm chưa có thông báo Nhà nước (`hasOfficialOverridesForYear === false`, vd năm tương lai xa hoặc năm lịch sử) | Hiển thị banner cảnh báo trung lập (`tone="warning"`): chưa có thông báo lịch nghỉ bổ sung/hoán đổi chính thức; chỉ hiển thị các mốc cố định theo luật/quy tắc nền đã công bố, **không suy đoán** ngày nghỉ bù. |
| **`filtered-by-category` / `includeMonthly`** | URL có `?category=public-holiday\|commemoration\|tradition` hoặc `?includeMonthly=1` | Pill/toggle tương ứng chuyển active (`aria-pressed="true"`); danh sách chỉ hiện các mục khớp điều kiện; URL cập nhật qua `router.replace` để Reload & Back từ `SCR-02` giữ nguyên filter (`TC-013`). Meta robots đặt `noindex, follow`, canonical về `/ngay-le/YYYY`. |
| **`multi-event-same-day`** | Hai sự kiện khác `ruleKey` rơi cùng một `SolarDate` (vd: Giỗ Tổ `10/03` âm trùng `30/04`/`01/05`, hoặc Rằm trùng `02/09`) | **Giữ nguyên cả hai dòng** theo kết quả `CalendarEngine` (`S05` §4.1 bước 5), `public-holiday` xếp trên `commemoration` và `tradition`, không dedup mất sự kiện. |
| **`leap-month-occurrence`** | Ngày lễ/Rằm/Mùng 1 rơi vào tháng âm nhuận (`isLeapMonthOccurrence === true`) | Hiển thị rõ `"Tháng {M} nhuận Âm lịch"` (hoặc `DD/MM nhuận Âm lịch`), không dùng `month = 13`. Lễ có `leapMonthPolicy: "regular-only"` chỉ xuất hiện 1 lần ở tháng thường. |
| **`empty-filter-match`** | Bộ lọc hiện tại trả `0` sự kiện (hoặc năm lịch sử không có mục nào thuộc nhóm đang lọc) | Hiển thị `EmptyState`: icon lịch, tiêu đề `"Không có sự kiện thuộc nhóm này trong năm {year}."`, mô tả ngắn và nút **`Xóa bộ lọc`** (`min-height: 44px`) đưa về `/ngay-le/{year}`. |
| **`loading-client-switch`** | Đang gọi `/api/v1/calendar/holidays/{year}` khi bật/tắt `Bao gồm Mùng 1 & Rằm` | Hiển thị `Skeleton` (3–4 hàng giả định giữ chiều cao danh sách, tĩnh khi `prefers-reduced-motion: reduce`), `aria-busy="true"`, tránh `CLS <= 0.1`. |
| **`invalid-query-param`** | URL chứa `?category=unknown` hoặc `?includeMonthly=2` | Trả **`200 OK`**, fallback về `all` / `includeMonthly = false` + `StatusBanner tone="info"` dismissible giải thích bộ lọc không hợp lệ đã được đặt lại (`D-S12-03`). |
| **`invalid-route-404`** | `/ngay-le/26`, `/ngay-le/abc`, `/ngay-le/2026/01` | Trả **HTTP `404`** (`noindex, nofollow`) render `SCR-07 Invalid Route` kèm CTA `Về Hôm nay`, `Ngày lễ năm hiện tại`. |
| **`out-of-range-404`** | `/ngay-le/1900`, `/ngay-le/2101`, `/ngay-le/1850`, `/ngay-le/2200` (ngoài `[minSolarYear..maxSolarYear]`) | Trả **HTTP `404`** (`noindex, nofollow`) render `SCR-07 Out-of-Range` (`D-S12-01`) nêu rõ phạm vi hỗ trợ + `YearPicker` hợp lệ; **không** render danh sách lễ giả ngoài range. |
| **`unavailable-or-error`** | `503 DATA_UNAVAILABLE` / `500 INTERNAL_ERROR` khi tải SSR hoặc lỗi mạng khi gọi API | SSR trả **`503`/`500`** (`Cache-Control: no-store`, `noindex`), render `SCR-07 Fallback` (`Thử lại` + `Về Hôm nay`); khi lỗi API lúc đổi toggle ở client, giữ nguyên danh sách trước đó + `StatusBanner tone="error"` + nút `Thử lại`, không hiện ngày lễ giả. |

---

## 6. Accessibility, Keyboard, Touch & Non-JS SSR (`AC-06`, `NFR-06`, `NFR-07`, `TC-017`)

1. **Heading Hierarchy (`SCR-00-shell.md` §5.1):**
   - `<h1>`: `"Ngày lễ và sự kiện năm {year}"` (duy nhất 1 thẻ `<h1>`).
   - `<h2>`: `"Tháng 1"` .. `"Tháng 12"` (cho từng nhóm tháng có sự kiện) và `"Nguồn dữ liệu & Quy ước lịch nghỉ"` (khối `SourceNote`).
   - Cấu trúc `h1 > h2` liền mạch, không nhảy cấp.
2. **Điều hướng Bàn phím & Thứ tự Tab:**
   - `Skip link` → `Header` → `Breadcrumb` → `DateNavigator` (`Năm trước`, `Chọn năm`, `Năm sau`, `Năm nay`) → `Thanh lọc danh mục` (`Tất cả`, `Ngày lễ`, `Kỷ niệm`, `Truyền thống`) → `Bao gồm Mùng 1 & Rằm` → `Link Nguồn & phương pháp` → `Danh sách HolidayItem` (mỗi thẻ chỉ là **1 điểm dừng Tab** `<Link href="/lich-ngay/YYYY-MM-DD">` chứa đầy đủ thông tin, tránh tạo nhiều tab stop thừa trên cùng 1 hàng) → `SourceNote` → `Footer`.
3. **Vùng chạm & Tương phản WCAG 2.2 AA (`U02`):**
   - Mọi nút `DateNavigator`, pill bộ lọc, toggle `Bao gồm Mùng 1 & Rằm`, link `Nguồn & phương pháp`, mỗi thẻ `HolidayItem`, nút `Xóa bộ lọc`, và link `Footer` đều đạt tối thiểu **`44px` chiều cao chạm** (`>= 44×44px` cho nút mũi tên vuông).
   - Focus ring chuẩn: `outline: 2px solid #1268B3; outline-offset: 2px`.
   - Kiểm tra cặp màu mọi badge & text trên nền `#FFFFFF` / `#F8F5EF`:
     - Chữ chính `#232522` trên `#FFFFFF` = `15.45:1`; chữ phụ `#5F625B` trên `#FFFFFF` = `6.20:1`.
     - Tab lọc active `#FFFFFF` trên `#A52B33` = `7.02:1`.
     - Badge `Ngày lễ · Nghỉ chính thức` (`#A52B33` trên `#F9E9E8`) = `5.96:1`.
     - Badge `Kỷ niệm` / `Mùng 1 / Rằm` (`#5F625B` trên `#F4EFE7`) = `5.42:1`.
     - Badge `Truyền thống` (`#7B5822` trên `#F7F0E2`) = `5.68:1`.
     - Badge `Ngày làm việc (Hoán đổi)` (`#125799` trên `#EAF3FC`) = `6.57:1`.
     - Banner thông tin `#125799` trên `#EAF3FC` = `6.57:1`; cảnh báo `#8A5300` trên `#FEF5E6` = `5.85:1`.
   - Tôn trọng `@media (prefers-reduced-motion: reduce)`.
4. **SSR Không cần JavaScript (`TC-017`):**
   - Toàn bộ danh sách `HolidayOccurrence[]` nhóm theo tháng, ngày dương, ngày âm quy đổi, badge phân loại, `appliesTo`/`announcementRef`, banner cảnh báo khi thiếu override, `DateNavigator` `<a href>`, các pill lọc dùng `<a href="/ngay-le/{year}?category=...">` và `SourceNote` đều có mặt nguyên vẹn trong HTML SSR từ server — hoạt động hoàn chỉnh cả khi tắt JavaScript.

---

## 7. Checklist Tự kiểm tra Acceptance Criteria (`TASK/U09` & `PLAN TASK.md`)

- [x] **AC 1 — Phân biệt lễ / kỷ niệm / truyền thống:** Tách rành mạch `public-holiday`, `commemoration`, `tradition`, `monthly-observance` (Mùng 1 / Rằm) và `annotate-swap` (ngày làm việc hoán đổi) bằng **nhãn chữ + biểu tượng + viền** (không phụ thuộc chỉ màu sắc), đạt tương phản WCAG 2.2 AA (`>= 4.5:1`), không đánh đồng ngày kỷ niệm/truyền thống với `isOfficialDayOff = true`.
- [x] **AC 2 — Không khẳng định lịch nghỉ thiếu nguồn:** Chỉ gắn `"Ngày lễ · Nghỉ chính thức"` khi `isOfficialDayOff === true`; `HolidayOverride` bắt buộc hiển thị nguồn, `announcementRef`, năm hiệu lực và `appliesTo`; `annotate-swap` có `isOfficialDayOff = false`; khi `hasOfficialOverridesForYear === false`, hiển thị banner minh bạch và **tuyệt đối không suy đoán** lịch nghỉ bù hay hoán đổi.
- [x] **AC 3 — Bộ lọc và mobile layout rõ:** Có `YearNavigator` (`supportedSolarRange`, disable tại biên), bộ lọc `Tất cả | Ngày lễ | Kỷ niệm | Truyền thống` (`?category=`) + tùy chọn `Bao gồm Mùng 1 & Rằm` (`?includeMonthly=`), xử lý `EmptyState` / `?category` sai / `404` / `Out-of-Range` / `503`; Mobile `360px`–`390px` xếp dọc thoáng `>= 44px`, ẩn `AST-MOTIF-01` `< 768px`, sửa icon external-link sang icon nội bộ cho `/gioi-thieu#nguon-du-lieu`, kế thừa Footer `U03`, 0 tràn ngang, 0 hardcode dữ liệu mockup và 0 production code/DB trước `G02`.
