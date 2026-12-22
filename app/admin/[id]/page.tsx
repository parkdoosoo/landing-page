import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { inquiries } from "@/drizzle/schema";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { formatDateTime } from "../format";
import InquiryEditor from "./InquiryEditor";

const MAX_ID = 2147483647; // Postgres integer 최댓값

export default function InquiryPage({ params }: PageProps<"/admin/[id]">) {
  return (
    <div className="mx-auto max-w-xl">
      <Link href="/admin" className="text-sm text-zinc-600 hover:underline dark:text-zinc-400">
        ← 목록으로
      </Link>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">문의 상세</h1>
      <Suspense fallback={<p className="text-zinc-500">불러오는 중...</p>}>
        <InquiryDetail params={params} />
      </Suspense>
    </div>
  );
}

async function InquiryDetail({ params }: Pick<PageProps<"/admin/[id]">, "params">) {
  if (!isAdminAuthorized(await headers())) notFound();

  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!/^[1-9]\d*$/.test(idParam) || id > MAX_ID) notFound();

  const rows = await getDb()
    .select()
    .from(inquiries)
    .where(eq(inquiries.id, id))
    .catch((e: unknown) => {
      console.error("[admin] 문의 조회 실패:", e);
      return null;
    });

  if (!rows) {
    return (
      <p role="alert" className="text-red-700 dark:text-red-300">
        문의를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
      </p>
    );
  }

  const inquiry = rows[0];
  if (!inquiry) notFound();

  return (
    <div className="rounded-2xl bg-white p-6 ring-1 ring-zinc-200 sm:p-8 dark:bg-zinc-950 dark:ring-zinc-800">
      <p className="mb-6 text-sm text-zinc-600 dark:text-zinc-400">
        번호 {inquiry.id} · 접수일시 {formatDateTime(inquiry.createdAt)}
      </p>
      <InquiryEditor inquiry={inquiry} />
    </div>
  );
}
