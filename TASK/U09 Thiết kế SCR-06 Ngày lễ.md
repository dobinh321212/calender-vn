# U09 — Thiết kế SCR-06 Ngày lễ

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `inprogress` (`IN_REVIEW`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** U03,S05,S12

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Wireframe + hifi năm, filter, nhóm tháng, card/list ngày, loại lễ, link chi tiết, empty, nguồn/ghi chú lịch nghỉ.
- **Đầu ra (Deliverables):** `docs/design/screens/SCR-06-holidays.md; docs/design/mockups/SCR-06/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Phân biệt lễ/kỷ niệm/truyền thống.
- [x] không khẳng định lịch nghỉ thiếu nguồn.
- [x] bộ lọc và mobile layout rõ.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 5. Yêu cầu Thiết kế UI/UX & Prompt Tạo Ảnh (Dành cho Chủ dự án)
- **Màn hình / Phạm vi:** `SCR-06 — Ngày lễ & Sự kiện (/ngay-le/YYYY)` (FR-06, AC-06)
- **Lưu ý khi thực hiện:** Khi triển khai đến task này, **AI phải thông báo và yêu cầu Chủ dự án tạo/cung cấp hoặc duyệt ảnh design/mockup** trước khi chốt tài liệu hoặc chuyển tiếp.
- **Quy chuẩn màu & font (Proposed):** Nền kem `#F8F5EF`, card trắng `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, chữ `#232522`, font `Be Vietnam Pro`, Light Mode, nhãn `"Minh họa"` nếu dùng ngày mẫu.

### Prompt tạo ảnh Desktop (`1440px`)
```text
Desktop web UI mockup 1440px for 'Lịch Việt' Vietnamese Holidays Page (Ngày lễ và sự kiện), year selector, category filter pills (Tất cả | Ngày lễ | Kỷ niệm | Truyền thống), chronological timeline grouped by month showing Solar/Lunar dates and category badges, clear note distinguishing commemoration days from official public holidays.
```

### Prompt tạo ảnh Mobile Web (`390px`)
```text
Mobile web UI mockup 390px for 'Lịch Việt' Holidays Page, scrollable filter pills, clean vertical list of holiday cards grouped by month, clickable rows linking to day details.
```

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `IN_REVIEW` (2026-12-18 — Chủ dự án đã phê duyệt định hướng `SCR-06` theo 2 mockup Desktop & Mobile Web đính kèm; Developer đã hoàn thiện [docs/design/screens/SCR-06-holidays.md](../docs/design/screens/SCR-06-holidays.md), [docs/design/mockups/SCR-06/README.md](../docs/design/mockups/SCR-06/README.md) và cập nhật [docs/design/assets/manifest.md](../docs/design/assets/manifest.md), chờ Reviewer Agent kiểm tra độc lập).
- **Quyết định & Yêu cầu phê duyệt từ Chủ dự án cho `U09` (`SCR-06`):**
  1. Tuân thủ Design System `U02` ([design-system.md](../docs/design/design-system.md)) và App Shell `U03` ([SCR-00-shell.md](../docs/design/screens/SCR-00-shell.md), [components.md](../docs/design/components.md)).
  2. **YearNavigator & Phạm vi năm:** Hỗ trợ `YearNavigator` (`Năm trước`, `Chọn năm`, `Năm nay`, `Năm sau`) trong phạm vi năm đã kiểm chứng (`verifiedSolarRange` / `supportedSolarRange`, xử lý canonical `/ngay-le` → `/ngay-le/{currentVnYear}` theo `D-S12-03` và `404` Out-of-Range theo `D-S12-01`).
  3. **Bộ lọc & Nhóm sự kiện:**
     - Bộ lọc: `Tất cả`, `Ngày lễ` (`public-holiday`), `Kỷ niệm` (`commemoration`), `Truyền thống` (`tradition`) — đồng bộ URL query `?category=` theo `S12`/`flows.md`.
     - Nhóm sự kiện **theo tháng (`Tháng 1`..`Tháng 12`)**, sắp xếp tăng dần **theo ngày dương lịch**; hiển thị **ngày âm** (`isLeapMonth: boolean`, cấm `month = 13`) khi có dữ liệu xác minh.
  4. **Phân biệt pháp lý, Nguồn & Nguyên tắc không suy đoán (`S05`/`ADR-014`):**
     - Phân biệt rành mạch `public-holiday`, `commemoration`, `tradition`, `monthly-observance` (Mùng 1/Rằm) và `annotate-swap` bằng **nhãn chữ + biểu tượng/viền** (**không chỉ dựa vào màu sắc**).
     - **Không đánh đồng** ngày lễ truyền thống/kỷ niệm với ngày nghỉ chính thức (`isOfficialDayOff`).
     - Với `HolidayOverride`, bắt buộc hiển thị **nguồn, số/văn bản (`announcementRef`), năm hiệu lực và đối tượng áp dụng (`appliesTo`)**; **ngày làm việc hoán đổi có `isOfficialDayOff = false`**.
     - **Không suy đoán** lịch nghỉ bù hoặc hoán đổi cho năm chưa có thông báo chính thức (hiển thị banner minh bạch khi thiếu override).
  5. **Liên kết, Trạng thái & Responsive:**
     - Mỗi sự kiện liên kết tới `SCR-02` (`/lich-ngay/YYYY-MM-DD`) tương ứng.
     - Xử lý đầy đủ `Empty` (năm/bộ lọc không có mục phù hợp), `Loading`, `Error` (`500`/`503`), và `Unavailable` (dữ liệu âm lịch/override chưa có).
     - Dữ liệu lấy từ `CalendarEngine` & `DATA-REF` đã xác minh; **không hardcode các sự kiện từ mockup** (`01/01/2026`, `TB 12590/TB-BNV`, `17/02/2026`, `03/03/2026` chỉ là minh họa).
     - Sửa các chi tiết mockup AI (dùng icon nội bộ thay vì icon external-link cho route `/gioi-thieu#nguon-du-lieu`, ẩn `AST-MOTIF-01` `< 768px`, đảm bảo contrast WCAG AA cho mọi badge chữ, touch target `>= 44px`, không tràn ngang `360`–`1440px`). Không triển khai production code trước `G02`.
- **Mockup tham chiếu đã lưu & kiểm tra checksum:**
  - Desktop (`1440px` ref): [docs/design/mockups/SCR-06/scr-06-holidays-desktop.jpg](../docs/design/mockups/SCR-06/scr-06-holidays-desktop.jpg) (`1036×747 px`, `115K`, `sha256: 4fcfc92244d6a562024184a2569d1263f0bfb271c2720aa6476420d966ba43bf`)
  - Mobile (`390px` ref): [docs/design/mockups/SCR-06/scr-06-holidays-mobile.jpg](../docs/design/mockups/SCR-06/scr-06-holidays-mobile.jpg) (`525×762 px`, `72K`, `sha256: 02bb732afe54f5875443a7a669f67ba872146957d536bf5fc420d78fc9ce8ffe`)
