import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "문의 관리",
  description: "접수된 문의를 관리합니다.",
  // 검색 결과 노출만 막습니다. 접근을 제한하는 기능은 아닙니다.
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex-1 bg-zinc-50 px-4 py-10 font-sans text-zinc-900 dark:bg-black dark:text-zinc-100">
      <main className="mx-auto w-full max-w-5xl">{children}</main>
    </div>
  );
}
