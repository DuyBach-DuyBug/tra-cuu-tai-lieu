"use client";
import { createContext, useContext, useMemo, useOptimistic, useTransition } from "react";
import { type NgonNgu, taoT } from "@/lib/ngon-ngu";
import { datNgonNgu } from "@/lib/thao-tac-tai-khoan";
import { BieuTuong } from "./bieu-tuong";
import { useCho } from "./thanh-cho";

const Khung = createContext<NgonNgu>("vi");
export const KhungNgonNgu = ({ nn, children }: { nn: NgonNgu; children: React.ReactNode }) => <Khung value={nn}>{children}</Khung>;
export const useNn = () => useContext(Khung);
export function useT() {
  const nn = useNn();
  return useMemo(() => taoT(nn), [nn]);
}

/** Ô chọn ngôn ngữ. Tên mỗi ngôn ngữ viết bằng chính ngôn ngữ đó để ai cũng nhận ra. */
export function ChonNgonNgu({ kieu = "o" }: { kieu?: "o" | "gon" | "menu" }) {
  const nn = useNn(), t = useT();
  const [chon, datChon] = useOptimistic(nn);
  const [dang, chay] = useTransition();
  useCho(dang);
  const doi = (x: NgonNgu) => chay(async () => {
    datChon(x);
    await datNgonNgu(x);
  });
  return (
    <span className={`relative flex items-center ${{ o: "w-full max-w-[420px]", gon: "self-end text-nhan", menu: "mt-auto" }[kieu]}`}>
      <span className="pointer-events-none absolute left-3.5"><BieuTuong ten="diaCau" /></span>
      <select aria-label={t("Ngôn ngữ")} disabled={dang} value={chon} onChange={(e) => doi(e.target.value as NgonNgu)}
        className={`appearance-none pr-10 pl-11 ${{ o: "o bg-none!", gon: "min-h-11 rounded-[10px] border border-vien-o bg-white text-[16px] font-semibold", menu: "min-h-12 w-full rounded-[10px] bg-transparent font-medium hover:bg-white/10" }[kieu]}`}>
        <option value="vi" lang="vi" className="bg-white text-muc">Tiếng Việt</option>
        <option value="en" lang="en" className="bg-white text-muc">English</option>
      </select>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-3.5"><path d="M6 9l6 6 6-6" /></svg>
    </span>
  );
}
