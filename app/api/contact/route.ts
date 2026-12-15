import nodemailer from "nodemailer";

const LIMITS = { name: 50, email: 254, phone: 20, job: 50, message: 5000 } as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9\-+ ]{9,15}$/;

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function field(body: Record<string, unknown>, key: keyof typeof LIMITS) {
  const v = body[key];
  return typeof v === "string" ? v.trim() : "";
}

function error(message: string, status: number) {
  return Response.json({ ok: false, message }, { status });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return error("잘못된 요청입니다.", 400);
  }

  const name = field(body, "name");
  const email = field(body, "email");
  const phone = field(body, "phone");
  const job = field(body, "job");
  const message = field(body, "message");

  // 서버에서도 한 번 더 검증합니다 (브라우저 검증은 우회될 수 있음).
  if (!name || !email || !message) return error("필수 항목을 모두 입력해 주세요.", 400);
  if (!EMAIL_RE.test(email)) return error("이메일 형식이 올바르지 않습니다.", 400);
  if (phone && !PHONE_RE.test(phone)) return error("전화번호 형식이 올바르지 않습니다.", 400);
  for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    if (field(body, key).length > LIMITS[key]) return error("입력 내용이 너무 깁니다.", 400);
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, CONTACT_TO } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !CONTACT_TO) {
    console.error("[contact] SMTP 환경변수가 설정되지 않았습니다. .env.local을 확인하세요.");
    return error("메일 설정이 완료되지 않아 전송할 수 없습니다.", 500);
  }

  const port = Number(SMTP_PORT ?? 465);
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  // 제목/헤더에 줄바꿈이 들어가지 않도록 정리
  const safeName = name.replace(/[\r\n]+/g, " ");

  try {
    await transporter.sendMail({
      from: `"홈페이지 문의" <${SMTP_USER}>`,
      to: CONTACT_TO,
      replyTo: { name: safeName, address: email },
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
    });
  } catch (e) {
    console.error("[contact] 메일 전송 실패:", e);
    return error("메일 전송에 실패했습니다. 잠시 후 다시 시도해 주세요.", 502);
  }

  return Response.json({ ok: true });
}
