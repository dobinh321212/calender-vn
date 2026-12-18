# Đặc tả Màn hình `SCR-07` — Giới thiệu, Nguồn, Chính sách & Trang lỗi (`/gioi-thieu`, `/chinh-sach`, `404`/`500`/`503`)

- **Task ID:** `U10` — Thiết kế `SCR-07` Giới thiệu, nguồn, chính sách và lỗi *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW`** *(Chờ Reviewer Agent kiểm định độc lập; đã nhận phê duyệt định hướng giao diện & 2 ảnh mockup `SCR-07` từ Chủ dự án tại `TASK/U10` §6 ngày `2026-12-18`)*
- **Ràng buộc Giai đoạn Design (Pre-`G02`):** Tài liệu này chỉ đặc tả thiết kế giao diện, kiến trúc `ArticleLayout`, hợp đồng dữ liệu động, cấu trúc trang lỗi & phục hồi, bảo mật/SEO và accessibility **trước Design Gate `G02`**. **KHÔNG** tạo production TSX/CSS/DB trong `apps/web/` hay `packages/calendar-engine/`, **KHÔNG** tự công bố email hỗ trợ giả (`TBD-09` dùng biến `SUPPORT_EMAIL`), **KHÔNG** hiển thị stack trace/SQL/lỗi nội bộ ra UI, và **KHÔNG** hardcode các chuỗi minh họa từ ảnh mockup (`"Chưa công bố."`) thay cho `CalendarService.getMeta()`.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../../MASTER_DESIGN.md) (v1.2 — `AC-02`, `NFR-06`, `NFR-07`, `NFR-10`, `NFR-12`, §6.2–§6.4, §11.4–§12 `SCR-07`, §13)
  - [00-product-brief.md](../../00-product-brief.md) (`A01` — `DONE`)
  - [03-calendar-rules.md](../../03-calendar-rules.md) & [ADR-005-006-007.md](../../adr/ADR-005-006-007.md) (`S02` — `DONE`: phạm vi mục tiêu `1901–2100`, hồi tố `UTC+7` trước `1975`)
  - [ADR-001-002-016.md](../../adr/ADR-001-002-016.md) & [ADR-008.md](../../adr/ADR-008.md) (`A04`, `S04` — `DONE`: `FR-07` & disclaimer)
  - [02-ui-ux-design.md](../../02-ui-ux-design.md) & [flows.md](../flows.md) (`U01` — `DONE`, `UX-F08`)
  - [design-system.md](../design-system.md) & [ADR-009.md](../../adr/ADR-009.md) (`U02` — `DONE`)
  - [SCR-00-shell.md](./SCR-00-shell.md) & [components.md](../components.md) (`U03` — `DONE`)
  - [interfaces.md](../interfaces.md) & [calendar-v1.yaml](../../../contracts/openapi/calendar-v1.yaml) (`S11` — `DONE`)
  - [routing-seo.md](../routing-seo.md) (`S12` — `DONE`, `D-S12-01`, §5–§6)
  - [security-operations.md](../security-operations.md) (`S14` — `DONE`, `TH-01`, `TH-05`, `TH-06`, §4 Privacy & `requestId`)
  - [assets/manifest.md](../assets/manifest.md) & [mockups/SCR-07/README.md](../mockups/SCR-07/README.md)
- **Ảnh mockup tham chiếu đã duyệt (`TASK/U10` §6):**
  - Desktop & Error panel (`1440px` ref): [scr-07-support-desktop.jpg](../mockups/SCR-07/scr-07-support-desktop.jpg) (`1072×769 px`, `134,700 bytes`, `sha256: 8926e6dde8254ccd5f3543283c35aefebe4afe8958d0e39c470bc741b2bcc83b`)
  - Variants & Mobile (`390px` ref): [scr-07-support-mobile.jpg](../mockups/SCR-07/scr-07-support-mobile.jpg) (`1008×681 px`, `138,258 bytes`, `sha256: 8047c33e019e4e75a4677ecca3a532f6172c0fbd373d0ae7773030f5e8bca13b`)

---

## 1. Kiến trúc Phân tách Màn hình `SCR-07`, Route, HTTP Status & SEO

Theo `TASK/U10` §6.2, `SCR-07` không phải một trang đơn lẻ mà gồm **3 nhóm màn hình tách biệt hoàn toàn**:

| Nhóm Màn hình `SCR-07` | Route / Điểm kích hoạt | HTTP Status | Render & Cache (`S12`/`S13`) | Chính sách SEO & Canonical (`S12`) | Breadcrumb (`SCR-00`) |
|---|---|---|---|---|---|
| **7A. Giới thiệu & Phương pháp** | `/gioi-thieu` (`/gioi-thieu/` → `308`) | `200 OK` | **Static / Pre-rendered** (`revalidate` theo `rulesVersion` / snapshot publish); đọc `CalendarService.getMeta()` + `SUPPORT_EMAIL` | `index, follow` (trừ Staging `noindex, nofollow`). Canonical: `https://<SITE_URL>/gioi-thieu`. JSON-LD: `BreadcrumbList` (2 cấp) + `WebPage` (`dateModified` từ `RuleVersion` nếu có). | `Trang chủ` (`/`) › `Giới thiệu & Phương pháp` (`aria-current="page"`) |
| **7B. Chính sách & Quyền riêng tư** | `/chinh-sach` (`/chinh-sach/` → `308`) | `200 OK` | **Static / Pre-rendered** (`ArticleLayout` dùng chung với `/gioi-thieu`, truyền `meta` + `SUPPORT_EMAIL`) | `index, follow` (trừ Staging). Canonical: `https://<SITE_URL>/chinh-sach`. JSON-LD: `BreadcrumbList` (2 cấp) + `WebPage`. | `Trang chủ` (`/`) › `Chính sách & Quyền riêng tư` (`aria-current="page"`) |
| **7C-1. `404 Not Found` (Route sai / Ngày vô nghĩa)** | Route không tồn tại (`/abc`, `/Lich-Nam/2026`), sai cú pháp (`/lich-ngay/2026-2-5`, `/lich-thang/2026/13`), hoặc ngày không tồn tại trên lịch Gregorian (`/lich-ngay/2026-02-31`, `/lich-ngay/1900-02-29`) | **`404`** | **Dynamic `notFound()` / Route Boundary** tại chính URL gây lỗi (**cấm** redirect sang `/404` hoặc tự đổi ngày sang `03/03`) | **`noindex, nofollow`** (`<meta name="robots">` + HTTP `X-Robots-Tag`). **Không** đặt `<link rel="canonical">` trỏ về trang chủ. | **Ẩn** *(theo `SCR-00-shell.md` §3.3)* |
| **7C-2. `404 Out-of-Range` (Ngoài phạm vi hỗ trợ)** | Ngày/tháng/năm hợp lệ theo Gregorian nhưng vượt `[minSolarYear..maxSolarYear]` (vd: `/lich-ngay/1850-05-01`, `/lich-nam/2200`, `/ngay-le/1900` — `D-S12-01`) | **`404`** | **Dynamic SSR Boundary** tại chính URL gây lỗi; đọc `supportedSolarRange` & `todaySolar` (fallback cấu hình an toàn nếu snapshot lỗi) | **`noindex, nofollow`** (`<meta name="robots">` + HTTP `X-Robots-Tag`), không canonical. | **Ẩn** |
| **7C-3. `500 Internal Error` (Lỗi hệ thống)** | Exception bất ngờ trong React/Server Component (`app/error.tsx` / `app/global-error.tsx`) | **`500`** | **Dynamic Error Boundary** (`Cache-Control: no-store`); **cấm** in `error.stack`, SQL, biến môi trường; chỉ hiện `requestId` ngắn (nếu có) | **`noindex, nofollow`**, `Cache-Control: no-store`. | **Ẩn** |
| **7C-4. `503 Service Unavailable` (`DATA_UNAVAILABLE`)** | `RuleRepository` / MySQL down quá ngưỡng LKG `15 phút`, cold-start không có LKG, hoặc checksum `RuleSnapshot` lỗi | **`503`** | **Dynamic SSR Fallback** (`Cache-Control: no-store`); tuyệt đối không render ngày âm/lễ giả; hiển thị `requestId` ngắn | **`noindex, nofollow`**, `Cache-Control: no-store`. | **Ẩn** |

