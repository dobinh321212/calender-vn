# U10 — Thiết kế SCR-07 Giới thiệu, nguồn, chính sách và lỗi

## 1. Thông tin chung
- **Phase:** U — UI/UX Design từng màn hình (13 task)
- **Mục tiêu Phase:** Thiết kế riêng từng màn hình, desktop và mobile browser; prototype + component + state matrix.
- **Status:** `done` (`DONE`)
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** U03,S12,S14

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Thiết kế page phương pháp/nguồn, chính sách, 404, invalid date/out-of-range, server error/retry; phiên bản rule, kênh feedback nếu đã chốt.
- **Đầu ra (Deliverables):** `docs/design/screens/SCR-07-support.md; docs/design/mockups/SCR-07/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Các lỗi có hướng hồi phục.
- [x] không lộ stack.
- [x] trang nguồn ghi phạm vi hỗ trợ/giới hạn.
- [x] không logo/text giả.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Design:** Chỉ tạo tài liệu/mockup/prototype tách biệt; **KHÔNG** scaffold source code, không tạo DB thật trước khi `G02` được duyệt.

## 5. Yêu cầu Thiết kế UI/UX & Prompt Tạo Ảnh (Dành cho Chủ dự án)
- **Màn hình / Phạm vi:** `SCR-07 — Giới thiệu, Phương pháp, Chính sách & Trang lỗi` (AC-02, NFR-10, Mục 12 SCR-07)
- **Lưu ý khi thực hiện:** Khi triển khai đến task này, **AI phải thông báo và yêu cầu Chủ dự án tạo/cung cấp hoặc duyệt ảnh design/mockup** trước khi chốt tài liệu hoặc chuyển tiếp.
- **Quy chuẩn màu & font (Proposed):** Nền kem `#F8F5EF`, card trắng `#FFFFFF`, đỏ son `#A52B33`, vàng đồng `#A77C3A`, chữ `#232522`, font `Be Vietnam Pro`, Light Mode, nhãn `"Minh họa"` nếu dùng ngày mẫu.

### Prompt tạo ảnh Desktop (`1440px`)
```text
Desktop web UI mockup 1440px for 'Lịch Việt' Methodology & 404/Out-of-Range Error Pages, warm cream #F8F5EF, readable 65-75ch article layout for Methodology/Sources, and friendly Error/404 card with clear recovery buttons ('Về Hôm nay', 'Xem Lịch tháng', 'Đổi ngày').
```

### Prompt tạo ảnh Mobile Web (`390px`)
```text
Mobile web UI mockup 390px for 'Lịch Việt' Methodology and friendly 404/Out-of-Range Error state with clear Vietnamese guidance and recovery CTA buttons.
```

## 6. Nhật ký & Kết quả nghiệm thu
- **Trạng thái:** `DONE` (2026-12-18 — Chủ dự án đã phê duyệt định hướng `SCR-07` theo 2 mockup đính kèm; **Reviewer Agent [`3c69925b`] đã kiểm tra độc lập vòng 1/3 và trả kết quả `APPROVED`**, đạt 4/4 AC, `203/203` liên kết hợp lệ và 0 code/DB trước `G02`). *(Ghi chú minor cho `W13`: đồng bộ 1 tên anchor mục lục `/chinh-sach` `#nhat-ky-ky-thuat` vs `#du-lieu-nhat-ky`.)*
- **Đầu ra & Kiểm tra của Developer (`2026-12-18`):**
  - Đã tạo đặc tả màn hình [docs/design/screens/SCR-07-support.md](../docs/design/screens/SCR-07-support.md) (tách riêng `/gioi-thieu`, `/chinh-sach` dùng chung `ArticleLayout` `70ch`, và 4 trang lỗi độc lập `404 Not Found / Invalid Date`, `404 Out-of-Range`, `500`, `503`), [docs/design/mockups/SCR-07/README.md](../docs/design/mockups/SCR-07/README.md), và cập nhật `AST-U10-01`–`02` trong [docs/design/assets/manifest.md](../docs/design/assets/manifest.md).
  - Áp dụng đủ các hiệu chỉnh từ mockup AI: `activeNav="none"`, icon nội bộ cho link `/chinh-sach`, bỏ dấu phẩy thừa sau `Chính sách`, ẩn Breadcrumb trên trang lỗi, ẩn `AST-MOTIF-01` dưới `768px`, giữ `SUPPORT_EMAIL` (`TBD-09`) không bịa email giả, phân biệt `1901–2100` mục tiêu vs `verifiedSolarRange` động, giải thích hồi tố `UTC+7` trước `1975`, `noindex, nofollow` cho trang lỗi, 0 stack trace, 0 code production/DB trước `G02`.
