import "server-only";
import { chuThuan } from "./chu-soan";
import { layChu } from "./chu-trong-file";
import type { Hoi } from "./csdl";
import { docFile } from "./kho-file";
import type { LoaiFile, LoaiPhong, MauPhong, PhamVi, VaiTro } from "./kieu";
import { bamMatKhau, dungMatKhau } from "./mat-khau";

// Toàn bộ là dữ liệu giả: tên người, nội dung và số liệu đều tự đặt ra để dùng thử.
const id = (loai: number, n: number) => `0000000${loai}-0000-4000-8000-${String(n).padStart(12, "0")}`;
const luc = (ngay: string) => (ngay.includes(" ") ? `${ngay}+07` : `${ngay} 08:30+07`);

/** Ghi nhiều dòng bằng một câu lệnh, để lần chạy đầu trên mạng không phải đi về hàng nghìn lần. */
async function nap(hoi: Hoi, bang: string, hang: Record<string, unknown>[]) {
  for (const nhom of cotDu(hang)) await hoi(`insert into ${bang}(${nhom.cot}) select ${nhom.cot} from jsonb_populate_recordset(null::${bang},$1::jsonb)`, [JSON.stringify(nhom.hang)]);
}
/** Các dòng cùng bộ cột đi chung một câu lệnh, cột không ghi thì giữ giá trị mặc định của bảng. */
function cotDu(hang: Record<string, unknown>[]) {
  const m = new Map<string, Record<string, unknown>[]>();
  for (const h of hang) {
    const gon = Object.fromEntries(Object.entries(h).filter(([, v]) => v !== undefined));
    const k = Object.keys(gon).join(",");
    m.set(k, [...(m.get(k) ?? []), gon]);
  }
  return [...m].map(([cot, h]) => ({ cot, hang: h }));
}

const PHONG = {
  nuoc: { id: id(1, 1), ten: "Dự án Nước sạch", loai: "du_an", mau: "xanh_troi", gioi_thieu: "Dự án đưa nước sạch đến các trường học.", rieng_tu: false },
  sach: { id: id(1, 2), ten: "Dự án Thư viện xã", loai: "du_an", mau: "hong", gioi_thieu: "Dự án mở thư viện cho xã.", rieng_tu: true },
  hc: { id: id(1, 3), ten: "Phòng Hành chính", loai: "phong_ban", mau: "cam", gioi_thieu: "Giấy tờ, tạm ứng, xe và phòng họp.", rieng_tu: false },
  ns: { id: id(1, 4), ten: "Phòng Nhân sự", loai: "phong_ban", mau: "tim", gioi_thieu: "Quy định và biểu mẫu nhân sự.", rieng_tu: false },
  tc: { id: id(1, 5), ten: "Phòng Tài chính", loai: "phong_ban", mau: "xanh_la", gioi_thieu: "Quyết toán và chứng từ.", rieng_tu: false },
  rung: { id: id(1, 6), ten: "Dự án Trồng rừng", loai: "du_an", mau: "reu", gioi_thieu: "Dự án trồng rừng đầu nguồn.", rieng_tu: false },
} satisfies Record<string, { id: string; ten: string; loai: LoaiPhong; mau: MauPhong; gioi_thieu: string; rieng_tu: boolean }>;
type MaPhong = keyof typeof PHONG;

type Nguoi = { ten: string; dn: string; phong?: [MaPhong, VaiTro?][]; mau?: boolean; quanTri?: boolean; tt?: "cho_xac_nhan" | "da_xoa"; them?: string };
const NGUOI: Nguoi[] = [
  { ten: "Quản trị viên", dn: "quantri", mau: true, quanTri: true },
  { ten: "Mai", dn: "mai", mau: true, phong: [["nuoc"], ["sach"]] },
  { ten: "Nam", dn: "nam", mau: true, phong: [["nuoc", "truong_phong"], ["sach", "truong_phong"], ["hc"]] },
  { ten: "Hà", dn: "ha", mau: true, phong: [["ns", "truong_phong"]] },
  { ten: "Oanh", dn: "oanh", mau: true, phong: [["ns"]] },
  { ten: "Đức", dn: "duc", mau: true, phong: [["tc", "truong_phong"]] },
  { ten: "Lan", dn: "lan", mau: true, phong: [["hc"]] },
  { ten: "Nguyễn Thị Hoa", dn: "hoa.nguyen", phong: [["hc", "truong_phong"]] },
  { ten: "Phạm Văn Cường", dn: "cuong.pham", phong: [["hc"]] },
  { ten: "Vũ Thị Hạnh", dn: "hanh.vu", phong: [["nuoc"]] },
  { ten: "Đỗ Anh Tú", dn: "tu.do", phong: [["nuoc"]] },
  { ten: "Ngô Minh Châu", dn: "chau.ngo", phong: [["sach"]], them: "2026-12-26 08:10" },
  { ten: "Trần Thu An", dn: "an.tran", phong: [["nuoc"]], tt: "cho_xac_nhan", them: "2026-12-25 10:05" },
  { ten: "Lê Văn Bình", dn: "binh.le", phong: [["nuoc"]], tt: "da_xoa" },
];
const THEM: [MaPhong, string][] = [
  ["nuoc", "Bùi Hải Đăng:dang.bui,Hoàng Gia Hân:han.hoang,Đinh Tuấn Kiệt:kiet.dinh,Lý Khánh Linh:linh.ly,Tạ Đức Long:long.ta,Trịnh Bảo Ngọc:ngoc.trinh,Phan Hoài Phương:phuong.phan"],
  ["hc", "Đặng Ngọc Ánh:anh.dang,Võ Thành Công:cong.vo,Tô Mỹ Dung:dung.to,Chu Văn Giang:giang.chu,Quách Tấn Khoa:khoa.quach"],
  ["ns", "Khương Việt Dũng:dung.khuong,Từ Ngọc Diệp:diep.tu,Ông Nhật Minh:minh.ong,La Yến Nhi:nhi.la"],
  ["tc", "Ngô Thanh Vân:van.ngo,Hứa Minh Phúc:phuc.hua,Tống Diễm Quỳnh:quynh.tong,Triệu Thanh Tâm:tam.trieu,Bạch Hữu Thắng:thang.bach,Nghiêm Tố Uyên:uyen.nghiem,Đoàn Kim Yến:yen.doan"],
  ["rung", "Mạc Hồng Sơn:son.mac,Lương Anh Thư:thu.luong,Hồ Quốc Toàn:toan.ho,Kiều Thùy Trang:trang.kieu"],
];
for (const [p, ds] of THEM) for (const cap of ds.split(",")) NGUOI.push({ ten: cap.split(":")[0], dn: cap.split(":")[1], phong: [[p]] });
const MA = Object.fromEntries(NGUOI.map((n, i) => [n.dn, id(2, i + 1)]));

