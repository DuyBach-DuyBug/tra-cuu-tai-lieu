import Link from "@/thanh-phan/lien-ket";
import { voiPhien } from "@/lib/csdl";
import { TEN_PHAM_VI } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { DauTrang } from "@/thanh-phan/chung";
import { type Kho, NutKho, TrangThaiKho } from "@/thanh-phan/kho";
import { LocBang } from "@/thanh-phan/loc-bang";

export const generateMetadata = () => tieuDe("Đã xóa");

export default async function DaXoa() {
  const n = await canNguoi();
  const t = await layT(), nn = await layNgonNgu();
  const ds = await voiPhien(n.phien, (hoi) => hoi<Kho>("select * from kho_luu_tru()"));
  return (
    <div className="grid gap-5">
      <DauTrang ve="/viec" veTen={t("Việc của tôi")} ten={t("Đã xóa")} phu={t("Tài liệu của bạn đã bị xóa. Chỉ bạn thấy.")} t={t} />
      <LocBang nhan={t("Tìm trong Đã xóa")} goiY={t("Tên tài liệu")} hep rong={t("Chưa có tài liệu nào bị xóa.")}
        dau={<thead><tr>{[t("Tên tài liệu"), t("Trạng thái"), t("Mức xem"), t("Ngày xóa"), t("Lý do")].map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col"><span className="sr-only">{t("Việc làm được")}</span></th></tr></thead>}
        dong={ds.map((k) => ({
          chu: k.ten,
          o: (
            <tr key={k.id}>
              <th scope="row"><Link href={`/kho/${k.id}`} className="text-muc">{k.ten}</Link></th>
              <td className="md:min-w-[220px] max-md:my-1.5"><TrangThaiKho k={k} t={t} /></td>
              <td data-ten={t("Mức xem")}>{t(TEN_PHAM_VI[k.pham_vi])}</td>
              <td data-ten={t("Ngày xóa")}>{ngay(k.xoa_luc, nn)}</td>
              <td data-ten={t("Lý do")}>{k.ly_do || t("Không ghi")}</td>
              <td><span className="flex flex-wrap items-center gap-x-4 gap-y-2"><Link href={`/kho/${k.id}`} className="nut-chu">{t("Xem")}</Link><NutKho k={k} t={t} chu /></span></td>
            </tr>
          ),
        }))} />
      <p className="phu">{t("Tài liệu bạn tự xóa thì đăng lại được ngay. Tài liệu do người khác xóa thì người đó phải xác nhận. Đăng lại thì tài liệu giữ nguyên mức xem, người xem và các phiên bản. Tài liệu Bảo mật cao phải đăng lại rồi mới mở được.")}</p>
    </div>
  );
}
