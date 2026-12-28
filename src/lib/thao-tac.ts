"use server";
import { chuThuan, lamSach } from "./chu-soan";
import { layChu, nhanLoai } from "./chu-trong-file";
import { type Hoi, type Phien, voiPhien } from "./csdl";
import { banPdf, docFile, giuFile, laFileCuaToi, tenSoan } from "./kho-file";
import { type Chon, type DoiXem, type KetQua, type LoaiFile, type PhamVi, SOAN_TOI_DA } from "./kieu";
import { canMa, coChu, lam, lamTruoc, LoiO } from "./lam";
import type { T } from "./ngon-ngu";

const RONG: Chon = { phong: [], nguoi: [] };
const gon = (s: unknown, dai: number) => String(s ?? "").trim().slice(0, dai);

// ===== Đọc =====
/** Ghi lượt mở. `canLamMoi`: lần đầu mở bản này hoặc vừa đọc một tin, nên các trang đang nhớ trong trình duyệt ghi sai số chưa đọc. Tài liệu Bảo mật cao nhận về mã truy vết để in lên dấu chìm và để lấy file trong 15 phút. */
export const moTaiLieu = async (tl: string, pb: string) =>
  lam(async (hoi) => {
    canMa(tl, pb);
    const [l] = await hoi<{ moi: boolean }>("select exists(select 1 from tai_lieu where id=$1 and ban_hieu_luc_id=$2) and not exists(select 1 from luot_xem where nguoi_id=toi() and phien_ban_id=$2) moi", [tl, pb]);
    const [r] = await hoi<{ ma: string | null }>("select ghi_luot_mo($1,$2) ma", [tl, pb]);
    const [d] = await hoi<{ moi: boolean }>("select doc_tin_cua($1) moi", [tl]);
    return { ma: r.ma, luc: new Date().toISOString(), canLamMoi: l.moi || d.moi };
  }, false);
export const dongXem = async (ma: string) => lam(async (hoi) => (await hoi("select dong_xem($1)", [String(ma)]), {}), false);
export const xacNhanDaDoc = async (pb: string) => lam(async (hoi) => (canMa(pb), await hoi("select xac_nhan_da_doc($1)", [pb]), {}));
export const baoSai = async (tl: string, nd: string) => lam(async (hoi) => (canMa(tl), await hoi("select gui_bao($1,null,$2)", [tl, nd]), {}));
export const baoThieu = async (phong: string, nd: string) => lam(async (hoi) => (canMa(phong), await hoi("select gui_bao(null,$1,$2)", [phong, nd]), {}));
export const ghiTuKhongCo = async (tu: string) => lam(async (hoi) => (await hoi("select ghi_tu_khong_co($1)", [tu]), {}), false);
export const docTin = async (tin: string) => lam(async (hoi) => (canMa(tin), await hoi("select doc_tin($1)", [tin]), {}));
export const docHetTin = async () => lam(async (hoi) => (await hoi("select danh_dau_da_xem()"), {}));

// ===== Đăng và sửa tài liệu =====
/** Nội dung: chữ viết trong app, hoặc một file đã gửi lên. */
export type NoiDung = { kieu: "soan"; html: string } | { kieu: "file"; tep: string };
export type MauDang = { ten: string; loai: string; phong: string; moTa: string; pv: PhamVi | null; xem: Chon; nd: NoiDung | null };

type DaDoc = { soan: string | null; tep: string | null; kieu: LoaiFile | null; chu: string };
const KHONG_CO: DaDoc = { soan: null, tep: null, kieu: null, chu: "" };

