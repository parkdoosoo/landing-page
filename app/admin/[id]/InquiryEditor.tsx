"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";
import type { Inquiry } from "@/drizzle/schema";
import { LIMITS, PHONE_PATTERN, type InquiryValues } from "@/lib/inquiry";
import { deleteInquiry, updateInquiry, type ActionResult } from "../actions";

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-base text-zinc-900 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-300 dark:focus:ring-zinc-100/10";

const labelClass = "mb-2 block text-sm font-medium text-zinc-800 dark:text-zinc-200";

const buttonClass =
  "h-11 rounded-lg px-5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60";

type Props = { inquiry: Inquiry };

export default function InquiryEditor({ inquiry }: Props) {
  // cacheComponents에서는 페이지를 떠나도 입력값이 남습니다.
  // 저장하지 않은 값이 저장된 값처럼 보이지 않도록, 링크로 다시 들어오면 폼을 새로 만듭니다.
  const { bfcacheId } = useRouter();
  return <EditorForm key={bfcacheId} inquiry={inquiry} />;
}

function EditorForm({ inquiry }: Props) {
  const formId = useId();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  // 마지막으로 저장된 값. 다른 곳에서 먼저 수정했는지 서버가 비교하는 데 씁니다.
  const [saved, setSaved] = useState<InquiryValues>({
    name: inquiry.name,
    email: inquiry.email,
    phone: inquiry.phone,
    job: inquiry.job,
    message: inquiry.message,
  });

  function run(action: () => Promise<ActionResult>) {
    setResult(null);
    startTransition(async () => {
      let next: ActionResult;
      try {
        next = await action();
      } catch (e) {
        // 삭제 후 목록으로 가는 리디렉션은 오류로 전달되므로 Next.js가 처리하게 둡니다.
        unstable_rethrow(e);
        next = { ok: false, message: "요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요." };
      }
      startTransition(() => setResult(next));
    });
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // FormData를 그대로 보내면 줄바꿈이 CRLF로 바뀌어 글자 수가 늘어나므로 객체로 보냅니다.
    const data = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      const next = await updateInquiry(inquiry.id, saved, data);
      if (next.ok) setSaved(next.values);
      return next;
    });
  }

  return (
    <form onSubmit={handleSubmit} onChange={() => setResult(null)}>
      {/* 처리 중에 입력한 내용이 저장된 것처럼 보이지 않도록 전체를 잠급니다. */}
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-5">
        <div>
          <label htmlFor={`${formId}-name`} className={labelClass}>
            이름 <span className="text-red-500">*</span>
          </label>
          <input
            id={`${formId}-name`}
            name="name"
            type="text"
            required
            maxLength={LIMITS.name}
            autoComplete="off"
            defaultValue={inquiry.name}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor={`${formId}-email`} className={labelClass}>
            이메일 <span className="text-red-500">*</span>
          </label>
          <input
            id={`${formId}-email`}
            name="email"
            type="email"
            required
            maxLength={LIMITS.email}
            autoComplete="off"
            defaultValue={inquiry.email}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor={`${formId}-phone`} className={labelClass}>
            전화번호
          </label>
          <input
            id={`${formId}-phone`}
            name="phone"
            type="tel"
            pattern={PHONE_PATTERN}
            autoComplete="off"
            defaultValue={inquiry.phone ?? ""}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor={`${formId}-job`} className={labelClass}>
            직업
          </label>
          <input
            id={`${formId}-job`}
            name="job"
            type="text"
            maxLength={LIMITS.job}
            autoComplete="off"
            defaultValue={inquiry.job ?? ""}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor={`${formId}-message`} className={labelClass}>
            문의내용 <span className="text-red-500">*</span>
          </label>
          <textarea
            id={`${formId}-message`}
            name="message"
            required
            maxLength={LIMITS.message}
            rows={10}
            defaultValue={inquiry.message}
            className={`${inputClass} resize-y`}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            className={`${buttonClass} bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300`}
          >
            {pending ? "처리 중..." : "저장"}
          </button>

          {confirming ? (
            <div role="group" aria-label="삭제 확인" className="flex flex-wrap items-center gap-2">
              <span className="text-sm">삭제하면 복구할 수 없습니다.</span>
              <button
                type="button"
                // 엔터를 연달아 눌러도 삭제되지 않도록 취소에 포커스를 둡니다.
                autoFocus
                onClick={() => setConfirming(false)}
                className={`${buttonClass} ring-1 ring-zinc-300 dark:ring-zinc-700`}
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => run(() => deleteInquiry(inquiry.id))}
                className={`${buttonClass} bg-red-600 text-white hover:bg-red-700`}
              >
                삭제 확인
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className={`${buttonClass} text-red-600 ring-1 ring-red-300 hover:bg-red-50 dark:text-red-400 dark:ring-red-900 dark:hover:bg-red-950`}
            >
              삭제
            </button>
          )}
        </div>

        {result?.ok && (
          <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
            저장했습니다.
          </p>
        )}
        {result && !result.ok && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
            {result.message}
          </p>
        )}
      </fieldset>
    </form>
  );
}
