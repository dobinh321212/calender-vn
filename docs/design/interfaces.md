# Đặc tả Service Interface, Error Model & API Contract — Lịch Việt

- **Task ID:** `S11`
- **Ngày lập:** `2026-12-18`
- **Trạng thái:** **`Proposed` (Chờ Reviewer Agent kiểm định độc lập và Chủ dự án phê duyệt tại `S15` / `G02`; giữ `ADR-API-001` đúng trạng thái theo [decision-log.md](../project/decision-log.md))**
- **Phạm vi Phase:** Design Phase trước `G02` — đặc tả giao diện dịch vụ nội bộ (`CalendarEngine`, `CalendarService`, `ClockAdapter`, `RuleRepository`), mô hình lỗi chuẩn hóa (`CalendarErrorCode` → Web/HTTP), bộ chuyển đổi route Web (`RouteParser`) & `TypedCalendarApiClient`, hợp đồng `/api/v1` + `/healthz` ([contracts/openapi/calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml)) và phương án API riêng có điều kiện; **KHÔNG** scaffold source code hay tạo DB thật trước Design Gate `G02`.
- **Tài liệu tham chiếu bắt buộc:**
  - [MASTER_DESIGN.md](../MASTER_DESIGN.md) (v1.2 — Next.js Full-stack + TypeScript + MySQL, §4.1–§4.5, §5.3–§5.4, §6.1–§6.3, §7.1–§7.2, §18 `ADR-API-001`)
  - [00-product-brief.md](../00-product-brief.md) (`A01` — `DONE`, `/api/v1` phục vụ web same-origin thuộc MVP)
  - [traceability.md](../requirements/traceability.md) (`A03` — `DONE`)
  - [01-system-design.md](../01-system-design.md) & [ADR-003-004.md](../adr/ADR-003-004.md) (`S06` — `DONE`)
  - [calendar-engine.md](./calendar-engine.md) (`S03` — `DONE`)
  - [cultural-rules.md](./cultural-rules.md) & [ADR-008.md](../adr/ADR-008.md) (`S04` — `DONE`)
  - [holiday-rules.md](./holiday-rules.md) & [ADR-014.md](../adr/ADR-014.md) (`S05` — `DONE`)
  - [data-model.md](./data-model.md) & [data-dictionary.md](./data-dictionary.md) (`S07` — `DONE`)
  - [ADR-DB-001.md](../adr/ADR-DB-001.md) (`S08` — `DONE`, Chế độ B MySQL 8.x + Prisma `Accepted`)
  - [database-physical-design.md](./database-physical-design.md) (`S10` — `DONE`)
  - [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml) *(OpenAPI 3.0.3 spec đồng đầu ra của `S11`)*

---

## 1. Mục tiêu, Kiến trúc Giao tiếp & Nguyên tắc Không Trùng lặp (`AC 2`)

### 1.1 Mục tiêu của Đặc tả `S11`
Thiết lập hợp đồng giao tiếp thống nhất giữa các tầng trong ứng dụng Next.js Modular Monolith để:
1. **Một nguồn chân lý tính toán (`Zero Calculation Duplication`):** Toàn bộ chuyển đổi dương–âm, số học ngày dân dụng (`JDN`), ngày lễ và `FR-07` (`CulturalInfo<T>`) chỉ chạy trong `packages/calendar-engine`.
2. **Nhất quán tuyệt đối giữa SSR và Client/API:** Next.js Server Components và Route Handlers `/api/v1/calendar/*` gọi chung một `CalendarService`, dùng chung `ClockAdapter` (`Asia/Ho_Chi_Minh`) và cùng một `RuleSnapshot` đang active từ `RuleRepository` (MySQL 8.x + Prisma theo `ADR-DB-001` Chế độ B, hoặc fallback file `data/calendar/`).
3. **Đồng bộ hoàn chỉnh các mở rộng `S04`, `S05`, `S07`, `S08`:**
   - Giữ nguyên 4 optional fields của `S04` (`SolarTermInfo.previousTermName`, `SolarTermInfo.startedOn`, `HourRange.hourGroupKey`, `HourRange.segmentRole`).
   - Áp dụng `RuleSource` hợp nhất (`S07`) và công thức `HolidayOccurrence.ruleKey = override.targetRuleKey ?? override.overrideKey` (`D-S07-03`).

### 1.2 Sơ đồ Luồng Phụ thuộc & Giao tiếp Giữa Các Tầng

```mermaid
flowchart LR
  subgraph Client["Browser (Client Islands: SCR-05, Today Sync)"]
    UI_C["Client Components"] --> API_C["TypedCalendarApiClient\n(Zod validate + timeout, 0 fallback math)"]
  end

  subgraph NextBoundary["Next.js App Router Boundary (apps/web/src/app/)"]
    SSR["Server Components / Pages\n(RouteParser -> CalendarService)"]
    RH["Route Handlers /api/v1/calendar/* & /healthz\n(Zod HTTP Validate -> CalendarService -> ErrorMapper)"]
  end

  subgraph AppLayer["Server Application Services (apps/web/src/server/calendar/)"]
    SVC["CalendarService\n(getTodayView, getDayView, getMonthView,\ngetYearView, convert*, getLunarMonthOptions,\ngetHolidaysByYear, getMeta, getHealthStatus)"]
    CLK["ClockAdapter\n(Asia/Ho_Chi_Minh -> SolarDate)"]
    REPO["RuleRepository Port\n(getActiveSnapshot, getSnapshotByVersion, checkReadiness)"]
  end

  subgraph Infra["Infrastructure (apps/web/src/server/db/)"]
    PRISMA["PrismaMySqlRuleRepository\n(ADR-DB-001 Mode B Accepted)"]
    FILE["FileRuleRepository\n(Fallback RULE_REPO_MODE=file)"]
  end

  subgraph Core["packages/calendar-engine (Pure TypeScript)"]
    ENG["CalendarEngine & Pure Solar Helpers\n(0 React, 0 Next, 0 Prisma, 0 Date.now)"]
  end

  API_C -- "Same-origin HTTPS JSON" --> RH
  SSR -- "Gọi trực tiếp (0 HTTP loopback)" --> SVC
  RH --> SVC
  SVC --> CLK
  SVC --> REPO
  SVC --> ENG
  PRISMA -. implements .-> REPO
  FILE -. implements .-> REPO
```

### 1.3 Ma trận Phân tách Trách nhiệm (Chống Duplicate Logic)

