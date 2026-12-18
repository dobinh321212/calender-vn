# ADR-DB-001: Đánh giá và Quyết định Nhu cầu Database cho Lịch Việt

- **Task ID:** `S08`
- **Trạng thái:** **`Accepted` (Chủ dự án đã phê duyệt chính thức **Chế độ B — MySQL 8.x + Prisma ngay từ MVP** tại Gate `S08`, ngày `2026-12-18`)**
  - *Quyết định đã chốt tại Gate `S08` (`2026-12-18`):*
    - Sử dụng **MySQL 8.x + Prisma ORM** ngay từ MVP; phiên bản cụ thể tương thích & được hỗ trợ sẽ chốt tại `F01`.
    - Giữ **7 bảng `DATA-REF`** đã đề xuất (`rule_sources`, `rule_versions`, `rule_version_sources`, `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`, `active_rule_version`).
    - **Calendar Engine tính toán động**, tuyệt đối không lưu toàn bộ ngày âm/dương vào SQL.
    - **JSON versioned (`data/calendar/`) là nguồn import và audit**; **MySQL là nguồn dữ liệu tham chiếu runtime** (`PrismaMySqlRuleRepository` sau port `RuleRepository`).
    - Áp dụng **Docker-first** cho Next.js và MySQL; thiết kế đầy đủ **migration, seed, index, constraint, backup/restore và rollback snapshot** tại `S09`–`S10` (chưa tạo DB thật hay code production trước `G02`).
    - Chưa triển khai tài khoản, CMS, Redis hoặc queue ở MVP.
- **Ngày:** `2026-12-17`; **Phê duyệt Gate `S08`:** `2026-12-18`
- **Tham chiếu:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL, §4.1–§4.3, §7.2–§7.4, §9, §18)
  - [PLAN TASK.md](../PLAN%20TASK.md) (§3, §5 `S08`, §6.4, §7)
  - [00-product-brief.md](../00-product-brief.md) (`A01` — `DONE`)
  - [traceability.md](../requirements/traceability.md) (`A03` — `DONE`)
  - [ADR-001-002-016.md](./ADR-001-002-016.md) & [decision-log.md](../project/decision-log.md) (`A04` — `DONE`)
  - [01-system-design.md](../01-system-design.md) & [ADR-003-004.md](./ADR-003-004.md) (`S06` — `DONE`)
  - [data-model.md](../design/data-model.md) & [data-dictionary.md](../design/data-dictionary.md) (`S07` — `DONE`)
  - [000-template.md](./000-template.md)

---

## 1. Context (Bối cảnh & Phân loại Dữ liệu Hệ thống)

### 1.1 Bối cảnh Kiến trúc và Điểm Giao nhau giữa `MASTER_DESIGN.md` v1.2 và `PLAN TASK.md`
1. Ở `MASTER_DESIGN.md` v1.2 (§7.2, §18) và Exit Gate `A04` ([decision-log.md](../project/decision-log.md)), hệ thống đã chốt kiến trúc **Next.js Full-stack Modular Monolith + TypeScript strict + Docker-first**, loại bỏ Laravel, Redis, Message Queue, tài khoản và CMS khỏi phạm vi MVP (`P0`), đồng thời định hướng **MySQL** để lưu trữ *reference data snapshot & versioning* (`ADR-DB-001`).
2. Ở `S06` ([01-system-design.md §2.3](../01-system-design.md)) và `S07` ([data-model.md](../design/data-model.md)), tầng ứng dụng đã cô lập toàn bộ việc đọc dữ liệu tham chiếu sau port **`RuleRepository`** và hoàn thiện đặc tả mô hình **tệp tĩnh kiểm soát phiên bản trong repository** (*JSON + JSON Schema Draft 2020-12 + SHA-256 manifest*).
3. Theo [PLAN TASK.md §3](../PLAN%20TASK.md) và `TASK/S08`, `S08` là **Gate đánh giá khách quan nhu cầu database** trước khi triển khai ERD (`S09`) và Physical Schema (`S10`): phải phân loại rõ 4 nhóm dữ liệu (`calculated`, `reference`, `content`, `user state`), so sánh công bằng các phương án lưu trữ (*Source-controlled Files*, *SQLite*, *MySQL*, *PostgreSQL*), chỉ rõ tác động chi phí/SEO/backup/update/bảo mật, điều kiện kích hoạt DB và cách chuyển đổi.

### 1.2 Phân loại 4 Nhóm Dữ liệu của Lịch Việt (`Calculated` / `Reference` / `Content` / `User State`)

