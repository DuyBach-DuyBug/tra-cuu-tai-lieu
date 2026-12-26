import { type NextRequest, NextResponse } from "next/server";

/** Ghi lại đường dẫn đang mở, để sau khi đăng nhập quay về đúng trang đó. */
export function proxy(yc: NextRequest) {
  const h = new Headers(yc.headers);
  h.set("x-duong-dan", yc.nextUrl.pathname + yc.nextUrl.search);
  return NextResponse.next({ request: { headers: h } });
}
export const config = { matcher: ["/((?!_next/|pdf/|bieu-tuong|api/).*)"] };
