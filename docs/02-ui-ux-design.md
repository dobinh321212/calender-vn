# Tài liệu Thiết kế UI/UX & Kiến trúc Thông tin — Lịch Việt

- **Task ID khởi tạo:** `U01` — Thiết kế sitemap và user flows *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW` (Phạm vi `U01`: Kiến trúc thông tin, Sitemap, Header/Footer, Ma trận Vào/Ra `FR P0` & Liên kết sang `docs/design/flows.md`; các phần Design Tokens `U02`, App Shell/Components `U03`, Screen Specs `U04`–`U10`, Responsive/State Matrix `U11` và Prototype `U12` sẽ được hoàn thiện tuần tự ở các task tương ứng trước Gate `U13` & `G02`)**
- **Ràng buộc Giai đoạn Design:** Tài liệu chỉ phục vụ đặc tả thiết kế UI/UX trước Design Gate `G02`. **KHÔNG** scaffold source code (`apps/web/`, `packages/calendar-engine/`), **KHÔNG** tạo database thật, và **KHÔNG** bịa dữ liệu âm lịch/Can Chi/tiết khí/giờ hoàng đạo/ngày nghỉ lễ.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](./MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL, Phần A §1–§3, Phần C §10–§14, §21, §23)
  - [00-product-brief.md](./00-product-brief.md) (`A01` — `DONE`, phạm vi MVP đã chốt)
  - [traceability.md](./requirements/traceability.md) (`A03` — `DONE`)
  - [ADR-001-002-016.md](./adr/ADR-001-002-016.md) & [decision-log.md](./project/decision-log.md) (`A04`, `S08`, `S15` — `DONE`)
  - [01-system-design.md](./01-system-design.md) (`S06` — `DONE`)
  - [interfaces.md](./design/interfaces.md) & [calendar-v1.yaml](../contracts/openapi/calendar-v1.yaml) (`S11` — `DONE`)
  - [routing-seo.md](./design/routing-seo.md) (`S12` — `DONE`)
  - [render-cache.md](./design/render-cache.md) (`S13` — `DONE`)
  - [security-operations.md](./design/security-operations.md) (`S14` — `DONE`)
  - [flows.md](./design/flows.md) *(đồng đầu ra của `U01`)*

---

## 1. Mục tiêu Thiết kế, Đối tượng Người dùng & Nguyên tắc Trải nghiệm

### 1.1 Định vị Sản phẩm trong Phase U (`ADR-001`, `ADR-002`, `ADR-015`)
- **Tên chính thức:** **Lịch Việt** (`Accepted` tại `A01`; domain `SITE_URL` và bộ nhận diện/logo sẽ đề xuất ở `U02` & chốt tại `U13`/`R01` theo `TBD-01`).
- **Bản chất sản phẩm:** Website tra cứu **Lịch Vạn Niên Việt Nam** theo chuẩn `Asia/Ho_Chi_Minh` (`UTC+7`), tuần bắt đầu **Thứ Hai** (`ADR-005`, `ADR-011`).
- **Phạm vi nền tảng:** **Web-first responsive** (`360px`–`1440px+`), trải nghiệm desktop rõ ràng và mobile browser hoàn chỉnh (không làm native mobile app ở MVP).
- **Ranh giới tuyệt đối:** Không biến sản phẩm thành ứng dụng lịch họp (meeting), quản lý công việc (task), todo hay habit tracker; không nhét menu, tab hay nút giữ chỗ tới tính năng `P1`–`P3` (`FR-08`–`FR-16`) vào hệ thống điều hướng MVP.

### 1.2 Persona & Ưu tiên Trải nghiệm Cốt lõi (`A01`, `MASTER_DESIGN.md` §1.4)

| Persona | Mục tiêu chính khi vào web | Điểm chạm màn hình ưu tiên | Yêu cầu UX bắt buộc |
|---|---|---|---|
| **Người tra cứu hằng ngày** | Biết ngay hôm nay ngày dương, ngày âm, rằm/mùng 1, lễ | `SCR-01` (`/`) | Thấy ngay thông tin chính ở vùng nhìn đầu tiên (`above the fold`) theo giờ `Asia/Ho_Chi_Minh`, chữ lớn, không cần login. |
| **Người lên kế hoạch gia đình** | Xem lịch tháng, chuyển tháng/năm, tìm ngày giỗ âm – dương, ngày lễ | `SCR-03`, `SCR-04`, `SCR-05`, `SCR-06` | Lưới 7 cột dễ quét (`T2`–`CN`), phân biệt `Tháng X` và `Tháng X nhuận` (`isLeapMonth`), đổi ngày 2 chiều không mơ hồ. |
| **Người quan tâm văn hóa** | Xem Can Chi, tiết khí, giờ hoàng đạo/hắc đạo, nguồn gốc ngày lễ | `SCR-01`, `SCR-02`, `SCR-06`, `/gioi-thieu` | Tách biệt rõ dữ liệu lịch xác minh (`DATA-CORE`) và nội dung dân gian tham khảo (`DATA-CULT` + disclaimer + `sourceIds`); ẩn an toàn khi `unavailable`. |
| **Người tìm từ Google (Deep link)** | Mở thẳng 1 ngày, tháng, năm hoặc ngày lễ từ kết quả tìm kiếm / link chia sẻ | `SCR-02`, `SCR-03`, `SCR-04`, `SCR-06` | Vào đúng URL canonical với SSR HTML đầy đủ không cần JS, có ngữ cảnh breadcrumb và nút về `Hôm nay` / `Lịch tháng`. |
| **Người dùng lớn tuổi / truy cập bàn phím** | Đọc rõ trên điện thoại hoặc máy tính, thao tác đơn giản | Toàn bộ `SCR-00`–`SCR-07` | Tương phản Light Mode đạt WCAG 2.2 AA (`FR-12`), không phụ thuộc gesture ẩn hoặc hover tooltip, touch target `44×44px`, keyboard-friendly. |

### 1.3 Nguyên tắc Phân tách Dữ liệu trên Giao diện (`ADR-008`, `ADR-016`)
1. **Dữ liệu lõi không thể mất (`DATA-CORE` & `DATA-REF`):** Ngày dương, thứ, ngày âm (kèm nhãn `"nhuận"` khi `isLeapMonth === true`), và ngày lễ đã xuất bản luôn hiển thị đầy đủ ngay cả khi khối `FR-07` (`DATA-CULT`) chưa sẵn sàng.
2. **Dữ liệu văn hóa có điều kiện (`FR-07` / `DATA-CULT`):** Can Chi (`Hệ A`: `vn-canchi-tet-lunar-v1`), Tiết khí (`UTC+7`) và 12 Giờ Hoàng đạo/Hắc đạo (`H1 Civil-day`: `13` segments) chỉ hiển thị giá trị khi từng thành phần đạt Gate `C07`–`C09` (`status === "verified"`). Nếu `status === "unavailable"`, UI ẩn riêng thành phần đó hoặc hiển thị thông báo trung lập *"Thông tin này đang được xác minh."* kèm liên kết tới `/gioi-thieu#van-hoa`, **tuyệt đối không bịa giá trị mẫu hay hiển thị số liệu giả**.
3. **Không hiển thị *"Việc nên làm / kiêng kỵ"* & Dark Mode ở MVP:** Hai hạng mục này đã chuyển sang `P1` (`X01`, `X04`) tại `A01`; không có khối dữ liệu hay nút bật/tắt giả trong UI MVP.
4. **Quy ước ví dụ trong tài liệu thiết kế:** Mọi ngày ví dụ trong bảng mô tả cấu trúc URL dùng ký hiệu tham số (`YYYY-MM-DD`, `{lunarDay}`, `{lunarMonthLabel}`); nếu cần minh họa bằng ngày cụ thể trong wireframe/prototype ở các task sau (`U04`–`U12`), phải lấy từ fixture đã xác minh hoặc gắn nhãn **`Minh họa`** (`lich-viet-design-review`).