| Nhóm dữ liệu (`S08`) | Ánh xạ phân tầng (`A03` / `S07`) | Thực thể tiêu biểu | Đặc tính vòng đời & Khối lượng | Có cần lưu vào Database không? |
|---|---|---|---|---|
| **1. Calculated Data** *(Dữ liệu tính toán)* | `DATA-CORE` + đầu ra dẫn xuất của `DATA-CULT` (`FR-07`) | `SolarDate`, `LunarDate`, `Weekday`, `LunarMonthOption`, `DayInfo`, `MonthGrid`, `YearOverview`, `HolidayOccurrence`, `CanChi`, `SolarTermInfo`, `HourRange` | Tính toán **deterministic 100%** từ ngày dương/âm dân dụng + `RuleSnapshot` trong `packages/calendar-engine`. Không thay đổi theo từng user. | **KHÔNG.** Tuyệt đối không lưu ~73.049 ngày (`1901–2100`) vào DB; chỉ cache render/aggregate tạm theo `(params, rulesVersion)` (`S13`). |
| **2. Reference Data** *(Dữ liệu tham chiếu & quy tắc)* | `DATA-REF` + cấu hình quy tắc `CulturalRuleSet` | `ReleaseManifest`, `RuleVersion`, `RuleSource`, `HolidayRule`, `HolidayOverride`, `CulturalRuleSet`, `RuleSnapshot` | Khối lượng rất nhỏ (vài chục đến vài trăm bản ghi, `< 1 MB`). Yêu cầu truy vết nguồn (`sourceIds`), trạng thái `draft`/`published`/`retired`, atomic publish & rollback. Tần suất đổi thấp (theo năm hoặc công văn nghỉ lễ). | **Tùy chọn ở MVP (trọng tâm quyết định `S08`):** Có thể đọc trực tiếp từ **versioned files** (`S07`) hoặc nạp vào **MySQL** làm active published snapshot (`MASTER_DESIGN.md` v1.2 §7.2). |
| **3. Content Data** *(Nội dung biên tập)* | `DATA-STATIC` (MVP) → `P1`/`P2` (`FR-10`, `FR-11`, `FR-15`) | **MVP (`P0`):** Trang `/gioi-thieu`, `/chinh-sach`, giải thích phương pháp & nguồn.<br>**Post-MVP (`P1`/`P2`):** `content_articles` (bài văn khấn, giải thích phong tục, ngũ hành). | MVP chỉ có trang tĩnh đồng bộ với `rulesVersion` / `sourceManifest`. Giai đoạn `P1`/`P2` mới có danh mục bài viết mở rộng cần tìm kiếm/quản trị CMS. | **MVP: KHÔNG** (quản lý trong repo gắn `rulesVersion`).<br>**`P1`/`P2` (khi bật CMS):** **CÓ** (cân nhắc bảng `content_articles`). |
| **4. User State** *(Trạng thái người dùng & hệ thống)* | `DATA-STATE` (MVP) → `P2` (`FR-13`, `FR-14`, `FR-15`) | **MVP (`P0`):** URL params (`/lich-ngay/YYYY-MM-DD`, `?day=DD`), local form state (`/doi-ngay-am-duong`), Server Clock `Asia/Ho_Chi_Minh`.<br>**Post-MVP (`P2`):** `users`, `user_settings`, `reminders`, `user_devices`, `notifications`, `audit_logs`. | MVP là **read-only utility không đăng nhập**, không lưu PII (`NFR-12`). Persistent user state chỉ xuất hiện khi triển khai `P2` (`X05`–`X09`). | **MVP: KHÔNG.**<br>**`P2` (tài khoản/nhắc lịch):** **BẮT BUỘC CÓ** (Relational DB + auth/audit/privacy ADR riêng). |

---

## 2. Options (So sánh Các Phương án Lưu trữ cho `DATA-REF` & Lộ trình Mở rộng)

Dưới đây là đánh giá 4 phương án lưu trữ đối với dữ liệu **Reference (`DATA-REF`)** ở MVP và khả năng mở rộng sang **Content / User State (`P1`–`P3`)**:

### 2.1 Mô tả 4 Phương án
1. **Phương án 1 *(Default đề xuất MVP tối giản theo `TASK/S08` AC & `PLAN TASK.md` §3)* — Source-controlled Versioned Files (`FileRuleRepository`):**
   - Toàn bộ `manifest.json`, `sources.json`, `holiday-rules.json`, `holiday-overrides/*.json`, `cultural-rules.json` được kiểm soát bằng Git trong `data/calendar/` (kèm JSON Schema Draft 2020-12 và SHA-256 checksum theo `S07`), nạp read-only vào bộ nhớ ứng dụng qua `FileRuleRepository`.
   - Không chạy tiến trình/container DB ở MVP (Next.js app stateless); vẫn thiết kế đầy đủ ERD (`S09`) và Physical MySQL Schema (`S10`) làm blueprint dự phòng.
