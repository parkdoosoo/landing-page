import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/drizzle/schema";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL이 설정되지 않았습니다. .env.local을 확인하세요.");
}

// 개발 중 핫 리로드마다 새 연결이 쌓이지 않도록 클라이언트를 재사용합니다.
const globalForDb = globalThis as unknown as { pgClient?: ReturnType<typeof postgres> };

// Transaction pool 모드(6543 포트)는 prepared statement를 지원하지 않으므로 prepare: false
const client = globalForDb.pgClient ?? postgres(connectionString, { prepare: false });
if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client;

export const db = drizzle(client, { schema });
