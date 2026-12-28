"use client";
import Form from "next/form";
import { useRef } from "react";
import { useT } from "@/thanh-phan/ngon-ngu";

export function ChonLoc({ loai, ngay, q }: { loai: string; ngay: string; q: string }) {
  const t = useT();
  const f = useRef<HTMLFormElement>(null);
  const o = (ten: string, nhan: string, gt: string, ds: [string, string][]) => (
    <label className="grid gap-1.5"><span className="nhan-o">{nhan}</span><select name={ten} defaultValue={gt} className="o" onChange={() => f.current?.requestSubmit()}>{ds.map(([k, c]) => <option key={k} value={k}>{c}</option>)}</select></label>
  );
  return (
    <Form ref={f} action="/viec/thanh-vien/nhat-ky" replace scroll={false} className="grid gap-3 sm:grid-cols-2 md:max-w-[480px]">
      {q && <input type="hidden" name="q" value={q} />}
      {o("loai", t("Loại việc"), loai, [["", t("Tất cả")], ["vai", t("Thêm người, đổi vai trò")], ["xoa", t("Xóa, khôi phục người")], ["phong", t("Thêm, sửa, xóa phòng")], ["mk", t("Cấp lại mật khẩu")]])}
      {o("ngay", t("Thời gian"), ngay, [["30", t("30 ngày qua")], ["7", t("7 ngày qua")], ["365", t("1 năm qua")]])}
    </Form>
  );
}
