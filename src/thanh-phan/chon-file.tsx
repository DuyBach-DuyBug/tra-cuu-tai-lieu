"use client";
import { useRef, useState } from "react";
import { FILE_TOI_DA, type KetQua, type LoaiFile } from "@/lib/kieu";
import type { T } from "@/lib/ngon-ngu";
import { BieuTuong } from "./bieu-tuong";
import { LoiODuoi } from "./chung";
import { useT } from "./ngon-ngu";

export type FileGui = { tep: string; ten: string };
const PHAN = 3 * 1024 * 1024;

/** Chọn file là gửi lên ngay, có thanh tiến độ. Khi bấm Đăng thì file đã ở sẵn trên máy chủ. */
export function ChonFile({ id, file, chon, loi, dangGui }: { id: string; file: FileGui | null; chon: (f: FileGui | null) => void; loi?: string; dangGui: (dang: boolean) => void }) {
  const t = useT();
  const o = useRef<HTMLInputElement>(null);
  const luot = useRef(0);
  const [hong, datHong] = useState<{ ten: string; loi: string; f?: File } | null>(null);
  const [keo, datKeo] = useState(false);
  const [gui, datGui] = useState<{ ten: string; pt: number } | null>(null);
  const nhan = async (f?: File) => {
    if (!f) return;
    if (!/\.(pdf|docx|xlsx)$/i.test(f.name)) return datHong({ ten: f.name, loi: t("App chỉ nhận file PDF, DOCX hoặc XLSX.") });
    if (f.size > FILE_TOI_DA) return datHong({ ten: f.name, loi: t("File nặng {n} MB, tối đa là 10 MB. Giảm dung lượng rồi chọn lại.", { n: Math.ceil(f.size / 1024 / 1024) }) });
    const nay = ++luot.current;
    datHong(null);
    dangGui(true);
    datGui({ ten: f.name, pt: 0 });
    const kq = await guiFile(t, f, (pt) => nay === luot.current && datGui({ ten: f.name, pt }));
    if (nay !== luot.current) return;
    dangGui(false);
    datGui(null);
    if (kq.ok) chon({ tep: kq.tep, ten: f.name });
    else datHong({ ten: f.name, loi: kq.loi, f });
  };
  return (
    <div className="grid gap-2">
      <div onDragOver={(e) => (e.preventDefault(), datKeo(true))} onDragLeave={() => datKeo(false)} onDrop={(e) => (e.preventDefault(), datKeo(false), void nhan(e.dataTransfer.files[0]))}
        className={`grid min-h-[200px] content-center justify-items-center gap-2 rounded-[10px] border-2 border-dashed p-6 text-center ${keo ? "border-nhan bg-nhat" : loi ? "border-loi bg-white" : "border-vien-o bg-white"}`}>
        {gui ? (
          <div role="status" className="grid w-full max-w-[320px] gap-2">
            <p className="[overflow-wrap:anywhere]">{gui.pt < 100 ? t("Đang gửi {ten}", { ten: gui.ten }) : t("Đang xử lý file…")}</p>
            <div role="progressbar" aria-valuenow={gui.pt} aria-valuemin={0} aria-valuemax={100} aria-label={t("Đang gửi file")} className="h-2 overflow-hidden rounded bg-vien"><div className={`h-full bg-nhan ${gui.pt < 100 ? "" : "xuong-song"}`} style={{ width: `${gui.pt}%` }} /></div>
          </div>
        ) : (
          <>
            <BieuTuong ten={file ? "file" : "guiLen"} co={28} />
            {file ? <p className="font-semibold [overflow-wrap:anywhere]">{file.ten}</p> : null}
            <p>
              {!file && <span className="max-md:hidden">{t("Kéo file vào đây hoặc")} </span>}
              <button id={id} type="button" className="nut-chu justify-center" onClick={() => o.current?.click()}>{file ? t("Chọn file khác") : t("Chọn file")}</button>
            </p>
          </>
        )}
        <input ref={o} type="file" aria-label={t("File tài liệu")} className="hidden" tabIndex={-1} accept=".pdf,.docx,.xlsx" onChange={(e) => (void nhan(e.target.files?.[0]), (e.target.value = ""))} />
        <p className="phu">{t("PDF, DOCX, XLSX, tối đa 10 MB")}</p>
        <p className="phu">{t("Nếu chọn Bảo mật cao, app sẽ chuyển file thành PDF.")}</p>
      </div>
      {hong && (
        <div role="alert" className="grid justify-items-start gap-1 rounded-[10px] bg-loi-nhat p-4 text-[15px]">
          <p className="font-semibold [overflow-wrap:anywhere]">{t("Không gửi được {ten}", { ten: hong.ten })}</p><p>{hong.loi}</p>
          {hong.f && <button type="button" className="nut-chu" onClick={() => void nhan(hong.f)}>{t("Thử lại")}</button>}
        </div>
      )}
      <LoiODuoi id={`${id}-l`}>{loi}</LoiODuoi>
    </div>
  );
}

type Tra = KetQua<{ tep: string; loai: LoaiFile }>;
/** Gửi từng phần 3 MB, vì máy chủ trên mạng không nhận quá 4,5 MB một lần. */
async function guiFile(t: T, f: File, tienDo: (phanTram: number) => void): Promise<Tra> {
  const ma = crypto.randomUUID?.() ?? "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));
  const tong = Math.max(1, Math.ceil(f.size / PHAN));
  let kq: Tra = { ok: false, ma: "MANG", loi: "" };
  for (let i = 0; i < tong; i++) {
    kq = await guiPhan(t, `/api/tep?ma=${ma}&phan=${i}&tong=${tong}`, f.slice(i * PHAN, (i + 1) * PHAN), (n) => tienDo(Math.round(((i * PHAN + n) / f.size) * 100)));
    if (!kq.ok) return kq;
  }
  return kq;
}
function guiPhan(t: T, dia: string, b: Blob, tienDo: (n: number) => void): Promise<Tra> {
  return new Promise((xong) => {
    const x = new XMLHttpRequest();
    const hong = () => xong({ ok: false, ma: "MANG", loi: t("Chưa gửi được file. Kiểm tra mạng rồi thử lại.") });
    x.upload.onprogress = (e) => tienDo(e.loaded);
    x.onload = () => {
      try {
        xong(JSON.parse(x.responseText));
      } catch {
        hong();
      }
    };
    x.onerror = x.ontimeout = hong;
    x.timeout = 180_000;
    x.open("POST", dia);
    x.setRequestHeader("Content-Type", "application/octet-stream");
    x.send(b);
  });
}