2. **Phương án 2 *(Theo định hướng `MASTER_DESIGN.md` v1.2 §7.2 & `A01`/`A04`)* — MySQL 8.x LTS + Prisma ORM (`MySqlRuleRepository`):**
   - Chạy cặp container `app` + `mysql` (mạng Docker nội bộ, không expose port `3306`) ngay từ MVP.
   - `data/calendar/` (`S07`) đóng vai trò nguồn gốc kiểm duyệt (canonical audit/import files); CLI import vào MySQL 7 bảng `DATA-REF` (`rule_sources`, `rule_versions`, `rule_version_sources`, `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`, `active_rule_version`). Runtime chỉ đọc bản `published` qua `active_rule_version` và `PrismaMySqlRuleRepository`.
3. **Phương án 3 — SQLite (Embedded Single-File Database + Prisma):**
   - Nhúng file `.db` trực tiếp trong container `app` (hoặc bind Docker volume) với chế độ WAL.
4. **Phương án 4 — PostgreSQL 16/17 LTS + Prisma ORM:**
   - Thay thế MySQL bằng container `postgres` trong Docker Compose để lưu `DATA-REF` và phục vụ `P2` sau này.

### 2.2 Ma trận So sánh Toàn diện (`Chi phí`, `SEO`, `Backup`, `Update`, `Future`, `Bảo mật`, `Phạm vi`)

| Tiêu chí đánh giá | 1. Source-controlled Files (`FileRuleRepository` — `S07`) | 2. MySQL 8.x + Prisma (`MASTER_DESIGN.md` v1.2) | 3. SQLite (Embedded File DB) | 4. PostgreSQL + Prisma |
|---|---|---|---|---|
| **Chi phí vận hành & Tài nguyên** | **Thấp nhất.** 0 RAM cho DB server (~0 MB phụ trội); VPS 1–2 GB RAM chạy dư `app` + `nginx`; không cần quản trị DB daemon/connection pool. | **Trung bình.** Container MySQL 8.x tốn ~350–600 MB RAM tối thiểu; cần cấu hình pool, healthcheck, volume, backup job và giám sát disk/OOM. | **Thấp.** Không cần daemon riêng, dùng ~10–30 MB RAM trong process `app`. | **Trung bình.** Container Postgres tốn ~150–350 MB RAM tối thiểu; cần cấu hình backup/vacuum/pool tương tự MySQL. |
| **SEO & Hiệu năng Runtime (`NFR-02`, `NFR-03`, `NFR-05`, `NFR-09`)** | **Rất cao.** Zero network I/O tới DB khi SSR; không có điểm lỗi mất kết nối DB (`503`), giữ availability tối đa cho Googlebot và người dùng. | **Cao nếu cache đúng (`S13`).** Snapshot đọc ít và cache trong app/Next.js theo `rulesVersion`, nhưng phải xử lý connection failure / cold-start retry và healthcheck `/healthz`. | **Cao với 1 instance.** Đọc file cục bộ rất nhanh, nhưng dễ khóa file hoặc lệch dữ liệu nếu chạy `> 1` container `app` trong lúc rolling deploy. | **Cao nếu cache đúng (`S13`).** Tương tự MySQL ở mô hình đọc snapshot cache theo `rulesVersion`. |
| **Backup & Restore** | **Tức thì / Miễn phí.** Git repository + container image + SHA-256 checksum là bản sao lưu bất biến có lịch sử đầy đủ. | **Cần quy trình chuẩn (`S10`, `R02`).** Phải thiết lập `mysqldump`/volume snapshot định kỳ, kiểm tra restore test và bảo vệ file backup. | **Dễ vỡ nếu thiếu locking.** Copy file `.db` đang mở ghi dễ hỏng nếu không dùng `.backup` API/Litestream; dễ mất file nếu tái tạo container quên volume. | **Cần quy trình chuẩn.** Phải thiết lập `pg_dump`/WAL archiving và restore drill định kỳ. |
| **Update, Publish & Rollback (`HolidayOverride` / `RuleVersion`)** | **Rất an toàn qua Git/CI, phụ thuộc deploy.** Mọi sửa đổi đi qua PR + CI validate 6 bước (`S07`) + rollback bằng đổi `activeVersion` & redeploy/invalidate cache. Nếu cần sửa khẩn cấp phải trigger pipeline deploy nhẹ (~1–3 phút). | **Linh hoạt runtime nhưng thêm độ phức tạp CLI.** Import idempotent từ file chuẩn vào DB, kiểm tra checksum rồi atomic update con trỏ `active_rule_version` + invalidate Next.js cache không cần rebuild app; nhưng đòi hỏi script publish/rollback riêng (`S10`). | **Linh hoạt 1 node, kẹt multi-container.** Cập nhật runtime trên 1 volume gắn với 1 container; không phù hợp nếu scale ngang nhiều instance app. | **Linh hoạt runtime tương tự MySQL.** Hỗ trợ transactional DDL & atomic pointer switch tốt. |
| **Mở rộng Future (`P1`/`P2`/`P3`)** | Không lưu được dữ liệu động phát sinh từ user (`users`, `reminders`, `notifications`, `audit_logs`). Bắt buộc chuyển sang DB khi mở `P2` (`X05`–`X07`). | **Sẵn sàng liền mạch cho `P1`/`P2`.** Hạ tầng DB, Prisma migrations, backup và monitoring đã vận hành sẵn từ MVP; chỉ thêm bảng mới khi duyệt `X05`–`X07`. | **Hạn chế khi lên `P2`.** Single-writer bottleneck khi có `notifications`/`reminders`/background workers đồng thời; thường phải migrate sang MySQL/Postgres khi lên `P2`. | **Rất mạnh cho `P2`** (`CHECK` constraint, `JSONB`, `DATE` thuần, concurrency tốt), nhưng làm sai khác quyết định MySQL ở `MASTER_DESIGN.md` v1.2. |
| **Tuân thủ `MASTER_DESIGN.md` v1.2 & Quy trình** | Khớp `TASK/S08` AC (*"Default đề xuất MVP stateless"*) và `PLAN TASK.md` §3, nhưng **cần Chủ dự án xác nhận hoãn chạy MySQL runtime** so với câu *"Chốt MySQL cho MVP"* ở `MASTER_DESIGN.md` v1.2 §7.2. | **Khớp nguyên văn `MASTER_DESIGN.md` v1.2 §7.2 & `A01`/`A04`**, nhưng phát sinh thêm phạm vi công việc hạ tầng/migration/backup/security ở MVP (`F03`, `S09`–`S10`, `R02`). | Không phù hợp với định hướng MySQL của v1.2 và Docker multi-instance/rolling update. | **Xung đột với lựa chọn MySQL ở `MASTER_DESIGN.md` v1.2 §7.2** — theo §7.2, *"Nếu cần đổi DB phải có change request được chủ dự án duyệt"*. |
| **Impact Bảo mật (`NFR-10`, `NFR-12`)** | **Bề mặt tấn công nhỏ nhất.** Không có cổng DB, không có mật khẩu DB runtime, không có nguy cơ SQL injection, không có PII. | **Bề mặt tấn công trung bình, kiểm soát được.** Cần mạng Docker private, tách user `ro` vs `migrator`, quản lý `DATABASE_URL` secret, Prisma parameterized queries, không lộ DB error ra client. | File `.db` nằm chung filesystem với app; nếu app bị path traversal/LFI hoặc volume sai quyền có thể lộ hoặc hỏng toàn bộ file DB. | Tương tự MySQL (cần network isolation, least-privilege roles, secret rotation, TLS/backup encryption). |

