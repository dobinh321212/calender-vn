# LỊCH VIỆT — MASTER DESIGN DOCUMENT

**Dự án:** Website Lịch Vạn Niên Việt Nam  
**Tên tạm thời:** Lịch Việt (Lich Viet)  
**Phiên bản tài liệu:** 1.2 — Next.js Full-stack + TypeScript + MySQL  
**Ngày lập:** 16/12/2026; **cập nhật:** 18/12/2026  
**Trạng thái:** **Design Gate `G02` đã được Chủ dự án phê duyệt ngày `2026-12-18`** (hoàn tất `34/34` task thiết kế `A01`–`G02`: Next.js Full-stack + TypeScript strict + MySQL 8.x/Prisma Chế độ B, System Design `S15`, UI/UX Design `U13`, Test Plan `G01`, Design Gate `G02`); sẵn sàng khởi chạy **Phase F (`F01`–`F04`)**  
**Đối tượng đọc:** Product Owner, System Designer, UI/UX Designer, Developer, QA, AI Coding Agent  
**Ngôn ngữ sản phẩm:** Tiếng Việt | **Phạm vi nền tảng hiện tại:** Web responsive

> **Changelog v1.2 (bổ sung Gate `S08` & `S15`, 18/12/2026):** Chủ dự án chốt phương án 1: Next.js full-stack + TypeScript + MySQL, thay thế phương án Laravel API ở v1.1. Tại Gate `S08` & `S15`, Chủ dự án phê duyệt MySQL 8.x + Prisma cho 7 bảng `DATA-REF` từ MVP, nguồn tĩnh `apps/web/data/calendar/`, dải năm mục tiêu `1901–2100` (chỉ công bố phần đã kiểm chứng), hồi tố `UTC+7` theo quy ước tính toán, `astronomy-engine` qua `AstronomyProvider`, Can Chi Hệ A + Giờ Tý `H1` (mặc định `unavailable` tới khi pass fixture), `HolidayOverride` + `monthly-observance` + `annotate-swap`, và bộ thiết kế `S03`–`S14`. Vẫn giữ nguyên các Gate (`C03`–`C09`, `U13`, `G02`) và tuyệt đối không viết production code trước `G02`.

> Đây là tài liệu đầu vào thống nhất để thiết kế sản phẩm và giao việc cho AI. Bản này không khẳng định rằng bất kỳ chức năng, thuật toán, độ chính xác, hiệu năng hay thiết kế nào đã được triển khai hoặc kiểm chứng. Các quyết định đánh dấu **Đề xuất** có thể thay đổi sau review. Không bắt đầu triển khai production trước khi chốt các quyết định bắt buộc ở phần cuối.

---

## 0. Hướng dẫn sử dụng tài liệu

### 0.1 Phương pháp triển khai được yêu cầu

1. Đọc và xác nhận phạm vi sản phẩm + các quyết định kiến trúc.
2. Hoàn thiện **System Design**: kiến trúc, Calendar Engine, luồng dữ liệu, URL, kiểm thử và phương án vận hành.
3. Hoàn thiện **UI/UX Design**: sitemap, user flow, design system, wireframe, prototype tương tác, thiết kế responsive.
4. Review cả hai bản thiết kế; chốt các vấn đề mở về dữ liệu lịch và nội dung dân gian.
5. Chỉ sau khi thiết kế được duyệt mới lập development plan chi tiết và bắt đầu code.
6. Thực hiện MVP theo từng vertical slice; test, review, rồi mới mở rộng.

### 0.2 Phân loại yêu cầu

| Ký hiệu | Ý nghĩa |
|---|---|
| P0 / MUST | Bắt buộc trong MVP hoặc là điều kiện phát hành |
| P1 / SHOULD | Sau khi lõi MVP hoàn thành; có thể tách release |
| P2 / COULD | Tương lai, không triển khai mặc định |
| P3 / LATER | Ý tưởng dài hạn |
| TBD | Chưa quyết định; AI không được tự coi là yêu cầu đã duyệt |
| AC | Acceptance Criteria – tiêu chí nghiệm thu |
| ADR | Architecture Decision Record – quyết định kiến trúc |

### 0.3 Mục lục

- Phần A — Product Brief, phạm vi và yêu cầu chức năng.
- Phần B — System Design.
- Phần C — UI/UX Design.
- Phần D — Đảm bảo chất lượng, release và roadmap.
- Phần E — Handoff cho AI, decision log và checklist phê duyệt.

---

# PHẦN A. PRODUCT BRIEF & SCOPE

## 1. Tổng quan dự án

### 1.1 Bối cảnh

Xây dựng website tra cứu lịch vạn niên dành cho người Việt Nam, ưu tiên hai nhóm dữ liệu:

- **Dữ liệu lịch có thể kiểm chứng:** ngày dương, ngày âm, tháng nhuận, thứ, Can Chi theo quy ước đã chọn, tiết khí, ngày lễ và mốc thời gian.
- **Nội dung văn hóa tham khảo:** giờ hoàng đạo/hắc đạo, việc nên làm/kiêng kỵ, ngày tốt, văn khấn, phong tục. Không trình bày các nội dung này như kết luận khoa học, cam kết kết quả hay lời khuyên chuyên môn.

Sản phẩm tập trung vào lịch truyền thống, không phải lịch đặt cuộc họp, quản lý dự án hay ứng dụng todo. Tham khảo nhu cầu phổ biến của các ứng dụng lịch vạn niên, nhưng tạo hệ thống thiết kế, nội dung và nhận diện riêng; không sao chép nguyên văn tài sản hoặc giao diện của sản phẩm khác.

### 1.2 Product Vision

Trở thành website tra cứu lịch âm dương dễ sử dụng, nhanh, đáng tin cậy, thể hiện bản sắc Việt Nam; có thể mở rộng thành nền tảng tiện ích văn hóa và thời gian đa nền tảng về sau.

### 1.3 Mục tiêu

- Người dùng biết ngay hôm nay là ngày gì, bao nhiêu âm lịch, có ngày lễ hay sự kiện đáng chú ý.
- Tra cứu ngày, tháng, năm bất kỳ trong phạm vi được hỗ trợ mà không cần đăng nhập.
- Đổi âm – dương chính xác, xử lý cả tháng nhuận và đầu/cuối năm.
- Thông tin lịch nhất quán giữa các màn hình, thiết bị và múi giờ hệ thống.
- Có URL rõ ràng, chia sẻ được; nội dung hữu ích cho SEO.
- Có giao diện web responsive, tốt trên desktop, tablet, mobile browser.
- Tách Calendar Engine TypeScript thuần độc lập framework; Web và native app tương lai dùng chung REST API, không viết lại thuật toán ở mỗi client.

### 1.4 Người dùng mục tiêu

| Persona | Nhu cầu chính | UX cần ưu tiên |
|---|---|---|
| Người tra cứu hằng ngày | Xem hôm nay, lịch âm, rằm/mùng một | Hiển thị ngay, chữ lớn, ít thao tác |
| Người lên kế hoạch gia đình | Xem ngày lễ, ngày giỗ, lịch tháng | Điều hướng nhanh, đổi ngày rõ ràng |
| Người quan tâm văn hóa | Can Chi, tiết khí, giờ tốt, văn khấn | Giải thích dễ hiểu, ghi rõ nguồn/quy ước |
| Người tìm từ Google | Tra cứu một ngày hoặc tháng cụ thể | Vào đúng deep link, không cần login |
| Người dùng lớn tuổi | Chữ đọc dễ, nút rõ, thao tác đơn giản | Tương phản cao, không phụ thuộc gesture |

### 1.5 Những điều không nằm trong phạm vi MVP

- Native Mobile App Android/iOS; vẫn phải hỗ trợ trình duyệt mobile.
- Tài khoản, đăng nhập, đồng bộ nhiều thiết bị, push notification cá nhân.
- Quản lý công việc, meeting, habit tracker hoặc collaborative calendar.
- Thanh toán, subscription, quảng cáo trong luồng chính.
- AI chatbot, tử vi cá nhân hóa, weather API, chia sẻ dữ liệu cá nhân.
- Next.js Full-stack + TypeScript là kiến trúc MVP đã chọn. MySQL (dữ liệu tham chiếu) đã chọn; Redis, queue, microservices, account và CMS không bắt buộc.
- Không tạo hàng loạt bài SEO rỗng hoặc ngày tốt chưa có cơ sở nội dung.

## 2. Phạm vi chức năng & danh mục màn hình

| ID | Module | Chức năng | Ưu tiên | Màn hình |
|---|---|---|---|---|
| FR-01 | Trang chủ | Xem hôm nay, âm dương, thông tin ngày và truy cập nhanh | P0 | SCR-01 |
| FR-02 | Lịch ngày | Chi tiết ngày được chọn, chuyển ngày, về hôm nay | P0 | SCR-02 |
| FR-03 | Lịch tháng | Lưới âm dương, chọn ngày/tháng/năm | P0 | SCR-03 |
| FR-04 | Lịch năm | Tổng quan 12 tháng, chuyển năm, chọn tháng | P0 | SCR-04 |
| FR-05 | Đổi ngày | Dương → âm; âm → dương, bao gồm tháng nhuận | P0 | SCR-05 |
| FR-06 | Ngày lễ | Danh sách ngày lễ, Tết, ngày kỷ niệm theo năm | P0 | SCR-06 |
| FR-07 | Văn hóa ngày | Can Chi, tiết khí, giờ hoàng đạo/hắc đạo theo bộ quy tắc đã duyệt | P0 có điều kiện | SCR-01/02 |
| FR-08 | Xem ngày tốt | Lọc ngày theo mục đích và phạm vi | P1 | SCR-08 |
| FR-09 | Đếm ngược | Tết Nguyên đán, lễ/sự kiện được liệt kê | P1 | SCR-09 |
| FR-10 | Văn khấn | Danh mục và bài văn khấn tự biên soạn/có quyền | P1 | SCR-10 |
| FR-11 | Phong tục, phong thủy | Giải thích văn hóa, con giáp, ngũ hành | P1/P2 | SCR-11 |
| FR-12 | Cài đặt trình bày | Giao diện sáng/tối (nếu có), tùy chọn cỡ chữ | Sáng P0; tối/cỡ chữ P1 | Chung |
| FR-13 | Thời tiết | Dữ liệu theo địa phương với đồng ý phù hợp | P2 | TBD |
| FR-14 | Nhắc lịch | Nhắc ngày giỗ âm, sinh nhật, sự kiện | P2 | TBD |
| FR-15 | User/Admin | Tài khoản, quản trị nội dung, lưu lịch sử | P2 | TBD |
| FR-16 | AI | Hỏi đáp, giải thích lịch và văn hóa có nguồn | P3 | TBD |

**Quy tắc release:** FR-07 phải có bộ quy tắc xác định, nguồn/căn cứ, test fixture và review trước khi công bố. Nếu thiếu, thiết kế cho phép ẩn riêng phần chưa xác minh (không bịa dữ liệu); chủ dự án phải duyệt việc giảm phạm vi P0. Các màn hình P1+ chỉ xuất hiện trong roadmap/prototype nếu cần, không tạo menu production dẫn tới chức năng rỗng.

## 3. Đặc tả chức năng và Acceptance Criteria

### FR-01 — Trang chủ

- Xác định hôm nay theo múi giờ Việt Nam, không theo timezone tùy ý của thiết bị.
- Hiển thị ngày dương, thứ, ngày âm (có nhãn tháng nhuận nếu áp dụng), Can Chi đã xác minh, sự kiện/ngày lễ liên quan.
- Có nút hôm qua/ngày mai, nút Hôm nay, chọn ngày.
- Các link Lịch tháng, Lịch năm, Đổi ngày, Ngày lễ dẫn tới đúng màn hình.
- Có khu vực lịch tháng rút gọn hoặc lưới tháng ngay cạnh thông tin ngày trên desktop.

**AC-01:** Mở trang không cần login; ngày mặc định khớp ngày hiện tại tại Asia/Ho_Chi_Minh. Chuyển ngày làm cập nhật toàn bộ thông tin phụ thuộc ngày một cách nhất quán. Link chia sẻ ngày cụ thể truy cập lại ra đúng ngày đã chọn. Khi qua nửa đêm Việt Nam, trang chủ đang ở chế độ Hôm nay phải cập nhật khi refresh/focus hoặc cơ chế được thiết kế; trang ngày cố định không tự đổi.

### FR-02 — Lịch ngày

- Thanh điều hướng ngày trước, ngày sau, hôm nay, chọn ngày tùy ý.
- Khối ngày dương lớn; ngày âm hiển thị đầy đủ.
- Chi tiết ngày: Can Chi năm/tháng/ngày, tiết khí, ngũ hành hoặc các thuộc tính đã xác minh, sự kiện.
- Khối giờ tốt có 12 khoảng giờ theo ngày dân dụng, định nghĩa rõ cách xử lý giờ Tý qua nửa đêm; chỉ hiển thị dữ liệu đã xác minh.
- Khối văn hóa tham khảo có nguồn/quy ước; không hiển thị số liệu giả.
- Copy link/ngày và liên kết trở về tháng tương ứng.

**AC-02:** Ngày tại đầu/cuối tháng, năm, ngày nhuận dương lịch và tháng nhuận âm lịch được xử lý đúng. Nút vượt phạm vi hỗ trợ bị vô hiệu hóa. Khi dữ liệu văn hóa không có, chỉ phần đó được thay bằng trạng thái phù hợp; ngày âm/dương vẫn hiển thị. URL nhập sai ngày trả trang 404 hoặc validation có hướng dẫn, không tự sửa sang ngày khác.

