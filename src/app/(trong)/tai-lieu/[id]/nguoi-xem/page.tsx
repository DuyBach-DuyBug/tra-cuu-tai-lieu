import { layT } from "@/lib/ngon-ngu-may-chu";
import { tieuDe } from "@/lib/tieu-de";
import { canTaiLieu, dsChon } from "@/lib/truy-van";
import { DauTrang } from "@/thanh-phan/chung";
import { FormNguoiXem } from "./form";

export const generateMetadata = () => tieuDe("Người được xem");
export const maxDuration = 60;

export default async function NguoiXem({ params }: PageProps<"/tai-lieu/[id]/nguoi-xem">) {
  const { id } = await params;
  const t = await layT();
  const { d, n, ds, xem } = await canTaiLieu(id, "quyet_xem", async (hoi) => ({
    ds: await dsChon(hoi), xem: await hoi<{ phong_id: string | null; nguoi_id: string | null }>("select phong_id,nguoi_id from duoc_xem where tai_lieu_id=$1", [id]),
  }));
  return (
    <div className="grid max-w-[640px] gap-5">
      <DauTrang ve={`/tai-lieu/${id}?tu=viec`} veTen={t("Tài liệu")} ten={t("Người được xem")} phu={`${d.ten} · ${t("Người phụ trách: {ten}", { ten: d.nguoi_viet })}`} t={t} />
      <FormNguoiXem id={id} pvGoc={d.pham_vi} ds={ds} phong={d.phong ?? ""} rieng={ds.find((x) => x.id === d.phong_id)?.rieng ?? false} nguoi={d.phu_trach_id === n.id ? t("bạn") : d.nguoi_viet}
        xemGoc={{ phong: xem.flatMap((x) => x.phong_id ?? []), nguoi: xem.flatMap((x) => x.nguoi_id ?? []) }} />
    </div>
  );
}