/** Người gửi chỉ dùng được file của chính mình, hoặc file đang nằm trong tài liệu mà người đó sửa được (`choPhep`). */
async function docNoiDung(phien: Phien, nd: NoiDung | null, pv: PhamVi | null, choPhep: string[] = []): Promise<DaDoc> {
  if (!nd) return KHONG_CO;
  if (nd.kieu === "soan") {
    // Kiểm trước khi lọc: cắt bớt rồi mới lọc thì ảnh và chữ ở cuối mất mà không ai biết
    const tho = String(nd.html), soan = tho.length > SOAN_TOI_DA ? "" : lamSach(tho);
    if (tho.length > SOAN_TOI_DA || soan.length > 3_000_000) throw new LoiO("noi-dung", "Nội dung quá dài. Hãy bớt ảnh, hoặc gửi file.");
    return chuThuan(soan) || soan.includes("<img") ? { soan, tep: null, kieu: null, chu: chuThuan(soan).slice(0, 400_000) } : KHONG_CO;
  }
  if (!choPhep.includes(nd.tep) && !(await laFileCuaToi(phien.sub, nd.tep))) throw new Error("FILE_MAT");
  const tep = pv === "bao_mat" ? await banPdf(phien.sub, nd.tep) : nd.tep;
  const b = await docFile(tep);
  const kieu = nhanLoai(b);
  if (!kieu) throw new Error("FILE_SAI_LOAI");
  await giuFile(tep);
  return { soan: null, tep, kieu, chu: await layChu(b, kieu) };
}
const dsMa = (c: Chon) => {
  canMa(...c.phong, ...c.nguoi);
  return [c.phong, c.nguoi] as const;
};
const canPhamVi = (pv: unknown) => {
  if (pv !== null && pv !== "chung" && pv !== "gioi_han" && pv !== "bao_mat") throw new Error("CHUA_CHON_PHAM_VI");
};
function kiemMau(v: MauDang) {
  if (!coChu(v.ten)) throw new LoiO("ten", "Bạn chưa nhập tên tài liệu");
  if (gon(v.ten, 300).length > 200) throw new LoiO("ten", "Tên tài liệu dài tối đa 200 ký tự");
  if (!v.loai) throw new LoiO("loai", "Bạn chưa chọn loại tài liệu");
  if (!v.phong) throw new LoiO("phong", "Bạn chưa chọn phòng nào");
  canMa(v.phong);
  if (!v.pv) throw new LoiO("pv", "Bạn chưa chọn ai được xem");
  canPhamVi(v.pv);
  if (v.pv !== "chung" && !v.xem.phong.length && !v.xem.nguoi.length) throw new LoiO("xem", "Bạn chưa chọn phòng hoặc người");
}

/** `lan` là mã của lần bấm đăng. Mạng rớt sau khi máy chủ đã ghi xong, người đăng bấm lại thì nhận đúng tài liệu vừa tạo, không thành hai tài liệu. */
export async function dangTaiLieu(v: MauDang & { nhap: string | null; lan: string }) {
  return lamTruoc(
    async (phien) => {
      kiemMau(v);
      canMa(v.lan);
      const nd = await docNoiDung(phien, v.nd, v.pv);
      if (!nd.soan && !nd.tep) throw new LoiO("noi-dung", v.nd?.kieu === "file" ? "Bạn chưa chọn file" : "Bạn chưa viết nội dung");
      return nd;
    },
    async (hoi, nd) => {
      const [phong, nguoi] = dsMa(v.pv === "chung" ? RONG : v.xem), tep = nd.tep ?? `soan-${v.lan.toLowerCase()}.pdf`;
      await hoi("select pg_advisory_xact_lock(hashtext($1))", [tep]);
      const [co] = await hoi<{ id: string }>(`select d.id from phien_ban p join tai_lieu d on d.id=p.tai_lieu_id where p.duong_dan_file=$1 and p.so=1 and p.nguoi_dang=toi() and d.ten=$2 and d.phong_id=$3 and d.pham_vi=$4 and d.loai=$5 and d.tu_khoa=$6
         and array(select phong_id from duoc_xem where tai_lieu_id=d.id and phong_id is not null order by 1)=array(select distinct x from unnest($7::uuid[]) x order by 1)
         and array(select nguoi_id from duoc_xem where tai_lieu_id=d.id and nguoi_id is not null order by 1)=array(select distinct x from unnest($8::uuid[]) x order by 1)`, [tep, gon(v.ten, 200), v.phong, v.pv, v.loai, gon(v.moTa, 500), phong, nguoi]);
      if (co) return co;
      const [r] = await hoi<{ id: string }>("select dang_tai_lieu($1,$2,$3,$4,$5,$6,$7,'',$8,$9::uuid[],$10::uuid[],$11,$12) id",
        [gon(v.ten, 200), v.loai, v.phong, v.pv, tep, nd.kieu ?? "pdf", nd.chu, gon(v.moTa, 500), phong, nguoi, nd.soan, v.nhap || null]);
      return r;
    });
}
export async function luuNhap(v: MauDang & { nhap: string | null }) {
  return lamTruoc(
    (phien) => docNoiDung(phien, v.nd, null),
    async (hoi, nd) => {
      const [phong, nguoi] = dsMa(v.xem);
      canPhamVi(v.pv);
      const [r] = await hoi<{ id: string }>("select luu_ban_nhap($1,$2,$3,$4,$5,$6,$7,$8,'',$9,$10::uuid[],$11::uuid[]) id",
        [v.nhap || null, gon(v.ten, 200), v.loai || null, v.phong || null, v.pv, nd.soan, nd.tep, nd.kieu, gon(v.moTa, 500), phong, nguoi]);
      return { ...r, luc: new Date().toISOString() };
    });
}
export const xoaNhap = async (id: string) => lam(async (hoi) => (canMa(id), await hoi("select xoa_ban_nhap($1)", [id]), {}));
/** Tài liệu cùng tên mà người đăng được xem, để nhắc trước khi đăng trùng. */
export const timTrungTen = async (ten: string) =>
  lam(async (hoi) => ({ trung: (await hoi<{ id: string; ten: string; sua: boolean }>("select id,ten,sua_duoc(id) sua from tai_lieu where ten_kd=khong_dau($1) limit 1", [ten]))[0] ?? null }), false);

