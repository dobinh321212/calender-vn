# Thiết kế Logical ERD Database — Lịch Việt

- **Task ID:** `S09`
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Proposed` (Chờ Reviewer Agent kiểm định và Chủ dự án phê duyệt tại `S15` / `G02`; thiết kế dựa trên `ADR-DB-001` Chế độ B đã được Chủ dự án duyệt tại Gate `S08`)**
- **Phạm vi Phase:** Design Phase trước `G02` — đặc tả mô hình quan hệ thực thể logic (*Logical ERD*), phân định ranh giới **MVP Static Files vs MVP MySQL Reference Snapshot vs Future DB (`P1`/`P2`)**, cardinality, PK/FK, ownership và lifecycle; **KHÔNG** tạo Prisma schema thật, **KHÔNG** tạo migration SQL và **KHÔNG** khởi tạo database thật trước `G02`.
- **Tài liệu tham chiếu:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL, §7.2–§7.4, §9, §18)
  - [PLAN TASK.md](../PLAN%20TASK.md) (§3, §5 `S09`, `S10`, `F03`, `X05`–`X08`)
  - [00-product-brief.md](../00-product-brief.md) (`A01` — `DONE`)
  - [01-system-design.md](../01-system-design.md) & [ADR-003-004.md](../adr/ADR-003-004.md) (`S06` — `DONE`)
  - [holiday-rules.md](./holiday-rules.md) & [ADR-014.md](../adr/ADR-014.md) (`S05` — `DONE`)
  - [cultural-rules.md](./cultural-rules.md) & [ADR-008.md](../adr/ADR-008.md) (`S04` — `DONE`)
  - [data-model.md](./data-model.md) & [data-dictionary.md](./data-dictionary.md) (`S07` — `DONE`)
  - [ADR-DB-001.md](../adr/ADR-DB-001.md) & [decision-log.md](../project/decision-log.md) (`S08` — `DONE`, Chế độ B `Accepted`)

---

## 1. Bối cảnh, Mục tiêu & Nguyên tắc Bất biến (`S08` → `S09` → `S10`)

### 1.1 Bối cảnh sau Gate `S08` (`ADR-DB-001`)
1. Tại Gate `S08` (`2026-12-18`), Chủ dự án đã phê duyệt **Chế độ B** của [ADR-DB-001.md](../adr/ADR-DB-001.md):
   - Sử dụng **MySQL 8.x + Prisma ORM** ngay từ MVP (`P0`) cho **7 bảng dữ liệu tham chiếu (`DATA-REF`)**, triển khai theo nguyên tắc **Docker-first** (`app` + `mysql` nội bộ).
   - **Tệp JSON kiểm soát phiên bản trong repository (`data/calendar/`, đặc tả tại `S07`)** tiếp tục đóng vai trò **nguồn chân lý kiểm duyệt (Canonical Import & Audit Source)** và lớp dự phòng khẩn cấp (`RULE_REPO_MODE=file`); **MySQL** đóng vai trò **nguồn dữ liệu tham chiếu runtime** sau port `RuleRepository` (`PrismaMySqlRuleRepository`).
   - Toàn bộ bảng thuộc nhóm nội dung biên tập mở rộng (**CMS / `content_articles` — `P1`/`P2`**), tài khoản, nhắc lịch, thiết bị, thông báo và audit log mở rộng (**`P2`**) **chưa triển khai ở MVP** nhưng phải được thiết kế sẵn ở mức **Logical ERD dự phòng** trong `S09` để bảo đảm lộ trình mở rộng `X05`–`X08` không phá vỡ kiến trúc lõi.
2. Nhiệm vụ của `S09` là thiết kế **Logical ERD** đầy đủ cho cả **7 bảng `DATA-REF` (`P0` MVP)** lẫn **7 bảng mở rộng (`P1`/`P2` Future DB)**, làm đầu vào trực tiếp cho bước thiết kế vật lý MySQL, index, constraint, migration & backup/restore tại **`S10`** (`docs/design/database-physical-design.md`).

### 1.2 Nguyên tắc Bất biến (Hard Constraints)
1. **Không lưu toàn bộ ngày lịch (`AC 1`):** Tuyệt đối **không** tạo bảng `calendar_days` hoặc lưu sẵn ~73.049 ngày dương/âm (`1901–2100`) trong SQL. Mọi `SolarDate`, `LunarDate`, `Weekday`, `DayInfo`, `MonthGrid`, `YearOverview`, `HolidayOccurrence`, `CanChi`, `SolarTermInfo`, `HourRange` đều do `packages/calendar-engine` tính toán **deterministic** tại runtime từ `RuleSnapshot`.
2. **Tách biệt Civil Date và Timestamp (`S07`):**
   - Ngày lịch hành chính/dân dụng (ví dụ `holiday_overrides.solar_date`, `rule_sources.accessed_on`, `rule_sources.reviewed_on`, hoặc `month`/`day` của `holiday_rules` & `reminders`) **không** dùng Unix epoch hay timestamp offset địa phương để tính ngày.
   - Mốc thời điểm hệ thống (`published_at`, `activated_at`, `due_at_utc`, `sent_at`, `created_at`) là UTC Instant thuần túy.
3. **Tháng nhuận âm lịch tường minh:** Cả `holiday_rules` (`P0`) lẫn `reminders` (`P2`) biểu diễn tháng âm bằng `month` (`1..12`) kết hợp `leap_month_policy` hoặc `is_leap_month` (`BOOLEAN`). **Cấm tuyệt đối `month = 13`**.
4. **Tính bất biến của Snapshot (`Zero Version Mixing`):** Một `RuleVersion` khi đã chuyển sang `published` là **bất biến**. Mọi cập nhật rule/override tạo một `RuleVersion` mới, kiểm định checksum và chuyển đổi atomic qua con trỏ singleton `active_rule_version`.
5. **Không tạo migration trước `G02` (`AC 3`):** Tài liệu này dừng ở Logical ERD; không tạo `prisma/schema.prisma`, không tạo file SQL migration và không khởi chạy container DB thật trước khi Design Gate `G02` được Chủ dự án duyệt.

---

## 2. Phân biệt MVP Files vs MVP MySQL Runtime vs Future DB (`AC 2`)

Bảng dưới đây phân tách rành mạch vai trò lưu trữ giữa **File tĩnh Git (`S07`)**, **MySQL Runtime MVP (`S08` Chế độ B)** và **Future DB (`P1`/`P2`)** theo đúng 4 nhóm dữ liệu của hệ thống:

| Nhóm dữ liệu | Thực thể / Thành phần | MVP Source Files (`data/calendar/`, Git `S07`) | MVP MySQL 8.x Runtime (`P0`, `ADR-DB-001` Chế độ B) | Future DB (`P1`/`P2`, sau `X05`–`X08`) |
|---|---|---|---|---|
| **1. Calculated (`DATA-CORE` + đầu ra `DATA-CULT`)** | `SolarDate`, `LunarDate`, `DayInfo`, `MonthGrid`, `YearOverview`, `HolidayOccurrence`, `CanChi`, `SolarTermInfo`, `HourRange` | **Không lưu.** Chỉ lưu *golden fixtures* kiểm thử độc lập ở `packages/calendar-engine/tests/fixtures/`. | **Không lưu.** Engine tính toán động 100% theo request; chỉ cache render/aggregate tạm ở tầng ứng dụng theo `(params, rulesVersion)` (`S13`). | **Không lưu.** Vẫn giữ nguyên nguyên tắc Engine tính động. |
| **2. Reference & Rules (`DATA-REF` + cấu hình `FR-07`)** | `ReleaseManifest`, `RuleSource`, `RuleVersion`, `HolidayRule`, `HolidayOverride`, `CulturalRuleSet`, `ActiveRuleVersion` | **Có — Nguồn gốc kiểm duyệt (Canonical Import/Audit).** Mọi thay đổi rule/nguồn phải qua PR, JSON Schema Draft 2020-12, SHA-256 & validate 6 bước; đồng thời là fallback `RULE_REPO_MODE=file`. | **Có — 7 bảng Runtime (`P0`).** Import idempotent từ `data/calendar/` qua CLI; app runtime chỉ `SELECT` bản `published` theo `active_rule_version` qua `PrismaMySqlRuleRepository`. | **Mở rộng quy trình biên tập (`P2` nếu bật CMS):** Admin/Editor tạo `RuleVersion` `draft` qua CMS + ghi `audit_logs`, vẫn xuất bản atomic qua `active_rule_version`. |
| **3. Content Data (`DATA-STATIC` → `P1`/`P2`)** | Trang tĩnh `/gioi-thieu`, `/chinh-sach`; bài viết Văn khấn (`FR-10`), Phong tục/Ngũ hành (`FR-11`) | **MVP (`P0`):** Nội dung tĩnh `/gioi-thieu`, `/chinh-sach` nằm trong repo app gắn `rulesVersion`. | **MVP (`P0`): Không có bảng DB.** Các bài văn khấn/phong tục thuộc `P1`, chưa nằm trong MVP. | **Có bảng `content_articles` (`P1`/`P2`)** khi mở khóa `FR-10`/`FR-11` hoặc bật CMS (`TRG-DB-03`). |
| **4. User State & Audit (`DATA-STATE` → `P2`)** | URL params, form state, clock `Asia/Ho_Chi_Minh`; tài khoản, cài đặt cá nhân, nhắc lịch, thiết bị, thông báo, nhật ký kiểm toán | **MVP (`P0`):** Không lưu file cá nhân; không có PII (`NFR-12`). | **MVP (`P0`): Không có bảng DB.** App web read-only không đăng nhập; audit thay đổi rule dựa trên Git history + `rule_versions`. | **Có 6 bảng `P2` (`TRG-DB-01`, `TRG-DB-02`, `TRG-DB-05`):** `users`, `user_settings`, `reminders`, `user_devices`, `notifications`, `audit_logs`. |

### 2.1 Tổng hợp 14 Bảng trong Logical ERD Theo Phase & Kích hoạt

| # | Tên bảng Logic | Phase | Nhóm | Nguồn tạo dữ liệu | Ownership | Trạng thái triển khai |
|---:|---|---|---|---|---|---|
| 1 | `rule_sources` | **`P0` (MVP)** | `DATA-REF` | Import CLI từ `sources.json` | Editorial / System Maintainer | Triển khai sau `G02` (`F03`) |
| 2 | `rule_versions` | **`P0` (MVP)** | `DATA-REF` | Import CLI từ `manifest.json` | Release Maintainer | Triển khai sau `G02` (`F03`) |
| 3 | `rule_version_sources` | **`P0` (MVP)** | `DATA-REF` | Import CLI (mapping `RuleVersion` ↔ `RuleSource`) | Release Maintainer | Triển khai sau `G02` (`F03`) |
| 4 | `holiday_rules` | **`P0` (MVP)** | `DATA-REF` | Import CLI từ `holiday-rules.json` | Editorial / System Maintainer | Triển khai sau `G02` (`F03`) |
| 5 | `holiday_overrides` | **`P0` (MVP)** | `DATA-REF` | Import CLI từ `holiday-overrides/<YYYY>.json` | Editorial / System Maintainer | Triển khai sau `G02` (`F03`) |
| 6 | `calendar_rule_sets` | **`P0` (MVP)** | `DATA-REF` | Import CLI từ `cultural-rules.json` | Editorial / System Maintainer | Triển khai sau `G02` (`F03`) |
| 7 | `active_rule_version` | **`P0` (MVP)** | `DATA-REF` | Publish / Rollback CLI | Release Maintainer | Triển khai sau `G02` (`F03`) |
| 8 | `content_articles` | **`P1` / `P2`** | `DATA-CONTENT` | CMS hoặc seed bài `FR-10`/`FR-11` | Editorial / CMS Admin | **Future** (sau `X03`/`X07`) |
| 9 | `users` | **`P2`** | `DATA-USER` | Đăng ký / SSO / Admin invite | Chính User (chủ sở hữu tài khoản) & Auth Admin | **Future** (sau `X05`–`X07`) |
| 10 | `user_settings` | **`P2`** | `DATA-USER` | User preference (`FR-12`/`FR-15`) | Chính User (`user_id`) | **Future** (sau `X04`/`X07`) |
| 11 | `reminders` | **`P2`** | `DATA-USER` | User tạo nhắc lịch dương/âm (`FR-14`) | Chính User (`user_id`) | **Future** (sau `X08`) |
| 12 | `user_devices` | **`P2`** | `DATA-USER` | Đăng ký push token từ trình duyệt/app | Chính User (`user_id`) | **Future** (sau `X08`) |
| 13 | `notifications` | **`P2`** | `DATA-STATE` | Scheduler / Reminder worker (`FR-14`) | System Delivery Worker | **Future** (sau `X08`) |
| 14 | `audit_logs` | **`P2`** *(hoặc `TRG-DB-05`)* | `DATA-AUDIT` | Server / Admin / Publish action hooks | System Security / Audit | **Future** (sau `X05`–`X07` hoặc `TRG-DB-05`) |

---

## 3. Sơ đồ Logical ERD (`Mermaid erDiagram`)

### 3.1 ERD Tổng thể — Phân tách Ranh giới `P0` MVP vs `P1`/`P2` Future

```mermaid
erDiagram
    %% ===== P0 MVP: DATA-REF (ADR-DB-001 Mode B) =====
    rule_versions ||--o{ rule_version_sources : "cites"
    rule_sources ||--o{ rule_version_sources : "cited_in"
    rule_versions ||--o{ holiday_rules : "contains"
    rule_versions ||--o{ holiday_overrides : "contains"
    rule_versions ||--o{ calendar_rule_sets : "contains"
    rule_sources ||--o{ holiday_overrides : "primary_source"
    rule_versions ||--o| active_rule_version : "is_active"
    rule_versions ||--o{ active_rule_version : "previous_rollback"

    %% ===== P1/P2 FUTURE: CMS, USER, REMINDER & AUDIT =====
    rule_sources |o--o{ content_articles : "evidences_optional"
    rule_versions |o--o{ content_articles : "aligns_optional"
    users |o--o{ content_articles : "authors"

    users ||--|| user_settings : "has_preferences"
    users ||--o{ reminders : "owns"
    users ||--o{ user_devices : "registers"
    users ||--o{ notifications : "receives"
    reminders ||--o{ notifications : "triggers"
    user_devices |o--o{ notifications : "delivers_to"

    users |o--o{ audit_logs : "acts_as"
    rule_versions |o--o{ audit_logs : "tracked_in"
```

### 3.2 ERD Chi tiết Nhóm `P0` — MVP Reference Snapshot (`7 bảng DATA-REF`)

> Thiết kế giữ chính xác **7 bảng `DATA-REF`** đã phê duyệt tại `S08` ([ADR-DB-001.md](../adr/ADR-DB-001.md)), ánh xạ 1-1 với hợp đồng `S07` ([data-model.md](./data-model.md), [data-dictionary.md](./data-dictionary.md)) và không làm mất danh sách `sourceIds[]`.

```mermaid
erDiagram
    rule_versions {
        bigint id PK
        varchar version UK
        varchar schema_version
        varchar engine_compatibility
        enum status "draft|published|retired"
        char checksum_sha256 "64-hex or sha256:..."
        json files_manifest_json
        smallint min_solar_year
        smallint max_solar_year
        smallint verified_min_solar_year "nullable"
        smallint verified_max_solar_year "nullable"
        text changelog
        datetime published_at "UTC nullable"
        datetime retired_at "UTC nullable"
        datetime created_at "UTC"
    }

    rule_sources {
        bigint id PK
        varchar source_key UK
        varchar title
        varchar publisher
        enum source_type "legal-statute|gov-announcement|astronomical-ephemeris|editorial-reference"
        varchar version
        varchar license
        varchar reference_url "nullable"
        date accessed_on "Civil Date YYYY-MM-DD"
        date reviewed_on "Civil Date nullable"
        varchar reviewed_by "nullable"
        enum status "draft|published|retired"
        datetime created_at "UTC"
        datetime updated_at "UTC"
    }

    rule_version_sources {
        bigint rule_version_id PK,FK
        bigint rule_source_id PK,FK
        boolean is_primary
    }

    holiday_rules {
        bigint id PK
        bigint rule_version_id FK
        varchar rule_key "UK with rule_version_id"
        varchar title
        varchar short_note "nullable"
        enum basis "solar|lunar"
        enum recurrence "annual|lunar-monthly"
        tinyint month "1..12 or NULL (NO 13)"
        tinyint day "1..31 or 1..30"
        enum category "public-holiday|commemoration|tradition"
        enum leap_month_policy "regular-only|leap-only|both"
        enum significance "major|standard|monthly-observance"
        boolean is_official_day_off
        smallint effective_from_year "nullable"
        smallint effective_to_year "nullable"
        json source_keys_json "non-empty array of source_key"
        enum status "draft|published|retired"
        datetime created_at "UTC"
    }

    holiday_overrides {
        bigint id PK
        bigint rule_version_id FK
        bigint primary_source_id FK
        varchar override_key "UK with rule_version_id"
        smallint target_year
        enum override_type "add-day-off|replace-rule|cancel|annotate-swap"
        varchar target_rule_key "nullable"
        varchar title
        date solar_date "Civil Date YYYY-MM-DD"
        enum category "public-holiday|commemoration|tradition"
        enum significance "major|standard|monthly-observance"
        boolean is_official_day_off
        enum applies_to "all|public-sector|note-enterprise nullable"
        varchar announcement_ref
        json source_keys_json "non-empty array of source_key"
        enum status "draft|published|retired"
        datetime created_at "UTC"
    }

    calendar_rule_sets {
        bigint id PK
        bigint rule_version_id FK
        enum rule_type "cultural-bundle|can-chi|solar-term|auspicious-hours"
        enum status "draft|published|retired"
        json payload_json "CulturalRuleSet payload"
        char checksum_sha256
        json source_keys_json "array of source_key"
        datetime created_at "UTC"
    }

    active_rule_version {
        tinyint singleton_key PK "always 1"
        bigint rule_version_id UK,FK
        bigint previous_version_id FK "nullable for fast rollback"
        datetime activated_at "UTC"
        varchar activated_by
    }

    rule_versions ||--o{ rule_version_sources : "links"
    rule_sources ||--o{ rule_version_sources : "evidences"
    rule_versions ||--o{ holiday_rules : "owns"
    rule_versions ||--o{ holiday_overrides : "owns"
    rule_versions ||--o{ calendar_rule_sets : "owns"
    rule_sources ||--o{ holiday_overrides : "primary_source"
    rule_versions ||--o| active_rule_version : "currently_active"
    rule_versions ||--o{ active_rule_version : "rollback_target"
```

### 3.3 ERD Chi tiết Nhóm `P1` / `P2` — Future Extension (`7 bảng mở rộng`)

> Nhóm bảng này **chưa được triển khai ở MVP**; chỉ kích hoạt khi Chủ dự án phê duyệt phase mở rộng (`X03`/`X05`–`X08`) kèm ADR bảo mật/auth/retention riêng.

```mermaid
erDiagram
    content_articles {
        bigint id PK
        varchar slug UK
        varchar title
        text summary "nullable"
        longtext body_markdown
        enum category "prayer|custom|feng-shui|methodology-note"
        enum status "draft|published|archived"
        bigint primary_source_id FK "nullable -> rule_sources.id"
        bigint rule_version_id FK "nullable -> rule_versions.id"
        bigint author_id FK "nullable -> users.id"
        json source_keys_json "nullable"
        datetime published_at "UTC nullable"
        datetime archived_at "UTC nullable"
        datetime created_at "UTC"
        datetime updated_at "UTC"
    }

    users {
        bigint id PK
        varchar email UK
        varchar display_name
        enum role "member|editor|admin"
        enum status "active|suspended|deleted"
        datetime email_verified_at "UTC nullable"
        datetime last_login_at "UTC nullable"
        datetime deleted_at "UTC nullable"
        datetime created_at "UTC"
        datetime updated_at "UTC"
    }

    user_settings {
        bigint user_id PK,FK
        varchar locale "default vi-VN"
        varchar timezone "default Asia/Ho_Chi_Minh"
        enum theme "light|dark|system"
        enum font_scale "sm|md|lg"
        tinyint week_starts_on "default 1"
        datetime updated_at "UTC"
    }

    reminders {
        bigint id PK
        bigint user_id FK
        varchar title
        text note "nullable"
        enum calendar_type "solar|lunar"
        smallint target_year "nullable"
        tinyint month "1..12 (NO 13)"
        tinyint day "1..31 or 1..30"
        boolean is_leap_month "false for solar"
        enum leap_month_policy "regular-only|leap-only|both"
        enum recurrence_type "once|annual|lunar-monthly"
        smallint notify_before_minutes "default 0"
        time notify_time_local "HH:MM:SS in user timezone"
        datetime next_due_at_utc "UTC instant nullable"
        enum status "active|paused|completed|deleted"
        datetime created_at "UTC"
        datetime updated_at "UTC"
    }

    user_devices {
        bigint id PK
        bigint user_id FK
        enum platform "web-push|android|ios"
        varchar token_hash UK
        text endpoint_or_token_encrypted
        varchar device_label "nullable"
        boolean is_active
        datetime last_seen_at "UTC nullable"
        datetime revoked_at "UTC nullable"
        datetime created_at "UTC"
    }

    notifications {
        bigint id PK
        bigint reminder_id FK
        bigint user_id FK
        bigint device_id FK "nullable"
        enum channel "web-push|email|mobile-push"
        varchar dedup_key UK "idempotency key"
        datetime scheduled_for_utc "UTC"
        datetime sent_at "UTC nullable"
        enum status "pending|sent|failed|cancelled"
        varchar error_code "nullable"
        datetime created_at "UTC"
    }

    audit_logs {
        bigint id PK
        bigint actor_user_id FK "nullable -> users.id"
        enum actor_type "system-cli|user|editor|admin"
        varchar action "publish|rollback|create|update|delete|login"
        varchar entity_type
        varchar entity_id
        bigint rule_version_id FK "nullable -> rule_versions.id"
        varchar request_id "nullable"
        json metadata_json "sanitized diff/context"
        datetime created_at "UTC"
    }

    users ||--|| user_settings : "configures"
    users ||--o{ reminders : "creates"
    users ||--o{ user_devices : "owns"
    users ||--o{ notifications : "receives"
    reminders ||--o{ notifications : "schedules"
    user_devices |o--o{ notifications : "target_device"
    users |o--o{ content_articles : "writes"
    users |o--o{ audit_logs : "performs"
```

---

## 4. Đặc tả Chi tiết Từng Entity (Keys, Attributes, Ownership & Lifecycle)

### 4.1 Nhóm `P0` — MVP Reference Data (`7 bảng DATA-REF`)

#### 1. `rule_sources`
- **Mục đích:** Lưu danh mục nguồn gốc pháp lý, thông báo công vụ, nguồn thiên văn và tài liệu biên tập làm căn cứ chứng minh (*provenance*) cho mọi dữ liệu ngày lễ và `FR-07`.
- **PK & Business Keys:** `PK(id)`, `UK(source_key)` (khớp `RuleSource.sourceKey` từ `S07`, pattern `^src-[a-z0-9-]+$`).
- **Trường cốt lõi:** `title`, `publisher`, `source_type`, `version`, `license`, `reference_url`, `accessed_on` (Civil Date), `reviewed_on` (Civil Date), `reviewed_by`, `status`.
- **Ownership:** Nhóm biên tập nội dung & System Maintainer (chỉ sửa qua PR trên `data/calendar/versions/*/sources.json` và import CLI `lichviet_migrator`; app runtime chỉ có quyền `SELECT`).
- **Lifecycle:** `draft` → `published` → `retired`. Bản ghi `holiday_rules`/`holiday_overrides`/`calendar_rule_sets` có `status = 'published'` **không được** tham chiếu tới nguồn ở trạng thái `draft` hoặc `retired` (`IR-02`).

#### 2. `rule_versions`
- **Mục đích:** Đại diện cho một snapshot phiên bản quy tắc bất biến (tương ứng `ReleaseManifest.versions[]` trong `S07`).
- **PK & Business Keys:** `PK(id)`, `UK(version)` (vd: `vn-cal-2026.1`).
- **Trường cốt lõi:** `schema_version`, `engine_compatibility`, `status`, `checksum_sha256`, `files_manifest_json`, `min_solar_year`, `max_solar_year`, `verified_min_solar_year` (`NULL` cho tới khi pass `C03`–`C05` & `Q01`), `verified_max_solar_year`, `changelog`, `published_at` (UTC), `retired_at` (UTC).
- **Ownership:** Release Maintainer qua CLI import/publish.
- **Lifecycle:** `draft` → `published` → `retired`. Khi đã `published`, mọi bản ghi con (`holiday_rules`, `holiday_overrides`, `calendar_rule_sets`) gắn với `rule_version_id` đó **bị khóa sửa đổi** (immutable). Rollback thực hiện bằng cách giữ các phiên bản `published` trước đó và cập nhật con trỏ `active_rule_version`.

#### 3. `rule_version_sources`
- **Mục đích:** Bảng nối M:N chuẩn hóa quan hệ giữa `rule_versions` và `rule_sources`, xác nhận đầy đủ tập nguồn đã duyệt cho mỗi phiên bản snapshot.
- **PK & FKs:** Composite `PK(rule_version_id, rule_source_id)`; `FK(rule_version_id) -> rule_versions.id`; `FK(rule_source_id) -> rule_sources.id`.
- **Trường cốt lõi:** `rule_version_id`, `rule_source_id`, `is_primary` (đánh dấu nguồn chính của đợt phát hành khớp `RuleVersion.sourceIds`).
- **Ownership & Lifecycle:** Gắn liền vòng đời `rule_versions` (tạo đồng thời trong transaction import idempotent; xóa cascade chỉ khi xóa `rule_version` còn ở trạng thái `draft`).

#### 4. `holiday_rules`
- **Mục đích:** Lưu quy tắc ngày lễ dương lịch, ngày lễ âm lịch cố định hằng năm và mốc lặp hằng tháng âm lịch (`Mùng 1`, `Rằm`) theo từng `rule_version_id`.
- **PK, FK & Business Keys:** `PK(id)`, `FK(rule_version_id) -> rule_versions.id`, `UK(rule_version_id, rule_key)`.
- **Trường cốt lõi:** `rule_key`, `title`, `short_note`, `basis` (`solar|lunar`), `recurrence` (`annual|lunar-monthly`), `month` (`1..12` hoặc `NULL` khi `lunar-monthly` — cấm `13`), `day` (`1..31` hoặc `1..30`), `category`, `leap_month_policy`, `significance`, `is_official_day_off`, `effective_from_year`, `effective_to_year`, `source_keys_json`, `status`.
- **Bảo toàn `sourceIds[]` (`S07`):** Lưu `source_keys_json` (mảng không rỗng các `source_key`), được CLI import bước 3 kiểm tra 100% tồn tại trong `rule_version_sources` của cùng `rule_version_id` và có `rule_sources.status = 'published'`.
- **Ownership & Lifecycle:** Editorial / System Maintainer; bất biến sau khi `rule_versions.status = 'published'`. Engine runtime chỉ đọc dòng có `status = 'published'`.

#### 5. `holiday_overrides`
- **Mục đích:** Lưu các điều chỉnh ngày nghỉ chính thức theo từng năm dương lịch có công văn/thông báo Nhà nước (`add-day-off`, `replace-rule`, `cancel`, `annotate-swap`). Tuyệt đối không sinh dòng cho năm chưa có công văn.
- **PK, FK & Business Keys:** `PK(id)`, `FK(rule_version_id) -> rule_versions.id`, `FK(primary_source_id) -> rule_sources.id`, `UK(rule_version_id, override_key)`.
- **Trường cốt lõi:** `override_key`, `target_year`, `override_type`, `target_rule_key` (bắt buộc khi `replace-rule` hoặc `cancel`), `title`, `solar_date` (**Civil Date** `YYYY-MM-DD`, không TZ), `category`, `significance`, `is_official_day_off` (bắt buộc `false` nếu `cancel` hoặc `annotate-swap`), `applies_to`, `announcement_ref`, `source_keys_json`, `status`.
- **Liên kết nguồn:** Giữ `primary_source_id` (`FK -> rule_sources.id`, tương thích `MASTER_DESIGN.md` §7.3) **và** `source_keys_json` để giữ trọn vẹn mảng `sourceIds[]` khi chuyển đổi sang `RuleSnapshot` (`S07`), bảo đảm parity 100% giữa `FileRuleRepository` và `PrismaMySqlRuleRepository`.
- **Ownership & Lifecycle:** Editorial / System Maintainer; bất biến theo `rule_version_id`.

#### 6. `calendar_rule_sets`
- **Mục đích:** Lưu cấu hình cờ bật/tắt, quy ước và nguồn tham chiếu cho `FR-07` (`CulturalRuleSet`: `canChi`, `solarTerm`, `auspiciousHours`, kèm disclaimer chuẩn).
- **PK, FK & Business Keys:** `PK(id)`, `FK(rule_version_id) -> rule_versions.id`, `UK(rule_version_id, rule_type)`.
- **Trường cốt lõi:** `rule_type` (`cultural-bundle` ở bản v1 khớp 1-1 `cultural-rules.json`, sẵn sàng tách `can-chi` / `solar-term` / `auspicious-hours` nếu cần ở version sau), `status`, `payload_json`, `checksum_sha256`, `source_keys_json`.
- **Quy tắc an toàn `ADR-016`:** Nếu không có bản ghi `status = 'published'`, hoặc cờ `enabled = false`, hoặc `source_keys_json` rỗng trong `payload_json`, `CalendarEngine` trả `CulturalInfo.status = "unavailable"` cho riêng phần đó.

#### 7. `active_rule_version`
- **Mục đích:** Bảng singleton đúng **1 dòng** (`singleton_key = 1`) đóng vai trò con trỏ atomic tới phiên bản `RuleVersion` đang hoạt động trên runtime.
- **PK & FKs:** `PK(singleton_key)` (khóa cứng `= 1`), `UK(rule_version_id) + FK -> rule_versions.id`, `FK(previous_version_id) -> rule_versions.id` (nullable).
- **Trường cốt lõi:** `singleton_key`, `rule_version_id`, `previous_version_id`, `activated_at` (UTC), `activated_by`.
- **Ownership & Lifecycle:** Chỉ tài khoản CLI `lichviet_migrator` được cập nhật trong 1 database transaction (kèm kiểm tra `target.status = 'published'` trước khi switch); app runtime `lichviet_ro` chỉ `SELECT` join với `rule_versions`.

> **Ghi chú về việc giữ đúng 7 bảng `DATA-REF`:** `ADR-DB-001` (đã duyệt tại `S08`) chốt 7 bảng `DATA-REF` cho MVP. Do `S07` dùng `sourceIds: string[]` (1..N) trên `HolidayRule`, `HolidayOverride` và `CulturalRuleSet`, thiết kế dùng `rule_version_sources` làm bảng chuẩn hóa M:N ở cấp snapshot + `primary_source_id` trên `holiday_overrides` + `source_keys_json` được validator 6 bước kiểm tra toàn vẹn tại import CLI. Cách làm này giữ nguyên đúng **7 bảng** ở MVP, tránh phức tạp hóa migration `F03`, đồng thời đảm bảo `FileRuleRepository` và `PrismaMySqlRuleRepository` trả về `RuleSnapshot` giống nhau 100%.

---

### 4.2 Nhóm `P1` / `P2` — Future Extension (`7 bảng dự phòng`, chưa triển khai ở MVP)

#### 8. `content_articles` *(CMS / `FR-10` Văn khấn & `FR-11` Phong tục — `P1`/`P2`)*
- **Mục đích:** Lưu bài văn khấn tự biên soạn/có quyền sử dụng, giải thích phong tục, ngũ hành khi kích hoạt `FR-10`/`FR-11` qua CMS (`TRG-DB-03`).
- **PK, FKs & Keys:** `PK(id)`, `UK(slug)`, `FK(primary_source_id) -> rule_sources.id` (nullable), `FK(rule_version_id) -> rule_versions.id` (nullable), `FK(author_id) -> users.id` (nullable).
- **Ownership & Lifecycle:** Editorial / CMS Admin (`users.role ∈ {'editor', 'admin'}`). Lifecycle: `draft` → `published` → `archived`. Bài `published` bắt buộc có provenance (`primary_source_id` hoặc `source_keys_json`) theo chính sách `MASTER_DESIGN.md` §3 (`FR-10`/`FR-11`).
- **Ghi chú CMS cho Holiday/Calendar Rules (`TASK/S09`):** Nếu trong `P2` cho phép CMS chỉnh sửa `holiday_rules` / `holiday_overrides` / `calendar_rule_sets`, CMS **không** được tạo schema thứ hai hay sửa trực tiếp bản `published`, mà sẽ tạo một `rule_versions` mới ở trạng thái `draft`, thao tác trên các dòng thuộc `rule_version_id` đó, ghi nhận vào `audit_logs`, chạy kiểm định 6 bước rồi mới publish qua `active_rule_version`.

#### 9. `users` *(Tài khoản — `P2`, `FR-15`)*
- **Mục đích:** Quản lý danh tính người dùng đăng nhập (nhắc lịch cá nhân, đồng bộ cài đặt) và biên tập viên/quản trị viên nội bộ khi bật `X07`.
- **PK & Keys:** `PK(id)`, `UK(email)`.
- **Trường cốt lõi:** `email`, `display_name`, `role` (`member|editor|admin`), `status` (`active|suspended|deleted`), `email_verified_at`, `last_login_at`, `deleted_at`. (Cơ chế auth/session token hoặc OAuth provider table tách riêng trong ADR `X07`).
- **Ownership & Lifecycle:** Chủ tài khoản sở hữu hồ sơ cá nhân; Auth Admin quản lý trạng thái khóa/xóa. Lifecycle: `active` ↔ `suspended` → `deleted` (soft-delete + lịch sử xóa PII theo retention ADR ở `X07`).

#### 10. `user_settings` *(Cài đặt trình bày — `P2`, `FR-12`/`FR-15`)*
- **Mục đích:** Lưu tùy chọn giao diện (Light/Dark Mode, cỡ chữ, ngôn ngữ, múi giờ hiển thị nhắc lịch) đồng bộ qua tài khoản; ở `P0`/`P1` chưa có tài khoản thì chỉ dùng local state/cookie trình duyệt.
- **PK & FK:** `PK(user_id)` đồng thời là `FK(user_id) -> users.id` (quan hệ `1:1`).
- **Ownership & Lifecycle:** Thuộc toàn quyền của `user_id`; tạo mặc định khi tạo user, xóa cascade khi purge tài khoản `users`.

#### 11. `reminders` *(Nhắc lịch Âm/Dương — `P2`, `FR-14`)*
- **Mục đích:** Lưu lịch nhắc ngày giỗ âm, sinh nhật, sự kiện cá nhân theo lịch Dương hoặc Âm.
- **PK & FK:** `PK(id)`, `FK(user_id) -> users.id`.
- **Trường cốt lõi:** `title`, `note`, `calendar_type` (`solar|lunar`), `target_year` (nullable nếu lặp hằng năm), `month` (`1..12` — **cấm `13`**), `day` (`1..31` hoặc `1..30`), `is_leap_month` (boolean), `leap_month_policy` (`regular-only|leap-only|both`), `recurrence_type` (`once|annual|lunar-monthly`), `notify_before_minutes`, `notify_time_local`, `next_due_at_utc` (UTC instant để worker quét), `status` (`active|paused|completed|deleted`).
- **Nguyên tắc tính hạn nhắc:** `next_due_at_utc` **không** do SQL tự đoán ngày âm mà do service gọi `packages/calendar-engine` quy đổi theo `user_settings.timezone` (mặc định `Asia/Ho_Chi_Minh`) sau mỗi lần tạo/sửa hoặc gửi xong chu kỳ.
- **Ownership & Lifecycle:** Thuộc `user_id`; `active` ↔ `paused` → `completed` / `deleted`.

#### 12. `user_devices` *(Thiết bị nhận thông báo — `P2`, `FR-14`)*
- **Mục đích:** Lưu token/subscription Web Push hoặc thiết bị mobile (khi có `X10`) đã được người dùng cấp quyền nhận nhắc lịch.
- **PK & FK:** `PK(id)`, `FK(user_id) -> users.id`, `UK(token_hash)`.
- **Ownership & Lifecycle:** Thuộc `user_id`; `is_active = true` → thu hồi (`revoked_at` != NULL, `is_active = false`) khi user tắt thông báo, đăng xuất thiết bị hoặc push endpoint báo hết hạn (`410 Gone`).

#### 13. `notifications` *(Hàng đợi & Lịch sử Gửi Thông báo — `P2`, `FR-14`)*
- **Mục đích:** Theo dõi từng lần phát thông báo từ `reminders`, bảo đảm **idempotency** (không gửi trùng một mốc nhắc nhiều lần khi worker retry).
- **PK, FKs & Keys:** `PK(id)`, `FK(reminder_id) -> reminders.id`, `FK(user_id) -> users.id`, `FK(device_id) -> user_devices.id` (nullable với kênh `email`), `UK(dedup_key)`.
- **Ownership & Lifecycle:** System Worker sở hữu ghi trạng thái; `pending` → `sent` | `failed` | `cancelled`. Dữ liệu log cũ quá hạn retention sẽ được dọn định kỳ ở `P2`.

#### 14. `audit_logs` *(Nhật ký Kiểm toán — `P2` / `TRG-DB-05`)*
- **Mục đích:** Ghi nhận dấu vết ai (`actor_user_id` hoặc `system-cli`) đã thực hiện hành động nhạy cảm (`publish`, `rollback`, sửa `content_articles`, thao tác user/admin) vào thời điểm nào.
- **PK & FKs:** `PK(id)`, `FK(actor_user_id) -> users.id` (nullable cho tác vụ CLI hệ thống), `FK(rule_version_id) -> rule_versions.id` (nullable).
- **Ownership & Lifecycle:** Append-only bởi hệ thống (`INSERT` only, cấm `UPDATE`/`DELETE` ở tầng ứng dụng). Khi user bị xóa PII ở `users`, `actor_user_id` chuyển `NULL` (`ON DELETE SET NULL`) và `metadata_json` không lưu thông tin nhạy cảm/mật khẩu/token.

---

## 5. Ma trận Quan hệ (Cardinality, PK/FK & Referential Actions)

| Quan hệ (`Parent` → `Child`) | Phase | Cardinality | Khóa liên kết (FK → PK) | On Delete | On Update | Ghi chú nghiệp vụ |
|---|---|---|---|---|---|---|
| `rule_versions` → `rule_version_sources` | `P0` | `1 : N` *(hợp thành M:N)* | `rule_version_id` → `rule_versions.id` | `RESTRICT` *(chỉ `CASCADE` khi `draft` ở tầng CLI)* | `RESTRICT` | Không cho phép xóa `rule_version` đã `published`. |
| `rule_sources` → `rule_version_sources` | `P0` | `1 : N` *(hợp thành M:N)* | `rule_source_id` → `rule_sources.id` | `RESTRICT` | `RESTRICT` | Bảo toàn provenance mọi phiên bản đã xuất bản. |
| `rule_versions` → `holiday_rules` | `P0` | `1 : N` | `rule_version_id` → `rule_versions.id` | `RESTRICT` | `RESTRICT` | Mọi `HolidayRule` thuộc đúng 1 `RuleVersion` bất biến. |
| `rule_versions` → `holiday_overrides` | `P0` | `1 : N` | `rule_version_id` → `rule_versions.id` | `RESTRICT` | `RESTRICT` | Gom nhóm override theo phiên bản phát hành. |
| `rule_sources` → `holiday_overrides` | `P0` | `1 : N` | `primary_source_id` → `rule_sources.id` | `RESTRICT` | `RESTRICT` | Bảo đảm mọi override luôn gắn ít nhất 1 công văn nguồn. |
| `rule_versions` → `calendar_rule_sets` | `P0` | `1 : N` *(tối đa 1 dòng/loại)* | `rule_version_id` → `rule_versions.id` | `RESTRICT` | `RESTRICT` | Khóa duy nhất `(rule_version_id, rule_type)`. |
| `rule_versions` → `active_rule_version` *(active)* | `P0` | `1 : 0..1` | `rule_version_id` → `rule_versions.id` | `RESTRICT` | `RESTRICT` | Singleton (`singleton_key = 1`) chỉ trỏ tới bản `published`. |
| `rule_versions` → `active_rule_version` *(previous)* | `P0` | `1 : 0..1` | `previous_version_id` → `rule_versions.id` | `SET NULL` | `RESTRICT` | Hỗ trợ truy vết & rollback nhanh về phiên bản liền trước. |
| `rule_sources` → `content_articles` | `P1`/`P2` | `1 : 0..N` | `primary_source_id` → `rule_sources.id` | `RESTRICT` | `RESTRICT` | Bài văn khấn/phong tục dẫn nguồn khi bật CMS. |
| `rule_versions` → `content_articles` | `P1`/`P2` | `1 : 0..N` | `rule_version_id` → `rule_versions.id` | `SET NULL` | `RESTRICT` | Tùy chọn gắn phiên bản quy tắc lịch tương thích. |
| `users` → `content_articles` | `P1`/`P2` | `1 : 0..N` | `author_id` → `users.id` | `SET NULL` | `RESTRICT` | Giữ bài viết đã xuất bản ngay cả khi tài khoản tác giả ngưng hoạt động. |
| `users` → `user_settings` | `P2` | `1 : 1` | `user_id` → `users.id` | `CASCADE` | `RESTRICT` | 1 dòng cài đặt duy nhất cho mỗi user. |
| `users` → `reminders` | `P2` | `1 : 0..N` | `user_id` → `users.id` | `CASCADE` | `RESTRICT` | Mọi nhắc lịch thuộc sở hữu duy nhất 1 user. |
| `users` → `user_devices` | `P2` | `1 : 0..N` | `user_id` → `users.id` | `CASCADE` | `RESTRICT` | Một user có thể đăng ký nhiều trình duyệt/thiết bị. |
| `reminders` → `notifications` | `P2` | `1 : 0..N` | `reminder_id` → `reminders.id` | `CASCADE` | `RESTRICT` | Một nhắc lịch phát sinh nhiều lần gửi theo chu kỳ lặp. |
| `users` → `notifications` | `P2` | `1 : 0..N` | `user_id` → `users.id` | `CASCADE` | `RESTRICT` | Phục vụ truy vấn lịch sử thông báo theo user. |
| `user_devices` → `notifications` | `P2` | `1 : 0..N` | `device_id` → `user_devices.id` | `SET NULL` | `RESTRICT` | Không mất log lịch sử đã gửi nếu user hủy đăng ký thiết bị. |
| `users` → `audit_logs` | `P2` | `1 : 0..N` | `actor_user_id` → `users.id` | `SET NULL` | `RESTRICT` | Không xóa lịch sử kiểm toán khi đóng tài khoản. |
| `rule_versions` → `audit_logs` | `P2` | `1 : 0..N` | `rule_version_id` → `rule_versions.id` | `SET NULL` | `RESTRICT` | Truy vết lịch sử publish/rollback phiên bản quy tắc. |

---

## 6. Ownership, Bảo mật Truy cập & Quản lý Vòng đời Dữ liệu

### 6.1 Phân tách Quyền Truy cập (`Least Privilege`)
1. **MVP (`P0` — Chế độ B `ADR-DB-001`):**
   - Tài khoản runtime **`lichviet_ro`** (dùng bởi container `app` Next.js): chỉ được cấp quyền **`SELECT`** trên 7 bảng `DATA-REF`; **cấm** `INSERT`/`UPDATE`/`DELETE`/DDL.
   - Tài khoản vận hành **`lichviet_migrator`** (chỉ dùng bởi CLI `migrate` / `import` / `publish` / `rollback`): được cấp quyền DDL và DML trên 7 bảng `DATA-REF`, **không** gắn vào biến môi trường của web server runtime.
2. **Future (`P2` — `X05`–`X08`):**
   - Khi kích hoạt bảng người dùng & nhắc lịch, bắt buộc tách tài khoản app runtime cho nhóm bảng `P2` (`SELECT`/`INSERT`/`UPDATE` theo row-level `WHERE user_id = :authUserId`), giữ nguyên `DATA-REF` ở chế độ chỉ đọc đối với user thường, và bổ sung ADR bảo mật/PII riêng (`X07`).

### 6.2 Vòng đời Snapshot `RuleVersion` (Import → Publish → Rollback)
```mermaid
stateDiagram-v2
    [*] --> draft : "CLI import từ data/calendar/versions/{version}"
    draft --> published : "Pass 6 bước validate + checksum SHA-256"
    draft --> [*] : "Hủy/thay thế bản nháp lỗi"
    published --> published : "Atomic update active_rule_version (Active)"
    published --> retired : "Ngưng hiệu lực / thay thế vĩnh viễn"
    retired --> published : "Chỉ khôi phục nếu đã qua kiểm chứng lại (khuyến nghị tạo version mới)"
```
- **Quy tắc chống sửa chéo:** Một khi `rule_versions.status = 'published'`, hệ thống không chỉnh sửa in-place các dòng `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`. Muốn sửa lỗi dữ liệu, tạo `RuleVersion` mới trong Git (`S07`), chạy regression fixture + validate 6 bước, import vào DB, chuyển `active_rule_version` và invalidate cache Next.js (`S13`).

---

## 7. Điểm Nối Sang `S10` (Physical Schema & Migration) & Rủi ro Mở

### 7.1 Đầu mục Bàn giao Sang `S10` (`docs/design/database-physical-design.md`)
Từ Logical ERD này, `S10` sẽ thiết kế chi tiết ở mức vật lý MySQL 8.x + Prisma:
1. Kiểu dữ liệu MySQL cụ thể cho từng cột (`BIGINT UNSIGNED`, `VARCHAR`, `CHAR(64)`/`CHAR(71)`, `DATE`, `SMALLINT`, `TINYINT UNSIGNED`, `JSON`, `DATETIME(3)`), `NULL`/`DEFAULT`, `CHECK` constraints (vd: `month BETWEEN 1 AND 12`, `day BETWEEN 1 AND 31`, `category <> 'public-holiday' => is_official_day_off = 0`, `override_type IN ('cancel', 'annotate-swap') => is_official_day_off = 0`).
2. Chiến lược **Index theo mẫu truy vấn thực tế** (vd: `(rule_version_id, status)` trên `holiday_rules`, `(rule_version_id, target_year, status)` và `(rule_version_id, solar_date)` trên `holiday_overrides`, `(status, next_due_at_utc)` cho `reminders` ở `P2`).
3. Quy trình `prisma migrate` (`F03`), CLI import idempotent & verify SHA-256 từ `data/calendar/`, atomic publish/rollback `active_rule_version`, quyền `lichviet_ro` vs `lichviet_migrator`, và quy trình `mysqldump` backup/restore + kiểm thử parity `FileRuleRepository` vs `PrismaMySqlRuleRepository`.

### 7.2 Rủi ro & Giả định Ghi nhận
1. **Ràng buộc 7 bảng `DATA-REF` vs `sourceIds[]` nhiều-nhiều (`Proposed` chuyển `S10`):** Giữ đúng 7 bảng bằng `rule_version_sources` + `holiday_overrides.primary_source_id` + `source_keys_json` (validated tại CLI import) giúp tối giản schema MVP và khớp 100% `ADR-DB-001`. Nếu `S10` hoặc `X05` cần truy vấn SQL ngược `"một rule_source cụ thể đang được dùng ở những holiday_rule nào"`, có thể xem xét bổ sung bảng nối `holiday_rule_sources` khi duyệt `S10`/`S15` hoặc `X05`.
2. **Chi tiết Auth/Session ở `P2`:** `users` trong `S09` giữ ở mức thực thể định danh cốt lõi; bảng session/OAuth/password hash không đưa trước vào MVP vì thuộc `X07`.

---

## 8. Checklist Tự kiểm tra Nghiệm thu `S09`

- [x] **AC 1 — ERD có quan hệ, không lưu tất cả lịch ngày nếu không cần:** Đã thiết kế 3 sơ đồ ERD (`erDiagram`) với đầy đủ cardinality, PK/FK và khẳng định không lưu ~73.049 ngày tính toán (`DATA-CORE`) vào SQL.
- [x] **AC 2 — Phân biệt rõ MVP files vs MVP MySQL runtime vs future DB:** Đã lập bảng phân tách 3 tầng (§2) và danh mục 14 bảng rõ Phase (`P0` = 7 bảng `DATA-REF` đã duyệt ở `S08`; `P1`/`P2` = 7 bảng mở rộng: `content_articles`, `users`, `user_settings`, `reminders`, `user_devices`, `notifications`, `audit_logs`), cùng cơ chế vận hành song song với file tĩnh `data/calendar/` (`S07`).
- [x] **AC 3 — Không tạo migration:** Không tạo `prisma/schema.prisma`, không tạo file SQL migration, không scaffold code hay tạo DB thật trước `G02`.
- [x] **Đầy đủ các hạng mục yêu cầu trong `TASK/S09` & `PLAN TASK.md` §3:** Đủ tất cả entity yêu cầu (`rule_sources`, `rule_versions`, `rule_version_sources`, `holiday_rules`, `holiday_overrides`, `calendar_rule_sets`, `active_rule_version`, `content_articles`, `users`, `user_settings`, `reminders`, `user_devices`, `notifications`, `audit_logs`), rõ cardinality, PK/FK, ownership, lifecycle và bảng thuộc phase nào.
