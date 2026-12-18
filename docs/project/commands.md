# Sổ tay Lệnh Chạy Thật (Docker-first) — Lịch Việt

- **Task ID:** `F04` — Thiết lập môi trường và rule AI triển khai
- **Cập nhật sau:** `F01` (Docker-first + pnpm workspace), `F02` (ESLint 9, Prettier, Vitest, Playwright, CI), `F03` (MySQL 8.4 + Prisma 7 `DATA-REF` & `apps/web/data/calendar/`)
- **Tài liệu nguồn đối chiếu 100%:** [Makefile](../../Makefile) · [package.json](../../package.json) · [apps/web/package.json](../../apps/web/package.json) · [packages/calendar-engine/package.json](../../packages/calendar-engine/package.json) · [ci.yml](../../.github/workflows/ci.yml) · [AGENTS.md](../../AGENTS.md) · [workflow.md](./workflow.md)

---

## 1. Nguyên tắc Môi trường Docker-first

- **Không yêu cầu cài Node.js, `pnpm` hay MySQL trên máy host:** Mọi lệnh phát triển, kiểm thử, lint, typecheck, build và migration đều chạy trong container `app` (`node:22-alpine`, `pnpm@10.11.0`) kết nối tới container `mysql` (`mysql:8.4`, `TZ=UTC`, `utf8mb4_0900_ai_ci`) qua mạng nội bộ `lich-viet-net`.
- **Không expose MySQL ra host:** Service `mysql` trong [docker-compose.yml](../../docker-compose.yml) chỉ dùng `expose: ["3306"]` (nội bộ `lich-viet-net`), không map cổng `3306` ra máy host.
- **Không tạo `.pnpm-store` trên host:** Mọi lệnh `pnpm install` chạy trong container với volume `pnpm_store` (`/pnpm/store`) qua `make install`.
- **Ghi chú quyền Docker trên Linux host:** Nếu phiên shell hiện tại chưa nạp nhóm `docker` (gặp lỗi `permission denied` khi kết nối Docker socket), chạy bọc qua `sg docker -c "<lệnh>"` (ví dụ: `sg docker -c "make check"` hoặc `sg docker -c "docker compose exec -T app pnpm calendar:validate"`).
- **Biến `Makefile` mặc định:** `DOCKER_COMPOSE ?= COMPOSE_BAKE=false docker compose`.

---

## 2. Khởi động & Quản lý Stack Docker

| Lệnh `Makefile` | Tác vụ | Lệnh tương đương trong `Makefile` |
|---|---|---|
| `make up` | Tự tạo `.env` từ `.env.example` (nếu thiếu) và khởi động `mysql` + `app` nền | `COMPOSE_BAKE=false docker compose up -d` |
| `make up-build` | Tự tạo `.env` (nếu thiếu), build lại image `dev` và khởi động stack | `COMPOSE_BAKE=false docker compose up -d --build` |
| `make down` | Dừng và gỡ container (giữ nguyên volume `mysql_data`, `pnpm_store`, `node_modules`) | `COMPOSE_BAKE=false docker compose down` |
| `make ps` | Kiểm tra trạng thái chạy và healthcheck (`healthy`) của `app` & `mysql` | `COMPOSE_BAKE=false docker compose ps` |
| `make logs` | Theo dõi log trực tiếp của `app` và `mysql` | `COMPOSE_BAKE=false docker compose logs -f` |
| `make health` | Gọi endpoint liveness `GET /healthz` bên trong container `app` | `COMPOSE_BAKE=false docker compose exec -T app wget -qO- http://127.0.0.1:3000/healthz && echo ""` |
| `make shell` | Mở shell tương tác (`sh`) trong container `app` | `COMPOSE_BAKE=false docker compose exec app sh` |
| `make install` | Chạy `pnpm install` trong container `app` dùng `/pnpm/store` (không sinh `.pnpm-store` trên host) | `COMPOSE_BAKE=false docker compose exec -T app pnpm install --store-dir=/pnpm/store --config.confirmModulesPurge=false` |
| `make clean` | **Cẩn trọng (Local only):** Dừng stack và xóa toàn bộ named volumes (gồm DB local & cache) | `COMPOSE_BAKE=false docker compose down -v --remove-orphans` |

> **URL kiểm tra cục bộ sau `make up`:** Web app tại `http://localhost:3000`, Healthcheck tại `http://localhost:3000/healthz`.

---

## 3. Quality, Lint, Format, Typecheck, Test & Build

### 3.1 Lệnh chuẩn qua `Makefile` & `docker compose exec`

