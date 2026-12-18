# Decision Log, Danh sách Câu hỏi Mở & Blockers — Lịch Việt

- **Task ID:** `A04`
- **Ngày cập nhật:** 2026-12-18
- **Nguyên tắc:** Không tự mặc định `Accepted` cho các đề xuất (`Proposed`) hoặc câu hỏi mở (`TBD`). Chỉ các nội dung đã được Chủ dự án phê duyệt tường minh (như tại Review `A01` và `MASTER_DESIGN.md` v1.2) mới ghi `Accepted`.
- **Tài liệu liên quan:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2, §18–§19)
  - [00-product-brief.md](../00-product-brief.md) (`A01`)
  - [traceability.md](../requirements/traceability.md) (`A03`)
  - [ADR-001-002-016.md](../adr/ADR-001-002-016.md) (`A04`)
  - [workflow.md](./workflow.md) (`A02`)

---

## 1. Bảng Trạng thái Quyết định Kiến trúc & Sản phẩm (`ADR-001` – `ADR-016`, `ADR-DB-001`, `ADR-API-001`)

| Mã ADR | Chủ đề | Phần đã chốt (`Accepted`) | Phần chờ duyệt / chưa chốt (`Proposed` / `TBD`) | Trạng thái tổng thể | Owner | Mốc chốt |
|---|---|---|---|---|---|---|
| `ADR-001` | Web-first, trì hoãn Native Mobile | Web responsive (`360px`–`1440px+`); chưa làm native app (`P3`/`X10`). | — | `Accepted` *(tại `A01`)* | Chủ dự án | `A01` (Đã xong) |
| `ADR-002` | Bản chất Lịch Vạn Niên & Scope | Thuần Lịch Vạn Niên Việt Nam; loại trừ todo/meeting/habit; việc nên làm/kiêng kỵ & Dark Mode chuyển `P1`. | — | `Accepted` *(tại `A01`)* | Chủ dự án | `A01` (Đã xong) |
| `ADR-003` | Kiến trúc Next.js + TS + MySQL | Chốt **Next.js Full-stack + TypeScript strict + MySQL**, **Docker-first** (dev, test, deploy); bỏ Laravel, Redis, queue, CMS, auth ở MVP. | Chi tiết cấu trúc module, version thư viện (`Prisma`, `Zod`, `Tailwind`, `shadcn/ui`, `Vitest`, `Playwright`, `pnpm`) đang `Proposed`. | `Accepted` *(stack & Docker-first)* / `Proposed` *(chi tiết)* | System Designer + Chủ dự án | `S06`, `G02` |
| `ADR-004` | Pure TS Calendar Engine & Service | Tách `Calendar Engine` pure TypeScript; SSR & `/api/v1` dùng chung Server Services. | Hợp đồng interface nội bộ & quy tắc boundary chi tiết đang `Proposed`. | `Proposed` | System Designer + Chủ dự án | `S03`, `S06`, `S15` |
| `ADR-005` | Múi giờ, Civil Date & Tuần | Múi giờ `Asia/Ho_Chi_Minh` (`UTC+7`), tuần bắt đầu **Thứ Hai** (`A01`). | Quy ước lịch sử & cơ chế cập nhật qua nửa đêm `00:00` VN đang `Proposed`/`TBD`. | `Accepted` *(UTC+7 & Thứ Hai)* / `Proposed` *(chi tiết)* | System Designer + Chủ dự án | `S02`, `S13` |
| `ADR-006` | Phạm vi năm hỗ trợ | Mục tiêu `1900–2100`; nguyên tắc **chỉ công bố phạm vi đã kiểm chứng** bằng fixture độc lập (`A01`). | Phạm vi năm thực tế được công bố sau kiểm chứng nguồn lịch (`TBD`). | `Accepted` *(nguyên tắc)* / `TBD` *(range thực tế)* | System Designer + Chủ dự án | `S02`, `G02` |
| `ADR-007` | Thuật toán âm lịch, Nguồn & Fixture | — | Chọn thuật toán/thư viện/bảng tra lịch Việt Nam, license & bộ fixture độc lập (`TBD`). | **`TBD` (Blocker Engine)** | System Designer + Chủ dự án | `S01`, `S02`, `G02` |
| `ADR-008` | Quy ước & Provenance `FR-07` | Việc nên làm/kiêng kỵ đã tách sang `P1` (`A01`). | Quy ước Can Chi (Tết vs Lập Xuân; tháng âm vs tiết khí), mô hình tiết khí, giờ Tý qua nửa đêm & nguồn/license (`TBD`). | **`TBD` (Blocker `FR-07`)** | System Designer + Chủ dự án | `S04`, `G02` |
| `ADR-009` | Giao diện, Palette & Typography | Light Mode là `P0`; Dark Mode & cỡ chữ chuyển `P1` (`A01`). | Palette đỏ son (`#A52B33`) / nền kem (`#F8F5EF`), font tiếng Việt (`Be Vietnam Pro` đề xuất) đang `Proposed`. | `Proposed` | UI/UX Designer + Chủ dự án | `U02`, `U13` |
| `ADR-010` | Canonical URL, Render & Cache | Home `/` theo giờ VN không cache qua nửa đêm (`A01`). | Chiến lược SSR/SSG/ISR, TTL/invalidation, non-canonical redirect `301`/`308` đang `Proposed`. | `Proposed` | System Designer + Chủ dự án | `S12`, `S13`, `S15` |
| `ADR-011` | Tuần Thứ Hai & Selected Day | Tuần bắt đầu **Thứ Hai** (`A01`). | Khi đổi tháng trên `SCR-03`, ngày chọn mặc định đặt về ngày `1` hay giữ day-of-month (`Proposed`). | `Accepted` *(Thứ Hai)* / `Proposed` *(selected day)* | UI/UX Designer + Chủ dự án | `U06`, `S12` |
| `ADR-012` | Chính sách SEO Index | Ưu tiên nội dung đã xác minh, **SEO có chọn lọc**, mở rộng dần; không tạo trang SEO rỗng (`A01`, `A04`). | Phạm vi index cụ thể (năm hiện tại/gần hay theo thập kỷ), chính sách chia sitemap (`Proposed`). | `Accepted` *(nguyên tắc)* / `Proposed` *(chi tiết)* | System Designer + Chủ dự án | `S12` |
| `ADR-013` | Hosting, Domain, Ngân sách & CI | Chốt định hướng **VPS + Docker + Nginx** và áp dụng **Docker-first** cho toàn bộ dev, test, deploy (`A04`). | Domain, cấu hình VPS/ngân sách cụ thể & CI/CD (`TBD` trước deployment). | `Accepted` *(định hướng VPS+Docker+Nginx)* / `TBD` *(domain & chi phí)* | Chủ dự án + DevOps/Architect | `R01`, `G02` |
| `ADR-014` | Nguồn Ngày lễ & Lịch nghỉ | Tách ngày lễ chính thức / kỷ niệm / truyền thống; không đoán lịch nghỉ bù (`A01`, `A03`). | Chọn nguồn công bố chính thức & quy trình cập nhật override theo năm (`TBD`). | **`TBD` (Blocker `FR-06`)** | System Designer + Chủ dự án | `S05`, `R06` |
| `ADR-015` | Tên sản phẩm & Nhận diện | Tên chính thức là **Lịch Việt** (`Accepted` tại `A01`). | Domain chính thức, logo và bộ nhận diện đồ họa (`TBD`). | `Accepted` *(tên)* / `TBD` *(domain/logo)* | Chủ dự án | `A04`, `U02`, `R01` |
| `ADR-016` | Release Policy & Thiếu dữ liệu `FR-07` | **Phương án A** (phát hành lõi MVP khi đạt AC & kiểm chứng dữ liệu; từng phần `FR-07` chỉ hiển thị khi đủ điều kiện xác minh riêng, thiếu trả `unavailable`), tách `DATA-CORE`/`DATA-CULT`, bắt buộc nguồn + disclaimer (`A04`). | Nguồn & fixture xác minh cụ thể của từng mục `FR-07` (`S04`/`G02`). | **`Accepted` *(chính sách tại `A04`)*** | **Chủ dự án** | `A04` *(Đã duyệt)*; chi tiết nguồn tại `S04`, `G02` |
| `ADR-DB-001` | Thiết kế Lưu trữ MySQL | **Chốt Chế độ B (`S08`, `2026-12-18`):** Dùng **MySQL 8.x + Prisma** ngay từ MVP cho 7 bảng `DATA-REF`; JSON versioned là nguồn import/audit, MySQL là nguồn runtime; Docker-first; Engine tính động không lưu ngày vào SQL; chưa làm tài khoản/CMS/Redis/queue. | Chọn version MySQL 8.x & Prisma cụ thể tại `F01`; thiết kế đầy đủ ERD/Physical Schema (`migration`, `seed`, `index`, `constraint`, `backup/restore`, `rollback snapshot`) ở `S09`–`S10`. | **`Accepted`** *(Chế độ B tại `S08`)* / **`Proposed`** *(version & schema `S09`–`S10`, `F01`)* | System Designer + Chủ dự án | **`S08`** *(Đã duyệt)*; `S09`, `S10`, `G02`, `F01` |
| `ADR-API-001` | Route Handlers `/api/v1` | `/api/v1` phục vụ web same-origin thuộc MVP (`P0`); Public API bên thứ ba sang `P3` (`A01`). | Spec OpenAPI 3.x, DTO wrapper, HTTP status mapping, rate limit & versioning (`Proposed`). | `Accepted` *(scope)* / `Proposed` *(contract)* | System Designer + Chủ dự án | `S11`, `S13`, `S15` |

