"use client";
import { useId, useState } from "react";
import { useT } from "./ngon-ngu";

const kd = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
/** Ô tìm lọc ngay các dòng đã có trên trang, gõ không dấu cũng được. `dau` là đầu bảng, mỗi dòng mang sẵn chữ để tìm. */
export function LocBang({ nhan, goiY, dau, dong, rong, hep, tim = true }: { nhan: string; goiY: string; dau?: React.ReactNode; dong: { chu: string; o: React.ReactNode }[]; rong?: React.ReactNode; hep?: boolean; tim?: boolean }) {
  const t = useT();
  const id = useId();
  const [q, dat] = useState("");
  const hien = dong.filter((d) => kd(d.chu).includes(kd(q.trim())));
  if (!dong.length) return <div className="the phu p-5">{rong}</div>;
  return (
    <div className="grid gap-4">
      {tim && (
        <div className={`grid gap-1.5 ${hep ? "md:max-w-[480px]" : ""}`}>
          <label htmlFor={id} className="nhan-o">{nhan}</label>
          <input id={id} type="search" className="o" placeholder={goiY} value={q} onChange={(e) => dat(e.target.value)} />
        </div>
      )}
      <p role="status" className={q ? "phu" : "sr-only"}>{q && (hien.length ? t("{n} dòng khớp", { n: hien.length }) : t("Không có dòng nào khớp. Thử ít chữ hơn."))}</p>
      {hien.length > 0 && (dau ? <table className="bang">{dau}<tbody>{hien.map((d) => d.o)}</tbody></table> : <div className="grid gap-3">{hien.map((d) => d.o)}</div>)}
    </div>
  );
}
