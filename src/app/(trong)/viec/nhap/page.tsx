import Link from "@/thanh-phan/lien-ket";
import { voiPhien } from "@/lib/csdl";
import { ngayGio } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { xoaNhap } from "@/lib/thao-tac";
import { tieuDe } from "@/lib/tieu-de";
import { DauTrang } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { NutXacNhan } from "@/thanh-phan/nut-viec";

export const generateMetadata = () => tieuDe("Bản nháp");

export default async function Nhap() {
  const n = await canNguoi();
  const t = await layT(), nn = await layNgonNgu();
  const ds = await voiPhien(n.phien, (hoi) => hoi<{ id: string; ten: string; luc: Date }>("select id,ten,luc from ban_nhap order by luc desc"));
  return (
    <div className="grid gap-5">
      <DauTrang ve="/viec" veTen={t("Việc của tôi")} ten={t("Bản nháp")} phu={t("Tài liệu bạn đang viết dở. Chỉ bạn thấy.")} t={t} />
      <LocBang nhan={t("Tìm trong Bản nháp")} goiY={t("Tên tài liệu")} hep rong={t("Chưa có bản nháp nào.")} dong={ds.map((b) => ({
        chu: b.ten,
        o: (
          <article key={b.id} className="the flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <div className="min-w-0"><h2 className="text-[16px] md:text-[16px]">{b.ten || t("Chưa có tên")}</h2><p className="phu">{t("Lưu lúc {luc}", { luc: ngayGio(b.luc, nn) })}</p></div>
            <div className="flex gap-3">
              <Link href={`/viec/dang?nhap=${b.id}`} className="nut nut-chinh">{t("Viết tiếp")}</Link>
              <NutXacNhan nut={t("Xóa")} className="nut nut-xoa-vien" xoa tieuDe={t("Xóa bản nháp?")} noiDung={<p>{t("Bản nháp {ten} sẽ mất hẳn, không lấy lại được.", { ten: b.ten })}</p>} dongY={t("Xóa bản nháp")} viec={xoaNhap.bind(null, b.id)} xong={t("Đã xóa bản nháp")} />
            </div>
          </article>
        ),
      }))} />
    </div>
  );
}