---

## 2. Kiến trúc Thông tin (Information Architecture) & Sitemap MVP (`AC 1`, `AC 2`)

### 2.1 Sơ đồ Sitemap MVP & Phân tách Backlog `P1`–`P3`

```mermaid
flowchart TD
  ROOT["Lịch Việt (SCR-00 App Shell)<br/>Domain: SITE_URL (env)"]

  ROOT --> HOME["/ (SCR-01)<br/>Trang chủ: Hôm nay (Asia/Ho_Chi_Minh)"]
  ROOT --> DAY["/lich-ngay/YYYY-MM-DD (SCR-02)<br/>Chi tiết lịch ngày<br/>(/lich-ngay -> 307 về /)"]
  ROOT --> MONTH["/lich-thang/YYYY/MM (SCR-03)<br/>Lưới lịch tháng 7 cột + ?day=DD<br/>(/lich-thang -> 307 tháng VN hiện tại)"]
  ROOT --> YEAR["/lich-nam/YYYY (SCR-04)<br/>Tổng quan 12 tháng<br/>(/lich-nam -> 307 năm VN hiện tại)"]
  ROOT --> CONV["/doi-ngay-am-duong (SCR-05)<br/>Đổi ngày Dương <-> Âm (thường & nhuận)"]
  ROOT --> HOL["/ngay-le & /ngay-le/YYYY (SCR-06)<br/>Ngày lễ, kỷ niệm, truyền thống + ?category="]

  ROOT --> SUP["Nhóm Hỗ trợ & Lỗi (SCR-07)"]
  SUP --> ABOUT["/gioi-thieu<br/>Phương pháp, nguồn, phạm vi năm, rulesVersion"]
  SUP --> POLICY["/chinh-sach<br/>Chính sách bảo mật, quyền riêng tư & liên hệ"]
  SUP --> ERR["Error / Recovery Views (giữ nguyên URL lỗi)<br/>404 Invalid Route/Date · 404 Out-of-Range · 500 · 503"]

  ROOT -. "Ngoài MVP (KHÔNG gắn menu/link ở P0)" .-> POST["Backlog P1–P3 (Đã khóa khỏi điều hướng MVP)<br/>FR-08 Xem ngày tốt (X01) · FR-09 Đếm ngược (X02)<br/>FR-10 Văn khấn (X03) · FR-11 Phong tục (X03)<br/>FR-12 Dark mode/Cỡ chữ (X04)<br/>FR-13..16 Thời tiết/Nhắc lịch/Account/AI (X05–X11)"]

  style POST stroke-dasharray: 5 5,fill:#f4efe7,stroke:#5f625b
  style ERR fill:#f9e9e8,stroke:#b42318
```

