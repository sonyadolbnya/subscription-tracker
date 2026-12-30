import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Без env(): генерація клієнта має працювати і без файлу .env.
    url: process.env.DATABASE_URL,
  },
});
