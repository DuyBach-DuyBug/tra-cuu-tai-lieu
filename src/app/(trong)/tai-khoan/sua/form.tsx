"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TEN_GIOI_TINH } from "@/lib/kieu";
import { suaHoSo } from "@/lib/thao-tac-tai-khoan";
import type { CaNhan } from "@/lib/truy-van";
import { LoiBao } from "@/thanh-phan/chung";
import { baoXong, useLam } from "@/thanh-phan/lam";
import { useT } from "@/thanh-phan/ngon-ngu";
import { OChon, ONhap, veO } from "@/thanh-phan/o-nhap";

const O = ["ngay-sinh", "sdt", "email"];
export function FormHoSo({ c }: { c: CaNhan }) {
  const t = useT();
  const duong = useRouter();
  const { dang, lam } = useLam();
  const [loi, datLoi] = useState<{ ma: string; loi: string } | null>(null);
  const cua = (o: string) => (loi?.ma === o ? loi.loi : undefined);
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget), g = (k: string) => String(f.get(k) ?? "");
      lam(() => suaHoSo({ gioiTinh: g("gt"), ngaySinh: g("ns"), sdt: g("sdt"), email: g("email"), diaChi: g("dc") }), (kq) => {
        if (!kq.ok) return datLoi(kq), veO(kq.ma);
        baoXong(t("Đã lưu"));
        duong.push("/tai-khoan");
      });
    }}>
      <OChon id="gt" name="gt" nhan={t("Giới tính")} defaultValue={c.gioi_tinh ?? ""}>
        <option value="">{t("Chưa ghi")}</option>
        {Object.entries(TEN_GIOI_TINH).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
      </OChon>
      <ONhap id="ngay-sinh" name="ns" type="date" nhan={t("Ngày sinh")} defaultValue={c.ngay_sinh ?? ""} loi={cua("ngay-sinh")} autoComplete="bday" />
      <ONhap id="sdt" name="sdt" type="tel" nhan={t("Số điện thoại")} defaultValue={c.so_dien_thoai ?? ""} maxLength={20} loi={cua("sdt")} autoComplete="tel" />
      <ONhap id="email" name="email" type="email" nhan={t("Email")} defaultValue={c.email ?? ""} maxLength={200} loi={cua("email")} autoComplete="email" />
      <ONhap id="dc" name="dc" nhan={t("Địa chỉ")} defaultValue={c.dia_chi ?? ""} maxLength={300} autoComplete="street-address" />
      <p className="phu">{t("Chỉ bạn, Phòng Nhân sự và quản trị viên thấy các thông tin này. Đồng nghiệp chỉ thấy họ tên và phòng. Họ tên, phòng và vai trò do Phòng Nhân sự sửa.")}</p>
      {loi && !O.includes(loi.ma) && <LoiBao>{loi.loi}</LoiBao>}
      <div className="flex gap-3">
        <button className="nut nut-chinh" disabled={dang}>{t("Lưu")}</button>
        <Link href="/tai-khoan" className="nut nut-phu">{t("Hủy")}</Link>
      </div>
    </form>
  );
}
