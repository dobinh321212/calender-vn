# Mockup Tham chiếu `SCR-06` — Ngày lễ & Sự kiện (`/ngay-le`, `/ngay-le/YYYY`)

- **Task ID:** `U09` — Thiết kế `SCR-06` Ngày lễ
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Approved Reference`** *(Chủ dự án đã phê duyệt định hướng giao diện qua 2 ảnh mockup đính kèm tại `TASK/U09` §6 ngày `2026-12-18`; đặc tả chuẩn hóa chi tiết xem tại [SCR-06-holidays.md](../../screens/SCR-06-holidays.md))*

> **Cảnh báo Ranh giới Dữ liệu (`ADR-008`, `ADR-014`, `ADR-016`, `TASK/U09` §4–§6):**
> Hai ảnh JPEG trong thư mục này là **tư liệu tham chiếu thiết kế UI/UX (mock data mang tính `Minh họa`)**. Tuyệt đối **không** sao chép hay hardcode các sự kiện, ngày âm/dương hoặc số văn bản hiển thị trong ảnh (`01/01/2026`, `10/01/2026 · TB 12590/TB-BNV`, `17/02/2026 · 01/01 Âm lịch`, `03/03/2026 · 15/01 Âm lịch`, `08/03/2026`) vào production code (`apps/web/`, `packages/calendar-engine/`) hay coi đó là fixture lịch đã xác minh. Toàn bộ dữ liệu phải lấy từ `CalendarService.getHolidaysByYear` (`CalendarEngine` + `DATA-REF` bản `published`).

---

## 1. Danh mục Ảnh Mockup Trong Thư mục

| Asset ID | Tên file | Kích thước / Dung lượng | SHA-256 Checksum | Mục đích |
|---|---|---|---|---|
| **`AST-U09-01`** | [scr-06-holidays-desktop.jpg](./scr-06-holidays-desktop.jpg) | `1036 × 747 px` · `117,583 bytes` | `4fcfc92244d6a562024184a2569d1263f0bfb271c2720aa6476420d966ba43bf` | Tham chiếu bố cục Desktop (`1440px` ref): Header `SCR-00` active `Ngày lễ`, Breadcrumb, `YearNavigator`, hàng nút lọc danh mục (`Tất cả \| Ngày lễ \| Kỷ niệm \| Truyền thống`), banner ghi chú nguồn lịch nghỉ bù/hoán đổi, danh sách theo dòng thời gian nhóm theo tháng dương lịch (`THÁNG 1`, `THÁNG 2`, `THÁNG 3`...) với ngày dương/âm, badge phân loại, `appliesTo`/`announcementRef` và liên kết chi tiết ngày. |
| **`AST-U09-02`** | [scr-06-holidays-mobile.jpg](./scr-06-holidays-mobile.jpg) | `525 × 762 px` · `72,818 bytes` | `02bb732afe54f5875443a7a669f67ba872146957d536bf5fc420d78fc9ce8ffe` | Tham chiếu bố cục Mobile Web (`390px` ref): Top Bar `SCR-00`, Breadcrumb, `YearNavigator`, lưới nút lọc 2×2 dễ chạm, banner ghi chú minh bạch, thẻ ngày lễ xếp dọc nhóm theo tháng với pill ngày dương 2 dòng, tên sự kiện, ngày âm/đối tượng áp dụng, badge phân loại và Footer. |

---

## 2. Đối chiếu Điểm Giữ Nguyên vs Điểm Bắt buộc Hiệu chỉnh Theo Phê duyệt Chủ Dự án (`TASK/U09` §6)

| Hạng mục | Thực tế trên Ảnh Mockup AI | Quy chuẩn Bắt buộc trong [SCR-06-holidays.md](../../screens/SCR-06-holidays.md) |
|---|---|---|
| **Bố cục tổng thể Desktop & Mobile** | Desktop: card căn giữa trên nền `#F8F5EF`, danh sách nhóm theo `THÁNG 1..12` dạng hàng ngang; Mobile: các card sự kiện xếp dọc theo tháng, nút lọc dạng lưới 2×2. | **Giữ nguyên** bố cục dòng thời gian nhóm theo tháng dương lịch (`Tháng 1`..`Tháng 12`, sắp xếp tăng dần theo `solarDate`), **0 tràn ngang** tại `360px`–`1440px+`. |
| **Icon ở link `Nguồn & phương pháp`** | Cả Desktop và Mobile mockup vẽ **icon mũi tên mở cửa sổ ngoài (`external-link`)** bên cạnh link `Nguồn & phương pháp`. | **Sửa bắt buộc (`TASK/U09` §6.5):** Vì `/gioi-thieu#nguon-du-lieu` là **route nội bộ** của *Lịch Việt*, thay thế icon external-link bằng icon điều hướng nội bộ (`ArrowRight` hoặc `BookOpen` từ `lucide-react` `AST-ICON-01`) để không gây hiểu nhầm rời khỏi website. |
| **Breadcrumb** | Mockup ghi `Trang chủ / Ngày lễ` (thiếu năm). | Chuẩn hóa **2 cấp khớp `02-ui-ux-design.md` §3.3 & JSON-LD `BreadcrumbList` (`S12` §6.2)**: `Trang chủ` (`/`) › `Ngày lễ năm {YYYY}` (`aria-current="page"`, không link). |
| **Họa tiết `AST-MOTIF-01`** | Hiện ở góc trên phải card trên cả Desktop và Mobile (`scr-06-holidays-mobile.jpg`). | Chỉ giữ tiết chế (`opacity <= 0.15`, `aria-hidden="true"`) ở `>= 768px`; **ẩn hoàn toàn dưới `768px`** (`360px`/`390px`, `TASK/U09` §6.5). |
| **Thứ tự & Responsive `YearNavigator`** | Desktop đặt `Năm nay` xen giữa `2026` và `Năm sau`; Mobile nhồi 4 nút (`< Năm trước`, `2026`, `Năm nay`, `Năm sau >`) trên 1 hàng hẹp. | Chuẩn hóa theo `components.md` §3.2 (`[‹ Năm trước]` · `[Năm {YYYY} ▼]` · `[Năm sau ›]` · `[Năm nay]`), disable nút biên `minSolarYear`/`maxSolarYear`. Trên Mobile `< 640px` tách **2 hàng**: Hàng 1 `[‹]` + `[Năm {YYYY} ▼]` + `[›]`; Hàng 2 `[Năm nay]`, mỗi nút đạt **`>= 44×44px`**. |
| **Contrast & Phân biệt Badge không chỉ bằng màu** | Mockup dùng badge hồng nhạt, xanh nhạt, tím nhạt không có icon/viền phân biệt và chưa chuẩn hóa theo bảng contrast `U02`. | **Chuẩn hóa WCAG 2.2 AA (`>= 4.5:1`) + nhãn chữ + biểu tượng/viền (`TASK/U09` §6.4–6.5):**<br>• `public-holiday` (`isOfficialDayOff=true`): `"Ngày lễ · Nghỉ chính thức"` (`#A52B33` / `#F9E9E8`, `5.96:1`, viền `#E8C5C3` + icon).<br>• `commemoration`: `"Ngày kỷ niệm"` (`#5F625B` / `#F4EFE7`, `5.42:1`, viền `#E1DBD0` + icon).<br>• `tradition` (`annual`): `"Truyền thống"` (`#7B5822` / `#F7F0E2`, `5.68:1`, viền `#E6D6B8` + icon).<br>• `monthly-observance` (Mùng 1/Rằm): `"Mùng 1 / Rằm"` (`#5F625B` / `#F4EFE7`, viền nét đứt `#8C857A` + icon).<br>• `annotate-swap` (`isOfficialDayOff=false`): `"Ngày làm việc (Hoán đổi)"` (`#125799` / `#EAF3FC`, `6.57:1`, viền `#B6D4F2` + icon + `appliesTo` + `announcementRef`). |
| **Tùy chọn Mùng 1 / Rằm & Thiếu Override năm** | Mockup chưa có nút bật/tắt `monthly-observance` và chỉ hiển thị ghi chú tĩnh. | Bổ sung chip/toggle **`Bao gồm Mùng 1 & Rằm`** (`?includeMonthly=0\|1`, `S05` §2.3 & `S11`) và cập nhật banner minh bạch theo `hasOfficialOverridesForYear` (khi `false`, thông báo rõ chưa có văn bản lịch nghỉ bổ sung/hoán đổi chính thức — **cấm suy đoán**). |
| **Nhãn `"Minh họa"` & Dữ liệu mẫu** | Ảnh gắn badge `"Minh họa"` và mẫu `TB 12590/TB-BNV`, `17/02/2026`, `03/03/2026`. | Bỏ `"Minh họa"` trên production (`W12`), **cấm hardcode** các sự kiện trong ảnh; 100% dữ liệu lấy từ `CalendarService.getHolidaysByYear` (`CalendarEngine` + `DATA-REF`). |
| **Footer `SCR-00`** | Mockup thiếu disclaimer văn hóa, `rulesVersion` và phạm vi năm. | **Kế thừa đầy đủ Footer `U03`** (`BrandLogo` + 4 link thật + disclaimer + `rulesVersion` + `verifiedSolarRange` / `supportedSolarRange`). |
