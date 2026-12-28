import Link from "@/thanh-phan/lien-ket";
import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { dungMa, mauPhong, MOI_TRANG } from "@/lib/kieu";
import { tenLoai } from "@/lib/ngon-ngu";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi, DK_CAN_XAC_NHAN } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { danhSach, docLoc, dsLoai, dsPhong } from "@/lib/truy-van";
import { BieuTuong } from "@/thanh-phan/bieu-tuong";
import { Nhan, ThanhLui, TieuDeMuc } from "@/thanh-phan/chung";
import { TenTrang } from "@/thanh-phan/duong-ve";
import { LocBang } from "@/thanh-phan/loc-bang";
import { DanhSachTaiLieu } from "@/thanh-phan/phan-trang";

export const generateMetadata = () => tieuDe("Phòng");

export default async function TrangPhong({ params, searchParams }: PageProps<"/phong/[id]">) {
  const n = await canNguoi();
  const { id } = await params;
  if (!dungMa(id)) notFound();
  const loc = { ...docLoc(await searchParams), phong: id };
  const t = await layT(), nn = await layNgonNgu();
  const kq = await voiPhien(n.phien, async (hoi) => {
    const [g] = await dsPhong(hoi, "g.id=$1 and g.xoa_luc is null", [id]);
    if (!g) return null;
    return {
      g, loai: await dsLoai(hoi), ...(await danhSach(hoi, loc, MOI_TRANG)),
      quanLy: (await hoi<{ q: boolean }>("select quan_ly_phong($1) q", [id]))[0].q,
      can: await hoi<{ id: string; ten: string }>(`select d.id,d.ten from thong_bao b join tai_lieu d on d.id=b.tai_lieu_id where ${DK_CAN_XAC_NHAN}
        and (d.id in (select h.tai_lieu_id from tai_lieu_theo_phong($1) h) or exists(select 1 from doc_truoc x where x.phong_id=$1 and x.tai_lieu_id=d.id)) order by b.luc desc`, [id]),
      truoc: await hoi<{ id: string; ten: string; da_doc: boolean }>(
        `select d.id,d.ten,exists(select 1 from luot_xem v where v.tai_lieu_id=d.id and v.nguoi_id=toi()) da_doc from doc_truoc x join tai_lieu d on d.id=x.tai_lieu_id where x.phong_id=$1 order by x.thu_tu`, [id]),
      dem: await hoi<{ ma: string; ten: string; so: number }>("select l.ma,l.ten,count(*)::int so from tai_lieu d join loai_tai_lieu l on l.ma=d.loai where d.id in (select h.tai_lieu_id from tai_lieu_theo_phong($1) h) group by 1,2 order by so desc,l.ten", [id]),
    };
  });
  if (!kq) notFound();
  const { g, can, truoc, dem } = kq;
  return (
    <div className="grid gap-5">
      <TenTrang duong={`/phong/${id}`} ten={g.ten} />
      <ThanhLui ten={t("Phòng")} day={g.ten} />
      <div className="grid gap-1 md:-mt-3 md:rounded-xl md:bg-(--mau) md:px-6 md:py-5" style={{ "--mau": mauPhong(g.mau) } as React.CSSProperties}>
        <div className="flex flex-wrap items-center gap-3 max-md:mb-1 max-md:rounded-xl max-md:bg-(--mau) max-md:p-4">
          <h1 className="max-md:text-[22px]">{g.ten}</h1>
          {g.rieng_tu && <Nhan kieu="cu"><BieuTuong ten="khoa" co={14} />{t("Riêng tư")}</Nhan>}
        </div>
        {(g.la_chung || g.gioi_thieu) && <p>{g.la_chung ? t("Tài liệu dành cho mọi thành viên.") : g.gioi_thieu}</p>}
        <p className="text-[15px] max-md:text-phu">{!g.la_chung && `${t("Trưởng phòng")}: ${g.truong.join(", ") || t("chưa có")} · `}{t("{a} thành viên · {b} tài liệu", { a: g.so_nguoi, b: g.so_tai_lieu })}</p>
      </div>
      {kq.quanLy && !g.la_chung && (
        <div className="flex flex-wrap gap-3">
          <Link href={`/phong/${id}/sua`} className="nut nut-phu">{t("Sửa giới thiệu và Đọc trước")}</Link>
          <Link href={`/phong/${id}/thanh-vien`} className="nut nut-phu">{t("Thành viên|nhiều")}</Link>
        </div>
      )}
      {can.map((c) => (
        <Link key={c.id} href={`/tai-lieu/${c.id}?tu=thong-bao`} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-can px-5 py-3.5 text-muc no-underline hover:text-muc">
          <Nhan kieu="do">{t("Quan trọng, chưa đọc")}</Nhan><span className="font-semibold">{c.ten}</span>
        </Link>
      ))}
      {truoc.length > 0 && (
        <section className="grid gap-2">
          <TieuDeMuc t={t} ten={t("Đọc trước ({a}/{b} đã đọc)", { a: truoc.filter((x) => x.da_doc).length, b: truoc.length })} giai={t("Tài liệu trưởng phòng chọn sẵn cho người mới, đọc theo thứ tự từ trên xuống.")} />
          <LocBang tim={false} ol khoa="doc" lop="the divide-y divide-vien overflow-hidden" dong={truoc.map((m, i) => ({ o: (
              <li key={m.id}>
                <Link href={`/tai-lieu/${m.id}?tu=phong`} className="flex min-h-[60px] items-center gap-4 px-4 py-2.5 text-muc no-underline hover:bg-nen hover:text-muc">
                  <span className="w-4 text-[20px] font-bold text-nhan">{i + 1}</span>
                  <span className="min-w-0 flex-1 font-medium">{m.ten}</span>
                  <span className={`flex items-center gap-1 text-[14px] whitespace-nowrap ${m.da_doc ? "font-semibold text-nhan" : "text-phu"}`}>{m.da_doc ? <><BieuTuong ten="dau" co={16} />{t("Đã đọc")}</> : t("Chưa đọc")}</span>
                </Link>
              </li>
            ) }))} />
        </section>
      )}
      <section className="grid gap-2">
        <TieuDeMuc t={t} ten={t("Tất cả tài liệu ({n})", { n: g.so_tai_lieu })} giai={t("Tài liệu của phòng này mà bạn được xem.")} />
        <div className="grid gap-2 md:hidden">
          {dem.map((l) => (
            <Link key={l.ma} href={`/phong/${id}/loai/${l.ma}`} className="the flex min-h-[52px] items-center justify-between px-4 font-semibold text-muc no-underline"><span>{tenLoai(t, l.ten)}</span><span>{l.so}</span></Link>
          ))}
          {!dem.length && <p className="phu">{t("Chưa có tài liệu nào.")}</p>}
        </div>
        <div className="hidden md:block"><DanhSachTaiLieu ds={kq.ds} tong={kq.tong} loai={kq.loai} loc={{ ...loc, trang: kq.trang }} goc={`/phong/${id}`} tu="phong" t={t} nn={nn} /></div>
      </section>
    </div>
  );
}
