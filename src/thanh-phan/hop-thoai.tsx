"use client";
import { useEffect, useId, useRef } from "react";
import { BieuTuong } from "./bieu-tuong";
import { useT } from "./ngon-ngu";

/** Bấm ra nền thì đóng. Kéo chuột bôi đen chữ trong ô rồi thả ở ngoài thì không tính, để không mất chữ đang gõ. */
export function HopThoai({ mo, dong, tieuDe, children }: { mo: boolean; dong: () => void; tieuDe: string; children: React.ReactNode }) {
  const t = useT();
  const r = useRef<HTMLDialogElement>(null);
  const id = useId();
  const tuNen = useRef(false);
  useEffect(() => {
    if (mo && !r.current?.open) {
      r.current?.showModal();
      r.current?.querySelector<HTMLElement>("[data-tro-truoc]")?.focus();   // showModal luôn đặt con trỏ vào nút đầu tiên, autoFocus của React không đổi được
    }
    if (!mo) r.current?.close();
  }, [mo]);
  // Hộp mở từ trong một form: Enter ở ô nhập của hộp không được gửi luôn form bên ngoài, ví dụ đăng tài liệu khi đang chèn link
  const chanEnter = (e: React.KeyboardEvent) => {
    const f = e.target instanceof HTMLInputElement ? e.target.form : null;
    if (e.key === "Enter" && f && !r.current?.contains(f)) e.preventDefault();
  };
  return (
    <dialog ref={r} aria-labelledby={id} onCancel={(e) => (e.preventDefault(), dong())} onKeyDown={chanEnter} onPointerDown={(e) => (tuNen.current = e.target === e.currentTarget)} onClick={(e) => e.target === e.currentTarget && tuNen.current && dong()} className="w-[min(560px,calc(100vw-32px))] overflow-y-auto rounded-2xl bg-white text-left text-muc">
      {mo && (
        <div className="hien grid gap-4 p-5 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 id={id} className="text-[20px] font-bold">{tieuDe}</h2>
            <button type="button" onClick={dong} aria-label={t("Đóng")} className="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-phu hover:text-muc">
              <BieuTuong ten="dong" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