### FR-03 — Lịch tháng

- Lưới 7 cột, thứ Hai đến Chủ nhật (đề xuất); grid tuần đủ hiển thị tháng.
- Mỗi ô gồm ngày dương là số chính, ngày âm là số phụ; ngày 1 âm ghi kèm tháng; khi là tháng nhuận có chỉ báo.
- Hôm nay, ngày đã chọn, ngày thuộc tháng trước/sau, lễ được phân biệt cả bằng màu và style/label.
- Cho phép điều hướng tháng trước/sau, picker tháng/năm và về tháng hiện tại.
- Chọn ngày hiển thị thông tin ngày ở side panel hoặc ngay dưới lưới; có CTA “Xem chi tiết ngày”.

**AC-03:** Tháng 28/29/30/31 ngày và offset thứ đầu tuần đều đúng; không lặp/mất ngày. Ô tháng liền kề hoạt động nhất quán: chuyển sang tháng của ô được chọn. Ngày được chọn và ngày hôm nay có thể khác nhau. Điều hướng chỉ bằng bàn phím vẫn thao tác được. Không phụ thuộc màu đỏ/xanh để truyền thông tin duy nhất.

### FR-04 — Lịch năm

- Tóm tắt 12 tháng, mỗi tháng có lưới thu nhỏ (desktop: 3 hoặc 4 cột; mobile: 1 hoặc 2 cột phù hợp chiều rộng).
- Nổi bật ngày hiện tại nếu nằm trong năm, các mốc lễ đáng chú ý; không nhồi toàn bộ mô tả ngày vào lưới nhỏ.
- Chọn tháng mở lịch tháng; nếu thiết kế chọn ngày trực tiếp, link phải trỏ đúng ngày.
- Chuyển năm, picker năm và về năm hiện tại.

**AC-04:** Hiển thị đủ 12 tháng không trùng; năm nhuận có 29/2. URL năm khôi phục đúng trạng thái khi tải lại. Mobile không tràn ngang.

### FR-05 — Đổi ngày âm dương

**Dương → âm:**
1. Nhập ngày, tháng, năm dương trong phạm vi.
2. Validate; dùng Calendar Engine chuyển đổi.
3. Hiển thị kết quả ngày âm, tháng, năm, tháng nhuận và thuộc tính liên quan; link tới lịch ngày.

**Âm → dương:**
1. Nhập ngày, tháng, năm âm và chọn tháng thường/tháng nhuận khi tháng có hai bản.
2. Validate tháng nhuận thực sự tồn tại, ngày không vượt số ngày của tháng âm.
3. Hiển thị ngày dương tương ứng, thứ và link tới lịch ngày.

**AC-05:** Hai chiều round-trip trả về ngày gốc dựa trên fixture đã xác minh. Không tự động đổi 31/2 thành tháng khác. Tháng nhuận là lựa chọn riêng rõ ràng, không mặc định chọn tùy tiện. Nếu tháng âm chỉ có 29 ngày thì ngày 30 báo lỗi. Kết quả cũ không gây hiểu nhầm sau thay đổi input; báo lỗi ngay cạnh trường, focus đến lỗi khi submit.

### FR-06 — Ngày lễ và sự kiện

- Chọn năm, xem theo dòng thời gian, phân nhóm ngày lễ/ngày kỷ niệm/phong tục.
- Dữ liệu bao gồm các mốc dương lịch và âm lịch truyền thống, kể cả rằm, mùng một nếu nằm trong loại sự kiện phù hợp.
- Ví dụ nhóm nội dung: Tết dương lịch, Tết Nguyên đán, Giỗ Tổ Hùng Vương, 30/4, 1/5, Quốc khánh, Trung Thu. Danh sách thực tế phải được biên tập và đối chiếu.
- Có link tới ngày cụ thể và giải thích nguồn.
- Không suy đoán lịch nghỉ bù, thời lượng nghỉ thực tế hoặc chính sách áp dụng năm cụ thể. Tách ngày kỷ niệm cố định khỏi lịch nghỉ chính thức được cập nhật có nguồn.

**AC-06:** Ngày lễ âm chuyển sang đúng ngày dương theo cùng engine. Năm thay đổi làm danh sách cập nhật. Không phân loại nhầm tất cả ngày kỷ niệm là ngày nghỉ lễ. Dữ liệu chưa xác minh không được gắn nhãn “ngày nghỉ chính thức”.

### FR-07 — Can Chi, tiết khí, giờ hoàng đạo

- Viết tài liệu quy ước và test riêng cho từng phép tính; hiển thị rõ các giới hạn.
- Can Chi cần thống nhất quy tắc chuyển năm/tháng/ngày; nếu quy tắc dân gian chọn lập xuân thay vì Tết hoặc tháng tiết khí thay vì tháng âm, ghi rõ, không trộn quy ước.
- Tiết khí có thể thay đổi vào thời điểm cụ thể trong một ngày; phải định nghĩa cách hiển thị “tiết khí hiện tại” và “ngày bắt đầu tiết khí” theo dữ liệu/múi giờ.
- Giờ hoàng đạo/hắc đạo là tra cứu theo bộ quy tắc văn hóa đã version hóa; không trùng lặp khoảng giờ và không bỏ sót cách xử lý qua nửa đêm.
- Lời giải thích: “Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo.”

**AC-07:** Tất cả các kết quả cùng ngày đều sử dụng cùng version quy tắc, múi giờ, và nguồn đã duyệt. Có test các biên chuyển ngày, năm, tiết khí. Không xuất bản giá trị mặc định giả khi thiếu dữ liệu.

### FR-08 đến FR-16 — Mở rộng

Chỉ triển khai sau MVP và có backlog/AC riêng:

- **Ngày tốt:** lựa chọn mục đích như cưới hỏi, khai trương, động thổ, xuất hành, nhập trạch; minh bạch bộ quy tắc, không cam kết kết quả.
- **Đếm ngược:** chọn mốc lễ/sự kiện, xác định điểm bắt đầu theo giờ Việt Nam, không tự giả định lịch nghỉ.
- **Văn khấn:** danh mục, tìm kiếm, trang chi tiết; chỉ dùng văn bản được phép sử dụng, tự biên soạn hoặc thuộc phạm vi công cộng đã kiểm tra.
- **Phong tục/ngũ hành:** bài giải thích dễ đọc, ghi rõ quan niệm và nguồn.
- **Thời tiết:** nguồn API, độ mới dữ liệu, đơn vị và quyền riêng tư.
- **Nhắc lịch:** quy tắc ngày âm lặp lại, tháng nhuận, timezone, thông báo; yêu cầu backend và bảo mật dữ liệu.
- **AI:** không dùng AI tạo dữ liệu lịch thay cho Calendar Engine, không đưa thông tin văn hóa chưa kiểm chứng thành sự thật.

---

# PHẦN B. SYSTEM DESIGN

## 4. Kiến trúc tổng thể

### 4.1 Nguyên tắc

- **Đã chốt:** Next.js Full-stack + TypeScript + MySQL. Một ứng dụng Next.js trên Node.js, modular monolith; không có backend độc lập. Native mobile hoãn.
- Một Calendar Engine TypeScript thuần, deterministic, không phụ thuộc React, Next.js, Prisma, HTTP, network hay đồng hồ hệ thống; nhận civil date + immutable rules.
- Server Components gọi application service trực tiếp, không tự HTTP fetch vào Route Handlers của chính ứng dụng. Browser dùng Route Handlers cùng origin ở /api/v1 khi cần tương tác; API và SSR dùng chung service/engine.
- Aggregate DayInfo, MonthGrid, YearOverview, không N+1. SSR/SSG/ISR theo policy; không cache “hôm nay” qua nửa đêm giờ Việt Nam.
- Calendar dates tính toán, không lưu mọi ngày. MySQL lưu published reference rules; file versioned là nguồn import/audit. S08–S10 duyệt schema và publish.
- Một workspace với app Next.js và package domain nội bộ; package này không phải backend deploy riêng. Không thêm Redis, queue hay Turborepo khi chưa có nhu cầu.

### 4.2 Context, component và triển khai

```mermaid
flowchart TD
  U["Browser / search crawler"] --> EDGE["HTTPS / CDN / Nginx (nếu dùng VPS)"]
  EDGE --> WEB["Next.js App Router / Node.js"]
  WEB --> PAGE["Server Components / SSR"]
  WEB --> API["Route Handlers /api/v1"]
  PAGE --> APP["Server-only calendar services"]
  API --> APP
  APP --> ENG["Calendar Engine / pure TypeScript"]
  APP --> R["RuleRepository adapter"]
  R --> DB[("MySQL / Prisma (đề xuất)")]
  FILE["Versioned reviewed data / import CLI"] --> DB
  APP -. "Chỉ khi có benchmark yêu cầu" .-> CA[("Redis / cache future")]
  MOBILE["Native mobile tương lai"] -. HTTPS .-> API
```

Một public domain và một Next.js deployment. Nếu VPS: Nginx reverse proxy toàn bộ web/API đến Node.js; nếu managed hosting: dùng routing tích hợp. MySQL private, không truy cập trực tiếp từ client. Route Handlers public read-only, rate limit phù hợp; chỉ thêm auth khi có tính năng private. Không cần CORS cho browser same-origin; future native client dùng versioned API.

### 4.3 Technology Stack

| Layer | Công nghệ | Trạng thái |
|---|---|---|
| Full-stack | Next.js App Router + React + TypeScript strict, Node.js | Đã chọn Next.js + TypeScript |
| Styling/UI | Tailwind CSS, CSS tokens, shadcn/ui hoặc accessible primitives | Đề xuất |
| Server | Server Components, server-only application services, Route Handlers | Đề xuất triển khai kiến trúc đã chọn |
| Domain | Pure TypeScript Calendar Engine, package nội bộ | Đề xuất để tránh duplicate |
| Validation/API | Zod hoặc schema validator, OpenAPI 3.x, typed DTO, JSON /api/v1 | Đề xuất |
| Database | MySQL, Prisma ORM, schema/migrations/import | MySQL đã chọn; ORM/phiên bản/schema chờ duyệt |
| Cache | Next.js cache theo policy, rulesVersion; Redis chỉ khi benchmark yêu cầu | Đề xuất |
| State | URL state, React state; TanStack Query khi cần | Đề xuất |
| Package manager | pnpm workspace và lockfile | Đề xuất |
| Unit/integration | Vitest, React Testing Library, isolated MySQL integration/contract tests | Đề xuất |
| E2E | Playwright | Đề xuất |
| Quality | ESLint, Prettier, TypeScript typecheck | Đề xuất |
| Infra | Docker Compose local; Next.js Node runtime + MySQL; Nginx nếu VPS | Đề xuất; hosting TBD |
| CI/CD | GitHub Actions nếu dùng GitHub: lint/test/build/contract | Đề xuất |
| Monitoring | Correlation ID, access log, 5xx/latency, Web Vitals, uptime | Đề xuất |

Pin phiên bản stable tương thích sau khi kiểm tra official docs, license và support. Kiểm chứng thuật toán lịch bằng fixture Việt Nam độc lập; không mặc định library phổ biến là đúng.

### 4.4 Cấu trúc source

```text
lich-viet/
├── apps/web/
│   ├── src/app/                    # /, lich-ngay, lich-thang, lich-nam...
│   │   └── api/v1/calendar/         # Route Handlers
│   ├── src/features/
│   ├── src/components/
│   ├── src/server/calendar/         # application services, DTO, clock, repository
│   ├── src/server/db/               # Prisma client, server-only
│   ├── src/lib/api/                 # typed browser client, shared DTO/errors
│   ├── src/lib/seo/
│   ├── src/styles/
│   ├── prisma/                     # schema, migrations, seed
│   ├── scripts/                    # import/publish/rollback CLI
│   ├── data/calendar/              # versioned reviewed source files + manifest
│   └── tests/                      # integration, API, UI, E2E
├── packages/calendar-engine/
│   ├── src/                        # solar, lunar, CanChi, SolarTerm, Holiday
│   └── tests/                      # unit, fixtures, property tests
├── contracts/openapi/calendar-v1.yaml
├── docs/
├── infra/                          # Compose / nginx / Dockerfile
├── .github/workflows/
├── .env.example                   # placeholders only
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── AGENTS.md
└── README.md
```

Đây là cấu trúc đề xuất, chốt tại S06/F01; không tạo layer/file hình thức. Engine package không import web app. Chỉ server services và DB adapter được truy cập database; không bundle Prisma/credentials vào browser.

### 4.5 Module boundaries

| Module | Trách nhiệm | Không làm |
|---|---|---|
| Pages/features | URL, SSR/SEO, UI, map DTO | Trực tiếp query DB hay duplicate luật lịch |
| Typed browser API client | Fetch, validate contract, timeout, error mapping | Tự tính kết quả khi API lỗi |
| Route Handlers | Parse/validate input, gọi service, DTO, HTTP status | Tính lịch trực tiếp |
| Calendar application service | Resolve rule snapshot, clock, aggregate day/month/year | Hardcode/double-calculate |
| Pure TypeScript Calendar Engine | Civil date, lunar conversion, audited cultural rules | Depend framework, Prisma/network/system clock |
| RuleRepository adapter | Đọc active published rule version từ MySQL | Mix version, draft chưa review |
| MySQL | Reference, provenance, publish metadata/persistent content | Lưu mọi ngày vô cớ |
| Future Mobile | Consume same REST contract | Reimplement rules tùy ý |