---

## 3. Decision (Quyết định Đề xuất & Điểm Chốt tại Gate `S08`)

### 3.1 Các Nguyên tắc Bất biến Được Khẳng định trong `ADR-DB-001`
Bất kể Chủ dự án chọn vận hành MVP theo chế độ stateless hay bật MySQL ngay ở MVP, 4 quy tắc kiến trúc sau là **bắt buộc**:
1. **Không lưu dữ liệu lịch tính toán (`DATA-CORE`):** Không tạo bảng SQL hoặc file JSON lưu sẵn 73.000+ ngày âm/dương. Toàn bộ tính toán đi qua `packages/calendar-engine`.
2. **File tĩnh versioned (`S07`) luôn là Nguồn Chân lý Kiểm duyệt:** Mọi bản dữ liệu `RuleSource`, `HolidayRule`, `HolidayOverride`, `CulturalRuleSet` phải tồn tại dưới dạng JSON có kiểm tra Schema Draft 2020-12 + SHA-256 + review PR trước khi đưa vào runtime (dù đọc trực tiếp hay import vào DB).
3. **Cô lập sau `RuleRepository` Port (`S06`):** `CalendarService` và `Calendar Engine` tuyệt đối không phụ thuộc trực tiếp vào chi tiết lưu trữ (`fs` hay `Prisma/MySQL`).
4. **Hoàn thiện Thiết kế ERD (`S09`) & Physical Schema (`S10`) trước `G02`, không tạo DB/migration thật trước `G02`:** Không dùng SQLite (kém an toàn khi container rolling update và lên `P2`) và không tự ý đổi sang PostgreSQL khi chưa có Change Request được Chủ dự án phê duyệt.

### 3.2 Quyết định Chính thức tại Gate `S08` (`Accepted` — `2026-12-18`)