### 2.2 Bản đồ Nút Thông tin & Cấu trúc Màn hình (`SCR-00`–`SCR-07`)

| Nhóm IA | Mã Màn hình | URL Chuẩn (`S12`) | Tầng Điều hướng | Vai trò trong Kiến trúc Thông tin | Chứa Link `P1`–`P3`? |
|---|---|---|---|---|---|
| **Khung chung** | `SCR-00` | Bao bọc mọi trang | Header, Mobile Drawer, Breadcrumb, Footer | Cung cấp điều hướng nhất quán toàn site, skip-link accessibility và điểm thoát về trang gốc. | **Không** |
| **Trang chủ** | `SCR-01` | `/` | Header cấp 1 (`Hôm nay`) | Hub trung tâm: trả lời ngay *"Hôm nay là ngày gì?"*, cung cấp mini-grid tháng, lối vào `Lịch ngày`, `Lịch tháng`, `Đổi ngày`, `Ngày lễ`. | **Không** |
| **Lịch ngày** | `SCR-02` | `/lich-ngay/YYYY-MM-DD` | Truy cập từ `SCR-01`, `SCR-03`, `SCR-05`, `SCR-06`, Deep link | Trang lá (leaf detail) giàu dữ liệu nhất cho một ngày cụ thể; có ngày trước/sau, copy link, `FR-07` có điều kiện và link về `SCR-03`. | **Không** |
| **Lịch tháng** | `SCR-03` | `/lich-thang/YYYY/MM` *(state `?day=DD`)* | Header cấp 1 (`Lịch tháng`) | Utility grid 7 cột (`T2`–`CN`) kèm `DayDetailPanel` cập nhật tức thì; cầu nối giữa `SCR-04` (Năm) và `SCR-02` (Ngày). | **Không** |
| **Lịch năm** | `SCR-04` | `/lich-nam/YYYY` | Header cấp 1 (`Lịch năm`) | Tổng quan 12 tháng dương lịch + mốc lễ chính; dẫn vào từng `SCR-03` tháng và `/ngay-le/YYYY`. | **Không** |
| **Đổi ngày** | `SCR-05` | `/doi-ngay-am-duong` | Header cấp 1 (`Đổi ngày`) | Công cụ chuyển đổi hai chiều (Dương → Âm, Âm → Dương hỗ trợ `isLeapMonth`); kết quả dẫn tới `SCR-02`. | **Không** |
| **Ngày lễ** | `SCR-06` | `/ngay-le`, `/ngay-le/YYYY` *(filter `?category=`)* | Header cấp 1 (`Ngày lễ`) | Danh mục ngày lễ chính thức, kỷ niệm và truyền thống theo năm dương lịch; mỗi sự kiện dẫn tới `SCR-02`. | **Không** |
| **Giới thiệu & Chính sách** | `SCR-07` | `/gioi-thieu`, `/chinh-sach` | Footer (và link từ `SourceNote`) | Minh bạch phương pháp `UTC+7`, phạm vi năm thực tế đã kiểm chứng (`verifiedSolarRange`), `RuleSource[]`, `rulesVersion`, quyền riêng tư và kênh liên hệ. | **Không** |
| **Lỗi & Phục hồi** | `SCR-07` | Render tại URL gây lỗi | Error boundary / `notFound()` | Phân tách rõ `Invalid Date / Route` (`404`), `Out-of-Range` (`404`), `Server/DB Unavailable` (`503`), `Unexpected Error` (`500`) kèm CTA phục hồi thật. | **Không** |

> **Ghi chú kỹ thuật (Không nằm trong sitemap người dùng):** `/robots.txt`, `/sitemap.xml`, `/sitemap-*.xml`, `/api/v1/calendar/*`, `/healthz` và `/api/internal/*` là các route kỹ thuật/API được đặc tả tại [routing-seo.md](./design/routing-seo.md) và [interfaces.md](./design/interfaces.md), không xuất hiện trên menu giao diện người dùng.

