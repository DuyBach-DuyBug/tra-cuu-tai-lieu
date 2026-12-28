import Link from "@/thanh-phan/lien-ket";
import { voiMayChu, voiPhien } from "@/lib/csdl";
import { TEN_GIOI_TINH, TEN_VAI_TRO } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { layCaNhan } from "@/lib/truy-van";
import { DauTrang, NhanPhong } from "@/thanh-phan/chung";
import { NutCaiApp } from "@/thanh-phan/cai-app";
import { ChonNgonNgu } from "@/thanh-phan/ngon-ngu";

export const generateMetadata = () => tieuDe("Tài khoản");

function Bang({ dong }: { dong: [React.ReactNode, React.ReactNode][] }) {
  return (
    <dl className="the divide-y divide-vien">
      {dong.map(([a, b], i) => <div key={i} className="flex items-center justify-between gap-4 px-4 py-3"><dt className={`text-phu ${typeof a === "string" ? "shrink-0" : ""}`}>{a}</dt><dd className={`text-right font-semibold ${typeof a === "string" ? "" : "shrink-0"}`}>{b}</dd></div>)}
    </dl>
  );
}

export default async function TaiKhoan() {
  const n = await canNguoi();
  const t = await layT(), nn = await layNgonNgu();
  const c = await voiPhien(n.phien, (hoi) => layCaNhan(hoi));
  // Bảng phiên đăng nhập chỉ máy chủ đọc được, nên hỏi riêng đúng phiên này
  const mo = (await voiMayChu((hoi) => hoi<{ mo_luc: Date }>("select mo_luc from phien_dang_nhap where id=$1 and nguoi_id=$2", [n.phien.sid, n.id])))[0]?.mo_luc;
  const trong = <span className="font-normal text-phu">{t("Chưa ghi")}</span>;
  const gt = c.gioi_tinh as keyof typeof TEN_GIOI_TINH;
  return (
    <div className="grid max-w-[720px] gap-6">
      <DauTrang ten={t("Tài khoản")} t={t} />
      <section className="grid gap-2">
        <div className="flex items-center justify-between"><h2>{t("Thông tin cá nhân")}</h2><Link href="/tai-khoan/sua" className="nut-chu justify-end">{t("Sửa")}</Link></div>
        <Bang dong={[[t("Họ tên"), n.ten], [t("Giới tính"), c.gioi_tinh ? t(TEN_GIOI_TINH[gt]) : trong], [t("Ngày sinh"), c.ngay_sinh ? ngay(c.ngay_sinh, nn) : trong],
          [t("Số điện thoại"), c.so_dien_thoai || trong], [t("Email"), c.email || trong], [t("Địa chỉ"), c.dia_chi || trong]] satisfies [string, React.ReactNode][]} />
      </section>
      <section className="grid gap-3">
        <h2>{t("Phòng và vai trò")}</h2>
        <Bang dong={[...(n.quanTri ? [[t("Mọi phòng"), t("Quản trị viên")] as [string, string]] : []), ...(!n.quanTri && !n.phong.length ? [[t("Phòng Chung"), t(TEN_VAI_TRO.thanh_vien)] as [string, string]] : []), ...n.phong.map((g): [React.ReactNode, string] => [<Link key={g.id} href={`/phong/${g.id}`} className="-my-2.5 inline-flex min-h-11 items-center no-underline"><NhanPhong ten={g.ten} mau={g.mau} rieng={g.rieng_tu} t={t} /></Link>, t(TEN_VAI_TRO[g.vai_tro])])]} />
      </section>
      <section className="grid gap-3"><h2>{t("Ngôn ngữ")}</h2><ChonNgonNgu /></section>
      <div className="md:hidden"><NutCaiApp /></div>
      <section className="grid gap-3">
        <h2>{t("Đăng nhập")}</h2>
        <Bang dong={[[t("Tên đăng nhập"), n.tenDangNhap], [t("Đăng nhập đến"), mo ? ngay(new Date(mo.getTime() + 30 * 86_400_000), nn) : ""]]} />
        <form action="/dang-xuat" method="post" className="grid md:justify-start"><button className="nut nut-phu">{t("Đăng xuất")}</button></form>
      </section>
    </div>
  );
}
