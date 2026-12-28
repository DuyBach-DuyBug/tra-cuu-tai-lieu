"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type LoaiPhong, MAU, type MauPhong, mauPhong, TEN_LOAI_PHONG } from "@/lib/kieu";
import { khoiPhucPhong, type MauPhongMoi, suaPhong, themPhong, xoaPhong } from "@/lib/thao-tac-tai-khoan";
import { BieuTuong } from "@/thanh-phan/bieu-tuong";
import { LoiBao, nguoiViet } from "@/thanh-phan/chung";
import { baoXong, useLam } from "@/thanh-phan/lam";
import { useT } from "@/thanh-phan/ngon-ngu";
import { NutXacNhan } from "@/thanh-phan/nut-viec";
import { OChon, ONhap, veO } from "@/thanh-phan/o-nhap";
import { NutHuy } from "@/thanh-phan/duong-ve";

type P = { id?: string; goc: MauPhongMoi; nguoi: { id: string; ten: string }[]; duyet: boolean; them?: string; homNay: string };
export function FormPhong({ id, goc, nguoi, duyet, them, homNay }: P) {
  const t = useT();
  const duong = useRouter();
  const { dang, lam } = useLam();
  const [cu] = useState(goc);
  const [v, dat] = useState(goc);
  const [loi, datLoi] = useState<{ ma: string; loi: string } | null>(null);
  const doi = (x: Partial<MauPhongMoi>) => (dat({ ...v, ...x }), datLoi(null));
  const laLoiTen = (ma: string) => ["ten", "TRUNG_TEN_PHONG", "TEN_DANH_RIENG"].includes(ma);
  const loiTen = loi && laLoiTen(loi.ma) ? loi.loi : undefined;
  const o = (chon: boolean) => `flex gap-2.5 rounded-[10px] border-2 bg-white px-4 py-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-nhan ${chon ? "border-nhan" : "border-vien"}`;
  return (
    <form noValidate className="grid gap-5" onSubmit={(e) => {
      e.preventDefault();
      lam(() => (id ? suaPhong(id, v, cu) : themPhong(v)), (kq) => {
        if (!kq.ok) {
          datLoi(kq);
          if (laLoiTen(kq.ma)) veO("ten");
          return;
        }
        baoXong(kq.choDuyet ? t("Đã lưu. Trưởng phòng đang chờ duyệt") : id ? t("Đã lưu") : t("Đã thêm phòng"));
        duong.push("/viec/phong");
      });
    }}>
      <ONhap id="ten" nhan={t("Tên phòng")} batBuoc maxLength={100} value={v.ten} loi={loiTen} onChange={(e) => doi({ ten: e.target.value })} />
      <OChon id="loai" nhan={t("Loại")} batBuoc value={v.loai} onChange={(e) => doi({ loai: e.target.value as LoaiPhong })}>{Object.entries(TEN_LOAI_PHONG).map(([k, c]) => <option key={k} value={k}>{t(c)}</option>)}</OChon>
      <fieldset className="grid gap-2.5">
        <legend className="nhan-o bat-buoc mb-2">{t("Ai tìm thấy phòng này?")}</legend>
        {([[false, "diaCau", "Công khai", "Mọi thành viên tìm thấy phòng và đăng được tài liệu vào phòng"], [true, "khoa", "Riêng tư", "Chỉ người trong phòng và Phòng Nhân sự tìm thấy phòng và đăng tài liệu. Tài liệu mức Chung ai cũng xem được, người ngoài không thấy tên phòng"]] as const).map(([k, bt, c, m]) => (
          <label key={c} className={o(v.rieng === k)}>
            <input type="radio" name="rieng" className="sr-only" checked={v.rieng === k} onChange={() => doi({ rieng: k })} />
            <span className="mt-0.5 text-nhan"><BieuTuong ten={bt} /></span><span className="grid flex-1"><span className="font-semibold">{t(c)}</span><span className="phu">{t(m)}</span></span>{v.rieng === k && <span className="text-nhan"><BieuTuong ten="dau" /></span>}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend className="nhan-o bat-buoc mb-2">{t("Màu của phòng")}</legend>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {Object.entries(MAU).map(([k, [c, ma]]) => (
            <label key={k} className={`${o(v.mau === k)} min-h-12 items-center px-3 py-2 text-[15px] font-semibold whitespace-nowrap`}><input type="radio" name="mau" className="sr-only" checked={v.mau === k} onChange={() => doi({ mau: k as MauPhong })} /><span className="size-5 shrink-0 rounded" style={{ background: ma }} />{t(c)}</label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-1.5" aria-hidden="true">
        <p className="nhan-o">{t("Xem thử")}</p>
        <div className="grid max-w-[340px] gap-1 rounded-[10px] border border-l-8 border-vien bg-white px-4 py-3.5" style={{ borderLeftColor: mauPhong(v.mau) }}><span className="font-semibold">{t("Tên tài liệu")}</span><span className="text-[14px] text-phu">{nguoiViet({ nguoi_viet: t("Người viết"), phong: v.ten || t("Tên phòng") }, t)} · {t("Đăng")} {homNay}<br />{t("Hướng dẫn")}</span></div>
      </div>
      <div className="grid gap-1.5">
        <OChon id="truong" nhan={t("Trưởng phòng")} value={v.truong} onChange={(e) => doi({ truong: e.target.value })}>
          {!goc.truong && <option value="">{t("Chọn người")}</option>}
          {nguoi.map((u) => <option key={u.id} value={u.id}>{u.ten}</option>)}
        </OChon>
        {!duyet && <p className="phu">{t("Trưởng phòng bạn chọn chỉ có hiệu lực khi trưởng phòng nhân sự duyệt.")}</p>}
      </div>
      {them && <p className="phu">{them}</p>}
      {loi && !loiTen && <LoiBao>{loi.loi}</LoiBao>}
      <div className="flex gap-3"><button className="nut nut-chinh min-w-32" disabled={dang}>{id ? t("Lưu") : t("Thêm phòng")}</button><NutHuy /></div>
    </form>
  );
}

export function XoaPhong({ id, ten, so, truong, quanTri, truongNhanSu }: { id: string; ten: string; so: number; truong: string; quanTri: boolean; truongNhanSu: boolean }) {
  const t = useT();
  const an = t("Mọi tài liệu của phòng bị ẩn và {n} thành viên rời phòng.", { n: so });
  return (
    <section className="grid gap-3 border-t border-vien pt-5">
      <h2>{t("Xóa phòng")}</h2>
      <NutXacNhan className="flex w-full items-center gap-4 rounded-xl border border-[#e3b5b1] bg-white p-4 text-left text-loi hover:shadow-md" xoa lyDo tieuDe={quanTri ? t("Xóa {ten}?", { ten }) : t("Đề nghị xóa {ten}?", { ten })} dongY={quanTri ? t("Xóa phòng") : t("Gửi đề nghị")}
        nut={<><span className="rounded-lg bg-loi-nhat p-2.5"><BieuTuong ten="thung" /></span><span className="grid flex-1"><span className="font-semibold">{quanTri ? t("Xóa phòng") : t("Đề nghị xóa phòng")}</span><span className="text-[14px] text-phu">{quanTri ? t("Xóa ngay, không cần ai đồng ý") : t("Cần trưởng phòng này và trưởng phòng nhân sự đồng ý")}</span></span><BieuTuong ten="toi" /></>}
        noiDung={<p>{quanTri ? `${t("Phòng bị xóa ngay, không cần ai đồng ý.")} ${an} ${t("Trưởng phòng nhận thông báo kèm lý do. Bạn khôi phục được sau này.")}`
          : !truong ? t("Phòng này chưa có trưởng phòng để đồng ý. Hãy đặt trưởng phòng trước, hoặc nhờ quản trị viên xóa.")
          : `${truongNhanSu ? t("Bạn đã đồng ý với vai trò trưởng phòng nhân sự. Phòng bị xóa khi {truong} đồng ý.", { truong }) : t("Phòng chỉ bị xóa khi {truong}, trưởng phòng này, và trưởng phòng nhân sự cùng đồng ý.", { truong })} ${an} ${t("Quản trị viên khôi phục được.")}`}</p>}
        viec={xoaPhong.bind(null, id)} xong={quanTri ? t("Đã xóa phòng") : t("Đã gửi đề nghị xóa")} ve="/viec/phong" />
    </section>
  );
}

export function KhoiPhucPhong({ id, ten: goc, so }: { id: string; ten: string; so: number }) {
  const t = useT();
  const duong = useRouter();
  const { dang, lam } = useLam();
  const [ten, datTen] = useState(goc);
  const [loi, datLoi] = useState("");
  return (
    <form noValidate className="grid gap-4 rounded-xl bg-can-nhat p-5" onSubmit={(e) => (e.preventDefault(), lam(() => khoiPhucPhong(id, ten), (kq) => (kq.ok ? (baoXong(t("Đã khôi phục phòng")), duong.push("/viec/phong")) : (datLoi(kq.loi), veO("ten")))))}>
      <h2>{t("Khôi phục {ten}?", { ten: goc })}</h2>
      <p>{t("Mọi tài liệu của phòng hiện lại như trước khi xóa. {n} thành viên trở lại phòng với vai trò cũ. Không giới hạn thời gian khôi phục.", { n: so })}</p>
      <ONhap id="ten" nhan={t("Tên phòng")} batBuoc maxLength={100} value={ten} loi={loi} phu={t("Nếu tên này đã có phòng khác dùng, hãy đặt tên mới.")} onChange={(e) => (datTen(e.target.value), datLoi(""))} />
      <div className="flex gap-3"><button className="nut nut-chinh" disabled={dang}>{t("Khôi phục")}</button><NutHuy /></div>
    </form>
  );
}