/** Viết gọn: "# " là tiêu đề lớn, "- " là gạch đầu dòng, "1 " là đánh số, "|" là hàng của bảng, còn lại là đoạn văn. */
function soan(dong: string[]) {
  let ra = "", mo = "";
  for (const d of [...dong, ""]) {
    const [kieu, chu] = d.startsWith("# ") ? ["h3", d.slice(2)] : d.startsWith("- ") ? ["ul", d.slice(2)] : /^1 /.test(d) ? ["ol", d.slice(2)] : d.startsWith("|") ? ["table", d.slice(1)] : ["p", d];
    if (mo && mo !== kieu) (ra += `</${mo}>`), (mo = "");
    if (!d) continue;
    if (kieu === "h3" || kieu === "p") { ra += `<${kieu}>${chu}</${kieu}>`; continue; }
    const dau = mo !== kieu;
    if (dau) (ra += `<${kieu}>`), (mo = kieu);
    ra += kieu === "table" ? `<tr>${chu.split("|").map((o) => (dau ? `<th>${o}</th>` : `<td>${o}</td>`)).join("")}</tr>` : `<li>${chu}</li>`;
  }
  return ra;
}
const GIA = "Dữ liệu giả dùng để thử app.";

type Ban = { ngay: string; ai?: string; doi?: string; chu?: string[]; file?: [string, LoaiFile] };
type TaiLieu = {
  ten: string; loai: string; phong: MaPhong; ai: string; pv?: Exclude<PhamVi, "chung">; xem?: (MaPhong | `@${string}`)[]; tk?: string; mt?: string; ban: Ban[];
  biet?: MaPhong[]; quanTrong?: MaPhong[]; xoa?: { ai: string; ngay: string; lyDo?: string; xin?: string }; giaoLai?: string;
};
const QT = "quy_trinh", CS = "chinh_sach", BM = "bieu_mau", HD = "huong_dan";
const tamUng = (an: string, o: string, them: string[] = []) => ["# Khi nào dùng", "Dùng khi bạn cần nhận tiền trước cho một chuyến đi thực địa từ một ngày trở lên.", "# Các bước", "1 Điền Giấy đề nghị tạm ứng, ghi rõ chuyến đi và khoản chi.", "1 Trưởng phòng duyệt giấy đề nghị.", "1 Nộp giấy đã duyệt cho Phòng Hành chính.", "1 Nhận tiền và giữ lại hóa đơn trong chuyến đi.", ...them,
  "# Mức tạm ứng tối đa mỗi ngày", "|Khoản|Mức tối đa", `|Ăn uống|${an}`, `|Lưu trú|${o}`, "|Đi lại tại chỗ|150.000 đồng", "# Hoàn ứng", "Nộp hóa đơn và phần tiền thừa trong 7 ngày sau khi về."];
