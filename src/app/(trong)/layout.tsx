import Link from "next/link";
import { layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { NhanPhong } from "@/thanh-phan/chung";
import { GiuPhien } from "@/thanh-phan/giu-phien";
import { BaoXong } from "@/thanh-phan/lam";
import { Menu, type Tab } from "@/thanh-phan/menu";
import { NutNgonNgu } from "@/thanh-phan/ngon-ngu";

export default async function KhungTrong({ children }: { children: React.ReactNode }) {
  const n = await canNguoi();
  const t = await layT();
  const tab: Tab[] = [
    { ten: t("Trang chủ"), ve: "/", bt: "nha" },
    { ten: t("Phòng"), ve: "/phong", bt: "phong" },
    { ten: t("Thông báo"), ve: "/thong-bao", bt: "chuong", so: n.canXacNhan + n.chuaXem + n.choDongY },
    { ten: t("Việc của tôi"), ve: "/viec", bt: "viec" },
    { ten: t("Tài khoản"), ve: "/tai-khoan", bt: "nguoi" },
  ];
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[250px_minmax(0,1fr)]">
      <GiuPhien />
      <a href="#noi-dung" className="nut nut-chinh fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">{t("Đến nội dung chính")}</a>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-5 overflow-y-auto bg-khung px-3.5 py-6 text-white md:flex print:hidden">
        <p className="px-4 text-[18px] font-bold">{t("Tài liệu nội bộ")}</p>
        <Menu tab={tab} doc />
        <NutNgonNgu className="mt-auto flex min-h-12 items-center gap-3 rounded-[10px] px-4 text-left font-medium hover:bg-white/10" />
      </aside>
      <div className="min-w-0">
        <header className="hidden min-h-[68px] flex-wrap items-center justify-end gap-x-3 gap-y-1 px-10 py-3 md:flex print:hidden">
          <span className="phu">{n.ten}</span>
          {n.phong.map((g) => <Link key={g.id} href={`/phong/${g.id}`} className="no-underline"><NhanPhong ten={g.ten} mau={g.mau} rieng={g.rieng_tu} t={t} /></Link>)}
          <form action="/dang-xuat" method="post"><button className="nut-chu">{t("Đăng xuất")}</button></form>
        </header>
        <main id="noi-dung" tabIndex={-1} className="max-w-[1180px] p-5 pb-28 outline-none md:px-10 md:pt-3 md:pb-12">{children}</main>
      </div>
      <BaoXong />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-vien bg-white pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"><Menu tab={tab} /></div>
    </div>
  );
}
