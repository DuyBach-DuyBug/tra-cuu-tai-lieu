import { voiPhien } from "@/lib/csdl";
import { layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { layCaNhan } from "@/lib/truy-van";
import { DauTrang } from "@/thanh-phan/chung";
import { FormHoSo } from "./form";

export const generateMetadata = () => tieuDe("Sửa thông tin cá nhân");

export default async function SuaHoSo() {
  const n = await canNguoi();
  const t = await layT();
  const c = await voiPhien(n.phien, layCaNhan);
  return (
    <div className="grid max-w-[560px] gap-5">
      <DauTrang ve="/tai-khoan" veTen={t("Tài khoản")} ten={t("Sửa thông tin cá nhân")} t={t} />
      <FormHoSo c={c} />
    </div>
  );
}
