import { createHash, timingSafeEqual } from "node:crypto";

const sha256 = (s: string) => createHash("sha256").update(s).digest();

/**
 * Basic 인증 헤더의 비밀번호가 ADMIN_PASSWORD와 같은지 확인합니다. 사용자 이름은 보지 않습니다.
 * ADMIN_PASSWORD가 없으면 아무도 들어올 수 없습니다.
 */
export function isAdminAuthorized(headers: Pick<Headers, "get">): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;

  const match = /^Basic\s+(\S+)$/i.exec(headers.get("authorization") ?? "");
  if (!match) return false;

  const credentials = Buffer.from(match[1], "base64").toString("utf8");
  const separator = credentials.indexOf(":");
  if (separator < 0) return false;

  // 길이나 앞부분이 맞는지가 응답 시간으로 드러나지 않도록 해시끼리 비교합니다.
  return timingSafeEqual(sha256(credentials.slice(separator + 1)), sha256(expected));
}