export type MauSua = MauDang & { taiLieu: string; ban: string; lan: number; doiNoiDung: boolean; doiGi: string };
export type NguoiNhan = { deBiet: Chon; quanTrong: Chon; imLang: boolean };

async function chuanBiSua(phien: Phien, v: MauSua, t: T) {
  kiemMau(v);
  canMa(v.taiLieu, v.ban);
  const [d] = await voiPhien(phien, (hoi) => hoi<{ file: string; loai: LoaiFile; cho: string | null }>(
    "select p.duong_dan_file file,p.loai_file loai,s.duong_dan_file cho from tai_lieu d join phien_ban p on p.id=d.ban_hieu_luc_id left join sua_doi s on s.tai_lieu_id=d.id where d.id=$1 and sua_duoc(d.id)", [v.taiLieu]));
  if (!d) throw new Error("KHONG_TIM_THAY");
  let doiGi = gon(v.doiGi, 300);
  let nd = KHONG_CO;
  if (v.doiNoiDung) {
    nd = await docNoiDung(phien, v.nd, v.pv, [d.file, d.cho ?? ""]);
    if (!nd.soan && !nd.tep) throw new LoiO("noi-dung", v.nd?.kieu === "file" ? "Bạn chưa chọn file" : "Bạn chưa viết nội dung");
  } else if (v.pv === "bao_mat" && d.loai !== "pdf") {
    // Chuyển sang Bảo mật cao thì file Word, Excel đang dùng được đổi thành PDF, tính là một phiên bản mới
    nd = await docNoiDung(phien, { kieu: "file", tep: d.file }, "bao_mat", [d.file]);
    doiGi ||= t("Chuyển sang PDF");
  }
  return { nd, doiGi };
}
async function ghiSua(hoi: Hoi, v: MauSua, { nd, doiGi }: { nd: DaDoc; doiGi: string }) {
  const [phong, nguoi] = dsMa(v.pv === "chung" ? RONG : v.xem);
  await hoi("select kiem_lan_sua($1,$2)", [v.taiLieu, v.lan]);
  const [r] = await hoi<{ lan: number }>("select luu_sua_doi($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'',$11,$12::uuid[],$13::uuid[],$14,$15) lan",
    [v.taiLieu, v.ban, gon(v.ten, 200), v.loai, v.phong, v.pv, nd.soan, nd.tep, nd.kieu, nd.chu, gon(v.moTa, 500), phong, nguoi, doiGi, v.lan]);
  return r.lan;
}
/** Nhớ người nhận cho lần xuất bản này và các lần sau. */
async function ghiNguoiNhan(hoi: Hoi, tl: string, nhan: NguoiNhan) {
  await hoi("select dat_im_lang($1,$2)", [tl, !!nhan.imLang]);
  if (nhan.imLang) return;
  for (const [muc, c] of [["de_biet", nhan.deBiet], ["can_xac_nhan", nhan.quanTrong]] as const) await hoi("select dat_nguoi_nhan($1,$2,$3::uuid[],$4::uuid[])", [tl, muc, ...dsMa(c)]);
}
export async function luuSuaDoi(v: MauSua, nhan: NguoiNhan) {
  return lamTruoc((phien, t) => chuanBiSua(phien, v, t), async (hoi, c) => {
    const lan = await ghiSua(hoi, v, c);
    await ghiNguoiNhan(hoi, v.taiLieu, nhan);
    return { lan, luc: new Date().toISOString() };
  });
}
/** Đổi người xem ở form Sửa và ở form Người được xem thì làm lần lượt, để người sau thấy thay đổi của người trước. */
const khoaNguoiXem = (hoi: Hoi, tl: string) => hoi("select pg_advisory_xact_lock(hashtext($1))", [`nguoi-xem:${tl}`]);
/** So người xem hiện nay với người xem sau khi xuất bản. Gọi sau khi đã lưu, lúc đó dòng tài liệu đang khóa nên không ai đổi chen vào. */
async function soNguoiXem(hoi: Hoi, tl: string): Promise<DoiXem | null> {
  type Ds = { pv: PhamVi; phong: string[]; nguoi: string[] };
  const [r] = await hoi<{ nay: Ds; sau: Ds; lan: DoiXem["lan"] }>(
    `select jsonb_build_object('pv',d.pham_vi,'phong',array(select phong_id from duoc_xem where tai_lieu_id=d.id and phong_id is not null order by 1),'nguoi',array(select nguoi_id from duoc_xem where tai_lieu_id=d.id and nguoi_id is not null order by 1)) nay,
     jsonb_build_object('pv',s.pham_vi,'phong',array(select distinct x from unnest(s.phong_xem) x order by 1),'nguoi',array(select distinct x from unnest(s.nguoi_xem) x order by 1)) sau,
     (select jsonb_build_object('ten',n.ten,'luc',k.luc) from nhat_ky k join nguoi_dung n on n.id=k.nguoi_id where k.tai_lieu_id=d.id and k.viec='tai_lieu.doi_pham_vi' and k.nguoi_id<>toi() order by k.luc desc limit 1) lan
     from tai_lieu d join sua_doi s on s.tai_lieu_id=d.id where d.id=$1`, [tl]);
  const mot = (x: Ds) => ({ pv: x.pv, xem: x.pv === "chung" ? RONG : { phong: x.phong, nguoi: x.nguoi } });
  const nay = mot(r.nay), sau = mot(r.sau);
  return JSON.stringify(nay) === JSON.stringify(sau) ? null : { ma: JSON.stringify([nay, sau]), nay, sau, lan: r.lan };
}
/** Xuất bản làm đổi người xem thì hỏi lại trước. `dongY` là mã của thay đổi mà người sửa đã xem và đồng ý. */
export async function xuatBanSuaDoi(v: MauSua, nhan: NguoiNhan, dongY = ""): Promise<KetQua<{ moi: boolean; so: number; soNguoi: number; luc: string }>> {
  let doiXem: DoiXem | null = null;
  const kq = await lamTruoc(
    async (phien, t) => {
      const c = await chuanBiSua(phien, v, t);
      if ((c.nd.soan || c.nd.tep) && !c.doiGi) throw new LoiO("doi-gi", "Bạn chưa ghi đã đổi gì");
      return c;
    },
    async (hoi, c) => {
      await khoaNguoiXem(hoi, v.taiLieu);
      await ghiSua(hoi, v, c);
      doiXem = await soNguoiXem(hoi, v.taiLieu);
      if (doiXem && doiXem.ma !== dongY) throw new LoiO("doi-xem", "Xuất bản sẽ đổi người xem.");
      const [s] = await hoi<{ doi: boolean }>("select doi_noi_dung doi from sua_doi where tai_lieu_id=$1", [v.taiLieu]);
      await ghiNguoiNhan(hoi, v.taiLieu, nhan);
      const soan = s.doi && !!c.nd.soan;
      await hoi("select xuat_ban_sua_doi($1,$2,$3,$4,$5)", [v.taiLieu, soan ? tenSoan() : null, soan ? "pdf" : null, soan ? c.nd.chu : null, !nhan.imLang]);
      return { moi: s.doi, ...(await banMoi(hoi, v.taiLieu, nhan.imLang || !s.doi)), luc: new Date().toISOString() };
    });
  return !kq.ok && kq.ma === "doi-xem" && doiXem ? { ...kq, doiXem } : kq;
}
export const boSuaDoi = async (tl: string) => lam(async (hoi) => (canMa(tl), await hoi("select bo_sua_doi($1)", [tl]), {}));

