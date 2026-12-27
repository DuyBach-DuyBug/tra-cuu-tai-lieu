import Link from "@/thanh-phan/lien-ket";
import { voiPhien } from "@/lib/csdl";
import { mauPhong, TEN_VAI_TRO } from "@/lib/kieu";
import { layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { dsPhong } from "@/lib/truy-van";
import { DauTrang, Nhan, Trong } from "@/thanh-phan/chung";
import { BieuTuong } from "@/thanh-phan/bieu-tuong";
import { LocBang } from "@/thanh-phan/loc-bang";

export const generateMetadata = () => tieuDe("Phòng");

export default async function Phong() {
  const n = await canNguoi();
  const t = await layT();
  const { ds, chua } = await voiPhien(n.phien, async (hoi) => ({
    ds: await dsPhong(hoi, n.quanTri ? undefined : "g.xoa_luc is null and vai_tro_cua_toi(g.id) is not null"),
    chua: new Map((await hoi<{ phong_id: string; so: number }>("select phong_id,so::int so from dem_chua_doc()")).map((x) => [x.phong_id, x.so])),
  }));
  return (
    <div className="grid gap-5">
      <DauTrang ten={t("Phòng")} phu={n.quanTri ? t("Mọi phòng trong tổ chức. Thêm, sửa, xóa phòng ở Việc của tôi.") : t("Các phòng bạn đang tham gia.")} t={t} />
      {!ds.length && <Trong>{t("Bạn chưa ở phòng nào. Hỏi Phòng Nhân sự để được thêm vào phòng.")}</Trong>}
      <LocBang tim={false} lop="grid gap-4 md:grid-cols-2 md:gap-5" dong={ds.map((g) => {
          const vai = n.phong.find((x) => x.id === g.id)?.vai_tro, so = chua.get(g.id);
          return { o: (
            <Link key={g.id} href={`/phong/${g.id}`} className="the grid content-start overflow-hidden text-muc no-underline hover:text-muc">
              <span className="flex min-h-[52px] flex-wrap items-center justify-between gap-2 px-4 py-2" style={{ background: mauPhong(g.mau) }}>
                <span className="text-[17px] font-semibold">{g.ten}</span>
                {so ? <Nhan kieu="do">{so > 1 ? t("Chưa đọc {n} tài liệu", { n: so }) : t("Chưa đọc 1 tài liệu")}</Nhan> : g.rieng_tu && <Nhan kieu="cu"><BieuTuong ten="khoa" co={14} />{t("Riêng tư")}</Nhan>}
              </span>
              <span className="grid gap-1 px-4 py-3">
                <span>{g.gioi_thieu}</span>
                <span className="phu">{t("Trưởng phòng")}: {g.truong.join(", ") || t("chưa có")}</span>
                <span className="phu">{t("{a} thành viên · {b} tài liệu", { a: g.so_nguoi, b: g.so_tai_lieu })}</span>
                {vai && <span className="phu">{t("Bạn là {vai}", { vai: t(TEN_VAI_TRO[vai]).toLowerCase() })}</span>}
              </span>
            </Link>
          ) };
        })} />
    </div>
  );
}