| Tầng | Được phép làm | Nghiêm cấm (Anti-Duplication Guardrail) |
|---|---|---|
| **`packages/calendar-engine`** | Thực thi toàn bộ phép tính lịch dân dụng (`validateSolarDate`, `validateLunarDate`, `solarToLunar`, `lunarToSolar`, `getLunarMonthOptions`, `getDayInfo`, `getMonthGrid`, `getYearOverview`, `getHolidays`, `addSolarDays`, `getWeekday`, formatters). | Import `react`, `next/*`, `@prisma/client`, `fs`, `fetch`, `Date.now()` / `new Date()`, đọc `process.env.TZ`. |
| **`ClockAdapter`** (`server/calendar/`) | Chuyển `now` từ đồng hồ hệ thống sang `SolarDate` tại `Asia/Ho_Chi_Minh` (`UTC+7`), tính số giây còn lại tới `00:00:00 VN` tiếp theo cho cache TTL. | Thực hiện tính âm lịch hay kiểm tra ngày lễ. |
| **`RuleRepository`** (`server/db/` & `server/calendar/`) | Nạp `RuleSnapshot` (`status === "published"`) từ MySQL (`PrismaMySqlRuleRepository`) hoặc file tĩnh (`FileRuleRepository`), kiểm checksum & readiness. | Trả bản ghi `draft`/`retired`, trộn 2 `rulesVersion`, hoặc lưu ngày lịch tính toán vào DB. |
| **`CalendarService`** (`server/calendar/`) | Điều phối `ClockAdapter` + `RuleRepository` + `CalendarEngine`; gán `isToday`, tính `prevDate`/`nextDate` bằng `engine.addSolarDays`, đóng gói DTO và cache metadata. | Tự viết lại công thức năm nhuận, offset ngày, `lunarToSolar`, hoặc filter `HolidayRule` ngoài Engine. |
| **Next.js SSR Pages** (`app/**`) | Parse params/query qua `RouteParser`, xử lý canonical redirect (`308`) hoặc `notFound()` (`404`), gọi `CalendarService` trực tiếp, tạo SEO metadata. | Tự gọi `fetch("/api/v1/...")` từ Server Component; query Prisma trực tiếp từ Page. |
| **Route Handlers** (`app/api/v1/**`) | Validate query/path bằng `Zod`, sinh `requestId`, gọi `CalendarService`, ánh xạ `Result<T>` sang HTTP status (`200/422/429/500/503`) và `ApiErrorResponse`. | Tự tính lịch; trả stack trace, thông báo lỗi SQL/Prisma hoặc chi tiết kết nối nội bộ. |
| **`TypedCalendarApiClient` & UI** (`lib/api/`, `features/`) | Gửi request `/api/v1/calendar/*`, timeout, validate response DTO bằng `Zod`, hiển thị lỗi tại trường (`fields`). | Tự tính âm lịch / Can Chi bằng JS ở trình duyệt hoặc suy đoán kết quả khi API lỗi/timeout. |

---

## 2. Hợp đồng Pure Engine (`packages/calendar-engine`)

### 2.1 Kiểu Dữ liệu & DTO Hợp nhất (`S03` + `S04` + `S05` + `S07`)

Toàn bộ kiểu dưới đây kế thừa chuẩn hóa từ [data-model.md §4](./data-model.md) và [data-dictionary.md](./data-dictionary.md):

```ts
export interface SolarDate {
  readonly year: number;  // Integer; ngoài range chỉ được phép ở MonthCell ngoài biên hoặc trước validate range
  readonly month: number; // Integer 1..12
  readonly day: number;   // Integer 1..daysInSolarMonth(year, month)
}

export interface LunarDate {
  readonly year: number;        // [minSolarYear - 1 .. maxSolarYear]
  readonly month: number;       // Integer 1..12 (Cấm tuyệt đối month = 13)
  readonly day: number;         // Integer 1..29 hoặc 1..30
  readonly isLeapMonth: boolean;
}

export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7; // Thứ Hai = 1 .. Chủ nhật = 7

export type CalendarErrorCode =
  | "INVALID_DATE"
  | "OUT_OF_SUPPORTED_RANGE"
  | "INVALID_LEAP_MONTH"
  | "INVALID_LUNAR_DAY"
  | "DATA_UNAVAILABLE";

export type CalendarInputField =
  | "year"
  | "month"
  | "day"
  | "isLeapMonth"
  | "date"
  | "range";

export interface CalendarError {
  readonly ok: false;
  readonly code: CalendarErrorCode;
  readonly message: string;
  readonly field?: CalendarInputField;
  readonly details?: Readonly<Record<string, string | number | boolean>>;
}

export type Result<T> =
  | { readonly ok: true; readonly data: T }
  | CalendarError;

export type CulturalInfo<T> =
  | {
      readonly status: "verified";
      readonly value: T;
      readonly sourceIds: readonly string[];
      readonly rulesVersion: string;
    }
  | {
      readonly status: "unavailable";
      readonly reason: string;
    };

export interface CanChi {
  readonly year: string;
  readonly month: string;
  readonly day: string;
  readonly conventionId: "vn-canchi-tet-lunar-v1" | "vn-canchi-tietkhi-v1";
}

export interface SolarTermInfo {
  readonly name: string;
  readonly isTransitionDay: boolean;
  readonly transitionAt?: string;     // YYYY-MM-DDTHH:mm:ss+07:00 (khi isTransitionDay === true)
  readonly previousTermName?: string; // Sync S04
  readonly startedOn?: SolarDate;     // Sync S04 (Civil Date thuần)
}

export interface HourRange {
  readonly startMinute: number;        // 0..1439
  readonly endMinuteExclusive: number; // 1..1440
  readonly chiName: string;
  readonly label: string;
  readonly type: "good" | "other";
  readonly hourGroupKey?: string;      // Sync S04 ("ty" .. "hoi")
  readonly segmentRole?: "after-midnight" | "before-midnight" | "full"; // Sync S04
}
```

### 2.2 Interface `CalendarEngine` & Pure Stateless Helpers

```ts
export interface CalendarEngine {
  readonly config: CalendarConfig;
  readonly rulesVersion: string;

  validateSolarDate(input: SolarDate): Result<SolarDate>;
  validateLunarDate(input: LunarDate): Result<LunarDate>;
  solarToLunar(input: SolarDate): Result<LunarDate>;
  lunarToSolar(input: LunarDate): Result<SolarDate>;
  getLunarMonthOptions(lunarYear: number): Result<readonly LunarMonthOption[]>;
  getDayInfo(input: SolarDate): Result<DayInfo>;
  getMonthGrid(year: number, month: number): Result<MonthGrid>;
  getYearOverview(year: number): Result<YearOverview>;
  getHolidays(solarYear: number): Result<readonly HolidayOccurrence[]>;
}
```

