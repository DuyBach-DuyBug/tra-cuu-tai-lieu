import { Fragment } from "react";
import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { dungMa, TEN_PHAM_VI } from "@/lib/kieu";
import { ngayGio } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { ThanhLui } from "@/thanh-phan/chung";
import { type Kho as MotKho, NutKho, TrangThaiKho } from "@/thanh-phan/kho";
import { TrinhXem } from "@/thanh-phan/trinh-xem";

export const generateMetadata = () => tieuDe("Đã xóa");
export const maxDuration = 60;

/** Xem lại tài liệu của mình đang ở mục Đã xóa. */
export default async function Kho({ params }: PageProps<"/kho/[id]">) {
  const n = await canNguoi();
  const { id } = await params;
  const t = await layT(), nn = await layNgonNgu();
  const [k] = dungMa(id) ? await voiPhien(n.phien, (hoi) => hoi<MotKho>("select * from kho_luu_tru() where id=$1", [id])) : [];
  if (!k) notFound();
  return (
    <div className="grid max-w-[920px] gap-4">
      <ThanhLui ve="/viec/da-xoa" veTen={t("Đã xóa")} ten={t("Đã xóa")} t={t} />
      <h1 className="max-md:text-[22px]">{k.ten}</h1>
      <section className="the grid gap-3 p-4 md:px-5">
        <TrangThaiKho k={k} t={t} />
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
          {[[t("Ai xóa, lúc nào"), `${k.dang_lai === "ngay" ? t("Bạn") : k.nguoi_xoa}, ${ngayGio(k.xoa_luc, nn)}`], [t("Lý do"), k.ly_do || t("Không ghi")], [t("Mức xem"), t(TEN_PHAM_VI[k.pham_vi])]].map(([a, b]) => <Fragment key={a}><dt className="text-phu">{a}</dt><dd className="[overflow-wrap:anywhere]">{b}</dd></Fragment>)}
        </dl>
        <div className="flex flex-wrap gap-3"><NutKho k={k} t={t} ve={`/tai-lieu/${id}?tu=viec`} /></div>
      </section>
      {k.pham_vi === "bao_mat" ? <p className="the phu p-5">{t("Tài liệu Bảo mật cao phải đăng lại rồi mới mở được, để lượt mở nào cũng được ghi lại.")}</p>
        : <TrinhXem taiLieu={id} ban={id} so={0} mat={false} nguoi={n.ten} canXacNhan={false} kho />}
    </div>
  );
}
