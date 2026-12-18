# U11 — Thiết kế responsive, accessibility và state matrix

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** U04,U05,U06,U07,U08,U09,U10

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Review toàn bộ mockup ở 360, 390, 768, 1024, 1440 px; 200% zoom, contrast, keyboard, focus, touch, reduced motion; loading, error, unavailable, empty, selected/today.
- **Đầu ra (Deliverables):** `docs/design/responsive-a11y.md; docs/design/state-matrix.md`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Có annotated mockup/evidence theo viewport, không overflow/overlap.
- [x] trạng thái phức tạp và error có thể hiểu được.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 5. Yêu cầu Thiết kế UI/UX & Prompt Tạo Ảnh (Dành cho Chủ dự án)
- **Màn hình / Phạm vi:** `Responsive, Accessibility & State Matrix (Toàn hệ thống)` (NFR-06, NFR-07, Mục 13)
- **Lưu ý khi thực hiện:** Khi triển khai đến task này, **AI phải thông báo và yêu cầu Chủ dự án tạo/cung cấp hoặc duyệt ảnh design/mockup** trước khi chốt tài liệu hoặc chuyển tiếp.
- **Quy chuẩn màu & font (Proposed):** Nền kem `#F8F5EF`, card trắng `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, chữ `#232522`, font `Be Vietnam Pro`, Light Mode, nhãn `"Minh họa"` nếu dùng ngày mẫu.

### Prompt tạo ảnh Desktop (`1440px`)
```text
UI state matrix sheet for 'Lịch Việt': showing Loading Skeleton, Empty Holiday State, Unavailable Cultural Data State, Form Validation Error, Out-of-Range Disabled State, Copy Success Toast, and Focus Ring (#1268B3) accessibility indicators.
```

### Prompt tạo ảnh Mobile Web (`390px`)
```text
Responsive breakpoint comparison sheet for 'Lịch Việt' at 360px, 390px, 768px, 1024px, and 1440px showing zero horizontal overflow and readable Vietnamese text.
```

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-18`): Tổng hợp từ toàn bộ Design System (`U02`), App Shell (`U03`) và `7` bộ mockup đã được Chủ dự án duyệt (`U04`–`U10`: `AST-U02-01`..`AST-U10-02`) theo chỉ đạo tiếp tục `U11`–`U13` của Chủ dự án (không yêu cầu sinh ảnh UI mới vì đã có đầy đủ ảnh gốc đã duyệt cho mọi màn hình).*
- *Bàn giao Developer (`IN_REVIEW`, `2026-12-18`):*
  - Đã hoàn thiện [docs/design/responsive-a11y.md](../docs/design/responsive-a11y.md) (kiểm kê & chú giải `18` mockup `AST-U02-01`..`AST-U10-02`, ma trận 5 breakpoint `360/390/768/1024/1440px`, chứng minh toán học `0` overflow & `>= 44×44px` tại `360px`, kiểm định `200%` zoom, WCAG 2.2 AA contrast, phân biệt ngoài màu, keyboard/roving tabindex/`12` tab stop `SCR-04`, focus trap Drawer, heading hierarchy, `aria-live`, `prefers-reduced-motion`, Non-JS SSR).
  - Đã hoàn thiện [docs/design/state-matrix.md](../docs/design/state-matrix.md) (trạng thái toàn hệ thống `G-01`..`G-10`, `9` trạng thái `CalendarCell` gồm `today+selected` & `leap-month`, `DateNavigator`/`DatePicker`, `FR-07` `CulturalInfo` `verified`/`unavailable` + `13` segments `HourTable`, `6` biến thể badge `HolidayOccurrence` & thiếu override, `ConverterForm` 6 trạng thái + chống race condition + xóa stale result, `Copy` success/fallback, HTTP `200`/`307`/`308`/`404`/`422`/`429`/`500`/`503` + từ điển microcopy tiếng Việt & truy vết `TC-001`–`TC-023`).
  - **Kết quả Review (`DONE`, `2026-12-18`):** **Reviewer Agent [`d8199169`] đã kiểm tra độc lập vòng 1/3 và trả kết quả `APPROVED`**, đạt 2/2 AC, `61/61` liên kết hợp lệ, `18/18` ảnh mockup khớp kích thước và `0` code/DB trước `G02`. *(Ghi chú tham khảo: cặp disabled `#767972`/`#EFECE6` có tỷ lệ sRGB chính xác `3.75:1` thay vì `3.88:1`, đều miễn trừ theo WCAG 1.4.3.)*
