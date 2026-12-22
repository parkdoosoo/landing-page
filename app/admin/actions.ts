"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { inquiries } from "@/drizzle/schema";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { getDb, logDbError } from "@/lib/db";
import { parseInquiry, type InquiryValues } from "@/lib/inquiry";

// 서버 액션은 /admin이 아닌 주소로도 호출할 수 있어 proxy.ts를 거치지 않을 수 있습니다.
// 그래서 모든 액션은 맨 먼저 관리자 비밀번호를 확인해야 합니다.
const UNAUTHORIZED = { ok: false, message: "관리자 인증이 필요합니다. 새로고침해 주세요." } as const;

export type ActionResult = { ok: true } | { ok: false; message: string };

export type UpdateResult = { ok: true; values: InquiryValues } | { ok: false; message: string };

const FIELDS = ["name", "email", "phone", "job", "message"] as const;

function isInquiryValues(v: unknown): v is InquiryValues {
  if (typeof v !== "object" || v === null) return false;
  const values = v as Record<string, unknown>;
  return FIELDS.every((key) => values[key] === null || typeof values[key] === "string");
}

/**
 * original은 폼이 마지막으로 알고 있던 저장값입니다.
 * DB 값이 그와 다르면 다른 곳에서 먼저 수정한 것이므로 덮어쓰지 않습니다.
 */
export async function updateInquiry(
  id: number,
  original: InquiryValues,
  input: unknown,
): Promise<UpdateResult> {
  if (!isAdminAuthorized(await headers())) return UNAUTHORIZED;
  if (!Number.isInteger(id) || !isInquiryValues(original)) return { ok: false, message: "잘못된 요청입니다." };

  const parsed = parseInquiry(input);
  if (!parsed.ok) return parsed;

  try {
    const db = getDb();
    const updated = await db
      .update(inquiries)
      .set(parsed.values)
      .where(
        and(
          eq(inquiries.id, id),
          ...FIELDS.map((key) => sql`${inquiries[key]} is not distinct from ${original[key]}`),
        ),
      )
      .returning({ id: inquiries.id });
    if (updated.length === 0) {
      const exists = await db.$count(inquiries, eq(inquiries.id, id));
      return {
        ok: false,
        message: exists
          ? "다른 곳에서 먼저 수정된 문의입니다. 새로고침해서 최신 내용을 확인한 뒤 다시 수정해 주세요."
          : "이미 삭제된 문의입니다.",
      };
    }
  } catch (e) {
    logDbError("[admin] 문의 수정 실패:", e);
    return { ok: false, message: "수정에 실패했습니다. 잠시 후 다시 시도해 주세요." };
  }

  refresh();
  return parsed;
}

/** 성공하면 목록으로 이동하므로 실패했을 때만 값을 돌려줍니다. */
export async function deleteInquiry(id: number): Promise<ActionResult> {
  if (!isAdminAuthorized(await headers())) return UNAUTHORIZED;
  if (!Number.isInteger(id)) return { ok: false, message: "잘못된 요청입니다." };

  try {
    await getDb().delete(inquiries).where(eq(inquiries.id, id));
  } catch (e) {
    logDbError("[admin] 문의 삭제 실패:", e);
    return { ok: false, message: "삭제에 실패했습니다. 잠시 후 다시 시도해 주세요." };
  }

  refresh();
  redirect("/admin");
}