async function banMoi(hoi: Hoi, tl: string, imLang: boolean) {
  const [r] = await hoi<{ so: number; nguoi: number }>("select p.so,so_nguoi_bao(d.id) nguoi from tai_lieu d join phien_ban p on p.id=d.ban_hieu_luc_id where d.id=$1", [tl]);
  return { so: r?.so ?? 0, soNguoi: imLang ? 0 : (r?.nguoi ?? 0) };
}
/** Tài liệu đang ở mức Bảo mật cao mà bản cũ là Word, Excel thì bản cũ được đổi thành PDF trước khi lấy lại. */
export async function layLaiBan(tl: string, pb: string, banDangThay: string) {
  return lamTruoc(
    async (phien) => {
      canMa(tl, pb, banDangThay);
      const [p] = await voiPhien(phien, (hoi) => hoi<{ so: number; file: string }>(
        "select p.so,p.duong_dan_file file from phien_ban p join tai_lieu d on d.id=p.tai_lieu_id where p.id=$1 and d.id=$2 and sua_duoc(d.id) and d.pham_vi='bao_mat' and p.loai_file<>'pdf'", [pb, tl]));
      return p ? { so: p.so, nd: await docNoiDung(phien, { kieu: "file", tep: p.file }, "bao_mat", [p.file]) } : null;
    },
    async (hoi, c) => {
      if (c) await hoi("select thay_ban($1,$2,$3,'pdf',$4,$5)", [tl, banDangThay, c.nd.tep, c.nd.chu, `Lấy lại bản ${c.so}`]);
      else await hoi("select lay_lai_ban($1,$2)", [pb, banDangThay]);
      return banMoi(hoi, tl, false);
    });
}

