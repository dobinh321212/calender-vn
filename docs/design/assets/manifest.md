# Asset Manifest & Quản lý Bản quyền Tài nguyên UI — Lịch Việt

- **Task ID:** `U02` (khởi tạo) → `U03` (`SCR-00`) → `U04` (`SCR-01`) → `U05` (`SCR-02`) → `U06` (cập nhật tài sản `SCR-03`) *(Phase U: `U01`–`U13`)*
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`IN_REVIEW` (`U06`)** *(Đã nghiệm thu `U02`–`U05` [`DONE`]; đã bổ sung 2 ảnh mockup `SCR-03` đã duyệt `AST-U06-01`–`02` từ `TASK/U06`)*
- **Tham chiếu bắt buộc:**
  - [design-system.md](../design-system.md) (`U02` — `DONE`)
  - [SCR-00-shell.md](../screens/SCR-00-shell.md) & [components.md](../components.md) (`U03` — `DONE`)
  - [SCR-01-home.md](../screens/SCR-01-home.md) & [mockups/SCR-01/README.md](../mockups/SCR-01/README.md) (`U04` — `DONE`)
  - [SCR-02-day.md](../screens/SCR-02-day.md) & [mockups/SCR-02/README.md](../mockups/SCR-02/README.md) (`U05` — `DONE`)
  - [SCR-03-month.md](../screens/SCR-03-month.md) & [mockups/SCR-03/README.md](../mockups/SCR-03/README.md) (`U06` — `IN_REVIEW`)
  - [ADR-009.md](../../adr/ADR-009.md) (`Palette, Font CSP & Nhận diện`)
  - [security-operations.md](../security-operations.md) (`D-S14-01`: CSP `font-src 'self'`, `img-src 'self' data:`)
  - [TASK/U02](../../../TASK/U02%20Thi%E1%BA%BFt%20k%E1%BA%BF%20nh%E1%BA%ADn%20di%E1%BB%87n%20v%C3%A0%20design%20tokens%20(done).md) · [TASK/U03](../../../TASK/U03%20Thi%E1%BA%BFt%20k%E1%BA%BF%20App%20Shell%20v%C3%A0%20component%20shared%20(done).md) · [TASK/U04](../../../TASK/U04%20Thi%E1%BA%BFt%20k%E1%BA%BF%20SCR-01%20Trang%20ch%E1%BB%A7%20H%C3%B4m%20nay%20(done).md) · [TASK/U05](../../../TASK/U05%20Thi%E1%BA%BFt%20k%E1%BA%BF%20SCR-02%20L%E1%BB%8Bch%20ng%C3%A0y%20(done).md) · [TASK/U06](../../../TASK/U06%20Thi%E1%BA%BFt%20k%E1%BA%BF%20SCR-03%20L%E1%BB%8Bch%20th%C3%A1ng.md)

---

## 1. Quy tắc Quản trị Tài nguyên & Bản quyền

1. **Nguyên tắc Self-Hosted & Zero External Runtime Dependencies (`D-S14-01`):**
   - Toàn bộ font chữ, logo, icon và SVG trang trí khi đưa vào ứng dụng (`W01`+) phải được đóng gói nội bộ (`next/font/google` build-time self-host hoặc `apps/web/public/`), tuyệt đối không nạp font/ảnh từ CDN bên thứ ba lúc runtime để giữ chặt CSP (`font-src 'self'`, `img-src 'self' data:`).
2. **Nguyên tắc Nguyên bản — Không Sao chép (`AC 3`):**
   - Không sao chép logo, icon độc quyền, hình minh họa hay tài sản có bản quyền từ các ứng dụng/website Lịch Vạn Niên khác.
   - Mọi SVG thương hiệu (`lv-logo-mark.svg`) và họa tiết tiết chế của *Lịch Việt* là thiết kế vector nguyên bản cho dự án.
3. **Ranh giới Tham chiếu vs Dữ liệu Thật (`TASK/U02` §6.8):**
   - Các ảnh moodboard/mockup trong `docs/design/assets/` và `docs/design/mockups/` **chỉ là tư liệu thiết kế tham chiếu**, **không** đưa vào `apps/web/public/` và **không** trích xuất ngày âm/dương minh họa trong ảnh (`17/03/2025`, `18/02/Ất Tỵ`, `17/06/2025`, `12/05`, `Kỷ Mão`, `25/12/2026`, `Tháng 12/2026`, `18/12 Hôm nay`) làm dữ liệu thật hoặc fixture kiểm thử.

---

## 2. Danh mục Tài nguyên Hiện có (`U02`–`U06` — Đã lưu & Kiểm tra SHA-256)