Các **pure helpers** export độc lập từ `packages/calendar-engine` (không cần `RuleSnapshot` hay `AstronomyProvider`):
- `validateSolarDateRaw(input: SolarDate): Result<SolarDate>`
- `validateSolarDateInRange(input: SolarDate, minYear: number, maxYear: number): Result<SolarDate>`
- `isSolarLeapYear(year: number): boolean`
- `daysInSolarMonth(year: number, month: number): Result<28 | 29 | 30 | 31>`
- `getWeekday(date: SolarDate): Result<Weekday>`
- `compareSolarDates(a: SolarDate, b: SolarDate): Result<-1 | 0 | 1>`
- `addSolarDays(date: SolarDate, offsetDays: number, bounds?: SolarRange): Result<SolarDate>`
- `formatIsoCivilDate(date: SolarDate): Result<string>` (`"YYYY-MM-DD"`)
- `formatSolarDateVi(date: SolarDate): Result<string>`
- `formatLunarDateVi(lunar: LunarDate): Result<string>` *(luôn hiển thị `"nhuận"` khi `isLeapMonth === true`)*

---

## 3. Server Application Interfaces (`apps/web/src/server/calendar/`)

### 3.1 `ClockAdapter` & `RuleRepository` Port

```ts
export interface ClockAdapter {
  /** Trả SolarDate hiện tại theo múi giờ chuẩn Asia/Ho_Chi_Minh (UTC+7). */
  getTodaySolar(): SolarDate;

  /** Trả chuỗi giờ hiện tại tại VN dạng ISO-8601 +07:00 phục vụ metadata/audit. */
  getNowIsoVn(): string;

  /** Số giây nguyên >= 1 còn lại tới 00:00:00 Asia/Ho_Chi_Minh ngày kế tiếp (dùng cho TTL trang / và /today). */
  getSecondsUntilVnMidnight(): number;
}

export interface RepositoryHealth {
  readonly healthy: boolean;
  readonly mode: "mysql" | "file";
  readonly activeVersion: string | null;
}

export interface RuleRepository {
  /** Đọc RuleSnapshot đang active có status === "published". Thiếu hoặc sai checksum trả DATA_UNAVAILABLE. */
  getActiveSnapshot(): Promise<Result<RuleSnapshot>>;

  /** Đọc RuleSnapshot theo version cụ thể (chỉ chấp nhận "published" cho runtime public). */
  getSnapshotByVersion(version: string): Promise<Result<RuleSnapshot>>;

  /** Kiểm tra kết nối DB/file cho /healthz; không ném exception lộ thông tin nhạy cảm. */
  checkReadiness(): Promise<RepositoryHealth>;
}
```

> **Triển khai theo `ADR-DB-001` (`S08` Chế độ B `Accepted`):**
> - Mặc định runtime MVP sử dụng `PrismaMySqlRuleRepository` (`RULE_REPO_MODE=mysql`, kết nối qua tài khoản read-only `lichviet_ro` tới 7 bảng `DATA-REF`).
> - `FileRuleRepository` (`RULE_REPO_MODE=file`) đọc từ `data/calendar/` dùng làm lớp dự phòng khẩn cấp và kiểm định parity ở `F03`.

### 3.2 `CalendarService` Interface & DTO Tầng Ứng dụng

`CalendarService` là **cổng nghiệp vụ duy nhất** cho cả Next.js Server Components và Route Handlers `/api/v1`:

```ts
export interface SolarRange {
  readonly minSolarYear: number;
  readonly maxSolarYear: number;
}

export interface DayNavigationLinks {
  readonly prevDate: SolarDate | null; // null khi đang ở minSolarYear-01-01 (tính qua engine.addSolarDays)
  readonly nextDate: SolarDate | null; // null khi đang ở maxSolarYear-12-31
  readonly monthPath: string;          // "/lich-thang/YYYY/MM"
}

export interface DayViewDto {
  readonly dayInfo: DayInfo;           // dayInfo.isToday được gán so với ClockAdapter.getTodaySolar()
  readonly navigation: DayNavigationLinks;
}

export interface TodayViewDto {
  readonly dayInfo: DayInfo;           // dayInfo.isToday === true
  readonly navigation: DayNavigationLinks;
  readonly monthGrid: MonthGrid;       // Lưới tháng hiện tại cho desktop/mobile SCR-01
  readonly upcomingHolidays: readonly HolidayOccurrence[]; // Lọc từ engine.getHolidays cho tháng/quý gần nhất
  readonly todaySolar: SolarDate;
}

export interface MonthViewDto {
  readonly grid: MonthGrid;
  readonly todaySolar: SolarDate;
  readonly selectedDay: number;        // Ngày hợp lệ được chọn trên panel (mặc định: today nếu cùng tháng, else 1 — TBD-04)
  readonly selectedDayInfo: DayInfo;   // Kết quả engine.getDayInfo cho ngày đang chọn trên panel
  readonly monthHolidays: readonly HolidayOccurrence[];
}

export interface YearViewDto {
  readonly overview: YearOverview;
  readonly todaySolar: SolarDate;
}

export interface SolarToLunarConversionDto {
  readonly solar: SolarDate;
  readonly lunar: LunarDate;
  readonly weekday: Weekday;
  readonly lunarLabelVi: string;
  readonly canChi: CulturalInfo<CanChi>;
  readonly holidays: readonly HolidayOccurrence[];
  readonly dayDetailPath: string;      // "/lich-ngay/YYYY-MM-DD"
  readonly rulesVersion: string;
}

export interface LunarToSolarConversionDto {
  readonly lunar: LunarDate;
  readonly solar: SolarDate;
  readonly weekday: Weekday;
  readonly lunarLabelVi: string;
  readonly canChi: CulturalInfo<CanChi>;
  readonly holidays: readonly HolidayOccurrence[];
  readonly dayDetailPath: string;      // "/lich-ngay/YYYY-MM-DD"
  readonly rulesVersion: string;
}

export interface LunarMonthsDto {
  readonly lunarYear: number;
  readonly months: readonly LunarMonthOption[];
}

export interface HolidaysYearQuery {
  readonly category?: HolidayCategory;
  readonly includeMonthly?: boolean;   // Mặc định true cho API; lọc Mùng 1/Rằm khi false
}

export interface HolidaysYearDto {
  readonly year: number;
  readonly occurrences: readonly HolidayOccurrence[];
  readonly hasOfficialOverridesForYear: boolean;
  readonly sources: readonly RuleSource[];
}

export interface CalendarMetaDto {
  readonly timezone: "Asia/Ho_Chi_Minh";
  readonly utcOffsetMinutes: 420;
  readonly weekStartsOn: 1;
  readonly engineVersion: string;
  readonly rulesVersion: string;
  readonly supportedSolarRange: SolarRange;
  readonly verifiedSolarRange: SolarRange | null;
  readonly culturalAvailability: {
    readonly canChi: "verified" | "unavailable";
    readonly solarTerm: "verified" | "unavailable";
    readonly auspiciousHours: "verified" | "unavailable";
    readonly disclaimer: string;
  };
  readonly sources: readonly RuleSource[];
}

export interface HealthCheckDto {
  readonly status: "ok" | "degraded" | "unavailable";
  readonly checks: {
    readonly engine: "up" | "down";
    readonly repository: "up" | "down";
  };
  readonly repositoryMode: "mysql" | "file";
  readonly rulesVersion?: string;
  readonly timestampUtc: string;
}

export interface ServiceContextMeta {
  readonly rulesVersion: string;
  readonly engineVersion: string;
  readonly timezone: "Asia/Ho_Chi_Minh";
  readonly supportedRange: SolarRange;
  readonly verifiedRange: SolarRange | null;
}

export interface ServiceResponse<T> {
  readonly data: T;
  readonly meta: ServiceContextMeta;
}

export interface CalendarService {
  getTodayView(): Promise<Result<ServiceResponse<TodayViewDto>>>;
  getTodayDayInfo(): Promise<Result<ServiceResponse<DayInfo>>>;
  getDayInfo(input: SolarDate): Promise<Result<ServiceResponse<DayInfo>>>;
  getDayView(input: SolarDate): Promise<Result<ServiceResponse<DayViewDto>>>;
  getMonthGrid(year: number, month: number): Promise<Result<ServiceResponse<MonthGrid>>>;
  getMonthView(year: number, month: number, selectedDay?: number): Promise<Result<ServiceResponse<MonthViewDto>>>;
  getYearOverview(year: number): Promise<Result<ServiceResponse<YearOverview>>>;
  getYearView(year: number): Promise<Result<ServiceResponse<YearViewDto>>>;
  convertSolarToLunar(input: SolarDate): Promise<Result<ServiceResponse<SolarToLunarConversionDto>>>;
  convertLunarToSolar(input: LunarDate): Promise<Result<ServiceResponse<LunarToSolarConversionDto>>>;
  getLunarMonthOptions(lunarYear: number): Promise<Result<ServiceResponse<LunarMonthsDto>>>;
  getHolidaysByYear(solarYear: number, query?: HolidaysYearQuery): Promise<Result<ServiceResponse<HolidaysYearDto>>>;
  getMeta(): Promise<Result<ServiceResponse<CalendarMetaDto>>>;
  getHealthStatus(): Promise<HealthCheckDto>;
}
```

