# W13 — Implement SCR-07 support pages và error states

## 1. Thông tin chung
- **Phase:** W — Web Implementation (15 task)
- **Mục tiêu Phase:** Triển khai UI từng màn hình, shared components, SEO và security.
- **Status:** `done`
- **Priority:** `P0` | **Size:** `M`
- **Depends on:** W01,W02,U10,C12

## 2. Yêu cầu & Phạm vi công việc
- **Công việc chi tiết:** Methodology, supported range, source and methodology, 404/out-of-range, retry/feedback nếu có, source version.
- **Đầu ra (Deliverables):** `apps/web/src/app/gioi-thieu/; chinh-sach/; error/not-found; content/`
- **Tài liệu tham chiếu bắt buộc:**
  - [AGENTS.md](../AGENTS.md) & [.agents/rules/](../.agents/rules/)
  - [docs/MASTER_DESIGN.md](../docs/MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL)
  - [docs/00-product-brief.md](../docs/00-product-brief.md) (Phạm vi MVP đã chốt)

## 3. Acceptance Criteria (Tiêu chí nghiệm thu)
- [x] Static pages, lỗi không lộ stack.
- [x] recovery links thật.
- [x] nội dung và nguồn cập nhật theo version.

## 4. Ràng buộc & Quy trình thực hiện
- **Trước khi làm (DoR):** Kiểm tra các task phụ thuộc đã `done`; lập kế hoạch thực hiện chi tiết và **dừng chờ Chủ dự án duyệt plan**.
- **Quy tắc dữ liệu:** Tuyệt đối không bịa ngày âm, Can Chi, tiết khí, giờ hoàng đạo hay ngày nghỉ lễ; không dùng `month = 13` cho tháng nhuận.
- **Ràng buộc Giai đoạn Dev/QA:** Chỉ thực hiện khi `G02` (Design Gate) đã `done`; chạy kiểm tra thật (`typecheck`, `lint`, `test`, `build`) và đính kèm bằng chứng trước khi chuyển `done`.

## 5. Yêu cầu Tài nguyên UI/UX trước khi Code
- **Mockup / Design phụ thuộc:** Cần có thiết kế và ảnh mockup đã duyệt từ **U10 (SCR-07 Giới thiệu, nguồn, chính sách, lỗi)**.
- **Hành động bắt buộc:** Khi bắt đầu task này, nếu chưa có ảnh/mockup hoặc asset đã duyệt từ Chủ dự án, **AI phải dừng lại hỏi Chủ dự án cung cấp/xác nhận** trước khi viết UI code.

## 6. Nhật ký & Kết quả nghiệm thu
- *Đang thực hiện (`IN_PROGRESS`, `2026-12-23`): Dependencies `W01`, `W02`, `U10`, `C12` đã `DONE` (`SCR-07` mockups Desktop & Mobile Web đã duyệt tại `U10`/`U13`/`G02`; lưu ý `DEF-G02-05` đồng bộ TOC anchor `/chinh-sach` & `DEF-G02-06` giữ `SUPPORT_EMAIL` server-side không bịa email giả). Giao Developer Agent triển khai `SCR-07` (`/gioi-thieu` với 5 anchors `#phuong-phap`, `#nguon-du-lieu`, `#pham-vi`, `#van-hoa`, `#lien-he`, `/chinh-sach` dùng chung `ArticleLayout`, chuẩn hóa hiển thị phạm vi mục tiêu `1901–2100` vs `verifiedSolarRange` động, quy ước `UTC+7` hồi tố, phiên bản `rulesVersion` & danh sách `sources` động, thông báo chưa công bố email nếu thiếu `SUPPORT_EMAIL`, các biến thể lỗi `404`/`Out-of-Range`/`500`/`503` không lộ stack/SQL, `activeNav="none"`, ẩn Breadcrumb trên trang lỗi, OpenAPI `/api/v1/calendar/meta` & `/api/v1/calendar/today` nếu phù hợp) + tests.*
- **Nghiệm thu (`DONE`, `2026-12-23`):** Independent Reviewer Agent (`6643741a`) kiểm tra độc lập và xác nhận **`APPROVED`** (`0` Blocker/Major/Minor): `pnpm calendar:validate` exit `0`, `NODE_ENV=production pnpm check` exit `0` (`310/310` Engine tests, `190/190` Web tests gồm `13/13` `support-pages.test.tsx`, `next build` thành công với `/_not-found` static), `TZ=Asia/Ho_Chi_Minh` pass `190/190` Web tests, `0` `.env*` tracked, `SUPPORT_EMAIL` chỉ đọc server-side (`DEF-G02-06`), TOC `/chinh-sach` khớp 1-1 (`DEF-G02-05`), và live HTTP check pass trên `/gioi-thieu`, `/chinh-sach`, `/api/v1/calendar/meta`, `/api/v1/calendar/today`, `/khong-ton-tai-w13` (`404`). Mở khóa `W14`.