Dependency: Server Components → server services → domain; browser → Route Handlers → cùng server services → domain. Infrastructure implements ports. Application service là nguồn nghiệp vụ duy nhất. Validate server luôn bắt buộc; client chỉ validate UX/format.

## 5. Calendar Engine — thiết kế chi tiết

### 5.1 Domain và phạm vi dữ liệu

- Lịch dương: Gregorian, dùng ngày dân dụng (civil date, không phải timestamp).
- Múi giờ sản phẩm: Asia/Ho_Chi_Minh, UTC+7 theo quy ước lịch Việt Nam hiện đại. Với dữ liệu lịch sử, cần xem xét khác biệt lịch pháp/múi giờ trước khi tuyên bố hỗ trợ.
- **Phạm vi đề xuất ban đầu:** năm dương 1900 đến 2100. Đây là mục tiêu, không phải cam kết độ chính xác. Phạm vi phát hành thực tế được thu hẹp hoặc mở rộng dựa vào thuật toán, nguồn đối chiếu và coverage.
- Ngày âm phải có year/month/day + isLeapMonth; không dùng month=13 để đại diện tháng nhuận.
- Nếu năm âm nằm ngoài biên năm dương nhưng ngày chuyển đổi có thể nằm trong biên, validate dựa vào kết quả và mapping có dữ liệu. Thiết kế phải test cả hai chiều ở hai đầu phạm vi.
- Ngày lễ âm được tính từ quy tắc lặp hằng năm và ngày lịch dương thực tế tương ứng.
- Không dùng AI sinh ngày âm theo phỏng đoán.

### 5.2 Lựa chọn phương pháp (cần ADR trước khi code engine)

| Phương pháp | Ưu | Nhược / rủi ro |
|---|---|---|
| Tính theo thuật toán thiên văn/lịch pháp đã công bố, được phép tái sử dụng | Mở rộng phạm vi, nhẹ dữ liệu | Cần đối chiếu công thức, phương pháp làm tròn, UTC+7, độ chính xác lịch sử và biên thời gian |
| Dùng thư viện lịch âm Việt Nam đã kiểm chứng | Rút ngắn thời gian | Phụ thuộc license, maintenance, giới hạn năm và tính đúng theo Việt Nam |
| Bảng tra ngày/tháng âm đã xác minh, có license | Dễ audit với phạm vi hữu hạn | Tốn nguồn dữ liệu, cần bảo trì, không tự mở rộng |
| Hybrid: thuật toán + fixture/bảng đối chiếu | Tăng khả năng phát hiện sai lệch | Cần provenance và quản lý version |

**Đề xuất:** khảo sát phương án thuật toán/thư viện phù hợp và đối chiếu với nguồn lịch Việt Nam đáng tin cậy được phép sử dụng; chọn hybrid nếu cần. Không dùng lịch Trung Quốc hoặc thư viện “Chinese lunar” thay thế trực tiếp cho lịch Việt Nam. Không sao chép code/dữ liệu từ nguồn không rõ bản quyền. Chưa khóa implementation trước khi review các lựa chọn.

### 5.3 Data contracts (kiểu TypeScript minh họa DTO JSON cho Frontend, không phải implementation engine)

TypeScript domain/value objects và DTO dùng chung contract; Route Handlers serialize/validate output theo OpenAPI. UI chỉ tiêu thụ DTO, không viết lại thuật toán.

```ts
type SolarDate = {
  year: number;
  month: number; // 1..12
  day: number;
};

type LunarDate = {
  year: number;
  month: number; // 1..12
  day: number;   // 1..29/30 tùy tháng
  isLeapMonth: boolean;
};

type CalendarConfig = {
  timezone: "Asia/Ho_Chi_Minh";
  minSolarYear: number;
  maxSolarYear: number;
  rulesVersion: string;
};

type DataStatus = "verified" | "unavailable";

type RuleSource = {
  id: string;
  title: string;
  version: string;
  reference?: string;
  reviewedAt?: string;
};

type CulturalInfo<T> =
  | { status: "verified"; value: T; sourceIds: string[] }
  | { status: "unavailable"; reason: string };

type CanChi = { year: string; month: string; day: string };

type HourRange = {
  startMinute: number;       // phút trong ngày dân dụng đã chọn: 0..1439
  endMinuteExclusive: number; // <=1440; nếu qua đêm cần model/split riêng
  label: string;
  type: "good" | "other";    // theo quy tắc văn hóa, không phải khoa học
};

type HolidayOccurrence = {
  id: string;
  title: string;
  solarDate: SolarDate;
  category: "public-holiday" | "commemoration" | "tradition";
  dateBasis: "solar" | "lunar" | "official-announcement";
  sourceIds: string[];
};

type DayInfo = {
  solar: SolarDate;
  lunar: LunarDate;
  weekday: 1 | 2 | 3 | 4 | 5 | 6 | 7; // Mon=1, Sun=7
  canChi: CulturalInfo<CanChi>;
  solarTerm: CulturalInfo<{ name: string; transitionAt?: string }>;
  auspiciousHours: CulturalInfo<HourRange[]>;
  holidays: HolidayOccurrence[];
  rulesVersion: string;
};

type CalendarErrorCode =
  | "INVALID_DATE"
  | "OUT_OF_SUPPORTED_RANGE"
  | "INVALID_LEAP_MONTH"
  | "INVALID_LUNAR_DAY"
  | "DATA_UNAVAILABLE";
type Result<T> =
  | { ok: true; data: T }
  | { ok: false; code: CalendarErrorCode; message: string };
```

Lựa chọn exact schema giờ Tý, tiết khí, và quy tắc Can Chi cần hoàn thiện trong calendar-rules specification. Nếu khung giờ Tý cắt qua nửa đêm, có thể chia hai segment trong ngày dân dụng rồi liên kết cùng nhãn; phải thống nhất quy ước. Không tạo start/end bất hợp lệ, không giả định việc phân loại qua nửa đêm.

### 5.4 Internal TypeScript domain/application interfaces (tên hàm minh họa)

| Function | Input → Output | Ghi chú |
|---|---|---|
| validateSolarDate | SolarDate → Result<SolarDate> | Validate strict, không normalize input lỗi |
| validateLunarDate | LunarDate → Result<LunarDate> | Kiểm tra tháng nhuận, ngày thực |
| solarToLunar | SolarDate → Result<LunarDate> | Dùng quy ước lịch Việt Nam |
| lunarToSolar | LunarDate → Result<SolarDate> | isLeapMonth bắt buộc |
| getDayInfo | SolarDate → Result<DayInfo> | Nguồn duy nhất của màn hình ngày |
| getMonthGrid | year, month, weekStartsOn → Result<MonthGrid> | Bao gồm ô lân cận có trạng thái out-of-range |
| getYearOverview | year → Result<YearOverview> | 12 tháng, chỉ data cần thiết cho overview |
| getHolidays | solarYear → Result<HolidayOccurrence[]> | Sort theo ngày, tie-break ổn định |
| addSolarDays | SolarDate, integer → Result<SolarDate> | Không cộng milliseconds theo giờ máy |
| getLunarMonthOptions | lunarYear → Result<LunarMonthOption[]> | Tháng thường, tháng nhuận, length |
| formatSolar/formatLunar | domain date → string | Locale tiếng Việt, hiển thị nhuận rõ |
| compareSolarDates | SolarDate, SolarDate → -1/0/1 | So sánh ngày dân dụng thuần |

Config và data version được inject hoặc dùng bộ cấu hình immutable nhất quán. Không có hidden global state. Clock adapter trong server services xác định ngày hiện tại và truyền SolarDate vào Engine; Next.js không dùng timezone máy để tự đổi ngày. API today trả ngày chính thức của sản phẩm. Cách triển khai có thể dùng Gregorian day-number/Julian-day trung gian nếu phương pháp đã duyệt; định nghĩa rõ kiểu và convention.

### 5.5 Quy tắc dữ liệu ngày lễ

Schema data file đề xuất:
```json
{
  "version": "TBD",
  "rules": [
    {
      "id": "example-holiday-rule",
      "title": "Tên sự kiện",
      "basis": "solar",
      "month": 1,
      "day": 1,
      "category": "commemoration",
      "leapMonthPolicy": "regular-only",
      "sourceIds": ["reviewed-source-id"],
      "status": "draft"
    }
  ]
}
```
Ví dụ minh họa schema, không phải bản ghi lễ thực tế. Chính sách tháng nhuận cho sự kiện lặp phải rõ: thường chỉ tháng thường trừ khi nguồn văn hóa quy định khác; nội dung chưa duyệt không render public. Lịch nghỉ chính thức thay đổi theo công bố năm cụ thể; lưu dataset override theo năm nếu có nguồn. Không trộn với quy tắc lễ truyền thống.

### 5.6 Provenance và dữ liệu kiểm chứng

Tạo `docs/03-calendar-rules.md` và manifest có:

- Tên nguồn, URL hoặc tài liệu, tác giả/cơ quan và ngày truy cập.
- Quyền sử dụng/license của thuật toán, bảng dữ liệu, nội dung.
- Phiên bản engine, phiên bản quy tắc, phạm vi năm được xác minh.
- Giải thích thuật toán lịch âm theo nguồn đã chọn, cách xử lý timezone, tháng nhuận.
- Quy ước Can Chi và tiết khí; mô hình giờ hoàng đạo, phân loại dân gian.
- Danh sách fixture độc lập có expected result, nguồn và người/phiên review.
- Quy trình sửa lỗi dữ liệu: thêm regression fixture, update rule version + changelog, invalidate cache nội dung liên quan.

**Không có bộ dữ liệu xác minh sẵn trong tài liệu này.** AI không được tự tạo expected result rồi dùng chính thuật toán đó làm oracle duy nhất. Round-trip là một tính chất cần thiết nhưng không chứng minh chính xác so với lịch thực tế.

## 6. Luồng dữ liệu và render strategy

### 6.1 Sequence — route lịch ngày

```mermaid
sequenceDiagram
  participant B as Browser/crawler
  participant W as Next.js Server Component
  participant A as Server calendar service
  participant E as TypeScript Calendar Engine
  participant R as MySQL rule repository
  B->>W: GET /lich-ngay/YYYY-MM-DD
  W->>W: Parse route, validate format
  W->>A: getDayInfo(date) trực tiếp
  A->>A: Validate strict range/date
  alt invalid
    A-->>W: Typed domain error
    W-->>B: 404 or validation page
  else valid
    A->>R: Resolve immutable active version
    R-->>A: Verified rules + provenance
    A->>E: getDayInfo(date, rules)
    E-->>A: DayInfo
    A-->>W: Typed DTO + rulesVersion
    W-->>B: Render HTML + metadata
  end
```

Client chọn ngày: điều hướng Next.js hoặc gọi Route Handler /api/v1 cùng origin; converter gửi input tới Route Handler. Handler cũng gọi cùng server service, serialize DTO JSON và map typed errors sang HTTP. Không gọi HTTP nội bộ từ Server Component, không duplicate engine tại client. API lỗi/timeout: báo lỗi, retry có giới hạn, không dùng mock. Dùng month aggregate cho preview; lấy detail một lần khi cần.

### 6.2 Route contract và SEO

| URL | Trang | Render đề xuất | Index policy đề xuất |
|---|---|---|---|
| / | Hôm nay | SSR hoặc dynamic server rendering nhỏ | Index, canonical / |
| /lich-ngay/YYYY-MM-DD | Ngày cụ thể | SSG/ISR theo nhu cầu hoặc SSR cached | Index có chọn lọc nếu content hữu ích và đã xác minh |
| /lich-thang/YYYY/MM | Tháng | SSG/ISR theo nhu cầu hoặc SSR cached | Index có chọn lọc |
| /lich-nam/YYYY | Năm | SSG/ISR theo nhu cầu hoặc SSR cached | Index có chọn lọc |
| /doi-ngay-am-duong | Đổi ngày | Static shell + client API request/validation | Index |
| /ngay-le | Năm hiện tại | SSR; canonical chính nhất quán với năm cụ thể được chọn | Quyết định canonical trong ADR |
| /ngay-le/YYYY | Ngày lễ năm | SSG/ISR hoặc SSR cached | Index nếu đã review |
| /gioi-thieu | Giới thiệu phương pháp/nguồn | Static | Index |
| /chinh-sach | Chính sách và quyền riêng tư | Static | Theo chính sách |
| /xem-ngay-tot/... | Tiện ích P1 | TBD | Chỉ khi có nội dung đã duyệt |
| /van-khan/... | Bài văn khấn P1 | Static/ISR | Chỉ khi có nội dung có quyền |

- URL ngày ISO dạng YYYY-MM-DD; tháng 2 chữ số; path chuẩn dùng link canonical. Nếu URL tương đương nhưng không chuẩn (2026/2), redirect tới URL chuẩn theo chính sách; input không hợp lệ không redirect sang ngày khác.
- Trang ngày cố định giữ ngày trên URL, nút Back/Forward hoạt động. Trong trang tháng, selected day lưu bằng query `?day=DD` hoặc route state chuẩn hóa; đề xuất query param để refresh/back dễ, canonical bỏ query chọn ngày, không index các biến thể.
- Trang chủ là “hôm nay”; nếu người dùng chọn ngày khác, chuyển tới /lich-ngay/... để URL không lệch.
- Có link HTML crawlable, heading semantic, title/description riêng, Open Graph thích hợp; không nhét keyword.
- Sitemap chỉ liệt kê URL canonical có giá trị và trong phạm vi đã kiểm chứng; chia sitemap khi cần; không generate toàn bộ hơn nhiều chục nghìn ngày ngay từ đầu nếu không có giá trị nội dung.
- robots.txt, sitemap, canonical, 404/redirect kiểm thử. Staging noindex và bảo vệ truy cập khi phù hợp. Không dùng robots để che dữ liệu riêng tư.
- Dữ liệu có cấu trúc chỉ dùng schema phù hợp nội dung thực tế; không tạo rating/review/event giả.

