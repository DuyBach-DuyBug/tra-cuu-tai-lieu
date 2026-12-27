import Link from "@/thanh-phan/lien-ket";
import { MOI_TRANG } from "@/lib/kieu";
import type { T } from "@/lib/ngon-ngu";
import type { DongTaiLieu, Loc } from "@/lib/truy-van";
import type { NgonNgu } from "@/lib/ngon-ngu";
import { KhoiTaiLieu, Trong } from "./chung";
import { LocTaiLieu } from "./loc-tai-lieu";

/** Danh sách tài liệu có tìm, lọc và chia trang. Bộ lọc nằm trong địa chỉ trang nên gửi link hay bấm quay lại đều giữ nguyên. */
export function DanhSachTaiLieu({ ds, tong, loc, goc, phong, loai, tu, t, nn }: {
  ds: DongTaiLieu[]; tong: number; loc: Loc & { trang: number }; goc: string; phong?: { id: string; ten: string }[]; loai?: { ma: string; ten: string }[]; tu?: string; t: T; nn: NgonNgu;
}) {
  const so = Math.max(1, Math.ceil(tong / MOI_TRANG)), dau = (loc.trang - 1) * MOI_TRANG;
  const link = (trang: number) => {
    const q = new URLSearchParams(Object.entries({ q: loc.q, phong: phong && loc.phong, loai: loai && loc.loai, trang: trang > 1 ? String(trang) : "" }).filter(([, v]) => v) as [string, string][]);
    return `${goc}${q.size ? `?${q}` : ""}`;
  };
  const coLoc = !!(loc.q || (phong && loc.phong) || (loai && loc.loai));
  return (
    <div className="grid gap-4">
      {(tong > 0 || coLoc) && <LocTaiLieu goc={goc} q={loc.q ?? ""} phong={phong} chonPhong={loc.phong ?? ""} loai={loai} chonLoai={loc.loai ?? ""} />}
      <p role="status" className="phu">{!tong ? "" : tong > MOI_TRANG ? t("{a} đến {b} trong {n} tài liệu, mới nhất ở trên", { a: dau + 1, b: dau + ds.length, n: tong }) : tong > 1 ? t("{n} tài liệu, mới nhất ở trên", { n: tong }) : t("1 tài liệu")}</p>
      {ds.length ? <div className="luoi">{ds.map((d) => <KhoiTaiLieu key={d.id} d={d} t={t} nn={nn} tu={tu} />)}</div>
        : coLoc ? <Trong tieuDe={t("Không tìm thấy tài liệu nào")}><p>{t("Thử ít chữ hơn, hoặc bỏ bộ lọc.")}</p><Link href={goc} className="nut nut-phu mt-3">{t("Bỏ lọc")}</Link></Trong>
        : <Trong>{t("Chưa có tài liệu nào.")}</Trong>}
      {so > 1 && (
        <nav aria-label={t("Phân trang")} className="flex flex-wrap justify-center gap-2">
          <Nut ve={loc.trang > 1 ? link(loc.trang - 1) : null}>{t("Trước")}</Nut>
          {Array.from({ length: so }, (_, i) => i + 1).filter((i) => i === 1 || i === so || Math.abs(i - loc.trang) <= 2).map((i) => <Nut key={i} ve={link(i)} dang={i === loc.trang} nhan={t("Trang {n}", { n: i })}>{i}</Nut>)}
          <Nut ve={loc.trang < so ? link(loc.trang + 1) : null}>{t("Sau")}</Nut>
        </nav>
      )}
    </div>
  );
}
function Nut({ ve, dang, nhan, children }: { ve: string | null; dang?: boolean; nhan?: string; children: React.ReactNode }) {
  if (!ve) return <span aria-disabled="true" className="nut nut-phu min-w-12 px-4 text-phu opacity-60">{children}</span>;
  return <Link href={ve} aria-label={nhan} aria-current={dang ? "page" : undefined} className={`nut min-w-12 px-4 ${dang ? "nut-chinh" : "nut-phu"}`}>{children}</Link>;
}
