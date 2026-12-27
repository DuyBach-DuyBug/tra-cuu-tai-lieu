import Link from "@/thanh-phan/lien-ket";
import { layT } from "@/lib/ngon-ngu-may-chu";

/** Tài liệu không còn và tài liệu không được xem dùng chung một câu, để không lộ tài liệu kín có tồn tại. */
export default async function KhongThay() {
  const t = await layT();
  return (
    <div className="grid justify-items-start gap-3 pt-10">
      <h1>{t("Không mở được trang này")}</h1>
      <p className="phu">{t("Nội dung không còn, hoặc bạn chưa được chọn xem. Hỏi người đã gửi link cho bạn.")}</p>
      <Link href="/" className="nut nut-chinh mt-2">{t("Về trang chủ")}</Link>
    </div>
  );
}
