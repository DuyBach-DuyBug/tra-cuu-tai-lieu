import Link from "@/thanh-phan/lien-ket";
import { voiPhien } from "@/lib/csdl";
import { mauPhong, MOI_TRANG } from "@/lib/kieu";
import { ngay, ngayGio } from "@/lib/ngay";
import type { NgonNgu, T } from "@/lib/ngon-ngu";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi, DK_CAN_XAC_NHAN, DK_DE_BIET } from "@/lib/phien";
import { docHetTin, quyetDinh } from "@/lib/thao-tac";
import { tieuDe } from "@/lib/tieu-de";
import { COT, docLoc, type DongTaiLieu, TU } from "@/lib/truy-van";
import { DauTrang, DongThongTin, Nhan, NhanBaoMat, nguoiViet, TieuDeMuc, Trong } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { NutViec } from "@/thanh-phan/nut-viec";
import { SoTrang } from "@/thanh-phan/so-trang";
import { TinBam } from "./tin";

export const generateMetadata = () => tieuDe("Thông báo");

type Tin = DongTaiLieu & { dang: Date; doi_gi: string };
type Cho = { de_nghi_id: string; viec: string; ten: string | null; nguoi_de_nghi: string; ly_do: string; luc: Date; so_thanh_vien: number; phong: string | null; truong: string | null; nhan_su: string | null };
type Biet = { id: string; loai: string; tl: string | null; ten: string | null; noi_dung: string; cau: string | null; luc: Date; phong: string | null; nguoi_xem: string | null; mo: Date | null; dang_xem: boolean; da_xem: boolean; o_kho: string | null; o_bai: string | null };

