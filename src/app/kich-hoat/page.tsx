import { voiPhien } from "@/lib/csdl";
import { TEN_VAI_TRO, type VaiTro } from "@/lib/kieu";
import { layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoiCho } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { ChonNgonNgu } from "@/thanh-phan/ngon-ngu";
import { FormKichHoat } from "./form";

export const generateMetadata = () => tieuDe("Kích hoạt tài khoản");

export default async function KichHoat() {
  const phien = await canNguoiCho();
  const t = await layT();
  const [h] = await voiPhien(phien, (hoi) => hoi<{ ten: string; ten_dang_nhap: string; phong: string[] }>("select * from ho_so_cua_toi()"));
  // Mỗi phòng là một dòng "Tên phòng: vai_tro"
  const phong = h.phong.map((x) => ({ ten: x.slice(0, x.lastIndexOf(": ")), vai: t(TEN_VAI_TRO[x.slice(x.lastIndexOf(": ") + 2) as VaiTro]) }));
  return (
    <main className="mx-auto flex cao-het max-w-[480px] flex-col gap-5 p-5 md:justify-center">
      <ChonNgonNgu kieu="gon" />
      <div><h1>{t("Chào {ten}", { ten: h.ten })}</h1><p className="phu mt-1">{t("Kiểm tra thông tin, rồi đặt mật khẩu của riêng bạn.")}</p></div>
      <dl className="the divide-y divide-vien">
        {[[t("Họ tên"), h.ten], [t("Tên đăng nhập"), h.ten_dang_nhap], ...phong.map((g) => [g.ten, g.vai])].map(([a, b]) => (
          <div key={a} className="flex justify-between gap-4 px-4 py-3"><dt className="max-w-[60%] shrink-0 text-phu">{a}</dt><dd className="text-right font-semibold [overflow-wrap:anywhere]">{b}</dd></div>
        ))}
      </dl>
      <FormKichHoat />
      <form action="/dang-xuat" method="post"><button className="nut-chu">{t("Đăng xuất")}</button></form>
    </main>
  );
}
