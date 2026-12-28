export type LoaiFile = "pdf" | "docx" | "xlsx";
export type VaiTro = "thanh_vien" | "truong_phong";
export type PhongVaiTro = { id: string; ten: string; mau: string; rieng_tu: boolean; vai_tro: VaiTro };
export type PhamVi = "chung" | "gioi_han" | "bao_mat";
export type MucBao = "de_biet" | "can_xac_nhan";
export type TrangThai = "cho_xac_nhan" | "dang_dung" | "da_xoa";
export type LoaiPhong = "phong_ban" | "du_an";
export type MauPhong = "xanh_la" | "xanh_troi" | "tim" | "cam" | "hong" | "ngoc" | "cham" | "reu" | "dat" | "xam";

export const TEN_VAI_TRO: Record<VaiTro, string> = { thanh_vien: "Thành viên", truong_phong: "Trưởng phòng" };
export const TEN_PHAM_VI: Record<PhamVi, string> = { chung: "Chung", gioi_han: "Giới hạn", bao_mat: "Bảo mật cao" };
export const TEN_LOAI_PHONG: Record<LoaiPhong, string> = { du_an: "Dự án", phong_ban: "Phòng ban" };
export const TEN_GIOI_TINH = { nu: "Nữ", nam: "Nam giới", khac: "Khác", khong_neu: "Không muốn nêu" } as const;
/** Bốn loại có sẵn được dịch theo ngôn ngữ. Loại do người dùng thêm giữ nguyên như đã viết. */
export const LOAI_CO_SAN = ["quy_trinh", "chinh_sach", "bieu_mau", "huong_dan"];
export const MAU: Record<MauPhong, [ten: string, ma: string]> = {
  xanh_la: ["Xanh lá", "#cde9dc"], xanh_troi: ["Xanh trời", "#cde2f8"], tim: ["Tím", "#e0d6f6"], cam: ["Cam", "#fad9be"], hong: ["Hồng", "#f8d3e0"],
  ngoc: ["Ngọc", "#c2e8e8"], cham: ["Chàm", "#cfd6f9"], reu: ["Rêu", "#dce6b4"], dat: ["Đất", "#e7d5c2"], xam: ["Xám", "#d9dfe3"],
};
export const mauPhong = (m: string | null | undefined) => MAU[(m ?? "xam") as MauPhong]?.[1] ?? MAU.xam[1];
export const FILE_TOI_DA = 10 * 1024 * 1024;
/** Độ dài chữ viết trong app gửi được một lần, tính cả ảnh đã chèn. Máy chủ nhận tối đa 4 MB. */
export const SOAN_TOI_DA = 3_500_000;
export const MOI_TRANG = 12;

const laUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const dungMa = (s: unknown): s is string => typeof s === "string" && laUuid.test(s);

/** Kết quả của một thao tác: xong, hoặc một câu nói rõ cần làm gì. */
export type KetQua<T = object> = ({ ok: true } & T) | { ok: false; ma: string; loi: string; doiXem?: DoiXem };
/** Xuất bản sẽ đổi người xem: ai đang xem được, ai sẽ xem được. `ma` gửi lại khi người sửa đã đồng ý đúng thay đổi này. */
export type DoiXem = { ma: string; nay: { pv: PhamVi; xem: Chon }; sau: { pv: PhamVi; xem: Chon }; lan: { ten: string; luc: string } | null };
/** Những ai được chọn: phòng và người, theo mã. */
export type Chon = { phong: string[]; nguoi: string[] };
