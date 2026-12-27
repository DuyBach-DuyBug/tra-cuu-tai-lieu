import Link from "@/thanh-phan/lien-ket";
import { MOI_TRANG } from "@/lib/kieu";
import type { T } from "@/lib/ngon-ngu";
import type { DongTaiLieu, Loc } from "@/lib/truy-van";
import type { NgonNgu } from "@/lib/ngon-ngu";
import { KhoiTaiLieu, Trong } from "./chung";
import { LocTaiLieu } from "./loc-tai-lieu";
import { SoTrang } from "./so-trang";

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
      <SoTrang trang={loc.trang} so={so} ve={link} t={t} />
    </div>
  );
}
