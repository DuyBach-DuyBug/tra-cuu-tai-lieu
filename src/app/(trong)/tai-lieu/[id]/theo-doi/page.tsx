import Link from "@/thanh-phan/lien-ket";
import { gio, ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { nhacXacNhan } from "@/lib/thao-tac";
import { tieuDe } from "@/lib/tieu-de";
import { canTaiLieu } from "@/lib/truy-van";
import { DauTrang, NhanPhong, Trong } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { NutViec } from "@/thanh-phan/nut-viec";

export const generateMetadata = () => tieuDe("Theo dõi xác nhận");

export default async function TheoDoi({ params, searchParams }: PageProps<"/tai-lieu/[id]/theo-doi">) {
  const { id } = await params;
  const { xong } = await searchParams;
  const t = await layT(), nn = await layNgonNgu();
  const { d, ds } = await canTaiLieu(id, "sua", async (hoi) => ({
    ds: await hoi<{ nguoi_id: string; ten: string; xac_nhan_luc: Date | null; nhac_luc: Date | null; phong: { id: string; ten: string; mau: string; rieng_tu: boolean }[] }>(
      `select x.*,coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'ten',g.ten,'mau',g.mau,'rieng_tu',g.rieng_tu) order by g.ten) from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null where m.nguoi_id=x.nguoi_id),'[]') phong from tien_do($1) x`, [id]),
  }));
  const da = ds.filter((x) => x.xac_nhan_luc), chua = ds.filter((x) => !x.xac_nhan_luc);
  const tab = (dang: boolean, ve: string, c: string) => <Link href={ve} replace scroll={false} aria-current={dang ? "page" : undefined} className={`nut ${dang ? "nut-chinh" : "nut-phu"}`}>{c}</Link>;
  const goc = `/tai-lieu/${id}/theo-doi`;
  return (
    <div className="grid gap-5">
      <DauTrang ve={`/tai-lieu/${id}?tu=viec`} veTen={t("Tài liệu")} ten={t("Theo dõi xác nhận")} phu={`${d.ten} · ${t("Phiên bản {n}", { n: d.so })}`} t={t}
        phai={chua.length > 0 && <NutViec viec={nhacXacNhan.bind(null, id)} xong={t("Đã nhắc những người chưa được nhắc trong 24 giờ qua")} className="nut nut-chinh">{t("Nhắc {n} người chưa xác nhận", { n: chua.length })}</NutViec>} />
      {!ds.length ? <Trong>{t("Phiên bản này không yêu cầu ai xác nhận. Muốn có, chọn phòng ở mục Thông báo quan trọng khi sửa và xuất bản tài liệu.")}</Trong> : (
        <>
          <div className="grid gap-2">
            <p className="flex items-baseline gap-3"><b className="text-[36px] leading-none text-nhan">{da.length}/{ds.length}</b>{t("người đã xác nhận")}</p>
            <div aria-hidden="true" className="h-3 overflow-hidden rounded bg-vien"><div className="h-full bg-nhan" style={{ width: `${(da.length / ds.length) * 100}%` }} /></div>
          </div>
          <nav aria-label={t("Nhóm người")} className="flex flex-wrap gap-3">{tab(!xong, goc, t("Chưa xác nhận ({n})", { n: chua.length }))}{tab(!!xong, `${goc}?xong=1`, t("Đã xác nhận ({n})", { n: da.length }))}</nav>
          <LocBang key={xong ? "da" : "chua"} nhan={t("Tìm thành viên")} goiY={t("Tìm theo tên")} rong={xong ? t("Chưa có ai xác nhận.") : t("Mọi người đã xác nhận.")}
            dau={<thead><tr><th scope="col">{t("Tên")}</th><th scope="col">{t("Phòng|một")}</th><th scope="col">{xong ? t("Lúc xác nhận") : t("Nhắc gần nhất")}</th></tr></thead>}
            dong={(xong ? da : chua).map((x) => {
              const l = xong ? x.xac_nhan_luc : x.nhac_luc;
              return { chu: x.ten, o: <tr key={x.nguoi_id}><th scope="row">{x.ten}</th><td><span className="flex flex-wrap gap-1.5">{x.phong.map((g) => <NhanPhong key={g.id} ten={g.ten} mau={g.mau} rieng={g.rieng_tu} t={t} />)}</span></td><td data-ten={xong ? t("Lúc xác nhận") : t("Nhắc gần nhất")}>{l ? `${ngay(l, nn)} ${gio(l)}` : t("Chưa nhắc")}</td></tr> };
            })} />
          {!xong && <p className="phu">{t("Mỗi người được nhắc tối đa một lần trong 24 giờ.")}</p>}
        </>
      )}
    </div>
  );
}
