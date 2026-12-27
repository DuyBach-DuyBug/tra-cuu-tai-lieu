/** Dấu đường trong app: các trang đã đi qua, trang cuối là trang đang mở. Nút quay lại dẫn về trang ngay trước. */
const GOC = ["/", "/phong", "/thong-bao", "/viec", "/tai-khoan"];
/** Trang làm xong một việc rồi rời đi. Đi tiếp từ đây thì không quay lại đây nữa. */
const LAM_XONG = /^\/(tai-lieu\/[^/]+\/(sua|xoa|nguoi-xem)|viec\/dang|viec\/(phong|thanh-vien)\/(?!nhat-ky$)[^/]+|tai-khoan\/sua|phong\/[^/]+\/sua|kho\/[^/]+)$/;
const TEN: [RegExp, string][] = [
  [/^\/$/, "Trang chủ"], [/^\/phong$/, "Phòng"], [/^\/thong-bao$/, "Thông báo"], [/^\/viec$/, "Việc của tôi"], [/^\/tai-khoan$/, "Tài khoản"],
  [/^\/tat-ca$/, "Tất cả tài liệu"], [/^\/tim$/, "Tìm kiếm"],
  [/^\/viec\/nhap$/, "Bản nháp"], [/^\/viec\/da-dang$/, "Đã xuất bản"], [/^\/viec\/da-xoa$/, "Đã xóa"], [/^\/viec\/loai$/, "Loại tài liệu"], [/^\/viec\/phong$/, "Quản lý phòng"],
  [/^\/viec\/thanh-vien$/, "Thành viên|nhiều"], [/^\/viec\/thanh-vien\/nhat-ky$/, "Nhật ký thay đổi quyền"],
  [/^\/tai-lieu\/[^/]+\/lich-su$/, "Lịch sử phiên bản"], [/^\/tai-lieu\/[^/]+\/theo-doi$/, "Theo dõi xác nhận"], [/^\/tai-lieu\/[^/]+$/, "Tài liệu"],
  [/^\/phong\/[^/]+\/thanh-vien$/, "Thành viên của phòng"], [/^\/phong\/[^/]+$/, "Trang phòng"],
];
const trangCua = (duong: string) => duong.split("?")[0];
/** Đổi trang số, bộ lọc hay tab vẫn là cùng một trang. Riêng một bản cũ của tài liệu là trang khác với bản đang dùng. */
export const khoaTrang = (duong: string) => {
  const ban = new URLSearchParams(duong.split("?")[1]).get("ban");
  return trangCua(duong) + (ban ? `?ban=${ban}` : "");
};
export const tenTrang = (duong: string) => TEN.find(([r]) => r.test(trangCua(duong)))?.[1];

/** Dấu đường sau khi mở `moi`. Gọi lại với cùng trang thì không đổi gì. */
export function diToi(dau: string[], moi: string): string[] {
  const trang = trangCua(moi);
  if (GOC.includes(trang)) return [moi];
  const co = dau.findIndex((d) => khoaTrang(d) === khoaTrang(moi));
  if (co >= 0) return [...dau.slice(0, co), moi];
  const cuoi = trangCua(dau.at(-1) ?? "");
  let con = LAM_XONG.test(cuoi) ? dau.slice(0, -1) : dau;
  // Vừa xóa tài liệu thì các trang của tài liệu đó không mở được nữa
  if (cuoi.endsWith("/xoa")) con = con.filter((d) => !trangCua(d).startsWith(cuoi.slice(0, -4)));
  return [...con, moi].slice(-20);
}
