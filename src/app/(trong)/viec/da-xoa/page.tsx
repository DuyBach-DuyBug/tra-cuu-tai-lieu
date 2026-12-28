import Link from "@/thanh-phan/lien-ket";
import { voiPhien } from "@/lib/csdl";
import { TEN_PHAM_VI } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { BieuTuong } from "@/thanh-phan/bieu-tuong";
import { DauTrang } from "@/thanh-phan/chung";
import { type Kho, NutKho, O_BAM, TrangThaiKho } from "@/thanh-phan/kho";
import { LocBang } from "@/thanh-phan/loc-bang";

export const generateMetadata = () => tieuDe("Đã xóa");

export default async function DaXoa() {
  const n = await canNguoi();
  const t = await layT(), nn = await layNgonNgu();
  const ds = await voiPhien(n.phien, (hoi) => hoi<Kho>("select * from kho_luu_tru()"));
  return (
    <div className="grid gap-5">
      <DauTrang ten={t("Đã xóa")} phu={t("Tài liệu của bạn đã bị xóa. Chỉ bạn thấy.")} giai={t("Tài liệu bạn tự xóa thì đăng lại được ngay. Tài liệu do người khác xóa thì người đó phải xác nhận. Đăng lại thì tài liệu giữ nguyên mức xem, người xem và các phiên bản. Tài liệu Bảo mật cao phải đăng lại rồi mới mở được.")} t={t} />
      <LocBang nhan={t("Tìm trong Đã xóa")} goiY={t("Tên tài liệu")} hep rong={t("Chưa có tài liệu nào bị xóa.")}
        dau={<thead><tr>{[t("Tên tài liệu"), t("Trạng thái"), t("Mức xem"), t("Ngày xóa"), t("Lý do"), t("Xem"), t("Đăng lại")].map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>}
        dong={ds.map((k) => ({
          chu: k.ten,
          o: (
            <tr key={k.id}>
              <th scope="row"><Link href={`/kho/${k.id}`} className="text-muc">{k.ten}</Link></th>
              <td className="max-md:my-0.5 xl:whitespace-nowrap"><TrangThaiKho k={k} t={t} /></td>
              <td data-ten={t("Mức xem")} className="xl:whitespace-nowrap">{t(TEN_PHAM_VI[k.pham_vi])}</td>
              <td data-ten={t("Ngày xóa")}>{ngay(k.xoa_luc, nn)}</td>
              <td data-ten={t("Lý do")} className="cau-dai">{k.ly_do || t("Không ghi")}</td>
              <td className="max-md:hidden"><Link href={`/kho/${k.id}`} title={t("Xem")} aria-label={`${t("Xem")}: ${k.ten}`} className={`${O_BAM} w-11`}><BieuTuong ten="mat" /></Link></td>
              <td className="max-md:hidden"><NutKho k={k} t={t} o /></td>
              <td className="mt-2 md:hidden"><div className="flex flex-wrap gap-3"><Link href={`/kho/${k.id}`} className={`${O_BAM} grow-2 px-2.5`}><BieuTuong ten="mat" co={18} />{t("Xem")}</Link><div className="grow-3"><NutKho k={k} t={t} o /></div></div></td>
            </tr>
          ),
        }))} />
    </div>
  );
}
