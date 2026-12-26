import { redirect } from "next/navigation";
import { layT } from "@/lib/ngon-ngu-may-chu";
import { dangDangNhap } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { BieuTuong } from "@/thanh-phan/bieu-tuong";
import { GiuPhien } from "@/thanh-phan/giu-phien";
import { NutNgonNgu } from "@/thanh-phan/ngon-ngu";
import { FormDangNhap } from "./form";

export const generateMetadata = () => tieuDe("Đăng nhập");
// Lần chạy đầu tiên trên mạng phải tạo database và dữ liệu mẫu
export const maxDuration = 60;

export default async function DangNhap({ searchParams }: PageProps<"/dang-nhap">) {
  const { tiep, het } = await searchParams;
  if (await dangDangNhap()) redirect("/");
  const t = await layT();
  return (
    <main className="min-h-dvh md:grid md:grid-cols-2">
      <GiuPhien />
      <div className="hidden content-center gap-6 bg-khung p-14 text-white md:grid">
        <p className="max-w-[480px] text-[36px] leading-tight font-bold text-balance">{t("Mọi tài liệu của tổ chức, ở một nơi")}</p>
        <ul className="grid gap-4">
          {([["tim", t("Tìm được cả khi gõ không dấu")], ["dau", t("Luôn mở đúng bản đang dùng")], ["khoa", t("Chỉ người được chọn mới thấy tài liệu kín")]] as const).map(([b, c]) => <li key={b} className="flex items-center gap-3"><BieuTuong ten={b} />{c}</li>)}
        </ul>
      </div>
      <div className="flex min-h-dvh flex-col p-5 md:p-8">
        <NutNgonNgu className="nut-chu self-end" />
        <div className="mx-auto grid w-full max-w-[400px] flex-1 content-start gap-5 pt-6 md:content-center md:pt-0">
          <div><h1>{t("Tài liệu nội bộ")}</h1><p className="phu mt-1">{t("Tìm đúng bản đang dùng.")}</p></div>
          {het && (
            <div role="status" className="rounded-xl bg-can-nhat p-4 text-[15px]">
              <p className="font-semibold">{t("Bạn cần đăng nhập lại")}</p>
              <p>{t("Lần đăng nhập trước đã hết hạn. Đăng nhập xong, app mở lại đúng trang bạn đang xem.")}</p>
            </div>
          )}
          <FormDangNhap tiep={typeof tiep === "string" ? tiep : "/"} />
          <p className="phu">{t("Quên mật khẩu? Nhờ Phòng Nhân sự cấp lại.")}</p>
          <p className="phu">{t("Đăng nhập một lần, dùng được 30 ngày. Nếu là máy dùng chung, nhớ bấm Đăng xuất khi xong.")}</p>
          <div className="rounded-xl bg-nhat p-4 text-[15px] md:hidden">
            <p className="font-semibold">{t("Thêm app vào màn hình chính")}</p>
            <p><b>iPhone:</b> {t("mở bằng Safari, bấm Chia sẻ, chọn Thêm vào Màn hình chính.")}</p>
            <p><b>Android:</b> {t("mở menu của Chrome, chọn Thêm vào màn hình chính.")}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
