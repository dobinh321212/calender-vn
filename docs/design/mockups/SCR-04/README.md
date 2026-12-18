# Mockup Tham chiếu `SCR-04` — Lịch năm (`/lich-nam/YYYY`)

- **Task ID:** `U07` — Thiết kế `SCR-04` Lịch năm
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Approved Reference`** *(Chủ dự án đã phê duyệt định hướng giao diện qua 2 ảnh mockup đính kèm tại `TASK/U07` §6 ngày `2026-12-18`; đặc tả chuẩn hóa chi tiết xem tại [SCR-04-year.md](../../screens/SCR-04-year.md))*

> **Cảnh báo Ranh giới Dữ liệu (`ADR-008`, `ADR-016`, `TASK/U07` §4–§6):**
> Hai ảnh JPEG trong thư mục này là **tư liệu tham chiếu thiết kế UI/UX (mock data mang tính `Minh họa`)**. Tuyệt đối **không** sao chép hay hardcode các ngày/sự kiện hiển thị trong ảnh (`2026`, `18/12 Hôm nay`, `25/12 Giáng sinh`, `01/01 Tết Dương lịch`, `30/04`, `01/05`, `02/09`) vào production code (`apps/web/`) hoặc coi là fixture lịch đã xác minh.

---

## 1. Danh mục Ảnh Mockup Trong Thư mục

| Asset ID | Tên file | Kích thước / Dung lượng | SHA-256 Checksum | Mục đích |
|---|---|---|---|---|
| **`AST-U07-01`** | [scr-04-year-desktop.jpg](./scr-04-year-desktop.jpg) | `1116 × 801 px` · `165,882 bytes` | `ae090cc94be87adb7b9ee26b6eda8af490b6b8941b6ea26fbd69c226b02a70d7` | Tham chiếu bố cục Desktop (`1440px` ref): Header `SCR-00` active `Lịch năm`, `YearNavigator`, lưới **4 cột × 3 hàng** của 12 `MiniMonthCalendar` (`T2`–`CN`), highlight tháng hiện tại & ngày hôm nay, thanh chú giải và danh sách 2 cột `Ngày lễ và sự kiện nổi bật` ở đáy. |
| **`AST-U07-02`** | [scr-04-year-mobile.jpg](./scr-04-year-mobile.jpg) | `505 × 758 px` · `78,672 bytes` | `d832a1ab0cbac53cac82546f0b48fd99488f33663a944243944cba5d228d4370` | Tham chiếu bố cục Mobile Web (`390px` ref): Top Bar `SCR-00`, `YearNavigator`, lưới **2 cột × 6 hàng** của 12 thẻ tháng, thanh chú giải, thẻ `Ngày lễ và sự kiện nổi bật` xếp dọc và Footer. |

---

## 2. Đối chiếu Điểm Giữ Nguyên vs Điểm Bắt buộc Hiệu chỉnh Theo Phê duyệt Chủ Dự án (`TASK/U07` §6)

| Hạng mục | Thực tế trên Ảnh Mockup AI | Quy chuẩn Bắt buộc trong [SCR-04-year.md](../../screens/SCR-04-year.md) |
|---|---|---|
| **Bố cục lưới 12 tháng** | Desktop 4 cột × 3 hàng; Mobile (`390px`) 2 cột × 6 hàng; nền `#F8F5EF`, card `#FFFFFF`, font `Be Vietnam Pro`. | **Giữ nguyên** cho Desktop (`>= 1024px`: 4 cột) và Mobile `390px` (`>= 385px`: 2 cột); Tablet `768px` dùng **3 cột**; Mobile hẹp **`360px` (`< 385px`) chuyển sang 1 cột** để bảo đảm số ngày đọc rõ `>= 12px–14px` và không tràn ngang. |
| **Màu cột `T7` vs `CN`** | Trên cả 2 ảnh mockup, **cả cột `T7` và cột `CN`** đều bị tô chữ màu đỏ. | **Khắc phục lỗi mockup AI (`TASK/U07` §6.6):** Cột **`T7`** giữ màu charcoal chuẩn **`#232522`**; chỉ cột **`CN`** dùng màu đỏ cuối tuần **`#8A3438`**. |
| **Hàng tuần thứ 6 (`Tháng 8`, `Tháng 11`)** | Trong 2 ảnh mockup, số `30`/`31` ở hàng 6 của `Tháng 8` và `Tháng 11` rớt sát mép dưới thẻ, thiếu khoảng đệm đáy. | **Khắc phục (`TASK/U07` §6.6):** Mỗi `MiniMonthCalendar` cố định chiều cao **6 hàng tuần** + `padding-bottom: 12px` và `align-items: stretch` để mọi thẻ đồng đều và không chạm viền. |
| **Breadcrumb & `DateNavigator`** | Mockup ghi `Trang chủ / Lịch năm`, và đặt nút `Năm nay` giữa `2026` với `Năm sau`. | Chuẩn hóa Breadcrumb **2 cấp** khớp JSON-LD: `Trang chủ` (`/`) › `Lịch năm {YYYY}` (`aria-current="page"`). Chuẩn hóa `DateNavigator mode="year"` theo `components.md` §3.2 (`Prev \| YearPicker \| Next \| Năm nay`, tách 2 hàng trên `< 640px`, `>= 44×44px`). |
| **Nhận diện `Hôm nay` & `Tháng hiện tại`** | Mockup nhét chữ `"Hôm nay"` vào trong ô số `18` quá nhỏ. | Số ngày `tabular-nums >= 12px` luôn sạch; `Tháng hiện tại` có viền `2px #A52B33` + badge **`Tháng này`** ở tiêu đề thẻ; `Hôm nay` dùng nền đặc `#A52B33` chữ trắng + viền/chú giải rõ ràng ngoài màu. |
| **Họa tiết `AST-MOTIF-01`** | Hiện trên cả `scr-04-year-mobile.jpg` và `scr-04-year-desktop.jpg`. | Chỉ hiển thị tiết chế (`opacity <= 0.15`, `aria-hidden="true"`) ở `>= 768px`; **ẩn dưới `768px`** (`TASK/U07` §6.6). |
| **Ngày lễ nổi bật & Nhãn `Minh họa`** | Ảnh gắn badge `"Minh họa"` và chỉ có 5 sự kiện dương lịch chưa phân biệt `isOfficialDayOff` với `tradition`, thiếu CTA sang `SCR-06`. | Bỏ `"Minh họa"` trên production (`W09`); lấy 100% từ `YearOverview.majorHolidays` (gồm cả Tết Âm lịch, Giỗ Tổ Hùng Vương... theo nguồn đã xác minh), gắn `Badge` phân loại trung thực, ngày âm kèm theo, link `/lich-ngay/{YYYY-MM-DD}` và CTA **`Xem tất cả ngày lễ →`** (`/ngay-le/{YYYY}`). |
| **Footer `SCR-00`** | Mockup thiếu disclaimer văn hóa, `rulesVersion` và phạm vi năm ở Footer. | **Kế thừa đầy đủ Footer `U03`** (`BrandLogo` + 4 link thật + disclaimer + `rulesVersion` + `verifiedSolarRange`) trên cả Desktop & Mobile. |
