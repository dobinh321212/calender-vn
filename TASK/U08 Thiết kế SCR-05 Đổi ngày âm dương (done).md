# U08 — Thiết kế SCR-05 Đổi ngày âm dương

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** U03,S03,S11

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Wireframe + hifi hai tab/chiều, date inputs, tháng thường/nhuận, validation invalid/range, result/edit/reset/copy, link lịch ngày.
- **Đầu ra (Deliverables):** `docs/design/screens/SCR-05-converter.md; docs/design/mockups/SCR-05/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Không mơ hồ tháng nhuận.
- [x] error gắn field.
- [x] result cũ không gây hiểu nhầm.
- [x] bàn phím/touch sử dụng được.
- [x] form desktop/mobile approved.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 5. Yêu cầu Thiết kế UI/UX & Prompt Tạo Ảnh (Dành cho Chủ dự án)
- **Màn hình / Phạm vi:** `SCR-05 — Đổi ngày âm dương (/doi-ngay-am-duong)` (FR-05, AC-05)
- **Lưu ý khi thực hiện:** Khi triển khai đến task này, **AI phải thông báo và yêu cầu Chủ dự án tạo/cung cấp hoặc duyệt ảnh design/mockup** trước khi chốt tài liệu hoặc chuyển tiếp.
- **Quy chuẩn màu & font (Proposed):** Nền kem `#F8F5EF`, card trắng `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, chữ `#232522`, font `Be Vietnam Pro`, Light Mode, nhãn `"Minh họa"` nếu dùng ngày mẫu.

### Prompt tạo ảnh Desktop (`1440px`)
```text
Desktop web UI mockup 1440px for 'Lịch Việt' Lunar-Solar Date Converter (Đổi ngày âm dương), centered clean card on warm cream #F8F5EF, 2-mode toggle ('Dương → Âm' | 'Âm → Dương'), labeled Ngày/Tháng/Năm inputs, explicit 'Tháng thường / Tháng nhuận' selector, red #A52B33 'Đổi ngày' button, clear Result card below with 'Xem lịch ngày' & 'Sao chép' actions.
```

### Prompt tạo ảnh Mobile Web (`390px`)
```text
Mobile web UI mockup 390px for 'Lịch Việt' Lunar-Solar Date Converter, full-width stacked form inputs with 44px height, clear inline validation error state example, and clean result card below.
```

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `DONE` (2026-12-18 — Chủ dự án đã phê duyệt định hướng `SCR-05` theo 2 mockup Desktop & Mobile Web đính kèm; **Reviewer Agent [`1fa4e8be`] đã kiểm tra độc lập vòng 1/3 và trả kết quả `APPROVED`**, đạt 5/5 AC, `73/73` liên kết hợp lệ, 0 findings và 0 code/DB trước `G02`).
- **Quyết định & Yêu cầu phê duyệt từ Chủ dự án cho `U08` (`SCR-05`):**
  1. Tuân thủ Design System `U02` ([design-system.md](../docs/design/design-system.md)) và App Shell `U03` ([SCR-00-shell.md](../docs/design/screens/SCR-00-shell.md), [components.md](../docs/design/components.md)).
  2. **Hai chiều chuyển đổi & Tháng nhuận (`isLeapMonth`):**
     - Hỗ trợ chuyển đổi 2 chiều: `Dương → Âm` và `Âm → Dương`.
     - Chỉ hiển thị selector `Tháng thường` / `Tháng nhuận` (`isLeapMonth: boolean`) khi chọn chiều `Âm → Dương`.
     - **Không sử dụng tháng 13** để biểu thị tháng nhuận (`month` luôn `1..12` + `isLeapMonth`).
     - **Chỉ cho phép chọn tháng nhuận thực sự tồn tại** trong năm âm lịch đã chọn (dựa theo `GET /api/v1/calendar/lunar-months/{lunarYear}` / `getLunarMonthOptions` từ `S03`/`S11`).
  3. **Validation chặt chẽ & Inline Error:**
     - Validate ngày theo số ngày thực tế của tháng (dương lịch `28/29/30/31` theo quy tắc nhuận Gregorian; âm lịch `29/30` theo năm/tháng đã chọn).
     - **Không tự normalize ngày không hợp lệ** (vd: không đổi `31/02` thành `03/03`).
     - Hiển thị lỗi ngay dưới trường nhập tương ứng (`aria-describedby`, `aria-invalid="true"`, focus vào trường lỗi đầu tiên khi submit hoặc nhấn `Đổi ngày`).
  4. **Trạng thái & Chống hiểu nhầm kết quả cũ:**
     - Xử lý đầy đủ 6 trạng thái: `Empty`, `Loading`, `Success`, `Validation Error`, `API Error`, và `Out-of-Range` (`supportedSolarRange`).
     - **Xóa kết quả cũ ngay lập tức** khi người dùng thay đổi bất kỳ input nào hoặc đổi chiều chuyển đổi (chuyển sang `Empty`/`idle` hoặc `Loading`, không giữ kết quả cũ bên cạnh input mới).
     - **Chỉ bật CTA `Xem lịch ngày` và `Sao chép` khi kết quả hợp lệ** (`status === "success"`).
     - **Xử lý race condition:** Chống request cũ trả về sau request mới bằng `AbortController` + monotonic `requestId` (bỏ qua response có `requestId` cũ hơn lần gửi gần nhất).
  5. **Dữ liệu, Contrast & Pre-G02:**
     - Dữ liệu chuyển đổi phải lấy từ `CalendarEngine` qua `/api/v1/calendar/convert/*` (không duplicate công thức âm lịch ở client, không hardcode kết quả `01/01/2026` → `17/02/2026` từ ảnh mockup).
     - Đảm bảo contrast nút disabled/error theo token `U02` (`--lv-surface-disabled` `#EFECE6` / `--lv-text-disabled` `#767972`, sửa màu chữ trắng trên nền xám nhạt ở mockup Mobile AI), touch target `>= 44px`, responsive `360px`–`1440px+` không tràn ngang, kế thừa đầy đủ Footer `U03` (4 link + brand mark + metadata). Không triển khai production code trước `G02`.
- **Mockup tham chiếu đã lưu & kiểm tra checksum:**
  - Desktop (`1440px` ref): [docs/design/mockups/SCR-05/scr-05-converter-desktop.jpg](../docs/design/mockups/SCR-05/scr-05-converter-desktop.jpg) (`978×703 px`, `78K`, `sha256: 83d409777003e37c6e208e8e5aa7c255b4d57b5a9ebcf198fd6586f54e0b7e87`)
  - Mobile (`390px` ref): [docs/design/mockups/SCR-05/scr-05-converter-mobile.jpg](../docs/design/mockups/SCR-05/scr-05-converter-mobile.jpg) (`467×687 px`, `47K`, `sha256: 7e2b94ffa60c5a0518a631013bc030c33640105bacc3a2879ca7dbabcd7ea2b6`)
