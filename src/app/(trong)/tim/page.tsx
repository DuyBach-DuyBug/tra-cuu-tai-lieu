import { redirect } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { COT, docLoc, type DongTaiLieu, dsLoai, dsPhong, TU } from "@/lib/truy-van";
import { KhoiTaiLieu, ThanhLui } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { OTim } from "@/thanh-phan/o-tim";
import { BaoThieu, GhiTuKhongCo } from "./bao-thieu";

export const generateMetadata = () => tieuDe("Tìm kiếm");

export default async function Tim({ searchParams }: PageProps<"/tim">) {
  const n = await canNguoi();
  const { q, phong, loai } = docLoc(await searchParams);
  if (!q) redirect("/");
  const t = await layT(), nn = await layNgonNgu();
  const kq = await voiPhien(n.phien, async (hoi) => ({
    phong: await dsPhong(hoi),
    loai: await dsLoai(hoi),
    ds: await hoi<DongTaiLieu>(`select ${COT} from ${TU} join tim($1,$2,$3) x on x.tai_lieu_id=d.id order by x.diem desc,length(d.ten),d.ten`, [q, phong || null, loai || null]),
    dn: (await hoi<{ d: string[] }>("select dong_nghia($1) d", [q]))[0].d,
  }));
  return (
    <div className="grid gap-5">
      <ThanhLui ve="/" veTen={t("Trang chủ")} ten={t("Tìm kiếm")} t={t} />
      <h1 className="max-md:sr-only">{t("Bạn cần tìm gì?")}</h1>
      <OTim q={q} loc={{ phong: kq.phong, loai: kq.loai, chonPhong: phong, chonLoai: loai }} />
      {kq.ds.length > 0 ? (
        <>
          <p role="status" className="phu">
            {kq.ds.length > 1 ? t("{n} kết quả", { n: kq.ds.length }) : t("1 kết quả")}{kq.dn.length > 0 && `, ${t("tính cả {tu}", { tu: kq.dn.map((x) => `“${x}”`).join(", ") })}`}
          </p>
          <LocBang tim={false} lop="luoi" dong={kq.ds.map((d) => ({ o: <KhoiTaiLieu key={d.id} d={d} t={t} nn={nn} /> }))} />
        </>
      ) : (
        <section className="the grid gap-3 p-5" role="status">
          <h2>{t("Chưa tìm thấy tài liệu phù hợp")}</h2>
          <p className="phu">{phong || loai ? t("Thử ít chữ hơn, hoặc bỏ lọc phòng và loại.") : t("Bạn thử từ khác, hoặc báo để người phụ trách bổ sung.")}</p>
          {!phong && !loai && <GhiTuKhongCo key={q} tu={q} />}
          <BaoThieu phong={kq.phong} tu={q} mac={n.phong[0]?.id ?? ""} />
        </section>
      )}
    </div>
  );
}