### 6.3 URL state, client state và local settings

| Trạng thái | Vị trí lưu | Lý do |
|---|---|---|
| Ngày/tháng/năm được tra cứu | URL | Chia sẻ, reload, SSR, Back/Forward |
| Ngày preview ở lưới tháng | Query param hoặc state (chốt theo AC) | Giữ liên kết lựa chọn |
| Giá trị input trong form đổi ngày | Local component state | Không cần lưu toàn cục |
| Theme preference (nếu có) | Cookie hoặc localStorage, có fallback | Tránh flash, không cần account |
| Today | Server clock, /today response | Theo giờ Việt Nam, không lưu lâu |
| Dataset/engine version | Versioned build/deploy | Reproducibility và cache invalidation |

Server calendar services là nguồn dữ liệu lịch chính; Next.js giữ URL và state tương tác. Không dùng localStorage/global store làm nguồn dữ liệu lịch; không thêm auth/DB persistence vượt ADR. Nếu dùng URL chứa date input, parse strict, encode đúng; không lưu thông tin nhạy cảm.

### 6.4 Cache và đồng bộ

- Ngày/tháng/năm cố định là deterministic theo rule version; cache render/data theo normalized date + rule version hoặc deploy invalidation.
- Trang Hôm nay khác dữ liệu ngày cố định. Cache phải có TTL/invalidation không để hôm qua xuất hiện hôm nay; phương án dynamic render/edge TTL tối đa đến nửa đêm Việt Nam.
- Không prerender tất cả ngày trong 201 năm ở build nếu chi phí không hợp lý; thử prebuild mốc phổ biến, generate on demand nếu nền tảng hỗ trợ.
- Tính kết quả ngày/tháng theo yêu cầu, tái sử dụng cùng request; year overview chỉ cần dữ liệu tối thiểu, tránh tính đủ văn khấn/giờ tốt cho từng ngày.
- Cache CDN tài nguyên tĩnh hash dài hạn. Next.js server cache aggregate theo normalized params + published rule version; Next.js cache response/HTML theo policy và vô hiệu hóa khi phát hành rule mới. Home/today không cache qua nửa đêm VN; không cache 4xx/5xx/timeout như success. Thiết kế rollout/invalidation đồng bộ service, API và trang SSR, đo thực tế.
- Lỗi dữ liệu văn hóa không phá render dữ liệu lịch cơ bản. Khi engine core fail thì không hiện ngày âm giả, hiện fallback và log.
- Sau khi cập nhật rule version, invalidate các cache affected; giữ rollback release tương ứng.

## 7. Next.js Route Handlers & Database Design

### 7.1 API MVP (contract dự kiến, cần duyệt OpenAPI ở S11)

Các endpoint public read-only, prefix /api/v1, triển khai bằng Next.js Route Handlers chạy Node.js khi truy cập MySQL. API gọi cùng application service/engine với Server Components; không gọi HTTP nội bộ. Route format, timezone và range thống nhất. Không cần login cho tra cứu lịch, không thêm account/CMS trong MVP.

| Method | Endpoint | Request / Response |
|---|---|---|
| GET | /api/v1/calendar/today | DayInfo ngày hiện tại tại VN + metadata; không cache qua nửa đêm |
| GET | /api/v1/calendar/days/{date} | date YYYY-MM-DD → DayInfo đầy đủ |
| GET | /api/v1/calendar/months/{year}/{month} | normalized month → MonthGrid, lunar labels, marker, rulesVersion |
| GET | /api/v1/calendar/years/{year} | YearOverview tối thiểu đủ 12 tháng |
| GET | /api/v1/calendar/convert/solar-to-lunar?date=YYYY-MM-DD | LunarDate + SolarDate |
| GET | /api/v1/calendar/convert/lunar-to-solar?year=…&month=…&day=…&isLeapMonth=0/1 | SolarDate + LunarDate; flag bắt buộc |
| GET | /api/v1/calendar/lunar-months/{year} | Valid month options/length/leap flag |
| GET | /api/v1/calendar/holidays/{year} | HolidayOccurrence[] + provenance |
| GET | /api/v1/calendar/meta | Supported range, timezone, rulesVersion, source manifest đã review |
| GET | /healthz (internal/protected as appropriate) | Readiness/liveness contract không expose secrets |

Đề xuất wrapper JSON: { data, meta: { rulesVersion, timezone, supportedRange, requestId } }. Error: { error: { code, message, fields? }, meta: { requestId } }. 200 hợp lệ, 422 validation/out-of-range, 404 unknown route/resource, 429 rate limiting, 503 dependency unavailable; 500 unexpected sanitized. Next.js map date URL invalid → 404, input converter → field error, lỗi backend → retry/fallback, không nhầm 422 với 5xx. OpenAPI schemas, example fixtures có nguồn hoặc ghi rõ minh họa, version compatibility và contract tests bắt buộc. Không expose stack trace, SQL, internal private URL hoặc token.

### 7.2 Storage decision (ADR-DB-001)

**Chốt MySQL cho MVP** để quản lý snapshot reference data và versioning. S08 đặc tả phiên bản, storage/import/publish/rollback, quyền truy cập, backup/restore. S09/S10 thiết kế ERD/schema. Chỉ triển khai sau G02. Nếu cần đổi DB phải có change request được chủ dự án duyệt.

Chỉ lưu dữ liệu cần persist. Source files/versioned seed + checksum làm đầu vào audit/import, DB active published snapshot là nguồn runtime theo ADR đã duyệt. Một request chọn một snapshot nhất quán. Import idempotent, validate schema/license/source refs, publish atomic, rollback và cache invalidation. Không lưu tất cả ngày âm/dương. Engine không gọi DB trực tiếp.

### 7.3 Data model dự kiến MVP

| Table | Field gợi ý | Constraint / quan hệ |
|---|---|---|
| rule_sources | id, source_key, title, reference, license, reviewed_at | unique source_key; nguồn rõ |
| rule_versions | id, version, checksum, status, published_at | unique version; draft/published/retired; snapshot immutable |
| rule_version_sources | rule_version_id, source_id | composite PK, hai FK |
| holiday_rules | id, rule_version_id, rule_key, title, basis, month, day, leap_policy, category | unique version + rule_key; validate domain |
| holiday_overrides | id, rule_version_id, rule_key, solar_date, category, source_id | source/foreign keys, index version/year/date theo query |
| calendar_rule_sets | id, rule_version_id, rule_type, payload, checksum | unique version + rule_type; payload schema + provenance |
| active_rule_version | singleton key, rule_version_id | atomic pointer to reviewed published snapshot |

Danh sách dự kiến; S09/S10 phải thiết kế ERD, field data dictionary, sizes/types, FKs/indexes, constraints, publication and provenance mapping. Rule source cấp từng rule khi cần, không suy đoán ngày nghỉ. DB không thay thế kiểm chứng lịch. MySQL version/DDL chọn sau verification, migration/seed/import phải reversible theo plan. Read-only API không cho client publish hoặc sửa rules, CMS chưa làm.

### 7.4 Mở rộng sau MVP

| Entity/table | Trường chính (tham khảo) |
|---|---|
| users / user_settings | id, email, display_name, user_id, locale, timezone, theme |
| reminders | id, user_id, title, calendar_type, solar/lunar fields, is_leap_month, recurrence_policy, due_at_utc, status |
| user_devices / notifications | device/token revoked_at, reminder_id, sent_at, status, dedup_key |
| content_articles | id, slug, body, category, source refs, draft/published version |
| audit_logs | actor_id, action, entity type/id, timestamp |

Auth/access control, ownership, consent/retention, index reminder due/status, idempotency cần ADR và test riêng. Redis/queue chỉ khi có task thực tế. Native mobile tương lai dùng cùng Next.js API versioned, không duplicate thuật toán.

## 8. Non-functional requirements (NFR)

| ID | Mục tiêu đề xuất | Cách đo / điều kiện |
|---|---|---|
| NFR-01 Correctness | 100% fixture lịch đã xác minh pass | Test engine CI, không có lỗi mở mức blocker |
| NFR-02 Performance | Lighthouse Performance >= 95 (mục tiêu) | Production build, profile thiết bị/mạng được ghi; điểm biến động |
| NFR-03 SEO | Lighthouse SEO >= 95 (mục tiêu), HTML có nội dung chính | Audit production và crawler simulation |
| NFR-04 Core Web Vitals | LCP <= 2.5s, INP <= 200ms, CLS <= 0.1 | Mục tiêu p75 field data khi đủ mẫu; đo lab sớm |
| NFR-05 Server | TTFB <= 200ms cho response cache hit trong môi trường gần edge (mục tiêu) | Đo theo warm/cold, region, p95; không cam kết mọi mạng |
| NFR-06 Accessibility | Hướng tới WCAG 2.2 AA | Automated scan + keyboard/manual screen reader review |
| NFR-07 Responsive | Không overflow ngang ở 360–1440+ CSS px; touch target mục tiêu 44px | Test viewport 360/390/768/1024/1440, zoom |
| NFR-08 Test coverage | Engine >= 95% line/branch (đề xuất), ưu tiên edge cases | CI report, không tối ưu con số bằng test vô nghĩa |
| NFR-09 Availability | Mục tiêu 99.9% khi release ổn định | Đo uptime khi có monitoring; chưa SLA thương mại |
| NFR-10 Security | Không secret trong client; validate input; review dependency | CI + checklist review |
| NFR-11 Maintainability | Engine không phụ thuộc framework; code typed, docs đầy đủ | Import boundary checks, lint, ADR |
| NFR-12 Privacy | MVP không bắt buộc account, không thu PII ngoài mục đích cần thiết | Review analytics, consent khi áp dụng |
| NFR-13 Internationalization | Tiếng Việt chuẩn; locale có thể mở rộng sau | Test format ngày, dấu tiếng Việt, font |
| NFR-14 Compatibility | Mainstream desktop/mobile browsers hỗ trợ bởi phiên bản framework chọn | Ma trận browser được xác nhận trước release |

NFR là mục tiêu thiết kế và quality gate đề xuất, không phải hiệu năng đã đo.

## 9. Bảo mật, quyền riêng tư và vận hành

- Validate mọi route/date/month/year/query trong server services/Route Handlers (client chỉ kiểm tra UX), reject malformed inputs và phạm vi ngoài hỗ trợ; giới hạn độ dài request liên quan.
- Escape content khi render, sanitize nội dung Markdown/HTML do CMS nếu thêm; CSP phù hợp, security headers, HTTPS. Không lộ stack trace production.
- Không cho phép URL/query kích hoạt fetch tùy ý hoặc generate vô hạn; rate limiting/CDN nếu cần chống abusive traffic.
- Token/secret chỉ trên server; DB credentials và server secrets không đưa vào NEXT_PUBLIC. Reverse proxy same-origin; CORS allowlist nếu tách domain, rate limit Route Handlers/gateway, timeout/retry có giới hạn và correlation ID. Không commit .env. .env.example chỉ chứa tên biến và giá trị mẫu không nhạy cảm.
- Review dependency/license và vulnerability; lockfile; không thêm package nặng chỉ cho thao tác đơn giản.
- Không có account ở MVP; hạn chế analytics, tránh logging input cá nhân; viết chính sách minh bạch và kiểm tra yêu cầu pháp lý tại thời điểm deploy.
- Stage/prod tách domain/config, staging noindex; rollback theo artifact version.
- Logging: route template, request ID, latency, status, rule version, error code; hạn chế URL query nếu chứa dữ liệu cá nhân trong phase sau.
- Monitor lỗi 5xx, latency, Core Web Vitals, uptime, render failures; review bất thường tăng đột biến.
- Nếu app public có quảng cáo sau này, không chặn chức năng xem ngày, không chèn quảng cáo gây CLS, đánh giá privacy/consent.

### 9.1 Deployment flow đề xuất

```mermaid
flowchart LR
  PR["PR / Review"] --> CI["Lint + typecheck + unit + e2e + build"]
  CI -->|Pass| STG["Staging preview"]
  STG --> QA["QA: lịch, UI, SEO, performance"]
  QA -->|Approved| PROD["Deploy production artifact"]
  PROD --> OBS["Monitor / smoke test"]
  OBS -->|Issue| RB["Rollback artifact + rules"]
```

- Environments: local → CI → staging → production.
- PR bắt buộc test pass; review cả logic lịch và UI với dữ liệu thật.
- Có README hướng dẫn cài dependency, chạy dev/test/build; chọn runtime/host cụ thể sau ADR.
- Production deploy một ứng dụng Next.js, kiểm tra contract version, smoke test và rollback app; MySQL cần backup/restore, migration compatibility, active rule version rollback. Không deploy công khai/tạo tài nguyên tính phí khi chưa duyệt.

---

# PHẦN C. UI/UX DESIGN

## 10. Định hướng thiết kế

### 10.1 Design concept — “Một trang lịch Việt hiện đại”

