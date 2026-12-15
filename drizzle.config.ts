import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// Next.js와 같은 규칙으로 .env.local 등을 읽어옵니다.
loadEnvConfig(process.cwd());

export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./drizzle/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
