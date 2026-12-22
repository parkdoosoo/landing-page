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
 * DB 오류를 기록합니다. Drizzle 오류 메시지에는 쿼리 파라미터(고객 개인정보)가 들어 있으므로
 * 오류 전체 대신 원인의 코드와 메시지만 남깁니다.
 */
export function logDbError(label: string, e: unknown) {
  const cause = e instanceof Error && e.cause ? e.cause : e;
  const code = typeof cause === "object" && cause !== null && "code" in cause ? cause.code : undefined;
  console.error(label, code ?? "", cause instanceof Error ? cause.message : "알 수 없는 오류");
}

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
