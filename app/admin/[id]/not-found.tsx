import Link from "next/link";

export default function InquiryNotFound() {
  return (
    <div className="py-10 text-center">
      <p className="mb-4">문의를 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.</p>
      <Link href="/admin" className="text-sm underline underline-offset-4">
        목록으로
      </Link>
    </div>
  );
}
