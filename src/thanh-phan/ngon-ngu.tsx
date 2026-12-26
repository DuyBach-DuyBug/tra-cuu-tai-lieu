"use client";
import { createContext, useContext, useMemo, useTransition } from "react";
import { type NgonNgu, taoT } from "@/lib/ngon-ngu";
import { datNgonNgu } from "@/lib/thao-tac-tai-khoan";
import { BieuTuong } from "./bieu-tuong";

const Khung = createContext<NgonNgu>("vi");
export const KhungNgonNgu = ({ nn, children }: { nn: NgonNgu; children: React.ReactNode }) => <Khung value={nn}>{children}</Khung>;
export const useNn = () => useContext(Khung);
export function useT() {
  const nn = useNn();
  return useMemo(() => taoT(nn), [nn]);
}

/** Nút đổi sang ngôn ngữ kia, viết bằng chính ngôn ngữ đó để ai cũng nhận ra. */
export function NutNgonNgu({ className }: { className: string }) {
  const kia = useNn() === "vi" ? "en" : "vi";
  const [dang, chay] = useTransition();
  return (
    <button type="button" lang={kia} disabled={dang} onClick={() => chay(() => datNgonNgu(kia))} className={className}>
      <BieuTuong ten="diaCau" />{kia === "en" ? "English" : "Tiếng Việt"}
    </button>
  );
}
export function ChonNgonNgu() {
  const nn = useNn();
  const [dang, chay] = useTransition();
  return (
    <div className="grid max-w-[420px] grid-cols-2 gap-1 rounded-[10px] bg-nhat p-1">
      {(["vi", "en"] as const).map((x) => (
        <button key={x} type="button" lang={x} aria-pressed={nn === x} disabled={dang} onClick={() => nn !== x && chay(() => datNgonNgu(x))} className={`min-h-11 rounded-lg border-2 font-semibold ${nn === x ? "border-nhan bg-white text-nhan" : "border-transparent"}`}>
          {x === "vi" ? "Tiếng Việt" : "English"}
        </button>
      ))}
    </div>
  );
}
