import Link from "@/thanh-phan/lien-ket";
import { mauPhong } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { type NgonNgu, type T, tenLoai } from "@/lib/ngon-ngu";
import type { DongTaiLieu } from "@/lib/truy-van";
import { BieuTuong, type TenBieuTuong } from "./bieu-tuong";

/** Đầu trang: điện thoại là dải trắng có nút lui, máy tính là link lui ở trên và tiêu đề lớn. Mỗi trang chỉ có một tiêu đề chính. */
export function DauTrang({ ten, ve, veTen, phu, phai, t }: { ten: string; ve?: string; veTen?: string; phu?: React.ReactNode; phai?: React.ReactNode; t: T }) {
  return (
    <div className="grid gap-4 md:gap-1">
      <div className="dau-dt -mx-5 -mt-5 flex min-h-[60px] items-center gap-1 border-b border-vien bg-white px-5 md:m-0 md:block md:min-h-0 md:border-0 md:bg-transparent md:p-0">
        {ve && <Lui ve={ve} ten={veTen ?? ""} t={t} />}
        <div className="flex flex-wrap items-center justify-between gap-4 max-md:contents">
          <h1 className="max-md:text-[17px] max-md:font-semibold">{ten}</h1>
          <div className="max-md:hidden">{phai}</div>
        </div>
      </div>
      {phu && <p className="phu md:text-[16px]">{phu}</p>}
      {phai && <div className="grid md:hidden">{phai}</div>}
    </div>
  );
}
function Lui({ ve, ten, t }: { ve: string; ten: string; t: T }) {
  return (
    <Link href={ve} aria-label={`${t("Quay lại")}: ${ten}`} className="-ml-3 flex h-11 min-w-11 items-center justify-center text-muc max-md:no-underline md:ml-0 md:inline-flex md:justify-start md:gap-1 md:text-[15px] md:font-semibold md:text-nhan">
      <BieuTuong ten="lui" co={20} />
      <span className="hidden md:inline">{ten}</span>
    </Link>
  );
}
/** Trang mở một tài liệu: dải trên ghi loại trang, còn tiêu đề chính là tên tài liệu ở dưới. */
export function ThanhLui({ ten, ve, veTen, t }: { ten: string; ve: string; veTen: string; t: T }) {
  return (
    <div className="dau-dt -mx-5 -mt-5 flex min-h-[60px] items-center gap-1 border-b border-vien bg-white px-5 md:m-0 md:min-h-0 md:border-0 md:bg-transparent md:p-0">
      <Lui ve={ve} ten={veTen} t={t} />
      <span className="text-[17px] font-semibold md:hidden">{ten}</span>
    </div>
  );
}

/** Tiêu đề mục kèm dấu ? bấm vào mới hiện lời giải thích. */
export function TieuDeMuc({ ten, giai, t }: { ten: string; giai?: string; t: T }) {
  return (
    <div className="tieu-de-muc flex items-center">
      <h2>{ten}</h2>
      {giai && (
        <details className="giai-thich" name="giai-thich">
          <summary aria-label={`${t("Giải thích")}: ${ten}`}><span aria-hidden="true">?</span></summary>
          <p>{giai}</p>
        </details>
      )}
    </div>
  );
}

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
export const nguoiViet = (d: { nguoi_viet: string; phong: string | null }) => `${d.nguoi_viet}${d.phong ? ` (${d.phong})` : ""}`;

/** Hai dòng thông tin dưới tên tài liệu, dùng ở mọi nơi. */
export function DongThongTin({ d, t, nn }: { d: DongTaiLieu; t: T; nn: NgonNgu }) {
  return (
    <>
      <span className="block overflow-hidden">
        <span className="-ml-3.5 flex flex-wrap">
          <span className="pl-3.5">{nguoiViet(d)}</span>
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
