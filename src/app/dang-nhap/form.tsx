"use client";
import { useActionState } from "react";
import { dangNhap } from "@/lib/thao-tac-tai-khoan";
import { LoiBao } from "@/thanh-phan/chung";
import { useT } from "@/thanh-phan/ngon-ngu";
import { OMatKhau } from "@/thanh-phan/o-mat-khau";
import { useCho } from "@/thanh-phan/thanh-cho";

export function FormDangNhap({ tiep }: { tiep: string }) {
  const t = useT();
  const [kq, gui, dang] = useActionState(dangNhap, { loi: "", ten: "" });
  useCho(dang);
  return (
    <form action={gui} className="grid gap-4">
      <input type="hidden" name="tiep" value={tiep} />
      <div className="grid gap-1.5">
        <label htmlFor="ten" className="nhan-o">{t("Tên đăng nhập")}</label>
        <input id="ten" name="ten" key={kq.ten} defaultValue={kq.ten} placeholder={t("Nhập tên đăng nhập")} className="o" maxLength={50} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      </div>
      <OMatKhau nhan={t("Mật khẩu")} id="mk" name="mk" placeholder={t("Nhập mật khẩu")} autoComplete="current-password" />
      <LoiBao>{kq.loi}</LoiBao>
      <button className="nut nut-chinh" disabled={dang}>{dang ? t("Đang đăng nhập…") : t("Đăng nhập")}</button>
    </form>
  );
}
