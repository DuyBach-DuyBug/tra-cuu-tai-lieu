"use client";
import { useState } from "react";
import { LoiODuoi } from "./chung";
import { useNn, useT } from "./ngon-ngu";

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
/**
 * Ngày, tháng, năm bằng ba ô chọn. Không dùng ô ngày của trình duyệt vì mỗi máy vẽ một kiểu: iPhone làm tràn khung và để trắng khi chưa chọn,
 * còn thứ tự ngày tháng thì theo ngôn ngữ của máy chứ không theo app.
 */
export function ONgay({ id, name, nhan, goc, loi }: { id: string; name: string; nhan: string; goc: string | null; loi?: string }) {
  const t = useT(), nn = useNn();
  const [v, dat] = useState(() => (goc ? goc.split("-") : ["", "", ""]));
  const nam = new Date().getFullYear();
  const ds = Array.from({ length: nam - 1929 }, (_, i) => String(nam - i));
  if (v[0] && !ds.includes(v[0])) ds.push(v[0]);
  const so = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1).padStart(2, "0"));
  const thang = (m: string) => (nn === "en" ? new Date(Date.UTC(2000, Number(m) - 1)).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }) : m);
  const o = (i: number, ten: string, muc: string[], hien = (x: string) => x) => (
    <select id={i === 2 ? id : undefined} aria-label={`${nhan}: ${ten}`} value={v[i]} className="o max-md:pr-7! max-md:pl-2.5! max-md:bg-position-[right_6px_center]!" aria-invalid={!!loi} aria-describedby={`${id}-l`} onChange={(e) => dat(v.map((x, k) => (k === i ? e.target.value : x)))}>
      <option value="">{ten}</option>
      {muc.map((x) => <option key={x} value={x}>{hien(x)}</option>)}
    </select>
  );
  return (
    <fieldset className="grid min-w-0 gap-1.5">
      <legend className="nhan-o mb-1.5">{nhan}</legend>
      <div className="grid grid-cols-[1fr_1fr_1.2fr] gap-2">{o(2, t("Ngày"), so(31))}{o(1, t("Tháng"), so(12), thang)}{o(0, t("Năm"), ds)}</div>
      <input type="hidden" name={name} value={v.some(Boolean) ? v.join("-") : ""} />
      <LoiODuoi id={`${id}-l`}>{loi}</LoiODuoi>
    </fieldset>
  );
}
/** Đưa con trỏ về ô có lỗi, để người dùng máy đọc màn hình và bàn phím sửa được ngay. */
export const veO = (id: string) => requestAnimationFrame(() => {
  const o = document.getElementById(id);
  o?.focus();
  o?.scrollIntoView({ block: "center" });
});
