import Link from "@/thanh-phan/lien-ket";
import { layT } from "@/lib/ngon-ngu-may-chu";

export default async function KhongThay() {
  const t = await layT();
  return (
    <main className="grid cao-het place-content-center justify-items-center gap-4 p-5 text-center">
      <h1>{t("Không tìm thấy trang này")}</h1>
      <Link href="/" className="nut nut-chinh">{t("Về trang chủ")}</Link>
    </main>
  );
}