---

## 2. Danh sách Blockers & Câu hỏi Mở (`TBD-01` – `TBD-10`) có Owner Rõ ràng

> Mọi blocker và câu hỏi mở từ [traceability.md §5](../requirements/traceability.md) được theo dõi tại đây để bảo đảm **không có mục nào bị bỏ sót hoặc tự duyệt ngầm**.

| ID | Nội dung Blocker / Câu hỏi mở | Mức độ / Ảnh hưởng | Trạng thái | Owner chịu trách nhiệm | Mốc phải giải quyết | Điều kiện gỡ Block |
|---|---|---|---|---|---|---|
| `BLK-01` (`TBD-03` / `ADR-016`) | **Chính sách phát hành `FR-07` khi thiếu nguồn:** Chủ dự án đã phê duyệt **Phương án A** (phát hành lõi MVP khi đạt AC; các thành phần `FR-07` chỉ hiển thị khi đạt điều kiện xác minh riêng, thiếu trả `unavailable`). | Đã chốt hướng xử lý tại `A04` | **`Resolved` (`Accepted` tại `A04`)** | **Chủ dự án** | `A04` *(Đã xong)* | Đã duyệt Phương án A, tách `DATA-CORE`/`DATA-CULT`, disclaimer và SEO chọn lọc. |
| `BLK-02` (`TBD-02` / `ADR-007`, `ADR-006`) | **Nguồn thuật toán âm lịch Việt Nam, license & bộ fixture độc lập:** Chọn phương pháp/thư viện/bảng tra nào; phạm vi năm thực tế công bố là toàn bộ `1900–2100` hay thu hẹp theo dữ liệu kiểm chứng? | **Blocker trước code Engine (`C03`–`C05`)** — ảnh hưởng toàn bộ `FR-01`–`FR-06` | `TBD` | **System Designer** *(nghiên cứu & đề xuất)* + **Chủ dự án** *(duyệt)* | `S01`, `S02`, **`G02`** | Có tài liệu so sánh license, nguồn đối chiếu độc lập và dải năm đề xuất được duyệt ở `S02`/`G02`. |
| `BLK-03` (`TBD-03` / `ADR-008`) | **Quy ước chi tiết `FR-07`:** Can Chi năm (Tết Âm vs Lập Xuân), Can Chi tháng (tháng âm vs tiết khí), mốc thời điểm tiết khí `UTC+7`, xử lý giờ Tý `23:00–01:00` qua nửa đêm, và nguồn/license tương ứng. | **Blocker trước mở khóa `FR-07` (`C07`–`C09`)** | `TBD` | **System Designer** *(đặc tả)* + **Chủ dự án** *(duyệt)* | `S04`, **`G02`** | Hoàn thành `docs/design/cultural-rules.md` + `ADR-008` + fixture độc lập, hoặc duyệt trạng thái `unavailable`. |
| `BLK-04` (`TBD-07` / `ADR-014`) | **Nguồn ngày lễ chính thức & lịch nghỉ hằng năm:** Dùng nguồn nào cho ngày lễ/kỷ niệm/truyền thống và quy trình cập nhật override lịch nghỉ Nhà nước công bố theo năm? | **Blocker trước seed/publish `FR-06` (`F03`, `C06`)** | `TBD` | **System Designer** *(quy trình & nguồn)* + **Chủ dự án** *(duyệt)* | `S05`, **`G02`** | Có `RuleSource` hợp lệ và quy trình draft/published/override trong `docs/design/holiday-rules.md`. |
| `TBD-01` (`ADR-015`) | **Domain chính thức, logo và bộ nhận diện đồ họa:** Tên `Lịch Việt` đã `Accepted`, nhưng domain và tài sản thương hiệu chưa chốt. | Ảnh hưởng `SCR-00`, `SCR-07`, SEO canonical, cấu hình deploy | `TBD` | **Chủ dự án** *(cung cấp/duyệt)* + **UI/UX Designer** *(đề xuất `U02`)* | `A04` (ghi nhận), `U02`, `R01` | Chủ dự án chốt domain dự kiến và duyệt concept nhận diện ở `U02`/`U13`. |
| `TBD-04` (`ADR-011`) | **Hành vi `selected day` khi chuyển tháng trên `SCR-03`:** Đặt về ngày `1` (đề xuất `MASTER_DESIGN.md`) hay giữ `day-of-month` (kẹp cuối tháng)? | Ảnh hưởng `FR-03`, `U06`, `W08`, `TC-006` | `Proposed` | **UI/UX Designer** *(đề xuất)* + **Chủ dự án** *(duyệt)* | `U06`, `S12` | Chốt một quy tắc duy nhất trong spec `SCR-03-month.md` và `routing-seo.md`. |
| `TBD-05` | **Canonical của route `/ngay-le` (không có `/YYYY`):** Canonical trỏ về chính `/ngay-le` hay về `/ngay-le/{currentYear}`? | Ảnh hưởng `FR-06`, `SCR-06`, `NFR-03`, `TC-019` | `TBD` | **System Designer** | `S12` | Chốt trong `docs/design/routing-seo.md` và nghiệm thu ở `S15`. |
| `TBD-06` (`ADR-012`) | **Phạm vi SEO index có chọn lọc:** Index năm hiện tại/các năm gần hay theo thập kỷ; chính sách phân mảnh sitemap? | Ảnh hưởng `NFR-03`, `S12`, `W14`, `TC-019` | `Proposed` | **System Designer** *(đề xuất)* + **Chủ dự án** *(duyệt)* | `A04` (định hướng), `S12` | Chủ dự án xác nhận nguyên tắc index chọn lọc; `S12` chốt cấu trúc sitemap cụ thể. |
| `TBD-08` | **Cơ chế cập nhật qua nửa đêm `00:00` `Asia/Ho_Chi_Minh` trên `/`:** Dynamic SSR + TTL tới nửa đêm VN, focus/visibility check, hay cơ chế kết hợp? | Ảnh hưởng `FR-01`, `NFR-05`, `TC-021` | `Proposed` | **System Designer** | `S13` | Đặc tả sequence và invalidation trong `docs/design/render-cache.md`. |
| `TBD-09` | **Kênh liên hệ / báo lỗi dữ liệu trên `SCR-07` & Footer:** Đã chốt hướng dùng **email hỗ trợ** tại Footer & `SCR-07` (`A04`); địa chỉ email cụ thể chốt sau. | Ảnh hưởng `SCR-00`, `SCR-07`, `NFR-12` | `Accepted` *(kênh email)* / `TBD` *(địa chỉ cụ thể)* | **Chủ dự án** *(cung cấp địa chỉ)* + **UI/UX Designer** *(spec `U10`)* | `U10`, `R01` | Chủ dự án cung cấp địa chỉ email hỗ trợ chính thức trước phát hành. |
| `TBD-10` (`ADR-003`, `ADR-013`) | **Thư viện hỗ trợ (`Prisma`, `Tailwind`, `shadcn/ui`, `Zod`, `Vitest`, `Playwright`, `pnpm`) & Hosting:** Đã chốt định hướng **VPS + Docker + Nginx** & **Docker-first** (`A04`); chi tiết version thư viện & ngân sách/VPS cụ thể chốt sau. | Ảnh hưởng `S06`, `S08`, `F01`, `R01` | `Accepted` *(VPS+Docker+Nginx & Docker-first)* / `Proposed` *(version lib & ngân sách)* | **System Designer** *(stack)* + **Chủ dự án** *(ngân sách & deploy)* | `S06`, `S08`, `G02`, `R01` | Kiểm tra license/version tại `S06`/`S08`; Chủ dự án duyệt ngân sách & cấu hình VPS tại `R01`. |

