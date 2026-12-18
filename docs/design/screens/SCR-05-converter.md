# Đặc tả Màn hình `SCR-05` — Đổi ngày âm dương (`/doi-ngay-am-duong`)

- **Task ID:** `U08` — Thiết kế `SCR-05` Đổi ngày âm dương *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Chờ Reviewer Agent kiểm định độc lập; đã nhận phê duyệt định hướng giao diện & 2 ảnh mockup `SCR-05` từ Chủ dự án tại `TASK/U08` §6 ngày `2026-12-18`)*
- **Ràng buộc Giai đoạn Design (Pre-`G02`):** Tài liệu này chỉ đặc tả thiết kế giao diện, hợp đồng dữ liệu, validation 2 chiều, xử lý tháng nhuận (`isLeapMonth`), 6 trạng thái tương tác, chống race condition, accessibility và responsive **trước Design Gate `G02`**. **KHÔNG** tạo production TSX/CSS/DB trong `apps/web/` hay `packages/calendar-engine/`, **KHÔNG** dùng `month = 13`, và **KHÔNG** hardcode hay trích xuất dữ liệu lịch minh họa từ ảnh mockup (`01/01/2026` → `17/02/2026`) làm dữ liệu production hoặc fixture kiểm thử.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../../MASTER_DESIGN.md) (v1.2 — `FR-05`, `AC-05`, `FR-12`, §6.3, §10–§13, §15.2)
  - [00-product-brief.md](../../00-product-brief.md) (`A01` — `DONE`)
  - [03-calendar-rules.md](../../03-calendar-rules.md) (`S02` — `DONE`) · [calendar-engine.md](../calendar-engine.md) (`S03` — `DONE`)
  - [02-ui-ux-design.md](../../02-ui-ux-design.md) & [flows.md](../flows.md) (`U01` — `DONE`, `UX-F05`, `UX-F06`)
  - [design-system.md](../design-system.md) & [ADR-009.md](../../adr/ADR-009.md) (`U02` — `DONE`)
  - [SCR-00-shell.md](./SCR-00-shell.md) & [components.md](../components.md) (`U03` — `DONE`)
  - [interfaces.md](../interfaces.md) & [calendar-v1.yaml](../../../contracts/openapi/calendar-v1.yaml) (`S11` — `DONE`)
  - [routing-seo.md](../routing-seo.md) (`S12` — `DONE`) · [render-cache.md](../render-cache.md) (`S13` — `DONE`)
  - [assets/manifest.md](../assets/manifest.md) & [mockups/SCR-05/README.md](../mockups/SCR-05/README.md)
- **Ảnh mockup tham chiếu đã duyệt (`TASK/U08` §6):**
  - Desktop (`1440px` ref): [scr-05-converter-desktop.jpg](../mockups/SCR-05/scr-05-converter-desktop.jpg) (`978×703 px`, `78,895 bytes`, `sha256: 83d409777003e37c6e208e8e5aa7c255b4d57b5a9ebcf198fd6586f54e0b7e87`)
  - Mobile (`390px` ref): [scr-05-converter-mobile.jpg](../mockups/SCR-05/scr-05-converter-mobile.jpg) (`467×687 px`, `47,727 bytes`, `sha256: 7e2b94ffa60c5a0518a631013bc030c33640105bacc3a2879ca7dbabcd7ea2b6`)

---

## 1. Mục tiêu, Route, SEO & Liên kết `FR` / `AC`

| Hạng mục | Đặc tả Chính thức (`S11`, `S12`, `S13`, `U01`, `U03`, `TASK/U08`) |
|---|---|
| **Mục tiêu người dùng (`FR-05`)** | Người dùng chuyển đổi nhanh giữa **Dương lịch ↔ Âm lịch** theo chuẩn lịch Việt Nam (`Asia/Ho_Chi_Minh`, `UTC+7`), xử lý tường minh **tháng thường / tháng nhuận** (`isLeapMonth: boolean`), nhận thông báo lỗi rõ ràng gắn tại trường khi nhập sai ngày/tháng nhuận/phạm vi, và mở thẳng trang chi tiết lịch ngày (`SCR-02`) hoặc sao chép kết quả. |
| **Route Canonical (`S12`)** | `/doi-ngay-am-duong` (`200 OK`) · `<link rel="canonical" href="https://<SITE_URL>/doi-ngay-am-duong" />`. |
| **Biến thể & Xử lý lỗi (`S11`, `S12`)** | • `/doi-ngay-am-duong/` (trailing slash) → **`308 Permanent Redirect`** về `/doi-ngay-am-duong`.<br>• Tham số theo dõi (`?utm_*`) bị bỏ qua khỏi canonical.<br>• Route con lạ (`/doi-ngay-am-duong/abc`) → **`404 Not Found`** (`SCR-07 Invalid Route`, `noindex, nofollow`).<br>• Lỗi validate nhập liệu từ form UI gọi `/api/v1/calendar/convert/*` trả **`422 Unprocessable Entity`** JSON — **giữ nguyên URL `/doi-ngay-am-duong`**, gắn lỗi inline theo `error.fields`, không redirect và không tự sửa ngày sai.<br>• Lỗi `DATA_UNAVAILABLE` trên shell → **`503`** (`SCR-07 Fallback`, `Cache-Control: no-store`); lỗi `503`/`500` khi submit API → giữ nguyên form & input, hiển thị `StatusBanner` lỗi có nút `Thử lại`. |
| **Chính sách Index SEO (`S12` §5.2)** | Thuộc **Tầng 1 — Core Hubs**: `index, follow` trong Production (`ALLOW_INDEXING=true`) và có mặt trong `/sitemap-core.xml`. Staging luôn `noindex, nofollow`. |
| **Render & State (`S12`, `S13`)** | • **Server Component shell (`/doi-ngay-am-duong`):** Gọi trực tiếp `CalendarService.getMeta()` (và `ClockAdapter` từ `AppShell` để tạo link Header canonical), truyền `supportedSolarRange`, `verifiedSolarRange`, `rulesVersion`, `engineVersion` dưới dạng plain DTO xuống Client Island `ConverterWorkspace`.<br>• **Client Island (`ConverterForm` + `ConverterResult`):** Giữ input & kết quả ở **React Local Component State** (không nhồi input lên URL, `MASTER_DESIGN.md` §6.3; **Reload** khôi phục form sạch). Không gọi `new Date()` ở lần render đầu (chống SSR hydration mismatch).<br>• **Zero Calculation Duplication (`S11`, `TASK/U08` §6.5):** Mọi phép quy đổi và danh sách tháng âm đều gọi qua `TypedCalendarApiClient` tới `/api/v1/calendar/convert/*` và `/api/v1/calendar/lunar-months/{year}` dùng chung `CalendarEngine`. **Cấm** viết lại thuật toán âm lịch tại browser. |
| **JSON-LD (`S12` §6.2)** | `BreadcrumbList` **2 cấp** khớp 100% UI (`Trang chủ` `/` › `Đổi ngày âm dương`) + `WebPage` (`name`, `description`, `url`, `inLanguage: "vi-VN"`). Không gắn schema giả (`FAQPage`, `AggregateRating`, `Event`). |
| **Liên kết AC gốc** | `AC-05` (round-trip 2 chiều trên fixture, không tự đổi `31/02`, tháng nhuận tường minh `isLeapMonth` — cấm `month = 13`, lỗi ngày `30` ở tháng `29` ngày, xóa kết quả cũ khi sửa input, lỗi gắn cạnh trường & focus vào lỗi khi submit), `TASK/U08` AC 1–5, `FR-12` (Light Mode), `NFR-01`, `NFR-06`, `NFR-07`, `TC-008`, `TC-009`, `TC-010`, `TC-014`–`TC-017`. |

