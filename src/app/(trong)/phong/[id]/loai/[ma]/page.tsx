import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { dungMa, MOI_TRANG } from "@/lib/kieu";
import { tenLoai } from "@/lib/ngon-ngu";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { danhSach, docLoc, dsLoai, dsPhong } from "@/lib/truy-van";
import { DauTrang, NhanPhong } from "@/thanh-phan/chung";
import { TenTrang } from "@/thanh-phan/duong-ve";
import { DanhSachTaiLieu } from "@/thanh-phan/phan-trang";

export const generateMetadata = () => tieuDe("Phòng");

/** Dành cho điện thoại: tài liệu của một phòng, theo từng loại. */
export default async function TheoLoai({ params, searchParams }: PageProps<"/phong/[id]/loai/[ma]">) {
  const n = await canNguoi();
  const { id, ma } = await params;
  if (!dungMa(id)) notFound();
  const loc = { ...docLoc(await searchParams), phong: id, loai: ma };
  const t = await layT(), nn = await layNgonNgu();
  const kq = await voiPhien(n.phien, async (hoi) => {
    const [g] = await dsPhong(hoi, "g.id=$1 and g.xoa_luc is null", [id]);
    const l = (await dsLoai(hoi)).find((x) => x.ma === ma);
    return g && l ? { g, l, ...(await danhSach(hoi, loc, MOI_TRANG)) } : null;
  });
  if (!kq) notFound();
  return (
    <div className="grid gap-4">
      <TenTrang duong={`/phong/${id}`} ten={kq.g.ten} />
      <TenTrang duong={`/phong/${id}/loai/${kq.l.ma}`} ten={kq.l.ten} />
      <DauTrang ten={tenLoai(t, kq.l.ten)} t={t} />
      <div><NhanPhong ten={kq.g.ten} mau={kq.g.mau} rieng={kq.g.rieng_tu} t={t} /></div>
      <DanhSachTaiLieu ds={kq.ds} tong={kq.tong} loc={{ ...loc, trang: kq.trang }} goc={`/phong/${id}/loai/${ma}`} tu="phong" t={t} nn={nn} />
    </div>
  );
}
