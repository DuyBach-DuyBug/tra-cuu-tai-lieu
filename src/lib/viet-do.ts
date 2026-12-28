/**
 * Tài liệu đang viết dở lúc hết phiên. Chỉ giữ trong thẻ trình duyệt đang mở, đóng thẻ là mất, để người dùng chung máy không đọc được.
 * Người khác đăng nhập ở thẻ đó thì phần giữ lại bị xóa.
 */
const KHOA = "viet-do";
type Giu<X> = { toi: string; duong: string; bai: X };

export function giuVietDo<X>(toi: string, bai: X): boolean {
  try {
    sessionStorage.setItem(KHOA, JSON.stringify({ toi, duong: location.pathname + location.search, bai } satisfies Giu<X>));
    return true;
  } catch {
    return false;   // quá dung lượng trình duyệt cho giữ: ở lại trang, chữ vẫn còn
  }
}
function doc<X>(): Giu<X> | null {
  try {
    return JSON.parse(sessionStorage.getItem(KHOA) ?? "null");
  } catch {
    return null;
  }
}
/** Lấy lại một lần, đúng người và đúng trang đang viết. */
export function layVietDo<X>(toi: string): X | null {
  const g = doc<X>();
  if (!g || g.toi !== toi || g.duong !== location.pathname + location.search) return null;
  sessionStorage.removeItem(KHOA);
  return g.bai;
}
export function boCuaNguoiKhac(toi: string) {
  const g = doc();
  if (g && g.toi !== toi) sessionStorage.removeItem(KHOA);
}
