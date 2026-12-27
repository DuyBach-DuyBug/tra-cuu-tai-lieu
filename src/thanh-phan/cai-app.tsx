"use client";
import { useEffect, useState } from "react";
import { nhoDaCai } from "@/lib/thao-tac-tai-khoan";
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

const DA_CAI = /(?:^|; )da_cai=1/;
const hinh = (d: string) => <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

/**
 * Nút cài app ra màn hình chính. Android hiện khung cài của máy, iPhone hiện chỉ dẫn vì Apple không cho trang web tự cài.
 * Đã cài thì không hiện: Android tự báo. iPhone chỉ biết khi đang mở từ app, còn trong trình duyệt thì dựa vào việc người dùng bấm "Tôi đã cài xong".
 */
export function NutCaiApp({ ghiChu }: { ghiChu?: boolean }) {
  const t = useT();
  const [kieu, datKieu] = useState<"" | "ngay" | "iphone">("");
  const [mo, datMo] = useState(false);
  useEffect(() => {
    const xem = () => {
      const tuApp = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
      const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
      datKieu(tuApp ? "" : loiMoi ? "ngay" : iphone && !DA_CAI.test(document.cookie) ? "iphone" : "");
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
  const xong = async () => {
    datMo(false);
    await nhoDaCai();
    bao();
  };
  const buoc = [
    [hinh("M12 15V3M8 7l4-4 4 4M8 10H6v11h12V10h-2"), t("Bấm nút Chia sẻ của trình duyệt. Nút nằm cạnh ô địa chỉ, ở thanh dưới cùng, hoặc trong menu ba chấm, ba gạch.")],
    [hinh("M8 4h8a4 4 0 014 4v8a4 4 0 01-4 4H8a4 4 0 01-4-4V8a4 4 0 014-4M12 8.500v7M8.500 12h7"), t("Kéo xuống, chọn Thêm vào MH chính.")],
    [hinh("M5 12l5 5 9-10"), t("Bấm Thêm.")],
  ] as const;
  return (
    <div className="grid gap-1.5">
      <button type="button" className="nut nut-phu w-full" onClick={() => void bam()}><BieuTuong ten="tai" />{t("Cài app vào điện thoại")}</button>
      {ghiChu && <p className="phu text-center">{t("Lần sau mở app chỉ cần một lần bấm.")}</p>}
      <HopThoai mo={mo} dong={() => datMo(false)} tieuDe={t("Cài app trên iPhone")}>
        <p>{t("Làm 3 bước này trên trình duyệt đang dùng:")}</p>
        <ol className="grid gap-3">
          {buoc.map(([h, chu], i) => (
            <li key={i} className="flex items-center gap-3 rounded-xl bg-nhat p-3"><span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white text-nhan">{h}</span><span><b>{i + 1}.</b> {chu}</span></li>
          ))}
        </ol>
        <p className="phu">{t("Không thấy Thêm vào MH chính, ví dụ khi mở link trong Zalo? Hãy mở trang bằng trình duyệt rồi làm lại.")}</p>
        <p className="phu">{t("Lần đầu mở app từ màn hình chính, bạn đăng nhập lại một lần.")}</p>
        <div className="grid grid-cols-[auto_1fr] gap-3">
          <button type="button" className="nut nut-phu" onClick={() => datMo(false)}>{t("Đóng")}</button>
          <button type="button" className="nut nut-chinh" onClick={() => void xong()}>{t("Tôi đã cài xong")}</button>
        </div>
      </HopThoai>
    </div>
  );
}