---

## 3. Thiết kế Điều hướng Toàn cục: Header, Mobile Drawer, Breadcrumb & Footer (`AC 2`)

### 3.1 Cấu trúc Header Desktop (`>= 1024px`)

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ [Skip to main content (chỉ hiện khi focus)]                                │
│ [Logo + Lịch Việt (link -> /)]   Hôm nay | Lịch tháng | Lịch năm | Đổi ngày | Ngày lễ │
└────────────────────────────────────────────────────────────────────────────┘
```

| Vị trí | Thành phần | Nhãn hiển thị | Đích đến (`href`) | Trạng thái Active (`aria-current="page"`) | Ghi chú UX & Phạm vi |
|---|---|---|---|---|---|
| **Trái** | Brand Identity (`<a>`) | `Lịch Việt` | `/` | Khi đang ở `/` | Chỉ 1 link trang chủ rõ ràng; **không** dùng `<h1>` cho logo ở header để giữ `<h1>` cho tiêu đề nội dung chính của từng trang (`U03`). |
| **Giữa / Phải** | Nav Item 1 | `Hôm nay` | `/` | Khi `pathname === "/"` | Luôn đưa về ngày hôm nay theo giờ `Asia/Ho_Chi_Minh`. |
| **Giữa / Phải** | Nav Item 2 | `Lịch tháng` | `/lich-thang/{vnYear}/{vnMonth}` | Khi `pathname` bắt đầu bằng `/lich-thang` | Trỏ thẳng tới tháng VN hiện tại (hoặc dùng `/lich-thang` → `307` nếu chưa có context SSR, ưu tiên render URL canonical sẵn trên SSR để tránh hop redirect). |
| **Giữa / Phải** | Nav Item 3 | `Lịch năm` | `/lich-nam/{vnYear}` | Khi `pathname` bắt đầu bằng `/lich-nam` | Trỏ thẳng tới năm VN hiện tại. |
| **Giữa / Phải** | Nav Item 4 | `Đổi ngày` | `/doi-ngay-am-duong` | Khi `pathname === "/doi-ngay-am-duong"` | Truy cập nhanh công cụ chuyển đổi hai chiều từ mọi trang. |
| **Giữa / Phải** | Nav Item 5 | `Ngày lễ` | `/ngay-le` *(hoặc `/ngay-le/{vnYear}`)* | Khi `pathname` bắt đầu bằng `/ngay-le` | Nhất quán `D-S12-03`: `/ngay-le` SSR `200 OK` năm hiện tại (`canonical` về `/ngay-le/{currentVnYear}`). |

- **Lý do không đưa `"Lịch ngày"` thành mục riêng trên thanh menu cấp 1 (`MASTER_DESIGN.md` §10.2):** `Hôm nay` (`/`) đã mở trực tiếp góc nhìn ngày hiện tại kèm CTA `"Xem chi tiết ngày"`, đồng thời người dùng đi vào `SCR-02` từ `Hôm nay`, ô lịch tháng (`SCR-03`), `Đổi ngày` (`SCR-05`) hoặc `Ngày lễ` (`SCR-06`). Tránh 2 mục trùng nghĩa (`Hôm nay` vs `Lịch ngày`) trên thanh menu hẹp.

### 3.2 Cấu trúc Header Mobile (`360px`–`1023px`) & Accessible Menu Drawer

```text
Thanh đỉnh Mobile (Top Bar):
┌──────────────────────────────────────┐
│ [Lịch Việt -> /]   [Đổi ngày] [☰ Menu] │
└──────────────────────────────────────┘
  * Ghi chú: Nút chọn ngày nhanh / hoặc link nhanh "Hôm nay" đặt ngay trong
    vùng điều khiển đầu trang của từng màn hình hoặc trong drawer để Top Bar
    ở 360px không bị chật chữ, đảm bảo vùng chạm >= 44x44px.