> **Liên kết AC gốc (`PLAN TASK.md` & `TASK/U10`):** `AC-02` (không tự sửa ngày sai, giữ lỗi rõ ràng), `NFR-06` (a11y/keyboard), `NFR-07` (responsive `360px`–`1440px`), `NFR-10` (không lộ stack trace/SQL), `NFR-12` (zero PII), `TC-003`, `TC-010`, `TC-012`, `TC-019`, `TC-020`, `UX-F08`.

---

## 2. Wireframe, High-Fidelity Layout & Hiệu chỉnh Từ Mockup AI

### 2.1 Wireframe Cấu trúc Đọc — Trang Thông tin Dùng chung `ArticleLayout` (`/gioi-thieu` & `/chinh-sach`)

> **Quy chuẩn Bề rộng Đọc (`design-system.md` §3.2):** Nội dung văn bản dài giới hạn độ rộng **`max-width: 70ch`** (nằm trong khung card tối đa `960px` căn giữa trong `AppShell` container `1240px`), `font-size: 16px`, `line-height: 1.6`, bảo đảm người cao tuổi dễ đọc ở cả Desktop lẫn Mobile.

#### A. Desktop (`>= 1024px`, tham chiếu `1440px`) — `/gioi-thieu`

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Header SCR-00] BrandLogo (/) | Hôm nay | Lịch tháng | Lịch năm | Đổi | Lễ   │
│                 (activeNav = "none" — KHÔNG mục nào gạch chân đỏ)            │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Breadcrumb] Trang chủ (/) › Giới thiệu & Phương pháp (aria-current="page")  │
├──────────────────────────────────────────────────────────────────────────────┤
│ <main id="main-content">                                                     │
│   <article class="lv-article-card"> (max-width: 960px, bg: #FFFFFF)          │
│     ┌──────────────────────────────────────────────────────────────────────┐ │
│     │ <h1>📅 Giới thiệu Lịch Việt & Phương pháp tính lịch</h1> [MOTIF]     │ │
│     │ <nav aria-label="Mục lục trang">                                     │ │
│     │  Mục lục: Phương pháp | Nguồn dữ liệu | Phạm vi | Văn hóa | Liên hệ  │ │
│     │ ──────────────────────────────────────────────────────────────────── │ │
│     │                                                                      │ │
│     │ [Icon] <h2 id="phuong-phap">Phương pháp tính lịch</h2>               │ │
│     │        Nội dung 65–70ch: Lịch âm dương Việt Nam theo múi giờ chuẩn   │ │
│     │        Asia/Ho_Chi_Minh (UTC+7), tuần bắt đầu Thứ Hai, tháng nhuận   │ │
│     │        biểu diễn tường minh (isLeapMonth).                           │ │
│     │ ──────────────────────────────────────────────────────────────────── │ │
│     │ [Icon] <h2 id="nguon-du-lieu">Nguồn dữ liệu & Phiên bản quy tắc</h2> │ │
│     │        Phiên bản quy tắc: {meta.rulesVersion} · Engine: {engineVer}  │ │
│     │        Bảng/danh sách RuleSource[] (title, publisher, version, url)  │ │
│     │ ──────────────────────────────────────────────────────────────────── │ │
│     │ [Icon] <h2 id="pham-vi">Phạm vi hỗ trợ & Giới hạn lịch sử</h2>       │ │
│     │        • Phạm vi mục tiêu: {supportedSolarRange} (1901–2100)         │ │
│     │        • Phạm vi đã kiểm chứng: {verifiedRangeLabel động}            │ │
│     │        • Ghi chú hồi tố UTC+7 trước 1975 (quy ước tính toán)         │ │
│     │ ──────────────────────────────────────────────────────────────────── │ │
│     │ [Icon] <h2 id="van-hoa">Thông tin văn hóa dân gian & Ngày lễ</h2>    │ │
│     │        Trạng thái FR-07 động (Can Chi Hệ A, Tiết khí, Giờ H1 13 đ.)  │ │
│     │        Disclaimer tham khảo + phân biệt lễ chính thức vs kỷ niệm.    │ │
│     │ ──────────────────────────────────────────────────────────────────── │ │
│     │ [Icon] <h2 id="lien-he">Liên hệ & Báo lỗi dữ liệu</h2>               │ │
│     │        Hiển thị SUPPORT_EMAIL (nếu đã cấu hình) hoặc thông báo       │ │
│     │        kênh hỗ trợ chính thức sẽ công bố trước R01 (không email giả) │ │
│     │                                                                      │ │
│     │ ┌──────────────────────────────────────────────────────────────────┐ │ │
│     │ │ (i) Xem thêm: Chính sách dữ liệu, quyền riêng tư & miễn trừ →    │ │ │
│     │ └──────────────────────────────────────────────────────────────────┘ │ │
│     └──────────────────────────────────────────────────────────────────────┘ │
│   </article>                                                                 │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Footer SCR-00] BrandLogo | Giới thiệu · Phương pháp & nguồn · Chính sách ·  │
│                 Báo lỗi dữ liệu | rulesVersion · verifiedSolarRange          │
└──────────────────────────────────────────────────────────────────────────────┘
```

#### B. Desktop (`>= 1024px`) — `/chinh-sach` (Dùng chung `ArticleLayout`)

- `<h1>`: `"Chính sách dữ liệu, quyền riêng tư & miễn trừ trách nhiệm"`
- Mục lục nội bộ (tùy chọn 4 anchor): `#quyen-rieng-tu` · `#du-lieu-nhat-ky` · `#mien-tru-trach-nhiem` · `#lien-he-chinh-sach`
- Các khối `<h2>`:
  1. **Quyền riêng tư & Không thu thập dữ liệu cá nhân (`NFR-12`, `S14`):** Nêu rõ MVP không có tài khoản/đăng nhập, không dùng cookie phiên, không lưu lịch sử tra cứu cá nhân trong `localStorage`/DB, không gắn Google Analytics/pixel theo dõi/SDK quảng cáo bên thứ ba.
  2. **Nhật ký kỹ thuật hệ thống (`S14` §4.2):** Chỉ ghi nhận nhật ký kỹ thuật tối thiểu để đảm bảo an toàn và khắc phục sự cố (`requestId`, mã lỗi HTTP), không lưu PII, địa chỉ IP trên access log biên được ẩn danh (`/24` IPv4, `/48` IPv6) và tự động xóa/xoay vòng ngắn hạn (`14–30` ngày). Nếu người dùng chủ động gửi email báo lỗi (khi `SUPPORT_EMAIL` kích hoạt), thông tin chỉ dùng để xử lý phản hồi kỹ thuật.
  3. **Miễn trừ trách nhiệm & Độ tin cậy dữ liệu:** Phân tách 3 lớp dữ liệu (`DATA-CORE` dương/âm đã kiểm chứng theo `verifiedSolarRange`, `DATA-REF` ngày lễ theo văn bản công bố — không suy đoán lịch nghỉ bù, và `DATA-CULT` Can Chi/tiết khí/giờ tốt chỉ mang tính tham khảo truyền thống, không phải tư vấn y tế/pháp lý/tài chính).
  4. **Liên hệ về chính sách:** Tham chiếu `SUPPORT_EMAIL` (hoặc `/gioi-thieu#lien-he` khi chưa công bố email).
