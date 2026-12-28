import Link from "@/thanh-phan/lien-ket";
import { mauPhong, type PhongVaiTro, TEN_VAI_TRO } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { type NgonNgu, type T, tenLoai } from "@/lib/ngon-ngu";
import type { DongTaiLieu } from "@/lib/truy-van";
import { BieuTuong, type TenBieuTuong } from "./bieu-tuong";
import { DuongDan } from "./duong-ve";

/** Đầu trang: điện thoại là dải trắng có nút lui, máy tính là đường dẫn ở trên và tiêu đề lớn. Mỗi trang chỉ có một tiêu đề chính. */
export function DauTrang({ ten, giai, phu, phai, t }: { ten: string; giai?: string; phu?: React.ReactNode; phai?: React.ReactNode; t: T }) {
  return (
    <div className="grid gap-4 md:gap-1">
      <div className="dau-dt relative -mx-5 -mt-5 flex min-h-[60px] items-center gap-1 border-b border-vien bg-white px-5 md:m-0 md:block md:min-h-0 md:border-0 md:bg-transparent md:p-0">
        <DuongDan ten={ten} />
        <div className="flex flex-wrap items-center justify-between gap-4 max-md:contents">
          <div className="flex items-center"><h1 className="max-md:text-[17px] max-md:font-semibold">{ten}</h1>{giai && <GiaiThich ten={ten} giai={giai} t={t} />}</div>
          <div className="max-md:hidden">{phai}</div>
        </div>
      </div>
      {phu && <p className="phu md:text-[16px]">{phu}</p>}
      {phai && <div className="grid md:hidden">{phai}</div>}
    </div>
  );
}
/** Trang mở một tài liệu: dải trên ghi loại trang, còn tiêu đề chính là tên tài liệu ở dưới. `day`: tên trang này trên đường dẫn. */
export function ThanhLui({ ten, day = ten }: { ten: string; day?: string }) {
  return (
    <div className="dau-dt -mx-5 -mt-5 flex min-h-[60px] items-center gap-1 border-b border-vien bg-white px-5 md:m-0 md:min-h-0 md:border-0 md:bg-transparent md:p-0">
      <DuongDan ten={day} />
      <span className="text-[17px] font-semibold md:hidden">{ten}</span>
    </div>
  );
}

/** Hàng tên cột của bảng. `viec`: thêm cột nút bấm ở cuối, tên cột chỉ máy đọc màn hình đọc. */
export const DauBang = ({ cot, viec, t }: { cot: string[]; viec?: boolean; t: T }) => (
  <thead><tr>{cot.map((c) => <th key={c} scope="col">{c}</th>)}{viec && <th scope="col"><span className="sr-only">{t("Việc làm được")}</span></th>}</tr></thead>
);
/** Hai ô Phòng và Vai trò của một người trong bảng, chỉ hiện trên máy tính. */
export const OPhongVaiTro = ({ phong, quanTri, t }: { phong: PhongVaiTro[]; quanTri: boolean; t: T }) => (
  <>
    <td className="max-md:hidden"><span className="grid justify-items-start gap-1.5">{phong.map((g) => <NhanPhong key={g.id} ten={g.ten} mau={g.mau} rieng={g.rieng_tu} t={t} />)}{!phong.length && !quanTri && <span className="phu">{t("Phòng Chung")}</span>}</span></td>
    <td className="max-md:hidden"><span className="grid gap-1.5 leading-[27px] whitespace-nowrap">{quanTri && <span>{t("Quản trị viên")}</span>}{phong.map((g) => <span key={g.id}>{t(TEN_VAI_TRO[g.vai_tro])}</span>)}</span></td>
  </>
);
/** Nút chuyển giữa hai danh sách trong cùng một trang. */
export const NutTab = ({ dang, ve, children }: { dang: boolean; ve: string; children: React.ReactNode }) => <Link href={ve} replace scroll={false} aria-current={dang ? "page" : undefined} className={`nut ${dang ? "nut-chinh" : "nut-phu"}`}>{children}</Link>;
/** Câu cho biết ai luôn xem được, dù chọn mức xem nào. */
export const luonXem = (t: T, nguoi: string, phong: string) => t(phong ? "Luôn xem được: {nguoi} và trưởng phòng {phong}." : "Luôn xem được: {nguoi} và trưởng phòng.", { nguoi, phong });

/** Dấu ? bấm vào mới hiện lời giải thích. */
export const GiaiThich = ({ ten, giai, t }: { ten: string; giai: string; t: T }) => (
  <details className="giai-thich" name="giai-thich">
    <summary aria-label={`${t("Giải thích")}: ${ten}`}><span aria-hidden="true">?</span></summary>
    <p>{giai}</p>
  </details>
);
export const TieuDeMuc = ({ ten, giai, t }: { ten: string; giai?: string; t: T }) => (
  <div className="tieu-de-muc flex items-center"><h2>{ten}</h2>{giai && <GiaiThich ten={ten} giai={giai} t={t} />}</div>
);

export const NhanPhong = ({ ten, mau, rieng, t }: { ten: string; mau: string; rieng?: boolean; t: T }) => (
  <span className="nhan text-muc" style={{ background: mauPhong(mau) }}>
    {rieng && <BieuTuong ten="khoa" co={14} />}{ten}{rieng && <span className="sr-only">, {t("phòng riêng tư")}</span>}
  </span>
);
export const NhanBaoMat = ({ t }: { t: T }) => <span className="nhan bg-muc text-white"><BieuTuong ten="khoa" co={14} />{t("Bảo mật cao")}</span>;
export const Nhan = ({ kieu, children }: { kieu: "tot" | "cho" | "den" | "cu" | "do"; children: React.ReactNode }) => (
  <span className={`nhan ${{ tot: "bg-nhat text-nhan-dam", cho: "bg-can-nhat", den: "bg-muc text-white", cu: "border border-vien bg-white text-phu", do: "bg-do text-white" }[kieu]}`}>{children}</span>
);

