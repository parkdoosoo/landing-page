import { inquiries, type NewInquiry } from "@/drizzle/schema";
import { getDb, logDbError } from "@/lib/db";
import { parseInquiry } from "@/lib/inquiry";

const RESEND_URL = "https://api.resend.com/emails";
// 도메인 인증 전에 쓸 수 있는 테스트용 발신 주소 (Resend 계정 본인의 이메일로만 보낼 수 있음)
const DEFAULT_FROM = "홈페이지 문의 <onboarding@resend.dev>";

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function error(message: string, status: number) {
  return Response.json({ ok: false, message }, { status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error("잘못된 요청입니다.", 400);
  }

  // 서버에서도 한 번 더 검증합니다 (브라우저 검증은 우회될 수 있음).
  const parsed = parseInquiry(body);
  if (!parsed.ok) return error(parsed.message, 400);
  const { values } = parsed;

  // 1) DB 저장 — 이 단계가 성공해야 접수 완료로 봅니다.
  try {
    await getDb().insert(inquiries).values(values);
  } catch (e) {
    logDbError("[contact] DB 저장 실패:", e);
    return error("문의 접수에 실패했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }

  // 2) 메일 알림 — 실패해도 문의는 이미 저장됐으므로 사용자에게는 성공으로 응답합니다.
  try {
    await sendNotification(values);
  } catch (e) {
    console.error("[contact] 메일 알림 전송 실패 (문의는 DB에 저장됨):", e);
  }

  return Response.json({ ok: true });
}

async function sendNotification({ name, email, phone, job, message }: NewInquiry) {
  const { RESEND_API_KEY, RESEND_FROM, CONTACT_TO } = process.env;
  if (!RESEND_API_KEY || !CONTACT_TO) {
    console.warn("[contact] RESEND_API_KEY 또는 CONTACT_TO가 없어 메일 알림을 건너뜁니다. .env.local을 확인하세요.");
    return;
  }

  // 제목에 줄바꿈이 들어가지 않도록 정리
  const safeName = name.replace(/[\r\n]+/g, " ");

  const payload = {
    from: RESEND_FROM || DEFAULT_FROM,
    to: CONTACT_TO,
    reply_to: email, // 관리자가 답장하면 문의한 사람에게 갑니다.
    subject: `[홈페이지 문의] ${safeName}님의 문의`,
    text: [
      `이름: ${name}`,
      `이메일: ${email}`,
      `전화번호: ${phone || "-"}`,
      `직업: ${job || "-"}`,
      "",
      "문의내용:",
      message,
    ].join("\n"),
    html: `
      <h2>홈페이지 문의</h2>
      <table cellpadding="6" style="border-collapse:collapse">
        <tr><th align="left">이름</th><td>${escapeHtml(name)}</td></tr>
        <tr><th align="left">이메일</th><td>${escapeHtml(email)}</td></tr>
        <tr><th align="left">전화번호</th><td>${escapeHtml(phone || "-")}</td></tr>
        <tr><th align="left">직업</th><td>${escapeHtml(job || "-")}</td></tr>
      </table>
      <h3>문의내용</h3>
      <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
    `,
  };

  const res = await fetch(RESEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    // 메일 서버가 느려도 문의한 사람이 오래 기다리지 않게 합니다.
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`Resend 응답 ${res.status}: ${(await res.text()).slice(0, 500)}`);
  }
}