### 3.3 Bảng Ủy quyền Từng Method của `CalendarService` sang `CalendarEngine`

| Method `CalendarService` | Hàm Engine được gọi | Bổ sung ở tầng Service (không lặp phép tính) |
|---|---|---|
| `getTodayView` / `getTodayDayInfo` | `engine.getDayInfo(todaySolar)`, `engine.getMonthGrid(...)`, `engine.getHolidays(...)`, `addSolarDays` | Gắn `todaySolar` từ `ClockAdapter`, set `isToday: true`, tạo `navigation`. |
| `getDayView` / `getDayInfo` | `engine.getDayInfo(input)`, `addSolarDays(input, -1/+1, supportedRange)` | So sánh `compareSolarDates(input, todaySolar) === 0` để gán `isToday`; gắn `prevDate`/`nextDate`. |
| `getMonthView` / `getMonthGrid` | `engine.getMonthGrid(year, month)`, `engine.getDayInfo(selectedSolar)` | Xác định `selectedDay` hợp lệ từ query `?day=DD` hoặc mặc định, truyền `todaySolar` cho UI đánh dấu ô Hôm nay. |
| `getYearView` / `getYearOverview` | `engine.getYearOverview(year)` *(tuyệt đối không gọi `getDayInfo` 365 lần)* | Truyền `todaySolar` để highlight năm/ngày hiện tại nếu trùng năm. |
| `convertSolarToLunar` | `engine.getDayInfo(input)` *(hoặc `solarToLunar` + `getWeekday` + `holidays`)* | Bổ sung `lunarLabelVi` qua `formatLunarDateVi` và `dayDetailPath`. |
| `convertLunarToSolar` | `engine.lunarToSolar(input)` → `engine.getDayInfo(solar)` | Trả `solar`, `lunar`, `weekday`, `canChi`, `holidays`, `dayDetailPath`. |
| `getLunarMonthOptions` | `engine.getLunarMonthOptions(lunarYear)` | Đóng gói `LunarMonthsDto` cùng `meta`. |
| `getHolidaysByYear` | `engine.getHolidays(solarYear)` | Lọc `category` / `includeMonthly` trên kết quả đã quy đổi và sort từ Engine; đính kèm `sources` & `hasOfficialOverridesForYear`. |
| `getMeta` | Đọc metadata từ `RuleSnapshot` + `CalendarConfig` | Trả phạm vi hỗ trợ, trạng thái `FR-07`, danh sách `RuleSource` bản `published`. |

---

## 4. Mô hình Lỗi Chuẩn hóa & Ánh xạ Web / HTTP (`AC 1`, `AC 2`)

### 4.1 Thứ tự Validate & Danh mục Mã lỗi

1. **Thứ tự ưu tiên validate (nghiêm cấm bỏ qua bước đầu):**
   - **Lớp 1 — Shape & Cú pháp (`RouteParser` / `Zod`):** Kiểm tra định dạng chuỗi (`^\d{4}-\d{2}-\d{2}$`), kiểu số nguyên an toàn (`Number.isSafeInteger`), thiếu tham số bắt buộc (đặc biệt `isLeapMonth` trong `lunar-to-solar`), hoặc giá trị ngoài domain cơ bản (`month` ngoài `1..12`, kể cả `13`!). Sai → trả `INVALID_DATE` (nếu là ngày/tháng) hoặc `INVALID_QUERY_PARAM` (nếu là filter/query phụ), gắn `fields` tương ứng.
   - **Lớp 2 — Cấu trúc lịch (`Engine`):** Kiểm tra ngày dương tồn tại trên lịch Gregorian (`29/02/1900`, `29/02/2100`, `31/02/2026` → `INVALID_DATE`). **Tuyệt đối không silent normalize.**
   - **Lớp 3 — Phạm vi năm hỗ trợ (`Engine`):** Kiểm tra `[minSolarYear .. maxSolarYear]` (hoặc `[minSolarYear - 1 .. maxSolarYear]` cho `lunarYear` bước 1, sau đó kiểm tra ngày dương đầu ra của `lunarToSolar` thuộc `[minSolarYear-01-01 .. maxSolarYear-12-31]`). Sai → `OUT_OF_SUPPORTED_RANGE`.
   - **Lớp 4 — Ràng buộc âm lịch (`Engine`):** Kiểm tra `isLeapMonth: true` có thực sự tồn tại ở năm âm đó không (`INVALID_LEAP_MONTH`), và `day <= daysInMonth` (`INVALID_LUNAR_DAY`).
   - **Lớp 5 — Khả năng sẵn sàng dữ liệu (`RuleRepository`):** Nếu không có `RuleSnapshot` `published` hợp lệ hoặc DB không sẵn sàng → `DATA_UNAVAILABLE`. *(Lưu ý: thiếu nguồn `FR-07` trả `CulturalInfo.status = "unavailable"`, **không** trả lỗi `DATA_UNAVAILABLE` cho cả request).*