Khi mở Menu Drawer (Overlay):
┌──────────────────────────────────────┐
│ Điều hướng                    [✕ Đóng] │
├──────────────────────────────────────┤
│ • Hôm nay (/)                        │
│ • Lịch tháng (/lich-thang/YYYY/MM)   │
│ • Lịch năm (/lich-nam/YYYY)          │
│ • Đổi ngày âm dương (/doi-ngay-...)  │
│ • Ngày lễ (/ngay-le)                 │
├──────────────────────────────────────┤
│ Thông tin                            │
│ • Giới thiệu & Phương pháp           │
│ • Chính sách & Quyền riêng tư        │
└──────────────────────────────────────┘
```

- **Quy tắc tương tác Mobile Menu (`NFR-06`, `NFR-07`):**
  1. Nút `☰ Menu` dùng thẻ `<button type="button" aria-expanded="..." aria-controls="mobile-nav-drawer" aria-label="Mở menu điều hướng">`.
  2. Khi mở drawer: **focus chuyển vào nút Đóng hoặc mục đầu tiên**, áp dụng **focus trap** bên trong drawer, khóa cuộn nền (`overflow: hidden`) một cách an toàn; nhấn `Escape`, bấm backdrop, hoặc chọn bất kỳ link nào đều đóng drawer và trả focus về nút `☰ Menu` (nếu đóng tại chỗ).
  3. Tất cả mục menu đều có chiều cao vùng chạm tối thiểu `44px`.

### 3.3 Hệ thống Breadcrumb (`BreadcrumbList` đồng bộ UI & JSON-LD `S12` §6.2)

> Nguyên tắc bắt buộc: Breadcrumb hiển thị trên UI phải khớp **100%** cấu trúc `BreadcrumbList` trong JSON-LD (không tạo breadcrumb ẩn chỉ dành cho SEO).

| Màn hình | Chuỗi Breadcrumb | Hành vi liên kết |
|---|---|---|
| `SCR-01` (`/`) | *Không hiển thị breadcrumb* | Trang chủ là gốc cấp 0. |
| `SCR-02` (`/lich-ngay/YYYY-MM-DD`) | `Trang chủ` (`/`) › `Lịch năm YYYY` (`/lich-nam/YYYY`) › `Tháng M` (`/lich-thang/YYYY/MM?day=DD`) › `Ngày DD/MM/YYYY` *(current)* | Mục cuối là text tĩnh có `aria-current="page"` (không phải link); bấm `Tháng M` giữ được ngữ cảnh `?day=DD`. |
| `SCR-03` (`/lich-thang/YYYY/MM`) | `Trang chủ` (`/`) › `Lịch năm YYYY` (`/lich-nam/YYYY`) › `Tháng M/YYYY` *(current)* | Cho phép lùi nhanh từ lưới tháng lên tổng quan năm. |
| `SCR-04` (`/lich-nam/YYYY`) | `Trang chủ` (`/`) › `Lịch năm YYYY` *(current)* | Điều hướng đơn giản 2 cấp. |
| `SCR-05` (`/doi-ngay-am-duong`) | `Trang chủ` (`/`) › `Đổi ngày âm dương` *(current)* | Điều hướng 2 cấp. |
| `SCR-06` (`/ngay-le`, `/ngay-le/YYYY`) | `Trang chủ` (`/`) › `Ngày lễ năm YYYY` *(current)* | Điều hướng 2 cấp. |
| `SCR-07` (`/gioi-thieu`, `/chinh-sach`) | `Trang chủ` (`/`) › `Giới thiệu & Phương pháp` *(hoặc `Chính sách`)* | Điều hướng 2 cấp. |
| `SCR-07` (Trang lỗi `404`/`500`/`503`) | *Không hiển thị breadcrumb giả hoặc chỉ hiện nút hành động phục hồi* | Tránh người dùng bấm nhầm breadcrumb chứa tham số lỗi. |

### 3.4 Cấu trúc Footer & Quy tắc Chống Link Chết / Menu Ngoài Phạm vi (`AC 2`)

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ LỊCH VIỆT — Tra cứu Lịch Âm Dương Việt Nam (UTC+7)                         │
│ Dữ liệu tham khảo văn hóa (Can Chi, tiết khí, giờ tốt) chỉ mang tính       │
│ tham khảo truyền thống.                                                    │
├──────────────────────┬──────────────────────────┬──────────────────────────┤
│ Tra cứu chính        │ Minh bạch & Nguồn        │ Liên hệ & Phiên bản      │
│ • Hôm nay (/)        │ • Giới thiệu & Phương    │ • Kênh góp ý / báo lỗi   │
│ • Lịch tháng         │   pháp (/gioi-thieu)     │   (/gioi-thieu#lien-he)  │
│ • Lịch năm           │ • Nguồn dữ liệu          │ • Phiên bản quy tắc:     │
│ • Đổi ngày âm dương  │   (/gioi-thieu#nguon)    │   {rulesVersion}         │
│ • Ngày lễ            │ • Chính sách bảo mật     │ • Phạm vi xác minh:      │
│                      │   (/chinh-sach)          │   {verifiedRangeLabel}   │
└──────────────────────┴──────────────────────────┴──────────────────────────┘
│ © Lịch Việt — Không chứa mục P1/P2/P3 chưa phát hành                       │
```

