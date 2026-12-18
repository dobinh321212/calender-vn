# U04 — Thiết kế SCR-01 Trang chủ Hôm nay

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** U03,S13

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Wireframe + high-fidelity desktop/mobile: hero ngày dương/âm, thứ, nguồn, tháng rút gọn, navigation, lễ; nội dung cập nhật lúc đổi ngày; trạng thái unavailable.
- **Đầu ra (Deliverables):** `docs/design/screens/SCR-01-home.md; docs/design/mockups/SCR-01/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Ngày âm/dương nổi bật, đúng thứ tự đọc, flow chọn ngày/CTA, 360/390/768/1024/1440 không tràn.
- [x] mock data ghi rõ minh họa.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 5. Yêu cầu Thiết kế UI/UX & Prompt Tạo Ảnh (Dành cho Chủ dự án)
- **Màn hình / Phạm vi:** `SCR-01 — Trang chủ Hôm nay (/)` (FR-01, AC-01)
- **Lưu ý khi thực hiện:** Khi triển khai đến task này, **AI phải thông báo và yêu cầu Chủ dự án tạo/cung cấp hoặc duyệt ảnh design/mockup** trước khi chốt tài liệu hoặc chuyển tiếp.
- **Quy chuẩn màu & font (Proposed):** Nền kem `#F8F5EF`, card trắng `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, chữ `#232522`, font `Be Vietnam Pro`, Light Mode, nhãn `"Minh họa"` nếu dùng ngày mẫu.

### Prompt tạo ảnh Desktop (`1440px`)
```text
Desktop web UI mockup 1440px for 'Lịch Việt' Home Page (Hôm nay), 2-column layout on warm cream #F8F5EF background. Left column: traditional-inspired modern tear-off calendar hero card (#FFFFFF) with large bold Solar Day number, Vietnamese weekday, Lunar date ('Ngày ... Âm lịch — Minh họa'), Can Chi badge, 'Xem chi tiết ngày' red CTA button #A52B33. Right column: compact 7-column Monthly Calendar Grid (T2-CN) with today circle highlight and upcoming Vietnamese holidays list. Clean editorial Vietnamese UI.
```

### Prompt tạo ảnh Mobile Web (`390px`)
```text
Mobile web UI mockup 390px for 'Lịch Việt' Home Page (Hôm nay), single-column responsive layout, warm cream #F8F5EF background, large Solar Day hero card at top with Lunar date clearly visible above the fold, followed by Can Chi/Solar term summary, compact 7-column month grid, and upcoming holidays. High contrast, no horizontal overflow.
```

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `DONE` (2026-12-18 — Chủ dự án đã phê duyệt định hướng `SCR-01` theo 2 mockup Desktop & Mobile đính kèm; **Reviewer Agent [`4efbe62b`] đã kiểm tra độc lập vòng 2/3 và trả kết quả `APPROVED`** sau khi Developer đồng bộ `MonthGrid.weeks`, `cell.isCurrentMonth`, `HolidayOccurrence.title`, `{YYYY}/{MM}` zero-pad và bổ sung đủ 8 hiệu chỉnh mockup AI; `130/130` liên kết hợp lệ, 0 findings, 0 code/DB trước `G02`).
- **Quyết định & Yêu cầu phê duyệt từ Chủ dự án cho `U04` (`SCR-01`):**
  1. Giữ nguyên Design System `U02` ([design-system.md](../docs/design/design-system.md)) và App Shell `U03` ([SCR-00-shell.md](../docs/design/screens/SCR-00-shell.md), [components.md](../docs/design/components.md)).
  2. **Layout:** Desktop bố cục **2 cột**, Mobile bố cục **1 cột** (`360px`–`1440px+`, không tràn ngang).
  3. **Nội dung cốt lõi:** Ưu tiên hiển thị đầy đủ **ngày dương và ngày âm** (`isLeapMonth: boolean`, không dùng `month = 13`); xác định `"Hôm nay"` theo `Asia/Ho_Chi_Minh` (`ClockAdapter` + cơ chế cập nhật qua nửa đêm `S13`).
  4. **Điều hướng tách biệt:** Phân biệt rõ điều hướng ngày (trên `DayHero` / `DateNavigator` chế độ ngày) và điều hướng tháng (trên khối lưới tháng rút gọn).
  5. **Lưới lịch tháng rút gọn:** Đúng **7 cột**, tuần bắt đầu từ **Thứ Hai** (`T2`–`CN`); **bổ sung ngày âm trong từng ô lịch khi đã có dữ liệu xác minh**; khắc phục lỗi thị giác mockup AI (không làm mờ ngày `25`–`26` của tháng hiện tại, giữ đúng state `outside-month` chỉ cho ngày tháng liền kề).
  6. **Can Chi & Tiết khí:** Tuân thủ nghiêm ngặt `ADR-016` (hiển thị `verified` kèm `sourceIds` khi pass gate `C07`–`C08`, mặc định `unavailable` khi chưa đủ nguồn/xác minh).
  7. **CTA & Ngày lễ sắp tới:** CTA `Xem chi tiết ngày` dẫn tới `SCR-02` (`/lich-ngay/YYYY-MM-DD`); khối `Ngày lễ sắp tới` phân loại rõ theo dữ liệu đã xác minh (`public-holiday` vs `commemoration`/`tradition`).
  8. **Ràng buộc dữ liệu & Trạng thái:** **Không hardcode dữ liệu ngày mẫu từ ảnh** (`18/12/2026`, `25/12 Giáng sinh`, `01/01 Tết Dương lịch`); thiết kế đầy đủ trạng thái `loading`, `error`, `unavailable` và `out-of-range`; kiểm tra responsive, WCAG AA và touch target tối thiểu `44px`.
  9. **Footer:** Kế thừa **đầy đủ component Footer của `U03`** trên cả Desktop và Mobile (bao gồm logo/tên thương hiệu + 4 link thật + metadata `rulesVersion`/`verifiedSolarRange`, sửa việc mockup mobile AI thu gọn thiếu link).
  10. **Ràng buộc Pre-G02:** Không viết production code trước `G02`.
- **Mockup tham chiếu đã lưu & kiểm tra checksum:**
  - Desktop (`1440px` ref): [docs/design/mockups/SCR-01/scr-01-home-desktop.jpg](../docs/design/mockups/SCR-01/scr-01-home-desktop.jpg) (`1082×769 px`, `sha256: a836ff4d6037ffa0c058d67722eb0e68ef24a1ba1d32f6df699cef3105686932`)
  - Mobile (`390px` ref): [docs/design/mockups/SCR-01/scr-01-home-mobile.jpg](../docs/design/mockups/SCR-01/scr-01-home-mobile.jpg) (`538×779 px`, `sha256: 471df49a7317b5e3caaad151a618fd4eefa41e666db80c0edec009b04296894e`)