---

## 3. Tóm tắt Phân tầng Phạm vi (`P0` / `P0*` / `P1` / `P2` / `P3`) để Kiểm soát Scope

| Tầng ưu tiên | Trạng thái Scope | Nội dung tóm tắt | Điều kiện mở khóa |
|---|---|---|---|
| **`P0` (MVP Core)** | `Accepted` *(tại `A01`)* | `FR-01`–`FR-06`, `FR-12` (Light Mode), `SCR-00`–`SCR-07`, `/api/v1/calendar/*` (same-origin), `/healthz`, Next.js Full-stack + TypeScript strict + MySQL + Docker-first. | Qua các Design Gates (`A04` → `S15` → `U13` → `G02`) mới bắt đầu code (`F01`+). |
| **`P0*` (Có điều kiện)** | `Accepted` *(Phương án A tại `A04`)* | `FR-07`: Can Chi năm/tháng/ngày, Tiết khí, 12 Giờ Hoàng đạo/Hắc đạo. | Đạt đủ 4 điều kiện `FR-07 Data Source Gate`; nếu thiếu nguồn áp dụng fallback `unavailable` (đã duyệt Phương án A tại `A04`). |
| **`P1` (Post-MVP Đợt 1)** | `Accepted` loại khỏi MVP (`X01`–`X04`) | Việc nên làm / kiêng kỵ (`FR-08`), Xem ngày tốt theo mục đích (`FR-08`), Đếm ngược (`FR-09`), Văn khấn (`FR-10`), Phong tục (`FR-11`), Dark Mode & Cỡ chữ (`FR-12`). | Hoàn tất MVP (`Q09`/`R05`), có nguồn nội dung/bản quyền hợp lệ và quyết định mở phase mới của Chủ dự án. |
| **`P2` (Post-MVP Đợt 2)** | `Accepted` loại khỏi MVP (`X05`–`X09`) | Thời tiết (`FR-13`), Nhắc lịch (`FR-14`), Tài khoản/CMS/DB mở rộng (`FR-15`), Redis, Queue. | Có ADR mở rộng DB/Auth/Privacy (`X05`–`X07`) được Chủ dự án duyệt. |
| **`P3` (Dài hạn / Ngoài MVP)** | `Accepted` loại khỏi MVP (`X10`–`X11`) | Native Mobile App, Public API bên thứ ba, Trợ lý AI (`FR-16`), Quảng cáo. | Phê duyệt roadmap mới độc lập. |

