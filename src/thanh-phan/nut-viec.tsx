"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import type { KetQua } from "@/lib/kieu";
import { LoiBao, LoiODuoi } from "./chung";
import { HopThoai } from "./hop-thoai";
import { baoXong, useLam } from "./lam";
import { useT } from "./ngon-ngu";

/** Nút làm ngay một việc, tự khóa khi đang chạy và hiện lỗi ngay dưới nút. */
export function NutViec({ viec, xong, ve, children, className = "nut nut-phu", nhan }: { viec: () => Promise<KetQua>; xong?: string; ve?: string; children: React.ReactNode; className?: string; nhan?: string }) {
  const { dang, lam } = useLam();
  const duong = useRouter();
  const [loi, datLoi] = useState("");
  return (
    <>
      <button type="button" className={className} aria-label={nhan} disabled={dang} onClick={() => lam(viec, (kq) => {
        datLoi(kq.ok ? "" : kq.loi);
        if (!kq.ok) return;
        if (xong) baoXong(xong);
        if (ve) duong.push(ve);
      })}>{children}</button>
      {loi && <div className="basis-full"><LoiBao>{loi}</LoiBao></div>}
    </>
  );
}

/** Nút mở hộp hỏi lại. `lyDo` là có ô ghi lý do, bắt buộc hoặc không. */
export function NutXacNhan({ viec, nut, tieuDe, noiDung, dongY, lyDo, xong, ve, className = "nut nut-phu", xoa }: {
  viec: (lyDo: string) => Promise<KetQua>; nut: React.ReactNode; tieuDe: string; noiDung: React.ReactNode; dongY: string; lyDo?: boolean; xong?: string; ve?: string; className?: string; xoa?: boolean;
}) {
  const t = useT();
  const id = useId();
  const duong = useRouter();
  const { dang, lam } = useLam();
  const [mo, datMo] = useState(false);
  const [chu, datChu] = useState("");
  const [loi, datLoi] = useState("");
  const [thieu, datThieu] = useState(false);
  const chay = () => {
    if (lyDo && !chu.trim()) return datThieu(true), document.getElementById(id)?.focus();
    lam(() => viec(chu), (kq) => {
      if (!kq.ok) return datLoi(kq.loi);
      datMo(false);
      if (xong) baoXong(xong);
      if (ve) duong.push(ve);
    });
  };
  return (
    <>
      <button type="button" className={className} onClick={() => (datLoi(""), datThieu(false), datChu(""), datMo(true))}>{nut}</button>
      <HopThoai mo={mo} dong={() => datMo(false)} tieuDe={tieuDe}>
        <div className="grid gap-2">{noiDung}</div>
        {lyDo && (
          <div className="grid gap-1.5">
            <label htmlFor={id} className="nhan-o bat-buoc">{t("Lý do")}</label>
            <textarea id={id} rows={3} maxLength={300} className="o" value={chu} aria-invalid={thieu} aria-describedby={`${id}-l`} onChange={(e) => (datChu(e.target.value), datThieu(false))} />
            <LoiODuoi id={`${id}-l`}>{thieu && t("Bạn chưa ghi lý do")}</LoiODuoi>
          </div>
        )}
        <LoiBao>{loi}</LoiBao>
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="nut nut-phu" onClick={() => datMo(false)}>{t("Hủy")}</button>
          <button type="button" className={`nut ${xoa ? "nut-xoa" : "nut-chinh"}`} disabled={dang} onClick={chay}>{dongY}</button>
        </div>
      </HopThoai>
    </>
  );
}