- Thanh dẫn chéo ở đáy card: `"Xem thêm: Giới thiệu phương pháp tính lịch & Nguồn dữ liệu →"` (`/gioi-thieu`, dùng icon nội bộ `ArrowRight`).

#### C. Desktop (`>= 1024px`) & Mobile (`360px`–`390px`) — Các Trang Lỗi (`404`, `Out-of-Range`, `500`, `503`)

```text
Desktop (>= 768px): Card căn giữa (max-width: 720px), BỎ Breadcrumb, activeNav = "none"
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Header SCR-00] BrandLogo (/) | Hôm nay | Lịch tháng | Lịch năm | Đổi | Lễ   │
├──────────────────────────────────────────────────────────────────────────────┤
│ (KHÔNG hiển thị Breadcrumb trên trang lỗi)                                   │
├──────────────────────────────────────────────────────────────────────────────┤
│ <main id="main-content">                                                     │
│   <section class="lv-error-card" aria-labelledby="lv-error-title">           │
│     ┌──────────────────┬───────────────────────────────────────────────────┐ │
│     │ [Illustration    │ [Pill Badge: 404 | Ngoài phạm vi | 500 | 503]    │ │
│     │  Calendar Error  │ <h1 id="lv-error-title">Tiêu đề lỗi rõ ràng</h1>  │ │
│     │  SVG 96×96px     │ Mô tả tiếng Việt thân thiện + phạm vi hỗ trợ hoặc │ │
│     │  aria-hidden]    │ mã tham chiếu requestId ngắn (không stack trace)  │ │
│     │                  │                                                   │ │
│     │                  │ [Nếu Out-of-Range: Inline DatePicker/YearPicker   │ │
│     │                  │  trong supportedRange để nhảy thẳng ngày hợp lệ]  │ │
│     │                  │                                                   │ │
│     │                  │ [Primary CTA]   [Secondary CTA]   [Soft Link]     │ │
│     └──────────────────┴───────────────────────────────────────────────────┘ │
│   </section>                                                                 │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Footer SCR-00 ĐẦY ĐỦ]                                                       │
└──────────────────────────────────────────────────────────────────────────────┘

Mobile (360px–639px, tham chiếu 390px):
- Không Breadcrumb, ẩn AST-MOTIF-01.
- Icon SVG 72×72px căn giữa phía trên; Badge HTTP + <h1> + mô tả ở giữa;
- DatePicker (nếu Out-of-Range) + các nút CTA xếp dọc full-width (min-height: 44px, gap: 12px);
- Footer SCR-00 đầy đủ bên dưới.
```

### 2.2 Bảng Hiệu chỉnh Bắt buộc Từ Mockup AI (`TASK/U10` §6)

Hai ảnh `scr-07-support-desktop.jpg` và `scr-07-support-mobile.jpg` là **tài liệu tham chiếu bố cục đã duyệt**, nhưng khi đặc tả và lập trình (`U12`, `W13`) bắt buộc áp dụng **7 hiệu chỉnh chuẩn hóa sau**:

| STT | Điểm sai lệch / minh họa trên Mockup AI | Quy chuẩn Chuẩn hóa cho `SCR-07` |
|---|---|---|
| 1 | **Header active nhầm mục `Ngày lễ`:** Trên `scr-07-support-mobile.jpg` (cả 3 biến thể Desktop), mục `Ngày lễ` bị tô đỏ và gạch chân. | **Sửa bắt buộc (`TASK/U10` §6.4):** Gán **`activeNav="none"`** trên Desktop Header (`SCR-00`) cho `/gioi-thieu`, `/chinh-sach` và tất cả trang lỗi. |
| 2 | **Icon external-link cho route nội bộ `/chinh-sach`:** Trên `scr-07-support-mobile.jpg` (Desktop và Mobile), link `Chính sách` dùng icon mũi tên mở tab ngoài. | **Sửa bắt buộc (`TASK/U10` §6.4):** Thay bằng icon điều hướng nội bộ (**`ArrowRight`** hoặc **`ShieldCheck`** từ `lucide-react` `AST-ICON-01`) để phản ánh đúng liên kết nội bộ `/chinh-sach`. |
| 3 | **Dấu phẩy thừa sau `Chính sách`:** `scr-07-support-desktop.jpg` hiển thị `"Vui lòng xem thêm Chính sách,"`. | **Sửa bắt buộc (`TASK/U10` §6.4):** Bỏ dấu phẩy thừa; hiển thị `"Xem thêm: Chính sách dữ liệu, quyền riêng tư & miễn trừ trách nhiệm →"`. |
| 4 | **Breadcrumb giả trên Trang lỗi:** Mockup vẽ `Trạng thái lỗi` hoặc `Trang chủ / Ngày ngoài phạm vi hỗ trợ` trên các trang lỗi. | **Ẩn hoàn toàn Breadcrumb trên trang lỗi (`404`, `Out-of-Range`, `500`, `503`)** khớp `SCR-00-shell.md` §3.3 & `02-ui-ux-design.md` §3.3. Chỉ hiện Breadcrumb 2 cấp trên `/gioi-thieu` và `/chinh-sach`. |
| 5 | **Họa tiết `AST-MOTIF-01` trên Mobile:** `scr-07-support-mobile.jpg` giữ họa tiết mây góc card ở viewport `390px`. | Chỉ giữ họa tiết tiết chế (`opacity <= 0.15`, `aria-hidden="true"`) ở **`>= 768px`**; **ẩn hoàn toàn dưới `768px`** (`TASK/U10` §6.4). |
| 6 | **Hardcode chuỗi minh họa & thiếu `DatePicker` ở `Out-of-Range`:** Mockup hiện nhãn `"Minh họa"` và chữ cứng `"Chưa công bố."`, và chỉ có 3 nút tĩnh ở `404 Out-of-Range`. | Bỏ nhãn `"Minh họa"` trên production (`W13`); nạp động từ `CalendarService.getMeta()` và `SUPPORT_EMAIL`; bổ sung **`DatePicker`/`YearPicker` giới hạn trong `[minSolarYear..maxSolarYear]`** ngay trên `404 Out-of-Range` (`MASTER_DESIGN.md` §12, `components.md` §3.8). |
| 7 | **Footer `SCR-00`:** Mockup thiếu disclaimer văn hóa, `rulesVersion` và phạm vi năm. | **Kế thừa nguyên vẹn Footer `U03`** (`SCR-00-shell.md` §3.5) gồm disclaimer + `rulesVersion` + `verifiedSolarRange` / `supportedSolarRange`. |

