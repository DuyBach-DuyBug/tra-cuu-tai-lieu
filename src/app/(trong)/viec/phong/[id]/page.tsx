import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { dungMa, type MauPhong } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { dsPhong, dsUngVien } from "@/lib/truy-van";
import { DauTrang, Nhan } from "@/thanh-phan/chung";
import { FormPhong, KhoiPhucPhong, XoaPhong } from "../form";

export const generateMetadata = () => tieuDe("Sửa phòng");

export default async function SuaPhong({ params }: PageProps<"/viec/phong/[id]">) {
  const n = await canNguoi();
  const { id } = await params;
  if ((!n.quanTri && !n.nhanSu) || !dungMa(id)) notFound();
  const t = await layT(), nn = await layNgonNgu();
  const kq = await voiPhien(n.phien, async (hoi) => {
    const [g] = await dsPhong(hoi, "g.id=$1", [id]);
    if (!g) return null;
    const [x] = await hoi<{ them: string | null; luc: Date; xoa: string | null; cho: boolean; truong: string | null }>(
      `select a.ten them,g.them_luc luc,b.ten xoa,exists(select 1 from de_nghi_xoa_phong q where q.phong_id=g.id and q.trang_thai='cho') cho,
       (select m.nguoi_id from thanh_vien m join nguoi_dung u on u.id=m.nguoi_id and u.trang_thai='dang_dung' where m.phong_id=g.id and m.vai_tro='truong_phong' order by u.ten limit 1) truong
       from phong g left join nguoi_dung a on a.id=g.nguoi_them left join nguoi_dung b on b.id=g.nguoi_xoa where g.id=$1`, [id]);
    return { g, x, nguoi: await dsUngVien(hoi, x.truong ?? "") };
  });
  if (!kq) notFound();
  const { g, x } = kq;
  if (g.xoa_luc)
    return (
      <div className="grid max-w-[720px] gap-5">
        <DauTrang ve="/viec/phong" veTen={t("Quản lý phòng")} ten={g.ten} phu={x.xoa && t("{ten} xóa ngày {ngay}", { ten: x.xoa, ngay: ngay(g.xoa_luc, nn) })} t={t} />
        <div><Nhan kieu="den">{t("Đã xóa")}</Nhan></div>
        <KhoiPhucPhong id={id} ten={g.ten} so={g.so_nguoi} />
      </div>
    );
  return (
    <div className="grid max-w-[720px] gap-5">
      <DauTrang ve="/viec/phong" veTen={t("Quản lý phòng")} ten={t("Sửa phòng")} t={t} />
      <FormPhong id={id} goc={{ ten: g.ten, loai: g.loai, mau: g.mau as MauPhong, rieng: g.rieng_tu, truong: x.truong ?? "" }} nguoi={kq.nguoi} duyet={n.quanTri || n.truongNhanSu} homNay={ngay(new Date(), nn)}
        them={x.them ? t("{ten} thêm phòng này ngày {ngay}.", { ten: x.them, ngay: ngay(x.luc, nn) }) : undefined} />
      {x.cho ? <p className="rounded-xl bg-can-nhat p-4">{t("Đang chờ đồng ý xóa phòng này. Hủy đề nghị ở trang Quản lý phòng.")}</p>
        : !g.la_nhan_su && <XoaPhong id={id} ten={g.ten} so={g.so_nguoi} truong={g.truong.join(", ")} quanTri={n.quanTri} truongNhanSu={n.truongNhanSu && !n.quanTri} />}
    </div>
  );
}
