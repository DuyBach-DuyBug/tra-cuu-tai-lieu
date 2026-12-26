import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { dsUngVien } from "@/lib/truy-van";
import { DauTrang } from "@/thanh-phan/chung";
import { FormPhong } from "../form";

export const generateMetadata = () => tieuDe("Thêm phòng");

export default async function ThemPhong() {
  const n = await canNguoi();
  if (!n.quanTri && !n.nhanSu) notFound();
  const t = await layT(), nn = await layNgonNgu();
  const nguoi = await voiPhien(n.phien, (hoi) => dsUngVien(hoi));
  return (
    <div className="grid max-w-[720px] gap-5">
      <DauTrang ve="/viec/phong" veTen={t("Quản lý phòng")} ten={t("Thêm phòng")} t={t} />
      <FormPhong goc={{ ten: "", loai: "du_an", mau: "xanh_la", rieng: false, truong: "" }} nguoi={nguoi} duyet={n.quanTri || n.truongNhanSu} homNay={ngay(new Date(), nn)} />
    </div>
  );
}
