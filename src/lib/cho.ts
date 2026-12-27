/**
 * Những việc người dùng đang chờ: chuyển trang, lọc, lưu, đăng nhập. Có việc nào chưa xong thì thanh chờ ở đầu màn hình chạy
 * và đúng nút, link vừa bấm mang dấu `data-cho` để hiện vòng quay.
 */
const dangCho = new Set<object>();
const nghe = new Set<() => void>();
let vuaBam: Element | null = null;
let vuaBamLuc = 0;
let danhDau: Element[] = [];
const bao = () => nghe.forEach((f) => f());

export const nhoVuaBam = (e: Element | null) => {
  vuaBam = e;
  vuaBamLuc = Date.now();
};
export function batDauCho(): () => void {
  const viec = {};
  dangCho.add(viec);
  if (vuaBam && Date.now() - vuaBamLuc < 1000 && !danhDau.includes(vuaBam)) {
    vuaBam.setAttribute("data-cho", "");
    danhDau.push(vuaBam);
  }
  bao();
  const het = () => {
    clearTimeout(hen);
    if (!dangCho.delete(viec)) return;
    if (!dangCho.size) {
      danhDau.forEach((x) => x.removeAttribute("data-cho"));
      danhDau = [];
    }
    bao();
  };
  // Phòng khi có việc không bao giờ báo xong, thanh chờ không chạy mãi
  const hen = setTimeout(het, 60_000);
  return het;
}
export const theoDoiCho = (f: () => void) => (nghe.add(f), () => void nghe.delete(f));
export const coCho = () => dangCho.size > 0;

// Trang đang hiện trên màn hình. Khi bấm quay lại, địa chỉ đổi trước còn trang thì chưa, nên không dựa vào location được
let dangO = "";
let trang: { den: URL; het: () => void } | null = null;
/** Next.js gọi khi bắt đầu chuyển trang, dù bằng link, ô lọc, nút hay nút quay lại. */
export function batDauChuyenTrang(den: string) {
  const u = new URL(den, location.href);
  trang?.het();
  trang = null;
  // Bấm lại đúng trang đang mở thì không có gì để chờ
  if (`${u.pathname}?${u.searchParams}` === dangO) return;
  trang = { den: u, het: batDauCho() };
}
/** Gọi khi trang mới đã hiện. Đang gõ tiếp trong ô lọc thì vẫn chờ lượt lọc cuối. */
export function daToiTrang(duong: string, tim: string) {
  dangO = `${duong}?${tim}`;
  if (!trang || (trang.den.pathname === duong && trang.den.searchParams.toString() !== tim)) return;
  trang.het();
  trang = null;
}