---

## 4. Kết quả Phê duyệt Exit Gate `A04` (2026-12-17)

Chủ dự án đã chính thức phê duyệt Exit Gate `A04` với các quyết định sau:
1. **`ADR-016` — Phương án A (`Accepted`):** Phát hành lõi MVP khi đạt đầy đủ AC và kiểm chứng dữ liệu; các thành phần `FR-07` chỉ hiển thị khi đạt đủ điều kiện xác minh riêng (thiếu nguồn trả `unavailable`).
2. **Dữ liệu & SEO (`Accepted`):** Tách `DATA-CORE` và `DATA-CULT`, bắt buộc ghi nguồn, disclaimer tham khảo, và áp dụng SEO có chọn lọc (`ADR-012`).
3. **Tên & Kênh liên hệ:** Giữ tên **Lịch Việt** (`Accepted`), domain/logo chốt sau (`TBD-01`); đề xuất **email hỗ trợ** tại Footer & `SCR-07`, địa chỉ email cụ thể chốt sau (`TBD-09`).
4. **Hạ tầng & Kiến trúc:** Chốt **VPS + Docker + Nginx**, **Docker-first** cho dev/test/deploy (`ADR-013`), giữ **Next.js Full-stack + TypeScript + MySQL** (không Laravel).
5. **Quy trình:** Tiếp tục dùng **Developer Agent + Reviewer Agent** review chéo tự động; chưa triển khai production code trước `G02`.

