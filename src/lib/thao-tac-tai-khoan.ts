"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { type Hoi, voiMayChu, voiPhien } from "./csdl";
import { dungMa, type KetQua, type LoaiPhong, type MauPhong, TEN_GIOI_TINH, TEN_VAI_TRO, type TrangThai, type VaiTro } from "./kieu";
import { canMa, coChu, lam, lamTruoc, LoiO } from "./lam";
import { baoLoi, dichLoi } from "./loi";
import { bamMatKhau, dungMatKhau, matKhauTam } from "./mat-khau";
import type { NgonNgu } from "./ngon-ngu";
import { layNgonNgu, layT, nhoNgonNgu } from "./ngon-ngu-may-chu";
import { canNguoiCho, docPhien, ghiCookie } from "./phien";

const SAI = "Tên đăng nhập hoặc mật khẩu chưa đúng.";
/** Chỉ nhận đường dẫn trong app. Trình duyệt bỏ qua ký tự tab và xuống dòng, coi \\ như /, nên phải đọc địa chỉ đúng cách trình duyệt đọc rồi mới so. */
const trongApp = (tiep: string) => {
  const goc = "http://trong-app", u = tiep.startsWith("/") && URL.canParse(tiep, goc) ? new URL(tiep, goc) : null;
  return u?.origin === goc && !u.pathname.startsWith("//") && !u.pathname.startsWith("/dang-nhap") ? `${u.pathname}${u.search}` : "/";
};
const DA_CHON = "ngon_ngu_vua_chon";

export async function dangNhap(_: { loi: string; ten: string }, form: FormData): Promise<{ loi: string; ten: string }> {
  const t = await layT();
  const ten = String(form.get("ten") ?? "").trim().toLowerCase().slice(0, 50);
  const mk = String(form.get("mk") ?? "").slice(0, 200);
  if (!ten || !mk) return { loi: t("Hãy nhập tên đăng nhập và mật khẩu."), ten };

  let tk: { cho: number; dung?: boolean; n?: { id: string; mk: string | null; tt: TrangThai; het: boolean; nn: NgonNgu } };
  try {
    tk = await voiMayChu(async (hoi) => {
      // Mỗi tài khoản kiểm tra lần lượt từng lần. Nhờ vậy gửi nhiều mật khẩu cùng một lúc vẫn chỉ thử được năm lần
      await hoi("select pg_advisory_xact_lock(hashtext('dang-nhap:'||$1))", [ten]);
      const [{ cho }] = await hoi<{ cho: number }>("select cho_dang_nhap($1) cho", [ten]);
      if (cho > 0) return { cho };
      const [n] = await hoi<NonNullable<typeof tk.n>>(
        `select n.id,u.mat_khau mk,n.trang_thai tt,n.ngon_ngu nn,n.trang_thai='cho_xac_nhan' and coalesce(n.han_mk_tam,'-infinity')<now() het
         from nguoi_dung n join rieng.tai_khoan u on u.id=n.id where n.ten_dang_nhap=$1`, [ten]);
      const dung = ((await dungMatKhau(mk, n?.mk)) || (mk !== mk.trim() && (await dungMatKhau(mk.trim(), n?.mk)))) && n?.tt !== "da_xoa";
      await hoi("select ghi_dang_nhap($1,$2)", [ten, dung]);
      return { cho, dung, n };
    });
  } catch (e) {
    console.error(e);
    const { message, code } = e as Error & { code?: string };
    if (message === "CHUA_DAT_MAT_KHAU_MAU") return { loi: t("App chưa cài xong: hãy đặt biến MAT_KHAU_MAU rồi chạy lại."), ten };
    if (message === "CHUA_NOI_DATABASE") return { loi: t("App chưa cài xong: hãy nối database Supabase với dự án trên Vercel rồi Redeploy."), ten };
    // Mã lỗi ngắn, không có địa chỉ hay mật khẩu, để người cài app biết hỏng ở đâu
    return { loi: `${t("Chưa kết nối được dữ liệu. Bạn thử lại sau ít phút.")}${/^[A-Z0-9_]{3,40}$/.test(code ?? "") ? ` (${code})` : ""}`, ten };
  }
  if (tk.cho > 0) return { loi: t("Bạn đã nhập sai nhiều lần. Hãy thử lại sau {giay} giây.", { giay: tk.cho }), ten };

  if (!tk.dung || !tk.n) return { loi: t(SAI), ten };
  if (tk.n.het) return { loi: t("Mật khẩu tạm đã hết hạn. Hãy nhờ Phòng Nhân sự cấp lại."), ten };

  const phien = { sub: tk.n.id, sid: randomUUID() };
  // Vừa chọn ngôn ngữ ở trang đăng nhập thì giữ lựa chọn đó, không thì theo ngôn ngữ đã lưu của tài khoản
  const kho = await cookies();
  const nn = kho.has(DA_CHON) ? await layNgonNgu() : tk.n.nn;
  try {
    await voiPhien(phien, async (hoi) => {
      await hoi("select mo_phien()");
      if (nn !== tk.n!.nn && tk.n!.tt === "dang_dung") await hoi("select dat_ngon_ngu($1)", [nn]);
    });
  } catch {
    return { loi: t(SAI), ten };
  }
  kho.delete(DA_CHON);
  await nhoNgonNgu(nn);
  await ghiCookie(phien);
  redirect(tk.n.tt === "cho_xac_nhan" ? "/kich-hoat" : trongApp(String(form.get("tiep") ?? "/")));
}