- Bản sắc Việt: cảm hứng giấy lịch, sắc đỏ son, nền kem ấm, nhấn vàng đồng có tiết chế. Không sao chép logo, màu bố cục đặc trưng hay các hình minh họa có bản quyền của ứng dụng khác.
- Hiện đại: typography rõ, hierarchy mạnh, khoảng trắng thoáng, phân nhóm hợp lý.
- Ưu tiên nội dung chính: ngày dương và âm lịch, không để banner, wallpaper hoặc các bài viết làm che lịch.
- Trang chủ và lịch ngày cho cảm giác tờ lịch truyền thống; lịch tháng/năm thiên về utility và dễ scan.
- Giao diện mobile browser phải là trải nghiệm hoàn chỉnh, không chỉ thu nhỏ desktop.
- Các mục văn hóa phải có phân biệt về vai trò: thông tin lịch có thể kiểm chứng là chính, thông tin dân gian ở nhóm riêng kèm nhãn tham khảo.
- Dark Mode có thể thiết kế token từ đầu nhưng P1; MVP ưu tiên Light Mode được polish đầy đủ.

### 10.2 Information architecture / Sitemap

```text
Lịch Việt
├── Hôm nay (/)
├── Lịch ngày (/lich-ngay/:date)
├── Lịch tháng (/lich-thang/:year/:month)
├── Lịch năm (/lich-nam/:year)
├── Đổi ngày (/doi-ngay-am-duong)
├── Ngày lễ (/ngay-le, /ngay-le/:year)
├── Giới thiệu & phương pháp
├── Chính sách
└── [Sau MVP] Tiện ích
    ├── Xem ngày tốt
    ├── Đếm ngược
    ├── Văn khấn
    ├── Phong tục & văn hóa
    ├── Nhắc lịch
    └── Tài khoản / cài đặt
```

Header desktop: logo/tên Lịch Việt → Hôm nay | Lịch tháng | Lịch năm | Đổi ngày | Ngày lễ. Lịch ngày cụ thể truy cập từ Hôm nay/lưới; có thể thêm mục “Lịch ngày” nếu test navigation chứng minh cần. Header mobile: tên sản phẩm, Hôm nay/chọn ngày nhanh, menu accessible. Menu chính chỉ chức năng đã hoạt động. Footer: giới thiệu, phương pháp tính lịch, nguồn, liên hệ, chính sách, copyright của chính sản phẩm.

### 10.3 User flows

```mermaid
flowchart TD
  A["Vào trang chủ / từ Google"] --> B["Xem ngày hôm nay hoặc ngày cụ thể"]
  B --> C["Chuyển trước/sau, chọn ngày"]
  C --> D["Lịch ngày và thông tin âm dương"]
  B --> M["Lịch tháng"]
  M --> M1["Đổi tháng/năm"]
  M1 --> M2["Chọn ô ngày"]
  M2 --> D
  B --> Y["Lịch năm"]
  Y --> M
  B --> X["Đổi ngày âm dương"]
  X --> X1["Chọn chiều, nhập ngày, tháng nhuận nếu cần"]
  X1 --> X2{"Hợp lệ?"}
  X2 -->|Không| X1
  X2 -->|Có| X3["Kết quả"]
  X3 --> D
  B --> H["Ngày lễ"]
  H --> D
```

| Flow ID | Kịch bản | Kết quả mong đợi |
|---|---|---|
| UX-F01 | Vào web hôm nay | Thấy ngày dương + âm ngay ở vùng nhìn đầu tiên |
| UX-F02 | Từ Google tra ngày cụ thể | Vào đúng ngày, hiểu dữ liệu, chia sẻ URL |
| UX-F03 | Xem ngày bất kỳ trong tháng | Đổi tháng → chọn ngày → xem preview → chi tiết |
| UX-F04 | Xem tổng quan năm | Chọn năm → chọn tháng → mở tháng |
| UX-F05 | Đổi ngày dương sang âm | Nhập ngày hợp lệ → xem kết quả → mở lịch ngày |
| UX-F06 | Đổi ngày âm tháng nhuận | Chọn tháng đúng loại → kết quả, không mơ hồ |
| UX-F07 | Tìm ngày lễ | Chọn năm/lọc loại → mở ngày cụ thể |
| UX-F08 | Bấm ngày ngoài phạm vi | Có hướng dẫn và cách quay lại, không hiển thị sai |

## 11. Design system

**Đây là một concept đề xuất để AI UI/UX tạo mockup và prototype.** Palette, tên thương hiệu và font cần review; mọi trạng thái text phải kiểm tra contrast thực tế.

### 11.1 Color tokens

| Token | Light mode đề xuất | Vai trò |
|---|---|---|
| color-bg | #F8F5EF | Nền kem nhạt |
| color-surface | #FFFFFF | Card, panel |
| color-surface-muted | #F4EFE7 | Nhóm nội dung phụ |
| color-text | #232522 | Text chính |
| color-text-secondary | #5F625B | Text phụ |
| color-border | #E1DBD0 | Border, divider |
| color-primary | #A52B33 | Đỏ son, CTA |
| color-primary-hover | #84232A | Hover CTA |
| color-on-primary | #FFFFFF | Chữ trên nền primary |
| color-primary-soft | #F9E9E8 | Nền selected/highlight |
| color-accent | #A77C3A | Vàng đồng nhấn nhẹ, không dùng chữ nhỏ nếu contrast không đủ |
| color-success | #24664C | Thành công / trạng thái đã kiểm |
| color-danger | #B42318 | Lỗi form |
| color-focus | #1268B3 | Focus ring dễ nhận biết |
| color-today | #A52B33 | Vòng hôm nay |
| color-weekend | #8A3438 | Chủ nhật/đặc biệt |

- Màu holiday không là dấu hiệu duy nhất; thêm label/dot có accessible name, chú giải.
- Hôm nay dùng vòng viền + nhãn “Hôm nay”, selected dùng nền/tương phản khác; không trộn hai trạng thái.
- Accent vàng đồng chỉ làm điểm nhấn trang trí/heading lớn đủ contrast.
- Dark Mode dự kiến: nền than ấm, surface tông tối, đỏ sáng tương phản, chữ trắng ngà; tạo token tương ứng rồi audit, không chỉ invert màu.
- Không dùng gradient/hình nền làm giảm tương phản chữ.

### 11.2 Typography

- Font đề xuất: Be Vietnam Pro (hoặc font hệ thống/họ sans hỗ trợ đầy đủ dấu tiếng Việt; kiểm tra license và self-host nếu phù hợp).
- Display ngày: 72–96px desktop; 56–72px mobile; weight 700–800; dùng tabular numbers nếu font có.
- H1: 28–36px desktop; 24–28px mobile.
- H2: 22–24px; H3: 18–20px.
- Body: 16px, line-height khoảng 1.5–1.65.
- Label: 14px; caption: 12–14px có tương phản; tránh dùng caption cho ngày âm ở ô lịch nếu khó đọc.
- Calendar cell desktop: số dương 18–22px, số âm 12–14px; mobile khoảng 16–18px và 12–13px tùy viewport.
- Nội dung dài: độ rộng đọc 65–75 ký tự/dòng là mục tiêu, không trải text hết màn hình.

### 11.3 Spacing, layout và elevation

| Token / breakpoint | Đề xuất |
|---|---|
| Spacing scale | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px |
| Radius | 8px (input), 12px (card), 16px (hero) |
| Border | 1px subtle, focus 2px rõ |
| Shadow | Nhẹ: card nổi khi cần; tránh mọi box đều đổ bóng |
| Container desktop | max-width 1200–1280px, padding 24–32px |
| 360–639px | Mobile một cột, padding 12–16px; lịch lưới 7 cột |
| 640–767px | Mobile lớn / small tablet |
| 768–1023px | Tablet, 1 hoặc 2 cột tùy screen |
| >=1024px | Desktop 2 cột chính/phụ, header ngang |
| >=1440px | Giữ max-width, không kéo card quá rộng |

Lịch tháng cần ưu tiên 7 cột luôn đọc được. Ở viewport hẹp, giảm padding ô và ẩn mô tả dài, giữ ngày dương, ngày âm, chỉ báo lễ. Không tạo scroll ngang toàn trang. Year view từ 1 cột đến 3/4 cột theo kích thước; chọn 2 cột mobile chỉ nếu số dễ đọc và touch targets hợp lý.

### 11.4 Component inventory

| Component | Variant / trạng thái | Ghi chú |
|---|---|---|
| AppHeader / MobileMenu | default, open, active-link | Sticky nếu không chiếm quá nhiều diện tích |
| PageHeader | title, subtitle thực sự cần, breadcrumb | Không lặp tiêu đề điều hướng |
| DateNavigator | prev, next, today, date picker, loading, disabled | Label cho icon-only buttons |
| DayHero | today, selected day, holiday, unavailable | Ngày dương lớn, âm rõ, không cần trang trí nhiều |
| CalendarGrid | month, compact-year | Keyboard roving focus hoặc liên kết phù hợp |
| CalendarCell | default, outside-month, today, selected, holiday, disabled | Style states có thể kết hợp, aria-label đầy đủ |
| MonthPicker / YearPicker | closed, open, selected, invalid | Touch + keyboard |
| DayDetailPanel | selected date, events, empty holiday | Thay đổi theo ngày chọn |
| InfoCard | can-chi, solar term, culture | Phân loại dữ liệu và nguồn |
| HourTable | good, other, unavailable | Text label, không chỉ icon/màu |
| HolidayList / HolidayItem | grouped, filter, empty | Dùng semantic list, link ngày |
| ConverterForm | 2 chiều, month-leap selection, valid, invalid | Input label thật, không placeholder-only |
| ConverterResult | success, warning, unavailable | Copy, xem lịch ngày |
| StatusBanner | info, error, warning | Role phù hợp, không alert cho mọi text |
| Skeleton | loading | Giữ kích thước chính, tránh layout shift |
| EmptyState | no events/holidays | Ngắn, rõ, không “lỗi” nếu không có sự kiện |
| ErrorState / NotFound | recoverable, invalid route | Hôm nay / quay lại / thử lại khi phù hợp |
| SourceNote | methodology, traditional disclaimer | Có link nguồn/phương pháp thật |
| Footer | default | Thông tin nguồn, about, policy |

### 11.5 Interaction và accessibility

- Nút dùng action, link dùng navigation; không dùng div click-only.
- Focus visible, tab order theo đọc tự nhiên; modal/menu có focus trap, close Escape, trả focus về trigger.
- Các nút trước/sau có accessible name “Ngày trước”, “Ngày sau”; không chỉ biểu tượng mũi tên.
- Lưới lịch: chọn pattern semantic (table+links/buttons hoặc ARIA grid) phù hợp; nếu ARIA grid phải triển khai trọn keyboard movement và screen reader semantics. Test bằng Tab, Enter/Space, và phím mũi tên nếu pattern hỗ trợ.
- aria-current cho link route hiện tại, aria-selected/pressed chỉ theo đúng semantic component, aria-label ô: ngày dương, thứ, ngày âm, tháng nhuận, lễ, hôm nay nếu có.
- Label form bằng label liên kết; error text gắn với input, announce result một cách có kiểm soát.
- Touch target mục tiêu 44×44 CSS px; nếu lưới hẹp, chọn cấu trúc/padding phù hợp và spacing để tránh bấm nhầm; không ép font quá nhỏ.
- Tôn trọng prefers-reduced-motion; animation chuyển ngày nhẹ, không cần parallax/animation dài.
- 200% zoom không mất chức năng; test contrast và keyboard navigation.
- Copy link có thông báo ngắn “Đã sao chép” chỉ khi clipboard thành công.

## 12. Đặc tả layout từng màn hình

### SCR-01 — Trang chủ “Hôm nay” (/)

**Mục tiêu:** Người dùng thấy thông tin quan trọng ngay, dễ xem chi tiết ngày và tra cứu tháng.

**Desktop (wireframe low-fidelity, không phải thiết kế đồ họa cuối):**

```text
┌──────────────────────────────────────────────────────────────────────┐
│ LỊCH VIỆT    Hôm nay   Lịch tháng   Lịch năm   Đổi ngày   Ngày lễ   │
├──────────────────────────────────────────────────────────────────────┤
│ Hôm nay                      [Chọn ngày] [Hôm nay]                 │
│ ┌──────────────────────────────┐ ┌─────────────────────────────────┐ │
│ │ [‹] THÁNG …, NĂM …      [›] │ │ [‹] Tháng …, Năm …        [›] │ │
│ │                              │ │  T2  T3  T4  T5  T6  T7  CN  │ │
│ │          NGÀY LỚN            │ │  ┌─┬─┬─┬─┬─┬─┬─┐           │ │
│ │             THỨ             │ │  │ │ │ │ │ │ │ │           │ │
│ │       Ngày ... âm lịch       │ │  └─┴─┴─┴─┴─┴─┴─┘           │ │
│ │       Can Chi (nếu có)       │ │  [Chú giải]                   │ │
│ │ [Xem chi tiết ngày]          │ │  [Xem lịch tháng]             │ │
│ └──────────────────────────────┘ └─────────────────────────────────┘ │
│ ┌──────────────────────────────┐ ┌─────────────────────────────────┐ │
│ │ Thông tin ngày / Tiết khí    │ │ Ngày lễ / Sự kiện sắp tới       │ │
│ │ Giờ tốt (tham khảo)          │ │ Link tới từng ngày              │ │
│ └──────────────────────────────┘ └─────────────────────────────────┘ │
│ Nguồn và phương pháp · Nội dung dân gian chỉ mang tính tham khảo     │
├──────────────────────────────────────────────────────────────────────┤
│ Footer: Giới thiệu · Nguồn · Chính sách · Liên hệ                   │
└──────────────────────────────────────────────────────────────────────┘
```

**Mobile browser:**