### 4.2 Bảng Ánh xạ Lỗi Thống nhất (`Domain / API Error` ↔ `HTTP Status` ↔ `Web SSR`)

| Mã lỗi (`ApiErrorCode`) | Nguồn phát sinh | HTTP Status (`/api/v1`) | `fields` mặc định (cho `SCR-05`) | Hành vi Web SSR (`SCR-02`–`SCR-04`, `SCR-06`, `SCR-07`) |
|---|---|---|---|---|
| `INVALID_DATE` | Zod / `RouteParser` / Engine `solar` | **`422`** | `date` hoặc `year`/`month`/`day` | **HTTP `404`** (Not Found kèm thông báo ngày không tồn tại & nút về Hôm nay/Lịch tháng/Đổi ngày; **không** redirect sang ngày khác). |
| `OUT_OF_SUPPORTED_RANGE` | Engine `validateSolarDate` / `lunarToSolar` / `getYearOverview` | **`422`** | `year` (hoặc `date`) | Trang trạng thái `Out-of-Range` (`SCR-07`, chi tiết HTTP `404` hoặc `422` chốt ở `S12`), nêu rõ dải năm hỗ trợ thực tế & picker chọn lại. |
| `INVALID_LEAP_MONTH` | Engine `validateLunarDate` / `lunarToSolar` | **`422`** | `isLeapMonth` | Không áp dụng cho URL dương lịch (chỉ phát sinh ở `SCR-05` & `/api/v1`). |
| `INVALID_LUNAR_DAY` | Engine `validateLunarDate` / `lunarToSolar` | **`422`** | `day` | Không áp dụng cho URL dương lịch (chỉ phát sinh ở `SCR-05` & `/api/v1`). |
| `INVALID_QUERY_PARAM` | Zod validate query phụ (`category`, `includeMonthly`, `isLeapMonth` thiếu/sai) | **`422`** | Tên query param lỗi | Bỏ qua an toàn hoặc fallback/404 theo quy tắc `?day=DD` chốt tại `S12`. |
| `NOT_FOUND` | Unknown endpoint `/api/v1/*` | **`404`** | — | Trang `404` chuẩn `SCR-07` (`noindex`). |
| `RATE_LIMITED` | Nginx / Gateway / Route Handler limiter (`S14`) | **`429`** | — | Thông báo thử lại sau ít phút (kèm header `Retry-After`). |
| `DATA_UNAVAILABLE` | `RuleRepository` / DB outage / checksum fail | **`503`** | — | Trang fallback an toàn `SCR-07` ("Chưa thể tải dữ liệu lịch. Vui lòng thử lại."), không render ngày âm giả. |
| `INTERNAL_ERROR` | Exception không lường trước (đã sanitize) | **`500`** | — | Trang error boundary `SCR-07` + log `requestId` phía server; tuyệt đối **không** lộ stack trace, SQL hay đường dẫn file. |

### 4.3 Cấu trúc JSON Wrapper (`MASTER_DESIGN.md` §7.1)

```ts
export interface ApiSuccessResponse<T> {
  readonly data: T;
  readonly meta: {
    readonly rulesVersion: string;
    readonly engineVersion: string;
    readonly timezone: "Asia/Ho_Chi_Minh";
    readonly supportedRange: SolarRange;
    readonly verifiedRange: SolarRange | null;
    readonly requestId: string;
  };
}

export interface ApiErrorResponse {
  readonly error: {
    readonly code: ApiErrorCode;
    readonly message: string;
    readonly fields?: Readonly<Record<string, string>>;
  };
  readonly meta: {
    readonly requestId: string;
  };
}
```

---

## 5. Web Route Adapters & Typed Browser Client (`apps/web/src/lib/`)

### 5.1 Web Route Parser Interface (`apps/web/src/lib/date/route-parser.ts`)

Phân tách rành mạch **chuẩn hóa cú pháp URL hợp lệ** (vd: `/lich-thang/2026/2` → redirect `308` sang `/lich-thang/2026/02`) với **lỗi dữ liệu lịch** (vd: `/lich-ngay/2026-02-31` hoặc `/lich-thang/2026/13` → từ chối ngay bằng `404`, **không** tự nắn ngày):

```ts
export type RouteParseResult<T> =
  | { readonly kind: "ok"; readonly value: T }
  | { readonly kind: "redirect"; readonly canonicalPath: string; readonly status: 308 }
  | { readonly kind: "invalid"; readonly code: "INVALID_DATE" | "OUT_OF_SUPPORTED_RANGE"; readonly message: string };

export interface WebRouteParser {
  parseDaySlug(rawDate: string): RouteParseResult<SolarDate>;
  parseMonthParams(rawYear: string, rawMonth: string): RouteParseResult<{ readonly year: number; readonly month: number }>;
  parseYearParam(rawYear: string): RouteParseResult<number>;
  parseMonthSelectedDayQuery(rawDay: string | string[] | undefined, year: number, month: number): number | null;
}
```

- **Quy tắc cho `RouteParser`:**
  - `parseDaySlug`: chỉ chấp nhận `YYYY-MM-DD` (4 chữ số năm, 2 chữ số tháng, 2 chữ số ngày). Gọi `validateSolarDateRaw` từ `packages/calendar-engine` để kiểm tra Gregorian thực tế (từ chối `2026-02-31`, `1900-02-29`). Không redirect nếu sai định dạng ngày; trả `invalid` để Next.js Page gọi `notFound()`.
  - `parseMonthParams`: nếu `rawYear` là 4 chữ số hợp lệ và `rawMonth` là `"1"`..`"9"` (1 chữ số không có `0` đầu), trả `{ kind: "redirect", canonicalPath: "/lich-thang/YYYY/0M", status: 308 }`; nếu `rawMonth === "13"` hoặc `"00"` hoặc chữ → trả `invalid` (`404`). Chi tiết chính sách redirect & query `?day=DD` chuẩn hóa tiếp tại `S12`.

