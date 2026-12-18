import js from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";

const NEXT_PUBLIC_SECRET_PATTERN =
  "/^NEXT_PUBLIC_.*(SECRET|PASSWORD|PASSWD|TOKEN|PRIVATE|DATABASE|DB_URL|CREDENTIAL|API_KEY|AUTH_KEY|SIGNING_KEY|PASSPHRASE)/i";

const GLOBAL_RESTRICTED_SYNTAX = [
  {
    selector: `MemberExpression[object.object.name='process'][object.property.name='env'][property.name=${NEXT_PUBLIC_SECRET_PATTERN}]`,
    message:
      "Never expose secrets or credentials via NEXT_PUBLIC_* environment variables (security-operations.md §3.3).",
  },
  {
    selector: `MemberExpression[object.object.name='process'][object.property.name='env'][property.value=${NEXT_PUBLIC_SECRET_PATTERN}]`,
    message:
      "Never expose secrets or credentials via NEXT_PUBLIC_* environment variables (security-operations.md §3.3).",
  },
  {
    selector: `Literal[value=${NEXT_PUBLIC_SECRET_PATTERN}]`,
    message:
      "Never declare or reference NEXT_PUBLIC_* variables containing secret/credential names (security-operations.md §3.3).",
  },
  {
    selector: "MemberExpression[property.name=/^\\$(query|execute)RawUnsafe$/]",
    message: "Raw unsafe SQL queries ($queryRawUnsafe / $executeRawUnsafe) are forbidden (RSK-05).",
  },
];

