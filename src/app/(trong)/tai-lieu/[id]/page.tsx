import Link from "@/thanh-phan/lien-ket";
import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { mauPhong } from "@/lib/kieu";
import { ngay, ngayGio } from "@/lib/ngay";
import { tenLoai } from "@/lib/ngon-ngu";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { motTaiLieu, dsNguoiPhong } from "@/lib/truy-van";
import { BieuTuong } from "@/thanh-phan/bieu-tuong";
import { LoiBao, ngayBan, NhanBaoMat, nguoiViet, phongXem, ThanhLui } from "@/thanh-phan/chung";
import { TrinhXem } from "@/thanh-phan/trinh-xem";
import { BaoSai, DoiPhuTrach } from "./nut";

export const generateMetadata = () => tieuDe("Tài liệu");
// Lần đầu mở, file Word và Excel phải được chuyển sang PDF
export const maxDuration = 60;

export default async function TaiLieu({ params, searchParams }: PageProps<"/tai-lieu/[id]">) {
  const n = await canNguoi();
  const { id } = await params;
  const { ban, tu } = await searchParams;
  const soBan = typeof ban === "string" && /^\d{1,5}$/.test(ban) ? Number(ban) : null;
  const t = await layT(), nn = await layNgonNgu();
  const kq = await voiPhien(n.phien, async (hoi) => {
    const d = await motTaiLieu(hoi, id);
    if (!d) return null;
    // Bản cũ: chính sách của cơ sở dữ liệu chỉ cho người sửa được tài liệu đọc
    const [b] = await hoi<{ id: string; so: number; luc: Date; doi_gi: string; can: boolean; xong: Date | null; dang: Date }>(
      `select p.id,p.so,p.luc,p.doi_gi,exists(select 1 from thong_bao where nguoi_id=toi() and phien_ban_id=p.id and muc='can_xac_nhan') can,
       (select luc from xac_nhan where nguoi_id=toi() and phien_ban_id=p.id) xong,dang_luc($1) dang from phien_ban p where p.tai_lieu_id=$1 and p.so=$2`, [d.id, soBan ?? d.so]);
    if (!b) return null;
    const luot = d.quyet_xem && d.pham_vi !== "chung" ? (await hoi<{ so: number }>("select count(*)::int so from nhat_ky where tai_lieu_id=$1 and viec=$2", [d.id, d.pham_vi === "bao_mat" ? "tai_lieu.mo" : "tai_lieu.tai"]))[0].so : 0;
    return { d, b, luot, nguoi: d.quan_ly ? await dsNguoiPhong(hoi, d.ma_phong) : [] };
  });
  if (!kq) notFound();
  const { d, b } = kq;
  const conDung = b.id === d.ban_id, mat = d.pham_vi === "bao_mat";
  const ve = { phong: d.phong_id ? [`/phong/${d.phong_id}`, d.phong!] : ["/phong", t("Phòng")], "thong-bao": ["/thong-bao", t("Thông báo")], viec: ["/viec/da-dang", t("Đã xuất bản")], "tat-ca": ["/tat-ca", t("Tất cả tài liệu")] }[String(tu)] ?? ["/", t("Trang chủ")];
  const [veDau, veTen] = conDung ? ve : [`/tai-lieu/${d.id}/lich-su`, t("Lịch sử phiên bản")];
  // Mở từ thông báo hoặc xem bản cũ thì ghi rõ phiên bản nào và đổi gì
  const roBan = !conDung || (b.so > 1 && (tu === "thong-bao" || b.can));
  const link = (m: string, c: string, kieu = "nut-phu") => <Link href={`/tai-lieu/${d.id}/${m}`} className={`nut ${kieu}`}>{c}</Link>;
  const quanLy = conDung && (d.sua || d.xoa);
  return (
    <div className="grid gap-4 md:gap-5">
      <ThanhLui ve={veDau} veTen={veTen} ten={t("Tài liệu")} t={t} />
      <div className="grid gap-1 border-l-8 pl-4 text-[15px] text-phu md:-mt-3 md:text-[16px]" style={{ borderColor: mauPhong(d.mau) }}>
        <h1 className="text-muc max-md:text-[22px]">{d.ten}</h1>
        <p>{nguoiViet(d)} · {roBan ? `${t("Đăng")} ${ngay(b.dang, nn)}` : ngayBan(d, t, nn)}</p>
        <p>{[phongXem(d, t), tenLoai(t, d.loai)].filter(Boolean).join(" · ")}</p>
        {roBan && <p>{t("Phiên bản {n}", { n: b.so })} · {t(b.so > 1 ? "Cập nhật" : "Đăng")} {ngay(b.luc, nn)}</p>}
        {roBan && b.so > 1 && <p className="text-muc"><b>{t("Đổi gì:")}</b> {b.doi_gi}</p>}
        {mat && <p className="mt-1"><NhanBaoMat t={t} /></p>}
      </div>
      {!conDung && <LoiBao>{t("Đây là bản cũ, không còn dùng.")} <Link href={`/tai-lieu/${d.id}`} className="font-semibold text-loi">{t("Mở bản đang dùng (phiên bản {n})", { n: d.so })}</Link></LoiBao>}
      {b.xong && conDung && <LoiBao tot>{t("Bạn đã xác nhận lúc {luc}", { luc: ngayGio(b.xong, nn) })}</LoiBao>}
      {d.cho_xuat_ban && conDung && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl bg-can-nhat px-4 py-2.5 text-[15px]">
          <p className="py-1"><b>{t("Có thay đổi chưa xuất bản.")}</b> {t("Mọi người vẫn đang xem phiên bản {n}.", { n: d.so })}</p>
          <Link href={`/tai-lieu/${d.id}/sua`} className="nut-chu">{t("Sửa tiếp")}</Link>
        </div>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_236px]">
        <TrinhXem key={b.id} taiLieu={d.id} ban={b.id} so={b.so} mat={mat} nguoi={n.ten} canXacNhan={conDung && b.can && !b.xong} />
        <div className="grid gap-3 lg:sticky lg:top-6">
          {!mat && <a href={`/api/tep/${b.id}?tai=1`} className={`nut ${quanLy ? "max-md:border-vien max-md:bg-white max-md:text-muc" : ""} nut-chinh`}><BieuTuong ten="tai" />{t("Tải về")}</a>}
          {d.pham_vi === "gioi_han" && <p className="phu">{t("Lượt tải tài liệu này được ghi lại.")}</p>}
          {conDung && d.phu_trach_id !== n.id && <BaoSai id={d.id} />}
          {mat && <p className="phu">{d.quyet_xem ? t("Chỉ xem trong app, không tải. Mỗi lượt mở được ghi lại, người viết nhận thông báo.") : t("Chỉ xem trong app, không tải. Mỗi lần bạn mở, người viết nhận thông báo và lượt mở được ghi lại.")}</p>}
          {quanLy && (
            <section className="grid gap-3 border-t border-vien pt-4">
              <h2 className="text-[17px]">{t("Quản lý tài liệu")}</h2>
              <div className="flex flex-wrap justify-between gap-3 md:hidden">
                {d.sua && link("sua", t("Sửa tài liệu"), "nut-chinh")}{d.xoa && link("xoa", t("Xóa tài liệu"), "nut-xoa-vien")}
              </div>
              <div className="hidden gap-3 md:grid">
                {d.sua && link("sua", t("Sửa tài liệu"))}
                {d.sua && link("lich-su", t("Lịch sử phiên bản"))}
                {d.quyet_xem && link("nguoi-xem", t("Người xem"))}
                {d.sua && !mat && link("theo-doi", t("Theo dõi xác nhận"))}
                {d.quyet_xem && mat && link("nhat-ky", t("Nhật ký mở ({n})", { n: kq.luot }))}
                {d.quyet_xem && d.pham_vi === "gioi_han" && link("nhat-ky", t("Nhật ký tải ({n})", { n: kq.luot }))}
                {d.quan_ly && <DoiPhuTrach id={d.id} nguoi={kq.nguoi.filter((u) => u.id !== d.phu_trach_id)} nut={t("Đổi người phụ trách")} />}
                {d.xoa && link("xoa", t("Xóa tài liệu"), "nut-xoa-vien mt-3")}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