export default async function ThongBao({ searchParams }: PageProps<"/thong-bao">) {
  const n = await canNguoi();
  const t = await layT(), nn = await layNgonNgu();
  const s = await searchParams;
  const chuaDoc = s.loc === "chua";
  const { cho, can, biet, bai, tong, trang } = await voiPhien(n.phien, async (hoi) => {
    const tin = `${COT},dang_luc(d.id) dang,p.doi_gi`;
    const loc = chuaDoc ? " and not b.da_xem" : "";
    const tong = (await hoi<{ so: number }>(`select count(*)::int so from thong_bao b where ${DK_DE_BIET}`))[0].so;
    // Đọc hết tin cuối của trang này hay link cũ thì về trang cuối còn tin
    const trang = Math.min(docLoc(s).trang, Math.max(1, Math.ceil((chuaDoc ? n.chuaXem : tong) / MOI_TRANG)));
    const biet = await hoi<Biet>(
      `select b.id,b.loai,d.id tl,d.ten,b.noi_dung,cau_chu(b.cau,$1) cau,b.luc,g.ten phong,u.ten nguoi_xem,x.mo_luc mo,x.dong_luc is null and x.het_luc>now() dang_xem,b.da_xem,
         (select k.id from kho_luu_tru() k where k.id::text=b.cau->>'tl') o_kho,(select k.id from tai_lieu k where k.id::text=b.cau->>'tl') o_bai
       from thong_bao b left join tai_lieu d on d.id=b.tai_lieu_id left join phong g on g.id=b.phong_id left join phien_xem x on x.ma_truy_vet=b.ma_xem left join nguoi_dung u on u.id=x.nguoi_id
       where ${DK_DE_BIET}${loc} order by b.luc desc,b.id limit $2 offset $3`, [nn, MOI_TRANG, (trang - 1) * MOI_TRANG]);
    return {
      cho: await hoi<Cho>(`select c.*,case when c.viec='xoa_phong' then greatest(c.so_thanh_vien,(select count(*)::int from thanh_vien m join nguoi_dung n on n.id=m.nguoi_id and n.trang_thai<>'da_xoa' where m.phong_id=x.phong_id)) else c.so_thanh_vien end so_thanh_vien,a.ten truong,s.ten nhan_su from cho_toi_dong_y() c left join de_nghi_xoa_phong x on x.id=c.de_nghi_id left join nguoi_dung a on a.id=x.truong_phong_dong_y left join nguoi_dung s on s.id=x.nhan_su_dong_y order by c.luc`),
      can: await hoi<Tin>(`select ${tin} from thong_bao b join ${TU.replace("tai_lieu d", "tai_lieu d on d.id=b.tai_lieu_id")} where ${DK_CAN_XAC_NHAN} order by b.luc desc`),
      biet, tong, trang,
      bai: new Map((await hoi<Tin>(`select ${tin} from ${TU} where d.id=any($1::uuid[])`, [biet.filter((b) => b.loai === "ban_moi" || b.loai === "dang_xem").map((b) => b.tl)])).map((d) => [d.id, d])),
    };
  });
  const tab = (dang: boolean, ve: string, c: string) => <Link href={ve} replace scroll={false} aria-current={dang ? "page" : undefined} className={`nut ${dang ? "nut-chinh" : "nut-phu"}`}>{c}</Link>;
  return (
    <div className="grid gap-6">
      <DauTrang ten={t("Thông báo")} t={t} />
      {cho.length > 0 && (
        <section className="grid gap-3">
          <TieuDeMuc t={t} ten={t("Cần bạn đồng ý ({n})", { n: cho.length })} giai={t("Đề nghị xóa phòng, xóa thành viên, đặt trưởng phòng hoặc đăng lại tài liệu bạn đã xóa. Chỉ có hiệu lực khi bạn đồng ý.")} />
          <LocBang tim={false} khoa="cho" dong={cho.map((c) => ({ o: <ChoDongY key={c.de_nghi_id} c={c} t={t} nn={nn} /> }))} />
        </section>
      )}
      {can.length > 0 && (
        <section className="grid gap-3">
          <TieuDeMuc t={t} ten={t("Thông báo quan trọng ({n})", { n: can.length })} giai={t("Tài liệu bạn phải đọc. Đọc xong, bấm nút xác nhận ở cuối trang.")} />
          <LocBang tim={false} khoa="can" dong={can.map((c) => ({ o: (
            <article key={c.id} className="grid gap-1 rounded-xl bg-can p-4 text-[15px] md:px-5">
              <h3 className="text-[17px]">{c.ten}</h3>
              <p>{nguoiViet(c, t)} · {t("Đăng")} {ngay(c.dang, nn)}</p>
              {c.so > 1 && <><p>{t("Phiên bản {n}", { n: c.so })} · {t("Cập nhật")} {ngay(c.ngay, nn)}</p><p>{t("Đổi gì:")} {c.doi_gi}</p></>}
              <Link href={`/tai-lieu/${c.id}?tu=thong-bao`} className="nut nut-den mt-2 justify-self-start">{t("Mở để đọc")}</Link>
            </article>
          ) }))} />
        </section>
      )}
      <section className="grid gap-3">
        <TieuDeMuc t={t} ten={t("Thông báo để biết")} giai={t("Tài liệu mới, có thay đổi hoặc không còn hiệu lực, và việc liên quan đến bạn. Bấm vào tin thì tin thành đã đọc. Tin đã đọc vẫn được giữ để xem lại.")} />
        {tong > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label={t("Lọc thông báo")} className="flex gap-2">{tab(!chuaDoc, "/thong-bao", t("Tất cả ({n})", { n: tong }))}{tab(chuaDoc, "/thong-bao?loc=chua", t("Chưa đọc ({n})", { n: n.chuaXem }))}</nav>
            {n.chuaXem > 0 && <NutViec viec={docHetTin} xong={t("Đã đánh dấu tất cả là đã đọc")} className="nut-chu">{t("Đánh dấu tất cả đã đọc")}</NutViec>}
          </div>
        )}
        {!tong ? <Trong tieuDe={cho.length + can.length ? undefined : t("Chưa có thông báo")}>{cho.length + can.length ? t("Chưa có thông báo nào khác.") : t("Tài liệu mới và thay đổi gửi cho bạn sẽ hiện ở đây.")}</Trong>
          : !biet.length && <Trong>{chuaDoc ? t("Bạn đã đọc hết thông báo.") : t("Trang này không có thông báo nào.")}</Trong>}
        {biet.map((b) => <MotTin key={b.id} b={b} d={b.tl ? bai.get(b.tl) : undefined} t={t} nn={nn} />)}
        <SoTrang trang={trang} so={Math.ceil((chuaDoc ? n.chuaXem : tong) / MOI_TRANG)} t={t} ve={(k) => `/thong-bao${chuaDoc || k > 1 ? `?${new URLSearchParams({ ...(chuaDoc && { loc: "chua" }), ...(k > 1 && { trang: String(k) }) })}` : ""}`} />
      </section>
    </div>
  );
}

