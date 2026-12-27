"use client";
import { type CSSProperties, type ReactNode, useState } from "react";
import { docTin } from "@/lib/thao-tac";
import Link from "@/thanh-phan/lien-ket";

/** Một tin. Bấm vào là đã đọc: dấu Chưa đọc mất ngay, không đợi máy chủ. Tin không có trang nào để mở thì bấm chỉ để đánh dấu. */
export function TinBam({ id, moi, ve, dau, style, vach, children }: { id: string; moi: boolean; ve: string | null; dau: ReactNode; style?: CSSProperties; vach?: boolean; children: ReactNode }) {
  const [vuaDoc, dat] = useState(false);
  const chua = moi && !vuaDoc;
  const lop = `grid w-full gap-1 rounded-[10px] border border-vien px-4 py-3.5 text-left text-[15px] text-muc no-underline hover:text-muc ${vach ? "border-l-8" : ""} ${chua ? "bg-white [&_.ten-tin]:font-bold" : "bg-transparent [&_.ten-tin]:font-medium"}`;
  const bam = () => {
    if (!chua) return;
    dat(true);
    void docTin(id).catch(() => {});
  };
  const than = <>{chua && dau}{children}</>;
  if (ve) return <Link href={ve} onClick={bam} data-tin={chua ? "chua" : "da"} className={`khoi ${lop}`} style={style}>{than}</Link>;
  return chua ? <button type="button" onClick={bam} data-tin="chua" className={`khoi ${lop}`} style={style}>{than}</button> : <div data-tin="da" className={lop} style={style}>{than}</div>;
}
