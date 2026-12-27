import type { KetQua, PhamVi } from "@/lib/kieu";
import type { T } from "@/lib/ngon-ngu";
import { dangLai, huyDangLai } from "@/lib/thao-tac";
import { BieuTuong, type TenBieuTuong } from "./bieu-tuong";
import { GiaiThich, Nhan } from "./chung";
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
  return <div className="tieu-de-muc flex items-center"><Nhan kieu={k.dang_lai === "dang_cho" ? "cho" : "cu"}>{nhan}</Nhan><GiaiThich ten={nhan} giai={y} t={t} /></div>;
}
/** Ô bấm trong bảng, viền mảnh và chữ xanh. */
export const O_BAM = "flex h-11 items-center justify-center gap-2 rounded-lg border border-vien bg-white text-[15px] font-semibold whitespace-nowrap text-nhan no-underline hover:bg-nhat";
/** `o`: nút trong danh sách, có biểu tượng. `ve`: đăng lại xong thì sang trang này. */
export function NutKho({ k, t, o, ve }: { k: Kho; t: T; o?: boolean; ve?: string }) {
  const [chu, bt, viec, xong]: [string, TenBieuTuong, () => Promise<KetQua>, string] = {
    ngay: [t("Đăng lại"), "hoanTac", dangLai.bind(null, k.id), t("Đã đăng lại")],
    can_xac_nhan: [t("Đề nghị đăng lại"), "gui", dangLai.bind(null, k.id), t("Đã gửi đề nghị")],
    dang_cho: [t("Hủy đề nghị"), "dong", huyDangLai.bind(null, k.id), t("Đã hủy đề nghị")],
  }[k.dang_lai] as [string, TenBieuTuong, () => Promise<KetQua>, string];
  return <NutViec viec={viec} xong={xong} ve={k.dang_lai === "ngay" ? ve : undefined} className={o ? `${O_BAM} w-full px-2.5` : `nut ${k.dang_lai === "dang_cho" ? "nut-phu" : "nut-chinh"}`}>{o && <BieuTuong ten={bt} co={18} />}{chu}</NutViec>;
}
