/** Yêu cầu gửi từ chính app, không phải từ trang khác. Trình duyệt không gửi kèm nguồn thì coi là hợp lệ, vì cookie đăng nhập đã chặn gửi chéo trang. */
export function cungNguon(yc: Request) {
  const nguon = yc.headers.get("origin");
  return !nguon || (URL.canParse(nguon) && new URL(nguon).host === (yc.headers.get("x-forwarded-host") ?? yc.headers.get("host")));
}
