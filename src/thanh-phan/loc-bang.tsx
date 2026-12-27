"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useId, useRef, useState } from "react";
import { MOI_TRANG } from "@/lib/kieu";
import { useT } from "./ngon-ngu";
import { SoTrang } from "./so-trang";

const kd = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
type Dong = { chu?: string; o: React.ReactNode };
/**
 * Danh sách có sẵn mọi dòng: tìm ngay khi gõ, gõ không dấu cũng được, và chia trang. `dau` là đầu bảng, không có thì là lưới thẻ theo `lop`.
 * Số trang nằm trong địa chỉ (tham số `khoa`) nên mở một mục rồi quay lại vẫn ở đúng trang đó. Trang có hai danh sách thì mỗi danh sách một `khoa`.
 */
export function LocBang({ nhan = "", goiY, dau, dong, rong, hep, tim = true, khoa = "trang", lop = "grid gap-3", ol }: {
  nhan?: string; goiY?: string; dau?: React.ReactNode; dong: Dong[]; rong?: React.ReactNode; hep?: boolean; tim?: boolean; khoa?: string; lop?: string; ol?: boolean;
}) {
  const t = useT();
  const id = useId();
  const dauDs = useRef<HTMLDivElement>(null);
  const duong = usePathname(), thamSo = useSearchParams();
  const [q, dat] = useState("");
  const hien = q.trim() ? dong.filter((d) => kd(d.chu ?? "").includes(kd(q.trim()))) : dong;
  const so = Math.max(1, Math.ceil(hien.length / MOI_TRANG)), trang = Math.min(so, Math.max(1, Math.trunc(Number(thamSo.get(khoa))) || 1));
  const datTrang = (n: number) => {
    const p = new URLSearchParams(thamSo);
    if (n > 1) p.set(khoa, String(n));
    else p.delete(khoa);
    history.replaceState(null, "", `${duong}${p.size ? `?${p}` : ""}`);
  };
  if (!dong.length) return rong ? <div className="the phu p-5">{rong}</div> : null;
  const a = (trang - 1) * MOI_TRANG, muc = hien.slice(a, a + MOI_TRANG).map((d) => d.o), Khung = ol ? "ol" : "div";
  return (
    <div ref={dauDs} className="grid scroll-mt-6 gap-4">
      {tim && (
        <div className={`grid gap-1.5 ${hep ? "md:max-w-[480px]" : ""}`}>
          <label htmlFor={id} className="nhan-o">{nhan}</label>
          <input id={id} type="search" className="o" placeholder={goiY} value={q} onChange={(e) => (dat(e.target.value), trang > 1 && datTrang(1))} />
        </div>
      )}
      <p role="status" className={q || so > 1 ? "phu" : "sr-only"}>
        {[q && (hien.length ? t("{n} dòng khớp", { n: hien.length }) : t("Không có dòng nào khớp. Thử ít chữ hơn.")), so > 1 && t("Đang hiện {a} đến {b} trong {n}", { a: a + 1, b: a + muc.length, n: hien.length })].filter(Boolean).join(". ")}
      </p>
      {muc.length > 0 && (dau ? <table className="bang">{dau}<tbody>{muc}</tbody></table> : <Khung className={lop}>{muc}</Khung>)}
      <SoTrang trang={trang} so={so} t={t} chon={(n) => (datTrang(n), dauDs.current?.scrollIntoView({ block: "start" }))} />
    </div>
  );
}
