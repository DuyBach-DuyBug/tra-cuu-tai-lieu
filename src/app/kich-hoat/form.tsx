"use client";
import { useState } from "react";
import { baoHoSoSai, datMatKhau } from "@/lib/thao-tac-tai-khoan";
import { LoiBao } from "@/thanh-phan/chung";
import { useLam } from "@/thanh-phan/lam";
import { useT } from "@/thanh-phan/ngon-ngu";
import { OMatKhau } from "@/thanh-phan/o-mat-khau";

export function FormKichHoat() {
  const t = useT();
  const { dang, lam } = useLam();
  const [buoc, datBuoc] = useState<"" | "sai" | "daBao">("");
  const [nd, datNd] = useState("");
  const [loi, datLoi] = useState({ sai: "", mk: "" });
  return (
    <div className="grid gap-5">
      {buoc === "sai" ? (
        <form className="grid gap-3 rounded-xl bg-can-nhat p-4" onSubmit={(e) => (e.preventDefault(), lam(() => baoHoSoSai(nd), (kq) => {
          datLoi({ sai: kq.ok ? "" : kq.loi, mk: "" });
          if (kq.ok) datBuoc("daBao");
        }))}>
          <label htmlFor="nd" className="nhan-o">{t("Thông tin nào chưa đúng?")}</label>
          <textarea id="nd" autoFocus maxLength={500} rows={3} className="o" value={nd} onChange={(e) => datNd(e.target.value)} />
          <p className="phu">{t("Phòng Nhân sự nhận được và sửa. Sửa xong, bạn đăng nhập lại bằng mật khẩu tạm để kích hoạt.")}</p>
          <LoiBao>{loi.sai}</LoiBao>
          <div className="flex flex-wrap gap-3">
            <button className="nut nut-chinh" disabled={dang}>{t("Gửi Phòng Nhân sự")}</button>
            <button type="button" className="nut nut-phu" onClick={() => datBuoc("")}>{t("Hủy")}</button>
          </div>
        </form>
      ) : buoc === "daBao" ? <LoiBao tot>{t("Đã gửi Phòng Nhân sự. Bạn đăng nhập lại sau khi thông tin được sửa.")}</LoiBao>
        : <button type="button" className="nut nut-phu" onClick={() => datBuoc("sai")}>{t("Thông tin chưa đúng")}</button>}
      {buoc === "" && (
        <form className="grid gap-4" onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          lam(() => datMatKhau(String(f.get("moi")), String(f.get("lai"))), (kq) => kq && !kq.ok && datLoi({ sai: "", mk: kq.loi }));
        }}>
          <OMatKhau nhan={t("Mật khẩu mới")} id="moi" name="moi" required placeholder={t("Ít nhất 8 ký tự")} autoComplete="new-password" />
          <OMatKhau nhan={t("Nhập lại mật khẩu mới")} id="lai" name="lai" required autoComplete="new-password" />
          <LoiBao>{loi.mk}</LoiBao>
          <button className="nut nut-chinh" disabled={dang}>{t("Bắt đầu dùng")}</button>
        </form>
      )}
    </div>
  );
}
