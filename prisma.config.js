require("dotenv/config");
const { defineConfig } = require("prisma/config");

module.exports = defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.js",
  },
  datasource: {
    // Not needed by commands such as "prisma generate", so don't fail when it is missing
    url: process.env.DATABASE_URL ?? "",
  },
});
