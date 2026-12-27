import Link from "@/thanh-phan/lien-ket";
import { voiPhien } from "@/lib/csdl";
import { mauPhong } from "@/lib/kieu";
import { ngay, ngayGio } from "@/lib/ngay";
import type { NgonNgu, T } from "@/lib/ngon-ngu";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi, DK_CAN_XAC_NHAN, DK_DE_BIET } from "@/lib/phien";
import { quyetDinh } from "@/lib/thao-tac";
import { tieuDe } from "@/lib/tieu-de";
import { COT, type DongTaiLieu, TU } from "@/lib/truy-van";
import { DauTrang, DongThongTin, Nhan, NhanBaoMat, nguoiViet, TieuDeMuc, Trong } from "@/thanh-phan/chung";
import { NutViec } from "@/thanh-phan/nut-viec";
import { DaXem } from "./da-xem";

export const generateMetadata = () => tieuDe("Thông báo");

type Tin = DongTaiLieu & { dang: Date; doi_gi: string };
type Cho = { de_nghi_id: string; viec: string; ten: string | null; nguoi_de_nghi: string; ly_do: string; luc: Date; so_thanh_vien: number; phong: string | null; truong: string | null; nhan_su: string | null };
type Biet = { id: string; loai: string; tl: string | null; ten: string | null; noi_dung: string; cau: string | null; luc: Date; phong: string | null; nguoi_xem: string | null; mo: Date | null; dang_xem: boolean };

export default async function ThongBao() {
  const n = await canNguoi();
  const t = await layT(), nn = await layNgonNgu();
  const { cho, can, biet, bai } = await voiPhien(n.phien, async (hoi) => {
    const tin = `${COT},dang_luc(d.id) dang,p.doi_gi`;
    const biet = await hoi<Biet>(
      `select b.id,b.loai,d.id tl,d.ten,b.noi_dung,cau_chu(b.cau,$1) cau,b.luc,g.ten phong,u.ten nguoi_xem,x.mo_luc mo,x.dong_luc is null and x.het_luc>now() dang_xem
       from thong_bao b left join tai_lieu d on d.id=b.tai_lieu_id left join phong g on g.id=b.phong_id left join phien_xem x on x.ma_truy_vet=b.ma_xem left join nguoi_dung u on u.id=x.nguoi_id
       where ${DK_DE_BIET} order by b.luc desc limit 50`, [nn]);
    return {
      cho: await hoi<Cho>(`select c.*,a.ten truong,s.ten nhan_su from cho_toi_dong_y() c left join de_nghi_xoa_phong x on x.id=c.de_nghi_id left join nguoi_dung a on a.id=x.truong_phong_dong_y left join nguoi_dung s on s.id=x.nhan_su_dong_y order by c.luc`),
      can: await hoi<Tin>(`select ${tin} from thong_bao b join ${TU.replace("tai_lieu d", "tai_lieu d on d.id=b.tai_lieu_id")} where ${DK_CAN_XAC_NHAN} order by b.luc desc`),
      biet,
      bai: new Map((await hoi<Tin>(`select ${tin} from ${TU} where d.id=any($1::uuid[])`, [biet.filter((b) => b.loai === "ban_moi" || b.loai === "dang_xem").map((b) => b.tl)])).map((d) => [d.id, d])),
    };
  });
  return (
    <div className="grid max-w-[780px] gap-6">
      <DauTrang ten={t("Thông báo")} t={t} />
      {n.chuaXem > 0 && <DaXem />}
      {cho.length > 0 && (
        <section className="grid gap-3">
          <TieuDeMuc t={t} ten={t("Cần bạn đồng ý ({n})", { n: cho.length })} giai={t("Đề nghị xóa phòng, xóa thành viên, đặt trưởng phòng hoặc đăng lại tài liệu bạn đã xóa. Chỉ có hiệu lực khi bạn đồng ý.")} />
          {cho.map((c) => <ChoDongY key={c.de_nghi_id} c={c} t={t} nn={nn} />)}
        </section>
      )}
      {can.length > 0 && (
        <section className="grid gap-3">
          <TieuDeMuc t={t} ten={t("Thông báo quan trọng ({n})", { n: can.length })} giai={t("Tài liệu bạn phải đọc. Đọc xong, bấm nút xác nhận ở cuối trang.")} />
          {can.map((c) => (
            <article key={c.id} className="grid gap-1 rounded-xl bg-can p-4 text-[15px] md:px-5">
              <h3 className="text-[17px]">{c.ten}</h3>
              <p>{nguoiViet(c)} · {t("Đăng")} {ngay(c.dang, nn)}</p>
              {c.so > 1 && <><p>{t("Phiên bản {n}", { n: c.so })} · {t("Cập nhật")} {ngay(c.ngay, nn)}</p><p>{t("Đổi gì:")} {c.doi_gi}</p></>}
              <Link href={`/tai-lieu/${c.id}?tu=thong-bao`} className="nut nut-den mt-2 justify-self-start">{t("Mở để đọc")}</Link>
            </article>
          ))}
        </section>
      )}
      <section className="grid gap-3">
        <TieuDeMuc t={t} ten={t("Thông báo")} giai={t("Tin để bạn biết: tài liệu mới, có thay đổi hoặc không còn hiệu lực. Bạn không cần xác nhận.")} />
        {!biet.length && <Trong tieuDe={cho.length + can.length ? undefined : t("Chưa có thông báo")}>{cho.length + can.length ? t("Chưa có thông báo nào khác.") : t("Tài liệu mới và thay đổi gửi cho bạn sẽ hiện ở đây.")}</Trong>}
        {biet.map((b) => <MotTin key={b.id} b={b} d={b.tl ? bai.get(b.tl) : undefined} t={t} nn={nn} />)}
      </section>
    </div>
  );
}