const nhuNhau = (a: string[], b: string[]) => a.length === b.length && new Set([...a, ...b]).size === new Set(a).size;
/** `goc` là người xem lúc mở form. Đã có người đổi trong lúc đó thì dừng, để không mở lại quyền cho người vừa bị bỏ ra. Đổi người xem có hiệu lực ngay. File Word, Excel chuyển sang Bảo mật cao thì được đổi thành PDF trong cùng một lần. */
export async function doiNguoiXem(tl: string, pv: PhamVi, xem: Chon, goc: { pv: PhamVi; xem: Chon }) {
  return lamTruoc(
    async (phien) => {
      canMa(tl);
      canPhamVi(pv);
      if (pv !== "chung" && !xem.phong.length && !xem.nguoi.length) throw new LoiO("xem", "Bạn chưa chọn phòng hoặc người");
      const [d] = await voiPhien(phien, (hoi) => hoi<{ file: string; loai: LoaiFile; ban: string }>("select p.duong_dan_file file,p.loai_file loai,p.id ban from tai_lieu d join phien_ban p on p.id=d.ban_hieu_luc_id where d.id=$1 and quyet_nguoi_xem(d.id)", [tl]));
      if (!d) throw new Error("KHONG_TIM_THAY");
      return { ban: d.ban, nd: pv === "bao_mat" && d.loai !== "pdf" ? await docNoiDung(phien, { kieu: "file", tep: d.file }, pv, [d.file]) : null };
    },
    async (hoi, { ban, nd }, _, t) => {
      await khoaNguoiXem(hoi, tl);
      const [nay] = await hoi<{ pv: PhamVi; phong: string[]; nguoi: string[] }>(
        "select pham_vi pv,array(select phong_id from duoc_xem where tai_lieu_id=d.id and phong_id is not null) phong,array(select nguoi_id from duoc_xem where tai_lieu_id=d.id and nguoi_id is not null) nguoi from tai_lieu d where id=$1", [tl]);
      if (!nay || nay.pv !== goc.pv || !nhuNhau(nay.phong, goc.xem.phong) || !nhuNhau(nay.nguoi, goc.xem.nguoi)) throw new Error("DA_CO_NGUOI_LUU");
      if (nd) await hoi("select thay_ban($1,$2,$3,'pdf',$4,$5,false)", [tl, ban, nd.tep, nd.chu, t("Chuyển sang PDF")]);
      const [phong, nguoi] = dsMa(pv === "chung" ? RONG : xem);
      await hoi("select doi_pham_vi($1,$2,$3::uuid[],$4::uuid[])", [tl, pv, phong, nguoi]);
      return {};
    });
}

