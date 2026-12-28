import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { TEN_VAI_TRO, type VaiTro } from "@/lib/kieu";
import { locDong } from "@/lib/loc-dong";
import { gio, ngay } from "@/lib/ngay";
import type { T } from "@/lib/ngon-ngu";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { DauTrang } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { ChonLoc } from "./loc";

export const generateMetadata = () => tieuDe("Nhật ký thay đổi quyền");

type K = { id: number; viec: string; luc: Date; ai: string | null; nguoi: string | null; phong: string | null; ct: { ten?: string; nhan_ten?: string; so?: number; vai_tro?: VaiTro | null; ly_do?: string; bat?: boolean; ket_qua?: string; tu?: { ten: string; rieng_tu: boolean }; sang?: { ten: string; rieng_tu: boolean } } };
const NHOM: Record<string, string[]> = {
  xoa: ["quyen.xoa", "quyen.de_nghi_xoa", "quyen.dung_xoa", "quyen.khoi_phuc"], vai: ["quyen.vai_tro", "quyen.de_nghi_truong_phong", "quyen.duyet_truong_phong", "quyen.quan_tri", "quyen.sua_ten", "quyen.ban_giao"],
  phong: ["quyen.them_phong", "quyen.sua_phong", "quyen.xoa_phong", "quyen.de_nghi_xoa_phong", "quyen.dong_y_xoa_phong", "quyen.dung_xoa_phong", "quyen.khoi_phuc_phong"], mk: ["quyen.cap_lai_mat_khau"],
};
function viet(k: K, t: T) {
  const ten = k.nguoi ?? "", phong = k.phong ?? k.ct.ten ?? "", ly = k.ct.ly_do ? `. ${t("Lý do: {ly_do}", { ly_do: k.ct.ly_do })}` : "";
  const tuChoi = k.ct.ket_qua === "da_huy" ? "Hủy" : "Từ chối";
  const cau: Record<string, () => string> = {
    "quyen.vai_tro": () => (k.ct.vai_tro ? t("Đặt {ten} là {vai} của {phong}", { ten, vai: t(TEN_VAI_TRO[k.ct.vai_tro]).toLowerCase(), phong }) : t("Đưa {ten} ra khỏi {phong}", { ten, phong })),
    "quyen.ban_giao": () => t("Bàn giao {n} tài liệu của {ten} ở {phong} cho {nhan}", { n: k.ct.so ?? 0, ten, phong, nhan: k.ct.nhan_ten ?? "" }),
    "quyen.de_nghi_truong_phong": () => t("Đề nghị {ten} làm trưởng phòng {phong}", { ten, phong }),
    "quyen.duyet_truong_phong": () => (k.ct.ket_qua === "da_duyet" ? t("Duyệt {ten} làm trưởng phòng {phong}", { ten, phong }) : t(tuChoi === "Hủy" ? "Hủy đề nghị {ten} làm trưởng phòng {phong}" : "Từ chối {ten} làm trưởng phòng {phong}", { ten, phong })),
    "quyen.xoa": () => t("Xóa {ten}", { ten }) + ly, "quyen.de_nghi_xoa": () => t("Đề nghị xóa {ten}", { ten }) + ly,
    "quyen.dung_xoa": () => t(tuChoi === "Hủy" ? "Hủy đề nghị xóa {ten}" : "Từ chối xóa {ten}", { ten }), "quyen.khoi_phuc": () => t("Khôi phục {ten}", { ten }),
    "quyen.cap_lai_mat_khau": () => t("Cấp lại mật khẩu cho {ten}", { ten }), "quyen.sua_ten": () => t("Sửa họ tên của {ten}", { ten }), "quyen.quan_tri": () => t(k.ct.bat ? "Đặt {ten} làm quản trị viên" : "Bỏ quyền quản trị của {ten}", { ten }),
    "quyen.them_phong": () => t("Thêm phòng {phong}", { phong }), "quyen.xoa_phong": () => t("Xóa phòng {phong}", { phong }) + ly, "quyen.de_nghi_xoa_phong": () => t("Đề nghị xóa phòng {phong}", { phong }) + ly,
    "quyen.dong_y_xoa_phong": () => t("Đồng ý xóa phòng {phong}", { phong }), "quyen.dung_xoa_phong": () => t(tuChoi === "Hủy" ? "Hủy đề nghị xóa phòng {phong}" : "Từ chối xóa phòng {phong}", { phong }), "quyen.khoi_phuc_phong": () => t("Khôi phục phòng {phong}", { phong }),
    "quyen.sua_phong": () => (k.ct.tu && k.ct.sang && k.ct.tu.ten !== k.ct.sang.ten ? t("Đổi tên phòng {cu} thành {moi}", { cu: k.ct.tu.ten, moi: k.ct.sang.ten }) : k.ct.tu && k.ct.sang && k.ct.tu.rieng_tu !== k.ct.sang.rieng_tu ? t(k.ct.sang.rieng_tu ? "Chuyển phòng {phong} sang riêng tư" : "Chuyển phòng {phong} sang công khai", { phong }) : t("Sửa phòng {phong}", { phong })),
  };
  return cau[k.viec]?.() ?? k.viec;
}

export default async function NhatKyQuyen({ searchParams }: PageProps<"/viec/thanh-vien/nhat-ky">) {
  const n = await canNguoi();
  if (!n.quanTri && !n.nhanSu) notFound();
  const s = await searchParams;
  const loai = typeof s.loai === "string" && Object.hasOwn(NHOM, s.loai) ? s.loai : "", ngayQua = s.ngay === "7" ? 7 : s.ngay === "365" ? 365 : 30;
  const t = await layT(), nn = await layNgonNgu();
  const ds = await voiPhien(n.phien, (hoi) => hoi<K>(
    `select k.id,k.viec,k.luc,a.ten ai,u.ten nguoi,g.ten phong,k.chi_tiet ct from nhat_ky k left join nguoi_dung a on a.id=k.nguoi_id left join nguoi_dung u on u.id=(k.chi_tiet->>'nguoi')::uuid left join phong g on g.id=k.phong_id
     where k.viec like 'quyen.%' and k.luc>now()-make_interval(days=>$1::int) and ($2::text[] is null or k.viec=any($2::text[])) order by k.luc desc,k.id desc`, [ngayQua, loai ? NHOM[loai] : null]));
  const kq = locDong(ds.map((k) => ({ ...k, c: viet(k, t) })), (k) => `${k.ai} ${k.c}`, s);
  return (
    <div className="grid gap-5">
      <DauTrang ten={t("Nhật ký thay đổi quyền")} phu={t("Chỉ Phòng Nhân sự và quản trị viên thấy trang này.")} t={t} />
      <ChonLoc loai={loai} ngay={String(ngayQua)} q={kq.mayChu.q} />
      <LocBang mayChu={kq.mayChu} nhan={t("Tìm trong nhật ký")} goiY={t("Tên người, tên phòng hoặc việc đã làm")} rong={t("Không có thay đổi nào trong thời gian này.")}
        dau={<thead><tr>{[t("Lúc nào"), t("Ai đổi"), t("Đổi gì")].map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>}
        dong={kq.muc.map((k) => ({ o: <tr key={k.id}><td className="whitespace-nowrap">{ngay(k.luc, nn)} {gio(k.luc)}</td><td data-ten={t("Ai đổi")}>{k.ai}</td><td className="cau-dai font-medium">{k.c}</td></tr> }))} />
    </div>
  );
}
