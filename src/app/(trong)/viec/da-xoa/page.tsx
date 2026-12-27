import Link from "@/thanh-phan/lien-ket";
import { voiPhien } from "@/lib/csdl";
import { type PhamVi, TEN_PHAM_VI } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { dangLai, huyDangLai } from "@/lib/thao-tac";
import { tieuDe } from "@/lib/tieu-de";
import { DauTrang } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { NutViec } from "@/thanh-phan/nut-viec";

export const generateMetadata = () => tieuDe("Đã xóa");

type Kho = { id: string; ten: string; pham_vi: PhamVi; nguoi_xoa: string; xoa_luc: Date; ly_do: string; dang_lai: "ngay" | "can_xac_nhan" | "dang_cho" };

export default async function DaXoa() {
  const n = await canNguoi();
  const t = await layT(), nn = await layNgonNgu();
  const ds = await voiPhien(n.phien, (hoi) => hoi<Kho>("select * from kho_luu_tru()"));
  return (
    <div className="grid gap-5">
      <DauTrang ve="/viec" veTen={t("Việc của tôi")} ten={t("Đã xóa")} phu={t("Tài liệu của bạn đã bị xóa, trạng thái Chưa xuất bản. Chỉ bạn thấy.")} t={t} />
      <LocBang nhan={t("Tìm trong Đã xóa")} goiY={t("Tên tài liệu")} hep rong={t("Chưa có tài liệu nào bị xóa.")}
        dau={<thead><tr>{[t("Tên tài liệu"), t("Mức xem"), t("Ai xóa, lúc nào"), t("Lý do")].map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col"><span className="sr-only">{t("Việc làm được")}</span></th></tr></thead>}
        dong={ds.map((k) => {
          const ai = k.dang_lai === "ngay" ? t("Bạn") : k.nguoi_xoa;
          return {
            chu: k.ten,
            o: (
              <tr key={k.id}>
                <th scope="row">{k.ten}</th>
                <td data-ten={t("Mức xem")}>{t(TEN_PHAM_VI[k.pham_vi])}</td>
                <td data-ten={t("Ai xóa, lúc nào")}>{ai} <br className="max-md:hidden" />{ngay(k.xoa_luc, nn)}</td>
                <td data-ten={t("Lý do")}>{k.ly_do || t("Không ghi")}</td>
                <td>
                  <span className="flex flex-wrap items-center gap-x-4 gap-y-2 max-md:mt-2">
                    {k.pham_vi !== "bao_mat" && <Link href={`/kho/${k.id}`} className="nut-chu">{t("Xem")}</Link>}
                    {k.dang_lai === "ngay" && <NutViec viec={dangLai.bind(null, k.id)} xong={t("Đã đăng lại")} className="nut-chu">{t("Đăng lại")}</NutViec>}
                    {k.dang_lai === "can_xac_nhan" && <NutViec viec={dangLai.bind(null, k.id)} xong={t("Đã gửi đề nghị")} className="nut-chu">{t("Đề nghị đăng lại")}</NutViec>}
                    {k.dang_lai === "dang_cho" && <NutViec viec={huyDangLai.bind(null, k.id)} xong={t("Đã hủy đề nghị")} className="nut-chu">{t("Hủy đề nghị")}</NutViec>}
                  </span>
                  {k.dang_lai !== "ngay" && <span className="block text-[14px] text-phu">{t(k.dang_lai === "dang_cho" ? "Đang chờ {ten} xác nhận" : "Cần {ten} xác nhận", { ten: k.nguoi_xoa })}</span>}
                </td>
              </tr>
            ),
          };
        })} />
      <p className="phu">{t("Tài liệu bạn tự xóa thì đăng lại được ngay. Tài liệu do người khác xóa thì người đó phải xác nhận. Đăng lại thì tài liệu giữ nguyên mức xem, người xem và các phiên bản. Tài liệu Bảo mật cao phải đăng lại rồi mới mở được.")}</p>
    </div>
  );
}