function MotTin({ b, d, t, nn }: { b: Biet; d?: Tin; t: T; nn: NgonNgu }) {
  const chung = { id: b.id, moi: !b.da_xem, dau: <span><Nhan kieu="do">{t("Chưa đọc")}</Nhan></span> };
  if (b.loai === "ban_moi" && d)
    return (
      <TinBam {...chung} ve={`/tai-lieu/${d.id}?tu=thong-bao`} vach style={{ borderLeftColor: mauPhong(d.mau) }}>
        {d.pham_vi === "bao_mat" && <span><NhanBaoMat t={t} /></span>}
        <span className="ten-tin text-[16px]">{d.ten}</span>
        <span className="grid gap-0.5 text-[14px] text-phu">
          <DongThongTin d={{ ...d, so: 1, ngay: d.dang }} t={t} nn={nn} />
          {d.so > 1 && <><span>{t("Phiên bản {n}", { n: d.so })} · {t("Cập nhật")} {ngay(d.ngay, nn)}</span><span>{t("Đổi gì:")} {d.doi_gi}</span></>}
        </span>
      </TinBam>
    );
  if (b.loai === "dang_xem" && b.nguoi_xem && b.mo)
    return (
      <TinBam {...chung} ve={`/tai-lieu/${b.tl}/nhat-ky`}>
        <span className="flex flex-wrap gap-2">{b.dang_xem && <Nhan kieu="tot">{t("Đang xem")}</Nhan>}<NhanBaoMat t={t} /></span>
        <span className="ten-tin text-[16px]">{t(b.dang_xem ? "{nguoi} đang xem {ten} của bạn" : "{nguoi} đã xem {ten} của bạn", { nguoi: b.nguoi_xem, ten: b.ten ?? "" })}</span>
        <span className="text-[14px] text-phu">{t("Mở lúc {luc}", { luc: ngayGio(b.mo, nn) })}</span>
      </TinBam>
    );
  if (b.loai === "het_hieu_luc")
    return (
      <TinBam {...chung} ve={null}>
        <span><Nhan kieu="cu">{t("Không còn hiệu lực")}</Nhan></span>
        <span className="ten-tin text-[16px]">{b.noi_dung}</span>
        <span className="text-[14px] text-phu">{t("Tài liệu đã được gỡ, không còn tìm thấy trong app.")} {ngayGio(b.luc, nn)}</span>
      </TinBam>
    );
  const cau: Record<string, string> = {
    bao_sai: t("Có người báo lỗi tài liệu {ten}", { ten: b.ten ?? "" }), bao_thieu: t("Có người báo thiếu tài liệu ở {phong}", { phong: b.phong ?? "" }), phu_trach: t("Bạn là người phụ trách mới của {ten}", { ten: b.ten ?? "" }),
  };
  // Tài liệu bị xóa hoặc vừa được trả lời đề nghị: mở đúng tài liệu đó, đang nằm trong mục Đã xóa hay đã đăng lại
  const cuaBai = b.o_kho ? `/kho/${b.o_kho}` : b.o_bai ? `/tai-lieu/${b.o_bai}?tu=thong-bao` : "/viec/da-xoa";
  const ve = b.loai === "phu_trach" && b.tl ? `/tai-lieu/${b.tl}?tu=thong-bao` : ["bao_sai", "bao_thieu", "giao_lai"].includes(b.loai) ? "/viec" : b.loai === "xoa_bai" || b.loai === "dang_lai" ? cuaBai : b.loai === "ho_so_sai" ? "/viec/thanh-vien" : null;
  return (
    <TinBam {...chung} ve={ve}>
      <span className="ten-tin text-[16px]">{cau[b.loai] ?? b.cau}</span>
      <span className="text-[14px] text-phu [overflow-wrap:anywhere]">{b.noi_dung && cau[b.loai] && `“${b.noi_dung}” · `}{ngayGio(b.luc, nn)}</span>
    </TinBam>
  );
}