- **Quyết định & Yêu cầu phê duyệt từ Chủ dự án cho `U10` (`SCR-07`):**
  1. Tuân thủ Design System `U02` ([design-system.md](../docs/design/design-system.md)) và App Shell `U03` ([SCR-00-shell.md](../docs/design/screens/SCR-00-shell.md), [components.md](../docs/design/components.md)).
  2. **Tách riêng các màn hình thuộc `SCR-07`:**
     - `/gioi-thieu` (*Giới thiệu & Phương pháp tính lịch, nguồn dữ liệu*).
     - `/chinh-sach` (*Chính sách dữ liệu, quyền riêng tư & miễn trừ trách nhiệm*), sử dụng chung `ArticleLayout`, nội dung phản ánh đúng cách xử lý dữ liệu thực tế (Zero PII/tracking ở MVP theo `S14`).
     - Các trang lỗi độc lập: `404 Not Found` (route/cú pháp sai), `404 Out-of-Range` (ngày/tháng/năm ngoài `supportedSolarRange`), `500` (lỗi hệ thống) và `503` (`DATA_UNAVAILABLE` / LKG quá hạn).
  3. **Nội dung bắt buộc trên `/gioi-thieu` & Anchors:**
     - Trình bày đầy đủ phương pháp tính lịch, nguồn dữ liệu, phiên bản quy tắc (`rulesVersion` động), giới hạn lịch pháp và disclaimer văn hóa dân gian.
     - Hỗ trợ chuẩn xác các anchor đã tham chiếu từ `U03`/`U05`/`U09`: `#nguon-du-lieu`, `#van-hoa`, `#lien-he` (cùng `#phuong-phap`, `#pham-vi`).
     - Phân biệt rạch ròi **phạm vi mục tiêu `1901–2100`** (`supportedSolarRange`) và **phạm vi thực tế đã kiểm chứng** (`verifiedSolarRange` động, chưa công bố trước `C03`–`Q01`).
     - Giải thích rõ quy ước **`UTC+7` hồi tố** cho giai đoạn lịch sử trước `1975` đây là quy ước tính toán, không cam kết tái hiện đầy đủ lịch pháp từng thời kỳ.
     - **Chưa công bố email hỗ trợ giả**; giữ biến cấu hình **`SUPPORT_EMAIL`** (`TBD-09`) và chốt trước `R01`.
  4. **Các trang lỗi, HTTP Status & SEO:**
     - Phân biệt rõ `404 Not Found`, `404 Out-of-Range`, `500`, và `503`; trả **HTTP status đúng theo thiết kế API/SSR** (`S11`, `S12`, `S14`).
     - **Tuyệt đối không** hiển thị stack trace, truy vấn SQL, hay thông tin nội bộ hệ thống.
     - Gắn thẻ **`noindex, nofollow`** (`SEO` theo `S12`) cho mọi trang lỗi; cung cấp CTA hồi phục phù hợp từng trạng thái (`Về Hôm nay`, `Xem Lịch tháng`, `Đổi ngày`, `Thử lại`).
     - **Không hardcode nội dung minh họa**; kiểm tra responsive (`360px`–`1440px`), accessibility (`>= 44px` touch target, contrast WCAG AA).
     - **Hiệu chỉnh từ ảnh mockup AI:** Đặt `activeNav="none"` trên Header (sửa việc mockup AI sheet tô đỏ mục `Ngày lễ`), dùng icon điều hướng nội bộ cho link `/chinh-sach` (không dùng icon external-link), bỏ dấu phẩy thừa sau `Chính sách`, và ẩn họa tiết trang trí `< 768px`. Không code production trước `G02`.
- **Mockup tham chiếu đã lưu & kiểm tra checksum:**
  - Desktop/Error panel (`1440px` ref): [docs/design/mockups/SCR-07/scr-07-support-desktop.jpg](../docs/design/mockups/SCR-07/scr-07-support-desktop.jpg) (`1072×769 px`, `132K`, `sha256: 8926e6dde8254ccd5f3543283c35aefebe4afe8958d0e39c470bc741b2bcc83b`)
  - Desktop variants & Mobile `390px` sheet: [docs/design/mockups/SCR-07/scr-07-support-mobile.jpg](../docs/design/mockups/SCR-07/scr-07-support-mobile.jpg) (`1008×681 px`, `136K`, `sha256: 8047c33e019e4e75a4677ecca3a532f6172c0fbd373d0ae7773030f5e8bca13b`)