### 5.2 Typed Browser API Client (`apps/web/src/lib/api/calendar-client.ts`)

```ts
export class CalendarApiClientError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode | "NETWORK_ERROR" | "TIMEOUT" | "CONTRACT_MISMATCH";
  readonly fields?: Readonly<Record<string, string>>;
  readonly requestId?: string;
}

export interface CalendarApiClientOptions {
  readonly baseUrl?: string;  // Mặc định "" (same-origin)
  readonly timeoutMs?: number; // Mặc định 5000ms
}

export interface TypedCalendarApiClient {
  getToday(signal?: AbortSignal): Promise<ApiSuccessResponse<DayInfo>>;
  getDay(isoDate: string, signal?: AbortSignal): Promise<ApiSuccessResponse<DayInfo>>;
  convertSolarToLunar(isoDate: string, signal?: AbortSignal): Promise<ApiSuccessResponse<SolarToLunarConversionDto>>;
  convertLunarToSolar(
    params: { readonly year: number; readonly month: number; readonly day: number; readonly isLeapMonth: boolean },
    signal?: AbortSignal
  ): Promise<ApiSuccessResponse<LunarToSolarConversionDto>>;
  getLunarMonths(lunarYear: number, signal?: AbortSignal): Promise<ApiSuccessResponse<LunarMonthsDto>>;
  getHolidaysByYear(
    year: number,
    query?: { readonly category?: HolidayCategory; readonly includeMonthly?: boolean },
    signal?: AbortSignal
  ): Promise<ApiSuccessResponse<HolidaysYearDto>>;
  getMeta(signal?: AbortSignal): Promise<ApiSuccessResponse<CalendarMetaDto>>;
}
```

- **Ràng buộc bắt buộc cho `TypedCalendarApiClient`:**
  1. Mọi response `200` và lỗi `4xx/5xx` đều đi qua **Zod schema** khớp với [calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml); nếu payload không khớp schema → ném `CalendarApiClientError` với `code = "CONTRACT_MISMATCH"` để test/monitoring phát hiện ngay, không render dữ liệu hỏng.
  2. Khi `fetch` bị timeout (`AbortController`) hoặc trả `500`/`503` → UI hiển thị thông báo lỗi/retry theo state matrix (`AC-05`), **tuyệt đối không** có logic tính nhẩm âm lịch dự phòng ở trình duyệt.

---

## 6. Danh mục Endpoint `/api/v1`, Versioning & Ví dụ Request/Response (`AC 1`)

Đặc tả máy đọc được đầy đủ nằm tại **[contracts/openapi/calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml)** (`OpenAPI 3.0.3`).

### 6.1 Bảng Tổng hợp 10 Endpoints MVP (`P0` Same-Origin & Operations)

| Method | Path | Mục đích & Màn hình sử dụng | Input Validation (`Zod`) | Cache Hint (`S13` chi tiết) |
|---|---|---|---|---|
| `GET` | `/api/v1/calendar/today` | Đồng bộ "Hôm nay" qua nửa đêm VN (`SCR-01`) | Không nhận input; dùng `ClockAdapter` | `s-maxage <= secondsToVnMidnight`, không cache qua `00:00 VN` |
| `GET` | `/api/v1/calendar/days/{date}` | Chi tiết `DayInfo` theo `YYYY-MM-DD` | `IsoCivilDateString` + range | Deterministic theo `(date, rulesVersion)` |
| `GET` | `/api/v1/calendar/months/{year}/{month}` | `MonthGrid` 7 cột (`SCR-03`) | `year` `^\d{4}$`, `month` `^(0[1-9]\|1[0-2])$` | Deterministic theo `(year, month, rulesVersion)` |
| `GET` | `/api/v1/calendar/years/{year}` | `YearOverview` 12 tháng (`SCR-04`) | `year` `^\d{4}$` | Deterministic theo `(year, rulesVersion)` |
| `GET` | `/api/v1/calendar/convert/solar-to-lunar` | Đổi Dương → Âm (`SCR-05`) | Query `date` chuẩn `YYYY-MM-DD` | Deterministic theo `(date, rulesVersion)` |
| `GET` | `/api/v1/calendar/convert/lunar-to-solar` | Đổi Âm → Dương (`SCR-05`) | Query `year`, `month` (`1..12`), `day` (`1..30`), `isLeapMonth` (`"0"\|"1"` bắt buộc) | Deterministic theo `(params, rulesVersion)` |
| `GET` | `/api/v1/calendar/lunar-months/{year}` | Danh sách 12/13 tháng âm (`SCR-05` dropdown) | `year` ∈ `[minSolarYear - 1 .. maxSolarYear]` | Deterministic theo `(lunarYear, rulesVersion)` |
| `GET` | `/api/v1/calendar/holidays/{year}` | Ngày lễ theo năm + bộ lọc (`SCR-06`) | Path `year`; query `category?`, `includeMonthly?` (`"0"\|"1"`) | Deterministic theo `(year, query, rulesVersion)` |
| `GET` | `/api/v1/calendar/meta` | Phạm vi năm, `rulesVersion`, `sources`, `FR-07` status (`SCR-07`) | Không | Invalidate theo `rulesVersion` |
| `GET` | `/healthz` | Liveness/readiness cho Docker/Nginx/Monitoring | Không | `Cache-Control: no-store` |

### 6.2 Ví dụ Request / Response Minh họa (`AC 1`)

> **Quy tắc chống bịa dữ liệu:** Các ví dụ dưới đây dùng mốc lịch đã trích dẫn nguồn ở `S01`/`S05`/`S07` (`1985-01-21`, `2026-02-16` theo `9441/TB-BNV`, `2033-12-22` tháng 11 nhuận) hoặc ghi rõ `[Minh họa cấu trúc]`. Trạng thái `FR-07` mặc định là `"unavailable"` cho tới khi đạt Gate `C07`–`C09`/`G02`.