Trên cơ sở phân tích 4 phương án tại §2 (trong đó đánh giá cả phương án mặc định tối giản *Chế độ A — Stateless File-based* và *Chế độ B — MySQL 8.x + Prisma* theo `MASTER_DESIGN.md` v1.2 §7.2), Chủ dự án đã **chính thức phê duyệt Chế độ B** tại Gate `S08` với các điều khoản bắt buộc sau (loại trừ SQLite và PostgreSQL):

| Lựa chọn tại Gate `S08` | Kiến trúc Runtime MVP (`P0`) | Tác động tới `S09`–`S10`, `F01`, `F03`, `R02` | Trạng thái |
|---|---|---|---|
| **Chế độ A *(Phương án tham chiếu đã loại ở MVP)*:**<br>MVP Stateless File-based (`FileRuleRepository`) | 1 container `app` đọc trực tiếp `data/calendar/` qua `FileRuleRepository`. Không chạy `mysql` ở MVP. | Chỉ còn là lớp fallback khẩn cấp (`RULE_REPO_MODE=file`) nếu DB runtime sự cố. | **Không chọn cho MVP chính** |
| **Chế độ B *(ĐÃ CHỐT tại Gate `S08`)*:**<br>**MySQL 8.x + Prisma Reference Snapshot ngay từ MVP** | 2 container Docker-first (`app` + `mysql` port nội bộ `3306`). `data/calendar/` (`S07`) là nguồn import và audit; **MySQL là nguồn dữ liệu tham chiếu runtime** cho **7 bảng `DATA-REF`** qua `PrismaMySqlRuleRepository`. Calendar Engine tính toán động hoàn toàn. | `S09`–`S10` bắt buộc thiết kế đầy đủ ERD & Physical Schema cho 7 bảng `DATA-REF` (gồm migration, seed, index, constraint, backup/restore, rollback snapshot) và phần dự phòng `P2` (chưa triển khai tài khoản, CMS, Redis, queue). Chọn version `MySQL 8.x` & `Prisma` tương thích tại `F01`; chưa tạo DB/code trước `G02`. | **`Accepted` (`2026-12-18`)** |

---

## 4. Điều kiện Kích hoạt Database (Database Activation Triggers)

Nếu Chủ dự án chọn **Chế độ A (Stateless MVP)**, hệ thống **bắt buộc kích hoạt chuyển đổi sang MySQL (`Chế độ B / Mở rộng`)** ngay khi chạm bất kỳ điều kiện nào sau đây:

| Mã Trigger | Điều kiện kích hoạt cụ thể | Ngưỡng / Dấu hiệu nhận biết | Phạm vi kích hoạt |
|---|---|---|---|
| **`TRG-DB-01`** | **Mở khóa User Accounts & Preferences (`FR-15` / `P2`)** | Chủ dự án duyệt triển khai `X07` (đăng nhập, lưu `user_settings`, cá nhân hóa). | Bật MySQL + Prisma + Auth/Privacy ADR (`X05`–`X07`). |
| **`TRG-DB-02`** | **Mở khóa Nhắc lịch Âm/Dương (`FR-14` / `P2`)** | Chủ dự án duyệt `X08` cần lưu `reminders`, `user_devices`, `notifications` theo lịch lặp âm/dương. | Bật MySQL + bảng `P2` + worker/scheduler ADR riêng. |
| **`TRG-DB-03`** | **Mở khóa CMS / Quản trị Nội dung Động (`P1`–`P2`)** | Số lượng bài `FR-10` Văn khấn / `FR-11` Phong tục (`content_articles`) vượt quy mô quản lý thuận tiện qua Git PR (ví dụ `> 50` bài biên tập thường xuyên bởi cộng tác viên không dùng Git). | Bật MySQL lưu `content_articles` + workflow `draft`/`published` (`X07`). |
| **`TRG-DB-04`** | **Tần suất Cập nhật Rule/Override Động hoặc Multi-Instance Scale** | Cần phát hành `HolidayOverride` / sửa rule khẩn cấp không thông qua CI/CD redeploy (`> 1 lần/tháng`), **hoặc** hệ thống chạy `>= 2` container `app` độc lập cần chia sẻ cùng `active_rule_version` tức thì. | Kích hoạt 7 bảng `DATA-REF` (`S09`–`S10`) + CLI atomic publish. |
| **`TRG-DB-05`** | **Yêu cầu Audit Trail Truy vấn được** | Chính sách vận hành hoặc biên tập yêu cầu lưu `audit_logs` tập trung trong DB để tra cứu lịch sử phê duyệt/xuất bản thay vì chỉ dựa vào Git commit log. | Bật MySQL + bảng `audit_logs`. |
| **`TRG-DB-06`** | **Quyết định trực tiếp của Chủ dự án tại Gate `S08`** | Chủ dự án chọn **Chế độ B** ngay tại bước phê duyệt `S08` theo `MASTER_DESIGN.md` v1.2. | Triển khai 7 bảng `DATA-REF` ngay sau `G02` (trong `F01`/`F03`). |

