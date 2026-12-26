"use client";
import { useState } from "react";
import { useT } from "./ngon-ngu";

export function OMatKhau({ nhan, ...p }: { nhan: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const t = useT();
  const [hien, dat] = useState(false);
  return (
    <div className="grid gap-1.5">
      <label htmlFor={p.id} className="nhan-o">{nhan}</label>
      <div className="relative">
        <input {...p} type={hien ? "text" : "password"} className="o pr-20" maxLength={64} autoCapitalize="none" spellCheck={false} />
        <button type="button" onClick={() => dat(!hien)} aria-label={hien ? t("Ẩn mật khẩu") : t("Hiện mật khẩu")} className="absolute inset-y-0.5 right-1 min-w-14 rounded-lg px-3 text-[15px] font-semibold text-nhan">
          {hien ? t("Ẩn") : t("Hiện")}
        </button>
      </div>
    </div>
  );
}
