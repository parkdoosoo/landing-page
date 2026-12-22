import type { NewInquiry } from "@/drizzle/schema";

// 문의 입력 규칙 — 문의 접수(app/api/contact/route.ts)와 관리자 수정(app/admin)이 함께 씁니다.
// 길이 제한은 drizzle/schema.ts의 컬럼 길이와 맞춰 두었습니다.
export const LIMITS = { name: 50, email: 254, phone: 20, job: 50, message: 5000 } as const;
export const PHONE_PATTERN = "[0-9\\-+ ]{9,15}";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = new RegExp(`^${PHONE_PATTERN}$`);

export type InquiryValues = Pick<NewInquiry, "name" | "email" | "phone" | "job" | "message">;

export type ParseResult = { ok: true; values: InquiryValues } | { ok: false; message: string };

/** 외부에서 받은 값을 검증하고 DB에 넣을 형태로 정리합니다. message는 사용자에게 그대로 보여 줍니다. */
export function parseInquiry(input: unknown): ParseResult {
  if (typeof input !== "object" || input === null) {
    return { ok: false, message: "잘못된 요청입니다." };
  }

  const body = input as Record<string, unknown>;
  const field = (key: keyof typeof LIMITS) => {
    const v = body[key];
    return typeof v === "string" ? v.trim() : "";
  };

  const name = field("name");
  const email = field("email");
  const phone = field("phone");
  const job = field("job");
  const message = field("message");

  if (!name || !email || !message) {
    return { ok: false, message: "필수 항목을 모두 입력해 주세요." };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, message: "이메일 형식이 올바르지 않습니다." };
  }
  if (phone && !PHONE_RE.test(phone)) {
    return { ok: false, message: "전화번호 형식이 올바르지 않습니다." };
  }
  for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    if (field(key).length > LIMITS[key]) {
      return { ok: false, message: "입력 내용이 너무 깁니다." };
    }
  }

  return { ok: true, values: { name, email, phone: phone || null, job: job || null, message } };
}