---

## 5. Impact Bảo mật (Security & Privacy Impact Analysis)

### 5.1 So sánh Rủi ro Bảo mật giữa Stateless Files vs MySQL Runtime

| Khía cạnh bảo mật (`NFR-10`, `NFR-12`) | Chế độ A — Stateless Files (`FileRuleRepository`) | Chế độ B — MySQL 8.x + Prisma (và `P2` tương lai) |
|---|---|---|
| **Bề mặt tấn công mạng (Network Attack Surface)** | Tối thiểu: chỉ có `Nginx -> Next.js app:3000`. Không có port DB nội bộ hay giao thức TCP DB. | Tăng thêm dịch vụ `mysql:3306`. **Bắt buộc** cô lập trong mạng Docker private `lich-viet-net`, tuyệt đối **không** map `ports: ["3306:3306"]` ra host public interface. |
| **Quản lý Secrets & Credentials** | Không cần `DATABASE_URL`, user/password DB ở runtime. Giảm nguy cơ lộ credential qua log/env leak. | Phát sinh `DATABASE_URL`, `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`. **Cấm** commit `.env` (chỉ có `.env.example` placeholder); **cấm** tiền tố `NEXT_PUBLIC_`; truyền qua Docker secrets / env runtime server-only. |
| **Phân quyền Tối thiểu (Least Privilege)** | File dữ liệu trong container image ở chế độ **read-only** (`chmod 444`/`555`), tiến trình app không có quyền sửa `data/calendar/`. | Tách **2 tài khoản MySQL**: (1) `lichviet_ro` chỉ có quyền `SELECT` trên 7 bảng `DATA-REF` cho Next.js runtime; (2) `lichviet_migrator` có quyền DDL/`INSERT`/`UPDATE` chỉ dùng cho CLI `migrate`/`import`/`publish`, **không** cấp cho web app runtime. |
| **SQL Injection & Rò rỉ Lỗi (`500`/`503`)** | Miễn nhiễm hoàn toàn SQL injection vì không có SQL engine. | Bắt buộc dùng **Prisma ORM parameterized queries** (cấm nối chuỗi `$queryRawUnsafe`); Route Handlers chỉ trả error code chuẩn hóa (`503 DATA_UNAVAILABLE`, `500`), tuyệt đối không lộ SQL error, tên bảng hay stack trace ra HTTP response. |
| **Bảo vệ Ranh giới Bundle Client** | Không có `@prisma/client` trong dự án MVP → không thể bundle nhầm vào browser. | **Rủi ro bundle nhầm vào Client Components:** Bắt buộc chặn bằng ESLint `no-restricted-imports` ở `F02` (cấm `features/`, `components/`, `packages/calendar-engine/` import `@prisma/client` hoặc `src/server/db/*`) và kiểm tra `next build` output. |
| **Quyền riêng tư (PII) & Backup** | Không có dữ liệu cá nhân (`NFR-12`). | MVP chỉ lưu `DATA-REF` công khai (không PII). Khi kích hoạt `P2` (`users`, `reminders`), **bắt buộc** mã hóa bản backup, kiểm soát quyền tải dump, và lập ADR bảo mật/retention/consent riêng (`X05`, `X07`). |

---

## 6. Cách Chuyển đổi (Transition & Migration Path)

Lộ trình chuyển từ **Chế độ A (Stateless `FileRuleRepository`)** sang **Chế độ B (MySQL + Prisma `PrismaMySqlRuleRepository`)** được thiết kế **không phá vỡ API nội bộ, không sửa `packages/calendar-engine` và không sửa UI Components**:

```mermaid
flowchart LR
  P0["Phase 0 (S08–S10): Thiết kế sẵn RuleRepository Port\n+ Canonical JSON S07 + ERD/DDL MySQL dự phòng"] --> P1["Phase 1 (Sau Trigger / F03): Dựng MySQL Docker\n+ Chạy Prisma Migrate DDL 7 bảng DATA-REF"]
  P1 --> P2["Phase 2: Chạy Idempotent CLI Import\ntừ data/calendar/versions/* -> MySQL + Verify Checksum"]
  P2 --> P3["Phase 3: Shadow Dual-Read Parity Test\nFileRuleRepository === PrismaMySqlRuleRepository"]
  P3 --> P4["Phase 4: Cutover via Env RULE_REPO_MODE=mysql\n(Giữ RULE_REPO_MODE=file để rollback tức thì)"]
  P4 --> P5["Phase 5: Atomic Publish CLI\nCập nhật active_rule_version + Invalidate Cache S13"]
```

