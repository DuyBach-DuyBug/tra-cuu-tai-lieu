import "server-only";
import { notFound } from "next/navigation";
import { type Hoi, voiPhien } from "./csdl";
import { dungMa, type LoaiFile, type LoaiPhong, type PhamVi } from "./kieu";
import { canNguoi, type NguoiDung } from "./phien";

/** Ô "Mô tả ngắn và từ khóa" lưu vào cột tu_khoa. Tài liệu có sẵn chữ ở cột mo_ta thì gộp lại để không mất khi sửa. */
export const moTaVaTuKhoa = (x: { mo_ta: string; tu_khoa: string }) => [x.mo_ta, x.tu_khoa].filter(Boolean).join(" ");

/** Một dòng tài liệu cho khối tài liệu. Phòng riêng tư mà người xem không ở trong thì phong và mau trống. */
export type DongTaiLieu = {
  id: string; ten: string; nguoi_viet: string; phong_id: string | null; phong: string | null; mau: string | null; loai: string; pham_vi: PhamVi; phong_xem: string[]; so: number; ngay: Date;
};
export const COT = `d.id,d.ten,n.ten nguoi_viet,g.id phong_id,g.ten phong,g.mau,l.ten loai,d.pham_vi,case when d.pham_vi='chung' then '{}'::text[] else phong_duoc_xem(d.id) end phong_xem,p.so,p.luc ngay`;
export const TU = `tai_lieu d join phien_ban p on p.id=d.ban_hieu_luc_id join nguoi_dung n on n.id=d.phu_trach_id left join phong g on g.id=d.phong_id join loai_tai_lieu l on l.ma=d.loai`;

/** Xếp theo bảng chữ cái tiếng Việt. Không xếp trong database vì mỗi nơi cài có thể xếp một kiểu, ví dụ Đ đứng sau V. `nhom`: xếp theo số này trước. */
const CHU_CAI = new Intl.Collator("vi");
export const xepTen = <X extends { ten: string }>(ds: X[], nhom: (x: X) => number = () => 0) => ds.sort((a, b) => nhom(a) - nhom(b) || CHU_CAI.compare(a.ten, b.ten));

export type Loc = { q?: string; phong?: string; loai?: string; trang?: number };
/** Danh sách có tìm, lọc và chia trang. Quyền do cơ sở dữ liệu lọc, không lọc ở đây. Trang lớn hơn trang cuối thì trả về trang cuối, `trang` là trang thật sự trả về. */
export async function danhSach(hoi: Hoi, loc: Loc, moiTrang: number) {
  const doc = (trang: number) => hoi<DongTaiLieu & { tong: number }>("select *,tong::int tong from danh_sach_bai($1,$2,$3,$4,$5)", [loc.q ?? "", loc.phong || null, loc.loai || null, trang, moiTrang]);
  let trang = loc.trang ?? 1, ds = await doc(trang);
  // Tài liệu cuối của trang này vừa bị xóa hay link cũ: đọc trang đầu để biết tổng số rồi về trang cuối còn tài liệu
  if (!ds.length && trang > 1) {
    ds = await doc(1);
    trang = Math.max(1, Math.ceil((ds[0]?.tong ?? 0) / moiTrang));
    if (trang > 1) ds = await doc(trang);
  }
  return { ds, tong: ds[0]?.tong ?? 0, trang };
}

export type MotTaiLieu = DongTaiLieu & {
  ma_loai: string; ma_phong: string; ban_id: string; loai_file: LoaiFile; doi_gi: string; mo_ta: string; tu_khoa: string; phu_trach_id: string; sua: boolean; quyet_xem: boolean; xoa: boolean; quan_ly: boolean; cho_xuat_ban: boolean; phong_chung: boolean;
};
export async function motTaiLieu(hoi: Hoi, id: string): Promise<MotTaiLieu | null> {
  if (!dungMa(id)) return null;
  const [d] = await hoi<MotTaiLieu>(
    `select ${COT},d.loai ma_loai,d.phong_id ma_phong,p.id ban_id,p.loai_file,p.doi_gi,d.mo_ta,d.tu_khoa,d.phu_trach_id,sua_duoc(d.id) sua,quyet_nguoi_xem(d.id) quyet_xem,xoa_bai_duoc(d.id) xoa,
     quan_ly_phong(d.phong_id) quan_ly,coalesce(g.la_chung,false) phong_chung,exists(select 1 from sua_doi s where s.tai_lieu_id=d.id) cho_xuat_ban from ${TU} where d.id=$1`, [id]);
  return d ?? null;
}
/** Trang quản lý tài liệu: người không có quyền nhận đúng màn hình như khi link không tồn tại. */
export async function canTaiLieu<X extends object>(id: string, quyen: "sua" | "quyet_xem" | "xoa", viec: (hoi: Hoi, d: MotTaiLieu, n: NguoiDung) => Promise<X>) {
  const n = await canNguoi();
  const kq = await voiPhien(n.phien, async (hoi) => {
    const d = await motTaiLieu(hoi, id);
    return d?.[quyen] ? { d, n, ...(await viec(hoi, d, n)) } : null;
  });
  return kq ?? notFound();
}

export type Phong = {
  id: string; ten: string; loai: LoaiPhong; gioi_thieu: string; mau: string; rieng_tu: boolean; la_nhan_su: boolean; la_chung: boolean; xoa_luc: Date | null; so_nguoi: number; so_tai_lieu: number; truong: string[];
};
const COT_PHONG = `g.id,g.ten,g.loai,g.gioi_thieu,g.mau,g.rieng_tu,g.la_nhan_su,g.la_chung,g.xoa_luc,
  (select count(*)::int from thanh_vien m join nguoi_dung n on n.id=m.nguoi_id and n.trang_thai<>'da_xoa' where m.phong_id=g.id) so_nguoi,
  coalesce((select e.so from dem e where e.phong_id=g.id),0) so_tai_lieu,
  array(select n.ten from thanh_vien m join nguoi_dung n on n.id=m.nguoi_id and n.trang_thai<>'da_xoa' where m.phong_id=g.id and m.vai_tro='truong_phong' order by n.ten) truong`;
