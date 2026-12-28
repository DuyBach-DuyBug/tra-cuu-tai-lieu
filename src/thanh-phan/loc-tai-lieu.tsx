"use client";
import Form from "next/form";
import { useEffect, useRef } from "react";
import { tenLoai } from "@/lib/ngon-ngu";
import { useT } from "./ngon-ngu";

export function LocTaiLieu({ goc, q, phong, chonPhong, loai, chonLoai, an }: { goc: string; an?: Record<string, string>; q: string; phong?: { id: string; ten: string }[]; chonPhong: string; loai?: { ma: string; ten: string }[]; chonLoai: string }) {
  const t = useT();
  const f = useRef<HTMLFormElement>(null);
  const hen = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(hen.current), []);
  const gui = () => f.current?.requestSubmit();
  return (
    <Form ref={f} action={goc} replace scroll={false} role="search" className="flex flex-wrap gap-3">
      {Object.entries(an ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <input type="search" name="q" defaultValue={q} maxLength={100} aria-label={t("Tìm tài liệu")} placeholder={t("Tên tài liệu, người viết hoặc từ khóa")} className="o min-w-0 flex-[1_1_280px]"
        onChange={() => { clearTimeout(hen.current); hen.current = setTimeout(gui, 350); }} />
      {phong && <Chon ten="phong" nhan={t("Lọc theo phòng")} tat={t("Phòng: Tất cả")} gt={chonPhong} doi={gui} ds={phong.map((g) => [g.id, g.ten])} />}
      {loai && <Chon ten="loai" nhan={t("Lọc theo loại")} tat={t("Loại: Tất cả")} gt={chonLoai} doi={gui} ds={loai.map((l) => [l.ma, tenLoai(t, l.ten)])} />}
    </Form>
  );
}
export const Chon = ({ ten, nhan, tat, gt, doi, ds }: { ten: string; nhan: string; tat: string; gt: string; doi: () => void; ds: string[][] }) => (
  <select name={ten} aria-label={nhan} key={gt} defaultValue={gt} onChange={doi} className="o min-w-[140px] flex-1 max-md:pr-7! max-md:pl-3! max-md:bg-position-[right_8px_center]! md:max-w-[240px]">
    <option value="">{tat}</option>
    {ds.map(([v, c]) => <option key={v} value={v}>{c}</option>)}
  </select>
);