### 2.3 Ma trận Responsive tại 5 Mốc Kiểm thử (`360`, `390`, `768`, `1024`, `1440px`)

| Mốc Viewport | `ArticleLayout` (`/gioi-thieu`, `/chinh-sach`) | `ErrorState` (`404` / `Out-of-Range` / `500` / `503`) | `AST-MOTIF-01` & Header/Footer | Bảo vệ Tràn ngang (`NFR-07`) |
|---|---|---|---|---|
| **`360px`** (`xs` hẹp) | 1 cột, padding trang `12px`, padding card `16px`. Thanh mục lục anchor wrap nhiều dòng mượt (`gap: 8px 12px`, `min-height: 44px`). Bảng `RuleSource` chuyển sang dạng stacked card 1 cột (tránh bảng rộng). | Card 1 cột căn giữa: icon `64×64px` trên, badge + `<h1>` (`24px`) + mô tả + `DatePicker` (nếu Out-of-Range) + nút CTA full-width cao `>= 44px` xếp dọc. | Mobile Top Bar + Drawer (`U03`), **ẩn `AST-MOTIF-01`**, Footer `U03` wrap 2 hàng. | **0 tràn ngang** (`scrollWidth <= clientWidth`); URL dài hoặc `requestId` dài dùng `overflow-wrap: anywhere`. |
| **`390px`** (`xs`, Mobile ref) | Khớp `scr-07-support-mobile.jpg` (đã sửa icon nội bộ & ẩn motif): 5 khối xếp dọc rõ ràng, icon `24px` bên cạnh `<h2>`, padding trang `16px`. | Khớp `scr-07-support-mobile.jpg` (ẩn Breadcrumb): nút `Về Hôm nay`, `Xem Lịch tháng`, `Đổi ngày` full-width `>= 44px`. | Mobile Top Bar + Drawer (`U03`), **ẩn `AST-MOTIF-01`**, Footer `U03` đầy đủ. | Mọi link anchor & link trong `ArticleLayout` đạt chạm `>= 44px` hoặc khoảng đệm an toàn. |
| **`768px`** (`md`, Tablet) | Padding trang `24px`, card `padding: 24px`, nội dung giữ `max-width: 70ch`; danh sách `RuleSource` có thể hiển thị gọn dạng 2 cột hoặc bảng cuộn an toàn. | Card rộng tối đa `680px` căn giữa; có thể dùng bố cục ngang `[Icon 80px | Nội dung & CTA]` hoặc dọc thoáng, 2 nút chính nằm cùng hàng (`gap: 12px`). | Mobile Top Bar + Drawer (`< 1024px`), `AST-MOTIF-01` hiện nhẹ góc phải (`opacity <= 0.15`). | `scrollWidth <= clientWidth`. |
| **`1024px`** (`lg`, Desktop nhỏ) | Padding `24px`, card `max-width: 920px` căn giữa, thanh mục lục 1 hàng ngang, các khối `<h2>` có thể dùng bố cục 2 cột `220px | 1fr` (hoặc xếp chuẩn `70ch`). | Card rộng `max-width: 720px` căn giữa; 2 cột ngang (`Icon 96×96` trái, nội dung + Picker + CTA phải). | Desktop Header 5 mục (`activeNav="none"`), `AST-MOTIF-01` góc phải, Footer `U03` 1 hàng. | `requestId` và `rulesVersion` không tràn ra ngoài badge. |
| **`1440px`** (`xl`, Desktop ref) | Container `1240px`, card `max-width: 960px` căn giữa, padding `32px`, `70ch` tối ưu đọc dài, khớp `scr-07-support-desktop.jpg`. | Card `max-width: 720px` căn giữa thoáng trên nền `#F8F5EF`; toàn bộ vùng hero lỗi + CTA nằm gọn above-the-fold. | Desktop Header `72px` (`activeNav="none"`), `AST-MOTIF-01` tiết chế, Footer `U03` đầy đủ. | `CLS <= 0.1`; độ tương phản mọi text đạt `>= 4.5:1`. |

---

## 3. Đặc tả Chi tiết Từng Trang & Component `SCR-07`

### 3.1 `AppShell` (`SCR-00`) trên `SCR-07`
- **`activeNav = "none"`:** Thanh menu Desktop 5 mục (`Hôm nay`, `Lịch tháng`, `Lịch năm`, `Đổi ngày`, `Ngày lễ`) giữ trạng thái thường, **không** gạch chân đỏ mục nào. *(Trong Mobile Drawer, mục `Giới thiệu` / `Chính sách` thuộc Nhóm 2 có thể tô `#F9E9E8` + `#A52B33` khi đang mở đúng pathname đó).*
- **`Breadcrumb`:**
  - `/gioi-thieu`: `Trang chủ` (`/`) › `Giới thiệu & Phương pháp` *(text `<span>`, `aria-current="page"`)* — khớp `BreadcrumbList` JSON-LD.
  - `/chinh-sach`: `Trang chủ` (`/`) › `Chính sách & Quyền riêng tư` *(text `<span>`, `aria-current="page"`)* — khớp `BreadcrumbList` JSON-LD.
  - Trang lỗi (`404`, `Out-of-Range`, `500`, `503`): **`undefined` (Ẩn hoàn toàn)**. *(Lưu ý cho `W13`: nếu hệ thống `503` xảy ra khi không gọi được `CalendarService.getMeta()`, `AppShell` vẫn phải render được với fallback config tĩnh an toàn cho `supportedSolarRange` & `rulesVersion: "unavailable"` mà không crash chính Error Boundary!)*

### 3.2 Trang `/gioi-thieu` (`ArticleLayout` — Phương pháp, Nguồn, Phạm vi, Văn hóa & Liên hệ)

