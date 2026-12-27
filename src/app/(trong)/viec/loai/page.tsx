import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { LOAI_CO_SAN } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { tenLoai } from "@/lib/ngon-ngu";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { DauTrang } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { NutLoai, XoaLoai } from "./nut";

export const generateMetadata = () => tieuDe("Loại tài liệu");

export default async function Loai() {
  const n = await canNguoi();
  if (!n.quanTri) notFound();
  const t = await layT(), nn = await layNgonNgu();
  const ds = await voiPhien(n.phien, (hoi) => hoi<{ ma: string; ten: string; so: number; nguoi: string | null; luc: Date }>(
    "select l.ma,l.ten,coalesce(d.so,0)::int so,n.ten nguoi,l.luc from loai_tai_lieu l left join dem_loai() d on d.ma=l.ma left join nguoi_dung n on n.id=l.nguoi_tao order by array_position(array['quy_trinh','chinh_sach','bieu_mau','huong_dan'],l.ma),l.ten"));
  return (
    <div className="grid gap-5">
      <DauTrang ve="/viec" veTen={t("Việc của tôi")} ten={t("Loại tài liệu")} phu={t("Ai đăng tài liệu cũng thêm được loại mới. Tên trùng thì app dùng loại đã có.")} t={t} phai={<NutLoai />} />
      <LocBang tim={false}
        dau={<thead><tr>{[t("Tên loại"), t("Số tài liệu"), t("Người thêm")].map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col"><span className="sr-only">{t("Việc làm được")}</span></th></tr></thead>}
        dong={ds.map((l) => ({ o: (
            <tr key={l.ma}>
              <th scope="row">{tenLoai(t, l.ten)}</th><td data-ten={t("Số tài liệu")}>{l.so}</td><td data-ten={t("Người thêm")}>{LOAI_CO_SAN.includes(l.ma) ? t("Có sẵn") : `${l.nguoi ?? ""}, ${ngay(l.luc, nn)}`}</td>
              <td><span className="flex gap-x-5"><NutLoai ma={l.ma} ten={l.ten} />{!l.so && !LOAI_CO_SAN.includes(l.ma) && <XoaLoai ma={l.ma} ten={l.ten} />}</span></td>
            </tr>
          ) }))} />
      <p className="phu">{t("Chỉ xóa được loại chưa có tài liệu nào dùng. Đổi tên thì mọi tài liệu thuộc loại đó hiện tên mới.")}</p>
    </div>
  );
}
