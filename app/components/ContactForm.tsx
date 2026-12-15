"use client";

import { useState, type FormEvent } from "react";

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-base text-zinc-900 placeholder:text-zinc-400 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-300 dark:focus:ring-zinc-100/10";

const labelClass = "mb-2 block text-sm font-medium text-zinc-800 dark:text-zinc-200";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "success" }
  | { kind: "error"; message: string };

export default function ContactForm() {
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));

    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json().catch(() => null);
      if (!res.ok || !result?.ok) {
        setStatus({
          kind: "error",
          message: result?.message ?? "전송에 실패했습니다. 잠시 후 다시 시도해 주세요.",
        });
        return;
      }
      form.reset();
      setStatus({ kind: "success" });
    } catch {
      setStatus({ kind: "error", message: "네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." });
    }
  }

  const sending = status.kind === "sending";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div>
        <label htmlFor="name" className={labelClass}>
          이름 <span className="text-red-500">*</span>
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          maxLength={50}
          autoComplete="name"
          placeholder="홍길동"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="email" className={labelClass}>
          이메일 <span className="text-red-500">*</span>
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          placeholder="example@email.com"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="phone" className={labelClass}>
          전화번호
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          pattern="[0-9\-+ ]{9,15}"
          placeholder="010-1234-5678"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="job" className={labelClass}>
          직업
        </label>
        <input
          id="job"
          name="job"
          type="text"
          maxLength={50}
          autoComplete="organization-title"
          placeholder="예: 회사원, 자영업, 학생"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="message" className={labelClass}>
          문의내용 <span className="text-red-500">*</span>
        </label>
        <textarea
          id="message"
          name="message"
          required
          maxLength={5000}
          rows={6}
          placeholder="문의하실 내용을 입력해 주세요."
          className={`${inputClass} resize-y`}
        />
      </div>

      <button
        type="submit"
        disabled={sending}
        className="mt-2 h-12 rounded-lg bg-zinc-900 px-6 font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        {sending ? "전송 중..." : "문의하기"}
      </button>

      {status.kind === "success" && (
        <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
          문의가 접수되었습니다. 빠르게 답변드리겠습니다.
        </p>
      )}
      {status.kind === "error" && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {status.message}
        </p>
      )}
    </form>
  );
}