| Lệnh `Makefile` | Lệnh thực thi trong container `app` | Script gốc & Phạm vi kiểm tra |
|---|---|---|
| `make lint` | `docker compose exec -T app pnpm lint` | `eslint .` — kiểm tra TypeScript strict lint + 4 nhóm ESLint architecture & security boundaries ([eslint.config.mjs](../../eslint.config.mjs)). |
| `make format` | `docker compose exec -T app pnpm format` | `prettier --write .` — tự định dạng mã nguồn theo [`.prettierrc`](../../.prettierrc). |
| `make format-check` | `docker compose exec -T app pnpm format:check` | `prettier --check .` — kiểm tra format (fail nếu có sai lệch; khớp CI). |
| `make typecheck` | `docker compose exec -T app pnpm typecheck` | `pnpm -r typecheck` — chạy `tsc --noEmit` cho `@lich-viet/web` và `tsc --noEmit && tsc -p tsconfig.test.json --noEmit` cho `@lich-viet/calendar-engine`. |
| `make test` | `docker compose exec -T app pnpm test` | `pnpm -r test` — chạy toàn bộ unit tests Vitest cho cả `apps/web` và `packages/calendar-engine` (không cần MySQL). |
| `make test-coverage` | `docker compose exec -T app pnpm test:coverage` | `pnpm -r test:coverage` — chạy unit tests kèm báo cáo V8 coverage (`text`, `json-summary`, `lcov`). |
| `make test-db` | `docker compose exec -T app pnpm test:db` | `pnpm --filter @lich-viet/web test:db` — chạy integration tests trên MySQL 8.4 thật (`vitest.db.config.ts`, `T-DB-01`..`T-DB-07`). |
| `make test-e2e` | `docker compose exec -T app pnpm test:e2e` | `pnpm --filter @lich-viet/web test:e2e` — chạy Playwright E2E trên 5 viewport (`1440`, `1024`, `768`, `390`, `360`; cần Chromium/Playwright runtime & `PLAYWRIGHT_BASE_URL`). |
| `make build` | `docker compose exec -T -e NODE_ENV=production app pnpm build` | `pnpm --filter @lich-viet/calendar-engine typecheck && pnpm --filter @lich-viet/web build` (`prisma generate && NODE_ENV=production next build`). |
| `make check` | `docker compose exec -T app pnpm check` | Chạy tuần tự: `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:coverage && pnpm build`. |

### 3.2 Lệnh Kiểm tra theo Từng Package & Bất biến Múi giờ (`TZ=Asia/Ho_Chi_Minh`)

```bash
# Chạy toàn bộ cổng kiểm tra chất lượng + build với NODE_ENV=production
docker compose exec -T -e NODE_ENV=production app pnpm check

# Kiểm tra bất biến múi giờ Calendar Engine (bắt buộc giống CI)
docker compose exec -T -e TZ=UTC app pnpm --filter @lich-viet/calendar-engine test
docker compose exec -T -e TZ=Asia/Ho_Chi_Minh app pnpm --filter @lich-viet/calendar-engine test

# Chạy riêng lint / typecheck / coverage cho Calendar Engine
docker compose exec -T app pnpm --filter @lich-viet/calendar-engine lint
docker compose exec -T app pnpm --filter @lich-viet/calendar-engine typecheck
docker compose exec -T app pnpm --filter @lich-viet/calendar-engine test:coverage

# Chạy riêng lint / typecheck / prisma:generate cho Web App
docker compose exec -T app pnpm --filter @lich-viet/web lint
docker compose exec -T app pnpm --filter @lich-viet/web typecheck
docker compose exec -T app pnpm --filter @lich-viet/web prisma:generate
```

---

## 4. Database (MySQL 8.4 + Prisma 7) & Dữ liệu Lịch (`apps/web/data/calendar/`)

Toàn bộ lệnh dưới đây tương ứng trực tiếp với [Makefile](../../Makefile), [apps/web/package.json](../../apps/web/package.json) và thư mục `apps/web/scripts/`:

