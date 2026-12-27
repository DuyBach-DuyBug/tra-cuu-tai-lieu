"use client";
import Link from "@/thanh-phan/lien-ket";
import { useState } from "react";
import { taoTaiKhoan, type VaiPhong } from "@/lib/thao-tac-tai-khoan";
import { LoiBao } from "@/thanh-phan/chung";
import { useLam } from "@/thanh-phan/lam";
import { useT } from "@/thanh-phan/ngon-ngu";
import { ONhap, veO } from "@/thanh-phan/o-nhap";
import { ChonVai, MatKhauTam, type PhongChon } from "../chon-vai";
import { NutHuy } from "@/thanh-phan/duong-ve";

const O = ["ten", "dn", "phong"];
export function FormThem({ phong, duyet }: { phong: PhongChon[]; duyet: boolean }) {
  const t = useT();
  const { dang, lam } = useLam();
  const [ten, datTen] = useState("");
  const [dn, datDn] = useState("");
  const [vai, datVai] = useState<VaiPhong[]>([]);
  const [loi, datLoi] = useState<{ ma: string; loi: string } | null>(null);
  const [moi, datMoi] = useState<{ mk: string; tenDangNhap: string; choDuyet: boolean } | null>(null);
  const ma = loi?.ma === "TRUNG_TEN_DANG_NHAP" ? "dn" : loi?.ma;
  const cua = (o: string) => (ma === o ? loi?.loi : undefined);
  if (moi)
    return (
      <section role="status" className="grid justify-items-start gap-3 rounded-xl bg-nhat p-5">
        <h2>{t("Đã tạo tài khoản {ten}", { ten: moi.tenDangNhap })}</h2>
        <MatKhauTam mk={moi.mk} ten={ten.trim()} />
        {moi.choDuyet && <p>{t("Người này là thành viên của phòng cho đến khi trưởng phòng nhân sự duyệt làm trưởng phòng.")}</p>}
        <Link href="/viec/thanh-vien" className="nut nut-phu">{t("Về danh sách")}</Link>
      </section>
    );
  return (
    <form noValidate className="grid gap-5" onSubmit={(e) => {
      e.preventDefault();
      lam(() => taoTaiKhoan({ ten, tenDangNhap: dn, vai }), (kq) => {
        if (kq.ok) return datMoi(kq);
        datLoi(kq);
        veO(kq.ma === "TRUNG_TEN_DANG_NHAP" ? "dn" : kq.ma);
      });
    }}>
      <ONhap id="ten" nhan={t("Họ tên")} batBuoc maxLength={100} value={ten} loi={cua("ten")} onChange={(e) => (datTen(e.target.value), datLoi(null))} autoComplete="off" />
      <ONhap id="dn" nhan={t("Tên đăng nhập")} batBuoc maxLength={50} value={dn} loi={cua("dn")} placeholder={t("Ví dụ: chau.ngo")} phu={t("Không đổi được sau khi tạo.")} onChange={(e) => (datDn(e.target.value), datLoi(null))} autoCapitalize="none" autoComplete="off" spellCheck={false} />
      <ChonVai phong={phong} vai={vai} goc={[]} doi={(v) => (datVai(v), datLoi(null))} duyet={duyet} loi={cua("phong")} batBuoc />
      {loi && !O.includes(ma!) && <LoiBao>{loi.loi}</LoiBao>}
      <div className="flex gap-3"><button className="nut nut-chinh" disabled={dang}>{t("Tạo tài khoản")}</button><NutHuy href="/viec/thanh-vien" /></div>
    </form>
  );
}