1. **Thanh Mục lục Nội bộ (`<nav aria-label="Mục lục trang giới thiệu">`):**
   - Chứa đúng 5 anchor link khớp `U03`/`U05`/`U09`/`U10`:
     1. `Phương pháp` → `#phuong-phap`
     2. `Nguồn dữ liệu` → `#nguon-du-lieu`
     3. `Phạm vi` → `#pham-vi`
     4. `Văn hóa` → `#van-hoa`
     5. `Liên hệ` → `#lien-he`
   - Đặt `scroll-margin-top: 88px` trên các thẻ `<section>` / `<h2 id="...">` để khi nhảy từ link Footer (`/gioi-thieu#nguon-du-lieu`, `/gioi-thieu#lien-he`) hoặc `SourceNote` (`/gioi-thieu#van-hoa`), tiêu đề không bị che khuất.
   - *(Lưu ý tương thích `S12`: nếu cần hỗ trợ thêm alias `#pham-vi-nam` ở `W13`, đặt thẻ `<span id="pham-vi-nam" class="sr-only" aria-hidden="true" />` ngay đầu section `#pham-vi` để không vỡ bất kỳ link cũ nào).*

2. **Nội dung Bắt buộc của 5 Mục (`DATA-REF` & `CalendarMetaDto`):**
   - **`#phuong-phap` — Phương pháp tính lịch:**
     - Giải thích tính toán theo chuẩn giờ Việt Nam **`Asia/Ho_Chi_Minh` (`UTC+7`, `utcOffsetMinutes: 420`)**, tuần bắt đầu **Thứ Hai** (`weekStartsOn: 1`), lịch Gregorian chuẩn dân dụng cho ngày dương.
     - Nêu rõ cách tính thiên văn & quy ước tháng nhuận âm lịch: biểu diễn tường minh bằng thuộc tính thường/nhuận (`isLeapMonth: boolean`, tuyệt đối **không** dùng `month = 13`).
     - Tham chiếu mô hình tách biệt `CalendarEngine` (tính toán thuần túy) và bộ quy tắc dữ liệu phiên bản hóa (`RuleSnapshot`).
   - **`#nguon-du-lieu` — Nguồn dữ liệu & Phiên bản quy tắc:**
     - Hiển thị động từ `CalendarMetaDto`:
       - **Phiên bản quy tắc (`rulesVersion`):** vd `{meta.rulesVersion}` *(nếu chưa có bản publish hoặc đang xem fallback đọc trực tiếp từ snapshot hợp lệ, không tự bịa số phiên bản)*.
       - **Phiên bản lõi tính lịch (`engineVersion`):** `{meta.engineVersion}`.
     - Liệt kê danh sách **`meta.sources: RuleSource[]`** thực tế (chỉ các nguồn `status === "published"`): hiển thị `title`, `publisher`, `version` / `publishedAt`, `license` hoặc phạm vi dùng (`scope`: thuật toán âm lịch, ngày lễ BLLĐ 2019, thông báo lịch nghỉ `chinhphu.vn`, nguồn văn hóa dân gian), và liên kết `referenceUrl` (nếu có và hợp lệ `https://`, gắn `rel="noopener noreferrer"` kèm icon/nhãn rõ ràng).
     - Nhắc lại quy tắc xử lý lịch nghỉ lễ (`ADR-014`): ngày lễ cố định theo luật tách riêng với ngày kỷ niệm/truyền thống; lịch nghỉ bù/hoán đổi chỉ hiển thị khi có thông báo chính thức theo năm, **không suy đoán**.
   - **`#pham-vi` — Phạm vi hỗ trợ & Giới hạn lịch sử (`TASK/U10` §6.3, `ADR-005`, `ADR-006`):**
     - Bắt buộc tách rạch ròi 2 chỉ số trên UI (dạng 2 dòng hoặc 2 thẻ so sánh rõ ràng):
       1. **Phạm vi mục tiêu (`supportedSolarRange`):** `{meta.supportedSolarRange.minSolarYear}–{meta.supportedSolarRange.maxSolarYear}` (`1901–2100`).
       2. **Phạm vi thực tế đã kiểm chứng (`verifiedSolarRange`):**
          - Nếu `meta.verifiedSolarRange !== null`: hiển thị **`{minSolarYear}–{maxSolarYear}`** kèm thông báo đã đối chiếu độc lập (ngày Tết, tháng nhuận, giao năm, 2 đầu biên).
          - Nếu `meta.verifiedSolarRange === null` *(trạng thái trước khi hoàn tất kiểm chứng độc lập `C03`–`Q01`)*: hiển thị trung thực **`Chưa công bố phạm vi đã kiểm chứng độc lập (đang đối chiếu fixture)`** — tuyệt đối **không** khẳng định *"chính xác 100% từ 1901–2100"*.
     - **Giải thích bắt buộc về múi giờ lịch sử (`ADR-005`):**
       - Nêu rõ văn bản tiếng Việt: *"Hệ thống áp dụng múi giờ chuẩn Việt Nam (`UTC+7`) theo quy ước hồi tố cho các mốc thời gian lịch sử trước năm 1975. Đây là quy ước tính toán đồng nhất trên phần mềm, không cam kết tái hiện đầy đủ mọi thay đổi lịch pháp hoặc múi giờ hành chính theo từng thời kỳ lịch sử."*
   - **`#van-hoa` — Dữ liệu văn hóa dân gian (`FR-07`, `ADR-008`, `ADR-016`):**
     - Hiển thị trạng thái thực tế của từng thành phần từ `meta.culturalAvailability`:
       - `canChi` (`"verified"` vs `"unavailable"`): Quy ước Hệ A (`vn-canchi-tet-lunar-v1`, chuyển Can Chi năm theo Mùng 1 Tết Âm lịch).
       - `solarTerm` (`"verified"` vs `"unavailable"`): Thời điểm chuyển Tiết khí quy đổi `UTC+7`.
       - `auspiciousHours` (`"verified"` vs `"unavailable"`): Mô hình `H1` (`13` phân đoạn phủ trọn `00:00–24:00`, tách 2 phần Giờ Tý).
     - Khi bất kỳ mục nào đang `"unavailable"`, giải thích rõ tính năng đó tạm ẩn/chờ hoàn tất kiểm định nguồn, không làm ảnh hưởng độ chính xác ngày dương/âm lõi.
     - Luôn hiển thị **`meta.culturalAvailability.disclaimer`** (khung `SourceNote` nhấn nhẹ): *"Thông tin Can Chi, tiết khí và giờ hoàng đạo dựa trên quan niệm văn hóa dân gian truyền thống, chỉ mang tính tham khảo."*
   - **`#lien-he` — Liên hệ & Báo lỗi dữ liệu (`TBD-09`, `TASK/U10` §6.3):**
     - Đọc cấu hình server **`SUPPORT_EMAIL`** (nếu có và đã xác thực format email): hiển thị địa chỉ email hỗ trợ và link `mailto:{SUPPORT_EMAIL}?subject=...` kèm hướng dẫn cung cấp URL ngày/năm, kết quả đang thấy và nguồn đối chiếu.
     - **Khi `SUPPORT_EMAIL` chưa được cấu hình/chốt (trước `R01`):** Tuyệt đối **không** tự bịa địa chỉ email giả (cấm `contact@lichviet.vn`, `admin@example.com`, `mailto:#`). Hiển thị trung thực: *"Kênh email tiếp nhận góp ý và báo lỗi dữ liệu (`SUPPORT_EMAIL`) đang được hoàn tất và sẽ công bố trước khi phát hành chính thức. Trong thời gian này, mọi dữ liệu lịch được rà soát theo quy trình đối chiếu nguồn tại mục Nguồn dữ liệu."*
   - **Thanh dẫn chéo cuối card:**
     - Box nền `--lv-color-surface-muted` (`#F4EFE7`), viền `1px solid #E1DBD0`, icon `(i)`, chữ: `"Xem thêm:"` + `<Link href="/chinh-sach">Chính sách dữ liệu, quyền riêng tư & miễn trừ trách nhiệm</Link>` kèm icon nội bộ **`ArrowRight`** (`18px`, `aria-hidden="true"`).