- **Kiểm soát chặt chẽ Anti-Filler & Anti-Dead-Link (`AC 2`, `S12` §7):**
  1. **Cấm `href="#"` hoặc nút `"Sắp ra mắt"`:** Tuyệt đối không đặt các mục `Xem ngày tốt`, `Đếm ngược Tết`, `Văn khấn`, `Phong tục`, `Dark Mode`, `Cỡ chữ`, `Thời tiết`, `Nhắc lịch`, `Đăng nhập / Cài đặt` ở bất kỳ vị trí nào trong Header, Mobile Drawer, Footer hay Card CTA của MVP.
  2. **Kiểm soát `TBD-01` & `TBD-09`:** Kênh email báo lỗi dữ liệu đã chốt phương thức email tại `A04` (`TBD-09`), địa chỉ email chính thức sẽ gắn tại `U10`/`R01` (nếu chưa chốt địa chỉ cụ thể ở môi trường dev/preview trước `R01`, liên kết trỏ tới `/gioi-thieu#lien-he` giải thích quy trình phản hồi, không bịa địa chỉ `contact@fake-domain.vn` hay link `mailto:` rỗng).
  3. **Thông tin minh bạch động theo `CalendarMetaDto`:** Footer hiển thị `rulesVersion` và nhãn phạm vi thực tế (`verifiedSolarRange` nếu đã kiểm chứng hoặc trạng thái đang kiểm chứng nếu chưa khóa `Q01`) lấy từ `CalendarService.getMeta()`, không hardcode chuỗi `"chính xác 100%"`.

---

## 4. Ma trận Đường Vào / Đường Ra, Deep Link & Phục hồi cho Mọi `FR P0` (`AC 1`)

Bảng dưới đây bảo đảm **100% yêu cầu `FR P0` (`FR-01`–`FR-06`, `FR-07 P0*`, `FR-12 Light Mode`, `SCR-07`)** đều có đường vào (entry), đường ra (exit), hỗ trợ deep link trực tiếp và kịch bản phục hồi khi gặp lỗi hoặc thao tác bằng bàn phím:

