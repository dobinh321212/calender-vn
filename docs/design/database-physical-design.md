# Thiết kế Schema Vật lý & Phương án Migration Database — Lịch Việt

- **Task ID:** `S10`
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Proposed` (Chờ Reviewer Agent kiểm định độc lập và Chủ dự án phê duyệt tại `S15` / `G02`; thiết kế vật lý dựa trên `ADR-DB-001` Chế độ B đã `Accepted` tại Gate `S08`)**
- **Phạm vi Phase:** Design Phase trước `G02` — đặc tả schema vật lý MySQL 8.x LTS + ánh xạ Prisma ORM cho **7 bảng `P0` (`DATA-REF`)** và **7 bảng dự phòng `P1`/`P2`**, gồm kiểu cột, `NULL`/`DEFAULT`, `PK`/`FK`/`UK`/`CHECK`, chiến lược index theo truy vấn, timezone/civil-date, phân quyền tối thiểu, retention, migration/seed idempotent, atomic publish/rollback, backup/restore và kế hoạch kiểm thử DB.
- **Ràng buộc Giai đoạn Design:** Tài liệu này chỉ phục vụ thiết kế & kiểm định trước `G02`. **KHÔNG** tạo `apps/web/prisma/schema.prisma`, **KHÔNG** tạo file SQL migration và **KHÔNG** khởi tạo/triển khai database thật trước khi Design Gate `G02` được Chủ dự án phê duyệt.
- **Tài liệu tham chiếu:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL, §4.1–§4.5, §7.2–§7.4, §15.3)
  - [PLAN TASK.md](../PLAN%20TASK.md) (§3, §5 `S10`, `F01`, `F03`)
  - [01-system-design.md](../01-system-design.md) & [ADR-003-004.md](../adr/ADR-003-004.md) (`S06` — `DONE`)
  - [data-model.md](./data-model.md) & [data-dictionary.md](./data-dictionary.md) (`S07` — `DONE`)
  - [holiday-rules.md](./holiday-rules.md) (`S05` — `DONE`) & [cultural-rules.md](./cultural-rules.md) (`S04` — `DONE`)
  - [ADR-DB-001.md](../adr/ADR-DB-001.md) & [decision-log.md](../project/decision-log.md) (`S08` — `DONE`, Chế độ B `Accepted`)
  - [database-erd.md](./database-erd.md) (`S09` — `DONE`)

---

## 1. Kiến trúc Vật lý Tổng quan & Quy ước MySQL 8.x / Prisma

### 1.1 Điểm Khởi đầu từ `S08` & `S09`
1. Theo [ADR-DB-001.md](../adr/ADR-DB-001.md) (đã phê duyệt **Chế độ B** tại `S08`), MVP sử dụng **MySQL 8.x LTS + Prisma ORM** chạy trong mạng Docker nội bộ (`app` + `mysql:3306`) cho đúng **7 bảng dữ liệu tham chiếu `DATA-REF` (`P0`)**:
   - `rule_versions`, `rule_sources`, `rule_version_sources`, `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`, `active_rule_version`.
2. **Tuyệt đối không lưu toàn bộ ngày lịch (`DATA-CORE`):** Không tạo bảng lưu ~73.049 ngày dương/âm (`1901–2100`). Toàn bộ `SolarDate`, `LunarDate`, `DayInfo`, `MonthGrid`, `YearOverview`, `HolidayOccurrence`, `CanChi`, `SolarTermInfo`, `HourRange` do `packages/calendar-engine` tính deterministic tại runtime từ `RuleSnapshot`.
3. **Nguồn gốc kép nhất quán:** Tập tệp JSON kiểm soát phiên bản (`data/calendar/`, đặc tả tại `S07`) là nguồn kiểm duyệt & import chính thức (và fallback `RULE_REPO_MODE=file`); MySQL là nguồn runtime đọc nhanh thông qua `PrismaMySqlRuleRepository` sau port `RuleRepository`.
4. **7 bảng mở rộng (`P1`/`P2`):** `content_articles`, `users`, `user_settings`, `reminders`, `user_devices`, `notifications`, `audit_logs` chỉ được thiết kế tham khảo vật lý ở §4 để bảo đảm lộ trình mở rộng `X03`/`X05`–`X08`, **chưa tạo bảng trong migration MVP (`F03`)**.

### 1.2 Chuẩn Lưu trữ, Collation, Timezone & Civil Date
| Hạng mục | Chuẩn Áp dụng (`MySQL 8.x LTS`) | Lý do Kỹ thuật & Bất biến |
|---|---|---|
| **Storage Engine** | `InnoDB` | Bắt buộc hỗ trợ ACID transaction (atomic publish/rollback), Foreign Key và row-level locking. |
| **Charset & Collation** | `CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci` *(khuyến nghị mặc định MySQL 8.x; hoặc `utf8mb4_unicode_ci` nếu tương thích rộng)* | Lưu chuẩn tiếng Việt có dấu đầy đủ (`title`, `short_note`, `changelog`, `payload_json`), hỗ trợ so sánh/tìm kiếm không phân biệt hoa thường cho Unicode 9.0 (`D-S10-02`). |
| **Cấu hình Timezone DB** | Container `mysql` cấu hình `TZ=UTC` và `--default-time-zone='+00:00'`; Prisma kết nối theo UTC | Toàn bộ cột `DATETIME(3)` lưu **UTC Instant** thuần túy, không phụ thuộc DST hay múi giờ máy host. |
| **Tách biệt Civil Date (`S07` §3)** | Dùng `DATE` (cho `accessed_on`, `reviewed_on`, `solar_date`), `SMALLINT UNSIGNED` (cho `year`), `TINYINT UNSIGNED` (cho `month`, `day`) | **Cấm** dùng `DATETIME`/`TIMESTAMP` cho `solar_date`, `accessed_on`, `reviewed_on` hoặc `holidays`. Không thực hiện chuyển đổi timezone trên các cột Civil Date này; đọc/ghi thẳng bộ ba `(year, month, day)`. |
| **Tháng nhuận Âm lịch** | `month` luôn trong `1..12` (hoặc `NULL` khi `lunar-monthly`); dùng `leap_month_policy` hoặc `is_leap_month` (`BOOLEAN`/`TINYINT(1)`) | **Cấm tuyệt đối `month = 13`** ở cả `P0` (`holiday_rules`) và `P2` (`reminders`). |
| **Khóa chính (`PK`)** | `BIGINT UNSIGNED AUTO_INCREMENT` (trừ `rule_version_sources` dùng composite PK và `active_rule_version` dùng `TINYINT UNSIGNED` singleton `1`) | Nhỏ gọn (`8 bytes`), tuần tự cho InnoDB clustered index, khớp `@db.UnsignedBigInt` trong Prisma (`BigInt` trong TS). |
| **Cách triển khai `CHECK` với Prisma** | MySQL `8.0.16+` thực thi đầy đủ `CHECK` constraints (và `8.0.17+` hỗ trợ JSON `CHECK` như `JSON_TYPE`/`JSON_LENGTH`); Prisma DSL không khai báo trực tiếp `CHECK` tùy ý | Khi triển khai ở `F03`, sinh SQL bằng `prisma migrate dev --create-only`, sau đó **bổ sung thủ công các câu lệnh `CONSTRAINT chk_*` và `GRANT` vào file `migration.sql`** trước khi chạy `prisma migrate deploy`! |

---

## 2. Đặc tả Vật lý 7 Bảng `P0` — MVP Reference Data (`DATA-REF`)

### 2.1 `rule_versions` — Snapshot Phiên bản Quy tắc Bất biến
- **Mục đích:** Lưu registry các phiên bản snapshot (`ReleaseManifest.versions[]` trong `S07`), phạm vi năm hỗ trợ/kiểm chứng và checksum SHA-256.
- **Cardinality & Quan hệ:** `1 : N` với `rule_version_sources`, `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`; `1 : 0..1` với `active_rule_version`.
- **Ownership & Lifecycle:** Release Maintainer qua CLI (`lichviet_migrator`). Vòng đời: `draft` → `published` → `retired`. Bản ghi `published` không được sửa đổi dữ liệu quy tắc con.
- **Retention:** Giữ toàn bộ bản `published` và tối thiểu `5` phiên bản lịch sử gần nhất (hoặc không xóa) để phục vụ rollback & audit; bản `draft` lỗi chưa từng publish có thể xóa sạch qua CLI khi re-import.

| Cột (`Column`) | Kiểu MySQL 8.x | Ánh xạ Prisma (`F03`) | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | `BigInt @id @default(autoincrement()) @db.UnsignedBigInt` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Surrogate ID nội bộ. |
| `version` | `VARCHAR(64)` | `String @unique @db.VarChar(64)` | `NOT NULL` | — | `UK(version)`; regex `^[a-z0-9-]+-[0-9]{4}\.[0-9]+(-[a-z0-9.]+)?$` | Mã snapshot duy nhất (vd: `vn-cal-2026.1`). |
| `schema_version` | `VARCHAR(32)` | `String @db.VarChar(32)` | `NOT NULL` | — | SemVer `^\d+\.\d+\.\d+$` | Phiên bản JSON schema lúc import (vd: `1.0.0`). |
| `engine_compatibility` | `VARCHAR(64)` | `String @db.VarChar(64)` | `NOT NULL` | — | Non-empty string | SemVer range của Calendar Engine (vd: `>=1.0.0 <2.0.0`). |
| `status` | `ENUM('draft','published','retired')` | `RuleLifecycleStatus` | `NOT NULL` | `'draft'` | Enum 3 giá trị | Trạng thái vòng đời; chỉ `published` được active runtime. |
| `checksum_sha256` | `CHAR(71)` | `String @db.Char(71)` | `NOT NULL` | — | `CHECK (checksum_sha256 REGEXP '^sha256:[a-f0-9]{64}$')` | Chuỗi `"sha256:<64-hex>"` tổng hợp toàn bộ file version. |
| `files_manifest_json` | `JSON` | `Json` | `NOT NULL` | — | `CHECK (JSON_TYPE(files_manifest_json) = 'OBJECT')` | Map `<relativePath> -> sha256:<64-hex>` từ `manifest.json`. |
| `min_solar_year` | `SMALLINT UNSIGNED` | `Int @db.UnsignedSmallInt` | `NOT NULL` | — | `CHECK (min_solar_year BETWEEN 1900 AND 2100)` | Năm dương bắt đầu phạm vi hỗ trợ đề xuất. |
| `max_solar_year` | `SMALLINT UNSIGNED` | `Int @db.UnsignedSmallInt` | `NOT NULL` | — | `CHECK (max_solar_year BETWEEN 1900 AND 2100 AND max_solar_year >= min_solar_year)` | Năm dương kết thúc phạm vi hỗ trợ. |
| `verified_min_solar_year` | `SMALLINT UNSIGNED` | `Int? @db.UnsignedSmallInt` | `NULL` | `NULL` | `CHECK` (cả 2 null hoặc nằm trong `[min, max]`) | `NULL` trước khi pass `C03`–`C05` & `Q01`. |
| `verified_max_solar_year` | `SMALLINT UNSIGNED` | `Int? @db.UnsignedSmallInt` | `NULL` | `NULL` | `CHECK (verified_max_solar_year >= verified_min_solar_year)` | Năm dương kết thúc đã đối chiếu fixture độc lập. |
| `changelog` | `TEXT` | `String @db.Text` | `NOT NULL` | — | Non-empty (`CHAR_LENGTH(TRIM(changelog)) > 0`) | Mô tả thay đổi của phiên bản. |
| `published_at` | `DATETIME(3)` | `DateTime? @db.DateTime(3)` | `NULL` | `NULL` | UTC Instant; bắt buộc `NOT NULL` khi `status = 'published'` | Thời điểm phát hành snapshot (UTC). |
| `retired_at` | `DATETIME(3)` | `DateTime? @db.DateTime(3)` | `NULL` | `NULL` | UTC Instant; bắt buộc `NOT NULL` khi `status = 'retired'` | Thời điểm ngưng hiệu lực snapshot (UTC). |
| `created_at` | `DATETIME(3)` | `DateTime @default(now()) @db.DateTime(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC Instant | Thời điểm import bản ghi vào MySQL. |

### 2.2 `rule_sources` — Danh mục Nguồn Chứng minh (`Provenance`)
- **Mục đích:** Lưu danh mục văn bản quy phạm pháp luật, thông báo Nhà nước, nguồn thiên văn và tài liệu biên tập làm căn cứ kiểm chứng cho `RuleVersion`, `HolidayRule`, `HolidayOverride` và `CulturalRuleSet`.
- **Cardinality & Quan hệ:** `1 : N` với `rule_version_sources` và `holiday_overrides` (`primary_source_id`); `1 : 0..N` với `content_articles` (`P1`/`P2`).
- **Ownership & Lifecycle:** Nhóm biên tập & System Maintainer qua PR `sources.json` + CLI `lichviet_migrator`. Vòng đời: `draft` → `published` → `retired`.
- **Retention:** Không xóa cứng khi đã được bất kỳ `rule_versions` nào tham chiếu (`ON DELETE RESTRICT`).

| Cột (`Column`) | Kiểu MySQL 8.x | Ánh xạ Prisma (`F03`) | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | `BigInt @id @default(autoincrement()) @db.UnsignedBigInt` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Surrogate ID nội bộ. |
| `source_key` | `VARCHAR(96)` | `String @unique @db.VarChar(96)` | `NOT NULL` | — | `UK(source_key)`; regex `^src-[a-z0-9-]+$` | Khóa nghiệp vụ ổn định (vd: `src-vn-labor-code-2019`). |
| `title` | `VARCHAR(255)` | `String @db.VarChar(255)` | `NOT NULL` | — | `CHAR_LENGTH(TRIM(title)) >= 3` | Tên văn bản/nguồn tham khảo. |
| `publisher` | `VARCHAR(191)` | `String @db.VarChar(191)` | `NOT NULL` | — | `CHAR_LENGTH(TRIM(publisher)) >= 2` | Cơ quan ban hành / tổ chức / tác giả. |
| `source_type` | `ENUM('legal-statute','gov-announcement','astronomical-ephemeris','editorial-reference')` | `RuleSourceType` | `NOT NULL` | — | Enum 4 giá trị | Phân loại pháp lý nguồn (`S05`/`S07`). |
| `version` | `VARCHAR(64)` | `String @db.VarChar(64)` | `NOT NULL` | — | Non-empty | Số hiệu văn bản (`45/2019/QH14`, `9441/TB-BNV`) hoặc version thư viện. |
| `license` | `VARCHAR(191)` | `String @db.VarChar(191)` | `NOT NULL` | — | `CHAR_LENGTH(TRIM(license)) >= 3` | Điều khoản bản quyền / phạm vi được phép sử dụng. |
| `reference_url` | `VARCHAR(512)` | `String? @db.VarChar(512)` | `NULL` | `NULL` | URL `https://...` hoặc trích dẫn ấn phẩm | Liên kết / trích dẫn tra cứu. |
| `accessed_on` | `DATE` | `DateTime @db.Date` | `NOT NULL` | — | **Civil Date** `YYYY-MM-DD` (không TZ) | Ngày kiểm tra/truy cập nguồn (`RuleSource.accessedAt`). |
| `reviewed_on` | `DATE` | `DateTime? @db.Date` | `NULL` | `NULL` | **Civil Date**; `reviewed_on >= accessed_on`; bắt buộc `NOT NULL` khi `published` | Ngày nghiệm thu nguồn (`RuleSource.reviewedAt`). |
| `reviewed_by` | `VARCHAR(128)` | `String? @db.VarChar(128)` | `NULL` | `NULL` | Non-empty nếu có | Người/phiên duyệt nguồn. |
| `status` | `ENUM('draft','published','retired')` | `RuleLifecycleStatus` | `NOT NULL` | `'draft'` | Enum 3 giá trị | Chỉ nguồn `published` được gắn cho rule `published`. |
| `created_at` | `DATETIME(3)` | `DateTime @default(now()) @db.DateTime(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC Instant | Thời điểm tạo bản ghi DB. |
| `updated_at` | `DATETIME(3)` | `DateTime @updatedAt @db.DateTime(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC Instant (`ON UPDATE CURRENT_TIMESTAMP(3)`) | Thời điểm cập nhật bản ghi DB. |

### 2.3 `rule_version_sources` — Bảng Nối M:N `RuleVersion` ↔ `RuleSource`
- **Mục đích:** Chuẩn hóa quan hệ nhiều-nhiều giữa `rule_versions` và `rule_sources`, bảo đảm mọi nguồn được trích dẫn trong 1 phiên bản đều được liên kết chặt bằng Foreign Key.
- **Cardinality & Quan hệ:** Hợp thành `M : N` giữa `rule_versions` và `rule_sources`.
- **Ownership & Lifecycle:** Release Maintainer qua CLI import; tạo đồng thời trong transaction import.
- **Retention:** Giữ cùng vòng đời với `rule_versions` (`ON DELETE RESTRICT` trên bản `published`).

| Cột (`Column`) | Kiểu MySQL 8.x | Ánh xạ Prisma (`F03`) | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|---|
| `rule_version_id` | `BIGINT UNSIGNED` | `BigInt @db.UnsignedBigInt` | `NOT NULL` | — | Composite `PK(rule_version_id, rule_source_id)`, `FK -> rule_versions(id)` (`ON DELETE RESTRICT`) | Khóa ngoại tới phiên bản quy tắc. |
| `rule_source_id` | `BIGINT UNSIGNED` | `BigInt @db.UnsignedBigInt` | `NOT NULL` | — | Composite `PK`, `FK -> rule_sources(id)` (`ON DELETE RESTRICT`) | Khóa ngoại tới nguồn chứng minh. |
| `is_primary` | `TINYINT(1)` | `Boolean @default(false)` | `NOT NULL` | `0` | Boolean (`0 \| 1`) | `1` nếu nằm trong `RuleVersion.sourceIds` cấp manifest. |

### 2.4 `holiday_rules` — Quy tắc Ngày Lễ Nền (`HolidayRule`)
- **Mục đích:** Lưu quy tắc ngày lễ dương lịch, ngày lễ âm lịch cố định hằng năm và mốc lặp hằng tháng âm lịch (`Mùng 1`, `Rằm`) theo từng `rule_version_id`.
- **Cardinality & Quan hệ:** `N : 1` tới `rule_versions`.
- **Ownership & Lifecycle:** Editorial / System Maintainer qua PR `holiday-rules.json` + CLI. Bất biến sau khi `rule_versions.status = 'published'`.
- **Retention:** Gắn chặt với `rule_version_id` (`ON DELETE RESTRICT`).

| Cột (`Column`) | Kiểu MySQL 8.x | Ánh xạ Prisma (`F03`) | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | `BigInt @id @default(autoincrement()) @db.UnsignedBigInt` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Surrogate ID nội bộ. |
| `rule_version_id` | `BIGINT UNSIGNED` | `BigInt @db.UnsignedBigInt` | `NOT NULL` | — | `FK -> rule_versions(id)` (`ON DELETE RESTRICT`); `UK(rule_version_id, rule_key)` | Snapshot sở hữu bản ghi. |
| `rule_key` | `VARCHAR(96)` | `String @db.VarChar(96)` | `NOT NULL` | — | `UK(rule_version_id, rule_key)`; regex `^[a-z0-9-]+$` | Khóa nghiệp vụ ổn định (vd: `vn-gio-to-hung-vuong`). |
| `title` | `VARCHAR(191)` | `String @db.VarChar(191)` | `NOT NULL` | — | `CHAR_LENGTH(TRIM(title)) > 0` | Tên ngày lễ chuẩn tiếng Việt. |
| `short_note` | `VARCHAR(512)` | `String? @db.VarChar(512)` | `NULL` | `NULL` | Chuỗi 1 câu tự biên tập | Ghi chú ngắn hiển thị trên UI (`SCR-02`/`SCR-06`). |
| `basis` | `ENUM('solar','lunar')` | `HolidayRuleBasis` | `NOT NULL` | — | Enum `solar \| lunar` | Hệ lịch gốc của quy tắc. |
| `recurrence` | `ENUM('annual','lunar-monthly')` | `HolidayRecurrence` | `NOT NULL` | `'annual'` | `recurrence='lunar-monthly'` ⇒ `basis='lunar' AND month IS NULL` | Tần suất lặp lại. |
| `month` | `TINYINT UNSIGNED` | `Int? @db.UnsignedTinyInt` | `NULL` | `NULL` | `CHECK (month IS NULL OR month BETWEEN 1 AND 12)` (**CẤM `13`**); `annual` ⇒ `NOT NULL` | Tháng dương hoặc tháng âm (`1..12`), `NULL` khi `lunar-monthly`. |
| `day` | `TINYINT UNSIGNED` | `Int @db.UnsignedTinyInt` | `NOT NULL` | — | `CHECK ((basis='solar' AND day BETWEEN 1 AND 31) OR (basis='lunar' AND day BETWEEN 1 AND 30))` | Ngày dương (`1..31`) hoặc ngày âm (`1..30`). |
| `category` | `ENUM('public-holiday','commemoration','tradition')` | `HolidayCategory` | `NOT NULL` | — | Enum 3 nhóm (`AC-06`) | Phân loại lễ chính thức / kỷ niệm / truyền thống. |
| `leap_month_policy` | `ENUM('regular-only','leap-only','both')` | `LeapMonthPolicy` | `NOT NULL` | `'regular-only'` | Enum 3 giá trị | Chính sách xử lý tháng nhuận âm lịch. |
| `significance` | `ENUM('major','standard','monthly-observance')` | `HolidaySignificance` | `NOT NULL` | `'standard'` | Enum 3 mức | Điều khiển lọc ở `YearOverview` & `SCR-06`. |
| `is_official_day_off` | `TINYINT(1)` | `Boolean @default(false)` | `NOT NULL` | `0` | `CHECK (category = 'public-holiday' OR is_official_day_off = 0)` | Chỉ `1` khi là ngày nghỉ luật định (`AC-06.3`). |
| `effective_from_year` | `SMALLINT UNSIGNED` | `Int? @db.UnsignedSmallInt` | `NULL` | `NULL` | `CHECK (effective_from_year IS NULL OR effective_from_year BETWEEN 1900 AND 2100)` | Năm dương bắt đầu hiệu lực (vd: `2007` cho Giỗ Tổ). |
| `effective_to_year` | `SMALLINT UNSIGNED` | `Int? @db.UnsignedSmallInt` | `NULL` | `NULL` | `CHECK (effective_to_year IS NULL OR (effective_to_year BETWEEN 1900 AND 2100 AND (effective_from_year IS NULL OR effective_to_year >= effective_from_year)))` | Năm dương kết thúc hiệu lực. |
| `source_keys_json` | `JSON` | `Json` | `NOT NULL` | — | `CHECK (JSON_TYPE(source_keys_json)='ARRAY' AND JSON_LENGTH(source_keys_json)>=1)` | Mảng `sourceIds[]` đã verify có trong `rule_version_sources`. |
| `status` | `ENUM('draft','published','retired')` | `RuleLifecycleStatus` | `NOT NULL` | `'draft'` | Enum 3 giá trị | Engine runtime chỉ đọc `status = 'published'`. |
| `created_at` | `DATETIME(3)` | `DateTime @default(now()) @db.DateTime(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC Instant | Thời điểm import bản ghi. |

### 2.5 `holiday_overrides` — Điều chỉnh Lịch Nghỉ Chính thức Theo Năm (`HolidayOverride`)
- **Mục đích:** Lưu các ngày nghỉ Tết kéo dài, nghỉ liền kề Quốc khánh, nghỉ bù hoặc ngày làm việc bù hoán đổi theo văn bản Nhà nước từng năm dương lịch.
- **Cardinality & Quan hệ:** `N : 1` tới `rule_versions` và `N : 1` tới `rule_sources` (`primary_source_id`).
- **Ownership & Lifecycle:** Editorial / System Maintainer qua PR `holiday-overrides/<YYYY>.json` + CLI; bất biến sau khi `rule_versions` chuyển `published`.
- **Retention:** Gắn chặt với `rule_version_id` (`ON DELETE RESTRICT`).

| Cột (`Column`) | Kiểu MySQL 8.x | Ánh xạ Prisma (`F03`) | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | `BigInt @id @default(autoincrement()) @db.UnsignedBigInt` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Surrogate ID nội bộ. |
| `rule_version_id` | `BIGINT UNSIGNED` | `BigInt @db.UnsignedBigInt` | `NOT NULL` | — | `FK -> rule_versions(id)` (`ON DELETE RESTRICT`); `UK(rule_version_id, override_key)` | Snapshot sở hữu bản ghi. |
| `primary_source_id` | `BIGINT UNSIGNED` | `BigInt @db.UnsignedBigInt` | `NOT NULL` | — | `FK -> rule_sources(id)` (`ON DELETE RESTRICT`) | Khóa ngoại tới văn bản/công văn nguồn chính. |
| `override_key` | `VARCHAR(96)` | `String @db.VarChar(96)` | `NOT NULL` | — | `UK(rule_version_id, override_key)`; regex `^[a-z0-9-]+$` | Khóa duy nhất theo năm (vd: `vn-2026-tet-29-chap`). |
| `target_year` | `SMALLINT UNSIGNED` | `Int @db.UnsignedSmallInt` | `NOT NULL` | — | `CHECK (target_year BETWEEN 1900 AND 2100)` | Năm dương lịch áp dụng override. |
| `override_type` | `ENUM('add-day-off','replace-rule','cancel','annotate-swap')` | `HolidayOverrideType` | `NOT NULL` | — | `replace-rule`/`cancel` ⇒ `target_rule_key IS NOT NULL` | Loại điều chỉnh (`S05`). |
| `target_rule_key` | `VARCHAR(96)` | `String? @db.VarChar(96)` | `NULL` | `NULL` | Regex `^[a-z0-9-]+$` nếu khác `NULL` | Khóa rule nền bị thay thế/hủy (nếu có). |
| `title` | `VARCHAR(191)` | `String @db.VarChar(191)` | `NOT NULL` | — | `CHAR_LENGTH(TRIM(title)) > 0` | Tiêu đề hiển thị theo thông báo Nhà nước. |
| `solar_date` | `DATE` | `DateTime @db.Date` | `NOT NULL` | — | **Civil Date**; `CHECK (YEAR(solar_date) = target_year)` | Ngày dương lịch thực tế (`YYYY-MM-DD`, không TZ). |
| `category` | `ENUM('public-holiday','commemoration','tradition')` | `HolidayCategory` | `NOT NULL` | `'public-holiday'` | Enum 3 nhóm | Nhóm phân loại sự kiện. |
| `significance` | `ENUM('major','standard','monthly-observance')` | `HolidaySignificance` | `NOT NULL` | `'major'` | Enum 3 mức | Độ ưu tiên hiển thị. |
| `is_official_day_off` | `TINYINT(1)` | `Boolean @default(false)` | `NOT NULL` | `0` | `CHECK (override_type NOT IN ('cancel','annotate-swap') OR is_official_day_off = 0)` | Bắt buộc `0` với `cancel` & `annotate-swap`. |
| `applies_to` | `ENUM('all','public-sector','note-enterprise')` | `OfficialDayOffScope?` | `NULL` | `NULL` | Enum 3 phạm vi | Phân tách khối công chức vs doanh nghiệp. |
| `announcement_ref` | `VARCHAR(128)` | `String @db.VarChar(128)` | `NOT NULL` | — | `CHAR_LENGTH(TRIM(announcement_ref)) > 0` | Số hiệu công văn bắt buộc (vd: `Thông báo 9441/TB-BNV`). |
| `source_keys_json` | `JSON` | `Json` | `NOT NULL` | — | `CHECK (JSON_TYPE(source_keys_json)='ARRAY' AND JSON_LENGTH(source_keys_json)>=1)` | Bảo toàn mảng `sourceIds[]` khi map sang `RuleSnapshot`. |
| `status` | `ENUM('draft','published','retired')` | `RuleLifecycleStatus` | `NOT NULL` | `'draft'` | Enum 3 giá trị | Engine runtime chỉ đọc `status = 'published'`. |
| `created_at` | `DATETIME(3)` | `DateTime @default(now()) @db.DateTime(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC Instant | Thời điểm import bản ghi. |

### 2.6 `calendar_rule_sets` — Cấu hình `FR-07` (`CulturalRuleSet`)
- **Mục đích:** Lưu cờ kích hoạt, quy ước (`vn-canchi-tet-lunar-v1` vs `tietkhi`, `H1` vs `H2`), disclaimer chuẩn và danh sách nguồn cho 3 thành phần `FR-07` (`canChi`, `solarTerm`, `auspiciousHours`).
- **Cardinality & Quan hệ:** `N : 1` tới `rule_versions` (`1 : 1` cho `rule_type = 'cultural-bundle'` ở MVP).
- **Ownership & Lifecycle:** Editorial / System Maintainer qua `cultural-rules.json` + CLI; chỉ bật `enabled = true` sau khi đạt đủ 4 điều kiện Gate `FR-07` (`ADR-016`, `ADR-008`).
- **Retention:** Bất biến theo `rule_version_id` (`ON DELETE RESTRICT`).

| Cột (`Column`) | Kiểu MySQL 8.x | Ánh xạ Prisma (`F03`) | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | `BigInt @id @default(autoincrement()) @db.UnsignedBigInt` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Surrogate ID nội bộ. |
| `rule_version_id` | `BIGINT UNSIGNED` | `BigInt @db.UnsignedBigInt` | `NOT NULL` | — | `FK -> rule_versions(id)` (`ON DELETE RESTRICT`); `UK(rule_version_id, rule_type)` | Snapshot sở hữu bản ghi. |
| `rule_type` | `ENUM('cultural-bundle','can-chi','solar-term','auspicious-hours')` | `CalendarRuleSetType` | `NOT NULL` | `'cultural-bundle'` | `UK(rule_version_id, rule_type)` | MVP dùng `cultural-bundle` khớp `cultural-rules.json`. |
| `status` | `ENUM('draft','published','retired')` | `RuleLifecycleStatus` | `NOT NULL` | `'draft'` | Enum 3 giá trị | Nếu không phải `published` ⇒ `FR-07` trả `unavailable`. |
| `payload_json` | `JSON` | `Json` | `NOT NULL` | — | `CHECK (JSON_TYPE(payload_json) = 'OBJECT')` | Toàn bộ object `CulturalRuleSet` đã validate JSON Schema. |
| `checksum_sha256` | `CHAR(71)` | `String @db.Char(71)` | `NOT NULL` | — | `CHECK (checksum_sha256 REGEXP '^sha256:[a-f0-9]{64}$')` | Checksum SHA-256 của `cultural-rules.json`. |
| `source_keys_json` | `JSON` | `Json` | `NOT NULL` | — | `CHECK (JSON_TYPE(source_keys_json) = 'ARRAY')` *(có thể rỗng `[]` khi mọi cờ `FR-07` đang tắt `enabled=false`)* | Hợp nhất `sourceIds` đã publish của `FR-07`. |
| `created_at` | `DATETIME(3)` | `DateTime @default(now()) @db.DateTime(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC Instant | Thời điểm import bản ghi. |

### 2.7 `active_rule_version` — Con trỏ Atomic Runtime (`Singleton`)
- **Mục đích:** Bảng singleton đúng **1 dòng** (`singleton_key = 1`) giúp app runtime xác định phiên bản `RuleVersion` đang hoạt động chỉ bằng 1 truy vấn ổn định và hỗ trợ atomic publish / instant rollback.
- **Cardinality & Quan hệ:** `1 : 1` tới `rule_versions` (`rule_version_id`) và `0..1 : 1` tới `rule_versions` (`previous_version_id`).
- **Ownership & Lifecycle:** Chỉ CLI `lichviet_migrator` cập nhật trong transaction; `lichviet_ro` chỉ `SELECT`.
- **Retention:** Đúng 1 bản ghi xuyên suốt vòng đời hệ thống.

| Cột (`Column`) | Kiểu MySQL 8.x | Ánh xạ Prisma (`F03`) | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|---|
| `singleton_key` | `TINYINT UNSIGNED` | `Int @id @default(1) @db.UnsignedTinyInt` | `NOT NULL` | `1` | `PK`; `CHECK (singleton_key = 1)` | Khóa cứng chỉ cho phép duy nhất 1 dòng. |
| `rule_version_id` | `BIGINT UNSIGNED` | `BigInt @unique @db.UnsignedBigInt` | `NOT NULL` | — | `UK(rule_version_id)`, `FK -> rule_versions(id)` (`ON DELETE RESTRICT`) | Phiên bản `published` đang phục vụ traffic. |
| `previous_version_id` | `BIGINT UNSIGNED` | `BigInt? @db.UnsignedBigInt` | `NULL` | `NULL` | `FK -> rule_versions(id)` (`ON DELETE SET NULL`) | Phiên bản liền trước để hỗ trợ rollback tức thì. |
| `activated_at` | `DATETIME(3)` | `DateTime @default(now()) @db.DateTime(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC Instant | Thời điểm chuyển con trỏ active gần nhất. |
| `activated_by` | `VARCHAR(128)` | `String @db.VarChar(128)` | `NOT NULL` | — | Non-empty string | Định danh operator / CI job thực hiện publish/rollback. |

### 2.8 Xử lý Điểm Nối `S09` (`D-S10-01`: Bảo toàn 7 Bảng vs `sourceIds[]`)
- Để giữ đúng **7 bảng `DATA-REF`** đã chốt tại `ADR-DB-001` (`S08`), `holiday_rules`, `holiday_overrides` và `calendar_rule_sets` lưu `source_keys_json` (bảo toàn 100% mảng `sourceIds[]` khi trả `RuleSnapshot`), kết hợp `rule_version_sources` (khóa ngoại cấp snapshot) và `holiday_overrides.primary_source_id` (khóa ngoại bắt buộc tới văn bản Nhà nước).
- Validator 6 bước lúc import (`F03`) đảm bảo mọi phần tử trong `source_keys_json` của bản ghi `published` phải tồn tại trong `rule_version_sources` và có `rule_sources.status = 'published'`.
- Nếu ở `P2` (`X05`) phát sinh nhu cầu truy vấn SQL ngược trực tiếp `"một source_key đang gắn vào những holiday_rule nào"` ở tần suất cao, sẽ bổ sung bảng nối `holiday_rule_sources` trong migration `X05` mà không làm đổi cấu trúc `RuleSnapshot`.

---

## 3. Tham khảo DDL SQL Đề xuất cho 7 Bảng `P0` (Chỉ dùng làm Spec cho `F03` sau `G02`)

> **Cảnh báo Gate `G02`:** Khối SQL dưới đây là **đặc tả tham khảo thiết kế (`S10`)** dùng để đối chiếu khi khởi tạo `prisma/schema.prisma` và custom `migration.sql` tại `F03` sau `G02`. Không thực thi DDL này trước khi `G02` được duyệt.

```sql
-- Design Reference Only (MySQL 8.x LTS, InnoDB, utf8mb4, UTC session)
-- Do NOT execute or create migration files prior to Design Gate G02 approval.

CREATE TABLE rule_versions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  version VARCHAR(64) NOT NULL,
  schema_version VARCHAR(32) NOT NULL,
  engine_compatibility VARCHAR(64) NOT NULL,
  status ENUM('draft', 'published', 'retired') NOT NULL DEFAULT 'draft',
  checksum_sha256 CHAR(71) NOT NULL,
  files_manifest_json JSON NOT NULL,
  min_solar_year SMALLINT UNSIGNED NOT NULL,
  max_solar_year SMALLINT UNSIGNED NOT NULL,
  verified_min_solar_year SMALLINT UNSIGNED NULL,
  verified_max_solar_year SMALLINT UNSIGNED NULL,
  changelog TEXT NOT NULL,
  published_at DATETIME(3) NULL,
  retired_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_rule_versions_version (version),
  KEY idx_rule_versions_status_published (status, published_at),
  CONSTRAINT chk_rv_checksum CHECK (checksum_sha256 REGEXP '^sha256:[a-f0-9]{64}$'),
  CONSTRAINT chk_rv_files_obj CHECK (JSON_TYPE(files_manifest_json) = 'OBJECT'),
  CONSTRAINT chk_rv_supported_range CHECK (
    min_solar_year BETWEEN 1900 AND 2100
    AND max_solar_year BETWEEN 1900 AND 2100
    AND max_solar_year >= min_solar_year
  ),
  CONSTRAINT chk_rv_verified_range CHECK (
    (verified_min_solar_year IS NULL AND verified_max_solar_year IS NULL)
    OR (
      verified_min_solar_year IS NOT NULL
      AND verified_max_solar_year IS NOT NULL
      AND verified_min_solar_year >= min_solar_year
      AND verified_max_solar_year <= max_solar_year
      AND verified_max_solar_year >= verified_min_solar_year
    )
  ),
  CONSTRAINT chk_rv_lifecycle_ts CHECK (
    (status <> 'published' OR published_at IS NOT NULL)
    AND (status <> 'retired' OR retired_at IS NOT NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE rule_sources (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  source_key VARCHAR(96) NOT NULL,
  title VARCHAR(255) NOT NULL,
  publisher VARCHAR(191) NOT NULL,
  source_type ENUM('legal-statute', 'gov-announcement', 'astronomical-ephemeris', 'editorial-reference') NOT NULL,
  version VARCHAR(64) NOT NULL,
  license VARCHAR(191) NOT NULL,
  reference_url VARCHAR(512) NULL,
  accessed_on DATE NOT NULL,
  reviewed_on DATE NULL,
  reviewed_by VARCHAR(128) NULL,
  status ENUM('draft', 'published', 'retired') NOT NULL DEFAULT 'draft',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_rule_sources_key (source_key),
  KEY idx_rule_sources_status_type (status, source_type),
  CONSTRAINT chk_rs_key_fmt CHECK (source_key REGEXP '^src-[a-z0-9-]+$'),
  CONSTRAINT chk_rs_reviewed_dates CHECK (reviewed_on IS NULL OR reviewed_on >= accessed_on),
  CONSTRAINT chk_rs_published_review CHECK (status <> 'published' OR reviewed_on IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE rule_version_sources (
  rule_version_id BIGINT UNSIGNED NOT NULL,
  rule_source_id BIGINT UNSIGNED NOT NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (rule_version_id, rule_source_id),
  KEY idx_rvs_source_id (rule_source_id),
  CONSTRAINT fk_rvs_version FOREIGN KEY (rule_version_id) REFERENCES rule_versions (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_rvs_source FOREIGN KEY (rule_source_id) REFERENCES rule_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE holiday_rules (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  rule_version_id BIGINT UNSIGNED NOT NULL,
  rule_key VARCHAR(96) NOT NULL,
  title VARCHAR(191) NOT NULL,
  short_note VARCHAR(512) NULL,
  basis ENUM('solar', 'lunar') NOT NULL,
  recurrence ENUM('annual', 'lunar-monthly') NOT NULL DEFAULT 'annual',
  month TINYINT UNSIGNED NULL,
  day TINYINT UNSIGNED NOT NULL,
  category ENUM('public-holiday', 'commemoration', 'tradition') NOT NULL,
  leap_month_policy ENUM('regular-only', 'leap-only', 'both') NOT NULL DEFAULT 'regular-only',
  significance ENUM('major', 'standard', 'monthly-observance') NOT NULL DEFAULT 'standard',
  is_official_day_off TINYINT(1) NOT NULL DEFAULT 0,
  effective_from_year SMALLINT UNSIGNED NULL,
  effective_to_year SMALLINT UNSIGNED NULL,
  source_keys_json JSON NOT NULL,
  status ENUM('draft', 'published', 'retired') NOT NULL DEFAULT 'draft',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_holiday_rules_ver_key (rule_version_id, rule_key),
  KEY idx_holiday_rules_ver_status (rule_version_id, status),
  CONSTRAINT fk_hr_version FOREIGN KEY (rule_version_id) REFERENCES rule_versions (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_hr_key_fmt CHECK (rule_key REGEXP '^[a-z0-9-]+$'),
  CONSTRAINT chk_hr_no_month_13 CHECK (month IS NULL OR month BETWEEN 1 AND 12),
  CONSTRAINT chk_hr_recurrence_month CHECK (
    (recurrence = 'annual' AND month IS NOT NULL)
    OR (recurrence = 'lunar-monthly' AND basis = 'lunar' AND month IS NULL)
  ),
  CONSTRAINT chk_hr_day_bounds CHECK (
    (basis = 'solar' AND day BETWEEN 1 AND 31)
    OR (basis = 'lunar' AND day BETWEEN 1 AND 30)
  ),
  CONSTRAINT chk_hr_day_off_category CHECK (category = 'public-holiday' OR is_official_day_off = 0),
  CONSTRAINT chk_hr_effective_years CHECK (
    (effective_from_year IS NULL OR effective_from_year BETWEEN 1900 AND 2100)
    AND (effective_to_year IS NULL OR effective_to_year BETWEEN 1900 AND 2100)
    AND (effective_from_year IS NULL OR effective_to_year IS NULL OR effective_to_year >= effective_from_year)
  ),
  CONSTRAINT chk_hr_sources_nonempty CHECK (
    JSON_TYPE(source_keys_json) = 'ARRAY' AND JSON_LENGTH(source_keys_json) >= 1
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE holiday_overrides (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  rule_version_id BIGINT UNSIGNED NOT NULL,
  primary_source_id BIGINT UNSIGNED NOT NULL,
  override_key VARCHAR(96) NOT NULL,
  target_year SMALLINT UNSIGNED NOT NULL,
  override_type ENUM('add-day-off', 'replace-rule', 'cancel', 'annotate-swap') NOT NULL,
  target_rule_key VARCHAR(96) NULL,
  title VARCHAR(191) NOT NULL,
  solar_date DATE NOT NULL,
  category ENUM('public-holiday', 'commemoration', 'tradition') NOT NULL DEFAULT 'public-holiday',
  significance ENUM('major', 'standard', 'monthly-observance') NOT NULL DEFAULT 'major',
  is_official_day_off TINYINT(1) NOT NULL DEFAULT 0,
  applies_to ENUM('all', 'public-sector', 'note-enterprise') NULL,
  announcement_ref VARCHAR(128) NOT NULL,
  source_keys_json JSON NOT NULL,
  status ENUM('draft', 'published', 'retired') NOT NULL DEFAULT 'draft',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_holiday_overrides_ver_key (rule_version_id, override_key),
  KEY idx_holiday_overrides_ver_year_status (rule_version_id, target_year, status),
  KEY idx_holiday_overrides_ver_date (rule_version_id, solar_date),
  KEY idx_holiday_overrides_source (primary_source_id),
  CONSTRAINT fk_ho_version FOREIGN KEY (rule_version_id) REFERENCES rule_versions (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_ho_primary_source FOREIGN KEY (primary_source_id) REFERENCES rule_sources (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_ho_key_fmt CHECK (override_key REGEXP '^[a-z0-9-]+$'),
  CONSTRAINT chk_ho_target_year CHECK (target_year BETWEEN 1900 AND 2100 AND YEAR(solar_date) = target_year),
  CONSTRAINT chk_ho_target_rule CHECK (
    override_type NOT IN ('replace-rule', 'cancel') OR (target_rule_key IS NOT NULL AND target_rule_key REGEXP '^[a-z0-9-]+$')
  ),
  CONSTRAINT chk_ho_day_off_type CHECK (
    override_type NOT IN ('cancel', 'annotate-swap') OR is_official_day_off = 0
  ),
  CONSTRAINT chk_ho_sources_nonempty CHECK (
    JSON_TYPE(source_keys_json) = 'ARRAY' AND JSON_LENGTH(source_keys_json) >= 1
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE calendar_rule_sets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  rule_version_id BIGINT UNSIGNED NOT NULL,
  rule_type ENUM('cultural-bundle', 'can-chi', 'solar-term', 'auspicious-hours') NOT NULL DEFAULT 'cultural-bundle',
  status ENUM('draft', 'published', 'retired') NOT NULL DEFAULT 'draft',
  payload_json JSON NOT NULL,
  checksum_sha256 CHAR(71) NOT NULL,
  source_keys_json JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_calendar_rule_sets_ver_type (rule_version_id, rule_type),
  CONSTRAINT fk_crs_version FOREIGN KEY (rule_version_id) REFERENCES rule_versions (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_crs_payload_obj CHECK (JSON_TYPE(payload_json) = 'OBJECT'),
  CONSTRAINT chk_crs_checksum CHECK (checksum_sha256 REGEXP '^sha256:[a-f0-9]{64}$'),
  CONSTRAINT chk_crs_sources_arr CHECK (JSON_TYPE(source_keys_json) = 'ARRAY')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE active_rule_version (
  singleton_key TINYINT UNSIGNED NOT NULL DEFAULT 1,
  rule_version_id BIGINT UNSIGNED NOT NULL,
  previous_version_id BIGINT UNSIGNED NULL,
  activated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  activated_by VARCHAR(128) NOT NULL,
  PRIMARY KEY (singleton_key),
  UNIQUE KEY uq_active_rule_version_rv (rule_version_id),
  KEY idx_arv_prev_version (previous_version_id),
  CONSTRAINT chk_arv_singleton CHECK (singleton_key = 1),
  CONSTRAINT fk_arv_active FOREIGN KEY (rule_version_id) REFERENCES rule_versions (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_arv_previous FOREIGN KEY (previous_version_id) REFERENCES rule_versions (id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

---

## 4. Đặc tả Vật lý Dự phòng 7 Bảng `P1` / `P2` (Future Extension — Chưa Triển khai ở MVP)

> **Ranh giới Phạm vi:** 7 bảng dưới đây thuộc **Post-MVP (`P1`/`P2`)** theo [ADR-DB-001.md](../adr/ADR-DB-001.md) và [database-erd.md](./database-erd.md). Tuyệt đối không đưa vào `prisma/schema.prisma` hay migration của MVP (`F03`), chỉ kích hoạt khi có quyết định mở phase (`X03`, `X05`–`X08`) và ADR bảo mật/auth/retention riêng.

### 4.1 `content_articles` *(CMS / Văn khấn `FR-10` & Phong tục `FR-11` — `P1`/`P2`)*
- **Kích hoạt:** `TRG-DB-03` (`X03`/`X07`). **Lifecycle:** `draft` → `published` → `archived`.
- **Retention:** Giữ bài `published`/`archived` để bảo toàn URL SEO (`301`/`410` policy); bài `draft` nháp bỏ có thể dọn sau `180` ngày không sửa.

| Cột | Kiểu MySQL 8.x | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Surrogate ID. |
| `slug` | `VARCHAR(160)` | `NOT NULL` | — | `UK(slug)`; kebab-case `^[a-z0-9-]+$` | Đường dẫn URL bài viết. |
| `title` | `VARCHAR(255)` | `NOT NULL` | — | Non-empty | Tiêu đề bài văn khấn / phong tục. |
| `summary` | `TEXT` | `NULL` | `NULL` | — | Tóm tắt ngắn cho SEO/listing. |
| `body_markdown` | `LONGTEXT` | `NOT NULL` | — | Non-empty | Nội dung Markdown đã kiểm duyệt bản quyền. |
| `category` | `ENUM('prayer','custom','feng-shui','methodology-note')` | `NOT NULL` | — | Enum 4 nhóm | Phân loại nội dung. |
| `status` | `ENUM('draft','published','archived')` | `NOT NULL` | `'draft'` | Enum 3 giá trị | Chỉ `published` hiển thị public. |
| `primary_source_id` | `BIGINT UNSIGNED` | `NULL` | `NULL` | `FK -> rule_sources(id)` (`ON DELETE RESTRICT`) | Nguồn gốc chính (`published` bắt buộc có nguồn). |
| `rule_version_id` | `BIGINT UNSIGNED` | `NULL` | `NULL` | `FK -> rule_versions(id)` (`ON DELETE SET NULL`) | Phiên bản lịch tương thích (tùy chọn). |
| `author_id` | `BIGINT UNSIGNED` | `NULL` | `NULL` | `FK -> users(id)` (`ON DELETE SET NULL`) | Tác giả / biên tập viên. |
| `source_keys_json` | `JSON` | `NULL` | `NULL` | `JSON_TYPE = 'ARRAY'` nếu khác `NULL` | Danh sách nguồn bổ sung. |
| `published_at` | `DATETIME(3)` | `NULL` | `NULL` | UTC; bắt buộc nếu `status = 'published'` | Thời điểm xuất bản. |
| `archived_at` | `DATETIME(3)` | `NULL` | `NULL` | UTC | Thời điểm lưu trữ. |
| `created_at` | `DATETIME(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC | Thời điểm tạo. |
| `updated_at` | `DATETIME(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC (`ON UPDATE`) | Thời điểm sửa gần nhất. |

### 4.2 `users` *(Tài khoản — `P2`, `FR-15`)*
- **Kích hoạt:** `TRG-DB-01` (`X07`). **Lifecycle:** `active` ↔ `suspended` → `deleted`.
- **Retention & Privacy:** Khi user yêu cầu xóa tài khoản (`deleted_at`), chuyển sang `status = 'deleted'`, ẩn/băm PII (`email`, `display_name`) sau thời hạn ân hạn (`grace period`, vd `30` ngày) theo ADR Privacy riêng ở `X07`.

| Cột | Kiểu MySQL 8.x | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Surrogate ID. |
| `email` | `VARCHAR(255)` | `NOT NULL` | — | `UK(email)` | Email định danh đã chuẩn hóa lowercase. |
| `display_name` | `VARCHAR(120)` | `NOT NULL` | — | Non-empty | Tên hiển thị. |
| `role` | `ENUM('member','editor','admin')` | `NOT NULL` | `'member'` | Enum 3 vai trò | Phân quyền hệ thống. |
| `status` | `ENUM('active','suspended','deleted')` | `NOT NULL` | `'active'` | Enum 3 trạng thái | Trạng thái tài khoản. |
| `email_verified_at` | `DATETIME(3)` | `NULL` | `NULL` | UTC | Thời điểm xác minh email. |
| `last_login_at` | `DATETIME(3)` | `NULL` | `NULL` | UTC | Lần đăng nhập gần nhất. |
| `deleted_at` | `DATETIME(3)` | `NULL` | `NULL` | UTC | Mốc soft-delete. |
| `created_at` | `DATETIME(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC | Thời điểm tạo. |
| `updated_at` | `DATETIME(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC (`ON UPDATE`) | Thời điểm cập nhật. |

### 4.3 `user_settings` *(Cài đặt Trình bày — `P2`, `FR-12`/`FR-15`)*
- **Kích hoạt:** `TRG-DB-01` (`X04`/`X07`). **Retention:** `ON DELETE CASCADE` theo `users.id`.

| Cột | Kiểu MySQL 8.x | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|
| `user_id` | `BIGINT UNSIGNED` | `NOT NULL` | — | `PK`, `FK -> users(id)` (`ON DELETE CASCADE`) | Quan hệ `1:1` với `users`. |
| `locale` | `VARCHAR(16)` | `NOT NULL` | `'vi-VN'` | BCP 47 tag | Ngôn ngữ hiển thị. |
| `timezone` | `VARCHAR(64)` | `NOT NULL` | `'Asia/Ho_Chi_Minh'` | IANA TZ | Múi giờ nhận nhắc lịch cá nhân. |
| `theme` | `ENUM('light','dark','system')` | `NOT NULL` | `'light'` | Enum 3 giá trị | Tùy chọn giao diện (`FR-12` `P1`). |
| `font_scale` | `ENUM('sm','md','lg')` | `NOT NULL` | `'md'` | Enum 3 mức | Tùy chọn cỡ chữ (`FR-12` `P1`). |
| `week_starts_on` | `TINYINT UNSIGNED` | `NOT NULL` | `1` | `CHECK (week_starts_on IN (1, 7))` | Mặc định Thứ Hai (`1`). |
| `updated_at` | `DATETIME(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC (`ON UPDATE`) | Thời điểm cập nhật. |

### 4.4 `reminders` *(Nhắc lịch Âm/Dương — `P2`, `FR-14`)*
- **Kích hoạt:** `TRG-DB-02` (`X08`). **Retention:** `ON DELETE CASCADE` theo `users.id`; bản ghi `deleted` có thể dọn sau `90` ngày.
- **Ràng buộc Âm lịch Vật lý:** `month BETWEEN 1 AND 12` (**cấm `13`**); nếu `calendar_type = 'solar'` thì `is_leap_month = 0` và `day BETWEEN 1 AND 31`; nếu `calendar_type = 'lunar'` thì `day BETWEEN 1 AND 30`. `next_due_at_utc` do `CalendarEngine` tính và cập nhật từ app service, không dùng SQL trigger tự tính ngày âm.

| Cột | Kiểu MySQL 8.x | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Surrogate ID. |
| `user_id` | `BIGINT UNSIGNED` | `NOT NULL` | — | `FK -> users(id)` (`ON DELETE CASCADE`) | Chủ sở hữu lịch nhắc. |
| `title` | `VARCHAR(191)` | `NOT NULL` | — | Non-empty | Tiêu đề nhắc lịch (vd: ngày giỗ, sinh nhật). |
| `note` | `TEXT` | `NULL` | `NULL` | — | Ghi chú riêng. |
| `calendar_type` | `ENUM('solar','lunar')` | `NOT NULL` | — | Enum 2 hệ lịch | Nhắc theo Dương lịch hay Âm lịch. |
| `target_year` | `SMALLINT UNSIGNED` | `NULL` | `NULL` | `CHECK (target_year IS NULL OR target_year BETWEEN 1900 AND 2100)`; `once` ⇒ `NOT NULL` | Năm mục tiêu nếu nhắc 1 lần. |
| `month` | `TINYINT UNSIGNED` | `NULL` | `NULL` | `CHECK (month IS NULL OR month BETWEEN 1 AND 12)` (**CẤM `13`**); `lunar-monthly` ⇒ `NULL` | Tháng (`1..12`), `NULL` nếu lặp hằng tháng âm. |
| `day` | `TINYINT UNSIGNED` | `NOT NULL` | — | `CHECK ((calendar_type='solar' AND day BETWEEN 1 AND 31) OR (calendar_type='lunar' AND day BETWEEN 1 AND 30))` | Ngày dương hoặc ngày âm. |
| `is_leap_month` | `TINYINT(1)` | `NOT NULL` | `0` | `CHECK (calendar_type = 'lunar' OR is_leap_month = 0)` | Nhắc đúng tháng nhuận nếu `recurrence_type = 'once'`. |
| `leap_month_policy` | `ENUM('regular-only','leap-only','both')` | `NOT NULL` | `'regular-only'` | Enum 3 giá trị | Chính sách lặp vào năm có tháng nhuận. |
| `recurrence_type` | `ENUM('once','annual','lunar-monthly')` | `NOT NULL` | `'annual'` | Enum 3 kiểu | Tần suất lặp. |
| `notify_before_minutes` | `SMALLINT UNSIGNED` | `NOT NULL` | `0` | `CHECK (notify_before_minutes <= 43200)` *(tối đa 30 ngày)* | Số phút nhắc trước. |
| `notify_time_local` | `TIME` | `NOT NULL` | `'08:00:00'` | `HH:MM:SS` theo `user_settings.timezone` | Giờ địa phương phát nhắc. |
| `next_due_at_utc` | `DATETIME(3)` | `NULL` | `NULL` | UTC Instant | Mốc quét tiếp theo cho worker (`NULL` khi `paused`/`completed`/`deleted`). |
| `status` | `ENUM('active','paused','completed','deleted')` | `NOT NULL` | `'active'` | Enum 4 trạng thái | Trạng thái vòng đời nhắc lịch. |
| `created_at` | `DATETIME(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC | Thời điểm tạo. |
| `updated_at` | `DATETIME(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC (`ON UPDATE`) | Thời điểm cập nhật. |

### 4.5 `user_devices` *(Thiết bị Nhận Thông báo — `P2`, `FR-14`)*
- **Kích hoạt:** `TRG-DB-02` (`X08`). **Retention:** Xóa token thu hồi (`revoked_at`) quá `90` ngày; `ON DELETE CASCADE` theo `users.id`.

| Cột | Kiểu MySQL 8.x | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Surrogate ID. |
| `user_id` | `BIGINT UNSIGNED` | `NOT NULL` | — | `FK -> users(id)` (`ON DELETE CASCADE`) | Chủ thiết bị. |
| `platform` | `ENUM('web-push','android','ios')` | `NOT NULL` | — | Enum 3 nền tảng | Kênh thiết bị. |
| `token_hash` | `CHAR(64)` | `NOT NULL` | — | `UK(token_hash)`; SHA-256 hex | Hash chỉ mục tra cứu token không lưu plaintext khi tìm kiếm. |
| `endpoint_or_token_encrypted` | `TEXT` | `NOT NULL` | — | Mã hóa ứng dụng (envelope/AEAD) | Payload endpoint Web Push hoặc push token đã mã hóa. |
| `device_label` | `VARCHAR(120)` | `NULL` | `NULL` | — | Nhãn gợi nhớ cho người dùng (vd: "Chrome Laptop"). |
| `is_active` | `TINYINT(1)` | `NOT NULL` | `1` | Boolean | `0` khi thu hồi hoặc push trả `410 Gone`. |
| `last_seen_at` | `DATETIME(3)` | `NULL` | `NULL` | UTC | Lần hoạt động gần nhất. |
| `revoked_at` | `DATETIME(3)` | `NULL` | `NULL` | UTC | Thời điểm thu hồi. |
| `created_at` | `DATETIME(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC | Thời điểm đăng ký. |

### 4.6 `notifications` *(Hàng đợi & Lịch sử Gửi — `P2`, `FR-14`)*
- **Kích hoạt:** `TRG-DB-02` (`X08`). **Retention:** Dọn các bản ghi `sent`/`failed`/`cancelled` cũ hơn `180` ngày bằng batch job có kiểm soát.

| Cột | Kiểu MySQL 8.x | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Surrogate ID. |
| `reminder_id` | `BIGINT UNSIGNED` | `NOT NULL` | — | `FK -> reminders(id)` (`ON DELETE CASCADE`) | Nhắc lịch gốc. |
| `user_id` | `BIGINT UNSIGNED` | `NOT NULL` | — | `FK -> users(id)` (`ON DELETE CASCADE`) | Người nhận. |
| `device_id` | `BIGINT UNSIGNED` | `NULL` | `NULL` | `FK -> user_devices(id)` (`ON DELETE SET NULL`) | Thiết bị nhận (`NULL` nếu email). |
| `channel` | `ENUM('web-push','email','mobile-push')` | `NOT NULL` | — | Enum 3 kênh | Kênh phát thông báo. |
| `dedup_key` | `VARCHAR(128)` | `NOT NULL` | — | `UK(dedup_key)` | Khóa chống gửi trùng (vd: `<reminderId>:<dueUtc>:<channel>:<deviceId>`). |
| `scheduled_for_utc` | `DATETIME(3)` | `NOT NULL` | — | UTC | Thời điểm dự kiến gửi. |
| `sent_at` | `DATETIME(3)` | `NULL` | `NULL` | UTC | Thời điểm gửi thành công. |
| `status` | `ENUM('pending','sent','failed','cancelled')` | `NOT NULL` | `'pending'` | Enum 4 trạng thái | Trạng thái xử lý. |
| `error_code` | `VARCHAR(64)` | `NULL` | `NULL` | Mã lỗi sanitized | Mã lỗi nếu `failed` (không chứa token/PII). |
| `created_at` | `DATETIME(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC | Thời điểm tạo job. |

### 4.7 `audit_logs` *(Nhật ký Kiểm toán — `P2` / `TRG-DB-05`)*
- **Kích hoạt:** `TRG-DB-05` hoặc `X05`–`X07`. **Ownership:** Append-only (`INSERT` only ở tầng ứng dụng). **Retention:** Lưu tối thiểu `365` ngày (hoặc `730` ngày với hành động publish/rollback); không lưu PII nhạy cảm hoặc token trong `metadata_json`.

| Cột | Kiểu MySQL 8.x | Null | Default | Constraints / Domain | Mô tả |
|---|---|---|---|---|---|
| `id` | `BIGINT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Surrogate ID. |
| `actor_user_id` | `BIGINT UNSIGNED` | `NULL` | `NULL` | `FK -> users(id)` (`ON DELETE SET NULL`) | Người thực hiện (`NULL` nếu `system-cli`). |
| `actor_type` | `ENUM('system-cli','user','editor','admin')` | `NOT NULL` | — | Enum 4 loại | Vai trò tác nhân. |
| `action` | `VARCHAR(64)` | `NOT NULL` | — | Non-empty (`publish`, `rollback`, `create`, `update`, `delete`, `login`) | Hành động kiểm toán. |
| `entity_type` | `VARCHAR(64)` | `NOT NULL` | — | Non-empty (`rule_version`, `content_article`, `user`, `reminder`) | Loại thực thể bị tác động. |
| `entity_id` | `VARCHAR(96)` | `NOT NULL` | — | Non-empty | ID hoặc business key của thực thể. |
| `rule_version_id` | `BIGINT UNSIGNED` | `NULL` | `NULL` | `FK -> rule_versions(id)` (`ON DELETE SET NULL`) | Liên kết phiên bản nếu là hành động xuất bản. |
| `request_id` | `VARCHAR(64)` | `NULL` | `NULL` | Correlation ID | Truy vết chéo với structured application logs. |
| `metadata_json` | `JSON` | `NOT NULL` | — | `CHECK (JSON_TYPE(metadata_json) = 'OBJECT')` | Ngữ cảnh/diff đã loại bỏ secrets & PII. |
| `created_at` | `DATETIME(3)` | `NOT NULL` | `CURRENT_TIMESTAMP(3)` | UTC | Thời điểm ghi nhận bất biến. |

---

## 5. Chiến lược Index Theo Mẫu Truy vấn Thực tế (`Index Rationale`)

> Nguyên tắc: Chỉ tạo index phục vụ đúng truy vấn thực tế (`RuleSnapshotResolver`, `/api/v1`, CLI, Worker `P2`), áp dụng *leftmost prefix rule* và tránh tạo index dư thừa làm chậm `INSERT` khi import hoặc tốn bộ nhớ InnoDB Buffer Pool.

### 5.1 Index cho Nhóm `P0` (`DATA-REF` — MVP Runtime & CLI)

| Mã Query | Mẫu Truy vấn Thực tế (`Application / CLI`) | Bảng & Index Đề xuất | Loại | Lý do Kỹ thuật (`Rationale`) |
|---|---|---|---|---|
| **Q1** | Lấy snapshot active lúc boot / cache miss:<br>`SELECT ... FROM active_rule_version JOIN rule_versions WHERE singleton_key = 1` | `active_rule_version`: `PRIMARY KEY (singleton_key)`<br>`rule_versions`: `PRIMARY KEY (id)` | `PK` | Bảng chỉ có `1` dòng; đọc qua Clustered PK mất $O(1)$ (`1` page read). |
| **Q2** | `getSnapshotByVersion(version)` & kiểm tra idempotency khi CLI import:<br>`WHERE version = ?` | `rule_versions`: `uq_rule_versions_version (version)` | `UK` | Tra cứu trực tiếp qua B-Tree Unique Index không scan toàn bảng. |
| **Q3** | Lọc lấy danh sách phiên bản `published` mới nhất (CLI list / kiểm tra rollback):<br>`WHERE status = 'published' ORDER BY published_at DESC` | `rule_versions`: `idx_rule_versions_status_published (status, published_at)` | Composite | Phục vụ cả lọc `status` lẫn sắp xếp `published_at` mà không cần `Using filesort`. |
| **Q4** | Nạp toàn bộ nguồn `published` cho một `RuleSnapshot`:<br>`JOIN rule_version_sources rvs ON rvs.rule_source_id = rs.id WHERE rvs.rule_version_id = ? AND rs.status = 'published'` | `rule_version_sources`: `PRIMARY KEY (rule_version_id, rule_source_id)`<br>`rule_sources`: `uq_rule_sources_key (source_key)`, `idx_rule_sources_status_type (status, source_type)` | `PK` + `UK` + Composite | `rule_version_id` đứng đầu Composite PK giúp range scan toàn bộ nguồn của 1 snapshot chỉ trong một cụm lá liền kề; `source_key` hỗ trợ `upsert` nhanh khi import. |
| **Q5** | Nạp toàn bộ `HolidayRule` hợp lệ vào `RuleSnapshot`:<br>`WHERE rule_version_id = ? AND status = 'published'` | `holiday_rules`: `idx_holiday_rules_ver_status (rule_version_id, status)`<br>+ `uq_holiday_rules_ver_key (rule_version_id, rule_key)` | Composite + `UK` | Gom cả điều kiện đẳng thức `(rule_version_id, status)` vào 1 index kép, loại bỏ việc đọc các dòng `draft`/`retired`; `UK` đảm bảo chống trùng `rule_key` trong cùng phiên bản và hỗ trợ `upsert`. |
| **Q6** | Nạp `HolidayOverride` toàn snapshot hoặc theo năm (`target_year`) / ngày (`solar_date`):<br>`WHERE rule_version_id = ? AND target_year = ? AND status = 'published'`<br>hoặc `WHERE rule_version_id = ? AND solar_date = ?` | `holiday_overrides`:<br>`idx_holiday_overrides_ver_year_status (rule_version_id, target_year, status)`<br>`idx_holiday_overrides_ver_date (rule_version_id, solar_date)`<br>`uq_holiday_overrides_ver_key (rule_version_id, override_key)` | Composite + `UK` | `RuleSnapshot` thường nạp theo `(rule_version_id, status)` hoặc lọc theo `(rule_version_id, target_year, status)` khi preview năm; `(rule_version_id, solar_date)` phục vụ kiểm tra chéo công văn theo ngày dương cụ thể. |
| **Q7** | Nạp `CulturalRuleSet` của một phiên bản:<br>`WHERE rule_version_id = ? AND rule_type = 'cultural-bundle' AND status = 'published'` | `calendar_rule_sets`: `uq_calendar_rule_sets_ver_type (rule_version_id, rule_type)` | `UK` | Trùng khớp thứ tự 2 cột khóa chọn; trả tối đa `1` dòng duy nhất, sau đó kiểm tra `status = 'published'` trên dòng đó (`0` thêm index thừa). |

### 5.2 Index cho Nhóm `P1` / `P2` (`Future Extension`)

| Mã Query | Mẫu Truy vấn Thực tế (`Future`) | Bảng & Index Đề xuất | Lý do Kỹ thuật (`Rationale`) |
|---|---|---|---|
| **Q8** | Đọc bài văn khấn/phong tục theo URL hoặc danh sách theo danh mục:<br>`WHERE slug = ?` / `WHERE status = 'published' AND category = ? ORDER BY published_at DESC` | `content_articles`:<br>`uq_ca_slug (slug)`<br>`idx_ca_status_cat_pub (status, category, published_at)` | Phục vụ SSR detail page $O(\log N)$ và trang listing không bị `filesort`. |
| **Q9** | Đăng nhập / tìm tài khoản & lọc theo trạng thái:<br>`WHERE email = ?` | `users`: `uq_users_email (email)`, `idx_users_status (status)` | Tra cứu đăng nhập theo email duy nhất; hỗ trợ batch cleanup user `deleted`. |
| **Q10** | Worker quét các nhắc lịch đến hạn theo chu kỳ:<br>`WHERE status = 'active' AND next_due_at_utc <= UTC_TIMESTAMP(3) ORDER BY next_due_at_utc ASC LIMIT 200` | `reminders`:<br>`idx_rem_status_due (status, next_due_at_utc)`<br>`idx_rem_user_status (user_id, status)` | `(status, next_due_at_utc)` là index sống còn cho scheduler quét theo dải thời gian tăng dần; `(user_id, status)` phục vụ danh sách nhắc lịch của user. |
| **Q11** | Gửi push tới thiết bị còn hiệu lực & chống trùng token:<br>`WHERE user_id = ? AND is_active = 1` / `WHERE token_hash = ?` | `user_devices`:<br>`uq_ud_token_hash (token_hash)`<br>`idx_ud_user_active (user_id, is_active)` | Tra cứu nhanh token khi đăng ký/thu hồi và lọc thiết bị active khi phát thông báo. |
| **Q12** | Worker lấy hàng đợi gửi & chống trùng lặp idempotency:<br>`WHERE status = 'pending' AND scheduled_for_utc <= ?` / `INSERT ... dedup_key` | `notifications`:<br>`uq_notif_dedup (dedup_key)`<br>`idx_notif_status_sched (status, scheduled_for_utc)`<br>`idx_notif_user_created (user_id, created_at)` | Đảm bảo mỗi chu kỳ nhắc chỉ sinh tối đa 1 notification per channel/device; worker quét không full scan lịch sử đã gửi. |
| **Q13** | Tra cứu lịch sử kiểm toán theo thực thể hoặc tác nhân:<br>`WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC` | `audit_logs`:<br>`idx_al_entity_created (entity_type, entity_id, created_at)`<br>`idx_al_actor_created (actor_user_id, created_at)` | Truy vết nhanh lịch sử thay đổi của 1 `rule_version` hoặc thao tác của 1 tài khoản. |

---

## 6. Bảo mật Truy cập, Cô lập Mạng Docker & Chính sách Retention

### 6.1 Phân tách Tài khoản MySQL (`Least Privilege` — `ADR-DB-001` §5.1)
Tuyệt đối **không** dùng tài khoản `root` hoặc `lichviet_migrator` cho container `app` phục vụ HTTP traffic:

| Tài khoản MySQL | Đối tượng Sử dụng | Quyền Được cấp (`GRANT`) | Nghiêm cấm |
|---|---|---|---|
| **`lichviet_ro`** | Next.js Runtime (`apps/web` — `PrismaMySqlRuleRepository` & `/healthz` readiness probe) | Chỉ **`SELECT`** trên 7 bảng `DATA-REF` (`rule_versions`, `rule_sources`, `rule_version_sources`, `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`, `active_rule_version`). | **Cấm** `INSERT`, `UPDATE`, `DELETE`, `CREATE`, `ALTER`, `DROP`, `TRIGGER`, `FILE`, `SUPER`. |
| **`lichviet_migrator`** | CLI nội bộ / Job CI-Deploy (`prisma migrate deploy`, `calendar:import`, `calendar:publish`, `calendar:rollback`) | DDL (`CREATE`, `ALTER`, `INDEX`, `REFERENCES`) và DML (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) trong database `lichviet` (hạn chế `DELETE` ở quy trình CLI chỉ cho phép xóa bản `draft`). | **Không** đặt vào env mặc định của web server runtime `app`. |
| **`lichviet_backup`** *(khuyến nghị `R02`)* | Cron / Script `mysqldump` nội bộ | `SELECT`, `LOCK TABLES`, `SHOW VIEW`, `EVENT`, `TRIGGER`, `PROCESS` *(cho `--single-transaction`)* trên database `lichviet`. | **Không** cấp quyền ghi dữ liệu hoặc DDL. |

### 6.2 Cô lập Mạng Docker & Quản lý Secrets (`NFR-10`, `NFR-12`)
1. **Cô lập mạng nội bộ:** Container `mysql` chỉ gắn vào Docker bridge network nội bộ `lich-viet-net` (port `3306`). **Tuyệt đối không** khai báo `ports: ["3306:3306"]` ra public interface trên Staging/Production (trên local dev nếu cần debug tạm thời cũng chỉ bind `127.0.0.1:3306` qua compose override không commit làm default prod).
2. **Biến môi trường an toàn:**
   - `DATABASE_URL` (dùng credential `lichviet_ro` cho web runtime) và `DIRECT_DATABASE_URL` / `MIGRATOR_DATABASE_URL` (chỉ dùng cho CLI migrate/import/publish).
   - **Cấm** đặt tiền tố `NEXT_PUBLIC_`, cấm commit `.env` (chỉ commit `.env.example` placeholder), cấm log connection string khi khởi tạo Prisma hoặc báo lỗi.
3. **Chống lộ lỗi DB (`503 DATA_UNAVAILABLE`):**
   - Toàn bộ truy vấn DB dùng Prisma parameterized queries (cấm `$queryRawUnsafe` hoặc ghép chuỗi SQL).
   - Mọi lỗi kết nối MySQL / timeout / thiếu `active_rule_version` hợp lệ trong `PrismaMySqlRuleRepository` đều được bắt và chuyển thành `Result` `{ ok: false, code: "DATA_UNAVAILABLE", message: "..." }` → Route Handler trả HTTP `503` không kèm tên bảng, SQL query hay stack trace.
4. **Kiểm soát Ranh giới Bundle Client (`F02`):** Cấu hình ESLint `no-restricted-imports` cấm `apps/web/src/features/`, `src/components/`, `packages/calendar-engine/` import `@prisma/client` hoặc `apps/web/src/server/db/*`.

---

## 7. Phương án Migration, Idempotent Seed/Import, Publish & Rollback (`F03`)

### 7.1 Quy trình `Prisma Migrate` (Docker-first)
1. **Môi trường phát triển (`F03` trở đi — sau `G02`):**
   - Khai báo 7 model `P0` trong `apps/web/prisma/schema.prisma` khớp 100% bảng §2 (bao gồm `@map` snake_case và `@@map` tên bảng).
   - Chạy `prisma migrate dev --create-only --name init_data_ref` trong container `app` để sinh `migration.sql`.
   - Bổ sung đầy đủ các `CONSTRAINT chk_*` (như `chk_hr_no_month_13`, `chk_hr_day_bounds`, `chk_ho_day_off_type`, `chk_arv_singleton` ở §3) vào `migration.sql` trước khi thực thi `prisma migrate deploy` (vì Prisma schema DSL chưa sinh sẵn các biểu thức `CHECK` phức hợp của MySQL 8.x).
2. **Staging & Production:**
   - **Chỉ** chạy `prisma migrate deploy` thông qua tài khoản `lichviet_migrator` (tuyệt đối **không** dùng `prisma db push` vì dễ làm mất lịch sử migration hoặc bỏ sót `CHECK` constraint).
   - Mọi migration sau MVP phải mang tính **backward-compatible** (expand-and-contract) để container `app` đang chạy không bị lỗi khi rolling restart.

### 7.2 Pipeline Idempotent Import / Seed từ `data/calendar/`
Mỗi phiên bản dữ liệu trong `apps/web/data/calendar/versions/<version>/` (hoặc `data/calendar/` theo quyết định `F01`/`F03`) được nạp vào MySQL qua CLI `calendar:import --version <version>` dùng `lichviet_migrator`:

1. **Bước 1 — Validate 6 bước ngoại tuyến (`S07` §5.5):**
   - Kiểm tra JSON Schema Draft 2020-12 cho `manifest.json`, `sources.json`, `holiday-rules.json`, `holiday-overrides/*.json`, `cultural-rules.json`.
   - Kiểm tra civil dates (`solarDate` hợp lệ Gregorian, không `31/02`, không `29/02/1900`), không `month = 13`, `effectiveFromYear <= effectiveToYear`.
   - Kiểm tra toàn vẹn `sourceIds[]`: mọi nguồn được rule `published` tham chiếu phải có `status = 'published'` trong `sources.json`.
   - Kiểm tra Gate `FR-07` (`ADR-016`): thành phần nào có `enabled = true` phải có `sourceIds.length >= 1` và quy ước (`conventionId`/`midnightConvention`) khác `null`.
   - Tính & xác minh SHA-256 checksum từng file và checksum tổng của `<version>`.
2. **Bước 2 — Kiểm tra Tính Bất biến & Idempotency trong Transaction:**
   - Đọc `rule_versions` theo `version`:
     - **Nếu đã tồn tại với `status IN ('published', 'retired')`:**
       - Nếu `checksum_sha256` trong DB **trùng khớp 100%** với file import ⇒ ghi log *"Version already imported with matching checksum (idempotent no-op)"* và kết thúc `exit 0`.
       - Nếu `checksum_sha256` **khác** ⇒ **ABORT ngay (`exit 1`)**, cấm ghi đè snapshot đã phát hành! Muốn sửa dữ liệu bắt buộc nâng lên `version` mới (vd `vn-cal-2026.2`).
     - **Nếu đã tồn tại với `status = 'draft'`:** Cho phép xóa sạch các dòng con thuộc `rule_version_id` đó (chỉ áp dụng riêng cho bản `draft` chưa từng kích hoạt) rồi nạp lại sạch sẽ trong cùng 1 transaction.
     - **Nếu chưa tồn tại:** Tạo bản ghi `rule_versions` mới.
3. **Bước 3 — Upsert `rule_sources` & Insert Snapshot Children (1 Transaction):**
   - `UPSERT rule_sources` theo `source_key` (không hạ cấp `status` của nguồn đã `published` đang được snapshot cũ dùng nếu bản mới chưa đổi).
   - Tạo mapping `rule_version_sources` (`is_primary = 1` nếu nằm trong `RuleVersion.sourceIds`).
   - `INSERT` toàn bộ `holiday_rules`, `holiday_overrides` (gắn `primary_source_id` theo `sourceIds[0]`) và `calendar_rule_sets` (`cultural-bundle`).

### 7.3 Luồng Atomic Publish, Rollback & Cache Invalidation (`S13`)

```mermaid
sequenceDiagram
  autonumber
  participant OP as Release Maintainer / CLI
  participant DB as MySQL 8.x (lichviet_migrator)
  participant APP as Next.js App (lichviet_ro)

  rect rgb(235, 245, 255)
    Note over OP,DB: Luồng Atomic Publish Phiên bản Mới (vd: vn-cal-2026.2)
    OP->>DB: BEGIN TRANSACTION
    OP->>DB: SELECT id, status, checksum_sha256 FROM rule_versions WHERE version = 'vn-cal-2026.2' FOR UPDATE
    OP->>OP: Verify status = 'published' & pass C03-C12/F03 gates
    OP->>DB: SELECT rule_version_id FROM active_rule_version WHERE singleton_key = 1 FOR UPDATE
    OP->>DB: UPDATE active_rule_version SET previous_version_id = rule_version_id, rule_version_id = :newId, activated_at = UTC_NOW, activated_by = :actor WHERE singleton_key = 1
    OP->>DB: COMMIT
  end
  OP->>APP: Trigger revalidateTag('calendar-rules') / Internal cache invalidation (S13)
  APP->>DB: SELECT active snapshot (lichviet_ro) -> Nhận đồng nhất vn-cal-2026.2

  rect rgb(255, 242, 235)
    Note over OP,DB: Luồng Atomic Rollback Khi Phát hiện Sự cố
    OP->>DB: BEGIN TRANSACTION
    OP->>DB: SELECT rule_version_id, previous_version_id FROM active_rule_version WHERE singleton_key = 1 FOR UPDATE
    OP->>DB: Verify target rollback version có status = 'published'
    OP->>DB: UPDATE active_rule_version SET rule_version_id = :prevId, previous_version_id = :brokenId, activated_at = UTC_NOW, activated_by = :actor WHERE singleton_key = 1
    OP->>DB: UPDATE rule_versions SET status = 'retired', retired_at = UTC_NOW WHERE id = :brokenId
    OP->>DB: COMMIT
  end
  OP->>APP: Trigger cache invalidation -> Quay về bản ổn định tức thì
```

- **Quy tắc Chống Trộn Phiên bản (`Zero Version Mixing`):** Trong `PrismaMySqlRuleRepository.getActiveSnapshot()`, toàn bộ dữ liệu của một `RuleSnapshot` (`rule_version` + `rule_sources` + `holiday_rules` + `holiday_overrides` + `calendar_rule_sets`) được đọc trong **một `REPEATABLE READ` read-only transaction** (hoặc truy vấn theo đúng `rule_version_id` đã lấy từ `active_rule_version`), bảo đảm không bao giờ trộn dữ liệu giữa 2 lần publish đồng thời.
- **Emergency Fallback (`ADR-DB-001` §6):** Nếu container `mysql` gặp sự cố nghiêm trọng không khắc phục kịp, chuyển env `RULE_REPO_MODE=file` và restart container `app` để chuyển sang `FileRuleRepository` đọc từ `data/calendar/` đóng gói sẵn trong image.

---

## 8. Phương án Backup, Restore & Diễn tập Phục hồi (`R02`–`R06`)

### 8.1 Chiến lược Backup (`Docker-first`)
1. **Loại Backup:** Logical consistent dump bằng `mysqldump` (sử dụng tài khoản `lichviet_backup`) kết hợp sao lưu volume vật lý khi bảo trì:
   - Lệnh chuẩn trong container mạng `lich-viet-net`:
     `mysqldump --single-transaction --routines --triggers --set-gtid-purged=OFF --default-character-set=utf8mb4 ... | gzip > lichviet-YYYYMMDDTHHMMSSZ.sql.gz`
   - Tính kèm file `.sha256` cho mỗi bản dump để kiểm toàn vẹn trước khi restore.
2. **Tần suất Đề xuất:**
   - **Pre-change Backup (Bắt buộc):** Chạy tự động ngay trước mỗi lần `prisma migrate deploy` hoặc `calendar:publish`.
   - **Scheduled Backup:** Hằng ngày `02:00 UTC` (`09:00 UTC+7`) nếu triển khai `P2` có dữ liệu biến động; ở MVP (`DATA-REF` ít biến động) tối thiểu hằng tuần + mọi lần trước release/publish.
3. **Lưu trữ & Bảo mật Backup:**
   - Lưu ngoài container `mysql` (named backup volume / host backup directory có quyền `0600` + sao lưu off-site).
   - Hiện tại MVP chỉ chứa `DATA-REF` công khai (0 PII); **bắt buộc** bổ sung mã hóa (GPG/age hoặc server-side encryption) ngay khi kích hoạt `P2` (`users`, `reminders`).
   - Giữ tối thiểu `7` bản dump gần nhất + `4` bản cuối tuần.

### 8.2 Quy trình Restore & Xác minh (`Recovery Drill`)
1. Kiểm tra checksum `.sha256` của bản dump cần phục hồi.
2. Khởi tạo/restore trên **instance/database kiểm chứng tách biệt** (staging hoặc container tạm) trước khi chạm production:
   - Giải nén và nạp vào MySQL 8.x sạch qua `lichviet_migrator`.
   - Chạy `prisma migrate status` để xác nhận lịch sử `_prisma_migrations` đồng bộ, không pending/failed migration.
   - Kiểm tra sự tồn tại đúng `1` dòng trong `active_rule_version` trỏ tới `rule_versions.status = 'published'`.
   - Chạy bộ test **Parity Check** (`FileRuleRepository` vs `PrismaMySqlRuleRepository`) cho toàn bộ fixture `C06`–`C12`.

---

## 9. Kế hoạch Kiểm thử Cơ sở Dữ liệu (`Test Plan` cho `F03`, `Q01`, `R02`)

Tất cả test bên dưới chạy trong **isolated MySQL 8.x Docker container** (không mock DB cho tầng integration test của `PrismaMySqlRuleRepository`):

| Nhóm Test | Task Thực hiện | Kịch bản Kiểm thử Chi tiết | Kết quả Kỳ vọng (`Pass Criteria`) |
|---|---|---|---|
| **T-DB-01: Migration & Schema Integrity** | `F03` | Chạy `prisma migrate deploy` trên MySQL 8.x trắng hoàn toàn; chạy lại lần 2 để test idempotency; đối chiếu `SHOW CREATE TABLE` cho cả 7 bảng `P0`. | Migration thành công `exit 0`; đủ 7 bảng, đủ FK, `UK`, composite index và toàn bộ `CONSTRAINT chk_*`; không tạo bảng `P1`/`P2` ở MVP. |
| **T-DB-02: Negative Domain & Lunar Constraints** | `F03`, `Q01` | Cố tình `INSERT`/`UPDATE` vi phạm:<br>1) `holiday_rules.month = 13`<br>2) `holiday_rules.basis = 'lunar'` & `day = 31`<br>3) `holiday_rules.basis = 'solar'` & `day = 32`<br>4) `category = 'commemoration'` & `is_official_day_off = 1`<br>5) `override_type = 'cancel'` & `is_official_day_off = 1`<br>6) `holiday_overrides.target_year != YEAR(solar_date)`<br>7) `active_rule_version.singleton_key = 2`<br>8) `source_keys_json = '[]'` trên `holiday_rules` | MySQL 8.x bắt buộc **từ chối 100%** các câu lệnh trên bằng mã lỗi Check Constraint violation (`ER_CHECK_CONSTRAINT_VIOLATED` / `3819`), không có bản ghi lỗi nào lọt vào DB. |
| **T-DB-03: Idempotent Import & Immutability** | `F03` | 1) Chạy `calendar:import` 2 lần liên tiếp cùng `version` và cùng checksum.<br>2) Sửa 1 byte trong JSON của `version` đã `published` mà không đổi tên version rồi chạy lại `import`.<br>3) Nạp dữ liệu chứa bản ghi `status = 'draft'`. | 1) Lần 2 không tạo bản ghi trùng, giữ nguyên row count.<br>2) CLI từ chối ghi đè bản `published` (`exit != 0`).<br>3) `getActiveSnapshot()` lọc bỏ hoàn toàn bản ghi `draft`. |
| **T-DB-04: Atomic Publish & Rollback** | `F03`, `Q01` | Publish `v1` → Publish `v2` → Rollback về `v1`; mô phỏng lỗi giữa giao dịch switch `active_rule_version`. | `active_rule_version` luôn đúng 1 dòng; `previous_version_id` lưu đúng `v1`; lỗi giữa transaction rollback toàn phần không gây orphan pointer; cache tag được invalidate đồng bộ. |
| **T-DB-05: Dual-Repository Parity** | `F03`, `C06`–`C12` | So sánh deep-equality output `RuleSnapshot` giữa `FileRuleRepository` và `PrismaMySqlRuleRepository` trên toàn bộ bộ dữ liệu nguồn và chạy suite `getHolidays`/`getDayInfo`. | Hai repository trả về cấu trúc `RuleSnapshot` và kết quả lịch khớp nhau 100% (kể cả `sourceIds[]`, `Civil Date`, `CulturalRuleSet`). |
| **T-DB-06: Least Privilege & Error Sanitization** | `F03`, `Q08` | 1) Kết nối bằng `lichviet_ro` thử `INSERT`/`UPDATE`/`DELETE`/`DROP` trên 7 bảng.<br>2) Tắt container `mysql` và gọi `GET /api/v1/calendar/today` & `/healthz`.<br>3) Bật `RULE_REPO_MODE=file` khi MySQL tắt. | 1) MySQL từ chối với `ER_TABLEACCESS_DENIED_ERROR`.<br>2) API trả `503 DATA_UNAVAILABLE` không lộ SQL/stack trace; `/healthz` báo unhealthy.<br>3) `RULE_REPO_MODE=file` phục vụ bình thường từ `data/calendar/`. |
| **T-DB-07: Backup & Restore Drill** | `R02`, `R03` | Chạy `mysqldump` theo §8.1 → tạo DB sạch mới → restore → chạy `prisma migrate status` + `T-DB-05`. | Restore thành công, checksum khớp, `migrate status` sạch và `T-DB-05` pass 100%. |

---

## 10. Quyết định Đề xuất (`D-S10`), Rủi ro & Checklist Nghiệm thu

### 10.1 Các Điểm Đề xuất Cần Chốt tại `S15` / `G02` / `F01`
| Mã | Nội dung Đề xuất (`Proposed`) | Phương án Khuyến nghị | Mốc chốt |
|---|---|---|---|
| **`D-S10-01`** | Giữ đúng 7 bảng `DATA-REF` ở MVP bằng `rule_version_sources` + `primary_source_id` + `source_keys_json` (chưa tạo `holiday_rule_sources`) | Đảm bảo tối giản migration `F03` và khớp `ADR-DB-001`; mở rộng `holiday_rule_sources` ở `X05` nếu phát sinh query SQL ngược. | `S15` / `G02` |
| **`D-S10-02`** | Collation chuẩn MySQL 8.x: `utf8mb4_0900_ai_ci` (hoặc `utf8mb4_unicode_ci`) và timezone DB cố định `UTC` (`+00:00`) | Dùng `utf8mb4_0900_ai_ci` + `UTC` session; toàn bộ Civil Date dùng `DATE` / `SMALLINT` / `TINYINT` không đổi múi giờ. | `S15` / `F01` |
| **`D-S10-03`** | Cơ chế khai báo `CHECK` constraints kết hợp Prisma ORM | Sinh migration qua `prisma migrate dev --create-only` và bổ sung `CONSTRAINT chk_*` + `GRANT` vào `migration.sql` tại `F03`. | `F03` |
| **`D-S10-04`** | Chính sách retention phiên bản `rule_versions` | Giữ toàn bộ bản `published` và tối thiểu `5` phiên bản lịch sử gần nhất; chỉ xóa bản `draft` lỗi chưa publish. | `S15` / `R02` |

### 10.2 Rủi ro Ghi nhận
1. **Drift giữa `schema.prisma` và SQL `CHECK` constraints:** Nếu developer chạy `prisma db push` hoặc tự ý chỉnh `schema.prisma` mà bỏ qua quy trình `--create-only` + SQL `CHECK`, DB có thể mất ràng buộc chặn `month = 13`. *Biện pháp:* Cấm `prisma db push` trong CI/staging/prod và chạy bắt buộc test `T-DB-02` trong CI (`F03`).
2. **Hỗ trợ `JSON_TYPE`/`JSON_LENGTH` trong `CHECK` constraint theo phiên bản MySQL:** Yêu cầu **MySQL `8.0.17+`** trở lên (các bản LTS `8.0.3x` / `8.4 LTS` đều hỗ trợ đầy đủ). Cần pin version MySQL `8.0.x` hoặc `8.4 LTS` chính thức tại `F01`.

### 10.3 Checklist Tự kiểm tra Acceptance Criteria (`TASK/S10` & `PLAN TASK.md`)
- [x] **AC 1 — Có bảng chi tiết, index rationale, constraint ngăn dữ liệu âm lịch sai và plan kiểm thử:**
  - Bảng chi tiết đầy đủ cột/kiểu/null/default/PK/FK/UK/CHECK/ownership/lifecycle/retention cho cả 7 bảng `P0` (§2–§3) và 7 bảng dự phòng `P1`/`P2` (§4).
  - Chiến lược index gắn trực tiếp 13 mẫu truy vấn `Q1`–`Q13` kèm giải thích kỹ thuật (§5).
  - Ràng buộc cứng ngăn dữ liệu âm lịch sai (`month BETWEEN 1 AND 12` — cấm `13`, `lunar day 1..30`, `solar day 1..31`, `category`/`override_type` vs `is_official_day_off`, `Civil Date` tách khỏi `UTC DATETIME(3)`) ở cả `P0` (`holiday_rules`, `holiday_overrides`) và `P2` (`reminders`).
  - Quy trình migration, idempotent import/seed, atomic publish/rollback, backup/restore và kế hoạch kiểm thử 7 nhóm `T-DB-01`..`T-DB-07` (§7–§9).
- [x] **AC 2 — Không triển khai DB trước ADR accepted & Design Gate `G02`:**
  - Thiết kế dựa trên `ADR-DB-001` Chế độ B đã `Accepted` tại `S08`, và tuyệt đối không tạo `prisma/schema.prisma`, không tạo file SQL migration, không scaffold code hay dựng DB thật trước `G02`.