```text
┌──────────────────────────┐
│ LỊCH VIỆT      [☰ Menu] │
├──────────────────────────┤
│ Hôm nay      [Chọn ngày]│
│ ┌──────────────────────┐ │
│ │ [‹] Tháng …, năm …[›]│ │
│ │       NGÀY LỚN       │ │
│ │          THỨ          │ │
│ │    Ngày ... âm lịch   │ │
│ │ [Xem chi tiết ngày]   │ │
│ └──────────────────────┘ │
│ Thông tin ngày            │
│ [Can Chi] [Tiết khí]      │
│ Lịch tháng [‹] [›]        │
│ T2 T3 T4 T5 T6 T7 CN     │
│ [ 7 cột, ngày âm nhỏ ]   │
│ [Xem lịch tháng]          │
│ Ngày lễ và sự kiện        │
│ Nguồn / Footer            │
└──────────────────────────┘
```

- Desktop ưu tiên 2 cột, ngày chính khoảng 45–50%; lưới tháng khoảng 50–55%. Mobile giữ hero trước, các nhóm sau.
- Không dùng dữ liệu ngày cụ thể giả trong wireframe. Prototype được phép dùng fixture minh họa có nhãn, nhưng production render dữ liệu engine.
- Trang chủ chuyển ngày trước/sau đi đến route ngày tương ứng; nút chọn ngày validate/chuyển URL. Lưới tháng ở home có thể xem tháng khác mà không thay đổi hero, nhưng cần label rõ tháng đang xem và CTA mở tháng.

### SCR-02 — Lịch ngày (/lich-ngay/YYYY-MM-DD)

**Top:** breadcrumb nếu cần, title “Lịch ngày …”, DateNavigator.
**Main:** hero ngày dương/âm; badge lễ nếu có; nút sao chép link.
**Details:** nhóm Can Chi, tiết khí, thông tin ngày có nguồn.
**Culture:** bảng giờ hoàng đạo/hắc đạo đã xác minh, việc nên làm/kiêng kỵ nếu bộ dữ liệu đã duyệt.
**Related:** link lịch tháng cùng tháng, ngày trước/sau, ngày lễ liên quan.

```text
[Header]
Lịch ngày …                             [Chọn ngày] [Hôm nay]
[‹ Ngày trước]             ngày cụ thể              [Ngày sau ›]
┌───────────────────────────┐ ┌────────────────────────────────┐
│ Ngày dương lớn + Thứ       │ │ Thông tin lịch                 │
│ Ngày âm + tháng nhuận      │ │ Can Chi năm / tháng / ngày     │
│ Lễ/sự kiện (nếu có)       │ │ Tiết khí + ghi chú phương pháp │
│ [Sao chép liên kết]        │ │ [Xem lịch tháng]                │
└───────────────────────────┘ └────────────────────────────────┘
[Giờ tốt — tham khảo: khoảng giờ / nhãn / loại]
[Thông tin dân gian khác nếu có nguồn]
[Nguồn và giải thích]
[Footer]
```

Mobile stack: date controls → hero → core details → culture → related. Giữ ngày âm trong hero dù không có dữ liệu dân gian. Nếu không có lễ: “Không có ngày lễ trong danh sách đã công bố.” Không cần card rỗng chiếm diện tích lớn.

### SCR-03 — Lịch tháng (/lich-thang/YYYY/MM)

```text
[Header]
Lịch tháng …                         [Tháng/Năm ▼] [Hôm nay]
┌─────────────────────────────────────────┐ ┌──────────────────────┐
│ [‹]          Tháng …, Năm …         [›]│ │ Ngày đang chọn         │
│ T2    T3    T4    T5    T6    T7    CN  │ │ Ngày dương / âm        │
│ ┌────┬────┬────┬────┬────┬────┬────┐     │ │ Can Chi (nếu có)       │
│ │Số  │Số  │Số  │Số  │Số  │Số  │Số  │     │ │ Ngày lễ / sự kiện      │
│ │âm  │âm  │âm  │âm  │âm  │âm  │âm  │     │ │ [Chi tiết ngày]        │
│ ├────┼────┼────┼────┼────┼────┼────┤     │ └──────────────────────┘
│ │                  …                 │     │
│ └────────────────────────────────────┘     │
│ [Hôm nay] [Đang chọn] [Ngày lễ]            │
└─────────────────────────────────────────┘
[Sự kiện trong tháng]
[Footer]
```

- Desktop lưới ~70%, panel ~30% hoặc 8/4 columns.
- Mobile lưới full width; panel dưới lưới, cuộn tới panel chỉ khi cần và không giật focus.
- Mỗi ô có ngày dương, ngày âm, dấu lễ, label tháng nhuận ở ngày đầu tháng hoặc chỉ báo đủ rõ.
- Ô tháng bên ngoài subdued, vẫn bấm được nếu trong range.
- Mặc định ngày chọn: hôm nay nếu tháng hiện tại, ngày 1 (hoặc query day hợp lệ) nếu tháng khác.
- Khi đổi tháng có thể giữ day-of-month nếu hợp lệ, nhưng phải chốt quy tắc rõ; **đề xuất** đặt về ngày 1, trừ về Hôm nay. Điều hướng/lựa chọn ô tháng lân cận theo FR-03.
- Không dùng tooltip là cách duy nhất đọc tên ngày lễ trên mobile.

### SCR-04 — Lịch năm (/lich-nam/YYYY)

```text
[Header]
Lịch năm [YYYY]                    [‹] [Chọn năm ▼] [›] [Năm nay]
┌────────────┬────────────┬────────────┐
│ Tháng 1    │ Tháng 2    │ Tháng 3    │
│ Mini grid  │ Mini grid  │ Mini grid  │
├────────────┼────────────┼────────────┤
│ Tháng 4    │ Tháng 5    │ Tháng 6    │
├────────────┼────────────┼────────────┤
│ Tháng 7    │ Tháng 8    │ Tháng 9    │
├────────────┼────────────┼────────────┤
│ Tháng 10   │ Tháng 11   │ Tháng 12   │
└────────────┴────────────┴────────────┘
[Các ngày lễ chính trong năm]                           [Xem ngày lễ]
[Footer]
```

- Desktop 3 cột mặc định, 4 cột nếu đủ chiều rộng.
- Mini grid ưu tiên số dương + marker lễ/hôm nay. Không cần ngày âm từng ô nếu font quá nhỏ; người dùng vào tháng để xem âm dương.
- CTA heading tháng là link rõ ràng. Nếu dùng các ngày trong mini grid chỉ để hiển thị, không thêm 365 button/tab stop vô ích.
- Mobile 1 cột ở 360px hoặc 2 cột khi đủ đọc và chọn tháng dễ dàng.

### SCR-05 — Đổi ngày âm dương (/doi-ngay-am-duong)

```text
[Header]
Đổi ngày âm dương
┌─────────────────────────────────────────────────┐
│ [Dương → Âm]             [Âm → Dương]           │
│ Ngày [ DD ▼ ]   Tháng [ MM ▼ ]   Năm [ YYYY ]  │
│ [Tháng thường / Tháng nhuận — khi có lựa chọn]   │
│ [Validation message tại trường nếu lỗi]          │
│ [Đổi ngày]                    [Đặt lại]          │
├─────────────────────────────────────────────────┤
│ Kết quả                                         │
│ Ngày dương: …                                   │
│ Ngày âm: … (tháng nhuận nếu có)                  │
│ Thứ / thông tin liên quan                       │
│ [Xem lịch ngày] [Sao chép]                       │
└─────────────────────────────────────────────────┘
[Giải thích ngắn về cách đổi ngày và phạm vi hỗ trợ]
[Footer]
```

- Dữ liệu date input hiển thị theo quy ước tiếng Việt, có label “Ngày”, “Tháng”, “Năm”; không phụ thuộc picker trình duyệt nếu không hỗ trợ tốt.
- Tháng âm regular/leap được phân biệt rõ: “Tháng 6” và “Tháng 6 nhuận” nếu cả hai có thật.
- Năm/tháng thay đổi cập nhật month options và valid days; nếu giá trị cũ không còn hợp lệ, xóa/đánh dấu rõ thay vì âm thầm đổi ngày.
- Nút submit rõ ràng, hỗ trợ Enter. Kết quả announce không làm người dùng screen reader mất vị trí.
- Copy kết quả dùng chuỗi tiếng Việt, hiển thị đúng tháng nhuận.
- Error: “Ngày này không tồn tại”, “Năm ngoài phạm vi hỗ trợ …”, “Năm này không có tháng nhuận đã chọn”; không show message kỹ thuật.

### SCR-06 — Ngày lễ (/ngay-le/YYYY)

```text
[Header]
Ngày lễ và sự kiện năm …                    [Chọn năm]
[ Tất cả | Ngày lễ | Kỷ niệm | Truyền thống ]
┌─────────────────────────────────────────────────┐
│ Tháng …                                         │
│ [Ngày]  Tên sự kiện · nhóm    Ngày âm/dương    › │
│ [Ngày]  Tên sự kiện · nhóm    Ngày âm/dương    › │
│ Tháng …                                         │
│ [Ngày]  Tên sự kiện · nhóm    Ngày âm/dương    › │
└─────────────────────────────────────────────────┘
Ghi chú: ngày kỷ niệm/ngày truyền thống không đồng nghĩa lịch nghỉ.
[Nguồn dữ liệu / cập nhật] [Footer]
```

- Filter lấy từ type có thật, không tự đoán danh mục.
- Năm hiện tại có thể đánh dấu sự kiện sắp tới; sự kiện quá khứ không cần dim đến mức khó đọc.
- Nếu chưa có lịch nghỉ chính thức năm cụ thể, không hiển thị thông tin “nghỉ X ngày” giả.
- Không có sự kiện trong filter: empty state + nút “Xóa bộ lọc”.

### SCR-07 — Error/Not Found/Methodology

- 404 invalid date/route: giải thích ngắn, nút Hôm nay, Lịch tháng, Đổi ngày.
- Out-of-range: ghi rõ năm hỗ trợ thực tế, có date picker trong range.
- Engine/server lỗi: trạng thái không thể tải dữ liệu, retry hoặc về trang chủ; log error code; không hiển thị giá trị giả.
- Trang Giới thiệu/Phương pháp: thuật toán/quy ước, supported range, phiên bản cập nhật, nguồn, giới hạn, cách báo lỗi dữ liệu.
- Footer policy: mô tả thông tin cá nhân và dữ liệu, liên hệ/feedback khi đã xác định kênh.

### SCR-08+ — Màn hình giai đoạn sau

Chỉ wireframe ở mức concept nếu cần định hướng:

- Xem ngày tốt: chọn mục đích, khoảng ngày, bộ quy tắc; kết quả list và giải thích từng trường; disclaimer.
- Đếm ngược: mốc đã xác minh, thời điểm theo giờ Việt Nam, ngày mục tiêu.
- Văn khấn: browse category và detail đọc dễ, nguồn/biên soạn.
- Phong tục: article listing và detail có provenance.
- Cài đặt/reminder: không đặt placeholder trong navigation MVP.

## 13. State matrix chung và microcopy

| State | Hiển thị | Hành vi |
|---|---|---|
| Initial load | Nội dung lõi SSR, nếu cần skeleton đúng kích thước | Không chờ lần lượt từng request |
| Client navigating | Điều hướng vẫn dùng được; loading indicator nhẹ nếu chậm | Không block toàn màn hình không cần thiết |
| Valid result | Ngày âm/dương, thông tin liên quan, CTA rõ | Link URL canonical |
| No holiday | “Không có ngày lễ trong danh sách.” | Không gọi là lỗi |
| Missing culture rules | Ẩn phần chưa duyệt hoặc “Thông tin này đang được xác minh.” | Không mất dữ liệu lõi |
| Invalid input | Lỗi tại trường; giữ dữ liệu người dùng đã nhập | Không tự sửa giá trị |
| Out of range | Phạm vi hỗ trợ và cách chọn lại | Disable next/prev ở biên |
| SSR/engine failure | “Chưa thể tải dữ liệu lịch. Vui lòng thử lại.” | Retry, log; không giả output |
| Copy success | “Đã sao chép.” | Chỉ sau clipboard thành công |
| Copy failure | “Không thể sao chép tự động. Bạn có thể sao chép liên kết.” | Hiển thị link/text chọn được |
| Mobile menu open | Menu mục thật; nút đóng rõ | Focus/scroll được kiểm soát |

### Quy tắc copywriting

- Tiếng Việt tự nhiên, dấu đầy đủ, nhất quán “Âm lịch”, “Dương lịch”, “Tháng nhuận”, “Hôm nay”.
- Thiết kế không lặp lại title, subtitle, card label nếu cùng ý.
- Không thêm badge “Thông minh”, số trang trí, slogan dài hoặc text marketing gây nhiễu.
- Không tự sinh danh ngôn, văn khấn hay tên ngày tốt làm dữ liệu chính thức.
- Dữ liệu ví dụ phải ghi “Minh họa” trong prototype nếu chưa lấy từ engine đã xác minh; không ghi “chính xác 100%” khi chưa kiểm chứng.

## 14. Yêu cầu đầu ra UI/UX trước khi code

1. Sitemap, user journeys UX-F01–F08.
2. Low-fidelity wireframe cho SCR-01 đến SCR-07.
3. High-fidelity mockup cho desktop (1440px) và mobile web (390px), tablet kiểm tra tối thiểu 768px.
4. Design tokens, component inventory + variants, input/error/empty/loading/selected/today/holiday states.
5. Clickable prototype hành trình hôm nay → tháng → chi tiết ngày; đổi ngày hai chiều; năm → tháng; ngày lễ → ngày.
6. Chứng minh các mốc 360px, 390px, 768px, 1024px, 1440px không overflow/clipping; test chữ tiếng Việt.
7. UI review: hierarchy, readability, typography, contrast, keyboard, touch, performance, không có chức năng giả.
8. Annotation trong mockup về nguồn dữ liệu (engine/content), quy tắc URL, breakpoint, data unavailable state.
9. Danh sách asset, license, nguồn sử dụng; ưu tiên self-created hoặc có quyền, chỉ trang trí khi có ích.