| FR / Nhóm | Màn hình | Đường vào (Entry Points) | Đường ra (Exit Points) | Deep Link & Khôi phục Reload/Back | Keyboard & Error Recovery (`UX-F08`) |
|---|---|---|---|---|---|
| **`FR-01`** Trang chủ | `SCR-01` (`/`) | - Mở gốc `/` trực tiếp<br>- Logo `Lịch Việt` / Menu `Hôm nay`<br>- Nút `Về Hôm nay` trên `SCR-02`..`SCR-07` | - `Xem chi tiết ngày` → `SCR-02` (`/lich-ngay/{today}`)<br>- `Ngày trước` / `Ngày sau` / `Chọn ngày` → `SCR-02`<br>- Bấm ô trên mini-grid → `SCR-02` *(hoặc preview + link)*<br>- `Xem lịch tháng` → `SCR-03`<br>- Sự kiện sắp tới → `SCR-02`<br>- Header/Footer → mọi `SCR` MVP | - `/` luôn trả hôm nay theo `Asia/Ho_Chi_Minh`.<br>- Bỏ qua query lạ (`?utm_*`), canonical `/`.<br>- Khi qua `00:00 VN` tự đồng bộ ngày mới (`S13`). | - Skip link → Hero ngày hôm nay.<br>- Nếu `503`/`500`: `SCR-07` fallback + nút `Thử lại` + `Đổi ngày` (không hiện ngày âm giả). |
| **`FR-02`** Lịch ngày | `SCR-02` (`/lich-ngay/YYYY-MM-DD`) | - Google / link chia sẻ<br>- CTA từ `SCR-01`, `SCR-03` (`DayDetailPanel`), `SCR-05` (`ConverterResult`), `SCR-06` (`HolidayItem`)<br>- `/lich-ngay` → `307` về `/` | - `Ngày trước` / `Ngày sau` → `/lich-ngay/{prev\|next}`<br>- `Chọn ngày` → `/lich-ngay/{picked}`<br>- `Hôm nay` → `/`<br>- `Xem lịch tháng` / Breadcrumb → `/lich-thang/YYYY/MM?day=DD`<br>- `Sao chép liên kết` (tại chỗ) | - Giữ nguyên `YYYY-MM-DD` khi reload hoặc qua nửa đêm VN (`AC-02.5`).<br>- Back/Forward đi đúng từng ngày đã duyệt. | - Nút `Ngày trước` / `Ngày sau` có `aria-label` rõ, `disabled` tại `minSolarYear-01-01` và `maxSolarYear-12-31`.<br>- Ngày sai / ngoài range → `404` `SCR-07` tại chỗ với nút `Về Hôm nay`, `Đổi ngày`, `Lịch tháng hiện tại`. |
| **`FR-03`** Lịch tháng | `SCR-03` (`/lich-thang/YYYY/MM`) | - Header `Lịch tháng`<br>- Link `Xem lịch tháng` từ `SCR-01`, `SCR-02`<br>- Bấm tháng từ `SCR-04`<br>- `/lich-thang` → `307` tháng VN; `/lich-thang/YYYY/M` → `308` | - Bấm ô cùng tháng → cập nhật `?day=DD` (`router.replace`) + cập nhật `DayDetailPanel`<br>- `Chi tiết ngày` trong panel → `/lich-ngay/YYYY-MM-DD`<br>- Ô tháng trước/sau → `/lich-thang/{adjY}/{adjM}?day={adjD}`<br>- `‹` / `›` / Picker → tháng khác<br>- Breadcrumb → `SCR-04` | - Deep link `/lich-thang/YYYY/MM?day=DD` mở đúng tháng và chọn đúng `DD`.<br>- Back từ `SCR-02` về `SCR-03` khôi phục đúng `?day=DD`. | - Keyboard grid (`Tab` / `Enter` / `Arrow` theo `U06`), ô ngoài range `disabled` (không tạo `<a>`).<br>- `?day=31` sai (tháng 30 ngày) → fallback mặc định + `StatusBanner` giải thích (`D-S12-02`). |
| **`FR-04`** Lịch năm | `SCR-04` (`/lich-nam/YYYY`) | - Header `Lịch năm`<br>- Breadcrumb từ `SCR-03`<br>- `/lich-nam` → `307` năm VN hiện tại<br>- Deep link `/lich-nam/YYYY` | - Bấm tiêu đề tháng (1–12) → `/lich-thang/YYYY/MM`<br>- `‹` / `›` / YearPicker → `/lich-nam/{otherYear}`<br>- `Năm nay` → `/lich-nam/{vnYear}`<br>- `Xem ngày lễ` → `/ngay-le/YYYY` | - Reload/Back/Forward giữ nguyên `YYYY`. | - Chỉ 12 link tiêu đề tháng (không tạo 365+ tab stop thừa).<br>- Disable `Năm trước`/`Năm sau` ở biên; năm sai/ngoài range → `404` `SCR-07`. |
| **`FR-05`** Đổi ngày | `SCR-05` (`/doi-ngay-am-duong`) | - Header / Mobile Drawer / Footer `Đổi ngày`<br>- CTA phục hồi từ `SCR-07` (`404`/`Out-of-Range`)<br>- Deep link `/doi-ngay-am-duong` | - Kết quả hợp lệ → CTA `Xem lịch ngày` (`/lich-ngay/YYYY-MM-DD`)<br>- `Sao chép` kết quả (tại chỗ)<br>- Đổi tab chiều / sửa input / `Đặt lại` (tại chỗ) | - Reload reset form sạch sẽ; Back từ `SCR-02` quay lại `/doi-ngay-am-duong`. | - Nhãn `"Ngày"`, `"Tháng"`, `"Năm"`, radio/select tách biệt `Tháng X` vs `Tháng X nhuận` (`isLeapMonth`).<br>- Lỗi `422` gắn tại trường + focus về trường lỗi đầu tiên khi submit; xóa/vô hiệu kết quả cũ khi sửa input (`AC-05.4`). |
| **`FR-06`** Ngày lễ | `SCR-06` (`/ngay-le`, `/ngay-le/YYYY`) | - Header / Mobile Drawer / Footer `Ngày lễ`<br>- Link `Xem ngày lễ` từ `SCR-04`<br>- Deep link `/ngay-le/YYYY?category=...` | - Bấm sự kiện → `/lich-ngay/YYYY-MM-DD`<br>- Đổi năm → `/ngay-le/{YYYY}`<br>- Đổi filter → `router.replace ?category=...`<br>- Link nguồn → `/gioi-thieu#nguon` | - Deep link `/ngay-le/YYYY?category=...` khôi phục đúng năm & danh mục; Back từ `SCR-02` giữ nguyên filter. | - Filter bằng nút/link semantic `aria-pressed` hoặc tabs chuẩn.<br>- Empty filter → `EmptyState` + nút `Xóa bộ lọc`. `?category=invalid` → fallback `all` + `StatusBanner` nhẹ. |
| **`FR-07`** (`P0*`) Văn hóa ngày | Nhúng trong `SCR-01`, `SCR-02` *(tóm tắt ở panel `SCR-03`)* | - Vào qua `SCR-01`, `SCR-02`, `SCR-03` | - Link `Nguồn & phương pháp` trên `SourceNote` → `/gioi-thieu#van-hoa` | - Kế thừa theo ngày đang xem trên `SCR-01`/`SCR-02`. | - Từng mục (`canChi`, `solarTerm`, `auspiciousHours`) kiểm tra `status` độc lập: `unavailable` → ẩn riêng/hiện ghi chú đang xác minh, không lỗi trang. |
| **`FR-12`** Light Mode `P0` | `SCR-00`–`SCR-07` | - Mặc định toàn bộ ứng dụng | — | - Nhất quán giữa SSR và Client hydration (không toggle Dark Mode ở MVP). | - Contrast WCAG 2.2 AA, `200%` zoom không mất chức năng, `prefers-reduced-motion`, focus visible. |
| **Support & Lỗi** | `SCR-07` (`/gioi-thieu`, `/chinh-sach`, Error Views) | - Footer (`Giới thiệu`, `Chính sách`)<br>- `SourceNote` trên `SCR-01`, `SCR-02`, `SCR-06`<br>- Mọi URL lỗi / outage | - `Về Hôm nay` (`/`)<br>- `Lịch tháng hiện tại` (`/lich-thang/{vnY}/{vnM}`)<br>- `Đổi ngày âm dương` (`/doi-ngay-am-duong`)<br>- `Thử lại` (khi `500`/`503`) | - Trang lỗi giữ nguyên URL lỗi trên address bar để user sửa hoặc bấm `Back`. | - Phân biệt rõ `Invalid Date` vs `Out-of-Range` (kèm Year/Date picker trong phạm vi hợp lệ); `noindex, nofollow`; không lộ stack trace. |

