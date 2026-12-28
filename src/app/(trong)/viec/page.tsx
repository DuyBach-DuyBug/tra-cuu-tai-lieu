import Link from "@/thanh-phan/lien-ket";
import { voiPhien } from "@/lib/csdl";
import type { T } from "@/lib/ngon-ngu";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { ngay } from "@/lib/ngay";
import { canNguoi } from "@/lib/phien";
import { xuLyBao } from "@/lib/thao-tac";
import { tieuDe } from "@/lib/tieu-de";
import { dsNguoiPhong } from "@/lib/truy-van";
import { DauTrang, DongMo, TieuDeMuc } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { NutViec } from "@/thanh-phan/nut-viec";
import { DoiPhuTrach } from "../tai-lieu/[id]/nut";

export const generateMetadata = () => tieuDe("Việc của tôi");

type Bao = { id: string; nd: string; nguoi: string; tl: string | null; ten: string | null; phong: string; sua: boolean; phu_trach: string | null; cua_toi: boolean; luc: Date };

export default async function Viec() {
  const n = await canNguoi();
  const t = await layT(), nn = await layNgonNgu();
  const kq = await voiPhien(n.phien, async (hoi) => {
    const giao = await hoi<{ id: string; ten: string | null; phong_id: string; nguoi_cu: string; phong: string }>("select b.*,g.ten phong from bai_cho_giao() b left join phong g on g.id=b.phong_id");
    const nguoi = new Map<string, { id: string; ten: string }[]>();
    for (const p of new Set(giao.map((g) => g.phong_id))) nguoi.set(p, await dsNguoiPhong(hoi, p));
    return {
      giao, nguoi,
      bao: await hoi<Bao>(`select b.id,b.noi_dung nd,n.ten nguoi,b.luc,d.id tl,d.ten,g.ten phong,coalesce(sua_duoc(d.id),false) sua,p.ten phu_trach,d.phu_trach_id is not distinct from toi() cua_toi
        from bao_sai b join nguoi_dung n on n.id=b.nguoi_bao left join phong g on g.id=b.phong_id left join tai_lieu d on d.id=b.tai_lieu_id left join nguoi_dung p on p.id=d.phu_trach_id
        where not b.da_xu_ly and (b.tai_lieu_id is null or d.id is not null) order by b.luc desc`),
      ...(await hoi<{ nhap: number; dang: number; xoa: number }>("select (select count(*)::int from ban_nhap) nhap,(select count(*)::int from tai_lieu where phu_trach_id=toi()) dang,(select count(*)::int from kho_luu_tru()) xoa"))[0],
    };
  });
  const quanLy = n.quanTri || n.nhanSu, coBai = !n.quanTri || n.phong.length > 0;
  const loi = kq.bao.filter((b) => b.tl), thieu = kq.bao.filter((b) => !b.tl);
  return (
    <div className="grid gap-6">
      <DauTrang ten={t("Việc của tôi")} t={t} phai={coBai && <Link href="/viec/dang" className="nut nut-chinh">{t("Đăng tài liệu")}</Link>} />
      {quanLy && (
        <div className="grid gap-3">
          {n.quanTri && <DongMo ve="/viec/bang-quan-tri" bt="bang" ten={t("Bảng quản trị")} phu={t("Xem dữ liệu về thành viên, phòng và tài liệu")} t={t} />}
          <DongMo ve="/viec/thanh-vien" bt="nhieuNguoi" ten={t("Thành viên|nhiều")} phu={n.quanTri ? t("Thêm, sửa, xóa và khôi phục thành viên") : t("Thêm, sửa và đề nghị xóa thành viên")} t={t} />
          <DongMo ve="/viec/phong" bt="phong" ten={t("Quản lý phòng")} phu={n.quanTri ? t("Thêm, sửa, xóa, khôi phục phòng và gán trưởng phòng") : t("Thêm, sửa phòng và đề nghị xóa phòng")} t={t} />
          {n.quanTri && <DongMo ve="/viec/loai" bt="nhanLoai" ten={t("Loại tài liệu")} phu={t("Thêm, đổi tên, xóa loại chưa dùng")} t={t} />}
        </div>
      )}
      {kq.giao.length > 0 && (
        <section className="grid gap-3">
          <TieuDeMuc t={t} ten={t("Cần chọn người phụ trách mới ({n})", { n: kq.giao.length })} giai={t("Người phụ trách cũ không còn dùng app. Chọn người khác trong phòng để giao lại.")} />
          <LocBang tim={false} khoa="giao" dong={kq.giao.map((g) => ({ o: (
            <article key={g.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-can-nhat px-4 py-3.5">
              <div><h3>{g.ten ?? t("Một tài liệu bạn không được xem")}</h3><p className="text-[15px]">{t("{ten} phụ trách trước đây, nay không còn ở {phong}.", { ten: g.nguoi_cu, phong: g.phong })}</p></div>
              <DoiPhuTrach id={g.id} nguoi={kq.nguoi.get(g.phong_id) ?? []} nut={t("Chọn người")} chinh />
            </article>
          ) }))} />
        </section>
      )}
      {loi.length > 0 && (
        <section className="grid gap-3">
          <TieuDeMuc t={t} ten={t("Người đọc báo lỗi ({n})", { n: loi.length })} giai={t("Đồng nghiệp báo tài liệu có chỗ sai hoặc đã cũ. Sửa xong, bấm Đã xử lý.")} />
          <LocBang tim={false} khoa="loi" dong={loi.map((b) => ({ o: <MotBao key={b.id} b={b} t={t} /> }))} />
        </section>
      )}
      {thieu.length > 0 && (
        <section className="grid gap-3">
          <TieuDeMuc t={t} ten={t("Báo thiếu tài liệu ({n})", { n: thieu.length })} giai={t("Đồng nghiệp tìm mà chưa có. Đăng tài liệu rồi bấm Đã xử lý.")} />
          <LocBang tim={false} khoa="thieu" dong={thieu.map((b) => ({ o: (
            <article key={b.id} className="the flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
              <div className="min-w-0"><h3 className="[overflow-wrap:anywhere]">{b.nd}</h3><p className="phu">{b.nguoi} · {b.phong} · {ngay(b.luc, nn)}</p></div>
              <NutViec viec={xuLyBao.bind(null, b.id)} xong={t("Đã xử lý")}>{t("Đã xử lý")}</NutViec>
            </article>
          ) }))} />
        </section>
      )}
      {coBai && (
        <section className="grid gap-3">
          <TieuDeMuc t={t} ten={t("Tài liệu của tôi")} giai={t("Bản nháp là tài liệu đang viết dở. Đã xuất bản là tài liệu mọi người đang đọc. Đã xóa là tài liệu đã gỡ, có thể đăng lại.")} />
          <DongMo ve="/viec/nhap" bt="but" ten={t("Bản nháp")} phu={t("{n} tài liệu đang viết dở, chỉ bạn thấy", { n: kq.nhap })} t={t} />
          <DongMo ve="/viec/da-dang" bt="dau" ten={t("Đã xuất bản")} phu={t("{n} tài liệu bạn đang phụ trách", { n: kq.dang })} t={t} />
          <DongMo ve="/viec/da-xoa" bt="thung" ten={t("Đã xóa")} phu={t("{n} tài liệu chưa xuất bản, chỉ bạn thấy", { n: kq.xoa })} t={t} />
        </section>
      )}
    </div>
  );
}
function MotBao({ b, t }: { b: Bao; t: T }) {
  return (
    <article className="the flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
      <div className="min-w-0"><h3>{b.ten}</h3><p className="text-[15px] [overflow-wrap:anywhere]">{b.nguoi}: {b.nd}{!b.cua_toi && ` · ${t("Phụ trách: {ten}", { ten: b.phu_trach ?? "" })}`}</p></div>
      <div className="flex flex-wrap gap-3">
        {b.sua && <Link href={`/tai-lieu/${b.tl}/sua`} className="nut nut-chinh">{t("Sửa tài liệu")}</Link>}
        <NutViec viec={xuLyBao.bind(null, b.id)} xong={t("Đã xử lý")}>{t("Đã xử lý")}</NutViec>
      </div>
    </article>
  );
}