### 3.3 Trang `/chinh-sach` (`ArticleLayout` — Chính sách Dữ liệu, Quyền riêng tư & Miễn trừ)

- Dùng chung component **`ArticleLayout`** (`max-width: 70ch`, cùng cấu trúc card `#FFFFFF` và typography `16px / 1.6` với `/gioi-thieu`) để đồng bộ thị giác giữa 2 trang tĩnh.
- Không gắn nhãn `"Minh họa"`, không dùng câu chữ boilerplate sao chép từ website thương mại có cookie quảng cáo/tài khoản (vì MVP không có auth/tracking!).
- Nội dung gồm 4 khối `<h2>` chuẩn xác theo `S14` §4 (`Privacy-by-Design`):
  1. **`#quyen-rieng-tu` — Không thu thập thông tin cá nhân (`Zero PII` ở MVP):** Không yêu cầu đăng ký/đăng nhập, không thu thập họ tên/SĐT/vị trí GPS, không đặt cookie quảng cáo hay bộ đếm theo dõi cá nhân, không lưu lịch sử tra cứu lên máy chủ.
  2. **`#nhat-ky-ky-thuat` — Nhật ký kỹ thuật & An toàn vận hành:** Hệ thống chỉ lưu nhật ký lỗi kỹ thuật tối thiểu (mã yêu cầu `requestId`, trạng thái HTTP, đường dẫn chuẩn hóa) để phát hiện sự cố và chống tấn công từ chối dịch vụ; địa chỉ IP tại tầng biên được che bớt (mask `/24` IPv4, `/48` IPv6) và tự động xóa định kỳ (`14–30` ngày).
  3. **`#mien-tru-trach-nhiem` — Phạm vi áp dụng & Miễn trừ trách nhiệm:**
     - Phân biệt dữ liệu lịch cơ bản (`DATA-CORE`), dữ liệu ngày lễ theo văn bản công bố (`DATA-REF`), và dữ liệu văn hóa tham khảo (`DATA-CULT`).
     - Không sử dụng website làm căn cứ pháp lý thay thế văn bản quy phạm pháp luật gốc hoặc thông báo chính thức của cơ quan Nhà nước về lịch nghỉ lễ/lịch làm việc.
  4. **`#lien-he-chinh-sach` — Liên hệ & Cập nhật chính sách:** Tham chiếu `SUPPORT_EMAIL` (hoặc `/gioi-thieu#lien-he` nếu `SUPPORT_EMAIL` chưa cấu hình), ghi rõ ngày/phiên bản cập nhật từ metadata.
- Thanh dẫn chéo cuối card: `"Xem thêm:"` + `<Link href="/gioi-thieu">Giới thiệu phương pháp tính lịch & Nguồn dữ liệu</Link>` kèm icon **`ArrowRight`**.

### 3.4 Các Trang Lỗi & Phục hồi (`ErrorState` — `404`, `Out-of-Range`, `500`, `503`)