const ENGINE_RESTRICTED_SYNTAX = [
  {
    selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
    message:
      "Calendar Engine must not call Date.now(); inject civil date or clock timestamp via port (ADR-004).",
  },
  {
    selector: "NewExpression[callee.name='Date']",
    message:
      "Calendar Engine must not instantiate new Date(); use pure civil-date arithmetic (ADR-004).",
  },
  {
    selector: "CallExpression[callee.name='Date']",
    message: "Calendar Engine must not call Date(); use pure civil-date arithmetic (ADR-004).",
  },
  {
    selector: "MemberExpression[object.name='process']",
    message: "Calendar Engine must not access process or process.env (ADR-004).",
  },
];

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/out/**",
      "**/dist/**",
      "**/build/**",
      "**/coverage/**",
      "**/playwright-report/**",
      "**/test-results/**",
      "docs/design/prototype/**",
      "apps/web/next-env.d.ts",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
          fixStyle: "separate-type-imports",
        },
      ],
      "no-restricted-syntax": ["error", ...GLOBAL_RESTRICTED_SYNTAX],
    },
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    rules: {
      "no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "no-restricted-syntax": ["error", ...GLOBAL_RESTRICTED_SYNTAX],
    },
  },
  // Boundary Rule 1: Pure TypeScript Calendar Engine — no UI, Next.js, DB, FS, Network, or apps/web imports
  {
    files: ["packages/calendar-engine/**/*.{ts,tsx,js,mjs,cjs}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "react", message: "Calendar Engine must not depend on React." },
            { name: "react-dom", message: "Calendar Engine must not depend on React DOM." },
            { name: "next", message: "Calendar Engine must not depend on Next.js." },
            { name: "prisma", message: "Calendar Engine must not depend on Prisma." },
            { name: "@prisma/client", message: "Calendar Engine must not depend on Prisma." },
            {
              name: "@prisma/adapter-mariadb",
              message: "Calendar Engine must not depend on Prisma adapters.",
            },
            { name: "mysql2", message: "Calendar Engine must not depend on MySQL drivers." },
            { name: "mariadb", message: "Calendar Engine must not depend on MariaDB drivers." },
            { name: "fs", message: "Calendar Engine must not access the filesystem." },
            { name: "node:fs", message: "Calendar Engine must not access the filesystem." },
            { name: "fs/promises", message: "Calendar Engine must not access the filesystem." },
            {
              name: "node:fs/promises",
              message: "Calendar Engine must not access the filesystem.",
            },
            { name: "http", message: "Calendar Engine must not perform network I/O." },
            { name: "node:http", message: "Calendar Engine must not perform network I/O." },
            { name: "https", message: "Calendar Engine must not perform network I/O." },
            { name: "node:https", message: "Calendar Engine must not perform network I/O." },
            { name: "net", message: "Calendar Engine must not perform network I/O." },
            { name: "node:net", message: "Calendar Engine must not perform network I/O." },
            { name: "tls", message: "Calendar Engine must not perform network I/O." },
            { name: "node:tls", message: "Calendar Engine must not perform network I/O." },
            { name: "dns", message: "Calendar Engine must not perform network I/O." },
            { name: "node:dns", message: "Calendar Engine must not perform network I/O." },
            { name: "child_process", message: "Calendar Engine must not spawn processes." },
            { name: "node:child_process", message: "Calendar Engine must not spawn processes." },
            { name: "os", message: "Calendar Engine must not depend on OS APIs." },
            { name: "node:os", message: "Calendar Engine must not depend on OS APIs." },
            { name: "process", message: "Calendar Engine must not depend on Node process." },
            { name: "node:process", message: "Calendar Engine must not depend on Node process." },
            {
              name: "@lich-viet/web",
              message: "Calendar Engine must not depend on @lich-viet/web.",
            },
          ],
          patterns: [
            {
              group: ["next/*"],
              message: "Calendar Engine must not depend on Next.js.",
            },
            {
              group: ["@prisma/*"],
              message: "Calendar Engine must not depend on Prisma.",
            },
            {
              group: ["mysql2/*", "mariadb/*"],
              message: "Calendar Engine must not depend on database drivers.",
            },
            {
              group: ["@lich-viet/web/*"],
              message: "Calendar Engine must not depend on @lich-viet/web.",
            },
            {
              group: ["apps/web/**", "**/apps/web/**", "../**/apps/web/**"],
              message: "Calendar Engine must not import from apps/web.",
            },
            {
              group: ["@/*"],
              message: "Calendar Engine must not use apps/web path aliases (@/*).",
            },
          ],
        },
      ],
    },
  },
  // Boundary Rule 1 (Runtime Purity): Calendar Engine src/** — no DOM, fetch, process, Date.now(), or new Date()
  {
    files: ["packages/calendar-engine/src/**/*.{ts,tsx,js,mjs,cjs}"],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "window",
          message: "Calendar Engine must not access browser global 'window'.",
        },
        {
          name: "document",
          message: "Calendar Engine must not access browser global 'document'.",
        },
        {
          name: "navigator",
          message: "Calendar Engine must not access browser global 'navigator'.",
        },
        {
          name: "localStorage",
          message: "Calendar Engine must not access 'localStorage'.",
        },
        {
          name: "sessionStorage",
          message: "Calendar Engine must not access 'sessionStorage'.",
        },
        {
          name: "fetch",
          message: "Calendar Engine must not call network API 'fetch'.",
        },
        {
          name: "process",
          message: "Calendar Engine must not access Node global 'process'.",
        },
      ],
      "no-restricted-syntax": ["error", ...GLOBAL_RESTRICTED_SYNTAX, ...ENGINE_RESTRICTED_SYNTAX],
    },
  },
  // Boundary Rule 2: UI / Feature / Shared Client Layers — no Prisma, MySQL, server-only modules, or Calendar Engine
  {
    files: [
      "apps/web/src/components/**/*.{ts,tsx,js,mjs,cjs}",
      "apps/web/src/features/**/*.{ts,tsx,js,mjs,cjs}",
      "apps/web/src/lib/**/*.{ts,tsx,js,mjs,cjs}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@prisma/client",
              message: "Client/UI/lib layers must not import Prisma Client.",
            },
            {
              name: "prisma",
              message: "Client/UI/lib layers must not import Prisma.",
            },
            {
              name: "mysql2",
              message: "Client/UI/lib layers must not import MySQL drivers.",
            },
            {
              name: "mariadb",
              message: "Client/UI/lib layers must not import MariaDB drivers.",
            },
            {
              name: "@lich-viet/calendar-engine",
              message:
                "Client/UI/lib layers must not import @lich-viet/calendar-engine directly (04-testing-and-release.md §2.1).",
            },
          ],
          patterns: [
            {
              group: ["@prisma/*"],
              message: "Client/UI/lib layers must not import Prisma packages.",
            },
            {
              group: ["mysql2/*", "mariadb/*"],
              message: "Client/UI/lib layers must not import database drivers.",
            },
            {
              group: [
                "@/server",
                "@/server/*",
                "../server",
                "../server/*",
                "../**/server",
                "../**/server/*",
                "**/apps/web/src/server/**",
              ],
              message:
                "Client/UI/lib layers must not import server-only modules from src/server (01-architecture.md).",
            },
            {
              group: [
                "@lich-viet/calendar-engine/*",
                "packages/calendar-engine/**",
                "**/packages/calendar-engine/**",
              ],
              message:
                "Client/UI/lib layers must not import @lich-viet/calendar-engine or packages/calendar-engine directly.",
            },
          ],
        },
      ],
    },
  },
  // Boundary Rule 2b: App Router Pages & Route Handlers — no direct Prisma/DB driver/server-db imports (must go through Server Services)
  {
    files: ["apps/web/src/app/**/*.{ts,tsx,js,mjs,cjs}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@prisma/client",
              message:
                "App Router pages/route handlers must call Server Services instead of importing Prisma Client directly (01-architecture.md).",
            },
            {
              name: "prisma",
              message:
                "App Router pages/route handlers must call Server Services instead of importing Prisma directly (01-architecture.md).",
            },
            {
              name: "mysql2",
              message:
                "App Router pages/route handlers must not import MySQL drivers directly (01-architecture.md).",
            },
            {
              name: "mariadb",
              message:
                "App Router pages/route handlers must not import MariaDB drivers directly (01-architecture.md).",
            },
          ],
          patterns: [
            {
              group: ["@prisma/*"],
              message:
                "App Router pages/route handlers must call Server Services instead of importing Prisma packages directly (01-architecture.md).",
            },
            {
              group: ["mysql2/*", "mariadb/*"],
              message:
                "App Router pages/route handlers must not import database drivers directly (01-architecture.md).",
            },
            {
              group: [
                "@/server/db",
                "@/server/db/*",
                "../server/db",
                "../server/db/*",
                "../**/server/db",
                "../**/server/db/*",
                "**/apps/web/src/server/db",
                "**/apps/web/src/server/db/*",
              ],
              message:
                "App Router pages/route handlers must go through Server Services instead of importing src/server/db directly (01-architecture.md).",
            },
          ],
        },
      ],
    },
  },
  eslintConfigPrettier,
);
