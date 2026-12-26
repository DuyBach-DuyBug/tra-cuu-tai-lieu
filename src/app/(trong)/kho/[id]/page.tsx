import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { dungMa } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { Nhan, ThanhLui } from "@/thanh-phan/chung";
import { TrinhXem } from "@/thanh-phan/trinh-xem";

export const generateMetadata = () => tieuDe("Đã xóa");
export const maxDuration = 60;

/** Xem lại tài liệu của mình đang ở mục Đã xóa. */
export default async function Kho({ params }: PageProps<"/kho/[id]">) {
  const n = await canNguoi();
  const { id } = await params;
  const t = await layT(), nn = await layNgonNgu();
  const [k] = dungMa(id) ? await voiPhien(n.phien, (hoi) => hoi<{ ten: string; xoa_luc: Date; nguoi_xoa: string }>("select ten,xoa_luc,nguoi_xoa from kho_luu_tru() where id=$1 and pham_vi<>'bao_mat'", [id])) : [];
  if (!k) notFound();
  return (
    <div className="grid max-w-[920px] gap-4">
      <ThanhLui ve="/viec/da-xoa" veTen={t("Đã xóa")} ten={t("Đã xóa")} t={t} />
      <div className="grid justify-items-start gap-2"><h1>{k.ten}</h1><Nhan kieu="den">{t("Chưa xuất bản")}</Nhan><p className="phu">{t("{ten} xóa ngày {ngay}. Chỉ bạn thấy.", { ten: k.nguoi_xoa, ngay: ngay(k.xoa_luc, nn) })}</p></div>
      <TrinhXem taiLieu={id} ban={id} so={0} mat={false} nguoi={n.ten} canXacNhan={false} kho />
    </div>
  );
}
