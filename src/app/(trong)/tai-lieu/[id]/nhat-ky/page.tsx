import { notFound } from "next/navigation";
import { gio, ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { tieuDe } from "@/lib/tieu-de";
import { canTaiLieu } from "@/lib/truy-van";
import { DauTrang, Nhan, NhanBaoMat, TieuDeMuc } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";

export const generateMetadata = () => tieuDe("Nhật ký mở");

export default async function NhatKyMo({ params }: PageProps<"/tai-lieu/[id]/nhat-ky">) {
  const { id } = await params;
  const t = await layT(), nn = await layNgonNgu();
  const { d, dang, ds, bayGio } = await canTaiLieu(id, "quyet_xem", async (hoi) => ({
    dang: await hoi<{ ten: string; so: number; mo_luc: Date; het_luc: Date; ma_truy_vet: string }>("select * from dang_xem($1)", [id]),
    ds: await hoi<{ id: number; ten: string; so: number; luc: Date; ma: string }>(
      "select k.id,n.ten,p.so,k.luc,k.ma_truy_vet ma from nhat_ky k join nguoi_dung n on n.id=k.nguoi_id left join phien_ban p on p.id=k.phien_ban_id where k.tai_lieu_id=$1 and k.viec='tai_lieu.mo' order by k.luc desc limit 500", [id]),
    bayGio: (await hoi<{ l: Date }>("select now() l"))[0].l.getTime(),
  }));
  if (d.pham_vi !== "bao_mat" && !ds.length) notFound();
  return (
    <div className="grid gap-5">
      <DauTrang ve={`/tai-lieu/${id}?tu=viec`} veTen={t("Tài liệu")} ten={t("Nhật ký mở")} phu={d.ten} phai={d.pham_vi === "bao_mat" && <div><NhanBaoMat t={t} /></div>} t={t} />
      <section className="grid gap-3">
        <TieuDeMuc t={t} ten={t("Đang xem ({n})", { n: dang.length })} giai={t("Người đang mở tài liệu trong phiên 15 phút.")} />
        {!dang.length && <p className="phu">{t("Hiện không có ai đang xem.")}</p>}
        {dang.map((x) => (
          <div key={x.ma_truy_vet} className="the flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div><p className="font-semibold">{x.ten}</p><p className="text-[15px]">{t("Phiên bản {so} · Mở lúc {gio}, phiên còn {phut} phút · Mã {ma}", { so: x.so, gio: gio(x.mo_luc), phut: Math.max(1, Math.round((x.het_luc.getTime() - bayGio) / 60_000)), ma: x.ma_truy_vet })}</p></div>
            <Nhan kieu="tot">{t("Đang xem")}</Nhan>
          </div>
        ))}
      </section>
      <section className="grid gap-3">
        <TieuDeMuc t={t} ten={t("Tất cả lượt mở")} giai={t("Mỗi lần mở có một mã riêng, trùng với mã in chìm trên tài liệu.")} />
        <LocBang nhan={t("Tìm theo mã truy vết trên dấu chìm")} goiY={t("Ví dụ: E9P3WX")} rong={t("Chưa có lượt mở nào.")}
          dau={<thead><tr>{[t("Người mở"), t("Phiên bản"), t("Thời gian"), t("Mã truy vết")].map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>}
          dong={ds.map((x) => ({ chu: `${x.ma} ${x.ten}`, o: <tr key={x.id}><th scope="row">{x.ten}</th><td data-ten={t("Phiên bản")}>{x.so}</td><td data-ten={t("Thời gian")}>{ngay(x.luc, nn)} {gio(x.luc)}</td><td data-ten={t("Mã truy vết")} className="font-semibold">{x.ma}</td></tr> }))} />
      </section>
      <p className="phu">{t("Chỉ người viết và trưởng phòng xem được trang này. Mỗi phiên xem dài 15 phút, người viết nhận một thông báo cho mỗi phiên.")}</p>
    </div>
  );
}