---

## 5. Lộ trình Hoàn thiện Tài liệu UI/UX (Phase U: `U01`–`U13`)

Tài liệu `docs/02-ui-ux-design.md` đóng vai trò **tài liệu gốc hợp nhất của Phase U**, kết nối tới các spec chi tiết được tạo lần lượt theo tiến độ phê duyệt:

| Task ID | Phạm vi thực hiện | Tài liệu Đầu ra | Cổng kiểm soát / Gate Asset UI | Trạng thái hiện tại |
|---|---|---|---|---|
| **`U01`** | Kiến trúc thông tin, Sitemap, Header/Footer, User Flows `UX-F01`–`UX-F08` | [02-ui-ux-design.md](./02-ui-ux-design.md) · [flows.md](./design/flows.md) | Không cần ảnh UI (`Reviewer` kiểm định độc lập) | **`IN_REVIEW`** *(Task hiện tại)* |
| **`U02`** | Nhận diện thương hiệu, 2–3 concept màu/font, Design Tokens (`ADR-009`), Asset Manifest | `docs/design/design-system.md` · `docs/design/assets/manifest.md` | **Cần Chủ dự án tạo/duyệt ảnh & chọn concept** | `TODO` (chờ `U01`) |
| **`U03`** | App Shell (`SCR-00`) & Shared Component Inventory (`DateNavigator`, `DayHero`, `CalendarCell`...) | `docs/design/screens/SCR-00-shell.md` · `docs/design/components.md` | **Cần Chủ dự án tạo/duyệt ảnh** | `TODO` |
| **`U04`–`U10`** | Wireframe, High-fidelity Desktop (`1440px`) & Mobile (`390px`), Data Mapping từng màn hình `SCR-01`–`SCR-07` | `docs/design/screens/SCR-01..07-*.md` · `docs/design/mockups/SCR-01..07/` | **Cần Chủ dự án tạo/duyệt ảnh từng màn hình** | `TODO` |
| **`U11`** | Audit Responsive (`360/390/768/1024/1440px`), Accessibility WCAG 2.2 AA & State Matrix | `docs/design/responsive-a11y.md` · `docs/design/state-matrix.md` | **Cần Chủ dự án duyệt ảnh annotated** | `TODO` |
| **`U12`–`U13`** | Prototype tương tác tách biệt (không phải production code) & Nghiệm thu UI/UX | `docs/design/prototype/` · `docs/design/prototype-guide.md` · `docs/reviews/ui-ux-review.md` | **Gate `U13` — Chủ dự án phê duyệt trước `G01`/`G02`** | `TODO` |

---

## 6. Danh sách Quyết định Mở (`Proposed` / `TBD`) Cần Lưu ý Khi Tiếp tục Phase U

1. **`TBD-01` (`ADR-015`):** Domain chính thức (`SITE_URL`), logo và bộ nhận diện đồ họa — hiện dùng tên **Lịch Việt** (`Accepted`), giữ `SITE_URL` qua env; sẽ đề xuất concept tại `U02` và chốt domain trước `R01`.
2. **`TBD-04` (`ADR-011`, `D-S12-02`):** Hành vi `selectedDay` khi bấm `‹` / `›` đổi tháng trên `SCR-03` đang để `Proposed` là **đặt về ngày `1`** (trừ bấm `Hôm nay`) — cần đối chiếu và chốt chính thức trên mockup/prototype `U06`/`U13`.
3. **`TBD-09` (`A04`):** Kênh liên hệ báo lỗi dữ liệu đã chốt dùng **email**; địa chỉ email cụ thể sẽ điền tại `U10`/`R01` (hiện Footer/Header không dùng link `mailto:` giả).
4. **Cổng dữ liệu `FR-07` (`ADR-008`, `ADR-016`):** Mọi luồng `SCR-01` và `SCR-02` trong Phase U phải thiết kế đủ **hai trạng thái hiển thị**: `verified` (có `sourceIds` + disclaimer) và `unavailable` (ẩn riêng phần chưa qua Gate `C07`–`C09`).