function MotTin({ b, d, t, nn }: { b: Biet; d?: Tin; t: T; nn: NgonNgu }) {
  const khoi = "khoi grid gap-1 rounded-[10px] border border-vien bg-white px-4 py-3.5 text-[15px] text-muc no-underline hover:text-muc";
  if (b.loai === "ban_moi" && d)
    return (
      <Link href={`/tai-lieu/${d.id}?tu=thong-bao`} className={`${khoi} border-l-8`} style={{ borderLeftColor: mauPhong(d.mau) }}>
        {d.pham_vi === "bao_mat" && <span><NhanBaoMat t={t} /></span>}
        <span className="text-[16px] font-semibold">{d.ten}</span>
        <span className="grid gap-0.5 text-[14px] text-phu">
          <DongThongTin d={{ ...d, so: 1, ngay: d.dang }} t={t} nn={nn} />
          {d.so > 1 && <><span>{t("Phiên bản {n}", { n: d.so })} · {t("Cập nhật")} {ngay(d.ngay, nn)}</span><span>{t("Đổi gì:")} {d.doi_gi}</span></>}
        </span>
      </Link>
    );
  if (b.loai === "dang_xem" && b.nguoi_xem && b.mo)
    return (
      <Link href={`/tai-lieu/${b.tl}/nhat-ky`} className={khoi}>
        <span className="flex flex-wrap gap-2">{b.dang_xem && <Nhan kieu="tot">{t("Đang xem")}</Nhan>}<NhanBaoMat t={t} /></span>
        <span className="text-[16px] font-semibold">{t(b.dang_xem ? "{nguoi} đang xem {ten} của bạn" : "{nguoi} đã xem {ten} của bạn", { nguoi: b.nguoi_xem, ten: b.ten ?? "" })}</span>
        <span className="text-[14px] text-phu">{t("Mở lúc {luc}", { luc: ngayGio(b.mo, nn) })}</span>
      </Link>
    );
  if (b.loai === "het_hieu_luc")
    return (
      <div className={khoi}>
        <span><Nhan kieu="cu">{t("Không còn hiệu lực")}</Nhan></span>
        <span className="text-[16px] font-semibold">{b.noi_dung}</span>
        <span className="text-[14px] text-phu">{t("Tài liệu đã được gỡ, không còn tìm thấy trong app.")} {ngayGio(b.luc, nn)}</span>
      </div>
    );
  const cau: Record<string, string> = {
    bao_sai: t("Có người báo lỗi tài liệu {ten}", { ten: b.ten ?? "" }), bao_thieu: t("Có người báo thiếu tài liệu ở {phong}", { phong: b.phong ?? "" }), phu_trach: t("Bạn là người phụ trách mới của {ten}", { ten: b.ten ?? "" }),
  };
  const ve = b.loai === "phu_trach" && b.tl ? `/tai-lieu/${b.tl}?tu=thong-bao` : ["bao_sai", "bao_thieu", "giao_lai"].includes(b.loai) ? "/viec" : b.loai === "xoa_bai" ? "/viec/da-xoa" : b.loai === "ho_so_sai" ? "/viec/thanh-vien" : null;
  const than = (
    <>
      <span className="text-[16px] font-semibold">{cau[b.loai] ?? b.cau}</span>
      <span className="text-[14px] text-phu [overflow-wrap:anywhere]">{b.noi_dung && cau[b.loai] && `“${b.noi_dung}” · `}{ngayGio(b.luc, nn)}</span>
    </>
  );
  return ve ? <Link href={ve} className={khoi}>{than}</Link> : <div className={khoi}>{than}</div>;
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