/** Các phòng được xem, chỉ ghi với tài liệu không phải mức Chung. Không nêu tên người được chọn riêng. */
export function phongXem(d: Pick<DongTaiLieu, "pham_vi" | "phong_xem">, t: T) {
  if (d.pham_vi === "chung") return "";
  const [a, b, ...con] = d.phong_xem;
  if (!a) return t("Người được chọn");
  return `${[a, b].filter(Boolean).join(", ")}${con.length ? ` ${t("và {n} phòng khác", { n: con.length })}` : ""}`;
}
export const ngayBan = (d: { so: number; ngay: Date | string }, t: T, nn: NgonNgu) => `${d.so === 1 ? t("Đăng") : t("Cập nhật")} ${ngay(d.ngay, nn)}`;
/** "Mai - thuộc phòng Dự án Nước sạch". Ai cũng ở phòng Chung nên không ghi phòng này, tên Chung không đặt được cho phòng khác. Phòng riêng tư mà người xem không thấy thì `phong` trống. */
export const nguoiViet = (d: { nguoi_viet: string; phong: string | null }, t: T) =>
  !d.phong || d.phong === "Chung" ? d.nguoi_viet : t(/^phòng /i.test(d.phong) ? "{ten} - thuộc {phong}" : "{ten} - thuộc phòng {phong}", { ten: d.nguoi_viet, phong: d.phong });

/** Hai dòng thông tin dưới tên tài liệu, dùng ở mọi nơi. */
export function DongThongTin({ d, t, nn }: { d: DongTaiLieu; t: T; nn: NgonNgu }) {
  return (
    <>
      <span className="block overflow-hidden">
        <span className="-ml-3.5 flex flex-wrap">
          <span className="pl-3.5">{nguoiViet(d, t)}</span>
          <span className="inline-flex whitespace-nowrap"><span className="w-3.5 text-center">·</span>{ngayBan(d, t, nn)}</span>
        </span>
      </span>
      <span className="flex items-center gap-1.5">
        {d.pham_vi === "bao_mat" && <><BieuTuong ten="khoa" co={14} /><span className="sr-only">{t("Bảo mật cao")}. </span></>}
        <span>{[phongXem(d, t), tenLoai(t, d.loai)].filter(Boolean).join(" · ")}</span>
      </span>
    </>
  );
}
/** Khối tài liệu, vạch trái theo màu của phòng. */
export function KhoiTaiLieu({ d, t, nn, tu }: { d: DongTaiLieu; t: T; nn: NgonNgu; tu?: string }) {
  return (
    <Link href={`/tai-lieu/${d.id}${tu ? `?tu=${tu}` : ""}`} className="khoi flex flex-col gap-1 rounded-[10px] border border-l-8 border-vien bg-white px-4 py-3.5 text-muc no-underline hover:text-muc" style={{ borderLeftColor: mauPhong(d.mau) }}>
      <span className="font-semibold leading-snug [overflow-wrap:anywhere]">{d.ten}</span>
      <span className="grid gap-1 text-[14px] leading-snug text-phu"><DongThongTin d={d} t={t} nn={nn} /></span>
    </Link>
  );
}

export function LoiBao({ children, tot }: { children?: React.ReactNode; tot?: boolean }) {
  if (!children) return null;
  return (
    <div role={tot ? "status" : "alert"} className={`hien flex items-start gap-2 rounded-[10px] px-4 py-3 text-[15px] ${tot ? "bg-nhat text-nhan-dam" : "bg-loi-nhat text-loi"}`}>
      <span className="mt-0.5"><BieuTuong ten={tot ? "dau" : "canhBao"} co={18} /></span>
      <span>{children}</span>
    </div>
  );
}
export const LoiODuoi = ({ id, children }: { id: string; children?: React.ReactNode }) =>
  children ? <p id={id} role="alert" className="flex items-center gap-1.5 text-[15px] font-medium text-loi"><BieuTuong ten="canhBao" co={16} />{children}</p> : null;
export const Trong = ({ tieuDe, children }: { tieuDe?: string; children: React.ReactNode }) => (
  <div className="the grid gap-1 px-5 py-5">{tieuDe && <p className="font-semibold">{tieuDe}</p>}<div className="text-phu">{children}</div></div>
);
/** Một dòng lớn bấm được, có biểu tượng và mô tả. */
export function DongMo({ ve, bt, ten, phu, so, t }: { ve: string; bt: TenBieuTuong; ten: string; phu: string; so?: number; t: T }) {
  return (
    <Link href={ve} className="the flex items-center gap-4 p-4 text-muc no-underline hover:text-muc">
      <span className="text-nhan"><BieuTuong ten={bt} co={22} /></span>
      <span className="grid flex-1 gap-0.5"><span className="font-semibold">{ten}</span><span className="text-[14px] text-phu">{phu}</span>
        {!!so && <span><Nhan kieu="do">{t("{n} đề nghị chờ bạn", { n: so })}</Nhan></span>}</span>
      <span className="text-phu"><BieuTuong ten="toi" /></span>
    </Link>
  );
}