### Chi tiết 5 Bước Chuyển đổi An toàn
1. **Bước 1 — Khóa Hợp đồng `RuleRepository` Port (Áp dụng ngay từ MVP):**
   - Tầng `apps/web/src/server/calendar/` chỉ gọi interface:
     - `getActiveSnapshot(): Promise<Result<RuleSnapshot>>`
     - `getSnapshotByVersion(version: string): Promise<Result<RuleSnapshot>>`
   - Cả `FileRuleRepository` và `PrismaMySqlRuleRepository` đều trả về **cùng kiểu `RuleSnapshot` bất biến** đã được đặc tả trong `S07` ([data-model.md §4](../design/data-model.md)).
2. **Bước 2 — Triển khai Schema & Migration (`S09`–`S10` → `prisma/schema.prisma`):**
   - Ánh xạ 1-1 từ `S07` sang 7 bảng MySQL (`rule_sources`, `rule_versions`, `rule_version_sources`, `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`, `active_rule_version`), giữ nguyên quy tắc `Civil Date` thuần (cột `DATE` hoặc `SMALLINT`/`TINYINT`, không dùng `DATETIME`/`TIMESTAMP` cho `solar_date`).
   - Toàn bộ DDL chạy qua Prisma Migrations trong container Docker (`lichviet_migrator`).
3. **Bước 3 — Idempotent Seed/Import & Kiểm chứng Checksum:**
   - CLI đọc bộ file chuẩn từ `data/calendar/versions/<version>/`, chạy đủ **6 bước validate (`S07` §5.5)**, kiểm tra SHA-256 checksum và import vào MySQL trong một database transaction (`upsert` idempotent theo `source_key`, `version`, `rule_key`, `override_key`).
   - Chạy bộ test đối chiếu tự động (*Parity Check*): `snapshotFromFile` phải khớp từng byte/field với `snapshotFromMySql` cho toàn bộ fixture `C06`–`C12`.
4. **Bước 4 — Cutover An toàn & Rollback Tức thì (`Zero Downtime`):**
   - Dùng biến môi trường server-only `RULE_REPO_MODE=file | mysql` tại factory khởi tạo `RuleRepository`:
     - Trước cutover: chạy kiểm thử tích hợp trên staging với `RULE_REPO_MODE=mysql`.
     - Khi cutover production: bật `RULE_REPO_MODE=mysql`; giữ file `data/calendar/` trong image như **bản dự phòng khẩn cấp**. Nếu MySQL gặp lỗi không mong muốn, chỉ cần chuyển `RULE_REPO_MODE=file` và restart container `app` là hệ thống phục hồi ngay.
5. **Bước 5 — Vận hành Publish & Rollback trên MySQL:**
   - Xuất bản phiên bản mới: Import bản `published` mới → kiểm checksum & `sourceIds` → `UPDATE active_rule_version SET rule_version_id = <new_id>` trong 1 transaction → gọi endpoint/hook nội bộ invalidate cache Next.js theo `rulesVersion` (`S13`).
   - Rollback dữ liệu trên DB: trỏ `active_rule_version` về `rule_version_id` liền trước (có `status = 'published'`), đánh dấu bản lỗi thành `'retired'`, và invalidate cache.

---

## 7. Consequences (Hệ quả & Đánh đổi)

### 7.1 Nếu Chủ dự án Chọn Chế độ A (Stateless MVP — Default đề xuất `S08`)
- **Tích cực:**
  - Giảm tối đa chi phí VPS/RAM, đơn giản hóa Docker Compose (1 container `app`), loại bỏ lỗi mất kết nối DB, loại bỏ rủi ro SQLi/lộ credential và rút ngắn thời gian triển khai `F01`–`F04`.
  - Git + JSON Schema + SHA-256 manifest cung cấp lịch sử thay đổi, review PR và rollback chặt chẽ hơn so với sửa DB thủ công.
- **Đánh đổi:**
  - Mỗi lần thêm `HolidayOverride` mới hoặc bật thành phần `FR-07` phải tạo PR cập nhật `data/calendar/` và thực hiện một lần redeploy container `app` (hoặc reload manifest).
  - Cần cập nhật ghi chú tương ứng trong `decision-log.md` (`ADR-DB-001`) để thống nhất với `MASTER_DESIGN.md` v1.2 §7.2.

### 7.2 Nếu Chủ dự án Chọn Chế độ B (MySQL Reference Snapshot từ MVP — theo `MASTER_DESIGN.md` v1.2)
- **Tích cực:**
  - Nhất quán tuyệt đối với `MASTER_DESIGN.md` v1.2 §7.2; sẵn sàng hạ tầng MySQL + Prisma cho tương lai `P2` (`users`, `reminders`, `CMS`); cho phép cập nhật `HolidayOverride` / rollback `active_rule_version` qua CLI mà không cần build lại Docker image của `app`.