## 5. Kết quả Phê duyệt Gate `S08` — `ADR-DB-001` (`2026-12-18`)

Chủ dự án đã chính thức phê duyệt **Chế độ B** cho `ADR-DB-001` tại Gate `S08`:
1. **Runtime DB MVP:** Sử dụng **MySQL 8.x + Prisma ORM** ngay từ MVP; phiên bản cụ thể tương thích và được hỗ trợ sẽ chọn tại `F01`.
2. **Phạm vi dữ liệu:** Giữ **7 bảng `DATA-REF`** đã đề xuất; **Calendar Engine** tính toán động hoàn toàn, không lưu toàn bộ ngày âm/dương vào SQL.
3. **Nguồn & Audit:** JSON versioned (`data/calendar/`) là nguồn import và audit; MySQL là nguồn dữ liệu tham chiếu runtime.
4. **Hạ tầng & Thiết kế:** Áp dụng **Docker-first** cho Next.js và MySQL; thiết kế đầy đủ **migration, seed, index, constraint, backup/restore và rollback snapshot** trong `S09`–`S10`.
5. **Giới hạn phạm vi & Gate:** Chưa triển khai tài khoản, CMS, Redis hoặc queue; chỉ thực hiện System Design (`S09`–`S15`), chưa tạo DB thực tế hay code production trước Design Gate `G02`.