#### Ví dụ 1 — `GET /api/v1/calendar/convert/solar-to-lunar?date=1985-01-21` (`200 OK`)
```json
{
  "data": {
    "solar": { "year": 1985, "month": 1, "day": 21 },
    "lunar": { "year": 1985, "month": 1, "day": 1, "isLeapMonth": false },
    "weekday": 1,
    "lunarLabelVi": "Mùng 1 tháng Giêng năm 1985",
    "canChi": {
      "status": "unavailable",
      "reason": "Quy tắc hoặc nguồn dữ liệu mục này chưa được phê duyệt công bố trong phiên bản hiện tại."
    },
    "holidays": [],
    "dayDetailPath": "/lich-ngay/1985-01-21",
    "rulesVersion": "vn-cal-2026.0-draft"
  },
  "meta": {
    "rulesVersion": "vn-cal-2026.0-draft",
    "engineVersion": "1.0.0-draft",
    "timezone": "Asia/Ho_Chi_Minh",
    "supportedRange": { "minSolarYear": 1901, "maxSolarYear": 2100 },
    "verifiedRange": null,
    "requestId": "req-conv-s2l-01"
  }
}
```

#### Ví dụ 2 — `GET /api/v1/calendar/convert/lunar-to-solar?year=2033&month=11&day=1&isLeapMonth=1` (`200 OK`)
```json
{
  "data": {
    "lunar": { "year": 2033, "month": 11, "day": 1, "isLeapMonth": true },
    "solar": { "year": 2033, "month": 12, "day": 22 },
    "weekday": 4,
    "lunarLabelVi": "Mùng 1 tháng 11 nhuận năm 2033",
    "canChi": {
      "status": "unavailable",
      "reason": "Quy tắc hoặc nguồn dữ liệu mục này chưa được phê duyệt công bố trong phiên bản hiện tại."
    },
    "holidays": [],
    "dayDetailPath": "/lich-ngay/2033-12-22",
    "rulesVersion": "vn-cal-2026.0-draft"
  },
  "meta": {
    "rulesVersion": "vn-cal-2026.0-draft",
    "engineVersion": "1.0.0-draft",
    "timezone": "Asia/Ho_Chi_Minh",
    "supportedRange": { "minSolarYear": 1901, "maxSolarYear": 2100 },
    "verifiedRange": null,
    "requestId": "req-conv-l2s-01"
  }
}
```

#### Ví dụ 3 — Lỗi Validation `422 Unprocessable Entity` (Từ chối `2026-02-31`, không normalize)
Request: `GET /api/v1/calendar/convert/solar-to-lunar?date=2026-02-31`
```json
{
  "error": {
    "code": "INVALID_DATE",
    "message": "Ngày dương lịch không tồn tại (31/02/2026).",
    "fields": {
      "day": "Ngày 31 không tồn tại trong tháng 2 năm 2026."
    }
  },
  "meta": {
    "requestId": "req-err-invalid-date"
  }
}
```

#### Ví dụ 4 — Lỗi Tháng nhuận không tồn tại `422 Unprocessable Entity`
Request: `GET /api/v1/calendar/convert/lunar-to-solar?year=2026&month=6&day=15&isLeapMonth=1`
```json
{
  "error": {
    "code": "INVALID_LEAP_MONTH",
    "message": "Năm âm lịch 2026 không có tháng 6 nhuận.",
    "fields": {
      "isLeapMonth": "Năm âm lịch đã chọn không có tháng nhuận tương ứng."
    }
  },
  "meta": {
    "requestId": "req-err-leap-month"
  }
}
```

#### Ví dụ 5 — `[Minh họa cấu trúc sau khi đạt Gate FR-07]` `DayInfo` khi `FR-07` đã được mở khóa
*(Chỉ dùng để kiểm tra hình dạng 4 trường optional từ `S04` — không dùng làm fixture kiểm chứng trước `C07`–`C09`.)*
```json
{
  "solarTerm": {
    "status": "verified",
    "value": {
      "name": "Đông chí",
      "isTransitionDay": true,
      "transitionAt": "2026-12-22T04:50:00+07:00",
      "previousTermName": "Đại tuyết",
      "startedOn": { "year": 2026, "month": 12, "day": 22 }
    },
    "sourceIds": ["src-astronomy-engine", "src-hko-solar-terms"],
    "rulesVersion": "vn-cal-2026.1-cult.1"
  },
  "auspiciousHours": {
    "status": "verified",
    "value": [
      {
        "startMinute": 0,
        "endMinuteExclusive": 60,
        "chiName": "Tý",
        "label": "Tý (00:00–01:00)",
        "type": "good",
        "hourGroupKey": "ty",
        "segmentRole": "after-midnight"
      }
    ],
    "sourceIds": ["src-truyen-thong-hoang-dao"],
    "rulesVersion": "vn-cal-2026.1-cult.1"
  }
}
```

### 6.3 Chiến lược Versioning (`API` vs `Engine` vs `Rules`)

| Trục phiên bản | Ký hiệu | Nơi xuất hiện | Chính sách tương thích |
|---|---|---|---|
| **API URI Version** | `/api/v1` | Path Route Handlers & `calendar-v1.yaml` | Thay đổi không tương thích (*breaking*: đổi tên/xóa trường required, đổi error code) bắt buộc tăng `/api/v2`; thêm field optional giữ nguyên `v1`. |
| **Rules Snapshot Version** | `rulesVersion` (vd: `vn-cal-2026.1`) | `meta.rulesVersion`, `DayInfo`, `MonthGrid`, `YearOverview`, `HolidayOccurrence` | Tăng mỗi khi publish `HolidayRule`/`HolidayOverride`/`CulturalRuleSet`; dùng làm khóa cache invalidation (`S13`). |
| **Engine Version** | `engineVersion` (SemVer) | `meta.engineVersion`, `CalendarConfig` | Tăng khi cập nhật thuật toán hoặc sửa bug `packages/calendar-engine`. |

---

## 7. Phương án REST API v1 Dự phòng / Tách riêng Ngoài MVP (`AC 3` — Chỉ Đề xuất Có Điều kiện)

Theo [MASTER_DESIGN.md](../MASTER_DESIGN.md) v1.2 (§4.1, §7.1, §18 `ADR-API-001`), [00-product-brief.md](../00-product-brief.md) (`A01`) và [01-system-design.md](../01-system-design.md):

1. **Không tách Backend API độc lập trong MVP:**
   - Phương án backend riêng (Laravel/NestJS/Go container tách rời) **đã bị loại bỏ** ở v1.2.
   - Các Route Handlers `/api/v1/calendar/*` trong chính Next.js app chỉ phục vụ **same-origin browser client (`P0`)** thông qua cùng `CalendarService` với SSR.
2. **Đề xuất Có điều kiện cho API Public / Native Mobile / Tách dịch vụ (`P3` / `X10`, ngoài MVP):**
   - Nhờ `CalendarService` và `RuleRepository` (MySQL 8.x) đã tách biệt rõ khỏi Next.js Pages và `packages/calendar-engine`, `/api/v1` có thể mở rộng ra ngoài trình duyệt web **chỉ khi** đáp ứng đủ điều kiện kích hoạt và được Chủ dự án duyệt ADR riêng:

