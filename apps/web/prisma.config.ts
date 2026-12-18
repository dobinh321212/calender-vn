import { defineConfig } from "prisma/config";

const datasourceUrl =
  process.env.MIGRATOR_DATABASE_URL ??
  process.env.DATABASE_URL ??
  "mysql://placeholder:placeholder@127.0.0.1:3306/lich_viet";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: datasourceUrl,
  },
});