const anToan = ["# Trước khi đi", "- Báo lịch đi và nơi đến cho trưởng phòng trước chuyến đi.", "- Luôn đi ít nhất hai người.", "# Khi làm việc", "- Mang áo phao khi làm việc gần sông, hồ.", "- Dừng việc khi có mưa lớn, giông sét hoặc nước dâng.", "# Khi có sự cố", "- Đưa người bị nạn ra chỗ an toàn, gọi số khẩn cấp rồi báo trưởng phòng."];
const chupAnh = ["# Cách chụp", "- Chụp toàn cảnh trước, chi tiết sau.", "- Không chụp rõ mặt trẻ em.", "- Gửi ảnh về phòng trong ngày."];
const TL: Record<string, TaiLieu> = {
  tet27: { ten: "Lịch nghỉ Tết 2027", loai: CS, phong: "ns", ai: "ha", tk: "nghỉ lễ, tết", biet: ["nuoc", "sach", "hc", "ns", "tc"], ban: [{ ngay: "2026-12-26", chu: ["# Thời gian nghỉ", "Cả tổ chức nghỉ từ thứ Sáu 05/02/2027 đến hết thứ Năm 11/02/2027.", "# Trước khi nghỉ", "- Tắt thiết bị điện, khóa tủ hồ sơ.", "- Ghi số điện thoại trực vào bảng ở lễ tân."] }] },
  lichdi: { ten: "Lịch đi thực địa tháng 1", loai: HD, phong: "nuoc", ai: "nam", pv: "gioi_han", xem: ["nuoc"], tk: "công tác, chuyến đi", ban: [{ ngay: "2026-12-25", chu: ["# Các chuyến đi", "|Ngày|Điểm trường|Người đi", "|06/01/2027|Điểm trường A|Mai, Hạnh", "|13/01/2027|Điểm trường B|Tú, Đăng", "|20/01/2027|Điểm trường C|Nam, Linh", "Ai đổi lịch thì báo Nam trước hai ngày."] }] },
  antoan: { ten: "Quy định an toàn khi đi thực địa", loai: CS, phong: "ns", ai: "ha", tk: "an toàn, khẩn cấp, tai nạn, áo phao", quanTrong: ["nuoc", "hc", "tc"], ban: [{ ngay: "2026-03-10", chu: anToan }, { ngay: "2026-12-24", doi: "Thêm số gọi khẩn cấp", chu: [...anToan, "# Số gọi khẩn cấp", "|Khi nào|Gọi", "|Tai nạn, cấp cứu|115", "|Cháy, mắc kẹt|114", "|Mất liên lạc với đoàn|Trưởng phòng, sau đó Phòng Nhân sự"] }] },
  phonghop: { ten: "Quy trình mượn phòng họp", loai: QT, phong: "hc", ai: "lan", tk: "đặt phòng, máy chiếu", ban: [{ ngay: "2026-12-24", chu: ["# Các bước", "1 Xem lịch phòng họp ở lễ tân hoặc hỏi Phòng Hành chính.", "1 Ghi tên, giờ dùng và số người.", "1 Trả phòng đúng giờ, tắt đèn và máy chiếu."] }] },
  kiemke: { ten: "Quy trình kiểm kê sách", loai: QT, phong: "sach", ai: "nam", tk: "thư viện", ban: [{ ngay: "2026-12-23", chu: ["# Kiểm kê mỗi quý", "1 Đếm sách theo từng kệ.", "1 So với sổ mượn sách.", "1 Ghi sách thiếu hoặc hỏng vào biên bản."] }] },
  tamung: { ten: "Quy trình tạm ứng chi phí đi thực địa", loai: QT, phong: "hc", ai: "lan", tk: "tạm ứng, công tác phí, đi công tác", mt: "Các bước xin tạm ứng khi đi thực địa.", biet: ["nuoc", "ns"], ban: [
    { ngay: "2026-03-02", chu: tamUng("200.000 đồng", "400.000 đồng") }, { ngay: "2026-08-15", doi: "Thêm mẫu giấy đề nghị", chu: tamUng("200.000 đồng", "400.000 đồng", ["Mẫu giấy có trong app, tìm Giấy đề nghị tạm ứng."]) },
    { ngay: "2026-12-22", doi: "Nâng mức tạm ứng tối đa", chu: tamUng("250.000 đồng", "550.000 đồng", ["Mẫu giấy có trong app, tìm Giấy đề nghị tạm ứng."]) }] },
  muonsach: { ten: "Biểu mẫu mượn sách", loai: BM, phong: "sach", ai: "nam", tk: "thư viện", ban: [{ ngay: "2026-12-22", chu: ["# Phiếu mượn sách", "|Tên sách|Ngày mượn|Ngày trả", "| | | ", "| | | ", "Người mượn: ...................."] }] },
  xepsach: { ten: "Cách xếp sách theo chủ đề", loai: HD, phong: "sach", ai: "mai", tk: "thư viện", ban: [{ ngay: "2026-12-12", chu: ["# Thứ tự kệ", "- Kệ 1: truyện thiếu nhi.", "- Kệ 2: khoa học thường thức.", "- Kệ 3: sách cho giáo viên."] }] },
  hoanung: { ten: "Quy trình hoàn ứng sau chuyến đi", loai: QT, phong: "hc", ai: "lan", tk: "tạm ứng, quyết toán", ban: [{ ngay: "2026-12-21", chu: ["# Các bước", "1 Xếp hóa đơn theo ngày.", "1 Điền bảng kê chi phí.", "1 Nộp hồ sơ và tiền thừa trong 7 ngày sau khi về."] }] },
  chupanh: { ten: "Hướng dẫn chụp ảnh thực địa", loai: HD, phong: "nuoc", ai: "mai", tk: "hình ảnh", quanTrong: ["nuoc"], ban: [{ ngay: "2026-10-05", chu: chupAnh.slice(0, 3) }, { ngay: "2026-11-12", doi: "Thêm ảnh ví dụ", chu: chupAnh }, { ngay: "2026-12-20", doi: "Thêm cách đặt tên ảnh", chu: [...chupAnh, "- Đặt tên ảnh: điểm trường, ngày chụp."] }] },
  khaosat: { ten: "Ghi chú khảo sát hộ dân", loai: HD, phong: "nuoc", ai: "mai", pv: "bao_mat", xem: ["nuoc", "@ha"], tk: "khảo sát", biet: ["nuoc"], ban: [{ ngay: "2026-12-20", chu: ["# Ghi chú khảo sát", "- Hẹn trước với tổ trưởng.", "- Ghi số người trong hộ.", "- Hỏi nguồn nước đang dùng.", "|Hộ|Số người|Nguồn nước", "|Hộ mẫu 1|4|Giếng khoan", "|Hộ mẫu 2|6|Nước suối"] }] },
  bmtamung: { ten: "Biểu mẫu thanh toán tạm ứng", loai: BM, phong: "tc", ai: "duc", tk: "tạm ứng, thanh toán", ban: [{ ngay: "2026-12-19", chu: ["# Bảng kê thanh toán", "|Khoản|Số tiền|Số hóa đơn", "| | | ", "| | | ", "Người đề nghị: ...................."] }] },
  baocao: { ten: "Biểu mẫu báo cáo tuần", loai: BM, phong: "nuoc", ai: "nam", tk: "báo cáo, tiến độ, weekly", ban: [{ ngay: "2026-05-11", file: ["bao-cao-tuan-1", "xlsx"] }, { ngay: "2026-12-18", doi: "Thêm cột việc cần hỗ trợ", file: ["bao-cao-tuan-2", "xlsx"] }] },
  maytinh: { ten: "Quy định bảo quản máy tính", loai: CS, phong: "hc", ai: "cuong.pham", tk: "laptop", ban: [{ ngay: "2026-12-17", chu: ["- Không để máy trong xe khi rời xe.", "- Khóa màn hình khi rời bàn.", "- Máy hỏng thì báo Phòng Hành chính trong ngày."] }] },
  hoadon: { ten: "Hướng dẫn giữ hóa đơn khi đi thực địa", loai: HD, phong: "tc", ai: "duc", tk: "tạm ứng, chứng từ", ban: [{ ngay: "2026-12-15", chu: ["- Xin hóa đơn cho mọi khoản từ 200.000 đồng.", "- Chụp lại hóa đơn ngay khi nhận.", "- Ghi tên chuyến đi ở mặt sau."] }] },
  donnghi: { ten: "Đơn xin nghỉ phép", loai: BM, phong: "ns", ai: "oanh", tk: "nghỉ ốm, nghỉ phép, mẫu đơn", ban: [{ ngay: "2026-12-10", file: ["don-xin-nghi", "docx"] }] },
  hoidap: { ten: "Câu hỏi hay gặp về tạm ứng", loai: HD, phong: "hc", ai: "cuong.pham", tk: "tạm ứng", ban: [{ ngay: "2026-12-08", chu: ["# Mất hóa đơn thì sao?", "Báo Phòng Tài chính và viết giấy giải trình có trưởng phòng ký.", "# Chưa hoàn ứng chuyến trước có được tạm ứng tiếp không?", "Không. Bạn hoàn ứng xong rồi mới xin tạm ứng mới."] }] },
  thutu: { ten: "Hướng dẫn nhận thư từ", loai: HD, phong: "hc", ai: "cuong.pham", tk: "bưu điện", ban: [{ ngay: "2026-04-02", chu: ["- Thư đến được để ở lễ tân."] }, { ngay: "2026-11-11", doi: "Thêm giờ nhận thư", chu: ["- Thư đến được để ở lễ tân.", "- Nhận thư từ 08:30 đến 16:30 các ngày làm việc."] }] },
  giaydenghi: { ten: "Giấy đề nghị tạm ứng", loai: BM, phong: "hc", ai: "lan", tk: "tạm ứng, mẫu đơn", ban: [{ ngay: "2026-11-03", file: ["giay-de-nghi-tam-ung", "docx"] }] },
  xechung: { ten: "Quy định dùng xe chung", loai: CS, phong: "hc", ai: "lan", tk: "mượn xe, đặt xe", quanTrong: ["ns"], ban: [{ ngay: "2026-06-25", chu: ["- Đăng ký xe trước ít nhất một ngày làm việc.", "- Đổ đầy xăng trước khi trả xe.", "- Báo ngay khi xe hỏng hoặc va chạm."] }] },
  gioithieu: { ten: "Giới thiệu dự án", loai: HD, phong: "nuoc", ai: "nam", tk: "người mới, liên hệ", ban: [{ ngay: "2026-03-02", chu: ["# Dự án làm gì", "Dự án đưa nước sạch đến các trường học.", "- Mỗi điểm trường có một người đầu mối.", "- Lịch đi thực địa được gửi vào thứ Sáu hằng tuần."] }] },
  laymau: { ten: "Hướng dẫn lấy mẫu nước", loai: HD, phong: "nuoc", ai: "nam", giaoLai: "binh.le", tk: "mẫu nước, xét nghiệm", ban: [{ ngay: "2026-02-10", ai: "binh.le", chu: ["1 Rửa chai bằng chính nguồn nước cần lấy.", "1 Lấy đầy chai, đậy kín.", "1 Ghi nhãn: điểm trường, ngày, giờ.", "1 Gửi mẫu trong 24 giờ."] }] },
  luong: { ten: "Khung lương 2027", loai: CS, phong: "ns", ai: "ha", pv: "bao_mat", xem: ["ns"], tk: "lương, bậc lương", ban: [{ ngay: "2026-12-14", chu: ["# Khung lương (số liệu giả)", "|Bậc|Mức", "|Bậc 1|Mức mẫu A", "|Bậc 2|Mức mẫu B", "|Bậc 3|Mức mẫu C"] }] },
  dinhmuc: { ten: "Định mức chi năm 2026", loai: CS, phong: "tc", ai: "duc", pv: "bao_mat", xem: ["tc"], tk: "định mức, mức chi, ngân sách", ban: [{ ngay: "2026-12-01", chu: ["# Định mức (số liệu giả)", "|Khoản|Mức tối đa", "|Lưu trú|550.000 đồng mỗi đêm", "|Tiếp khách|Mức mẫu", "|Văn phòng phẩm|Mức mẫu"] }] },
  congno: { ten: "Bảng theo dõi công nợ quý 4", loai: BM, phong: "tc", ai: "van.ngo", pv: "gioi_han", xem: ["tc"], tk: "công nợ, chưa quyết toán", ban: [{ ngay: "2026-12-02", chu: ["|Chuyến đi|Người tạm ứng|Hạn hoàn ứng", "|Điểm trường A|Người mẫu 1|05/01/2027", "|Điểm trường B|Người mẫu 2|12/01/2027"] }] },
  nghiphep: { ten: "Chính sách nghỉ phép", loai: CS, phong: "ns", ai: "ha", tk: "nghỉ phép, phép năm, nghỉ ốm", ban: [{ ngay: "2026-11-05", chu: ["# Số ngày phép", "Mỗi người có 12 ngày phép một năm.", "# Cách xin nghỉ", "1 Điền Đơn xin nghỉ phép.", "1 Gửi trưởng phòng trước ít nhất 3 ngày."] }] },
  // Đã xóa
  lichtruc: { ten: "Lịch trực điểm trường", loai: HD, phong: "nuoc", ai: "mai", xoa: { ai: "nam", ngay: "2026-12-26 08:30", lyDo: "Trùng với lịch mới của phòng", xin: "2026-12-26 08:50" }, ban: [{ ngay: "2026-11-20", chu: ["|Tuần|Người trực", "|Tuần 1|Mai", "|Tuần 2|Hạnh"] }] },
  diem25: { ten: "Danh sách điểm trường 2025", loai: HD, phong: "nuoc", ai: "mai", xoa: { ai: "nam", ngay: "2026-12-22 14:00", lyDo: "Đã có danh sách mới" }, ban: [{ ngay: "2026-01-15", chu: ["- Điểm trường A", "- Điểm trường B"] }] },
  ghichep: { ten: "Mẫu ghi chép cũ", loai: BM, phong: "nuoc", ai: "mai", pv: "gioi_han", xem: ["nuoc"], xoa: { ai: "mai", ngay: "2026-12-12 09:00" }, ban: [{ ngay: "2026-01-20", chu: ["Ngày: ........", "Nội dung: ........"] }] },
  tet26: { ten: "Lịch nghỉ Tết 2026", loai: CS, phong: "ns", ai: "ha", xoa: { ai: "ha", ngay: "2026-12-26 08:00" }, biet: ["nuoc", "sach", "hc", "tc"], ban: [{ ngay: "2026-01-05", chu: ["Lịch nghỉ của năm trước."] }] },
  datxecu: { ten: "Quy định đặt xe cũ", loai: CS, phong: "hc", ai: "lan", xoa: { ai: "ha", ngay: "2026-12-23 16:00", lyDo: "Đã có quy định mới", xin: "2026-12-26 09:10" }, ban: [{ ngay: "2026-01-08", chu: ["Đăng ký xe bằng sổ giấy ở lễ tân."] }] },
};
for (const [ten, ai, ngay, ...chu] of [
  ["Hướng dẫn chọn điểm đặt bồn nước", "hanh.vu", "2026-09-14", "- Chọn chỗ cao, nền chắc.", "- Cách nhà vệ sinh ít nhất 10 mét."],
  ["Hướng dẫn ghi sổ vật tư", "hanh.vu", "2026-09-02", "- Ghi ngay khi nhận và khi xuất.", "- Hai người cùng ký."],
  ["Hướng dẫn bảo dưỡng máy bơm", "tu.do", "2026-08-20", "1 Ngắt điện.", "1 Vệ sinh lưới lọc.", "1 Chạy thử 5 phút."],
  ["Hướng dẫn thay lõi lọc", "tu.do", "2026-08-05", "1 Khóa van.", "1 Thay lõi mới, đúng chiều.", "1 Xả nước 10 phút."],
  ["Hướng dẫn họp với phụ huynh", "hanh.vu", "2026-07-22", "- Hẹn qua giáo viên chủ nhiệm.", "- Ghi lại câu hỏi để trả lời sau."],
  ["Hướng dẫn nghiệm thu bể nước", "tu.do", "2026-07-10", "- Thử kín trong 24 giờ.", "- Chụp ảnh bốn mặt bể."],
  ["Hướng dẫn đọc đồng hồ nước", "tu.do", "2026-05-25", "- Đọc vào ngày cuối tháng.", "- Chụp ảnh mặt đồng hồ."],
  ["Hướng dẫn liên hệ điểm trường", "hanh.vu", "2026-05-12", "- Gọi người đầu mối trước.", "- Không gọi trong giờ dạy."],
  ["Hướng dẫn vệ sinh bể chứa", "tu.do", "2026-04-20", "1 Xả cạn bể.", "1 Cọ thành bể.", "1 Tráng hai lần."],
  ["Hướng dẫn lập kế hoạch tuần", "hanh.vu", "2026-03-15", "- Gửi kế hoạch trước 16:00 thứ Sáu.", "- Mỗi việc ghi một người chịu trách nhiệm."],
] as const) TL[`hd${ngay}`] = { ten, loai: HD, phong: "nuoc", ai, tk: "nước sạch", ban: [{ ngay, chu: [...chu] }] };

