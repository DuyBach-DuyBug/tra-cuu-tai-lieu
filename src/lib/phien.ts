import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { type Phien, voiMayChu, voiPhien } from "./csdl";
import type { TrangThai, VaiTro } from "./kieu";

const TEN_COOKIE = "phien";

let khoa: string | undefined;
/** Khóa ký phiên được tạo ngẫu nhiên khi tạo database và chỉ máy chủ đọc được. */
async function layKhoa() {
  khoa ??= (await voiMayChu((hoi) => hoi<{ k: string }>("select gia_tri k from rieng.khoa where ten='phien'")))[0].k;
  return khoa;
}
const ky = async (s: string) => createHmac("sha256", await layKhoa()).update(s).digest("base64url");

export async function ghiCookie(p: Phien) {
  const than = `${p.sub}.${p.sid}`;
  const https = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(TEN_COOKIE, `${than}.${await ky(than)}`, { httpOnly: true, sameSite: "lax", secure: https, path: "/", maxAge: 30 * 86_400 });
}
export const xoaCookie = async () => (await cookies()).delete(TEN_COOKIE);

export async function docPhien(): Promise<Phien | null> {
  const [sub, sid, chuKy] = ((await cookies()).get(TEN_COOKIE)?.value ?? "").split(".");
  if (!sub || !sid || !chuKy) return null;
  const a = Buffer.from(await ky(`${sub}.${sid}`));
  const b = Buffer.from(chuKy);
  return a.length === b.length && timingSafeEqual(a, b) ? { sub, sid } : null;
}

export type PhongCuaToi = { id: string; ten: string; mau: string; rieng_tu: boolean; vai_tro: VaiTro };
export type NguoiDung = {
  phien: Phien; id: string; ten: string; tenDangNhap: string; quanTri: boolean; nhanSu: boolean; truongNhanSu: boolean; mau: boolean;
  phong: PhongCuaToi[]; canXacNhan: number; chuaXem: number; choDongY: number;
};

/** Thông báo cần xác nhận của bản đang dùng mà người này chưa xác nhận. */
export const DK_CAN_XAC_NHAN = `b.nguoi_id=toi() and b.muc='can_xac_nhan' and exists(select 1 from tai_lieu d where d.ban_hieu_luc_id=b.phien_ban_id)
  and not exists(select 1 from xac_nhan x where x.nguoi_id=b.nguoi_id and x.phien_ban_id=b.phien_ban_id)`;
/** Thông báo để biết. Tin của phiên bản đã bị thay thì không hiện nữa. */
export const DK_DE_BIET = `b.nguoi_id=toi() and b.muc='de_biet' and (b.loai<>'ban_moi' or exists(select 1 from tai_lieu d where d.ban_hieu_luc_id=b.phien_ban_id))`;

const docNguoi = cache(async (): Promise<NguoiDung | { cho: true; phien: Phien } | null> => {
  const phien = await docPhien();
  if (!phien) return null;
  return voiPhien(phien, async (hoi) => {
    const [n] = await hoi<{ id: string; ten: string; dn: string; qt: boolean; mau: boolean; ns: boolean; tns: boolean; xn: number; cx: number; dy: number; phong: PhongCuaToi[] }>(
      `select id,ten,ten_dang_nhap dn,la_quan_tri qt,la_mau mau,la_nhan_su() ns,la_nhan_su() and duyet_nhan_su() tns,
       (select count(*)::int from thong_bao b where ${DK_CAN_XAC_NHAN}) xn, (select count(*)::int from thong_bao b where ${DK_DE_BIET} and not b.da_xem) cx,
       (select count(*)::int from cho_toi_dong_y()) dy,
       coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'ten',g.ten,'mau',g.mau,'rieng_tu',g.rieng_tu,'vai_tro',m.vai_tro) order by g.loai,g.ten)
         from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null and not g.la_chung where m.nguoi_id=toi()),'[]') phong
       from nguoi_dung where id=toi()`);
    if (!n) {
      const [hs] = await hoi<{ trang_thai: TrangThai }>("select trang_thai from ho_so_cua_toi()");
      return hs?.trang_thai === "cho_xac_nhan" ? { cho: true as const, phien } : null;
    }
    return { phien, id: n.id, ten: n.ten, tenDangNhap: n.dn, quanTri: n.qt, nhanSu: n.ns, truongNhanSu: n.tns, mau: n.mau, phong: n.phong, canXacNhan: n.xn, chuaXem: n.cx, choDongY: n.dy };
  });
});

/** Mọi trang bên trong app gọi hàm này đầu tiên. Chưa đăng nhập hoặc phiên hết hạn thì về màn hình đăng nhập. */
export async function canNguoi(): Promise<NguoiDung> {
  const n = await docNguoi();
  if (!n) {
    const tiep = (await headers()).get("x-duong-dan") ?? "/";
    const hetPhien = (await docPhien()) ? "&het=1" : "";
    redirect(`/dang-nhap?tiep=${encodeURIComponent(tiep)}${hetPhien}`);
  }
  if ("cho" in n) redirect("/kich-hoat");
  return n;
}
/** Dành cho màn hình kích hoạt tài khoản: chỉ nhận người đang chờ xác nhận. */
export async function canNguoiCho(): Promise<Phien> {
  const n = await docNguoi();
  if (!n) redirect("/dang-nhap");
  if (!("cho" in n)) redirect("/");
  return n.phien;
}
export const dangDangNhap = async () => (await docNguoi()) !== null;