function ChoDongY({ c, t, nn }: { c: Cho; t: T; nn: NgonNgu }) {
  const ten = c.ten ?? "";
  const con = c.truong ? t("{ten} (trưởng phòng) đã đồng ý. Bạn đồng ý thì phòng bị xóa ngay.", { ten: c.truong }) : c.nhan_su ? t("{ten} (nhân sự) đã đồng ý. Bạn đồng ý thì phòng bị xóa ngay.", { ten: c.nhan_su }) : t("Còn cần: bạn và một bên nữa, gồm trưởng phòng này và trưởng phòng nhân sự.");
  const v = {
    xoa_phong: { hoi: t("Xóa phòng {ten}?", { ten }), y: t("Mọi tài liệu của phòng sẽ bị ẩn, {n} thành viên rời phòng. Quản trị viên khôi phục được.", { n: c.so_thanh_vien }), dam: con, nut: t("Đồng ý xóa"), xoa: true },
    xoa_thanh_vien: { hoi: t("Xóa thành viên {ten}?", { ten }), y: t("Người này mất quyền vào app ngay, tên vẫn còn trong lịch sử. Tài liệu đang phụ trách chuyển về trưởng phòng. Quản trị viên khôi phục được."), dam: t("Bạn đồng ý thì người này bị xóa ngay."), nut: t("Đồng ý xóa"), xoa: true },
    dat_truong_phong: { hoi: t("Đặt {ten} làm trưởng phòng?", { ten }), y: t("Phòng: {phong}. Trong lúc chờ, người này là thành viên của phòng.", { phong: c.phong ?? "" }), dam: "", nut: t("Đồng ý"), xoa: false },
    dang_lai: { hoi: c.ten ? t("Đăng lại tài liệu {ten}?", { ten }) : t("Đăng lại một tài liệu bạn không được xem?"), y: "", dam: t("Bạn đồng ý thì tài liệu hiện lại như trước khi xóa."), nut: t("Đồng ý đăng lại"), xoa: false },
  }[c.viec];
  if (!v) return null;
  return (
    <article className="grid gap-1.5 rounded-xl bg-can-nhat p-4 text-[15px] md:px-5">
      <h3 className="text-[17px]">{v.hoi}</h3>
      <p>{t("{ten} đề nghị ngày {ngay}.", { ten: c.nguoi_de_nghi, ngay: ngay(c.luc, nn) })}</p>
      {c.ly_do && <p className="[overflow-wrap:anywhere]">{c.viec === "dang_lai" ? t("Lý do xóa: {ly_do}", { ly_do: c.ly_do }) : t("Lý do: {ly_do}", { ly_do: c.ly_do })}</p>}
      {v.y && <p>{v.y}</p>}
      {v.dam && <p className="font-semibold">{v.dam}</p>}
      <div className="mt-2 flex flex-wrap justify-between gap-3">
        <NutViec viec={quyetDinh.bind(null, c.viec, c.de_nghi_id, true)} xong={t("Đã đồng ý")} className={`nut ${v.xoa ? "nut-xoa" : "nut-chinh"}`}>{v.nut}</NutViec>
        <NutViec viec={quyetDinh.bind(null, c.viec, c.de_nghi_id, false)} xong={t("Đã từ chối")}>{t("Từ chối")}</NutViec>
      </div>
    </article>
  );
}
