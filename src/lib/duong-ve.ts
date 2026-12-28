/** Dấu đường trong app: các trang đã đi qua, bắt đầu từ một tab của menu, trang cuối là trang đang mở. Nút quay lại dẫn về trang ngay trước. */
const GOC = ["/", "/phong", "/thong-bao", "/viec", "/tai-khoan"];
/** Trang làm xong một việc rồi rời đi. Đi tiếp từ đây thì không quay lại đây nữa. */
const LAM_XONG = /^\/(tai-lieu\/[^/]+\/(sua|xoa|nguoi-xem)|viec\/dang|viec\/(phong|thanh-vien)\/(?!nhat-ky$)[^/]+|tai-khoan\/sua|phong\/[^/]+\/sua|kho\/[^/]+)$/;
const TEN: [RegExp, string][] = [
  [/^\/$/, "Trang chủ"], [/^\/phong$/, "Phòng"], [/^\/thong-bao$/, "Thông báo"], [/^\/viec$/, "Việc của tôi"], [/^\/tai-khoan$/, "Tài khoản"],
  [/^\/tat-ca$/, "Tất cả tài liệu"], [/^\/tim$/, "Tìm kiếm"],
  [/^\/viec\/nhap$/, "Bản nháp"], [/^\/viec\/da-dang$/, "Đã xuất bản"], [/^\/viec\/da-xoa$/, "Đã xóa"], [/^\/viec\/bang-quan-tri$/, "Bảng quản trị"], [/^\/viec\/loai$/, "Loại tài liệu"], [/^\/viec\/phong$/, "Quản lý phòng"],
  [/^\/viec\/thanh-vien$/, "Thành viên|nhiều"], [/^\/viec\/thanh-vien\/nhat-ky$/, "Nhật ký thay đổi quyền"],
  [/^\/tai-lieu\/[^/]+\/lich-su$/, "Lịch sử phiên bản"], [/^\/tai-lieu\/[^/]+\/theo-doi$/, "Theo dõi xác nhận"], [/^\/tai-lieu\/[^/]+\/nhat-ky$/, "Nhật ký mở"], [/^\/tai-lieu\/[^/]+$/, "Tài liệu"],
  [/^\/phong\/[^/]+\/thanh-vien$/, "Thành viên của phòng"], [/^\/phong\/[^/]+$/, "Trang phòng"],
];
const trangCua = (duong: string) => duong.split("?")[0];
/** Đổi trang số, bộ lọc hay tab vẫn là cùng một trang. Riêng một bản cũ của tài liệu là trang khác với bản đang dùng. */
export const khoaTrang = (duong: string) => {
  const ban = new URLSearchParams(duong.split("?")[1]).get("ban");
  return trangCua(duong) + (ban ? `?ban=${ban}` : "");
};
export const tenTrang = (duong: string) => TEN.find(([r]) => r.test(trangCua(duong)))?.[1];

/** Nơi chứa một trang, dùng khi mở thẳng bằng địa chỉ. */
function cha(duong: string): string {
  const [trang, tham] = duong.split("?"), p = new URLSearchParams(tham), [, goc, ma, con] = trang.split("/");
  if (goc === "tat-ca" || goc === "tim") return "/";
  if (goc === "kho") return "/viec/da-xoa";
  if (goc === "tai-lieu") {
    if (con) return `/tai-lieu/${ma}?tu=viec`;
    if (p.get("ban")) return `/tai-lieu/${ma}/lich-su`;
    return { phong: "/phong", "thong-bao": "/thong-bao", viec: "/viec/da-dang", "tat-ca": "/tat-ca" }[p.get("tu") ?? ""] ?? "/";
  }
  if (goc === "phong" && con) return `/phong/${ma}`;
  if (trang === "/viec/dang" && p.get("nhap")) return "/viec/nhap";
  return trang.slice(0, trang.lastIndexOf("/")) || "/";
}
const macDinh = (duong: string): string[] => (GOC.includes(trangCua(duong)) ? [duong] : [...macDinh(cha(duong)), duong]);

/** Dấu đường sau khi mở `moi`. Gọi lại với cùng trang thì không đổi gì. */
export function diToi(dau: string[], moi: string): string[] {
  if (!GOC.includes(trangCua(dau[0] ?? ""))) return macDinh(moi);
  if (GOC.includes(trangCua(moi))) return [moi];
  const co = dau.findIndex((d) => khoaTrang(d) === khoaTrang(moi));
  if (co >= 0) return [...dau.slice(0, co), moi];
  const cuoi = trangCua(dau.at(-1)!);
  let con = LAM_XONG.test(cuoi) ? dau.slice(0, -1) : dau;
  // Vừa xóa tài liệu thì các trang của tài liệu đó không mở được nữa
  if (cuoi.endsWith("/xoa")) con = con.filter((d) => !trangCua(d).startsWith(cuoi.slice(0, -4)));
  return [con[0], ...con.slice(1).slice(-18), moi];
}
