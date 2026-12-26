import { layT } from "@/lib/ngon-ngu-may-chu";
import { tieuDe } from "@/lib/tieu-de";
import { canTaiLieu } from "@/lib/truy-van";
import { DauTrang } from "@/thanh-phan/chung";
import { FormXoa } from "./form";

export const generateMetadata = () => tieuDe("Xóa tài liệu");

export default async function Xoa({ params }: PageProps<"/tai-lieu/[id]/xoa">) {
  const { id } = await params;
  const t = await layT();
  const { d, n } = await canTaiLieu(id, "xoa", async () => ({}));
  const cuaToi = d.phu_trach_id === n.id;
  return (
    <div className="grid max-w-[640px] gap-5">
      <DauTrang ve={`/tai-lieu/${id}?tu=viec`} veTen={t("Tài liệu")} ten={t("Xóa tài liệu")} phu={`${d.ten} · ${cuaToi ? t("Bạn là người viết") : t("Người viết: {ten}", { ten: d.nguoi_viet })}`} t={t} />
      <section className="grid gap-4 rounded-xl bg-can-nhat p-5">
        <h2>{t("Xóa tài liệu {ten}?", { ten: d.ten })}</h2>
        <p>{t("Tài liệu chuyển vào mục Đã xóa, trạng thái Chưa xuất bản. Không ai tìm thấy hay mở được tài liệu, kể cả bằng link cũ.")}</p>
        <p>{cuaToi ? t("Chỉ bạn thấy tài liệu này và đăng lại được bất cứ lúc nào.") : t("{ten} nhận thông báo kèm lý do của bạn. Muốn đăng lại, {ten} gửi đề nghị và bạn xác nhận.", { ten: d.nguoi_viet })}</p>
        <FormXoa id={id} batBuoc={!cuaToi} />
      </section>
    </div>
  );
}