| Lệnh `Makefile` | Lệnh thực thi trong container `app` | Script & Chi tiết tham số thật |
|---|---|---|
| `make prisma-version` | `docker compose exec -T app pnpm --filter @lich-viet/web exec prisma --version` | Xác nhận Prisma 7 CLI & engines hoạt động trong container. |
| `make migrate` | `docker compose exec -T app pnpm migrate` | Chạy `prisma migrate deploy` (dùng `MIGRATOR_DATABASE_URL` cấu hình trong `apps/web/prisma.config.ts`) cho 7 bảng `DATA-REF`. |
| `make db-setup-roles` | `docker compose exec -T app pnpm db:setup-roles` | Chạy `tsx scripts/setup-db-roles.ts` — tạo/cập nhật idempotent quyền tối thiểu `lichviet_ro` (`SELECT ONLY` trên 7 bảng `DATA-REF`) và `lichviet_migrator`. |
| `make calendar-validate` | `docker compose exec -T app pnpm calendar:validate` | Chạy `tsx scripts/validate-calendar-data.ts` — kiểm định 6 bước (5 JSON Schema Draft 2020-12 + SHA-256 `manifest.json` + provenance). Cờ tùy chọn: `--dir <path>`. |
| `make calendar-import` | `docker compose exec -T app pnpm calendar:import --publish` | Chạy `tsx scripts/import-calendar-data.ts` (dùng `MIGRATOR_DATABASE_URL`) — import idempotent từ `apps/web/data/calendar/` vào MySQL. Cờ hỗ trợ: `--version <ver>`, `--dir <path>`, `--actor <name>`, `--publish`. |
| `make calendar-publish ARGS="--version v2026.1"` | `docker compose exec -T app pnpm calendar:publish $(ARGS)` | Chạy `tsx scripts/publish-calendar-version.ts` — chuyển atomic `active_rule_version` sang phiên bản đích. Cờ hỗ trợ: `--version <ver>` *(bắt buộc)*, `--checksum <sha256:...>`, `--actor <name>`. |
| `make calendar-rollback` | `docker compose exec -T app pnpm calendar:rollback $(ARGS)` | Chạy `tsx scripts/rollback-calendar-version.ts` — rollback atomic `active_rule_version` về phiên bản `published` trước đó. Cờ tùy chọn: `--to <ver>`, `--retire-current`, `--actor <name>`. |
| `make db-backup-drill` | `docker compose exec -T app pnpm db:backup-drill` | Chạy `tsx scripts/backup-restore-drill.ts` — diễn tập backup + kiểm tra SHA-256 + restore lên DB sạch kiểm thử (`lich_viet_restore_test`) và tự dọn dẹp. |

### Trình tự Khởi tạo / Đồng bộ DB Cục bộ Lần đầu

```bash
make up-build
make db-setup-roles
make migrate
make calendar-validate
make calendar-import
make test-db
```

---

## 5. Đối chiếu 1:1 với GitHub Actions CI ([`.github/workflows/ci.yml`](../../.github/workflows/ci.yml))

Trước khi gửi Reviewer (`IN_REVIEW`), mọi bước trong CI đều có thể tái lập 100% ở máy local (trong container Docker):

| Bước CI (`ci.yml`) | Lệnh tương đương chạy local |
|---|---|
| Guard `.env*` bị track & biến `NEXT_PUBLIC_` chứa secret | `git ls-files -- '.env' '.env.*' ':!.env.example'` *(phải rỗng)* và `grep -E '^NEXT_PUBLIC_.*(SECRET\|PASSWORD\|PASSWD\|TOKEN\|PRIVATE\|DATABASE\|DB_URL\|CREDENTIAL\|API_KEY\|AUTH_KEY\|SIGNING_KEY\|PASSPHRASE)' .env.example` *(không khớp)* |
| Verify Prisma CLI readiness | `make prisma-version` |
| Validate versioned calendar data & JSON Schemas | `make calendar-validate` |
| Run ESLint & Architecture Boundary checks | `make lint` |
| Run Prettier format check | `make format-check` |
| Run TypeScript strict typecheck | `make typecheck` |
| Run unit tests & coverage (`TZ=UTC`) | `docker compose exec -T -e TZ=UTC app pnpm test:coverage` |
| Verify Calendar Engine timezone invariance (`TZ=Asia/Ho_Chi_Minh`) | `docker compose exec -T -e TZ=Asia/Ho_Chi_Minh app pnpm --filter @lich-viet/calendar-engine test` |
| Run production build (`NODE_ENV=production`) | `make build` |

---

## 6. Quy ước Nhánh Git & Checklist Kiểm chứng Trước `IN_REVIEW`

### 6.1 Quy ước Nhánh & Commit ([workflow.md §4.2](./workflow.md#42-quy-ước-nhánh-git--commit))
- **Nhánh chính:** `main` (tuyệt đối không `git push --force` lên `main`).
- **Tạo nhánh theo Task ID:**
  - `feat/<TASK_ID>-<mo-ta-ngan>` — tính năng / mã nguồn mới (ví dụ: `feat/C01-calendar-engine-core`)
  - `fix/<TASK_ID>-<mo-ta-ngan>` hoặc `fix/BUG-<xxx>-<mo-ta-ngan>` — sửa lỗi
  - `chore/<TASK_ID>-<mo-ta-ngan>` — hạ tầng, CI, Docker, cấu hình, quy ước triển khai
  - `docs/<TASK_ID>-<mo-ta-ngan>` — tài liệu thiết kế, ADR, báo cáo
- **Định dạng commit:** `<type>(<TASK_ID>): <mô tả ngắn gọn>`.

### 6.2 Checklist Kiểm chứng Bắt buộc Trước khi Chuyển `IN_REVIEW`