export async function datNgonNgu(nn: NgonNgu) {
  const moi = nn === "en" ? "en" : "vi";
  await nhoNgonNgu(moi);
  const phien = await docPhien();
  const daLuu = phien ? await voiPhien(phien, async (hoi) => {
    const [r] = await hoi<{ u: string | null }>("select toi() u");
    if (r.u) await hoi("select dat_ngon_ngu($1)", [moi]);
    return !!r.u;
  }) : false;
  if (!daLuu) (await cookies()).set(DA_CHON, "1", { sameSite: "lax", path: "/", maxAge: 3600 });
  revalidatePath("/", "layout");
}

export async function baoHoSoSai(noiDung: string): Promise<KetQua> {
  const phien = await canNguoiCho();
  const t = await layT();
  if (!noiDung.trim()) return baoLoi(t, "THIEU_NOI_DUNG", "Bạn chưa ghi chỗ chưa đúng");
  try {
    await voiPhien(phien, (hoi) => hoi("select bao_ho_so_sai($1)", [noiDung]));
    return { ok: true };
  } catch (e) {
    return dichLoi(t, e);
  }
}

export async function datMatKhau(moi: string, lai: string): Promise<KetQua> {
  const phien = await canNguoiCho();
  const t = await layT();
  if (moi.trim().length < 8) return baoLoi(t, "NGAN", "Mật khẩu cần từ 8 ký tự.");
  if (moi.length > 64) return baoLoi(t, "DAI", "Mật khẩu dài tối đa 64 ký tự.");
  if (moi !== lai) return baoLoi(t, "KHAC", "Hai ô mật khẩu chưa giống nhau.");
  try {
    const bam = await bamMatKhau(moi);
    await voiMayChu(async (hoi) => {
      const [u] = await hoi<{ mk: string }>("select mat_khau mk from rieng.tai_khoan where id=$1", [phien.sub]);
      if (await dungMatKhau(moi, u?.mk)) throw new LoiO("TRUNG", "Mật khẩu mới phải khác mật khẩu tạm.");
      await hoi("select kich_hoat($1)", [phien.sub]);
      await hoi("update rieng.tai_khoan set mat_khau=$2 where id=$1", [phien.sub, bam]);
      // Máy khác đã vào bằng mật khẩu tạm thì bị đăng xuất, kể cả máy của người cấp mật khẩu
      await hoi("update phien_dang_nhap set dong_luc=now() where nguoi_id=$1 and id<>$2 and dong_luc is null", [phien.sub, phien.sid]);
    });
    const nn = await layNgonNgu();
    if (nn !== "vi") await voiPhien(phien, (hoi) => hoi("select dat_ngon_ngu($1)", [nn]));
  } catch (e) {
    if (e instanceof LoiO) return baoLoi(t, e.o, e.cau);
    if ((e as Error).message === "DANG_NHAP_SAI") return baoLoi(t, "HET_HAN", "Mật khẩu tạm không còn dùng được. Hãy nhờ Phòng Nhân sự cấp lại.");
    return dichLoi(t, e);
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function suaHoSo(v: { gioiTinh: string; ngaySinh: string; sdt: string; email: string; diaChi: string }) {
  return lam(async (hoi) => {
    if (v.gioiTinh && !Object.hasOwn(TEN_GIOI_TINH, v.gioiTinh)) throw new Error("THIEU_THONG_TIN");
    const homNay = new Date().toISOString().slice(0, 10);
    if (v.ngaySinh && (!/^\d{4}-\d\d-\d\d$/.test(v.ngaySinh) || v.ngaySinh < "1900-01-01" || v.ngaySinh > homNay || new Date(`${v.ngaySinh}T00:00:00Z`).getUTCDate() !== Number(v.ngaySinh.slice(8)))) throw new LoiO("ngay-sinh", "Ngày sinh chưa đúng");
    if (v.sdt.trim() && !/^[0-9+().\s-]{6,20}$/.test(v.sdt.trim())) throw new LoiO("sdt", "Số điện thoại chưa đúng");
    if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) throw new LoiO("email", "Email chưa đúng");
    await hoi("select sua_thong_tin($1,$2,$3,$4,$5)", [v.gioiTinh || null, v.ngaySinh || null, v.sdt, v.email.slice(0, 200), v.diaChi.slice(0, 300)]);
    return {};
  });
}

// ===== Thành viên và phòng. Quyền được kiểm tra trong từng hàm của cơ sở dữ liệu =====
export type VaiPhong = { phong: string; vaiTro: VaiTro };
export type CanBanGiao = { phong_id: string; phong: string; so: number; duoc: boolean; nguoi: { id: string; ten: string; nhan_su: boolean }[] };
const kiemVai = (q: VaiPhong[]) => {
  if (!q.length) throw new LoiO("phong", "Bạn chưa chọn phòng nào");
  if (!q.every((x) => dungMa(x.phong) && Object.hasOwn(TEN_VAI_TRO, x.vaiTro)) || new Set(q.map((x) => x.phong)).size !== q.length) throw new Error("THIEU_THONG_TIN");
};
const kiemTen = (ten: string) => {
  if (!coChu(ten)) throw new LoiO("ten", "Bạn chưa nhập họ tên");
  if (ten.trim().length > 100) throw new LoiO("ten", "Họ tên dài tối đa 100 ký tự");
};
const datMk = async (u: string, mk: string) => {
  const bam = await bamMatKhau(mk);
  await voiMayChu((hoi) => hoi("update rieng.tai_khoan set mat_khau=$2 where id=$1", [u, bam]));
};

export async function taoTaiKhoan(v: { ten: string; tenDangNhap: string; vai: VaiPhong[] }) {
  const u = randomUUID(), mk = matKhauTam(), dn = v.tenDangNhap.trim().toLowerCase();
  let daTao = false;
  const kq = await lamTruoc(
    async (phien) => {
      kiemTen(v.ten);
      if (!/^[a-z0-9._-]{2,50}$/.test(dn)) throw new LoiO("dn", "Tên đăng nhập dài 2 đến 50 ký tự, chỉ gồm chữ không dấu, số, dấu chấm, gạch ngang.");
      kiemVai(v.vai);
      const [q] = await voiPhien(phien, (hoi) => hoi<{ duoc: boolean }>("select quan_ly_thanh_vien() duoc"));
      if (!q.duoc) throw new Error("KHONG_CO_QUYEN");
      await voiMayChu((hoi) => hoi("insert into rieng.tai_khoan(id) values($1)", [u]));
      daTao = true;
      await datMk(u, mk);
    },
    async (hoi) => {
      const [r] = await hoi<{ k: string }>("select tao_ho_so($1,$2,$3,$4::uuid[],$5::text[]::vai_tro[]) k", [u, v.ten, dn, v.vai.map((x) => x.phong), v.vai.map((x) => x.vaiTro)]);
      return { mk, tenDangNhap: dn, choDuyet: r.k === "cho_duyet" };
    });
  if (!kq.ok && daTao) await voiMayChu((hoi) => hoi("delete from rieng.tai_khoan where id=$1", [u]));
  return kq;
}

type MauTaiKhoan = { ten: string; vai: VaiPhong[]; quanTri: boolean | null };
/** `goc` là thông tin lúc mở form. Chỉ ghi những gì người sửa đã đổi, để không xóa mất thay đổi người khác vừa lưu trong lúc form đang mở. */
export const luuTaiKhoan = async (u: string, v: MauTaiKhoan, goc: MauTaiKhoan) =>
  lam(async (hoi) => {
    canMa(u);
    kiemTen(v.ten);
    await hoi("select pg_advisory_xact_lock(hashtext($1))", [`thanh-vien:${u}`]);
    const [n] = await hoi<{ ten: string; qt: boolean }>("select ten,la_quan_tri qt from nguoi_dung where id=$1", [u]);
    if (!n) throw new Error("KHONG_TIM_THAY");
    if (!(v.quanTri ?? n.qt)) kiemVai(v.vai);
    if (goc.ten !== v.ten && n.ten !== v.ten.trim()) await hoi("select sua_ten($1,$2)", [u, v.ten]);
    if (v.quanTri !== null && v.quanTri !== goc.quanTri && v.quanTri !== n.qt) await hoi("select dat_quan_tri($1,$2)", [u, v.quanTri]);
    const cu = await hoi<{ phong_id: string; vai_tro: VaiTro }>("select m.phong_id,m.vai_tro from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null where m.nguoi_id=$1", [u]);
    // Hai người cùng bỏ mỗi người một phòng thì không để người này đứng ngoài mọi phòng
    const bo = (id: string) => goc.vai.some((q) => q.phong === id) && !v.vai.some((q) => q.phong === id);
    const them = v.vai.some((q) => !goc.vai.some((c) => c.phong === q.phong && c.vaiTro === q.vaiTro));
    if (cu.some((c) => bo(c.phong_id)) && !them && cu.every((c) => bo(c.phong_id)) && !(v.quanTri ?? n.qt)) throw new Error("DA_CO_NGUOI_LUU");
    let choDuyet = false;
    // Thêm phòng mới trước rồi mới bỏ phòng cũ, để người này không có lúc nào đứng ngoài mọi phòng
    for (const q of v.vai)
      if (!goc.vai.some((c) => c.phong === q.phong && c.vaiTro === q.vaiTro) && !cu.some((c) => c.phong_id === q.phong && c.vai_tro === q.vaiTro)) choDuyet = (await hoi<{ k: string }>("select dat_vai_tro($1,$2,$3) k", [u, q.phong, q.vaiTro]))[0].k === "cho_duyet" || choDuyet;
    for (const c of cu) if (bo(c.phong_id)) await hoi("select dat_vai_tro($1,$2,null)", [u, c.phong_id]);
    await hoi("select xu_ly_ho_so_sai($1)", [u]);
    return { choDuyet };
  });

/** Mở lại tài khoản bằng mật khẩu tạm: khi quên mật khẩu, hoặc khi khôi phục người đã xóa. */
async function capMatKhau(u: string, cau: string) {
  const mk = matKhauTam();
  const kq = await lam(async (hoi) => (canMa(u), await hoi(cau, [u]), { mk }));
  if (kq.ok) await datMk(u, mk);
  return kq;
}
export const capLaiMatKhau = async (u: string) => capMatKhau(u, "select cap_lai_mat_khau($1)");
export const khoiPhucThanhVien = async (u: string) => capMatKhau(u, "select khoi_phuc_thanh_vien($1)");
export const xoaThanhVien = async (u: string, lyDo: string) =>
  lam(async (hoi) => (canMa(u), (await hoi<{ xong: boolean }>("select xoa_thanh_vien($1,$2) xong", [u, lyDo.slice(0, 300)]))[0]));

export const banGiao = async (u: string, phong: string, nhan: string) =>
  lam(async (hoi) => (canMa(u), canMa(phong), canMa(nhan), (await hoi<{ so: number }>("select ban_giao($1,$2,$3) so", [u, phong, nhan]))[0]));

export type MauPhongMoi = { ten: string; loai: LoaiPhong; mau: MauPhong; rieng: boolean; truong: string };
const kiemPhong = (v: MauPhongMoi) => {
  if (!coChu(v.ten)) throw new LoiO("ten", "Bạn chưa nhập tên phòng");
  if (v.ten.trim().length > 100) throw new LoiO("ten", "Tên phòng dài tối đa 100 ký tự");
};
const datTruong = async (hoi: Hoi, phong: string, truong: string) => {
  if (!truong) return false;
  canMa(truong);
  return (await hoi<{ k: string }>("select dat_vai_tro($1,$2,'truong_phong',true) k", [truong, phong]))[0].k === "cho_duyet";
};
export const themPhong = async (v: MauPhongMoi) =>
  lam(async (hoi) => {
    kiemPhong(v);
    const [r] = await hoi<{ id: string }>("select them_phong($1,$2,$3,$4) id", [v.ten, v.loai, v.mau, v.rieng]);
    return { ...r, choDuyet: await datTruong(hoi, r.id, v.truong) };
  });
/** `goc` là thông tin lúc mở form. Ô nào người sửa không đổi thì giữ đúng giá trị hiện nay trong database. */
export const suaPhong = async (id: string, v: MauPhongMoi, goc: MauPhongMoi) =>
  lam(async (hoi) => {
    canMa(id);
    kiemPhong(v);
    const [nay] = await hoi<{ ten: string; loai: LoaiPhong; mau: MauPhong }>("select ten,loai,mau from phong where id=$1 and xoa_luc is null", [id]);
    if (!nay) throw new Error("KHONG_TIM_THAY");
    const moi = <K extends "ten" | "loai" | "mau">(o: K) => (v[o] === goc[o] ? nay[o] : v[o]);
    await hoi("select sua_phong($1,$2,$3,$4,$5)", [id, moi("ten"), moi("loai"), moi("mau"), v.rieng === goc.rieng ? null : v.rieng]);
    return { choDuyet: v.truong !== goc.truong ? await datTruong(hoi, id, v.truong) : false };
  });
export const xoaPhong = async (id: string, lyDo: string) =>
  lam(async (hoi) => (canMa(id), { cho: !!(await hoi<{ d: string | null }>("select xoa_phong($1,$2) d", [id, lyDo.slice(0, 300)]))[0].d }));
export const khoiPhucPhong = async (id: string, ten: string) => lam(async (hoi) => (canMa(id), await hoi("select khoi_phuc_phong($1,$2)", [id, ten.trim().slice(0, 100)]), {}));
