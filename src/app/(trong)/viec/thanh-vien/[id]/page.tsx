import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { dungMa, type TrangThai } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import type { CanBanGiao, VaiPhong } from "@/lib/thao-tac-tai-khoan";
import { tieuDe } from "@/lib/tieu-de";
import { dsPhong } from "@/lib/truy-van";
import { DauTrang, Nhan } from "@/thanh-phan/chung";
import { KhungThanhVien } from "./form";

export const generateMetadata = () => tieuDe("Sửa thành viên");

type U = { id: string; ten: string; dn: string; tt: TrangThai; mau: boolean; qt: boolean; them: string | null; them_luc: Date; xoa: string | null; xoa_luc: Date | null; sai: string | null; cho: boolean; truong: string[]; vai: VaiPhong[]; la_truong: boolean; con_ns: boolean };

export default async function SuaThanhVien({ params }: PageProps<"/viec/thanh-vien/[id]">) {
  const n = await canNguoi();
  const { id } = await params;
  if (!dungMa(id) || id === n.id) notFound();
  const t = await layT(), nn = await layNgonNgu();
  const kq = await voiPhien(n.phien, async (hoi) => {
    const [u] = await hoi<U>(
      `select n.id,n.ten,n.ten_dang_nhap dn,n.trang_thai tt,n.la_mau mau,n.la_quan_tri qt,a.ten them,n.them_luc,x.ten xoa,n.xoa_luc,(select noi_dung from ho_so_sai where nguoi_id=n.id) sai,
        exists(select 1 from de_nghi_xoa_thanh_vien q where q.nguoi_bi_xoa=n.id and q.trang_thai='cho') cho,array(select z.ten from nguoi_dung z where truong_phong_cua(z.id,n.id)) truong,
        coalesce((select jsonb_agg(jsonb_build_object('phong',m.phong_id,'vaiTro',m.vai_tro) order by g.ten) from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null and not g.la_chung where m.nguoi_id=n.id),'[]') vai,
        exists(select 1 from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null where m.nguoi_id=n.id and m.vai_tro='truong_phong') la_truong,
        -- Người đề nghị không tự đồng ý được. Không còn trưởng phòng nhân sự nào khác thì quản trị viên duyệt
        exists(select 1 from thanh_vien m join phong g on g.id=m.phong_id and g.la_nhan_su join nguoi_dung u on u.id=m.nguoi_id and u.trang_thai='dang_dung' where m.vai_tro='truong_phong' and u.id<>n.id and u.id<>coalesce((select q.nguoi_de_nghi from de_nghi_xoa_thanh_vien q where q.nguoi_bi_xoa=n.id and q.trang_thai='cho'),toi())) con_ns
       from nguoi_dung n left join nguoi_dung a on a.id=n.nguoi_them left join nguoi_dung x on x.id=n.nguoi_xoa where n.id=$1 and sua_duoc_nguoi(n.id)`, [id]);
    return u && { u, phong: await dsPhong(hoi), giao: u.tt === "da_xoa" ? [] : await hoi<CanBanGiao>("select * from can_ban_giao($1)", [id]) };
  });
  if (!kq || (kq.u.tt === "da_xoa" && !n.quanTri)) notFound();
  const { u, phong, giao } = kq;
  const daXoa = u.tt === "da_xoa";
  const phu = daXoa ? `${t("Tên đăng nhập: {dn}", { dn: u.dn })}${u.xoa && u.xoa_luc ? ` · ${t("{ten} xóa ngày {ngay}", { ten: u.xoa, ngay: ngay(u.xoa_luc, nn) })}` : ""}`
    : `${u.ten} · ${t("Tên đăng nhập: {dn}", { dn: u.dn })}${u.them ? ` · ${t("{ten} thêm ngày {ngay}", { ten: u.them, ngay: ngay(u.them_luc, nn) })}` : ""}`;
  return (
    <div className="grid max-w-[640px] gap-5">
      <DauTrang ten={daXoa ? u.ten : t("Sửa thành viên")} phu={phu} t={t} />
      {daXoa && <div><Nhan kieu="den">{t("Đã xóa")}</Nhan></div>}
      <KhungThanhVien daXoa={daXoa} u={{ ...u, nguoiDuyet: u.la_truong || !u.truong.length ? t(u.con_ns ? "trưởng phòng nhân sự" : "quản trị viên") : u.truong.join(", ") }} phong={phong} giao={giao} quanTri={n.quanTri} duyet={n.quanTri || n.truongNhanSu} />
    </div>
  );
}