Kế thừa và mở rộng hợp đồng `ErrorStateProps` trong [components.md §3.8](../components.md#38-button-badge-statusbanner-skeleton-emptystate--errorstate):

| Loại lỗi (`ErrorStateProps.kind`) | HTTP Status & Header | Badge & `<h1>` (`title`) | Thông điệp (`message` — 0 Stack Trace/SQL) | Thành phần Bổ sung & CTA Phục hồi (`>= 44px`) |
|---|---|---|---|---|
| **`not-found-404`** | `404` · `X-Robots-Tag: noindex, nofollow` | Pill `404` · `"Không tìm thấy trang này"` | `"Đường dẫn bạn truy cập không tồn tại hoặc không đúng định dạng của Lịch Việt."` | 1. **`Về Hôm nay`** (`Primary`, `/`)<br>2. **`Xem Lịch tháng`** (`Secondary`, `/lich-thang/{vnY}/{vnM}`)<br>3. **`Đổi ngày âm dương`** (`Soft Link`, `/doi-ngay-am-duong`) |
| **`invalid-date-404`** | `404` · `X-Robots-Tag: noindex, nofollow` | Pill `404` · `"Ngày hoặc đường dẫn không hợp lệ"` | `"Ngày này không tồn tại trên lịch Dương (ví dụ tháng 2 không có ngày 29/30/31 ở năm không nhuận) hoặc sai định dạng YYYY-MM-DD."` *(Tuyệt đối không tự đổi sang `03/03`)* | 1. **`Về Hôm nay`** (`Primary`, `/`)<br>2. **`Xem Lịch tháng`** (`Secondary`, `/lich-thang/{vnY}/{vnM}`)<br>3. **`Đổi ngày âm dương`** (`Soft Link`, `/doi-ngay-am-duong`) |
| **`out-of-range-404`** | `404` (`D-S12-01`) · `X-Robots-Tag: noindex, nofollow` | Pill `404` · `"Ngày ngoài phạm vi hỗ trợ"` | `"Ngày bạn chọn nằm ngoài phạm vi năm hỗ trợ hiện tại của Lịch Việt ({minSolarYear}–{maxSolarYear}). Vui lòng chọn một ngày khác trong khoảng hỗ trợ."` | 1. **Inline `DatePicker` / `YearPicker`** giới hạn `[minSolarYear..maxSolarYear]` để nhảy thẳng tới `/lich-ngay/YYYY-MM-DD` hoặc `/lich-nam/YYYY`<br>2. **`Về Hôm nay`** (`Primary`, `/`)<br>3. **`Xem Lịch tháng`** (`Secondary`, `/lich-thang/{vnY}/{vnM}`)<br>4. **`Đổi ngày`** (`Soft Link`, `/doi-ngay-am-duong`) |
| **`service-unavailable-503`** | `503` · `Cache-Control: no-store` · `X-Robots-Tag: noindex, nofollow` | Pill `503` · `"Tạm thời không thể tải dữ liệu"` | `"Chưa thể tải dữ liệu lịch từ máy chủ. Bạn vui lòng thử lại sau ít phút."` + *(Hiển thị nhỏ nếu có: `Mã tham chiếu: {requestId}`)* | 1. **`Thử lại`** (`Primary`, `button` thực hiện `router.refresh()` / reload không cần JS qua `<a href={currentPath}>` hoặc nút reload)<br>2. **`Về Hôm nay`** (`Secondary`, `/`) |
| **`unexpected-500`** | `500` · `Cache-Control: no-store` · `X-Robots-Tag: noindex, nofollow` | Pill `500` · `"Đã xảy ra sự cố hệ thống"` | `"Hệ thống gặp sự cố ngoài dự kiến khi xử lý yêu cầu. Vui lòng thử lại sau ít phút."` + *(Hiển thị nhỏ: `Mã tham chiếu: {requestId}` — **cấm** stack trace, SQL, path file)* | 1. **`Thử lại`** (`Primary`, `reset()` + fallback reload)<br>2. **`Về Hôm nay`** (`Secondary`, `/`) |

> **Lưu ý Chống Suy giảm UX khi `503`/`500` xảy ra ngay tại `/lich-ngay/*` hoặc `/`:**
> - Khi `503` xảy ra trong Next.js SSR, tuyệt đối **không** hiển thị dữ liệu âm lịch/ngày lễ bịa đặt hoặc kết quả cũ không xác thực để lấp chỗ trống (`AC` & `ADR-016`).
> - Trên `ErrorState`, cả nút `Thử lại` (khi dùng `<Link>` hoặc form/button reload) và `Về Hôm nay` vẫn hoạt động ngay cả khi JS bị chặn một phần (nếu `503` render ở Server Page, `<a href={currentPath}>Thử lại</a>` hoạt động 100% không cần JS!).

---

## 4. Data Mapping & Hợp đồng Dữ liệu (`CalendarMetaDto` + `Error` Contract — `S11`, `S12`, `S14`)

| Thành phần UI trên `SCR-07` | Trường DTO / Config Nguồn | Lớp Dữ liệu | Quy tắc Hiển thị & Ràng buộc |
|---|---|---|---|
| **Phiên bản quy tắc & Engine (`/gioi-thieu` & Footer)** | `CalendarMetaDto.rulesVersion`, `CalendarMetaDto.engineVersion` | `DATA-REF` | Nạp động từ `CalendarService.getMeta()`. Nếu lỗi không đọc được DB/LKG ở Error Boundary, hiển thị `"Đang cập nhật"` hoặc ẩn metadata lỗi an toàn. |
| **Phạm vi mục tiêu vs đã kiểm chứng** | `CalendarMetaDto.supportedSolarRange`, `CalendarMetaDto.verifiedSolarRange` | `DATA-REF` | Hiển thị tách biệt 2 dòng; khi `verifiedSolarRange === null`, ghi rõ chưa công bố phạm vi đã kiểm chứng độc lập. |
| **Danh sách nguồn dữ liệu** | `CalendarMetaDto.sources` (`RuleSource[]`: `sourceKey`, `title`, `publisher`, `version`, `publishedAt`, `referenceUrl`, `license`) | `DATA-REF` | Chỉ hiển thị bản `published`. Escape an toàn bằng React text (cấm `dangerouslySetInnerHTML`, `TH-05`); kiểm tra `referenceUrl` chỉ cho phép `https://`/`http://` trước khi gắn `<a href>`. |
| **Trạng thái & Tuyên bố `FR-07`** | `CalendarMetaDto.culturalAvailability` (`canChi`, `solarTerm`, `auspiciousHours`, `disclaimer`) | `DATA-CULT` + `DATA-REF` | Phản ánh trung thực trạng thái từng mục (`"verified"` vs `"unavailable"`), không báo sai trạng thái. |
| **Múi giờ & Bắt đầu tuần** | `CalendarMetaDto.timezone` (`"Asia/Ho_Chi_Minh"`), `utcOffsetMinutes` (`420`), `weekStartsOn` (`1`) | `DATA-CORE` | Giải thích chuẩn `UTC+7` và hồi tố trước `1975` theo `ADR-005`. |
| **Kênh hỗ trợ / Báo lỗi** | Biến cấu hình server `SUPPORT_EMAIL` (`TBD-09`) | Env Config | Không hardcode email giả; nếu rỗng/chưa đặt, hiển thị thông báo công bố trước `R01`. |
| **Thông tin Trang Lỗi** | `ApiErrorCode` (`INVALID_DATE`, `OUT_OF_SUPPORTED_RANGE`, `NOT_FOUND`, `DATA_UNAVAILABLE`, `INTERNAL_ERROR`), `requestId`, `supportedRange`, `vnToday` | Server Error Boundary + `ClockAdapter` | Chuỗi tiếng Việt tĩnh chuẩn theo `ApiErrorCode` (`TH-05`: **cấm phản chiếu input URL/query thô** vào DOM để chống Reflected XSS!). |

---

## 5. Ma trận Trạng thái UI & Edge Cases (`UX-F08`, `S12`, `S14`)

| Trạng thái | Điều kiện Kích hoạt | Hiển thị Giao diện & Hành vi HTTP/SEO |
|---|---|---|
| **`about-verified-range-ready`** | `/gioi-thieu` khi `verifiedSolarRange !== null` và một phần/toàn bộ `FR-07` verified | Hiển thị dải năm đã kiểm chứng thực tế, phiên bản quy tắc, danh sách `RuleSource[]`, quy ước hồi tố `UTC+7` trước `1975`. |
| **`about-pre-verify-or-unavailable-fr07`** | `/gioi-thieu` khi `verifiedSolarRange === null` hoặc `FR-07` đang `"unavailable"` | Ghi rõ phạm vi mục tiêu `1901–2100` và trạng thái đang kiểm chứng (`verifiedSolarRange`); ghi rõ phần văn hóa dân gian đang chờ xác minh, không khẳng định 100%. |
| **`about-support-email-unset`** | `SUPPORT_EMAIL` chưa cấu hình (`TBD-09`) | Mục `#lien-he` hiển thị thông báo trung thực kênh hỗ trợ sẽ công bố trước `R01`, không có link `mailto:` rỗng hay email giả. |
| **`policy-default`** | `/chinh-sach` | `ArticleLayout` trình bày đúng thực tế MVP (Zero PII, Zero tracking cookie, IP mask log, miễn trừ 3 lớp dữ liệu), link chéo sang `/gioi-thieu`. |
| **`404-invalid-route-or-date`** | URL sai mẫu hoặc ngày Gregorian vô nghĩa (`/lich-ngay/2026-02-31`, `/lich-ngay/1900-02-29`) | HTTP `404` tại chỗ, `noindex, nofollow`, ẩn Breadcrumb, giải thích không tự sửa ngày + 3 CTA hồi phục. |
| **`404-out-of-range`** | Ngày/tháng/năm hợp lệ ngoài `[minSolarYear..maxSolarYear]` | HTTP `404` (`D-S12-01`) tại chỗ, `noindex, nofollow`, ẩn Breadcrumb, hiện dải hỗ trợ + `DatePicker`/`YearPicker` trong range + 3 CTA. |
| **`503-data-unavailable`** | `DATA_UNAVAILABLE` (DB/LKG lỗi hoặc `RuleSnapshot` fail) | HTTP `503`, `Cache-Control: no-store`, `noindex, nofollow`, ẩn Breadcrumb, hiện `requestId` ngắn + CTA `Thử lại`, `Về Hôm nay`, **0 ngày âm giả**. |
| **`500-unexpected-error`** | Runtime exception bất ngờ | HTTP `500`, `Cache-Control: no-store`, `noindex, nofollow`, ẩn Breadcrumb, hiện `requestId` ngắn + CTA `Thử lại`, `Về Hôm nay`, **0 stack trace / SQL / env**. |
| **`xss-reflected-attempt`** | URL hoặc query độc hại (`/lich-ngay/<script>alert(1)</script>`, `/abc?x="><img...>`) | `WebRouteParser` từ chối ngay; `SCR-07 404` **không** in lại chuỗi URL/query người dùng nhập vào `<h1>`, `<p>` hay `<title>` (`TH-05`). |

---

## 6. Accessibility, Keyboard, Contrast & Bảo mật (`NFR-06`, `NFR-07`, `NFR-10`, `NFR-12`)

1. **Heading Hierarchy (`SCR-00-shell.md` §5.1):**
   - `/gioi-thieu` & `/chinh-sach`: Đúng **1 thẻ `<h1>`** cho tiêu đề trang → **`<h2>`** cho từng mục chính (`#phuong-phap`, `#nguon-du-lieu`... / `#quyen-rieng-tu`...) → **`<h3>`** cho mục con bên trong (nếu có).
   - Trang lỗi (`404` / `Out-of-Range` / `500` / `503`): Đúng **1 thẻ `<h1>`** cho tiêu đề lỗi (`id="lv-error-title"`).
2. **Focus, Keyboard & Vùng chạm `>= 44×44px`:**
   - Thanh mục lục anchor trên `/gioi-thieu`, link `Chính sách` / `Giới thiệu`, link `RuleSource.referenceUrl`, các nút `DatePicker` trên `Out-of-Range` và mọi nút CTA hồi phục (`Về Hôm nay`, `Xem Lịch tháng`, `Đổi ngày`, `Thử lại`) đạt tối thiểu `44px` chiều cao chạm (`padding` hoặc `min-height: 44px`).
   - Focus ring chuẩn `2px solid #1268B3; outline-offset: 2px`.
   - Với `<main id="main-content" tabindex="-1">`, trang lỗi vẫn giữ Skip link ở đầu `AppShell` để người dùng bàn phím nhảy thẳng tới thông điệp lỗi và nút hồi phục.
   - Thông báo lỗi không lạm dụng `role="alert"` cho các đoạn văn tĩnh; chỉ giữ tiêu điểm rõ ràng và nhãn mô tả đầy đủ.
3. **Tương phản WCAG 2.2 AA (`design-system.md` §2.3):**
   - Chữ bài viết `#232522` trên `#FFFFFF` = `15.45:1` (`AAA`); chữ phụ `#5F625B` trên `#FFFFFF` = `6.20:1`.
   - Pill lỗi `404` / `500` / `503` dùng `#B42318` trên `#FDECEC` = `5.76:1` (hoặc `#A52B33` trên `#F9E9E8` = `5.96:1`).
   - Nút Primary (`#FFFFFF` trên `#A52B33`) = `7.02:1`; nút Secondary (`#232522` trên `#FFFFFF`, viền `#8C857A` = `3.65:1`).
   - Link nội bộ `#A52B33` trên `#FFFFFF` (`7.02:1`) và trên `#F4EFE7` (`6.08:1`), luôn có **gạch chân (`text-decoration: underline`)** hoặc icon mũi tên nội bộ `ArrowRight` để nhận biết link không chỉ bằng màu sắc.
4. **Hoạt động Không Cần JavaScript (`TC-017`):**
   - `/gioi-thieu` và `/chinh-sach` là HTML SSR/Static hoàn chỉnh (kể cả anchor `#...`).
   - Trang lỗi `404`, `Out-of-Range` và `503` render đầy đủ từ server với các liên kết `<a href="/">`, `<a href="/lich-thang/...">`, `<a href="/doi-ngay-am-duong">`, `<a href={currentPath}>Thử lại</a>`. Trên `Out-of-Range`, form chọn ngày/năm có thể dùng `<form method="get">` fallback hoặc submit chuẩn khi không có JS.

---

## 7. Checklist Tự kiểm tra Acceptance Criteria (`TASK/U10` & `PLAN TASK.md`)

- [x] **AC 1 — Các lỗi có hướng hồi phục:** Đặc tả đầy đủ 4 nhóm lỗi độc lập (`404 Not Found / Invalid Date`, `404 Out-of-Range`, `500 Internal Error`, `503 DATA_UNAVAILABLE`), giữ nguyên URL lỗi, ẩn Breadcrumb, kèm CTA hồi phục thực tế (`Về Hôm nay`, `Xem Lịch tháng`, `Đổi ngày`, `Thử lại`) và `DatePicker`/`YearPicker` trong phạm vi cho `Out-of-Range`.
- [x] **AC 2 — Không lộ stack:** Nghiêm cấm hiển thị stack trace, câu truy vấn SQL, đường dẫn file server, biến môi trường hay phản chiếu input thô gây XSS; chỉ hiển thị thông điệp tiếng Việt định sẵn và mã `requestId` ngắn cho `500`/`503`.
- [x] **AC 3 — Trang nguồn ghi phạm vi hỗ trợ/giới hạn:** `/gioi-thieu` phân tách rạch ròi `supportedSolarRange` mục tiêu (`1901–2100`) vs `verifiedSolarRange` động, giải thích rõ quy ước hồi tố `UTC+7` trước `1975`, hiển thị `rulesVersion`, `RuleSource[]`, trạng thái `FR-07` + disclaimer văn hóa dân gian, và đủ 5 anchor (`#phuong-phap`, `#nguon-du-lieu`, `#pham-vi`, `#van-hoa`, `#lien-he`); `/chinh-sach` dùng chung `ArticleLayout` phản ánh đúng Zero PII ở MVP.
- [x] **AC 4 — Không logo/text giả:** Thống nhất logo `AST-BRAND-01` + `activeNav="none"` trên Header, thay icon external-link bằng icon điều hướng nội bộ cho `/chinh-sach`, bỏ dấu phẩy thừa sau `Chính sách`, ẩn `AST-MOTIF-01` `< 768px`, giữ `SUPPORT_EMAIL` (`TBD-09`) không bịa email giả, không hardcode chuỗi minh họa từ mockup, kế thừa Footer `U03`, 0 production code/DB trước `G02`.
