"use client";
import Link from "@/thanh-phan/lien-ket";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { xoaTaiLieu } from "@/lib/thao-tac";
import { LoiBao } from "@/thanh-phan/chung";
import { baoXong, useLam } from "@/thanh-phan/lam";
import { useT } from "@/thanh-phan/ngon-ngu";
import { ONhap, veO } from "@/thanh-phan/o-nhap";

export function FormXoa({ id, batBuoc }: { id: string; batBuoc: boolean }) {
  const t = useT();
  const duong = useRouter();
  const { dang, lam } = useLam();
  const [lyDo, datLyDo] = useState("");
  const [loi, datLoi] = useState({ o: "", chung: "" });
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => {
      e.preventDefault();
      if (batBuoc && !lyDo.trim()) return datLoi({ o: t("Bạn chưa ghi lý do"), chung: "" }), veO("ly-do");
      lam(() => xoaTaiLieu(id, lyDo), (kq) => {
        if (!kq.ok) return datLoi({ o: "", chung: kq.loi });
        baoXong(t("Đã xóa tài liệu"));
        duong.replace(batBuoc ? "/" : "/viec/da-xoa");
      });
    }}>
      <ONhap id="ly-do" nhan={batBuoc ? t("Lý do") : t("Lý do (không bắt buộc)")} batBuoc={batBuoc} maxLength={300} placeholder={t("Ví dụ: đã gộp vào tài liệu khác")} value={lyDo} loi={loi.o} onChange={(e) => (datLyDo(e.target.value), datLoi({ o: "", chung: "" }))} />
      <LoiBao>{loi.chung}</LoiBao>
      <div className="flex flex-wrap justify-between gap-3 md:justify-end"><Link href={`/tai-lieu/${id}?tu=viec`} className="nut nut-phu">{t("Hủy")}</Link><button className="nut nut-xoa" disabled={dang}>{t("Xóa tài liệu")}</button></div>
    </form>
  );
}
