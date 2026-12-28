import type { KetQua } from "./kieu";
import type { T } from "./ngon-ngu";

const CAU: Record<string, string> = {
  HET_PHIEN: "Bạn cần đăng nhập lại.",
  KHONG_TIM_THAY: "Không tìm thấy. Mục này không còn, hoặc bạn không được xem.",
  KHONG_CO_QUYEN: "Tài khoản của bạn không làm được việc này.",
  DA_CO_BAN_MOI: "Đã có người đăng bản mới hơn. Hãy tải lại trang rồi sửa tiếp.",
  DA_CO_NGUOI_LUU: "Có người khác vừa lưu thay đổi. Hãy tải lại trang để xem trước khi lưu.",
  BAO_MAT_CHI_NHAN_PDF: "Tài liệu Bảo mật cao phải là PDF.",
  BAO_MAT_DA_KHOA: "Tài liệu Bảo mật cao đã đăng thì không đổi được mức xem, người xem và phòng.",
  BAO_MAT_TRONG_KHO: "Tài liệu Bảo mật cao phải đăng lại rồi mới mở được.",
  THIEU_CAU_DOI_GI: "Bạn chưa ghi đã đổi gì",
  CHUA_MO: "Hãy mở tài liệu trước khi xác nhận.",
  TRUNG_TEN_DANG_NHAP: "Tên đăng nhập này đã có. Hãy chọn tên khác.",
  TRUNG_TEN_PHONG: "Đã có phòng tên này. Hãy đặt tên khác.",
  TEN_DANH_RIENG: "Không đặt tên phòng là Chung, vì Chung là mức xem của mọi thành viên.",
  PHONG_CHUNG_CO_DINH: "Phòng Chung là phòng mặc định của mọi thành viên nên không thay đổi được.",
  PHONG_CHUNG_MUC_CHUNG: "Tài liệu trong phòng Chung luôn cho mọi thành viên xem.",
  TRUNG_TEN_LOAI: "Đã có loại tên này.",
  LOAI_DANG_DUNG: "Loại này đang có tài liệu nên không xóa được.",
  KHONG_CO_LOAI: "Bạn chưa chọn loại tài liệu",
  TAI_KHOAN_MAU: "Đây là tài khoản test dùng chung nên không đổi hay xóa được.",
  KHONG_TU_KHOA: "Bạn không xóa được chính tài khoản của mình.",
  QUAN_TRI_CUOI_CUNG: "Phải còn ít nhất một quản trị viên.",
  CHUA_CHON_PHAM_VI: "Bạn chưa chọn ai được xem",
  CHUA_CHON_NGUOI_XEM: "Bạn chưa chọn phòng hoặc người",
  KHONG_CHON_QUAN_TRI: "Quản trị viên không chọn riêng được. Hãy chọn người khác.",
  CHUA_CHON_PHONG: "Bạn chưa chọn phòng nào",
  PHONG_DA_XOA: "Phòng này đã bị xóa. Hãy chọn phòng khác.",
  PHONG_CHUA_CO_TRUONG_PHONG: "Phòng này chưa có trưởng phòng để đồng ý. Hãy đặt trưởng phòng trước, hoặc nhờ quản trị viên xóa.",
  KHONG_XOA_NHAN_SU: "Không xóa được Phòng Nhân sự.",
  THIEU_THONG_TIN: "Còn thiếu thông tin bắt buộc.",
  THIEU_NOI_DUNG: "Bạn chưa có nội dung",
  THIEU_FILE: "Bạn chưa chọn file",
  THIEU_LY_DO: "Bạn chưa ghi lý do",
  BAN_NHAP_TRONG: "Bản nháp cần có tên, nội dung hoặc file.",
  KHONG_CO_THAY_DOI: "Không có thay đổi nào để xuất bản.",
  NGUOI_KHONG_PHU_HOP: "Người này không thuộc phòng đã chọn hoặc không còn dùng app. Hãy chọn người khác.",
  CAN_BAN_GIAO: "Người này còn phụ trách tài liệu ở phòng không có trưởng phòng khác. Phòng Nhân sự cần chọn người nhận ở trang Sửa thành viên trước.",
  DA_CO_DE_NGHI: "Đã có một đề nghị đang chờ.",
  DE_NGHI_DA_XONG: "Đề nghị này đã được xử lý.",
  CAN_NGUOI_KHAC_DONG_Y: "Việc này cần một người khác đồng ý.",
  CAN_TRUONG_NHAN_SU: "Việc này cần trưởng phòng nhân sự làm.",
  CHI_QUAN_TRI_VIEN: "Chỉ quản trị viên làm được việc này.",
  CHO_SUA_THONG_TIN: "Phòng Nhân sự đang sửa thông tin của bạn. Bạn đăng nhập lại sau nhé.",
  FILE_HONG: "Không đọc được file này. File có thể bị hỏng hoặc có mật khẩu.",
  FILE_SAI_LOAI: "App chỉ nhận file PDF, DOCX hoặc XLSX.",
  FILE_QUA_LON: "File nặng hơn 10 MB. Giảm dung lượng rồi chọn lại.",
  FILE_MAT: "File đã gửi không còn. Hãy chọn lại file.",
  LOI_KHAC: "Chưa làm được. Bạn thử lại sau ít phút.",
};

type Hong = Extract<KetQua, { ok: false }>;
export const baoLoi = (t: T, ma: string, loi = CAU[ma] ?? CAU.LOI_KHAC): Hong => ({ ok: false, ma, loi: t(loi) });

/** Đổi lỗi từ cơ sở dữ liệu thành một câu người dùng hiểu được. Lỗi lạ thì ghi ở máy chủ, không đưa chi tiết ra ngoài. */
export function dichLoi(t: T, e: unknown): Hong {
  const { message = "" } = e as { message?: string };
  if (message in CAU) return baoLoi(t, message);
  console.error(e);
  return baoLoi(t, "LOI_KHAC");
}
