"use client";
import { LoiODuoi } from "./chung";

/** Ô nhập có nhãn, gợi ý và câu lỗi ngay dưới ô. */
export function ONhap({ id, nhan, loi, phu, batBuoc, ...p }: { id: string; nhan: string; loi?: string; phu?: string; batBuoc?: boolean } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "id">) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className={`nhan-o ${batBuoc ? "bat-buoc" : ""}`}>{nhan}</label>
      <input id={id} {...p} className="o" aria-required={batBuoc} aria-invalid={!!loi} aria-describedby={`${id}-l ${id}-p`} />
      <LoiODuoi id={`${id}-l`}>{loi}</LoiODuoi>
      {phu && <p id={`${id}-p`} className="phu">{phu}</p>}
    </div>
  );
}
export function OChon({ id, nhan, loi, batBuoc, children, ...p }: { id: string; nhan: string; loi?: string; batBuoc?: boolean } & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "id">) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className={`nhan-o ${batBuoc ? "bat-buoc" : ""}`}>{nhan}</label>
      <select id={id} {...p} className="o" aria-required={batBuoc} aria-invalid={!!loi} aria-describedby={`${id}-l`}>{children}</select>
      <LoiODuoi id={`${id}-l`}>{loi}</LoiODuoi>
    </div>
  );
}
/** Đưa con trỏ về ô có lỗi, để người dùng máy đọc màn hình và bàn phím sửa được ngay. */
export const veO = (id: string) => requestAnimationFrame(() => {
  const o = document.getElementById(id);
  o?.focus();
  o?.scrollIntoView({ block: "center" });
});
