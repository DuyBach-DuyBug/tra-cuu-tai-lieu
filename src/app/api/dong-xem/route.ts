import { cungNguon } from "@/lib/cung-nguon";
import { dongXem } from "@/lib/thao-tac";

/** Đóng phiên xem tài liệu Bảo mật cao khi người xem đóng thẻ hoặc sang trang khác. Trình duyệt hủy các yêu cầu thường lúc trang đang đóng, nên trang gửi bằng sendBeacon vào đây. */
export async function POST(yc: Request) {
  if (!cungNguon(yc)) return new Response(null, { status: 403 });
  await dongXem((await yc.text()).slice(0, 20));
  return new Response(null, { status: 204 });
}
