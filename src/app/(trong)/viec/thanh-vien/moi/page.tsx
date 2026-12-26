import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { dsPhong } from "@/lib/truy-van";
import { DauTrang } from "@/thanh-phan/chung";
import { FormThem } from "./form";

export const generateMetadata = () => tieuDe("Thêm thành viên");

export default async function Them() {
  const n = await canNguoi();
  if (!n.quanTri && !n.nhanSu) notFound();
  const t = await layT();
  const phong = await voiPhien(n.phien, (hoi) => dsPhong(hoi));
  return (
    <div className="grid max-w-[640px] gap-5">
      <DauTrang ve="/viec/thanh-vien" veTen={t("Thành viên|nhiều")} ten={t("Thêm thành viên")} t={t} />
      <FormThem phong={phong} duyet={n.quanTri || n.truongNhanSu} />
    </div>
  );
}