| Trigger kích hoạt mở rộng API (`Post-MVP`) | Rào cản & Yêu cầu bắt buộc trước khi kích hoạt (`Gate`) |
|---|---|
| **`TRG-API-01` — Phát triển Native Mobile App (`P3` / `X10`)** | Phải phê duyệt roadmap `X10`; bổ sung token/client attestation hoặc app-tier rate limiting; giữ nguyên contract `/api/v1` (không viết lại thuật toán lịch trên iOS/Android). |
| **`TRG-API-02` — Mở Public REST API cho bên thứ ba (`P3`)** | Phải có ADR riêng được Chủ dự án duyệt về **CORS policy**, **API Key / OAuth2**, **tiered rate limiting / quota**, **SLA / caching CDN**, và điều khoản bản quyền dữ liệu nguồn (`RuleSource.license`). |
| **`TRG-API-03` — Tách dịch vụ API độc lập khi lưu lượng vượt ngưỡng** | Chỉ xem xét khi benchmark thực tế trên production chứng minh tiến trình Next.js bị nghẽn CPU/I/O bởi lưu lượng API (tương tự ngưỡng kích hoạt Redis ở `S06`); khi đó chỉ cần đóng gói lại `CalendarService` + `packages/calendar-engine` + `PrismaMySqlRuleRepository` mà không đổi DTO `/api/v1`. |

---

## 8. Quyết định Đề xuất (`D-S11`) & Kế hoạch Kiểm thử Hợp đồng

### 8.1 Các Quyết định Thuộc `S11` / `ADR-API-001` (`Proposed` — Chờ Duyệt tại `S15` / `G02`)

| Mã quyết định | Nội dung | Phương án đề xuất (`Proposed`) | Mốc chốt |
|---|---|---|---|
| **`D-S11-01`** (`ADR-API-001`) | Wrapper JSON thống nhất `{ data, meta }` và `{ error, meta }` cho toàn bộ `/api/v1/calendar/*` | Giữ `meta.rulesVersion`, `meta.engineVersion`, `meta.timezone`, `meta.supportedRange`, `meta.verifiedRange`, `meta.requestId` | `S13`, `S15` |
| **`D-S11-02`** | Chuỗi query `isLeapMonth` trên `GET /api/v1/calendar/convert/lunar-to-solar` | Bắt buộc dùng `"0"` hoặc `"1"` (từ chối thiếu param hoặc giá trị khác với `422 INVALID_QUERY_PARAM`, không mặc định ngầm `"0"`) | `S15`, `U08` |
| **`D-S11-03`** | Ranh giới phục vụ của `/api/v1` trong MVP | Read-only same-origin cho web browser (`P0`); mọi truy cập cross-origin/mobile/third-party giữ ở trạng thái **đề xuất có điều kiện** (`P3`/`X10`) | `S15`, `G02` |
| **`D-S11-04`** | Quy định chi tiết canonical redirect `308` & `?day=DD` trên SSR pages | Giao diện `WebRouteParser` định nghĩa ở `S11`, ma trận từng URL & policy status `Out-of-Range` chốt tại `S12` | `S12`, `S15` |

### 8.2 Kế hoạch Kiểm thử Hợp đồng & Tích hợp (`F02`, `W02`, `Q02`–`Q08`)
1. **OpenAPI & Zod Schema Parity Test:** Kiểm thử tự động xác nhận output của mọi Route Handler `/api/v1/calendar/*` và `/healthz` khớp 100% schema trong `contracts/openapi/calendar-v1.yaml` (bao gồm `isLeapMonth: boolean`, cấm `month: 13`, `FR-07` `unavailable`).
2. **SSR ↔ API Parity Test:** Với cùng ngày/tháng/năm, kết quả `CalendarService` từ trang SSR (`/lich-ngay/YYYY-MM-DD`, `/lich-thang/YYYY/MM`) phải trùng khớp dữ liệu từ `/api/v1/calendar/days/{date}` và `/months/{year}/{month}`.
3. **Validation & Security Sanitization Test:** Fuzz `2026-02-31`, `1900-02-29`, `month=13`, `isLeapMonth` bị bỏ trống, năm ngoài range → `/api/v1` trả `422` kèm `error.fields`; trang SSR ngày sai trả `404` không tự sửa; giả lập DB down (`PrismaMySqlRuleRepository` lỗi) → `/api/v1` và `/healthz` trả `503 DATA_UNAVAILABLE` không lộ SQL/stack trace.
4. **Static Anti-Duplication & Boundary Audit (`F02`):** ESLint `no-restricted-imports` xác minh Route Handlers không gọi `packages/calendar-engine` trực tiếp bỏ qua `CalendarService`, Server Components không gọi `fetch("/api/v1/...")`, và Client Components không import `@prisma/client` hay `src/server/*`.

---

## 9. Checklist Tự kiểm tra AC của `S11`

- [x] **AC 1 — Request/response minh họa, validation và versioning:** Đã đặc tả chi tiết trong §4, §6 và [contracts/openapi/calendar-v1.yaml](../../contracts/openapi/calendar-v1.yaml) cho cả 10 endpoint, mã lỗi `422/404/429/500/503`, `error.fields`, và cơ chế versioning 3 trục (`v1`, `rulesVersion`, `engineVersion`).
- [x] **AC 2 — Không duplicate phép tính:** Đã khóa luồng phụ thuộc một chiều (§1.2, §1.3) và bảng ủy quyền (§3.3) bảo đảm toàn bộ logic lịch chỉ nằm trong `packages/calendar-engine`, được dùng chung bởi SSR và `/api/v1` qua `CalendarService`.
- [x] **AC 3 — API riêng chỉ đề xuất có điều kiện:** Đã xác nhận loại bỏ backend riêng ở MVP (`MASTER_DESIGN.md` v1.2) và ghi rõ 3 điều kiện kích hoạt (`TRG-API-01`..`03`) kèm rào cản bảo mật/pháp lý cho API mở rộng ngoài MVP (§7).
- [x] **Đồng bộ `S04`, `S05`, `S07`, `S08`:** Đã đồng bộ 4 optional fields trên `SolarTermInfo`/`HourRange`, `RuleSource` hợp nhất, `HolidayOccurrence.ruleKey`, và `PrismaMySqlRuleRepository` theo `ADR-DB-001` Chế độ B (`Accepted`).
- [x] **Tuân thủ Design Phase trước `G02`:** Không scaffold source code `apps/web` / `packages/calendar-engine`, không tạo DB/migration thật, không bịa dữ liệu lịch hay dùng `month = 13`.
