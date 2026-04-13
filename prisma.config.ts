import { defineConfig } from "@prisma/config";

export default defineConfig({
  engine: "classic",
  datasource: {
    url: process.env.DATABASE_URL as string,
  },
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
});
