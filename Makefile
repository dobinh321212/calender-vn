.PHONY: ensure-env up up-build down ps logs shell install lint format format-check typecheck test test-coverage test-db test-e2e check build migrate db-setup-roles db-backup-drill calendar-validate calendar-import calendar-publish calendar-rollback prisma-version health clean

DOCKER_COMPOSE ?= COMPOSE_BAKE=false docker compose

ensure-env:
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo "[make] Created .env from .env.example for local Docker development."; \
	fi

up: ensure-env
	$(DOCKER_COMPOSE) up -d

up-build: ensure-env
	$(DOCKER_COMPOSE) up -d --build

down:
	$(DOCKER_COMPOSE) down

ps:
	$(DOCKER_COMPOSE) ps

logs:
	$(DOCKER_COMPOSE) logs -f

shell:
	$(DOCKER_COMPOSE) exec app sh

install:
	$(DOCKER_COMPOSE) exec -T app pnpm install --store-dir=/pnpm/store --config.confirmModulesPurge=false

lint:
	$(DOCKER_COMPOSE) exec -T app pnpm lint

format:
	$(DOCKER_COMPOSE) exec -T app pnpm format

format-check:
	$(DOCKER_COMPOSE) exec -T app pnpm format:check

typecheck:
	$(DOCKER_COMPOSE) exec -T app pnpm typecheck

test:
	$(DOCKER_COMPOSE) exec -T app pnpm test

test-coverage:
	$(DOCKER_COMPOSE) exec -T app pnpm test:coverage

test-db:
	$(DOCKER_COMPOSE) exec -T app pnpm test:db

test-e2e:
	$(DOCKER_COMPOSE) exec -T app pnpm test:e2e

check:
	$(DOCKER_COMPOSE) exec -T app pnpm check

build:
	$(DOCKER_COMPOSE) exec -T -e NODE_ENV=production app pnpm build

migrate:
	$(DOCKER_COMPOSE) exec -T app pnpm migrate

db-setup-roles:
	$(DOCKER_COMPOSE) exec -T app pnpm db:setup-roles

db-backup-drill:
	$(DOCKER_COMPOSE) exec -T app pnpm db:backup-drill

calendar-validate:
	$(DOCKER_COMPOSE) exec -T app pnpm calendar:validate

calendar-import:
	$(DOCKER_COMPOSE) exec -T app pnpm calendar:import --publish

calendar-publish:
	$(DOCKER_COMPOSE) exec -T app pnpm calendar:publish $(ARGS)

calendar-rollback:
	$(DOCKER_COMPOSE) exec -T app pnpm calendar:rollback $(ARGS)

prisma-version:
	$(DOCKER_COMPOSE) exec -T app pnpm --filter @lich-viet/web exec prisma --version

health:
	$(DOCKER_COMPOSE) exec -T app wget -qO- http://127.0.0.1:3000/healthz && echo ""

clean:
	$(DOCKER_COMPOSE) down -v --remove-orphans
