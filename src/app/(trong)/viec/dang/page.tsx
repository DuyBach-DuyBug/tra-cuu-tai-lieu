import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { dungMa, type PhamVi } from "@/lib/kieu";
import { layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { dsChon, dsLoai } from "@/lib/truy-van";
import { DauTrang, Trong } from "@/thanh-phan/chung";
import { FormTaiLieu, type GiaTri } from "@/thanh-phan/form-tai-lieu";

export const generateMetadata = () => tieuDe("Đăng tài liệu");
export const maxDuration = 60;

type Nhap = { ten: string; loai: string | null; phong_id: string | null; mo_ta: string; pham_vi: PhamVi | null; phong_xem: string[]; nguoi_xem: string[]; soan: string | null; tep: string | null; loai_file: string | null };

export default async function Dang({ searchParams }: PageProps<"/viec/dang">) {
  const n = await canNguoi();
  const { nhap } = await searchParams;
  const t = await layT();
  const kq = await voiPhien(n.phien, async (hoi) => {
    const [b] = dungMa(nhap) ? await hoi<Nhap>("select ten,loai,phong_id,mo_ta,pham_vi,phong_xem,nguoi_xem,noi_dung_soan soan,duong_dan_file tep,loai_file from ban_nhap where id=$1", [nhap]) : [];
    return { b, ds: await dsChon(hoi), loai: await dsLoai(hoi) };
  });
  const { b } = kq;
  if (nhap && !b) notFound();
  const chon = new Set(kq.ds.filter((x) => x.loai === "phong").map((x) => x.id));
  const goc: GiaTri = {
    ten: b?.ten ?? "", loai: b?.loai ?? "", moTa: b?.mo_ta ?? "", pv: b?.pham_vi ?? null, xem: { phong: b?.phong_xem ?? [], nguoi: b?.nguoi_xem ?? [] }, soan: b?.soan ?? "",
    // Chỉ ở một phòng thì chọn sẵn. Phòng của bản nháp có thể đã đóng thành riêng tư thì phải chọn lại
    phong: b ? (b.phong_id && chon.has(b.phong_id) ? b.phong_id : "") : n.phong.length === 1 ? n.phong[0].id : "",
    file: b?.tep ? { tep: b.tep, ten: t("File đã gửi ({loai})", { loai: (b.loai_file ?? "").toUpperCase() }) } : null,
  };
  return (
    <div className="grid gap-5">
      <DauTrang ve={b ? "/viec/nhap" : "/viec"} veTen={b ? t("Bản nháp") : t("Việc của tôi")} ten={t("Đăng tài liệu")} t={t} />
      {chon.size ? <FormTaiLieu goc={goc} ds={kq.ds} loai={kq.loai} nguoi={n.ten} nhap={{ id: b ? String(nhap) : null }} /> : <Trong>{t("Bạn chưa đăng được tài liệu vào phòng nào.")}</Trong>}
    </div>
  );
}
