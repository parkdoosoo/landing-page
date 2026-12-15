import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/drizzle/schema";

type Db = ReturnType<typeof createDb>;

function createDb(connectionString: string) {
  // Transaction pool 모드(6543 포트)는 prepared statement를 지원하지 않으므로 prepare: false
  const client = postgres(connectionString, { prepare: false });
  return drizzle(client, { schema });
}

// 개발 중 핫 리로드마다 새 연결이 쌓이지 않도록 재사용합니다.
const globalForDb = globalThis as unknown as { db?: Db };

/**
 * DB 클라이언트를 처음 쓸 때 만듭니다.
 * (모듈을 불러오는 것만으로는 연결하지 않으므로, DATABASE_URL이 없는 환경에서도 빌드가 됩니다.)
 */
export function getDb(): Db {
  if (globalForDb.db) return globalForDb.db;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL이 설정되지 않았습니다. .env.local을 확인하세요.");
  }

  const db = createDb(connectionString);
  globalForDb.db = db;
  return db;
}
