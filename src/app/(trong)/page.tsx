import Link from "@/thanh-phan/lien-ket";
import { voiPhien } from "@/lib/csdl";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi, DK_CAN_XAC_NHAN } from "@/lib/phien";
import { danhSach } from "@/lib/truy-van";
import { KhoiTaiLieu, NhanPhong, TieuDeMuc, Trong } from "@/thanh-phan/chung";
import { OTim } from "@/thanh-phan/o-tim";

export default async function TrangChu() {
  const n = await canNguoi();
  const t = await layT(), nn = await layNgonNgu();
  const { can, moi } = await voiPhien(n.phien, async (hoi) => ({
    can: await hoi<{ ten: string }>(`select d.ten from thong_bao b join tai_lieu d on d.id=b.tai_lieu_id where ${DK_CAN_XAC_NHAN} order by b.luc desc`),
    moi: await danhSach(hoi, {}, 9),
  }));
  return (
    <div className="grid gap-5 md:gap-6">
      <div className="grid gap-2 md:hidden">
        <p className="text-[24px] leading-tight font-bold">{t("Chào {ten}", { ten: n.ten })}</p>
        {n.phong.length > 0 && <div className="flex flex-wrap gap-2">{n.phong.map((g) => <Link key={g.id} href={`/phong/${g.id}`} className="flex min-h-11 items-center no-underline"><NhanPhong ten={g.ten} mau={g.mau} rieng={g.rieng_tu} t={t} /></Link>)}</div>}
      </div>
      <h1 className="max-md:sr-only md:text-[36px]">{t("Bạn cần tìm gì?")}</h1>
      <OTim />
      {can.length > 0 && (
        <Link href="/thong-bao" className="grid gap-0.5 rounded-xl bg-can px-5 py-4 text-muc no-underline hover:text-muc">
          <span className="text-[17px] font-bold">{can.length > 1 ? t("Bạn có {n} thông báo quan trọng", { n: can.length }) : t("Bạn có 1 thông báo quan trọng")}</span>
          <span className="text-[15px]">{can.slice(0, 3).map((c) => c.ten).join(", ")}{can.length > 3 && ` ${t("và {n} tài liệu khác", { n: can.length - 3 })}`}</span>
        </Link>
      )}
      <section className="grid gap-2">
        <TieuDeMuc t={t} ten={t("Tài liệu mới đăng")} giai={t("Tài liệu mới đăng hoặc mới cập nhật mà bạn được xem, mới nhất ở trên.")} />
        {moi.ds.length ? <div className="luoi">{moi.ds.map((d) => <KhoiTaiLieu key={d.id} d={d} t={t} nn={nn} />)}</div> : <Trong>{t("Chưa có tài liệu nào.")}</Trong>}
      </section>
      {moi.tong > 0 && <Link href="/tat-ca" className="nut nut-phu md:justify-self-start">{t("Xem tất cả tài liệu")}</Link>}
    </div>
  );
}
