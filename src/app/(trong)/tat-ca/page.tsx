import { voiPhien } from "@/lib/csdl";
import { MOI_TRANG } from "@/lib/kieu";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { danhSach, docLoc, dsLoai, dsPhong } from "@/lib/truy-van";
import { DauTrang } from "@/thanh-phan/chung";
import { DanhSachTaiLieu } from "@/thanh-phan/phan-trang";

export const generateMetadata = () => tieuDe("Tất cả tài liệu");

export default async function TatCa({ searchParams }: PageProps<"/tat-ca">) {
  const n = await canNguoi();
  const loc = docLoc(await searchParams);
  const t = await layT(), nn = await layNgonNgu();
  const kq = await voiPhien(n.phien, async (hoi) => ({ ...(await danhSach(hoi, loc, MOI_TRANG)), phong: await dsPhong(hoi), loai: await dsLoai(hoi) }));
  return (
    <div className="grid gap-5">
      <DauTrang ten={t("Tất cả tài liệu")} t={t} />
      <DanhSachTaiLieu ds={kq.ds} tong={kq.tong} phong={kq.phong} loai={kq.loai} loc={{ ...loc, trang: kq.trang }} goc="/tat-ca" tu="tat-ca" t={t} nn={nn} />
    </div>
  );
}
