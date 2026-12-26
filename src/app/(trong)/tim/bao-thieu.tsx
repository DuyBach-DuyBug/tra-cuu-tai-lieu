"use client";
import { useEffect, useRef, useState } from "react";
import { baoThieu, ghiTuKhongCo } from "@/lib/thao-tac";
import { LoiBao } from "@/thanh-phan/chung";
import { HopThoai } from "@/thanh-phan/hop-thoai";
import { useLam } from "@/thanh-phan/lam";
import { useT } from "@/thanh-phan/ngon-ngu";

/** Lưu từ khóa không có kết quả, không kèm tên người tìm. */
export function GhiTuKhongCo({ tu }: { tu: string }) {
  const daGhi = useRef(false);
  useEffect(() => {
    if (daGhi.current) return;
    daGhi.current = true;
    void ghiTuKhongCo(tu).catch(() => {});
  }, [tu]);
  return null;
}

export function BaoThieu({ phong, tu, mac }: { phong: { id: string; ten: string }[]; tu: string; mac: string }) {
  const t = useT();
  const { dang, lam } = useLam();
  const [mo, datMo] = useState(false);
  const [xong, datXong] = useState(false);
  const [loi, datLoi] = useState("");
  if (xong) return <LoiBao tot>{t("Đã gửi cho trưởng phòng. Cảm ơn bạn.")}</LoiBao>;
  return (
    <div>
      <button type="button" className="nut nut-chinh" onClick={() => datMo(true)}>{t("Báo thiếu tài liệu")}</button>
      <HopThoai mo={mo} dong={() => datMo(false)} tieuDe={t("Báo thiếu tài liệu")}>
        <form className="grid gap-4" onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          lam(() => baoThieu(String(f.get("phong")), String(f.get("nd"))), (kq) => (kq.ok ? datXong(true) : datLoi(kq.loi)));
        }}>
          <div className="grid gap-1.5">
            <label htmlFor="bt-nd" className="nhan-o bat-buoc">{t("Bạn cần tài liệu gì?")}</label>
            <textarea id="bt-nd" name="nd" required maxLength={500} rows={3} defaultValue={t("Cần tài liệu về: {tu}", { tu })} className="o" />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="bt-phong" className="nhan-o bat-buoc">{t("Gửi cho trưởng phòng của")}</label>
            <select id="bt-phong" name="phong" required defaultValue={mac} className="o">
              <option value="" disabled>{t("Chọn phòng")}</option>
              {phong.map((g) => <option key={g.id} value={g.id}>{g.ten}</option>)}
            </select>
          </div>
          <LoiBao>{loi}</LoiBao>
          <div className="flex justify-end gap-3">
            <button type="button" className="nut nut-phu" onClick={() => datMo(false)}>{t("Hủy")}</button>
            <button className="nut nut-chinh" disabled={dang}>{t("Gửi")}</button>
          </div>
        </form>
      </HopThoai>
    </div>
  );
}
