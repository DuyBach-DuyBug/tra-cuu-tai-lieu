"use client";
import { useEffect, useState } from "react";
import { BieuTuong } from "./bieu-tuong";
import { HopThoai } from "./hop-thoai";
import { useT } from "./ngon-ngu";

type LoiMoi = Event & { prompt: () => Promise<{ outcome: "accepted" | "dismissed" }> };
// Trình duyệt chỉ báo một lần khi tải trang, giữ lại để trang nào cũng dùng được
let loiMoi: LoiMoi | null = null;
const nghe = new Set<() => void>();
const bao = () => nghe.forEach((f) => f());
if (typeof window !== "undefined") {
  addEventListener("beforeinstallprompt", (e) => (e.preventDefault(), (loiMoi = e as LoiMoi), bao()));
  addEventListener("appinstalled", () => ((loiMoi = null), bao()));
}

/** Nút cài app ra màn hình chính. Android hiện khung cài của máy, iPhone hiện chỉ dẫn vì Apple không cho trang web tự cài. Đã cài thì không hiện. */
export function NutCaiApp({ ghiChu }: { ghiChu?: boolean }) {
  const t = useT();
  const [kieu, datKieu] = useState<"" | "ngay" | "iphone">("");
  const [mo, datMo] = useState(false);
  useEffect(() => {
    const xem = () => {
      const daCai = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
      const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
      datKieu(daCai ? "" : loiMoi ? "ngay" : iphone ? "iphone" : "");
    };
    xem();
    nghe.add(xem);
    return () => void nghe.delete(xem);
  }, []);
  if (!kieu) return null;
  const bam = async () => {
    if (kieu === "iphone") return datMo(true);
    const l = loiMoi;
    loiMoi = null;
    await l?.prompt().catch(() => {});
    bao();
  };
  const buoc = [
    [<b key="c" className="text-[20px] leading-none tracking-[2px]">···</b>, t("Bấm dấu ba chấm cạnh ô địa chỉ. Không thấy thì sang bước 2.")],
    [<svg key="s" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3M8 7l4-4 4 4M8 10H6v11h12V10h-2" /></svg>, t("Bấm Chia sẻ.")],
    [<svg key="t" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8.500v7M8.500 12h7" /></svg>, t("Kéo xuống, bấm Thêm vào MH chính, rồi bấm Thêm.")],
  ] as const;
  return (
    <div className="grid gap-1.5">
      <button type="button" className="nut nut-phu w-full" onClick={() => void bam()}><BieuTuong ten="tai" />{t("Cài app vào điện thoại")}</button>
      {ghiChu && <p className="phu text-center">{t("Lần sau mở app chỉ cần một lần bấm.")}</p>}
      <HopThoai mo={mo} dong={() => datMo(false)} tieuDe={t("Cài app trên iPhone")}>
        <p>{t("iPhone không cho trang web tự cài, nên bạn làm giúp 3 bước này trong Safari:")}</p>
        <ol className="grid gap-3">
          {buoc.map(([hinh, chu], i) => (
            <li key={i} className="flex items-center gap-3 rounded-xl bg-nhat p-3"><span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white text-nhan shadow-sm">{hinh}</span><span><b>{i + 1}.</b> {chu}</span></li>
          ))}
        </ol>
        <p className="phu">{t("Lần đầu mở app từ màn hình chính, bạn đăng nhập lại một lần.")}</p>
        <button type="button" className="nut nut-chinh" onClick={() => datMo(false)}>{t("Đã hiểu")}</button>
      </HopThoai>
    </div>
  );
}
