import type { PhamVi } from "@/lib/kieu";
import type { T } from "@/lib/ngon-ngu";
import { dangLai, huyDangLai } from "@/lib/thao-tac";
import { Nhan } from "./chung";
import { NutViec } from "./nut-viec";

/** Một tài liệu trong mục Đã xóa. dang_lai: tự xóa thì đăng lại ngay; người khác xóa thì phải gửi đề nghị; dang_cho là đã gửi, chờ người đó trả lời. */
export type Kho = { id: string; ten: string; pham_vi: PhamVi; nguoi_xoa: string; xoa_luc: Date; ly_do: string; dang_lai: "ngay" | "can_xac_nhan" | "dang_cho" };

export function TrangThaiKho({ k, t }: { k: Kho; t: T }) {
  const ten = k.nguoi_xoa;
  const [nhan, y] = {
    ngay: [t("Bạn đã xóa"), t("Bạn đăng lại được ngay, không cần ai đồng ý.")],
    can_xac_nhan: [t("Bị {ten} xóa", { ten }), t("Muốn đăng lại, bạn gửi đề nghị để {ten} đồng ý.", { ten })],
    dang_cho: [t("Chờ {ten} đồng ý đăng lại", { ten }), t("Bạn đã gửi đề nghị cho {ten}. {ten} đồng ý thì tài liệu hiện lại như cũ.", { ten })],
  }[k.dang_lai];
  return <span className="grid justify-items-start gap-1"><Nhan kieu={k.dang_lai === "dang_cho" ? "cho" : "cu"}>{nhan}</Nhan><span className="text-[14px] text-phu">{y}</span></span>;
}
/** `ve`: đăng lại xong thì sang trang này. */
export function NutKho({ k, t, chu, ve }: { k: Kho; t: T; chu?: boolean; ve?: string }) {
  const kieu = (chinh: boolean) => (chu ? "nut-chu" : `nut ${chinh ? "nut-chinh" : "nut-phu"}`);
  if (k.dang_lai === "ngay") return <NutViec viec={dangLai.bind(null, k.id)} xong={t("Đã đăng lại")} ve={ve} className={kieu(true)}>{t("Đăng lại")}</NutViec>;
  if (k.dang_lai === "can_xac_nhan") return <NutViec viec={dangLai.bind(null, k.id)} xong={t("Đã gửi đề nghị")} className={kieu(true)}>{t("Đề nghị đăng lại")}</NutViec>;
  return <NutViec viec={huyDangLai.bind(null, k.id)} xong={t("Đã hủy đề nghị")} className={kieu(false)}>{t("Hủy đề nghị")}</NutViec>;
}