| Asset ID | Đường dẫn trong Repo | Kích thước / Dung lượng | SHA-256 Checksum | Nguồn gốc & Giấy phép | Trạng thái & Quy tắc sử dụng |
|---|---|---|---|---|---|
| **`AST-U02-01`** | [moodboard-desktop.jpg](./moodboard-desktop.jpg) | `1008 × 703 px` · `145,794 bytes` (`image/jpeg`) | `a95c2a1ae5c21fa938e1668c3161b8c4101698cfe6b25ae43d566354abd47da8` | Ảnh moodboard AI do Chủ dự án cung cấp & phê duyệt tại `U02` (`2026-12-18`), quyền sử dụng nội bộ dự án *Lịch Việt*. | **`Approved Reference`** — Chỉ dùng làm tham chiếu cho `U02`–`U12`; **nguồn chuẩn cho hình khối Logo** (tờ lịch + trăng khuyết). *Lưu ý sửa lỗi:* lưới tháng trong ảnh thiếu ngày `31/03`; ngày mẫu chỉ mang tính minh họa. |
| **`AST-U02-02`** | [moodboard-mobile.jpg](./moodboard-mobile.jpg) | `517 × 693 px` · `57,824 bytes` (`image/jpeg`) | `3ab914f20f92e3a99509ec59cd19c220b4af466630f8865e63b2238a1d3ba18f` | Ảnh moodboard AI do Chủ dự án cung cấp & phê duyệt tại `U02` (`2026-12-18`), quyền sử dụng nội bộ dự án *Lịch Việt*. | **`Approved Reference`** — Chỉ dùng làm tham chiếu bố cục mobile `390px` & nút/input lỗi. *Lưu ý sửa lỗi:* **không dùng logo trăng+mây** trong ảnh (dùng thống nhất logo từ `AST-U02-01`), và thay bottom bar 3 mục bằng **Mobile Top Bar + Accessible Drawer 5 mục MVP** (`U01`). |
| **`AST-U03-01`** | [scr-00-shell-desktop.jpg](./scr-00-shell-desktop.jpg) | `1075 × 771 px` · `69,421 bytes` (`image/jpeg`) | `1acf1cfc10d6f95da0218036625605aff5d0c72b4be29c5ac0c302ef677e4d1d` | Ảnh mockup `SCR-00` Desktop do Chủ dự án cung cấp & phê duyệt tại `U03` (`2026-12-18`), quyền sử dụng nội bộ dự án *Lịch Việt*. | **`Approved Reference`** — Tham chiếu bố cục Desktop Header 5 mục MVP, Breadcrumb, thanh `DateNavigator` và Footer 4 link. Nhãn `"Minh họa"` và chuỗi `"Tháng 3 năm 2025"` trong ảnh **chỉ dùng minh họa**, không đưa vào production/fixture. |
| **`AST-U03-02`** | [scr-00-shell-mobile.jpg](./scr-00-shell-mobile.jpg) | `1145 × 764 px` · `102,535 bytes` (`image/jpeg`) | `6feb977138284ca111cd9dadc29c235408ddd0ecfb12a4343f0e8c9a78042d1a` | Ảnh mockup `SCR-00` Mobile (`Menu đóng` & `Menu mở`) do Chủ dự án cung cấp & phê duyệt tại `U03` (`2026-12-18`), quyền sử dụng nội bộ dự án *Lịch Việt*. | **`Approved Reference`** — Tham chiếu Mobile Top Bar thống nhất logo `AST-U02-01`, nút `☰ Menu` và Slide-over Drawer (5 mục MVP + `Giới thiệu`, `Chính sách`), hỗ trợ `Escape`/focus trap/focus return/touch `>= 44px`. Nhãn `"Minh họa"` và `"Tháng 3 năm 2025"` không đưa vào production. |
| **`AST-U04-01`** | [scr-01-home-desktop.jpg](../mockups/SCR-01/scr-01-home-desktop.jpg) | `1082 × 769 px` · `119,456 bytes` (`image/jpeg`) | `a836ff4d6037ffa0c058d67722eb0e68ef24a1ba1d32f6df699cef3105686932` | Ảnh mockup `SCR-01` Desktop do Chủ dự án cung cấp & phê duyệt tại `U04` (`2026-12-18`), quyền sử dụng nội bộ dự án *Lịch Việt*. | **`Approved Reference`** — Tham chiếu bố cục 2 cột Trang chủ (`DayHero` trái, `CompactMonthGrid` + `UpcomingHolidays` phải). *Lưu ý hiệu chỉnh:* ẩn Breadcrumb trên `/`; không làm mờ ngày `19`, `25`, `26` cùng tháng; bổ sung số âm trong ô lịch tháng; không hardcode `18/12/2026`, `25/12 Giáng sinh`, `01/01 Tết Dương lịch`. |
| **`AST-U04-02`** | [scr-01-home-mobile.jpg](../mockups/SCR-01/scr-01-home-mobile.jpg) | `538 × 779 px` · `64,053 bytes` (`image/jpeg`) | `471df49a7317b5e3caaad151a618fd4eefa41e666db80c0edec009b04296894e` | Ảnh mockup `SCR-01` Mobile do Chủ dự án cung cấp & phê duyệt tại `U04` (`2026-12-18`), quyền sử dụng nội bộ dự án *Lịch Việt*. | **`Approved Reference`** — Tham chiếu bố cục 1 cột Mobile `390px`. *Lưu ý hiệu chỉnh:* tách `DateNavigator mode="day"` khỏi thanh tháng; bổ sung số âm vào ô lịch; ẩn họa tiết `AST-MOTIF-01` dưới `768px`; kế thừa đầy đủ Footer `U03` (4 link + logo + metadata). |
| **`AST-U05-01`** | [scr-02-day-desktop.jpg](../mockups/SCR-02/scr-02-day-desktop.jpg) | `719 × 778 px` · `100,644 bytes` (`image/jpeg`) | `5be21da689a9fc94c57a0c4cd7429080c9bc34441de1fe611a7c5ce162108064` | Ảnh mockup `SCR-02` Desktop do Chủ dự án cung cấp & phê duyệt tại `U05` (`2026-12-18`), quyền sử dụng nội bộ dự án *Lịch Việt*. | **`Approved Reference`** — Tham chiếu bố cục 2 cột Desktop `Lịch ngày` (`DayHero` trái, `InfoCard` phải, `HourTable` 13 segments bên dưới). *Lưu ý hiệu chỉnh:* đặt `activeNav="none"` (không gạch chân `Hôm nay`), Breadcrumb 4 cấp đồng bộ JSON-LD, thêm CTA `Xem lịch tháng`, không hardcode `25/12/2026` / `Giáng sinh`. |
| **`AST-U05-02`** | [scr-02-day-mobile.jpg](../mockups/SCR-02/scr-02-day-mobile.jpg) | `513 × 761 px` · `63,399 bytes` (`image/jpeg`) | `89ee09f05c110991e4feec9e8a38882cbad512297af4d6f64cfd1368bd36cdc6` | Ảnh mockup `SCR-02` Mobile do Chủ dự án cung cấp & phê duyệt tại `U05` (`2026-12-18`), quyền sử dụng nội bộ dự án *Lịch Việt*. | **`Approved Reference`** — Tham chiếu bố cục 1 cột Mobile `390px` (`DateNavigator`, `DayHero`, `InfoCard`, `HourTable` 13 segments, disclaimer). *Lưu ý hiệu chỉnh:* ẩn `AST-MOTIF-01` dưới `768px`, thêm CTA `Xem lịch tháng`, dùng nhãn chữ cho trạng thái giờ (không chỉ màu), kế thừa đầy đủ Footer `U03`. |
| **`AST-U06-01`** | [scr-03-month-desktop.jpg](../mockups/SCR-03/scr-03-month-desktop.jpg) | `1065 × 767 px` · `129,320 bytes` (`image/jpeg`) | `a2c479dd26ce3b24233f0607a5d0ead104462be5dd2976c4eaa5c4b79581ee29` | Ảnh mockup `SCR-03` Desktop do Chủ dự án cung cấp & phê duyệt tại `U06` (`2026-12-18`), quyền sử dụng nội bộ dự án *Lịch Việt*. | **`Approved Reference`** — Tham chiếu bố cục 70/30 Desktop `Lịch tháng` (Lưới 7×6 `T2`–`CN` bên trái + `SelectedDayDetailPanel` bên phải + Legend bar). *Lưu ý hiệu chỉnh:* Breadcrumb 3 cấp đồng bộ JSON-LD, phân biệt `Today` vs `Selected` vs `Today+Selected` theo `U02`/`U03`, thay `–` bằng số âm thật + badge `Tháng nhuận`, thêm `Sự kiện trong tháng`, bỏ nhãn `"Minh họa"`, kế thừa đầy đủ Footer `U03`. |
| **`AST-U06-02`** | [scr-03-month-mobile.jpg](../mockups/SCR-03/scr-03-month-mobile.jpg) | `514 × 761 px` · `69,039 bytes` (`image/jpeg`) | `9047909b0ea574b8cb5d5fc4d7991d99391a7e22b3d338a6982b49c6ddce0f6c` | Ảnh mockup `SCR-03` Mobile do Chủ dự án cung cấp & phê duyệt tại `U06` (`2026-12-18`), quyền sử dụng nội bộ dự án *Lịch Việt*. | **`Approved Reference`** — Tham chiếu bố cục 1 cột Mobile `390px` (lưới đủ 7 cột không tràn ngang, panel chi tiết xếp dưới lưới). *Lưu ý hiệu chỉnh:* **sửa lỗi tô đỏ cột `T7`** (chỉ `CN` màu đỏ cuối tuần, `T7` dùng `#232522`), ẩn `AST-MOTIF-01` dưới `768px`, thêm `Sự kiện trong tháng`, kế thừa đầy đủ Footer `U03`. |