export const dsPhong = (hoi: Hoi, dk = "g.xoa_luc is null", ts: unknown[] = []) => hoi<Phong>(`with dem as materialized (select phong_id,count(*)::int so from tai_lieu_theo_phong() group by 1) select ${COT_PHONG} from phong g where ${dk} order by g.la_chung desc,g.loai,g.ten`, ts);

export type MucChon = { loai: "phong" | "nguoi"; id: string; ten: string; phu: string; rieng?: boolean; mau?: string; chiTen?: boolean; laChung?: boolean; cuaToi?: boolean };
/** Phòng người này đăng tài liệu vào được, cũng là các phòng chọn được trong Người xem. `cua_toi`: phòng mình ở trong. */
export const dsPhongDang = (hoi: Hoi) =>
  hoi<{ id: string; ten: string; rieng_tu: boolean; mau: string; la_chung: boolean; cua_toi: boolean }>("select id,ten,rieng_tu,mau,la_chung,vai_tro_cua_toi(id) is not null cua_toi from phong where xoa_luc is null and (not la_quan_tri() or vai_tro_cua_toi(id) is not null) order by la_chung desc,loai,ten");
export async function dsChon(hoi: Hoi): Promise<MucChon[]> {
  const phong = await dsPhongDang(hoi);
  const nguoi = await hoi<{ id: string; ten: string; phu: string }>(
    `select n.id,n.ten,coalesce(string_agg(g.ten,', ' order by g.ten),'') phu from nguoi_dung n left join thanh_vien m on m.nguoi_id=n.id left join phong g on g.id=m.phong_id and g.xoa_luc is null and not g.la_chung
     where n.trang_thai<>'da_xoa' and not n.la_quan_tri group by n.id order by n.ten`);
  xepTen(nguoi);
  // Quản trị viên thấy mọi phòng nhưng chỉ chọn được phòng mình thuộc về. Phòng còn lại chỉ để hiện đúng tên khi tài liệu đang dùng
  const chiTen = await hoi<{ id: string; ten: string; rieng_tu: boolean; mau: string }>("select id,ten,rieng_tu,mau from phong where xoa_luc is null and la_quan_tri() and vai_tro_cua_toi(id) is null");
  return [...chiTen.map((g) => ({ loai: "phong" as const, id: g.id, ten: g.ten, phu: "", rieng: g.rieng_tu, mau: g.mau, chiTen: true })), ...phong.map((g) => ({ loai: "phong" as const, id: g.id, ten: g.ten, phu: "", rieng: g.rieng_tu, mau: g.mau, laChung: g.la_chung, cuaToi: g.cua_toi })), ...nguoi.map((n) => ({ loai: "nguoi" as const, ...n }))];
}
export const dsLoai = (hoi: Hoi) => hoi<{ ma: string; ten: string }>("select ma,ten from loai_tai_lieu order by array_position(array['quy_trinh','chinh_sach','bieu_mau','huong_dan'],ma),ten");

type Tham = Record<string, string | string[] | undefined>;
const mot = (x: string | string[] | undefined, dai = 100) => (typeof x === "string" ? x.replaceAll("\0", "").trim().slice(0, dai) : "");
/** Đọc bộ lọc từ địa chỉ trang. Giá trị lạ thì bỏ qua. */
export const docLoc = (s: Tham) => ({ q: mot(s.q), phong: dungMa(s.phong) ? s.phong : "", loai: mot(s.loai), trang: Math.min(Math.max(1, Math.trunc(Number(mot(s.trang))) || 1), 100_000) });
/** Người đang dùng app trong một phòng. */
export const dsNguoiPhong = async (hoi: Hoi, phong: string) =>
  xepTen(await hoi<{ id: string; ten: string }>("select n.id,n.ten from thanh_vien m join nguoi_dung n on n.id=m.nguoi_id and n.trang_thai='dang_dung' where m.phong_id=$1", [phong]));

export type CaNhan = { gioi_tinh: string | null; ngay_sinh: string | null; so_dien_thoai: string | null; email: string | null; dia_chi: string | null };
export const layCaNhan = async (hoi: Hoi): Promise<CaNhan> =>
  (await hoi<CaNhan>("select gioi_tinh,ngay_sinh::text,so_dien_thoai,email,dia_chi from thong_tin_ca_nhan where nguoi_id=toi()"))[0] ?? { gioi_tinh: null, ngay_sinh: null, so_dien_thoai: null, email: null, dia_chi: null };
/** Người chọn được làm trưởng phòng: đang dùng app, sửa được, không phải tài khoản dùng thử (trừ trưởng phòng hiện tại). */
export const dsUngVien = async (hoi: Hoi, hienTai = "") =>
  xepTen(await hoi<{ id: string; ten: string }>("select id,ten from nguoi_dung n where trang_thai='dang_dung' and ((not la_mau and not la_quan_tri and sua_duoc_nguoi(id)) or id::text=$1)", [hienTai]));
/** Trong câu hỏi có `thanh_vien m join phong g`: gom các phòng và vai trò của một người, xếp theo tên phòng. */
export const GOP_PHONG = `jsonb_agg(jsonb_build_object('id',g.id,'ten',g.ten,'mau',g.mau,'rieng_tu',g.rieng_tu,'vai_tro',m.vai_tro) order by g.ten)`;