Chạy các lệnh sau và đính kèm **actual output + exit code** vào báo cáo bàn giao Developer (không bỏ qua bước nào thuộc phạm vi task):

```bash
# 1. Kiểm tra không có file .env thật bị track trong Git và không có .pnpm-store trên host
git ls-files -- '.env' '.env.*' ':!.env.example'
ls -la .pnpm-store 2>/dev/null || echo "OK: no host .pnpm-store"

# 2. Xác thực dữ liệu nguồn lịch (5 JSON Schemas + SHA-256)
docker compose exec -T app pnpm calendar:validate

# 3. Chạy toàn bộ quality gate (lint + format:check + typecheck + test:coverage + build)
docker compose exec -T -e NODE_ENV=production app pnpm check

# 4. Kiểm tra bất biến múi giờ Calendar Engine (bắt buộc khi sửa engine/calendar)
docker compose exec -T -e TZ=Asia/Ho_Chi_Minh app pnpm --filter @lich-viet/calendar-engine test

# 5. Chạy integration tests MySQL thật T-DB-01..T-DB-07 (bắt buộc khi sửa prisma/db/scripts/data)
docker compose exec -T app pnpm test:db
```

> **Lưu ý phân quyền Multi-Agent:** Sau khi kiểm chứng pass, Developer chuyển `TASK/<ID>...md` sang trạng thái `IN_REVIEW` (không tự tick AC, không đổi tên `(done).md`, không tự cập nhật `DONE` trên `docs/project/task-log.md`) và gửi báo cáo bàn giao có cấu trúc cho Reviewer Agent kiểm định độc lập.

---

## 7. Quy tắc Bảo vệ Credentials, Biến Môi trường & Chặn Deploy

Tham chiếu chi tiết tại [docs/design/security-operations.md](../design/security-operations.md) và [`.env.example`](../../.env.example):

| Biến môi trường | Vai trò & Phạm vi sử dụng | Ràng buộc bảo mật bắt buộc |
|---|---|---|
| `DATABASE_URL` | Chuỗi kết nối runtime của ứng dụng web (`lichviet_ro`) | Tài khoản **chỉ có quyền `SELECT`** trên đúng 7 bảng `DATA-REF`; không có quyền `INSERT`/`UPDATE`/`DELETE`/`DROP`/`ALTER`. |
| `MIGRATOR_DATABASE_URL` | Chuỗi kết nối đặc quyền (`lichviet_migrator`) | **Chỉ** dùng bởi Prisma CLI (`migrate`) và CLI dữ liệu (`calendar:import`, `calendar:publish`, `calendar:rollback`); **cấm** dùng trong request runtime của web app. |
| `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, `MYSQL_RO_PASSWORD`, `MYSQL_MIGRATOR_PASSWORD` | Mật khẩu khởi tạo MySQL container & phân quyền | Chỉ tồn tại trong `.env` local (bị ignore bởi `.gitignore`) hoặc secret manager ở Staging/Prod; **cấm** commit giá trị thật. |
| `INTERNAL_REVALIDATE_TOKEN` | Token làm mới cache nội bộ | Tối thiểu 32 ký tự ngẫu nhiên ở Staging/Prod; không bao giờ gửi ra client hay log. |
| `RULE_REPO_MODE` | Chế độ đọc dữ liệu tham chiếu (`mysql` hoặc `file`) | Mặc định `mysql` (`PrismaMySqlRuleRepository`); chỉ dùng `file` (`FileRuleRepository`) làm fallback khẩn cấp. |
| `SITE_URL` | Origin canonical của website | Không tin `req.headers.host` để sinh canonical/sitemap; không hardcode domain giả. |
| `ALLOW_INDEXING` | Công tắc bật index SEO | Mặc định `false`; **chỉ** đặt `true` trên Production sau khi Chủ dự án phê duyệt UAT `R03` & Go-Live `R05`. |

### Nguyên tắc Bất biến về Secrets & Deploy
1. **Không commit secrets:** File `.env` và mọi `.env.*` (trừ `.env.example`) bị chặn bởi `.gitignore` và CI check.
2. **Không dùng `NEXT_PUBLIC_*` cho secrets:** Bất kỳ biến client nào mang tên chứa `SECRET`, `PASSWORD`, `TOKEN`, `PRIVATE`, `DATABASE`, `CREDENTIAL`, `API_KEY`... đều bị `eslint.config.mjs` và `.github/workflows/ci.yml` chặn fail build.
3. **Không tự deploy hoặc tạo chi phí:** Mọi thao tác dựng hạ tầng thật, mua domain/VPS (`R01`), mở Staging UAT (`R03`) hoặc deploy Production (`R05`), cũng như thao tác phá hủy dữ liệu trên môi trường ngoài local đều **bị chặn** cho tới khi Chủ dự án phê duyệt tường minh.