---

## 3. Danh mục Tài nguyên Thiết kế & Sản phẩm Dự kiến (`U03`–`U13` & `W01`+)

> Các tài sản dưới đây **chưa tạo file code/binary trong `apps/web/` trước Design Gate `G02`**; cột *Mốc tạo* chỉ rõ task chịu trách nhiệm tạo và kiểm định.

| Asset ID | Tên / Đường dẫn Dự kiến | Loại | Nguồn & Giấy phép | Đích sử dụng | Mốc tạo |
|---|---|---|---|---|---|
| **`AST-FONT-01`** | `Be Vietnam Pro` (`next/font/google` self-hosted WOFF2) | Web Font (`vietnamese`, `latin`; weights `400, 500, 600, 700`) | Google Fonts — **SIL Open Font License 1.1** (tự đóng gói khi build, không gọi CDN ngoài lúc runtime) | Toàn bộ giao diện `SCR-00`–`SCR-07` | `W01` |
| **`AST-ICON-01`** | `lucide-react` (chỉ import các icon dùng thật, tree-shaken SVG) | Icon System (`1.75px` stroke, `20px`/`24px`) | **ISC License** (pin version tại `F01`) | Điều hướng, `DateNavigator`, `StatusBanner`, `ConverterForm`, Mobile Menu | `F01` / `W01` |
| **`AST-BRAND-01`** | `lv-logo-mark.svg` *(đã đặc tả vector tại [SCR-00-shell.md §4.1](../screens/SCR-00-shell.md#41-logo-thống-nhất-lv-logo-marksvg-ast-brand-01))* | SVG Logo nguyên bản (`viewBox="0 0 32 32"`) | Tự tạo cho dự án *Lịch Việt* (100% nguyên bản) | Header Desktop & Mobile (`SCR-00`), Prototype (`U12`) | `U03` (spec SVG) · `W01` (app) |
| **`AST-BRAND-02`** | `favicon.ico`, `icon.svg`, `apple-touch-icon.png` | App Icons & Metadata | Xuất từ `AST-BRAND-01` | Next.js App Router metadata (`SCR-00`) | `W01` |
| **`AST-MOTIF-01`** | `lv-motif-corner.svg`, `lv-motif-divider.svg` *(họa tiết Việt tiết chế)* | SVG trang trí (`aria-hidden="true"`, opacity `<= 15%`) | Tự tạo cho dự án *Lịch Việt* (nét kỷ hà tối giản, không dùng ảnh raster nặng) | Điểm nhấn nhẹ góc `DayHero` Desktop / đường chia mục (ẩn nếu làm rối Mobile `360px`) | `U03`/`U04` (spec) · `W01` (app) |
| **`AST-MOCK-01..07`** | `docs/design/mockups/SCR-01/` .. `SCR-07/` | Screen Mockup Images (`1440px` & `390px`) | Chủ dự án duyệt qua từng task `U04`–`U10` | Nghiệm thu `U11`–`U13` trước `G02` | `U04`–`U10` |

---

## 4. Kiểm tra Tuân thủ Bảo mật, Hiệu năng & License

- **License hợp lệ cho MVP thương mại / mã nguồn mở:** `SIL OFL 1.1` (`Be Vietnam Pro`), `ISC` (`lucide-react`), vector tự tạo (thuộc quyền sở hữu dự án). Không dùng font thương mại chưa mua bản quyền hoặc icon từ bộ không rõ license.
- **Không lộ tài nguyên nhạy cảm / không tracking:** Zero external image CDN, zero external font CDN (`D-S14-01`), zero analytics pixel.
- **Kiểm soát dung lượng tải đầu trang (`NFR-02`, `NFR-04`):** Hạn chế tối đa số weight font (`400, 500, 600, 700`), ưu tiên SVG gọn nhẹ thay cho ảnh nền raster để không làm tăng `LCP` hoặc `CLS`.
