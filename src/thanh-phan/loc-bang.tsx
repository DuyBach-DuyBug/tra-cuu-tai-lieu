"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { MOI_TRANG } from "@/lib/kieu";
import { kd, khoaTim, type MayChu } from "@/lib/loc-dong";
import { useT } from "./ngon-ngu";
import { SoTrang } from "./so-trang";
import { useCho } from "./thanh-cho";

type Dong = { chu?: string; o: React.ReactNode };
/**
 * Danh sách có sẵn mọi dòng: tìm ngay khi gõ, gõ không dấu cũng được, và chia trang. `dau` là đầu bảng, không có thì là lưới thẻ theo `lop`.
 * Số trang nằm trong địa chỉ (tham số `khoa`) nên mở một mục rồi quay lại vẫn ở đúng trang đó. Trang có hai danh sách thì mỗi danh sách một `khoa`.
 * `mayChu`: danh sách dài đã được tìm và chia trang ở máy chủ bằng `locDong`, `dong` chỉ là một trang.
 */
export function LocBang({ nhan = "", goiY, dau, dong, rong, hep, tim = true, khoa = "trang", lop = "grid gap-3", ol, mayChu }: {
  nhan?: string; goiY?: string; dau?: React.ReactNode; dong: Dong[]; rong?: React.ReactNode; hep?: boolean; tim?: boolean; khoa?: string; lop?: string; ol?: boolean; mayChu?: MayChu;
}) {
  const t = useT();
  const id = useId();
  const dauDs = useRef<HTMLDivElement>(null);
  const duong = usePathname(), thamSo = useSearchParams();
  const [q, dat] = useState(mayChu?.q ?? "");
  const router = useRouter();
  const [cho, batDau] = useTransition();
  useCho(cho);
  const hen = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(hen.current), []);
  const hien = q.trim() && !mayChu ? dong.filter((d) => kd(d.chu ?? "").includes(kd(q.trim()))) : dong;
  const tong = mayChu?.tong ?? hien.length, so = Math.max(1, Math.ceil(tong / MOI_TRANG)), trang = mayChu?.trang ?? Math.min(so, Math.max(1, Math.trunc(Number(thamSo.get(khoa))) || 1));
  const datTrang = (n: number) => {
    const p = new URLSearchParams(thamSo);
    if (n > 1) p.set(khoa, String(n));
    else p.delete(khoa);
    const ve = `${duong}${p.size ? `?${p}` : ""}`;
    if (mayChu) batDau(() => router.replace(ve, { scroll: false }));
    else history.replaceState(null, "", ve);
  };
  const go = (s: string) => {
    dat(s);
    if (!mayChu) return void (trang > 1 && datTrang(1));
    clearTimeout(hen.current);
    hen.current = setTimeout(() => {
      const p = new URLSearchParams(location.search);
      p.delete(khoa);
      if (s.trim()) p.set(khoaTim(khoa), s.trim());
      else p.delete(khoaTim(khoa));
      batDau(() => router.replace(`${duong}${p.size ? `?${p}` : ""}`, { scroll: false }));
    }, 350);
  };
  if (!dong.length && !mayChu?.q && !q) return rong ? <div className="the phu p-5">{rong}</div> : null;
  const a = (trang - 1) * MOI_TRANG, muc = (mayChu ? dong : hien.slice(a, a + MOI_TRANG)).map((d) => d.o), Khung = ol ? "ol" : "div";
  return (
    <div ref={dauDs} className="grid scroll-mt-6 gap-4">
      {tim && (
        <div className={`grid gap-1.5 ${hep ? "md:max-w-[480px]" : ""}`}>
          <label htmlFor={id} className="nhan-o">{nhan}</label>
          <input id={id} type="search" className="o" placeholder={goiY} value={q} maxLength={100} onChange={(e) => go(e.target.value)} />
        </div>
      )}
      <p role="status" className={q || so > 1 ? "phu" : "sr-only"}>
        {[(mayChu ? mayChu.q : q) && (tong ? t("{n} dòng khớp", { n: tong }) : t("Không có dòng nào khớp. Thử ít chữ hơn.")), so > 1 && t("Đang hiện {a} đến {b} trong {n}", { a: a + 1, b: a + muc.length, n: tong })].filter(Boolean).join(". ")}
      </p>
      {muc.length > 0 && (dau ? <table className="bang">{dau}<tbody>{muc}</tbody></table> : <Khung className={lop}>{muc}</Khung>)}
      <SoTrang trang={trang} so={so} t={t} chon={(n) => (datTrang(n), dauDs.current?.scrollIntoView({ block: "start" }))} />
    </div>
  );
}