// ===== Quản lý tài liệu =====
export const nhacXacNhan = async (tl: string) => lam(async (hoi) => (canMa(tl), (await hoi<{ so: number }>("select nhac($1) so", [tl]))[0]));
export const xuLyBao = async (b: string) => lam(async (hoi) => (canMa(b), await hoi("select xu_ly_bao($1)", [b]), {}));
export const giaoPhuTrach = async (tl: string, u: string) => lam(async (hoi) => (canMa(tl, u), await hoi("select giao_phu_trach($1,$2)", [tl, u]), {}));
export const xoaTaiLieu = async (tl: string, lyDo: string) => lam(async (hoi) => (canMa(tl), await hoi("select xoa_bai($1,$2)", [tl, gon(lyDo, 300)]), {}));
export const dangLai = async (tl: string) => lam(async (hoi) => (canMa(tl), (await hoi<{ ngay: boolean }>("select dang_lai($1) ngay", [tl]))[0]));
export const huyDangLai = async (tl: string) => lam(async (hoi) => (canMa(tl), await hoi("select huy_dang_lai($1)", [tl]), {}));

// ===== Loại tài liệu =====
/** Trùng tên thì trả về loại đã có, để người đăng dùng luôn. */
export const themLoai = async (ten: string) =>
  lam(async (hoi) => {
    const [cu] = await hoi<{ ma: string; ten: string }>("select ma,ten from loai_tai_lieu where ten_kd=khong_dau($1)", [ten]);
    if (cu) return { ...cu, daCo: true };
    const [r] = await hoi<{ ma: string }>("select them_loai($1) ma", [ten]);
    return { ma: r.ma, ten: gon(ten, 50).replace(/\s+/g, " "), daCo: false };
  });
export const suaLoai = async (ma: string, ten: string) => lam(async (hoi) => (await hoi("select sua_loai($1,$2)", [ma, ten]), {}));
export const xoaLoai = async (ma: string) => lam(async (hoi) => (await hoi("select xoa_loai($1)", [ma]), {}));

// ===== Việc chờ tôi đồng ý =====
const HAM: Record<string, [dongY: string, tuChoi: string]> = {
  xoa_phong: ["dong_y_xoa_phong($1)", "dung_xoa_phong($1)"], xoa_thanh_vien: ["dong_y_xoa_thanh_vien($1)", "dung_xoa_thanh_vien($1)"],
  dat_truong_phong: ["duyet_truong_phong($1,true)", "duyet_truong_phong($1,false)"], dang_lai: ["xac_nhan_dang_lai($1,true)", "xac_nhan_dang_lai($1,false)"],
};
/** Người đề nghị gọi với dongY=false là hủy đề nghị của mình. */
export const quyetDinh = async (viec: string, id: string, dongY: boolean) =>
  lam(async (hoi) => {
    canMa(id);
    if (!Object.hasOwn(HAM, viec)) throw new Error("KHONG_TIM_THAY");
    await hoi(`select ${HAM[viec][dongY ? 0 : 1]}`, [id]);
    return {};
  });

// ===== Trang phòng =====
export const luuTrangPhong = async (phong: string, gioiThieu: string, ds: string[]) =>
  lam(async (hoi) => {
    canMa(phong, ...ds);
    await hoi("select dat_gioi_thieu($1,$2)", [phong, gioiThieu]);
    await hoi("select sap_doc_truoc($1,$2::uuid[])", [phong, [...new Set(ds)]]);
    return {};
  });
export const duaKhoiPhong = async (u: string, phong: string) => lam(async (hoi) => (canMa(u, phong), await hoi("select dua_khoi_phong($1,$2)", [u, phong]), {}));
