import { NextResponse, type NextRequest } from "next/server";
import { isAdminAuthorized } from "@/lib/admin-auth";

// 관리자 페이지는 비밀번호를 입력해야 열립니다.
// 여기는 첫 관문일 뿐이므로 페이지의 데이터 조회와 서버 액션에서도 각각 다시 확인합니다.
export function proxy(request: NextRequest) {
  if (isAdminAuthorized(request.headers)) return NextResponse.next();

  if (!process.env.ADMIN_PASSWORD) {
    console.warn("[admin] ADMIN_PASSWORD가 없어 관리자 페이지를 열 수 없습니다. 환경변수를 확인하세요.");
  }
  return new NextResponse("관리자 비밀번호가 필요합니다.", {
    status: 401,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "WWW-Authenticate": 'Basic realm="admin", charset="UTF-8"',
    },
  });
}

export const config = {
  matcher: "/admin/:path*",
};
