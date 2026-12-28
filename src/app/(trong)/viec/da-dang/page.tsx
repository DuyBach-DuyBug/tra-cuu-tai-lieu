import Link from "@/thanh-phan/lien-ket";
import { voiPhien } from "@/lib/csdl";
import { mauPhong, TEN_PHAM_VI } from "@/lib/kieu";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { COT, type DongTaiLieu, TU } from "@/lib/truy-van";
import { BieuTuong, type TenBieuTuong } from "@/thanh-phan/bieu-tuong";
import { DauTrang, DongThongTin, Nhan, NhanBaoMat } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";

export const generateMetadata = () => tieuDe("Đã xuất bản");

export default async function DaDang() {
  const n = await canNguoi();
  const t = await layT(), nn = await layNgonNgu();
  const ds = await voiPhien(n.phien, (hoi) => hoi<DongTaiLieu & { tu_khoa: string; mo_ta: string; cho: boolean; xem: number }>(
    `select ${COT},d.tu_khoa,d.mo_ta,exists(select 1 from sua_doi s where s.tai_lieu_id=d.id) cho,so_nguoi_xem(d.id) xem from ${TU} where d.phu_trach_id=toi() order by p.luc desc`));
  const coBai = !n.quanTri || n.phong.length > 0;   // như trang Việc của tôi: quản trị viên không ở phòng nào thì không đăng được
  const nut = (d: DongTaiLieu, ve: string, nhan: string, bt: TenBieuTuong) => (
    <td className="max-md:hidden"><Link href={`/tai-lieu/${d.id}/${ve}`} title={nhan} aria-label={`${nhan}: ${d.ten}`} className="flex size-11 items-center justify-center rounded-lg border border-vien bg-white text-nhan hover:bg-nhat"><BieuTuong ten={bt} co={18} /></Link></td>
  );
  return (
    <div className="grid gap-5">
      <DauTrang ten={t("Đã xuất bản")} phu={t("Tài liệu bạn đang phụ trách. Bạn giữ cho nội dung luôn đúng.")} t={t} phai={coBai && <Link href="/viec/dang" className="nut nut-chinh">{t("Đăng tài liệu")}</Link>} />
      <LocBang nhan={t("Tìm trong Đã xuất bản")} goiY={t("Tên tài liệu hoặc từ khóa")} hep rong={t("Bạn chưa phụ trách tài liệu nào.")}
        dau={<thead><tr>{[t("Tên"), t("Trạng thái"), t("Mức xem"), t("Đã xem"), t("Sửa tài liệu"), t("Lịch sử"), t("Người xem"), t("Theo dõi")].map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>}
        dong={ds.map((d) => ({
          chu: `${d.ten} ${d.tu_khoa} ${d.mo_ta}`,
          o: (
            <tr key={d.id} className="max-md:border-l-8" style={{ borderLeftColor: mauPhong(d.mau) }}>
              <th scope="row"><Link href={`/tai-lieu/${d.id}?tu=viec`} className="max-md:text-muc max-md:no-underline">{d.ten}</Link></th>
              <td className="md:hidden"><span className="grid gap-0.5 text-[14px] text-phu"><DongThongTin d={d} t={t} nn={nn} /><span>{t("{n} người đã xem", { n: d.xem })}</span></span></td>
              <td>{d.cho ? <Nhan kieu="cho">{t("Có thay đổi chưa xuất bản")}</Nhan> : <Nhan kieu="tot">{t("Đã xuất bản")}</Nhan>}</td>
              <td className="max-md:hidden">{d.pham_vi === "bao_mat" ? <NhanBaoMat t={t} /> : <Nhan kieu="cu">{t(TEN_PHAM_VI[d.pham_vi])}</Nhan>}</td>
              <td className="max-md:hidden">{d.xem}</td>
              {nut(d, "sua", t("Sửa tài liệu"), "but")}{nut(d, "lich-su", t("Lịch sử phiên bản"), "dongHo")}{nut(d, "nguoi-xem", t("Người xem"), "mat")}
              {d.pham_vi === "bao_mat" ? nut(d, "nhat-ky", t("Nhật ký mở"), "theoDoi") : nut(d, "theo-doi", t("Theo dõi xác nhận"), "theoDoi")}
              <td className="md:hidden"><span className="mt-2 flex flex-wrap justify-between gap-3 border-t border-vien pt-3"><Link href={`/tai-lieu/${d.id}/sua`} className="nut nut-chinh">{d.cho ? t("Sửa tiếp") : t("Sửa tài liệu")}</Link><Link href={`/tai-lieu/${d.id}/xoa`} className="nut nut-xoa-vien">{t("Xóa tài liệu")}</Link></span></td>
            </tr>
          ),
        }))} />
    </div>
  );
}