**Definition of Done — Design:** Người dùng review và duyệt layout, màu, font, flow, trạng thái và phạm vi. Mọi thiết kế ambiguity có decision record. Approved mockup/version lưu được để developer và AI dùng làm reference; tài liệu này là design specification, không phải file Figma hoàn chỉnh.

---

# PHẦN D. QUALITY ASSURANCE, RELEASE & ROADMAP

## 15. Test strategy

### 15.1 Calendar Engine (unit + property + verified fixtures)

| Test group | Trường hợp cần có |
|---|---|
| Gregorian valid/invalid | 28/29/2; 30/31; ngày 0, ngày âm; tháng 0/13; fractional, NaN, range boundary |
| Gregorian weekday | Ngày đã xác minh, chuyển tuần, cuối năm |
| Lunar conversion | Cả hai chiều; đầu/cuối tháng âm; giao năm; ngày 29/30; case tháng nhuận |
| Month leap | Tháng thường và cùng số tháng nhuận cho kết quả khác; không chọn tháng nhuận sai |
| Boundary | Min/max solar year, lunar year giao biên, next/prev ngoài range |
| Round-trip | Dương → âm → dương, âm hợp lệ → dương → âm |
| Injected clock | Ngày hôm nay trước/sau 00:00 giờ Việt Nam, server/browser timezone khác |
| Can Chi | Fixture theo quy ước năm/tháng/ngày đã duyệt; boundary riêng |
| Solar terms | Mốc chuyển tiết khí, thời điểm và ngày dân dụng; đối chiếu nguồn |
| Hours | Quy tắc 12 giờ, giờ Tý qua nửa đêm, range không overlap/sai |
| Holidays | Ngày cố định dương, ngày âm, tháng nhuận, cùng ngày nhiều event, official override |
| Grid | Tuần bắt đầu T2, mọi offset, tháng 28–31, ô liền kề, disabled out-of-range |
| Provenance | Rules version đúng, source reference tồn tại, draft rules không render |

- Test fixture phải được kiểm chứng độc lập và có nguồn. Không tự bịa ngày âm cho ví dụ test; bộ test golden cần review.
- Với phạm vi hữu hạn, có thể chạy property test toàn bộ ngày được hỗ trợ nếu chi phí phù hợp. Test round-trip, monotonic progression và invariants; không thay thế fixture độc lập.
- Coverage threshold đề xuất engine >= 95% line và branch; set gate sau baseline; tập trung lỗi nghiệp vụ, không tối ưu coverage giả.
- Mọi bug lịch cần bổ sung regression test và xác định rule/version affected.

### 15.2 Integration & E2E test cases

| ID | Kịch bản | Expected |
|---|---|---|
| TC-001 | Mở / ở timezone Việt Nam và timezone thiết bị khác | Ngày “Hôm nay” cùng theo Việt Nam |
| TC-002 | Mở deep link một ngày hợp lệ đã verify | URL, title, HTML, âm/dương khớp fixture |
| TC-003 | Path ngày sai hoặc vượt range | 404 hoặc validation rõ, không normalize |
| TC-004 | Next/prev qua cuối tháng, năm | Ngày chính xác và URL thay đổi |
| TC-005 | Ngày chọn khác hôm nay trong lưới | Style hai trạng thái phân biệt, panel đúng |
| TC-006 | Tháng trước/sau, picker, ô liền kề | Calendar grid + route + preview đồng bộ |
| TC-007 | Lịch năm nhuận hoặc thường | Đủ 12 tháng, 29/2 chỉ năm có ngày đó |
| TC-008 | Converter dương → âm với fixture | Kết quả đúng và link tới lịch ngày |
| TC-009 | Converter âm → dương cho tháng thường và nhuận | Kết quả đúng, lựa chọn rõ |
| TC-010 | Converter invalid day/leap/range | Lỗi đúng trường, không hiển thị kết quả sai |
| TC-011 | Ngày lễ âm/dương hai năm khác nhau | Ngày khớp fixture, grouping/category đúng |
| TC-012 | Culture data unavailable | Lõi lịch hoạt động; không hiển thị giả |
| TC-013 | Back/forward/reload | URL và selected state phục hồi theo contract |
| TC-014 | Keyboard-only flow | Điều hướng, chọn ngày, submit form, focus đúng |
| TC-015 | Mobile 360/390 px | Calendar 7 cột đọc được, không overflow, menu usable |
| TC-016 | Tablet/desktop | Bố cục cân đối, panel không overlap/clipping |
| TC-017 | SSR HTML không JS | Nội dung lịch chính có mặt, link điều hướng cơ bản hoạt động |
| TC-018 | Legacy/noncanonical valid route | Redirect/normalization theo contract |
| TC-019 | URL sitemap/metadata | Canonical đúng, lỗi không index, không URLs rỗng |
| TC-020 | Simulate engine error | UI error an toàn, log, không lộ stack/giả data |
| TC-021 | Qua nửa đêm giờ Việt Nam với cache | Home chuyển hôm nay; fixed date không đổi |
| TC-022 | Theme/zoom/contrast/reduced motion | Theo phạm vi đã duyệt, không mất chức năng |
| TC-023 | Build/deploy staging | Smoke test, không index staging, rollback xác minh |

### 15.3 Quality gates

- ESLint/Prettier/TypeScript typecheck; Vitest domain, service, integration/contract tests; Playwright UI E2E.
- Unit, integration, E2E tests pass; không bỏ qua fixture fail.
- Production FE build + BE startup pass, không lỗi hydrate; kiểm thử server/client timezone, OpenAPI DTO parity, API validation/timeout/429/503, gateway, cache rule version; DB import/migration/rollback.
- Review dữ liệu, license và nguồn; review dependency.
- Accessibility scan + manual keyboard + responsive screenshot review.
- SEO audit: canonical, crawled HTML, metadata, sitemap, robots, 404.
- Performance baseline đo đúng profile (không claim đạt nếu chưa đo).
- Không còn bug blocker/high ảnh hưởng ngày, dữ liệu, security, navigation.
- Release notes, version rule/engine, changelog, rollback procedure.
- Chủ dự án duyệt MVP hoặc đổi scope qua decision record.

## 16. Roadmap và deliverables

### Giai đoạn 0 — Design & Discovery (ưu tiên hiện tại)

| Work item | Deliverable | Gate |
|---|---|---|
| Chốt Product Brief/MVP | Scope, FR/AC, persona, sitemap | Chủ dự án duyệt |
| System Design | Context/module/deployment/sequence, contracts, routing, caching, NFR | Architecture review |
| Calendar data research | Phương pháp, nguồn/license, fixture plan, supported range, ADR | Không code engine production trước khi rõ |
| UI/UX Design | Wireframe/hifi desktop + mobile web, tokens, user flows, states, prototype | Design review |
| QA Plan | Test matrix, quality gates | Review |
| Handoff | Approved docs + ADR + backlog + prompt cho AI | Cho phép bắt đầu dev |

### Giai đoạn 1 — Foundation và Calendar Engine

- Scaffold một app Next.js/TypeScript strict, engine package, pnpm, contracts và CI. MySQL/migrations/import theo schema đã review; không thêm Redis/queue thừa.
- Core date types, validation, Gregorian operations.
- Chọn và triển khai lunar conversion theo ADR; fixture độc lập, month leap, timezone.
- Month/year aggregation, holiday rules; Can Chi, tiết khí, giờ tốt nếu dữ liệu đã duyệt.
- Test TypeScript domain/service, coverage, regression, docs; implement REST endpoint theo OpenAPI và contract test.

**Exit:** Engine đúng các fixture đã xác minh, REST API ổn định để UI dùng; phạm vi thực tế được công bố.

### Giai đoạn 2 — MVP Web

- Tạo typed browser API client và adapter gọi server service trực tiếp từ SSR; app shell/layout/design system; home + day.
- Month + year, route state, responsive.
- Converter hai chiều với validation.
- Holiday listing + methodology + error.
- SEO metadata/canonical/sitemap, accessibility, desktop/mobile browser E2E.

**Exit:** P0 AC pass (trừ thay đổi scope được duyệt), mọi navigation thực, không dữ liệu giả.

### Giai đoạn 3 — Production readiness

- Build/deploy staging, benchmark, accessibility + security review.
- Data audit, test timezone/cache rollover, monitoring và rollback.
- Release website, ghi nhận phản hồi, sửa lỗi dữ liệu bằng regression tests.

### Giai đoạn 4 — P1 features

- Xem ngày tốt, đếm ngược, văn khấn, phong tục, Dark Mode tùy nhu cầu.
- SEO content quality, tối ưu performance theo đo thực tế.
- Chỉ mở chức năng khi dữ liệu/quyền nội dung đã duyệt.

### Giai đoạn 5 — P2/P3 (không nằm trong hiện tại)

- Mở rộng Next.js Route Handlers + DB schema nếu cần user/reminder/admin, sync và notification.
- Native Android/iOS dùng chung REST API của Next.js; không nằm trong mục tiêu release web ban đầu.
- Monetization: quảng cáo không làm giảm UX, premium/không quảng cáo, API lịch nếu có nhu cầu và quyền dữ liệu.
- AI assistant trả lời từ engine và nội dung có provenance; không tự sáng tác ngày lịch.

**Thời gian:** chưa chốt effort/estimate. Một developer có thể chia phase nhỏ theo thời gian rảnh; độ dài phụ thuộc nguồn lịch, scope FR-07, mockup review và kinh nghiệm framework. Không dùng ước tính sơ bộ trước đó làm deadline cam kết.

## 17. Development backlog khởi đầu (sau Design Gate)

| ID | Work item | Depends on | Acceptance |
|---|---|---|---|
| DESIGN-01 | Review và chốt product scope | — | AC, P0/P1, out-of-scope được duyệt |
| DESIGN-02 | Hoàn thiện System Design + ADRs | DESIGN-01 | Architecture, contracts, render/cache strategy |
| DESIGN-03 | Nguồn lịch, license, quy ước và fixture plan | DESIGN-01 | Verified source manifest, range đề xuất |
| DESIGN-04 | UI/UX wireframe và high-fidelity | DESIGN-01 | SCR-01–07, responsive, states |
| DESIGN-05 | Clickable prototype và design review | DESIGN-04 | Flow đạt, quyết định được lưu |
| DESIGN-06 | Test plan + release checklist | DESIGN-02/03/04 | Traceability FR–AC–TC |
| DEV-01 | Scaffold Next.js full-stack, CI, MySQL theo ADR | Design Gate | Lint/test/build Next.js và engine cơ bản |
| DEV-02 | Core date validation + arithmetic | DEV-01, DESIGN-03 | Test edge cases |
| DEV-03 | Lunar engine + authoritative fixtures | DEV-02 | Round-trip + independent fixture pass |
| DEV-04 | TypeScript Calendar aggregates, holiday/culture và Next.js Route Handlers | DEV-03 | OpenAPI, feature/contract tests + rule version |
| DEV-05 | Typed client, layout và design system | DEV-01, DESIGN-05 | API integration, components + accessibility |
| DEV-06 | Home/day route | DEV-04/05 | AC-01/02 |
| DEV-07 | Month/year | DEV-04/05 | AC-03/04 |
| DEV-08 | Converter | DEV-03/05 | AC-05 |
| DEV-09 | Holiday/methodology | DEV-04/05 | AC-06/07 |
| DEV-10 | SEO / cache / 404 / security | DEV-06–09 | NFR, SEO audits |
| DEV-11 | E2E / staging / performance | DEV-10 | Quality gates pass |
| DEV-12 | Production release | DEV-11 | Smoke + rollback + monitoring |

Design tasks là công việc hiện tại. Dev tasks là backlog có điều kiện, không phải lệnh thực hiện ngay.

---

# PHẦN E. AI HANDOFF & DECISION LOG

## 18. Decision log (proposed ADRs)