- **Đánh đổi:**
  - Tăng chi phí RAM/vận hành container `mysql`, bắt buộc phải phát triển và kiểm thử thêm CLI `import/publish/rollback`, backup/restore MySQL, migration test và `/healthz` DB readiness check trước khi release MVP (phát sinh thêm task DB trong Phase `F`/`R` theo `PLAN TASK.md` §3).

---

## 8. Validation (Cách Kiểm chứng Quyết định)

### 8.1 Kiểm chứng tại Giai đoạn Design (`S08` – `S15` – `G02`)
1. **Reviewer Agent kiểm định `S08`:** Đối chiếu `ADR-DB-001.md` với `MASTER_DESIGN.md` v1.2 (§7.2–§7.4), `PLAN TASK.md` (§3, §5 `S08`), `01-system-design.md` (`S06`) và `data-model.md` (`S07`).
2. **Product Owner Gate `S08`:** Chủ dự án xác nhận chọn **Chế độ A (Stateless MVP)** hay **Chế độ B (MySQL Reference Snapshot từ MVP)**.
3. **Liên kết `S09`–`S10`:** Kiểm tra ERD (`S09`) và Physical Schema (`S10`) bao phủ đủ 7 bảng `DATA-REF` và đánh dấu rõ nhóm bảng `P2` chưa triển khai ở MVP; tuyệt đối không tạo code/migration thật trước `G02`.

### 8.2 Kiểm chứng sau `G02` (Phase `F` – `Q` – `R`)
- **Với cả 2 chế độ:**
  - Kiểm tra `packages/calendar-engine` không chứa bất kỳ import `fs`, `prisma`, `mysql2` nào (ESLint boundary rule ở `F02`).
  - Kiểm tra mọi `RuleSnapshot` đều chỉ chứa bản ghi `status === "published"` có `sourceIds` hợp lệ (`S07` §5.5).
- **Nếu chạy Chế độ A:** Test `FileRuleRepository` verify checksum SHA-256 sai phải trả `DATA_UNAVAILABLE`, test rollback bằng cách đổi `activeVersion` trong `manifest.json`.
- **Nếu chạy Chế độ B (hoặc khi kích hoạt Trigger §4):**
  - Chạy `docker compose up -d` xác minh container `mysql` chỉ mở trong mạng Docker nội bộ (không bind public `3306`).
  - Chạy MySQL integration test: migration up/down, idempotent import từ `data/calendar/`, parity test `FileRuleRepository` vs `PrismaMySqlRuleRepository`, atomic rollback `active_rule_version`, test quyền user `lichviet_ro` (bị từ chối `INSERT`/`UPDATE`/`DELETE`), và diễn tập backup/restore (`mysqldump`) trước release (`R02`/`R03`).

---

## 9. Checklist Nghiệm thu `S08` & Điểm Cần Chủ Dự án Duyệt

### 9.1 Checklist Tự kiểm tra AC của `S08`
- [x] **Phân loại đủ 4 nhóm dữ liệu (`calculated`, `reference`, `content`, `user state`):** Hoàn thành tại §1.2, khẳng định không lưu ~73.000+ ngày tính toán vào DB.
- [x] **So sánh các phương án (`source-controlled files`, `MySQL`, `SQLite`, `PostgreSQL`) theo `chi phí`, `SEO`, `backup`, `update`, `future`, `bảo mật`:** Hoàn thành tại §2.
- [x] **AC 1 — ADR nêu rõ lựa chọn, điều kiện kích hoạt DB, impact bảo mật, cách chuyển đổi; Default đề xuất MVP stateless:** Hoàn thành tại §3, §4, §5, §6.
- [x] **AC 2 — Chờ Chủ dự án duyệt tại Gate `S08`:** Chủ dự án đã phê duyệt **Chế độ B (MySQL 8.x + Prisma cho 7 bảng `DATA-REF` ngay từ MVP)** ngày `2026-12-18`; chỉ thực hiện thiết kế ở `S09`–`S10`, không tạo DB thật hay code trước `G02`.

### 9.2 Tóm tắt Các Quyết định Đã Chốt tại Gate `S08` (`2026-12-18`)
1. **Chế độ B (`Accepted`):** Bật **MySQL 8.x + Prisma ORM** ngay từ MVP (chọn phiên bản cụ thể tương thích tại `F01`) cho 7 bảng `DATA-REF`; Calendar Engine tính toán động hoàn toàn; JSON versioned là nguồn import/audit, MySQL là nguồn tham chiếu runtime; Docker-first cho Next.js & MySQL.
2. **Phạm vi thiết kế tiếp theo (`S09`–`S10`):** Thiết kế đầy đủ migration, seed, index, constraint, backup/restore và rollback snapshot; chưa triển khai tài khoản, CMS, Redis hoặc queue; chưa tạo DB thật trước `G02`.
3. **Loại trừ SQLite & PostgreSQL** khỏi phạm vi MVP.
