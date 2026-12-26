"use client";
import Form from "next/form";
import { useRef } from "react";
import { tenLoai } from "@/lib/ngon-ngu";
import { BieuTuong } from "./bieu-tuong";
import { Chon } from "./loc-tai-lieu";
import { useT } from "./ngon-ngu";

/** Ô tìm lớn ở trang chủ và trang kết quả. Có `loc` thì hiện thêm hai bộ lọc. */
export function OTim({ q = "", loc }: { q?: string; loc?: { phong: { id: string; ten: string }[]; loai: { ma: string; ten: string }[]; chonPhong: string; chonLoai: string } }) {
  const t = useT();
  const f = useRef<HTMLFormElement>(null);
  const gui = () => f.current?.requestSubmit();
  return (
    <Form ref={f} action="/tim" role="search" className="grid gap-3">
      <div className="flex gap-3">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-phu"><BieuTuong ten="tim" /></span>
          <input type="search" name="q" key={q} defaultValue={q} maxLength={100} enterKeyHint="search" aria-label={t("Bạn cần tìm gì?")} placeholder={t("Gõ thử: xin tien truoc")} className="o h-14 border-2 border-nhan pl-12 text-[17px]" />
        </div>
        <button className="nut nut-chinh h-14 px-7 max-md:sr-only"><BieuTuong ten="tim" />{t("Tìm")}</button>
      </div>
      {loc && (
        <div className="flex flex-wrap gap-3">
          <Chon ten="phong" nhan={t("Lọc theo phòng")} tat={t("Phòng: Tất cả")} gt={loc.chonPhong} doi={gui} ds={loc.phong.map((g) => [g.id, g.ten])} />
          <Chon ten="loai" nhan={t("Lọc theo loại")} tat={t("Loại: Tất cả")} gt={loc.chonLoai} doi={gui} ds={loc.loai.map((l) => [l.ma, tenLoai(t, l.ten)])} />
        </div>
      )}
    </Form>
  );
}
