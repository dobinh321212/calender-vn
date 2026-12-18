# Mockup Tham chiếu `SCR-07` — Giới thiệu, Nguồn, Chính sách & Trang lỗi (`/gioi-thieu`, `/chinh-sach`, `404`/`500`/`503`)

- **Task ID:** `U10` — Thiết kế `SCR-07` Giới thiệu, nguồn, chính sách và lỗi
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Approved Reference`** *(Chủ dự án đã phê duyệt định hướng giao diện qua 2 ảnh mockup đính kèm tại `TASK/U10` §6 ngày `2026-12-18`; đặc tả chuẩn hóa chi tiết xem tại [SCR-07-support.md](../../screens/SCR-07-support.md))*

> **Cảnh báo Ranh giới Dữ liệu (`ADR-005`, `ADR-006`, `ADR-016`, `TASK/U10` §4–§6):**
> Hai ảnh JPEG trong thư mục này là **tư liệu tham chiếu thiết kế UI/UX (mock data mang tính `Minh họa`)**. Tuyệt đối **không** hardcode các chuỗi tĩnh minh họa trên ảnh (như `"Phiên bản quy tắc: Chưa công bố."`, `"Phạm vi đã kiểm chứng: Chưa công bố."`, hay `"Kênh hỗ trợ sẽ được công bố."`) và **không** tự bịa email liên hệ giả hay số phiên bản chưa qua kiểm chứng. Toàn bộ thông tin `rulesVersion`, `supportedSolarRange`, `verifiedSolarRange`, `sources`, trạng thái `culturalAvailability` phải lấy động từ `CalendarService.getMeta()`, còn kênh liên hệ lấy từ cấu hình `SUPPORT_EMAIL` (`TBD-09`).

---

## 1. Danh mục Ảnh Mockup Trong Thư mục

| Asset ID | Tên file | Kích thước / Dung lượng | SHA-256 Checksum | Mục đích |
|---|---|---|---|---|
| **`AST-U10-01`** | [scr-07-support-desktop.jpg](./scr-07-support-desktop.jpg) | `1072 × 769 px` · `134,700 bytes` (`image/jpeg`) | `8926e6dde8254ccd5f3543283c35aefebe4afe8958d0e39c470bc741b2bcc83b` | Tham chiếu bố cục Desktop (`1440px` ref): Cột trái minh họa `/gioi-thieu` (`Giới thiệu Lịch Việt`, thanh mục lục anchor ngang `Phương pháp \| Nguồn dữ liệu \| Phạm vi \| Văn hóa \| Liên hệ`, 5 khối nội dung tách bằng đường kẻ mảnh vàng đồng + icon đỏ son, thanh dẫn xem `/chinh-sach` ở cuối card); Cột phải minh họa các thẻ trạng thái lỗi (`404 Ngày ngoài phạm vi hỗ trợ` với `Về Hôm nay`, `Xem Lịch tháng`, `Đổi ngày`; `503 Tạm thời không thể tải dữ liệu` với `Thử lại`). |
| **`AST-U10-02`** | [scr-07-support-mobile.jpg](./scr-07-support-mobile.jpg) | `1008 × 681 px` · `138,258 bytes` (`image/jpeg`) | `8047c33e019e4e75a4677ecca3a532f6172c0fbd373d0ae7773030f5e8bca13b` | Tham chiếu biến thể bố cục Desktop 2 cột cho màn hình lỗi + Mobile Web (`390px` ref) cho 2 màn hình độc lập: `/gioi-thieu` (xếp dọc 5 mục theo `ArticleLayout` dễ đọc, link `/chinh-sach`, Footer 4 link) và `404` (`Ngày ngoài phạm vi hỗ trợ` căn giữa với các nút hồi phục full-width `>= 44px`). |

---

## 2. Đối chiếu Điểm Giữ Nguyên vs Điểm Bắt buộc Hiệu chỉnh Theo Phê duyệt Chủ Dự án (`TASK/U10` §6)

| Hạng mục | Thực tế trên Ảnh Mockup AI | Quy chuẩn Bắt buộc trong [SCR-07-support.md](../../screens/SCR-07-support.md) |
|---|---|---|
| **Tách riêng màn hình `SCR-07`** | Ảnh minh họa gộp `/gioi-thieu` và trạng thái lỗi trong cùng sheet tổng hợp. | **Tách riêng hoàn toàn** các route & màn hình: **`/gioi-thieu`** (Giới thiệu, phương pháp, nguồn), **`/chinh-sach`** (Chính sách dữ liệu, quyền riêng tư & miễn trừ, dùng chung `ArticleLayout`), và các trang lỗi độc lập (**`404 Not Found`**, **`404 Out-of-Range`**, **`500`**, **`503`**) render tại chính URL gây lỗi. |
| **Trạng thái `activeNav` trên Header** | `scr-07-support-mobile.jpg` tô đỏ và gạch chân nhầm mục **`Ngày lễ`** trên Header cho cả `/gioi-thieu` và trang lỗi. | **Sửa bắt buộc (`TASK/U10` §6.4):** Đặt **`activeNav="none"`** trên Desktop Header (`SCR-00`) cho toàn bộ nhóm `SCR-07` (`/gioi-thieu`, `/chinh-sach` và các trang lỗi) để không gây hiểu nhầm đang ở trang `Ngày lễ` (trên Mobile Drawer có thể giữ highlight nhẹ cho `Giới thiệu` / `Chính sách` khi đang mở đúng trang đó). |
| **Icon ở link `/chinh-sach`** | `scr-07-support-mobile.jpg` đặt **icon mũi tên mở cửa sổ ngoài (`external-link`)** bên cạnh liên kết `Chính sách`. | **Sửa bắt buộc (`TASK/U10` §6.4):** Vì `/chinh-sach` là **route nội bộ**, thay icon external-link bằng icon điều hướng nội bộ (**`ArrowRight`** hoặc **`ShieldCheck`** từ `lucide-react` `AST-ICON-01`) để không làm người dùng tưởng bị chuyển ra website ngoài. |
| **Dấu phẩy thừa sau `Chính sách`** | `scr-07-support-desktop.jpg` ghi `"Vui lòng xem thêm Chính sách,"` (thừa dấu phẩy ở cuối). | **Sửa bắt buộc (`TASK/U10` §6.4):** Bỏ dấu phẩy thừa; viết chuẩn tiếng Việt: `"Xem thêm: Chính sách dữ liệu, quyền riêng tư & miễn trừ trách nhiệm →"` trỏ tới `/chinh-sach`. |
| **Breadcrumb trên Trang Lỗi** | `scr-07-support-desktop.jpg` và `scr-07-support-mobile.jpg` vẫn vẽ breadcrumb giả (`Trạng thái lỗi` hoặc `Trang chủ / Ngày ngoài phạm vi hỗ trợ`). | **Ẩn hoàn toàn Breadcrumb trên mọi trang lỗi** (`404`, `Out-of-Range`, `500`, `503`) khớp [SCR-00-shell.md §3.3](../../screens/SCR-00-shell.md#33-breadcrumb-scr-02scr-07-trừ-trang-lỗi) và [02-ui-ux-design.md §3.3](../../../02-ui-ux-design.md#33-hệ-thống-breadcrumb-breadcrumblist-đồng-bộ-ui--json-ld-s12-62). Chỉ hiển thị Breadcrumb 2 cấp trên `/gioi-thieu` và `/chinh-sach`. |
| **Họa tiết `AST-MOTIF-01`** | Hiện ở góc trên phải card trên cả Mobile `390px` (`scr-07-support-mobile.jpg`). | Chỉ giữ tiết chế (`opacity <= 0.15`, `aria-hidden="true"`) ở **`>= 768px`**; **ẩn hoàn toàn dưới `768px`** (`360px`/`390px`, `TASK/U10` §6.4). |
| **Anchors trên `/gioi-thieu`** | Mockup liệt kê 5 mục lục: `Phương pháp`, `Nguồn dữ liệu`, `Phạm vi`, `Văn hóa`, `Liên hệ`. | Giữ đầy đủ và gắn đúng ID chuẩn tham chiếu từ `U03`/`U05`/`U09`: **`#phuong-phap`**, **`#nguon-du-lieu`**, **`#pham-vi`** *(kèm alias tương thích `#pham-vi-nam` nếu cần)*, **`#van-hoa`**, **`#lien-he`**. |
| **Nội dung động & `SUPPORT_EMAIL`** | Mockup gắn nhãn `"Minh họa"` và chữ mẫu `"Chưa công bố."`, thiếu danh sách `RuleSource` và `DatePicker` hồi phục trên `Out-of-Range`. | Bỏ nhãn `"Minh họa"` trên production (`W13`). Nạp động `rulesVersion`, `supportedSolarRange`, `verifiedSolarRange`, `sources`, `culturalAvailability` từ `CalendarService.getMeta()`. Giữ biến cấu hình **`SUPPORT_EMAIL`** (`TBD-09`, chưa công bố email giả). Bổ sung `DatePicker` / `YearPicker` giới hạn trong range cho `404 Out-of-Range`. |
| **Footer `SCR-00`** | Mockup thiếu cultural disclaimer, `rulesVersion` và phạm vi năm. | **Kế thừa đầy đủ Footer `U03`** (`BrandLogo` + 4 link thật + disclaimer + `rulesVersion` + `verifiedSolarRange` / `supportedSolarRange`). |