| ADR | Quyết định đề xuất | Trạng thái |
|---|---|---|
| ADR-001 | Web-first, bỏ native mobile trong phase hiện tại; web responsive | Đã xác định từ yêu cầu người dùng |
| ADR-002 | Dự án là Lịch Vạn Niên, không phải app quản lý lịch meeting/todo | Đã xác định từ yêu cầu người dùng |
| ADR-003 | Next.js full-stack + TypeScript + MySQL; Modular Monolith & Hybrid Render | Đã chốt kiến trúc tại `S15`; pin version thư viện hỗ trợ tại `F01` (`TBD-10`) |
| ADR-004 | Pure TypeScript Calendar Engine; SSR và API dùng chung server service | Đã duyệt tại `S15` |
| ADR-005 | UTC+7 (`Asia/Ho_Chi_Minh`), tuần Thứ Hai, hồi tố `UTC+7` theo quy ước tính toán | Đã duyệt tại `A01` & `S15` |
| ADR-006 | Chọn dải mục tiêu `1901–2100` (Phương án A); chỉ công bố phạm vi đã kiểm chứng | Đã chốt phương án `A` tại `S15`; khóa số liệu sau `C03`–`C05`/`Q01` |
| ADR-007 | Chọn `astronomy-engine` (`4B`) qua `AstronomyProvider` + đối chiếu 3 lớp | Đã duyệt tại `S15`; pin version/license tại `F01`/`C01`, verify `C03`–`C05` |
| ADR-008 | Can Chi Hệ A (`vn-canchi-tet-lunar-v1`), Giờ Tý `H1` (`13` segments); `FR-07` `unavailable` tới khi pass gate | Đã duyệt quy ước tại `S15`; kiểm chứng độc lập tại `C07`–`C09` |
| ADR-009 | Header, light palette đỏ son/kem, font Việt (`Be Vietnam Pro` self-hosted) | Đã duyệt đầy đủ Design System v1.0, `18` mockup & prototype tại `U02` & `U13` |
| ADR-010 | Canonical URL, Hybrid SSR/ISR, `404` Out-of-Range, TTL nửa đêm VN & LKG tối đa `15 phút` | Đã duyệt tại `S15` |
| ADR-011 | Tuần bắt đầu thứ Hai; `selectedDay` reset ngày `1` (trừ `Hôm nay`) & `router.replace ?day=DD` trên `SCR-03` | Đã duyệt tại `A01` & `U13` |
| ADR-012 | Chính sách SEO chọn lọc 6 tầng & `/sitemap.xml` Sitemap Index | Đã duyệt tại `A01`, `A04` & `S15` |
| ADR-013 | Hosting VPS + Docker + Nginx, Docker-first, bảo vệ Staging Edge Auth + `noindex` | Định hướng & Staging đã duyệt (`A04`/`S15`); domain/budget chốt tại `R01`/`R05` |
| ADR-014 | Nguồn BLLĐ 2019 + `HolidayOverride` `chinhphu.vn`, `monthly-observance`, `annotate-swap`, `15–25` mốc văn hóa | Đã duyệt chính sách tại `S15`; chốt danh mục chi tiết tại `F03` |
| ADR-015 | Tên sản phẩm **Lịch Việt**, logo `AST-BRAND-01` & `SITE_URL` env | Đã chốt tên `Lịch Việt` (`A01`) & logo `AST-BRAND-01` (`U02`/`U13`); domain `SITE_URL` chốt tại `R01` |
| ADR-016 | Chính sách phát hành & thiếu dữ liệu `FR-07` (Phương án A + `unavailable` khi thiếu xác minh) | Đã duyệt tại `A04` & `S15` |
| ADR-DB-001 | MySQL 8.x + Prisma cho 7 bảng `DATA-REF`; nguồn JSON `apps/web/data/calendar/`; `lichviet_ro`/`lichviet_migrator` | Đã duyệt Chế độ B (`S08`) & thiết kế vật lý (`S15`); pin version tại `F01` |
| ADR-API-001 | OpenAPI 3.0.3, `/api/v1` same-origin (`P0`), Rate limit 2 tầng, `/healthz` `degraded`/`503` | Đã duyệt tại `S15` |

**Nguyên tắc:** Viết ADR theo mẫu Context → Options → Decision → Consequences → Validation. Không chuyển một đề xuất thành “accepted” chỉ vì AI thấy thuận tiện.

## 19. Câu hỏi cần chốt trước implementation

1. Tên chính thức, domain, logo/nhận diện và audience ưu tiên?
2. Phạm vi năm nào được hỗ trợ? Có cần lịch lịch sử hay chỉ lịch hiện đại?
3. Nguồn/thuật toán âm lịch Việt Nam nào được phép sử dụng và có kết quả đối chiếu độc lập?
4. Can Chi, tiết khí, giờ hoàng đạo dùng quy ước nào; mức độ chi tiết nào P0?
5. Có cần các nội dung “việc nên làm/kiêng kỵ” ngay release đầu không, hay trì hoãn đến khi có nguồn?
6. Có cần UI Dark Mode ngay hay P1?
7. Có giữ tuần từ thứ Hai, màu đỏ son/kem, cấu trúc header như thiết kế không?
8. Scope index SEO: ưu tiên hiện tại/các tháng gần, hay phạm vi rộng nếu có nội dung chất lượng?
9. Deployment dùng managed hosting nào hay VPS, ngân sách và domain thế nào?
10. Kênh feedback, phương án cập nhật ngày lễ và sửa lỗi lịch như thế nào?

Nếu chưa trả lời, AI thực hiện research/design bằng assumptions ghi rõ; không tự chọn nguồn chưa được kiểm chứng hoặc code production không thể đảo ngược.

## 20. Prompt bàn giao cho AI — bước 1 System Design

Dán tài liệu này vào context hoặc đặt trong thư mục docs và yêu cầu AI đọc toàn bộ trước:

```text
Bạn là Senior Software Architect/System Designer của dự án Lịch Việt.
Đọc toàn bộ Master Design Document được cung cấp. Sản phẩm là website
Lịch Vạn Niên Việt Nam, web responsive trước; không làm native mobile,
không biến thành app task/meeting calendar. Hiện tại chỉ làm DESIGN,
chưa scaffold repo, chưa cài dependency, chưa code production.

Hãy:
1. Xác nhận lại mục tiêu, phạm vi P0/P1, out-of-scope, assumptions và
   các câu hỏi cần chủ dự án quyết định.
2. Tạo bản System Design chi tiết, kèm context/component/deployment
   diagram, module boundaries, dependency direction, data flow,
   route/render/state/cache strategy, error model, security, SEO,
   observability, testing, NFR và phương án mở rộng.
3. Với Calendar Engine, nghiên cứu nguồn và phương pháp thực tế,
   đánh giá license, timezone Việt Nam, tháng nhuận, phạm vi năm,
   Can Chi, tiết khí và giờ hoàng đạo. So sánh phương án, lập ADR,
   kế hoạch fixture kiểm chứng độc lập. Không tự bịa dữ liệu lịch
   hoặc tuyên bố độ chính xác khi chưa đối chiếu. Phân biệt lịch
   khoa học, quy ước lịch pháp và văn hóa dân gian.
4. Chốt internal interfaces/types, validation, URL contracts và
   quy tắc today/cache. Next.js full-stack + TypeScript + MySQL đã chọn; thiết kế
   Calendar Engine TypeScript, server services, Route Handlers, OpenAPI, database ADR (MySQL đã chọn)
   và deploy một Next.js app. Không thêm Redis/microservices nếu không cần.
5. Liệt kê risk, trade-offs, câu hỏi mở, AC và test matrix.
6. Xuất docs/01-system-design.md, docs/03-calendar-rules.md
   và các ADR cần thiết. Chỉ đánh dấu Accepted khi chủ dự án duyệt.
7. Dừng tại review gate và báo các quyết định cần xác nhận.
Không triển khai UI code hoặc production engine trước Design Gate.
```

## 21. Prompt bàn giao cho AI — bước 2 UI/UX Design

```text
Bạn là Senior UI/UX Designer cho dự án Lịch Việt.
Đọc Master Design Document, System Design và các ADR đã duyệt.
Tạo thiết kế website Lịch Vạn Niên Việt Nam độc lập, hiện đại, bản sắc
Việt, desktop-first nhưng mobile browser là trải nghiệm hoàn chỉnh.
Không sao chép nguyên giao diện ứng dụng hiện hữu.

Phạm vi MVP: Hôm nay, Lịch ngày, Lịch tháng, Lịch năm, Đổi ngày âm
dương, Ngày lễ, phương pháp/nguồn, các trạng thái lỗi. Không thiết kế
native app, tasks, meeting, login, quảng cáo, chatbot hoặc chức năng
P1/P2 bị nhét vào navigation MVP.

Yêu cầu:
1. Sitemap, persona, user flows, responsive layout và UX rationale.
2. Design tokens: màu, font tiếng Việt, size, spacing, grid, radius,
   contrast, states và component inventory.
3. Wireframe + high-fidelity cho desktop 1440px và mobile web 390px;
   review 360/768/1024px. Thiết kế các màn hình SCR-01–07.
4. Interaction specs và states: today vs selected, holiday, regular/
   leap month, validation, loading, error, no holiday, unavailable.
5. Prototype có luồng thật: chọn ngày, trước/sau, tháng/năm, converter,
   ngày lễ; không có nút giả hoặc link chết.
6. WCAG AA goal, keyboard/focus, touch, reduced motion, contrast,
   semantic content, responsive và typography tiếng Việt.
7. Không bịa ngày âm/Can Chi/giờ tốt. Dùng fixture đã xác minh hoặc
   dữ liệu ghi rõ “Minh họa” trong prototype. Ghi nguồn/phương pháp
   và disclaimer văn hóa dân gian.
8. Xuất docs/02-ui-ux-design.md, mockup/prototype, asset manifest và
   acceptance checklist; trình chủ dự án review.

Đây là design phase; prototype tách biệt nếu cần. Chưa triển khai
production frontend, backend hoặc đăng website công khai khi chưa duyệt.
```

## 22. Prompt bàn giao cho AI — sau khi Design Gate được thông qua

```text
Bạn là Senior Full-stack Developer. Đọc Master Design Document, System
Design, UI/UX Design, Calendar Rules, ADR Accepted và test plan.
Trước khi code, tóm tắt các quyết định được duyệt và đề xuất task plan.
Chỉ làm task được giao; không tự mở rộng scope, không phát minh rules.

Triển khai vertical slices theo backlog, Next.js + TypeScript strict,
server-only services + Route Handlers, pure TypeScript Calendar Engine, OpenAPI. MySQL
theo schema, migration và ADR-DB-001 đã duyệt. Viết unit/integration/E2E tests
tương ứng AC. Không thay dữ liệu lịch thật bằng mock trong production.
Chỉ dùng dependency có license phù hợp; kiểm tra version chính thức,
lockfile và chất lượng. Không đưa secrets vào source.

Mỗi task cần:
- Mục tiêu + AC + impacted files.
- Implementation tối thiểu nhưng hoàn chỉnh.
- Tests chạy thật, kết quả và những gì chưa verify.
- Screenshots cho các viewport khi là UI; không clipping/overlap.
- Cập nhật docs/ADR/changelog nếu design thay đổi.
- Report rõ rủi ro, assumptions và next steps.
Nếu phát hiện mâu thuẫn về nguồn lịch hoặc requirement, dừng phần liên
quan, ghi blocker và hỏi chủ dự án; không tự bịa hoặc bỏ qua test fail.
```

## 23. Design Gate checklist

### Product

- [ ] Tên tạm/chính thức, mục tiêu và đối tượng người dùng đã duyệt.
- [ ] Phạm vi P0/P1 rõ; native mobile deferred, Next.js full-stack + TypeScript + MySQL đã chọn. DB decision được duyệt.
- [ ] FR/AC và chính sách FR-07 nếu thiếu nguồn được duyệt.

### System Design

- [ ] Architecture/module diagram, routes, interfaces, state/data/cache contracts được duyệt.
- [ ] Nguồn lịch, license, phương pháp, phạm vi năm và fixture độc lập được xác nhận.
- [ ] Quy ước timezone, Can Chi, tiết khí, giờ tốt, ngày lễ đã ghi rõ.
- [ ] Security/privacy/SEO/performance/observability/release strategy có phương án test.
- [ ] ADR accepted được ghi rõ, TBD không ẩn.

### UI/UX Design

- [ ] Wireframe và hifi mockup SCR-01–07, desktop + mobile web.
- [ ] Navigation và flows hoàn chỉnh, không link/nút rỗng.
- [ ] Tokens, typography tiếng Việt, component variants và state matrix.
- [ ] Responsive, accessibility, contrast, keyboard, touch được review.
- [ ] Cultural content separation, source/disclaimer và unavailable states.
- [ ] Asset license/manifest được duyệt.

### Handoff & QA

- [ ] Product, System Design, UI/UX, Calendar Rules và test plan được lưu/version hóa.
- [ ] QA matrix mapping FR/AC/NFR, regression fixtures plan.
- [ ] Backlog và Definition of Done, môi trường triển khai được xác định ở mức phù hợp.
- [ ] Chủ dự án duyệt Design Gate và cho phép phát triển.

---

## 24. Tóm tắt để chốt với chủ dự án

**Hướng đã chọn:** Lịch Vạn Niên Việt Nam (web responsive), Next.js full-stack + TypeScript, một Calendar Engine TS và server services/Route Handlers, OpenAPI, dữ liệu/quy tắc có version. MySQL đã chọn cho reference data; MVP không cần account, CMS, Redis hoặc native mobile. Tập trung độ chính xác, SEO, tốc độ, trải nghiệm lịch ngày/tháng/năm và đổi ngày.

**Công việc ngay bây giờ:** System Design + UI/UX Design + nghiên cứu nguồn lịch. Chưa cần code ứng dụng.

**Giới hạn tài liệu:** Chưa có mockup đồ họa/Figma chính thức, chưa xác minh thuật toán hay dataset âm lịch, chưa chọn hosting/framework/DB version, chưa đo hiệu năng. Các wireframe và contracts là đề xuất chuẩn bị design review. Các giá trị NFR, range năm, palette, tên tạm, framework và lịch trình cần chủ dự án duyệt.

**Nguyên tắc cuối:** Độ tin cậy của dữ liệu lịch và trải nghiệm tra cứu phải được ưu tiên hơn số lượng tính năng.

## 25. Tài liệu kỹ thuật chính thức để kiểm tra lúc thiết kế/scaffold

- Prisma ORM (đề xuất): https://www.prisma.io/docs — kiểm tra version và connector MySQL lúc thiết kế.
- Next.js Backend for Frontend: https://nextjs.org/docs/app/guides/backend-for-frontend
- Next.js Server and Client Components: https://nextjs.org/docs/app/getting-started/server-and-client-components
- Production checklist: https://nextjs.org/docs/app/guides/production-checklist

— Kết thúc tài liệu —