---

## 2. Wireframe, High-Fidelity Layout & Hiệu chỉnh Từ Mockup AI

### 2.1 Wireframe Cấu trúc Đọc & Bố cục Desktop vs Mobile

> **Quy ước `<h1>` (`SCR-00-shell.md` §5.1):** `SCR-05` có đúng **1 thẻ `<h1>`** là `"Đổi ngày âm dương"` ở đầu thẻ `ConverterForm`; tiêu đề thẻ kết quả `"Kết quả chuyển đổi"` dùng `<h2>` để giữ cây phân cấp `h1 > h2` liền mạch, không nhảy cấp.

#### A. Desktop (`>= 1024px`, tham chiếu `1440px`) — Bố cục Thẻ Đơn Căn Giữa (`max-width: 760px`)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Header SCR-00] BrandLogo (/) | Hôm nay | Lịch tháng | Lịch năm | Đổi ngày* | Lễ │
│                 (activeNav = "converter" — gạch chân đỏ dưới "Đổi ngày")     │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Breadcrumb] Trang chủ (/) › Đổi ngày âm dương  (2 cấp khớp JSON-LD)         │
├──────────────────────────────────────────────────────────────────────────────┤
│ <main id="main-content">                                                     │
│   <div class="lv-converter-column"> (max-width: 760px, margin: 0 auto)       │
│     ┌──────────────────────────────────────────────────────────────────────┐ │
│     │ <h1>📅 Đổi ngày âm dương</h1>               [Họa tiết AST-MOTIF-01]  │ │
│     │ ──────────────────────────────────────────────────────────────────── │ │
│     │ [Tabs role="tablist": ( Dương → Âm ) | ( Âm → Dương* ) ]             │ │
│     │                                                                      │ │
│     │ (3 cột đều trên Desktop >= 640px: grid-template-columns: repeat(3,1fr)) │
│     │  Ngày *                  Tháng *                 Năm *               │ │
│     │  [ DD (input numeric) ]  [ Tháng (select/opts) ] [ YYYY (input num) ] │ │
│     │  [Inline Error nếu có]   [Inline Error nếu có]   [Inline Error]      │ │
│     │                                                                      │ │
│     │ (Chỉ hiển thị khi tab === "lunar-to-solar":)                         │ │
│     │  Loại tháng *:  (●) Tháng thường   ( ) Tháng nhuận [note nếu có]     │ │
│     │  "Chọn đúng tháng âm lịch (nhuận chỉ bật khi năm có tháng nhuận)."   │ │
│     │                                                                      │ │
│     │          [  Đổi ngày (Primary)  ]    [  Đặt lại (Secondary)  ]       │ │
│     └──────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│     ┌──────────────────────────────────────────────────────────────────────┐ │
│     │ <h2>📄 Kết quả chuyển đổi</h2>                                       │ │
│     │ (aria-live="polite" — chỉ hiện 1 trong 4 trạng thái: Empty / Loading │ │
│     │  / Success / Error Banner — KHÔNG giữ kết quả cũ khi sửa input)      │ │
│     │                                                                      │ │
│     │ [Khi Success:]                                                       │ │
│     │  Đầu vào: Âm lịch 01/01/YYYY · Tháng thường (hoặc Tháng nhuận)       │ │
│     │  ──────────────────────────────────────────────────────────────────  │ │
│     │                    DD/MM/YYYY  (Đỏ son #A52B33, 36px Bold)           │ │
│     │              Thứ ... · Dương lịch (hoặc Âm lịch + nhãn nhuận)        │ │
│     │         [Badge Lễ nếu có] · [Can Chi nếu verified, không bịa]        │ │
│     │           [  Xem lịch ngày  ]      [ 📋 Sao chép ]                   │ │
│     └──────────────────────────────────────────────────────────────────────┘ │
│     [SourceNote: UTC+7 · supportedSolarRange · rulesVersion · /gioi-thieu]   │
│   </div>                                                                     │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Footer SCR-00] BrandLogo | Giới thiệu · Phương pháp & nguồn · Chính sách ·  │
│                 Báo lỗi dữ liệu | rulesVersion · verifiedSolarRange          │
└──────────────────────────────────────────────────────────────────────────────┘
```

#### B. Mobile Web (`360px`–`639px`, tham chiếu `390px`) — Xếp 1 Cột Toàn Chiều Rộng, Ẩn Họa tiết

```text
┌────────────────────────────────────────┐
│ [Header Mobile SCR-00] Lịch Việt  [☰]  │
├────────────────────────────────────────┤
│ [Breadcrumb] Trang chủ ›               │
│              Đổi ngày âm dương         │
├────────────────────────────────────────┤
│ <main id="main-content">               │
│   ┌──────────────────────────────────┐ │
│   │ <h1>📅 Đổi ngày âm dương</h1>    │ │
│   │ (Ẩn AST-MOTIF-01 dưới 768px)     │ │
│   │ ──────────────────────────────── │ │
│   │ [ Dương → Âm ] | [ Âm → Dương* ] │ │
│   │                                  │ │
│   │ Ngày *                           │ │
│   │ [ 31                           ] │ │
│   │ ⚠ Ngày âm lịch phải từ 1 đến 30. │ │
│   │                                  │ │
│   │ Tháng *                          │ │
│   │ [ 01                         ▼ ] │ │
│   │                                  │ │
│   │ Năm *                            │ │
│   │ [ 2026                         ] │ │
│   │                                  │ │
│   │ (Nếu Âm → Dương:)                │ │
│   │ Loại tháng *                     │ │
│   │ (●) Tháng thường  ( ) Tháng nhuận│ │
│   │ Chọn đúng tháng âm lịch.         │ │
│   │                                  │ │
│   │ [ ⇄ Đổi ngày ]   [ ↻ Đặt lại ]   │ │
│   │ (Mỗi nút cao >= 44px; ở 360px    │ │
│   │  nếu chật xếp 2 cột 50/50 hoặc   │ │
│   │  nút Chính full width trên       │ │
│   │  nút Đặt lại)                    │ │
│   └──────────────────────────────────┘ │
│                                        │
│   ┌──────────────────────────────────┐ │
│   │ <h2>📅 Kết quả chuyển đổi</h2>   │ │
│   │ [Empty / Loading / Success / Err]│ │
│   │ (Khi lỗi hoặc đang sửa input:    │ │
│   │  "Chưa có kết quả —              │ │
│   │   Nhập ngày và bấm Đổi ngày.")   │ │
│   └──────────────────────────────────┘ │
│   [SourceNote]                         │
├────────────────────────────────────────┤
│ [Footer SCR-00 ĐẦY ĐỦ]                 │
│ BrandLogo + 4 link thật (flex-wrap)    │
│ Disclaimer + rulesVersion + range      │
└────────────────────────────────────────┘
```

### 2.2 Bảng Hiệu chỉnh Bắt buộc Từ Mockup AI (`TASK/U08` §6)

Hai ảnh `scr-05-converter-desktop.jpg` và `scr-05-converter-mobile.jpg` là **tài liệu tham chiếu bố cục đã duyệt**, nhưng khi đặc tả và lập trình (`U12`, `W10`, `W11`) bắt buộc áp dụng **8 hiệu chỉnh sau**:

| STT | Điểm sai lệch / minh họa trên Mockup AI | Quy chuẩn Chuẩn hóa cho `SCR-05` |
|---|---|---|
| 1 | **Độ tương phản nút `Đổi ngày` trên `scr-05-converter-mobile.jpg`:** Ảnh mobile vẽ nút `Đổi ngày` nền xám nhạt `#B0B0B0` với chữ trắng `#FFFFFF` (tỷ lệ tương phản ~`2.18:1`, **FAIL WCAG 2.2 AA**). | **Khắc phục tuyệt đối (`TASK/U08` §6.5):** <br>• Khi nút đang trạng thái `disabled` (chỉ áp dụng khi đang `isSubmitting` hoặc đang tải danh sách tháng âm đầu vào): bắt buộc dùng token `U02` **`--lv-color-disabled-bg` (`#EFECE6`)** + chữ **`--lv-color-text-disabled` (`#767972`)** + viền `1px solid #E1DBD0` (hoặc trạng thái loading có spinner + chữ `"Đang đổi ngày..."`).<br>• Khi người dùng đang có lỗi nhập liệu (như `Ngày = 31`), nút `Đổi ngày` **giữ trạng thái bấm được (`Primary` `#A52B33` chữ `#FFFFFF`)** để người dùng có thể bấm `Đổi ngày` / nhấn `Enter` kích hoạt validate và tự động focus về trường lỗi đầu tiên (`AC-05.3`, `TASK/U08` §6.3). |
| 2 | **Badge `"Minh họa"` & dữ liệu mẫu cố định (`01/01/2026` → `17/02/2026`):** Mockup gắn nhãn `"Minh họa"` trên cả 2 card và hiển thị kết quả tĩnh. | Bỏ hoàn toàn nhãn `"Minh họa"` trên production (`W10`/`W11`). **Cấm tuyệt đối** hardcode cặp `01/01/2026` → `17/02/2026` hay bất kỳ công thức đổi ngày nào ở client; 100% kết quả do `CalendarEngine` trả qua `/api/v1/calendar/convert/*`. |
| 3 | **Breadcrumb thiếu chữ `"âm dương"`:** Cả 2 mockup ghi `Trang chủ / Đổi ngày`. | Chuẩn hóa **2 cấp khớp `02-ui-ux-design.md` §3.3 & JSON-LD `BreadcrumbList` (`S12` §6.2)**: `Trang chủ` (`/`) › `Đổi ngày âm dương` (`aria-current="page"`, không link). |
| 4 | **Họa tiết `AST-MOTIF-01` trên Mobile:** `scr-05-converter-mobile.jpg` vẫn vẽ họa tiết mây ở góc trên phải card. | Chỉ hiển thị họa tiết tiết chế (`opacity <= 0.15`, `aria-hidden="true"`) trên `>= 768px` (Desktop/Tablet); **ẩn hoàn toàn dưới `768px`** (`360px`/`390px`) để giữ thoáng cho tiêu đề `<h1>Đổi ngày âm dương</h1>`. |
| 5 | **Kiểu điều khiển nhập liệu cho phép kiểm chứng biên & ngày sai:** Mockup vẽ icon mũi tên dropdown (`<select>`) ở cả 3 ô `Ngày`, `Tháng`, `Năm`, nhưng ở Mobile lại hiển thị giá trị `Ngày = 31` lỗi cho âm lịch. | Chuẩn hóa control rõ ràng cho kiểm thử `AC-05`:<br>• `Ngày` & `Năm`: dùng `<input type="text" inputMode="numeric" pattern="[0-9]*" />` (cho phép nhập tự do số ngày `31` của tháng 2 hoặc năm ngoài phạm vi để kiểm chứng rule **không tự normalize** và báo lỗi đúng field).<br>• `Tháng`: dùng `<select>` (`1`..`12`, **cấm** option `13`) — riêng chiều `Âm → Dương` đi kèm `Loại tháng` kiểm tra trực tiếp dữ liệu từ `/api/v1/calendar/lunar-months/{year}`.<br>• Toàn bộ input/select đạt `min-height: 44px`, font `>= 16px` trên Mobile để tránh iOS Safari tự zoom. |
| 6 | **Nút `Đổi ngày` / `Đặt lại` & `Xem lịch ngày` / `Sao chép` ở `360px`:** Mobile mockup xếp 2 nút ngang nhau khá sát viền. | Ở `>= 390px`: 2 nút cạnh nhau `grid-template-columns: 1fr 1fr; gap: 12px` (`min-height: 44px`). Ở `< 385px` (`360px`): chuyển xếp **1 cột hoặc `flex-wrap`** (`Đổi ngày` / `Xem lịch ngày` lên trên `full-width`, `Đặt lại` / `Sao chép` bên dưới) để nhãn tiếng Việt + icon không bị bóp nghẹt. |
| 7 | **Kết quả chuyển đổi thiếu Can Chi (khi `verified`) / Ngày lễ & Trạng thái `Sao chép`:** Desktop mockup chỉ hiện ngày + thứ. | Bổ sung hiển thị nhất quán theo `SolarToLunarConversionDto` / `LunarToSolarConversionDto`: `lunarLabelVi` (nổi bật nhãn `"Tháng nhuận"` khi `isLeapMonth === true`), danh sách `holidays` (nếu có), `canChi` (**chỉ** khi `status === "verified"`, kèm disclaimer ngắn; nếu `unavailable` thì không hiển thị giá trị giả), và phản hồi `Sao chép` (`"Đã sao chép."` hoặc fallback copy thủ công). |
| 8 | **Footer `SCR-00`:** Mockup thiếu disclaimer văn hóa, `rulesVersion` và phạm vi năm hỗ trợ. | **Kế thừa nguyên vẹn Footer `U03` ([SCR-00-shell.md §3.5](./SCR-00-shell.md#35-footer-scr-00)):** `BrandLogo` + 4 link thật (`/gioi-thieu`, `/gioi-thieu#nguon-du-lieu`, `/chinh-sach`, `/gioi-thieu#lien-he`) + disclaimer + `rulesVersion` + `verifiedSolarRange` / `supportedSolarRange`. |

### 2.3 Ma trận Responsive tại 5 Mốc Kiểm thử (`360`, `390`, `768`, `1024`, `1440px`)

| Mốc Viewport | Bố cục Form & Kết quả | Grid Input (`Ngày`, `Tháng`, `Năm`) | Nút Hành động & Touch Target | `AST-MOTIF-01` & Header/Footer | Bảo vệ Tràn ngang (`NFR-07`) |
|---|---|---|---|---|---|
| **`360px`** (`xs` hẹp) | 1 cột toàn chiều rộng, padding trang `12px`, padding card `16px`. | Xếp **1 cột** (`1fr`) dọc từ trên xuống (`Ngày` → `Tháng` → `Năm` → `Loại tháng`), mỗi input `min-height: 44px`, font `16px`. | Xếp **1 cột** (`Đổi ngày` trên, `Đặt lại` dưới; `Xem lịch ngày` trên, `Sao chép` dưới), `min-height: 44px`. | Mobile Top Bar + Drawer (`U03`), **ẩn `AST-MOTIF-01`**, Footer wrap 2 hàng. | `0` tràn ngang (`scrollWidth <= clientWidth`), `min-width: 0`, thông báo lỗi tự xuống dòng sạch. |
| **`390px`** (`xs`, Mobile ref) | Khớp `scr-05-converter-mobile.jpg`: 1 cột, padding trang `16px`, padding card `16px`. | Xếp **1 cột** dọc (`Ngày`, `Tháng`, `Năm` full width, cao `44px`, nhãn `*` rõ, thông báo lỗi ngay dưới input). | 2 nút cạnh nhau (`1fr 1fr`, `gap: 10px`, `min-height: 44px`), sửa contrast nút disabled `#EFECE6`/`#767972`. | Mobile Top Bar + Drawer (`U03`), **ẩn `AST-MOTIF-01`**, Footer `U03` đầy đủ. | Kiểm tra radio `Tháng thường` / `Tháng nhuận` wrap an toàn nếu kèm badge trạng thái. |
| **`768px`** (`md`, Tablet) | Card căn giữa `max-width: 680px`, padding card `24px`. | **3 cột ngang** (`repeat(3, minmax(0, 1fr))`, `gap: 12px`); lỗi dưới từng cột không làm lệch dòng nhãn của cột khác (`align-items: start`). | 2 nút căn giữa `min-width: 160px`, `min-height: 44px`. | Mobile Top Bar + Drawer (`< 1024px`), `AST-MOTIF-01` hiện nhẹ góc phải card. | `scrollWidth <= clientWidth`. |
| **`1024px`** (`lg`, Desktop nhỏ) | Card căn giữa `max-width: 740px`, padding card `24px–28px`. | **3 cột ngang** (`repeat(3, minmax(0, 1fr))`, `gap: 16px`). | 2 nút căn giữa `min-width: 180px`, `min-height: 44px`. | Desktop Header 5 mục (`activeNav="converter"`), `AST-MOTIF-01` góc phải. | Đảm bảo 5 mục nav Desktop không rớt 2 dòng. |
| **`1440px`** (`xl`, Desktop ref) | Khớp `scr-05-converter-desktop.jpg`: container `1240px`, cột nội dung `max-width: 760px` căn giữa, padding card `32px`. | **3 cột ngang** (`repeat(3, minmax(0, 1fr))`, `gap: 16px`), `Loại tháng` nằm ngay dưới hàng input khi ở tab `Âm → Dương`. | 2 nút căn giữa (`gap: 16px`, `min-width: 180px`, `min-height: 44px`). | Desktop Header `72px` + `AST-MOTIF-01` tiết chế + Footer `U03` đầy đủ. | `CLS <= 0.1` khi chuyển giữa 2 tab hoặc giữa Empty ↔ Result. |

---

## 3. Đặc tả Chi tiết Từng Khối UI & Luồng Tương tác 2 Chiều

### 3.1 `AppShell` (`SCR-00`) trên Trang Đổi ngày `/doi-ngay-am-duong`
- **`activeNav = "converter"`:** Mục `Đổi ngày` trên Desktop Header gắn `aria-current="page"`, chữ `#A52B33` Bold `700` + gạch chân `2px solid #A52B33` (Mobile Drawer nền `#F9E9E8` + viền nhấn).
- **`Breadcrumb` (2 cấp đồng bộ `BreadcrumbList` JSON-LD `S12` §6.2):**
  1. `Trang chủ` → `/`
  2. `Đổi ngày âm dương` → *(text `<span>`, `aria-current="page"`, không link)*
- **Không hiển thị `DateNavigator` ở shell (`SCR-00-shell.md` §3.4):** Nhường toàn bộ vùng nhìn đầu tiên (`above the fold`) cho thẻ `ConverterForm` & `ConverterResult`.
- **`Footer`:** Kế thừa **100%** `Footer` từ [SCR-00-shell.md §3.5](./SCR-00-shell.md#35-footer-scr-00).

### 3.2 `ConverterForm` — Điều khiển Chuyển Chiều & Trường Nhập liệu (`AC-05.1`–`AC-05.4`)

1. **Thanh chuyển chiều (`role="tablist"`, `aria-label="Chiều chuyển đổi lịch"`):**
   - Gồm đúng 2 tab (`role="tab"`, `aria-selected`, `aria-controls="converter-panel"`):
     1. **`Dương → Âm`** (`direction = "solar-to-lunar"`, mặc định khi tải trang).
     2. **`Âm → Dương`** (`direction = "lunar-to-solar"`).
   - **Quy tắc bàn phím trên Tablist:** Hỗ trợ `Tab` vào tab đang chọn, phím mũi tên **`ArrowLeft` / `ArrowRight`** (và `Home` / `End`) để chuyển giữa 2 tab chuẩn WAI-ARIA Tabs Pattern, hoặc `Enter`/`Space` kích hoạt tab.
   - **Khi chuyển tab:**
     - **Xóa ngay lập tức** kết quả chuyển đổi cũ (`status = "empty"`, `result = null`).
     - Xóa toàn bộ thông báo lỗi cũ (`fieldErrors = {}`, `formError = null`).
     - Nếu chuyển sang `Âm → Dương` và trường `Năm` đã có giá trị hợp lệ trong `[minSolarYear - 1 .. maxSolarYear]`, kích hoạt nạp `GET /api/v1/calendar/lunar-months/{lunarYear}` (nếu chưa có trong cache phiên).
2. **Các trường nhập liệu dùng `<label for="...">` thật (bắt buộc có dấu `*` + `aria-required="true"`):**
   - **`Ngày` (`id="lv-conv-day"`):** `<input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={2} autoComplete="off" />`, gợi ý nhập `1..31` (Dương → Âm) hoặc `1..30` (Âm → Dương).
   - **`Tháng` (`id="lv-conv-month"`):** `<select>` gồm 12 lựa chọn `01`..`12` (cộng option rỗng mặc định `"Chọn tháng"` nếu form khởi tạo trống). **Cấm tuyệt đối** giá trị `13` (`month` luôn thuộc `1..12`).
     - Khi ở tab `Âm → Dương` và đã nạp `LunarMonthsDto` cho `lunarYear` đang nhập: giữ nguyên 12 số tháng `1..12` và hiển thị gợi ý phụ trên option (vd: `"Tháng 6 (có tháng nhuận)"` hoặc `"Tháng 11 (có tháng nhuận, tối đa 30 ngày)"`) — hoặc đồng bộ trực tiếp với radio `Loại tháng` bên dưới.
   - **`Năm` (`id="lv-conv-year"`):** `<input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={4} autoComplete="off" />`, kèm dòng trợ giúp phạm vi: `"Phạm vi dương lịch hỗ trợ: {minSolarYear}–{maxSolarYear}"` (`aria-describedby`).
3. **Bộ chọn `Loại tháng` (`isLeapMonth: boolean`) — CHỈ hiển thị ở tab `Âm → Dương` (`TASK/U08` §6.2):**
   - Dùng `<fieldset>` + `<legend>Loại tháng *</legend>` chứa 2 radio buttons (`min-height: 44px` vùng chạm label):
     1. **`Tháng thường`** (`value="regular"`, tương ứng `isLeapMonth = false`).
     2. **`Tháng nhuận`** (`value="leap"`, tương ứng `isLeapMonth = true`).
   - **Quy tắc chống mơ hồ tháng nhuận (`AC-05.2`, `TASK/U08` §6.2):**
     - **Ẩn hoàn toàn** khỏi DOM (hoặc không render) khi đang ở tab `Dương → Âm`.
     - Chỉ cho phép chọn `Tháng nhuận` khi `LunarMonthsDto` của `lunarYear` đang nhập xác nhận **tháng `month` thực sự có tháng nhuận** (`months.some(m => m.month === selectedMonth && m.isLeapMonth === true)`).
     - Nếu `lunarYear` đã tải `LunarMonthsDto` và tháng đang chọn **không** có bản nhuận:
       - Tùy chọn `Tháng nhuận` chuyển `disabled` (`aria-disabled="true"`), kèm dòng giải thích rõ: *"Năm âm lịch {year} không có tháng {month} nhuận."*
       - **Xử lý khi đổi `Năm` hoặc `Tháng` trong lúc đang chọn `Tháng nhuận`:** Nếu cặp `(newYear, newMonth)` mới không có tháng nhuận đó, **tuyệt đối không âm thầm tự chuyển về `Tháng thường` (`false`)**. Thay vào đó, đặt trạng thái lựa chọn về **`null` (chưa chọn lại)** và hiển thị lỗi/cảnh báo ngay tại trường `Loại tháng`: *"Năm {newYear} không có tháng {newMonth} nhuận. Vui lòng chọn lại Tháng thường hoặc đổi tháng/năm khác."* (`components.md` §3.7, `flows.md` §2.6).
     - Khi chuyển sang tab `Âm → Dương` ban đầu (trước khi có năm nhuận nào được chọn), mặc định chọn `Tháng thường` (`isLeapMonth = false`) **chỉ khi** chưa có lựa chọn `leap` trước đó — nếu người dùng chủ động sửa năm/tháng làm mất tháng nhuận đang chọn thì bắt buộc reset về `null` và yêu cầu xác nhận lại.
     - Khi gửi lên API `/api/v1/calendar/convert/lunar-to-solar`, bắt buộc truyền `isLeapMonth=0` hoặc `isLeapMonth=1` đúng theo `D-S11-02`.
4. **Cặp nút hành động dưới form:**
   - **`Đổi ngày`** (`type="submit"`, biến thể `Primary` `#A52B33`):
     - Luôn giữ ở trạng thái nhấn được khi người dùng đang chỉnh sửa hoặc sau khi có lỗi nhập liệu (để nhấn `Enter` hoặc click `Đổi ngày` chạy kiểm tra và focus vào lỗi đầu tiên).
     - Chỉ chuyển `disabled` (`#EFECE6` / `#767972`) + `"Đang đổi ngày..."` trong lúc request đang chờ (`status === "loading"`).
   - **`Đặt lại`** (`type="button"`, biến thể `Secondary` viền `#A52B33`):
     - Xóa toàn bộ giá trị form về trạng thái ban đầu sạch (`day = ""`, `month = ""`, `year = ""`, `monthType = "regular"` nếu ở tab âm → dương), xóa mọi `fieldErrors`, xóa `result` (`status = "empty"`), hủy mọi request đang chạy qua `AbortController`, và đưa focus về trường `Ngày`.

### 3.3 Chính sách Validation Chặt chẽ, Không Normalize & Focus Management (`AC-05.3`, `TASK/U08` §6.3)

| Lớp kiểm tra | Tình huống cụ thể | Mã lỗi / Nguồn | Trường gắn lỗi (`field`) & Thông điệp Tiếng Việt |
|---|---|---|---|
| **1. Thiếu / Sai định dạng nhập (Client pre-check trước HTTP)** | Để trống `Ngày`, `Tháng`, `Năm`, hoặc `Loại tháng` (`null` sau khi mất tháng nhuận), hoặc nhập chữ/số thập phân/số `<= 0` | Client UX Validation (khớp `Zod` `S11`) | Gắn đúng trường tương ứng (`day`, `month`, `year`, `isLeapMonth`):<br>• *"Vui lòng nhập ngày."* / *"Ngày phải là số nguyên từ 1 đến 31."*<br>• *"Vui lòng chọn tháng."*<br>• *"Vui lòng nhập năm gồm 4 chữ số."*<br>• *"Vui lòng chọn lại loại tháng (Tháng thường hoặc Tháng nhuận)."* |
| **2. Ngày dương không tồn tại (`INVALID_DATE`)** | `31/02/2026`, `30/02/2024`, `29/02/2025`, `29/02/1900`, `29/02/2100`, `31/04/2026` | Server `422 INVALID_DATE` *(kèm pre-check `daysInSolarMonth` thuần Gregorian hoặc gửi thẳng API, tuyệt đối **không** tự đổi thành `03/03`)* | `field: "day"` (`aria-invalid="true"`): *"Ngày {D} không tồn tại trong tháng {M} năm {Y}."* **Giữ nguyên giá trị người dùng đã gõ.** |
| **3. Ngoài phạm vi hỗ trợ (`OUT_OF_SUPPORTED_RANGE`)** | Dương lịch: `1850-05-01`, `1900-12-31`, `2101-01-01`, `2200-01-01` (với range `1901–2100`).<br>Âm lịch: năm âm `1890`, hoặc ngày âm ở biên `1900`/`2100` quy đổi ra ngày dương ngoài `[minSolarYear..maxSolarYear]`. | Server `422 OUT_OF_SUPPORTED_RANGE` | `field: "year"` (hoặc `range` banner nếu do biên chuyển đổi âm→dương): *"Ngày nằm ngoài phạm vi năm hỗ trợ ({minSolarYear}–{maxSolarYear})."* |
| **4. Tháng nhuận không tồn tại (`INVALID_LEAP_MONTH`)** | Gửi `isLeapMonth=1` cho năm/tháng không có tháng nhuận (vd: `year=2026&month=6&day=15&isLeapMonth=1`) | Server `422 INVALID_LEAP_MONTH` | `field: "isLeapMonth"`: *"Năm âm lịch {year} không có tháng {month} nhuận."* |
| **5. Ngày âm vượt độ dài tháng (`INVALID_LUNAR_DAY`)** | Ngày `31` âm lịch, hoặc ngày `30` âm trong tháng âm thiếu chỉ có `29` ngày | Server `422 INVALID_LUNAR_DAY` | `field: "day"`: *"Ngày âm lịch phải từ 1 đến 30."* (hoặc *"Tháng {M} âm lịch năm {Y} chỉ có 29 ngày."*) |

- **Quy tắc Focus & Aria khi Lỗi (`AC-05.3`):**
  1. Mỗi trường nhập có `<p id="err-{field}" class="lv-field-error" role="status">` đặt ngay bên dưới input, chữ `#B42318` kèm icon cảnh báo `16px`.
  2. Input lỗi gắn `aria-invalid="true"` và `aria-describedby="err-{field}"` (nền nhẹ `#FDECEC`, viền `2px solid #B42318`).
  3. Khi người dùng nhấn **`Đổi ngày`** (hoặc `Enter`) và phát hiện ≥ 1 lỗi (từ client validation hoặc HTTP `422`), trình duyệt **tự động chuyển focus (`element.focus()`) vào trường lỗi đầu tiên** theo thứ tự `day` → `month` → `year` → `isLeapMonth`.

### 3.4 Chống Hiểu Nhầm Kết quả Cũ & Race Condition (`AC-05.4`, `TASK/U08` §6.4)

1. **Xóa kết quả cũ ngay lập tức (`Immediate Stale Clear`):**
   - Trong cùng sự kiện `onChange` của bất kỳ trường nào (`Ngày`, `Tháng`, `Năm`, `Loại tháng`), hoặc khi nhấn chuyển tab `Dương → Âm` / `Âm → Dương`, hoặc nhấn `Đặt lại`:
     - Đặt ngay `conversionState = { status: "empty" }` (xóa `result` khỏi DOM).
     - Xóa lỗi riêng của trường đang được người dùng sửa (`fieldErrors[changedField] = undefined`) để giảm nhiễu khi nhập lại.
   - Nhờ vậy **không bao giờ** xảy ra tình huống trên màn hình đang hiển thị input ngày mới nhưng bên dưới vẫn còn kết quả ngày cũ (`AC-05.4`).
2. **Chỉ bật CTA `Xem lịch ngày` & `Sao chép` khi `status === "success"`:**
   - Khi `status !== "success"` (`empty`, `loading`, `validation-error`, `api-error`, `out-of-range`), vùng kết quả **không** render nút `Xem lịch ngày` hay `Sao chép` của lần chuyển đổi trước.
3. **Chống Race Condition (`AbortController` + Monotonic `requestId`):**
   - Quản lý hai bộ đếm độc lập:
     - **`convertRequestSeqRef` + `convertAbortRef`:** Mỗi lần submit `Đổi ngày` mới → gọi `convertAbortRef.current?.abort()`, tăng `const reqId = ++convertRequestSeqRef.current`, tạo `AbortController` mới. Khi response về (thành công hoặc lỗi), chỉ cập nhật state nếu `!controller.signal.aborted && reqId === convertRequestSeqRef.current`.
     - **`lunarMonthsRequestSeqRef` + `lunarMonthsAbortRef`:** Khi người dùng gõ nhanh `Năm âm` (vd gõ `2` → `20` → `203` → `2033`), chỉ gọi `/api/v1/calendar/lunar-months/{year}` khi `year` đủ 4 chữ số hợp lệ trong `[minSolarYear - 1 .. maxSolarYear]` (debounce nhẹ `200ms` hoặc onBlur/4-digit match), hủy request cũ bằng `AbortController`, và chỉ áp dụng response có `reqId === lunarMonthsRequestSeqRef.current` (kết hợp cache client `Map<"year:rulesVersion", LunarMonthsDto>` để không gọi lặp).

---

## 4. Ma trận 6 Trạng thái UI & Data Mapping (`S11`, `TASK/U08` §6.4)

### 4.1 Bảng 6 Trạng thái Đầy đủ của `SCR-05`

| STT | Trạng thái (`status`) | Điều kiện Kích hoạt | Hiển thị ở Form & Vùng `Kết quả chuyển đổi` | Hành vi Bàn phím / CTA |
|---|---|---|---|---|
| 1 | **`Empty` (`idle`)** | Mới mở `/doi-ngay-am-duong`, vừa bấm `Đặt lại`, vừa đổi tab, hoặc vừa chỉnh sửa input sau một kết quả cũ. | Thẻ Kết quả hiển thị trạng thái rỗng sạch: icon lịch xám `#767972`, tiêu đề `"Chưa có kết quả"`, hướng dẫn `"Nhập ngày, tháng, năm và bấm Đổi ngày để xem kết quả."` (xóa hoàn toàn dữ liệu cũ). | Không có CTA `Xem lịch ngày` hay `Sao chép`. |
| 2 | **`Loading` (`submitting`)** | Đang gọi `/api/v1/calendar/convert/*` *(hoặc hiển thị spinner nhỏ cạnh `Tháng` khi đang nạp `/lunar-months/{year}`)*. | Nút `Đổi ngày` chuyển `disabled` (`#EFECE6`/`#767972`) + `"Đang đổi ngày..."`; Thẻ Kết quả hiển thị `Skeleton` giữ đúng chiều cao thẻ kết quả (tránh `CLS <= 0.1`, tĩnh khi `prefers-reduced-motion`). | Bấm `Đặt lại` vẫn hoạt động để hủy request đang chờ qua `AbortController`. |
| 3 | **`Success` (`valid`)** | API trả `200 OK` với `SolarToLunarConversionDto` hoặc `LunarToSolarConversionDto` khớp `Zod` schema & `reqId` mới nhất. | Hiển thị đầy đủ theo §4.2: tóm tắt đầu vào, **ngày đích lớn** (`tabular-nums`, đỏ son `#A52B33`), **thứ**, **nhãn âm/dương + badge `Tháng nhuận` (nếu `isLeapMonth`)**, lễ trong ngày (nếu có), Can Chi (chỉ nếu `verified`), và 2 CTA `Xem lịch ngày` + `Sao chép`. | `aria-live="polite"` công bố kết quả mới; bật `Xem lịch ngày` (`<Link href={dayDetailPath}>`) & `Sao chép`. |
| 4 | **`Validation Error` (`422` Field)** | Client pre-check thất bại hoặc API trả `422` (`INVALID_DATE`, `INVALID_LUNAR_DAY`, `INVALID_LEAP_MONTH`, `INVALID_QUERY_PARAM`). | Giữ nguyên giá trị người dùng đã nhập; gắn viền đỏ `#B42318` + thông báo lỗi ngay dưới từng trường (`error.fields`); Thẻ Kết quả giữ trạng thái trống nhắc kiểm tra lại ngày đã nhập (khớp `scr-05-converter-mobile.jpg`). | Tự động **focus vào trường lỗi đầu tiên**. |
| 5 | **`Out-of-Range` (`422`)** | API trả `422 OUT_OF_SUPPORTED_RANGE` (năm nhập ngoài `[minSolarYear..maxSolarYear]`, hoặc ngày âm biên quy đổi vượt ra ngoài biên dương). | Gắn lỗi tại trường `Năm` (hoặc `StatusBanner tone="warning"` trong vùng kết quả nếu năm âm biên hợp lệ nhưng ngày dương đầu ra vượt biên), nêu rõ dải hỗ trợ `{minSolarYear}–{maxSolarYear}`. | Focus vào trường `Năm` (hoặc giữ vùng lỗi rõ ràng); không hiển thị ngày giả ngoài phạm vi. |
| 6 | **`API / Network Error` (`500` / `503` / `429` / `TIMEOUT` / `CONTRACT_MISMATCH`)** | Mất mạng, timeout (`5000ms`), `429 RATE_LIMITED`, `503 DATA_UNAVAILABLE`, `500 INTERNAL_ERROR`, hoặc schema không khớp. | Hiển thị `StatusBanner tone="error"` (`role="alert"`) trong vùng Kết quả:<br>• `429`: *"Bạn đã thao tác quá nhanh. Vui lòng chờ giây lát rồi thử lại."*<br>• `503`/`500`/Mạng: *"Chưa thể đổi ngày lúc này. Vui lòng thử lại."* (kèm `requestId` ngắn nếu có, **0 stack trace**, **0 tính nhẩm dự phòng JS**). | Nút **`Thử lại`** gọi lại chính payload vừa gửi; input người dùng giữ nguyên. |

### 4.2 Data Mapping cho `ConverterResult` (`S11` & `calendar-v1.yaml`)

| Thành phần hiển thị trong `ConverterResult` | Chiều `Dương → Âm` (`SolarToLunarConversionDto`) | Chiều `Âm → Dương` (`LunarToSolarConversionDto`) | Quy tắc Hiển thị & Nguồn |
|---|---|---|---|
| **Dòng tóm tắt đầu vào** | `"Dương lịch: {DD}/{MM}/{YYYY}"` (`solar`) | `"Âm lịch: {DD}/{MM}/{YYYY} · {isLeapMonth ? 'Tháng nhuận' : 'Tháng thường'}"` (`lunar`) | Khớp `scr-05-converter-desktop.jpg`; ghi rõ thường/nhuận. |
| **Ngày kết quả chính (Số lớn `#A52B33`, `32px–36px` Bold `tabular-nums`)** | `"{DD}/{MM}/{YYYY}"` từ `lunar` + pill **`Tháng nhuận`** (nếu `lunar.isLeapMonth === true`, nền `#F7F0E2`, chữ `#7B5822`) | `"{DD}/{MM}/{YYYY}"` từ `solar` | **Cấm** dùng `month = 13`; lấy 100% từ DTO server. |
| **Dòng phụ diễn giải (`lunarLabelVi` & Thứ)** | `"{WeekdayVi(weekday)} · {lunarLabelVi}"` *(vd: `Thứ Hai · Mùng 1 tháng Giêng năm 1985`)* | `"{WeekdayVi(weekday)} · Dương lịch"` + dòng nhỏ `"{lunarLabelVi}"` | Chuỗi `lunarLabelVi` do Engine định dạng sẵn (`S11`). |
| **Ngày lễ trong ngày (nếu `holidays.length > 0`)** | Render danh sách `Badge` + `occurrence.title` từ `holidays` | Render danh sách `Badge` + `occurrence.title` từ `holidays` | Chỉ gắn `"Ngày nghỉ chính thức"` khi `isOfficialDayOff === true`; ẩn khối nếu `[]`. |
| **Can Chi (có điều kiện `FR-07`)** | Chỉ render nếu `canChi.status === "verified"`: `"Ngày {value.day} · Tháng {value.month} · Năm {value.year}"` + ghi chú tham khảo | Tương tự (`canChi.status === "verified"`) | Nếu `canChi.status === "unavailable"`: không hiển thị Can Chi giả (có thể ẩn gọn hoặc gắn link `/gioi-thieu#van-hoa`). |
| **CTA `Xem lịch ngày`** | `<Link href={dayDetailPath}>` (`/lich-ngay/YYYY-MM-DD`) | `<Link href={dayDetailPath}>` (`/lich-ngay/YYYY-MM-DD`) | Nút `Primary`, `min-height: 44px`, mở `SCR-02` (`UX-F02`). |
| **CTA `Sao chép`** | Copy chuỗi tiếng Việt chuẩn + URL tuyệt đối `https://<SITE_URL>{dayDetailPath}` | Copy chuỗi tiếng Việt chuẩn + URL tuyệt đối `https://<SITE_URL>{dayDetailPath}` | Dùng `navigator.clipboard.writeText(...)`: thành công hiện `"Đã sao chép."`; thất bại hiện `"Không thể sao chép tự động. Bạn có thể sao chép kết quả."` kèm vùng text chọn sẵn (`MASTER_DESIGN.md` §13). |
| **Phiên bản & Nguồn (`SourceNote`)** | `rulesVersion`, `supportedSolarRange`, `UTC+7` | `rulesVersion`, `supportedSolarRange`, `UTC+7` | Luôn ghi rõ ngày chuyển đổi theo giờ Việt Nam (`Asia/Ho_Chi_Minh`) và link `/gioi-thieu#nguon-du-lieu`. |

---

## 5. Accessibility, Keyboard, Touch & Non-JS SSR (`AC-05`, `NFR-06`, `NFR-07`)

1. **Heading Hierarchy (`SCR-00-shell.md` §5.1):**
   - `<h1>`: `"Đổi ngày âm dương"` (duy nhất 1 thẻ `<h1>` trên trang).
   - `<h2>`: `"Kết quả chuyển đổi"` (đặc tả vùng kết quả, liền mạch `h1 > h2`).
2. **Thứ tự Tab & Bàn phím:**
   - `Skip link` → `Header` → `Breadcrumb` → `Tablist (Dương → Âm | Âm → Dương)` → `Ngày` → `Tháng` → `Năm` → `Loại tháng` (khi ở `Âm → Dương`) → `Đổi ngày` → `Đặt lại` → *(khi có kết quả)* `Xem lịch ngày` → `Sao chép` → `SourceNote` → `Footer`.
   - Mọi trường nhập hỗ trợ `Enter` để submit form (`<form onSubmit={...}>`).
3. **Vùng chạm & Tương phản WCAG 2.2 AA (`U02`):**
   - Tất cả tab, input, select, label radio (`Tháng thường`/`Tháng nhuận`), nút `Đổi ngày`, `Đặt lại`, `Xem lịch ngày`, `Sao chép` đạt chiều cao tối thiểu **`44px`**.
   - Focus ring thống nhất: `2px solid #1268B3; outline-offset: 2px`.
   - Cặp màu kiểm chứng:
     - Chữ chính `#232522` trên `#FFFFFF` = `15.45:1`.
     - Chữ tab active `#A52B33` trên `#F9E9E8` = `5.96:1`.
     - Chữ lỗi `#B42318` trên `#FFFFFF` = `6.07:1` / trên `#FDECEC` = `5.76:1`.
     - Nút chính `#FFFFFF` trên `#A52B33` = `7.02:1`.
     - Nút disabled `#767972` trên `#EFECE6` = đạt tiêu chuẩn nhận diện control disabled (`TASK/U08` §6.5, thay thế lỗi chữ trắng trên xám nhạt của mockup Mobile).
     - Nhãn `Tháng nhuận` `#7B5822` trên `#F7F0E2` = `5.68:1`.
   - Tôn trọng `@media (prefers-reduced-motion: reduce)` (tắt animation skeleton và chuyển tab).
4. **SSR HTML & Progressive Disclosure (`TC-017`):**
   - Server render sẵn toàn bộ vỏ trang, Breadcrumb, `<h1>`, giải thích phạm vi hỗ trợ (`minSolarYear–maxSolarYear`), và link điều hướng chính trong HTML SSR. (Chú ý: theo `S12`/`S13`, chức năng tính đổi ngày tương tác thuộc Client Island gọi same-origin `/api/v1/calendar/*` để không duplicate engine ở browser; khi JS chưa tải xong hoặc disabled, biểu mẫu không trả kết quả giả và có hướng dẫn/liên kết tới lịch ngày/tháng/năm SSR).

---

## 6. Checklist Tự kiểm tra Acceptance Criteria (`TASK/U08` & `PLAN TASK.md`)

- [x] **AC 1 — Không mơ hồ tháng nhuận:** Chỉ hiển thị bộ chọn `Tháng thường` / `Tháng nhuận` (`isLeapMonth: boolean`) ở chiều `Âm → Dương`; cấm `month = 13`; lấy danh sách tháng nhuận thực tế từ `/api/v1/calendar/lunar-months/{year}`; khi đổi năm/tháng làm mất tháng nhuận đang chọn thì gỡ chọn/báo lỗi tại trường (`null`), tuyệt đối không âm thầm chuyển sang tháng thường.
- [x] **AC 2 — Error gắn field:** Lỗi định dạng, ngày dương không tồn tại (`31/02`, `29/02/1900`), ngày âm vượt độ dài (`30` ở tháng 29 ngày, `31`), tháng nhuận không tồn tại, và ngoài phạm vi hỗ trợ (`422`) đều giữ nguyên input (không normalize), gắn `aria-invalid="true"` + `aria-describedby="err-{field}"` ngay dưới trường tương ứng, và tự động focus vào trường lỗi đầu tiên khi submit.
- [x] **AC 3 — Result cũ không gây hiểu nhầm:** Mọi thay đổi trên bất kỳ ô nhập nào (`Ngày`, `Tháng`, `Năm`, `Loại tháng`), đổi tab chiều chuyển đổi, hoặc bấm `Đặt lại` đều xóa ngay `result` cũ về `Empty`; chỉ bật `Xem lịch ngày` & `Sao chép` khi `status === "success"`; xử lý race condition bằng `AbortController` + monotonic `requestId`.
- [x] **AC 4 — Bàn phím / Touch sử dụng được:** Đầy đủ `<label for>` thật, `role="tablist"` hỗ trợ `ArrowLeft`/`ArrowRight`, `Enter` submit, touch target `>= 44px`, focus ring `#1268B3`, tương phản WCAG 2.2 AA (đã sửa lỗi contrast nút disabled trên mockup Mobile), không tràn ngang `360px`–`1440px`.
- [x] **AC 5 — Form Desktop / Mobile approved:** Khớp bố cục 2 ảnh mockup đã được Chủ dự án phê duyệt (`scr-05-converter-desktop.jpg`, `scr-05-converter-mobile.jpg`), kèm bảng 8 điểm hiệu chỉnh chuẩn hóa (contrast nút disabled, bỏ `"Minh họa"`, chuẩn hóa Breadcrumb 2 cấp, ẩn `AST-MOTIF-01` `< 768px`, thêm Footer `U03`, cấm hardcode `01/01/2026` → `17/02/2026`), và không có production code/DB trước `G02`.
