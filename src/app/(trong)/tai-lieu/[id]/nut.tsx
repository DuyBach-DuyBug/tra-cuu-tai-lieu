"use client";
import { useState } from "react";
import { baoSai, giaoPhuTrach } from "@/lib/thao-tac";
import { BieuTuong } from "@/thanh-phan/bieu-tuong";
import { LoiBao } from "@/thanh-phan/chung";
import { HopThoai } from "@/thanh-phan/hop-thoai";
import { baoXong, useLam } from "@/thanh-phan/lam";
import { useT } from "@/thanh-phan/ngon-ngu";

export function BaoSai({ id }: { id: string }) {
  const t = useT();
  const { dang, lam } = useLam();
  const [mo, datMo] = useState(false);
  const [loi, datLoi] = useState("");
  return (
    <>
      <button type="button" className="nut nut-phu" onClick={() => (datLoi(""), datMo(true))}><BieuTuong ten="co" />{t("Báo lỗi")}</button>
      <HopThoai mo={mo} dong={() => datMo(false)} tieuDe={t("Báo lỗi tài liệu")}>
        <form className="grid gap-4" onSubmit={(e) => {
          e.preventDefault();
          const nd = String(new FormData(e.currentTarget).get("nd"));
          lam(() => baoSai(id, nd), (kq) => (kq.ok ? (datMo(false), baoXong(t("Đã gửi cho người phụ trách"))) : datLoi(kq.loi)));
        }}>
          <div className="grid gap-1.5">
            <label htmlFor="bs-nd" className="nhan-o bat-buoc">{t("Chỗ nào sai hoặc đã cũ?")}</label>
            <textarea id="bs-nd" name="nd" required maxLength={500} rows={4} className="o" />
          </div>
          <LoiBao>{loi}</LoiBao>
          <div className="flex justify-end gap-3">
            <button type="button" className="nut nut-phu" onClick={() => datMo(false)}>{t("Hủy")}</button>
            <button className="nut nut-chinh" disabled={dang}>{t("Gửi")}</button>
          </div>
        </form>
      </HopThoai>
    </>
  );
}

export function DoiPhuTrach({ id, nguoi, nut, chinh, lop }: { id: string; nguoi: { id: string; ten: string }[]; nut: React.ReactNode; chinh?: boolean; lop?: string }) {
  const t = useT();
  const { dang, lam } = useLam();
  const [mo, datMo] = useState(false);
  const [loi, datLoi] = useState("");
  return (
    <>
      <button type="button" className={lop ?? `nut ${chinh ? "nut-chinh" : "nut-phu"}`} onClick={() => (datLoi(""), datMo(true))}>{nut}</button>
      <HopThoai mo={mo} dong={() => datMo(false)} tieuDe={t("Chọn người phụ trách")}>
        <form className="grid gap-4" onSubmit={(e) => {
          e.preventDefault();
          const u = String(new FormData(e.currentTarget).get("nguoi"));
          lam(() => giaoPhuTrach(id, u), (kq) => (kq.ok ? (datMo(false), baoXong(t("Đã giao người phụ trách"))) : datLoi(kq.loi)));
        }}>
          <div className="grid gap-1.5">
            <label htmlFor="pt" className="nhan-o bat-buoc">{t("Người phụ trách mới")}</label>
            <select id="pt" name="nguoi" required defaultValue="" className="o"><option value="" disabled>{t("Chọn người")}</option>{nguoi.map((u) => <option key={u.id} value={u.id}>{u.ten}</option>)}</select>
          </div>
          <p className="phu">{t("Chọn trong những người thuộc phòng của tài liệu. Người được chọn nhận thông báo.")}</p>
          <LoiBao>{loi}</LoiBao>
          <div className="flex justify-end gap-3">
            <button type="button" className="nut nut-phu" onClick={() => datMo(false)}>{t("Hủy")}</button>
            <button className="nut nut-chinh" disabled={dang}>{t("Giao")}</button>
          </div>
        </form>
      </HopThoai>
    </>
  );
}
