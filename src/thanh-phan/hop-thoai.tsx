"use client";
import { useEffect, useId, useRef } from "react";
import { BieuTuong } from "./bieu-tuong";
import { useT } from "./ngon-ngu";

export function HopThoai({ mo, dong, tieuDe, children }: { mo: boolean; dong: () => void; tieuDe: string; children: React.ReactNode }) {
  const t = useT();
  const r = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    if (mo && !r.current?.open) r.current?.showModal();
    if (!mo) r.current?.close();
  }, [mo]);
  return (
    <dialog ref={r} aria-labelledby={id} onCancel={(e) => (e.preventDefault(), dong())} onClick={(e) => e.target === e.currentTarget && dong()} className="w-[min(560px,calc(100vw-32px))] overflow-y-auto rounded-2xl bg-white text-left text-muc">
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
