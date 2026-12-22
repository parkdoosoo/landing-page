import { desc, sql } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { inquiries } from "@/drizzle/schema";
import { isAdminAuthorized } from "@/lib/admin-auth";
import { getDb } from "@/lib/db";
import { formatDateTime } from "./format";

const PAGE_SIZE = 20;

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">문의 관리</h1>
      <Suspense fallback={<p className="text-zinc-500">불러오는 중...</p>}>
        <InquiryList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function getInquiries(requestedPage: number) {
  const db = getDb();
  const total = await db.$count(inquiries);
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, lastPage);
  const rows = await db
    .select({
      id: inquiries.id,
      name: inquiries.name,
      email: inquiries.email,
      preview: sql<string>`left(${inquiries.message}, 100)`,
      createdAt: inquiries.createdAt,
    })
    .from(inquiries)
    .orderBy(desc(inquiries.createdAt), desc(inquiries.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  return { total, lastPage, page, rows };
}

async function InquiryList({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  if (!isAdminAuthorized(await headers())) notFound();

  const { page: pageParam } = await searchParams;
  const requestedPage =
    typeof pageParam === "string" && /^[1-9]\d{0,8}$/.test(pageParam) ? Number(pageParam) : 1;

  const result = await getInquiries(requestedPage).catch((e: unknown) => {
    console.error("[admin] 문의 목록 조회 실패:", e);
    return null;
  });

  if (!result) {
    return (
      <p role="alert" className="text-red-700 dark:text-red-300">
        문의 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
      </p>
    );
  }

  const { total, lastPage, page, rows } = result;
  if (total === 0) return <p className="text-zinc-500">접수된 문의가 없습니다.</p>;

  return (
    <>
      <p className="mb-3 text-sm text-zinc-600 dark:text-zinc-400">총 {total}건</p>
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
        <table className="w-full min-w-3xl table-fixed text-left text-sm">
          <thead className="border-b border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            <tr>
              <th className="w-52 px-4 py-3 font-medium">접수일시</th>
              <th className="w-32 px-4 py-3 font-medium">이름</th>
              <th className="w-52 px-4 py-3 font-medium">이메일</th>
              <th className="px-4 py-3 font-medium">문의내용</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                <td className="whitespace-nowrap px-4 py-3">{formatDateTime(row.createdAt)}</td>
                <td className="truncate px-4 py-3">
                  <Link href={`/admin/${row.id}`} className="font-medium underline underline-offset-4">
                    {row.name}
                  </Link>
                </td>
                <td className="truncate px-4 py-3">{row.email}</td>
                <td className="truncate px-4 py-3">{row.preview}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {lastPage > 1 && (
        <nav aria-label="페이지 이동" className="mt-6 flex items-center justify-center gap-6 text-sm">
          {page > 1 && <Link href={`/admin?page=${page - 1}`}>이전</Link>}
          <span>
            {page} / {lastPage}
          </span>
          {page < lastPage && <Link href={`/admin?page=${page + 1}`}>다음</Link>}
        </nav>
      )}
    </>
  );
}
