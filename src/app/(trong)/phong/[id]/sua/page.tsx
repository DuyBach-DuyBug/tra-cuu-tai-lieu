import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { dungMa } from "@/lib/kieu";
import { layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { dsPhong } from "@/lib/truy-van";
import { DauTrang } from "@/thanh-phan/chung";
import { FormTrangPhong } from "./form";
import { TenTrang } from "@/thanh-phan/duong-ve";

export const generateMetadata = () => tieuDe("Sửa trang phòng");

export default async function SuaTrangPhong({ params }: PageProps<"/phong/[id]/sua">) {
  const n = await canNguoi();
  const { id } = await params;
  if (!dungMa(id)) notFound();
  const t = await layT();
  const kq = await voiPhien(n.phien, async (hoi) => {
    const [g] = await dsPhong(hoi, "g.id=$1 and g.xoa_luc is null and not g.la_chung and quan_ly_phong(g.id)", [id]);
    return g && {
      g, chon: (await hoi<{ id: string }>("select x.tai_lieu_id id from doc_truoc x join tai_lieu d on d.id=x.tai_lieu_id where x.phong_id=$1 order by x.thu_tu", [id])).map((x) => x.id),
      ds: await hoi<{ id: string; ten: string; phong: string | null }>("select d.id,d.ten,g.ten phong from tai_lieu d left join phong g on g.id=d.phong_id order by (d.phong_id=$1) desc,d.ten", [id]),
    };
  });
  if (!kq) notFound();
  return (
    <div className="grid max-w-[720px] gap-5">
      <TenTrang duong={`/phong/${id}`} ten={kq.g.ten} />
      <DauTrang ten={t("Sửa trang phòng")} phu={kq.g.ten} t={t} />
      <FormTrangPhong id={id} gioiThieu={kq.g.gioi_thieu} dau={kq.chon} ds={kq.ds} />
    </div>
  );
}