const DS = Object.entries(TL);
const maTL = (m: string) => id(3, DS.findIndex(([k]) => k === m) + 1);
const maPB = (m: string, so = TL[m].ban.length) => id(4, (DS.findIndex(([k]) => k === m) + 1) * 100 + so);

/** Bỏ khoảng trắng hai đầu, vì rất dễ dính theo khi dán vào ô cài đặt trên mạng. */
const matKhauMau = () => process.env.MAT_KHAU_MAU?.trim();

/** Mỗi lần app khởi động: MAT_KHAU_MAU đã đổi thì các tài khoản dùng thử nhận mật khẩu mới và phải đăng nhập lại. Tài khoản do Phòng Nhân sự tạo không bị ảnh hưởng. */
export async function doiMatKhauMau(hoi: Hoi) {
  const mk = matKhauMau();
  if (!mk) return;
  const [cu] = await hoi<{ mat_khau: string }>("select u.mat_khau from rieng.tai_khoan u join nguoi_dung n on n.id=u.id where n.la_mau order by n.ten_dang_nhap limit 1");
  if (!cu || (await dungMatKhau(mk, cu.mat_khau))) return;
  await hoi("update rieng.tai_khoan set mat_khau=$1 where id in (select id from nguoi_dung where la_mau)", [await bamMatKhau(mk)]);
  await hoi("update phien_dang_nhap set dong_luc=now() where dong_luc is null and nguoi_id in (select id from nguoi_dung where la_mau)");
  await hoi("delete from dang_nhap_sai where ten_dang_nhap in (select ten_dang_nhap from nguoi_dung where la_mau)");
}

export async function napDuLieuMau(hoi: Hoi) {
  const mk = matKhauMau();
  if (!mk) throw new Error("CHUA_DAT_MAT_KHAU_MAU");
  const bam = await bamMatKhau(mk);
  await nap(hoi, "rieng.tai_khoan", NGUOI.map((n) => ({ id: MA[n.dn], mat_khau: n.mau ? bam : undefined })));
  await nap(hoi, "nguoi_dung", NGUOI.map((n) => ({
    id: MA[n.dn], ten: n.ten, ten_dang_nhap: n.dn, trang_thai: n.tt ?? "dang_dung", la_quan_tri: !!n.quanTri, la_mau: !!n.mau, nguoi_them: n.dn === "quantri" ? undefined : MA[n.them ? "oanh" : "quantri"],
    them_luc: luc(n.them ?? "2026-03-02"), han_mk_tam: n.tt === "cho_xac_nhan" ? new Date(Date.now() + 7 * 864e5).toISOString() : undefined, ...(n.tt === "da_xoa" ? { nguoi_xoa: MA.oanh, xoa_luc: luc("2026-12-23 14:00") } : {}),
  })));
  await nap(hoi, "thong_tin_ca_nhan", [
    { nguoi_id: MA.mai, gioi_tinh: "nu", ngay_sinh: "1996-05-12", so_dien_thoai: "0900 000 000", email: "mai@vidu.org", dia_chi: "Số 1, đường Ví Dụ", sua_luc: luc("2026-06-10") },
    { nguoi_id: MA.nam, gioi_tinh: "nam", ngay_sinh: "1990-02-03", so_dien_thoai: "0900 000 001", email: "nam@vidu.org", dia_chi: "Số 2, đường Ví Dụ", sua_luc: luc("2026-06-10") }]);
  await nap(hoi, "phong", Object.entries(PHONG).map(([k, g]) => ({ ...g, la_nhan_su: k === "ns", nguoi_them: MA.oanh, them_luc: luc("2026-03-02"), ...(k === "rung" ? { xoa_luc: luc("2026-12-20 08:45"), nguoi_xoa: MA.quantri } : {}) })));
  await nap(hoi, "thanh_vien", NGUOI.flatMap((n) => (n.phong ?? []).map(([p, v]) => ({ phong_id: PHONG[p].id, nguoi_id: MA[n.dn], vai_tro: v ?? "thanh_vien", vao_luc: luc(n.them ?? "2026-06-10") }))));

  const trong = (p: MaPhong) => NGUOI.filter((n) => !n.tt && n.phong?.some(([x]) => x === p)).map((n) => n.dn);
  await nap(hoi, "tai_lieu", DS.map(([m, d]) => ({
    id: maTL(m), ten: d.ten, loai: d.loai, mo_ta: d.mt ?? "", tu_khoa: d.tk ?? "", phong_id: PHONG[d.phong].id, pham_vi: d.pv ?? "chung", phu_trach_id: MA[d.ai], ban_hieu_luc_id: maPB(m),
    cho_giao_lai_tu: d.giaoLai ? MA[d.giaoLai] : undefined, trang_thai: d.xoa ? "chua_xuat_ban" : "xuat_ban",
    ...(d.xoa ? { nguoi_xoa: MA[d.xoa.ai], xoa_luc: luc(d.xoa.ngay), ly_do_xoa: d.xoa.lyDo ?? "", xin_dang_lai_luc: d.xoa.xin ? luc(d.xoa.xin) : undefined } : {}),
  })));
  await nap(hoi, "phien_ban", (await Promise.all(DS.map(([m, d]) => Promise.all(d.ban.map(async (b, i) => {
    const chu = b.chu ? soan([...b.chu, GIA]) : undefined;
    const ten = b.file ? `mau-${b.file[0]}.${b.file[1]}` : `soan-${maPB(m, i + 1)}.pdf`;
    return {
      id: maPB(m, i + 1), tai_lieu_id: maTL(m), so: i + 1, duong_dan_file: ten, loai_file: b.file?.[1] ?? "pdf", noi_dung_soan: chu, chu_trong_file: chu ? chuThuan(chu) : await layChu(await docFile(ten), b.file![1]),
      doi_gi: b.doi ?? "Bản đầu tiên", nguoi_dang: MA[b.ai ?? d.ai], luc: luc(b.ngay),
    };
  }))))).flat());
  await nap(hoi, "duoc_xem", DS.flatMap(([m, d]) => (d.xem ?? []).map((x) => ({ tai_lieu_id: maTL(m), ...(x.startsWith("@") ? { nguoi_id: MA[x.slice(1)] } : { phong_id: PHONG[x as MaPhong].id }) }))));
  await nap(hoi, "danh_sach_nhan", DS.flatMap(([m, d]) => [...(d.biet ?? []).map((p) => ({ tai_lieu_id: maTL(m), phong_id: PHONG[p].id, muc: "de_biet" })), ...(d.quanTrong ?? []).map((p) => ({ tai_lieu_id: maTL(m), phong_id: PHONG[p].id, muc: "can_xac_nhan" }))]));

  // Thông báo: ai cũng nhận tin của bản đang dùng, tin cũ thì coi như đã xem
  const nhan = (m: string, muc: "biet" | "quanTrong") => [...new Set((TL[m][muc] ?? []).flatMap(trong))].filter((x) => x !== TL[m].ai);
  await nap(hoi, "thong_bao", DS.flatMap(([m, d]) => {
    const cuoi = d.ban[d.ban.length - 1];
    const dong = (x: string, muc: string) => ({ nguoi_id: MA[x], loai: "ban_moi", tai_lieu_id: maTL(m), phien_ban_id: maPB(m), muc, noi_dung: cuoi.doi ?? "", luc: luc(cuoi.ngay), da_xem: cuoi.ngay < "2026-12-20" });
    return [...nhan(m, "biet").map((x) => dong(x, "de_biet")), ...nhan(m, "quanTrong").map((x) => dong(x, "can_xac_nhan")),
      ...(d.xoa ? nhan(m, "biet").map((x) => ({ nguoi_id: MA[x], loai: "het_hieu_luc", tai_lieu_id: maTL(m), phong_id: PHONG[d.phong].id, noi_dung: d.ten, luc: luc(d.xoa!.ngay) })) : [])];
  }));
  const cau = (ai: string, loai: string, khi: string, c: Record<string, string>, them: Record<string, unknown> = {}) => ({ nguoi_id: MA[ai], loai, luc: luc(khi), cau: c, ...them });
  await nap(hoi, "thong_bao", [
    cau("mai", "xoa_bai", "2026-12-26 08:30", { ma: "xoa_tai_lieu", nguoi: "Nam", ten: TL.lichtruc.ten, ly_do: TL.lichtruc.xoa!.lyDo!, tl: maTL("lichtruc") }, { phong_id: PHONG.nuoc.id }),
    cau("nam", "giao_lai", "2026-12-23 14:00", { ma: "can_giao_lai" }, { phong_id: PHONG.nuoc.id }),
    ...["ha", "oanh", "dung.khuong"].map((x) => cau(x, "ho_so_sai", "2026-12-26 10:15", { ma: "sai_thong_tin", nguoi: "Trần Thu An", noi_dung: "Tôi còn ở Dự án Thư viện xã nữa." })),
  ]);

  // Lượt đọc và xác nhận: một phần người đã xác nhận, Mai và một số người thì chưa
  const chua = new Set(["mai", "nam", "van.ngo", "hanh.vu", "dang.bui", "han.hoang", "kiet.dinh", "cong.vo", "phuc.hua", "quynh.tong"]);
  const doc: [string, string, string][] = [];
  const xn: [string, string, string][] = [];
  for (const m of ["antoan", "chupanh", "xechung"]) nhan(m, "quanTrong").filter((x) => !chua.has(x) && x !== "ha").forEach((x, i) => {
    const ngay = TL[m].ban[TL[m].ban.length - 1].ngay, khi = `${ngay} ${String(9 + Math.floor((i * 17) / 60)).padStart(2, "0")}:${String((i * 17) % 60).padStart(2, "0")}`;
    doc.push([x, m, khi]); xn.push([x, m, khi]);
  });
  for (const x of ["mai", "nam"]) doc.push([x, "gioithieu", "2026-12-23 10:05"]), doc.push([x, "chupanh", "2026-12-21 09:00"]);
  xn.push(["nam", "chupanh", "2026-12-21 09:02"]);
  for (const x of NGUOI.filter((n) => !n.tt && !n.quanTri).slice(6, 30)) doc.push([x.dn, "tamung", "2026-12-23 15:00"]), doc.push([x.dn, "phonghop", "2026-12-24 15:00"]);
  doc.push(["mai", "khaosat", "2026-12-25 09:05"], ["nam", "khaosat", "2026-12-24 10:20"], ["ha", "khaosat", "2026-12-25 09:02"], ["van.ngo", "dinhmuc", "2026-12-24 16:40"]);
  await nap(hoi, "luot_xem", doc.map(([x, m, khi]) => ({ nguoi_id: MA[x], phien_ban_id: maPB(m), tai_lieu_id: maTL(m), luc: luc(khi) })));
  await nap(hoi, "xac_nhan", xn.map(([x, m, khi]) => ({ nguoi_id: MA[x], phien_ban_id: maPB(m), luc: luc(khi) })));
  await hoi("update thong_bao set nhac_luc=$1 where muc='can_xac_nhan' and nguoi_id=$2", ["2026-12-24 15:00+07", MA["van.ngo"]]);

  await nap(hoi, "doc_truoc", [["nuoc", "gioithieu"], ["nuoc", "antoan"], ["nuoc", "tamung"], ["ns", "nghiphep"], ["ns", "antoan"]].map(([p, m], i) => ({ phong_id: PHONG[p as MaPhong].id, tai_lieu_id: maTL(m), thu_tu: i + 1 })));
  await nap(hoi, "bao_sai", [
    { tai_lieu_id: maTL("chupanh"), phong_id: PHONG.nuoc.id, nguoi_bao: MA.nam, noi_dung: "Thiếu cách đặt tên ảnh.", luc: luc("2026-12-19 14:20") },
    { tai_lieu_id: maTL("tamung"), phong_id: PHONG.hc.id, nguoi_bao: MA.mai, noi_dung: "Mức lưu trú chưa khớp với thông báo mới.", luc: luc("2026-12-23 14:20") }]);
  await nap(hoi, "ban_nhap", [
    { nguoi_id: MA.mai, ten: "Cách khảo sát hộ dân", loai: HD, phong_id: PHONG.nuoc.id, noi_dung_soan: soan(["# Việc cần làm", "- Hẹn trước với tổ trưởng", "- Ghi số người trong hộ", "- Hỏi nguồn nước đang dùng"]), luc: luc("2026-12-26 09:20") },
    { nguoi_id: MA.oanh, ten: "Hướng dẫn cho người mới", loai: HD, phong_id: PHONG.ns.id, noi_dung_soan: soan(["# Ngày đầu tiên", "- Nhận thẻ và máy tính"]), luc: luc("2026-12-25 15:00") }]);
  await nap(hoi, "sua_doi", [{ tai_lieu_id: maTL("chupanh"), nguoi_id: MA.mai, dua_tren_ban: maPB("chupanh"), ten: TL.chupanh.ten, loai: HD, tu_khoa: TL.chupanh.tk, phong_id: PHONG.nuoc.id, pham_vi: "chung", doi_noi_dung: true,
    noi_dung_soan: soan([...chupAnh, "- Đặt tên ảnh: điểm trường, ngày chụp.", "- Xóa ảnh mờ trước khi gửi."]), doi_gi: "Thêm việc xóa ảnh mờ", luc: luc("2026-12-26 09:20") }]);

  // Các đề nghị đang chờ người khác đồng ý
  await nap(hoi, "de_nghi_xoa_phong", [{ phong_id: PHONG.sach.id, nguoi_de_nghi: MA.oanh, ly_do: "Dự án đã kết thúc", luc: luc("2026-12-26 08:40") }]);
  await nap(hoi, "de_nghi_xoa_thanh_vien", [{ nguoi_bi_xoa: MA["hanh.vu"], nguoi_de_nghi: MA.oanh, ly_do: "Nghỉ việc từ 31/12", luc: luc("2026-12-26 08:45") }, { nguoi_bi_xoa: MA["hoa.nguyen"], nguoi_de_nghi: MA.ha, ly_do: "Chuyển công tác từ 01/01", luc: luc("2026-12-26 09:15") }]);
  await nap(hoi, "de_nghi_truong_phong", [{ nguoi_duoc_dat: MA["chau.ngo"], phong_id: PHONG.sach.id, nguoi_de_nghi: MA.oanh, luc: luc("2026-12-26 08:12") }]);
  await nap(hoi, "ho_so_sai", [{ nguoi_id: MA["an.tran"], noi_dung: "Tôi còn ở Dự án Thư viện xã nữa.", luc: luc("2026-12-26 10:15") }]);

  await nap(hoi, "nhat_ky", [
    ...([["mai", "Q2H8LM", "2026-12-25 09:05"], ["ha", "E9P3WX", "2026-12-25 09:02"], ["nam", "C4Y7JD", "2026-12-24 10:20"]] as const).map(([x, ma, khi]) => ({ nguoi_id: MA[x], viec: "tai_lieu.mo", tai_lieu_id: maTL("khaosat"), phien_ban_id: maPB("khaosat"), phong_id: PHONG.nuoc.id, ma_truy_vet: ma, luc: luc(khi) })),
    { nguoi_id: MA["van.ngo"], viec: "tai_lieu.mo", tai_lieu_id: maTL("dinhmuc"), phien_ban_id: maPB("dinhmuc"), phong_id: PHONG.tc.id, ma_truy_vet: "M3T8XA", luc: luc("2026-12-24 16:40") },
    { nguoi_id: MA.quantri, viec: "quyen.vai_tro", phong_id: PHONG.sach.id, chi_tiet: { nguoi: MA.nam, vai_tro: "truong_phong" }, luc: luc("2026-12-25 16:20") },
    { nguoi_id: MA.oanh, viec: "quyen.vai_tro", phong_id: PHONG.nuoc.id, chi_tiet: { nguoi: MA["an.tran"], vai_tro: "thanh_vien" }, luc: luc("2026-12-25 10:05") },
    { nguoi_id: MA.ha, viec: "quyen.cap_lai_mat_khau", chi_tiet: { nguoi: MA["cuong.pham"] }, luc: luc("2026-12-24 09:30") },
    { nguoi_id: MA.nam, viec: "quyen.xoa", chi_tiet: { nguoi: MA["binh.le"], nguoi_yeu_cau: MA.oanh, ly_do: "Nghỉ việc" }, luc: luc("2026-12-23 14:00") },
    { nguoi_id: MA.quantri, viec: "quyen.xoa_phong", phong_id: PHONG.rung.id, chi_tiet: { ten: PHONG.rung.ten, nguoi_yeu_cau: MA.quantri, ly_do: "Dự án đã kết thúc" }, luc: luc("2026-12-20 08:45") },
  ]);
  await nap(hoi, "tu_dong_nghia", [["xin tiền trước", "tạm ứng"], ["ứng tiền", "tạm ứng"], ["ứng trước", "tạm ứng"], ["xin nghỉ", "nghỉ phép"], ["hoàn tiền", "thanh toán"], ["mượn xe", "xe chung"], ["đặt xe", "xe chung"], ["nhân viên mới", "người mới"], ["phiếu xin tiền", "giấy đề nghị"]]
    .map(([a, b]) => ({ tu_thuong: a, tu_chuan: b })));
}

/** Xóa sạch rồi tạo lại dữ liệu mẫu. Cấu trúc bảng và quyền giữ nguyên. */
export async function khoiPhucDuLieuMau(hoi: Hoi) {
  await hoi(`truncate nguoi_dung,thong_tin_ca_nhan,phien_dang_nhap,phong,thanh_vien,loai_tai_lieu,tai_lieu,phien_ban,ban_nhap,sua_doi,duoc_xem,danh_sach_nhan,phien_xem,de_nghi_xoa_phong,de_nghi_truong_phong,
    de_nghi_xoa_thanh_vien,thong_bao,xac_nhan,luot_xem,ho_so_sai,doc_truoc,bao_sai,nhat_ky,tu_khong_co,tu_dong_nghia,dang_nhap_sai,rieng.tep,rieng.tep_phan,rieng.tai_khoan cascade`);
  await hoi("insert into loai_tai_lieu(ma,ten) values('quy_trinh','Quy trình'),('chinh_sach','Chính sách'),('bieu_mau','Biểu mẫu'),('huong_dan','Hướng dẫn')");
  await napDuLieuMau(hoi);
}
