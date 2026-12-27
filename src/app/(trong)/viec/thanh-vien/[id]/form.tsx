"use client";
import Link from "@/thanh-phan/lien-ket";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { banGiao, type CanBanGiao, capLaiMatKhau, khoiPhucThanhVien, luuTaiKhoan, type VaiPhong, xoaThanhVien } from "@/lib/thao-tac-tai-khoan";
import { BieuTuong } from "@/thanh-phan/bieu-tuong";
import { LoiBao } from "@/thanh-phan/chung";
import { HopThoai } from "@/thanh-phan/hop-thoai";
import { baoXong, useLam } from "@/thanh-phan/lam";
import { useT } from "@/thanh-phan/ngon-ngu";
import { NutXacNhan } from "@/thanh-phan/nut-viec";
import { ONhap, veO } from "@/thanh-phan/o-nhap";
import { ChonVai, MatKhauTam, type PhongChon } from "../chon-vai";

type U = { id: string; ten: string; mau: boolean; qt: boolean; sai: string | null; cho: boolean; vai: VaiPhong[]; nguoiDuyet: string };
const DONG = "flex w-full items-center gap-4 rounded-xl border bg-white p-4 text-left hover:shadow-md";

type P = { u: U; phong: PhongChon[]; giao: CanBanGiao[]; quanTri: boolean; duyet: boolean };
/** Giữ hộp mật khẩu tạm ở ngoài hai form: khôi phục xong trang vẽ lại thành form sửa mà mật khẩu vẫn còn hiện. */
export function KhungThanhVien({ daXoa, ...p }: P & { daXoa: boolean }) {
  const t = useT();
  const duong = useRouter();
  const [mk, datMk] = useState<{ mk: string; khoiPhuc: boolean } | null>(null);
  const dong = () => (mk?.khoiPhuc && duong.push("/viec/thanh-vien"), datMk(null));
  return (
    <>
      {daXoa ? <KhoiPhuc id={p.u.id} ten={p.u.ten} xong={(x) => datMk({ mk: x, khoiPhuc: true })} /> : <FormSua {...p} datMk={(x) => datMk({ mk: x, khoiPhuc: false })} />}
      <HopThoai mo={!!mk} dong={dong} tieuDe={mk?.khoiPhuc ? t("Đã khôi phục {ten}", { ten: p.u.ten }) : t("Đã cấp lại mật khẩu")}><MatKhauTam mk={mk?.mk ?? ""} ten={p.u.ten} /><button type="button" className="nut nut-chinh justify-self-end" onClick={dong}>{t("Tôi đã ghi lại")}</button></HopThoai>
    </>
  );
}

function FormSua({ u, phong, giao, quanTri, duyet, datMk }: P & { datMk: (mk: string) => void }) {
  const t = useT();
  const duong = useRouter();
  const { dang, lam } = useLam();
  const [ten, datTen] = useState(u.ten);
  const [vai, datVai] = useState(u.vai);
  const [goc] = useState(u.vai);
  const [qt, datQt] = useState(u.qt);
  const [loi, datLoi] = useState<{ ma: string; loi: string } | null>(null);
  const cua = (o: string) => (loi?.ma === o ? loi.loi : undefined);
  if (u.mau) return <p className="rounded-xl bg-can-nhat p-4">{t("{ten} là tài khoản dùng chung để thử app nên không sửa hay xóa được.", { ten: u.ten })}</p>;
  return (
    <div className="grid gap-6">
      {u.sai && <div className="rounded-xl bg-can-nhat p-4"><p className="font-semibold">{t("{ten} báo thông tin chưa đúng", { ten: u.ten })}</p><p className="[overflow-wrap:anywhere]">“{u.sai}” {t("Sửa xong và bấm Lưu, người này đăng nhập lại là kích hoạt được.")}</p></div>}
      <form noValidate className="grid gap-5" onSubmit={(e) => {
        e.preventDefault();
        lam(() => luuTaiKhoan(u.id, { ten, vai, quanTri: quanTri ? qt : null }), (kq) => {
          if (!kq.ok) return datLoi(kq), veO(kq.ma);
          baoXong(kq.choDuyet ? t("Đã lưu. Vai trò trưởng phòng đang chờ duyệt") : t("Đã lưu"));
          duong.push("/viec/thanh-vien");
        });
      }}>
        <ONhap id="ten" nhan={t("Họ tên")} batBuoc maxLength={100} value={ten} loi={cua("ten")} onChange={(e) => (datTen(e.target.value), datLoi(null))} />
        <ChonVai phong={phong} vai={vai} goc={goc} doi={(v) => (datVai(v), datLoi(null))} duyet={duyet} loi={cua("phong")} />
        {quanTri && (
          <fieldset><legend className="nhan-o">{t("Quyền quản trị")}</legend>
            <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-nhan" checked={qt} onChange={(e) => datQt(e.target.checked)} />{t("Là quản trị viên")}</label>
          </fieldset>
        )}
        {loi && !["ten", "phong"].includes(loi.ma) && <LoiBao>{loi.loi}</LoiBao>}
        <div className="flex gap-3"><button className="nut nut-chinh min-w-32" disabled={dang}>{t("Lưu")}</button><Link href="/viec/thanh-vien" className="nut nut-phu">{t("Hủy")}</Link></div>
      </form>
      {giao.length > 0 && (
        <section className="grid gap-3 border-t border-vien pt-5">
          <h2>{t("Bàn giao tài liệu")}</h2>
          <p className="phu">{t("Chọn người nhận trước khi đưa {ten} ra khỏi phòng hoặc xóa. Nếu {ten} chỉ thôi làm trưởng phòng mà vẫn ở lại phòng thì không cần bàn giao.", { ten: u.ten })}</p>
          {giao.map((g) => <BanGiao key={g.phong_id} u={u} g={g} />)}
        </section>
      )}
      <section className="grid gap-3 border-t border-vien pt-5">
        <h2>{t("Thao tác khác")}</h2>
        <NutXacNhan className={`${DONG} border-vien`} tieuDe={t("Cấp lại mật khẩu cho {ten}?", { ten: u.ten })} dongY={t("Cấp lại mật khẩu")}
          nut={<><span className="rounded-lg bg-nhat p-2.5 text-nhan"><BieuTuong ten="chia" /></span><span className="grid flex-1"><span className="font-semibold">{t("Cấp lại mật khẩu tạm")}</span><span className="text-[14px] text-phu">{t("Khi người này quên mật khẩu. Mật khẩu cũ hết dùng được")}</span></span><BieuTuong ten="toi" /></>}
          noiDung={<p>{t("Mật khẩu cũ hết dùng được ngay và người này bị đăng xuất khỏi mọi máy. App cấp mật khẩu tạm, dùng được 7 ngày.")}</p>}
          viec={async () => {
            const kq = await capLaiMatKhau(u.id);
            if (kq.ok) datMk(kq.mk);
            return kq;
          }} />
        {u.cho ? <p className="rounded-xl bg-can-nhat p-4">{t("Đang chờ {ten} đồng ý xóa. Hủy đề nghị ở trang Thành viên.", { ten: u.nguoiDuyet })}</p> : (
          <NutXacNhan className={`${DONG} border-[#e3b5b1] text-loi`} xoa lyDo tieuDe={quanTri ? t("Xóa {ten}?", { ten: u.ten }) : t("Đề nghị xóa {ten}?", { ten: u.ten })} dongY={quanTri ? t("Xóa thành viên") : t("Gửi đề nghị")}
            nut={<><span className="rounded-lg bg-loi-nhat p-2.5"><BieuTuong ten="thung" /></span><span className="grid flex-1"><span className="font-semibold">{quanTri ? t("Xóa thành viên") : t("Đề nghị xóa thành viên")}</span><span className="text-[14px] text-phu">{quanTri ? t("Xóa ngay, không cần ai đồng ý") : t("Chỉ xóa khi {ten} đồng ý", { ten: u.nguoiDuyet })}</span></span><BieuTuong ten="toi" /></>}
            noiDung={<p>{quanTri ? t("Người này mất quyền vào app ngay. Lịch sử vẫn giữ tên, trưởng phòng nhận thông báo. Bạn khôi phục được sau này.") : t("{ten} đồng ý thì người này mới bị xóa. Trong lúc chờ, người này vẫn dùng app. Chỉ quản trị viên khôi phục được.", { ten: u.nguoiDuyet })}</p>}
            viec={xoaThanhVien.bind(null, u.id)} xong={quanTri ? t("Đã xóa thành viên") : t("Đã gửi đề nghị xóa")} ve="/viec/thanh-vien" />
        )}
      </section>
    </div>
  );
}

/** Phòng không có trưởng phòng khác: Nhân sự chọn người nhận. Chỉ hiện số lượng vì Nhân sự có thể không được xem tên tài liệu. */
function BanGiao({ u, g }: { u: U; g: CanBanGiao }) {
  const t = useT();
  const { dang, lam } = useLam();
  const [nhan, datNhan] = useState("");
  const [mo, datMo] = useState(false);
  const [loi, datLoi] = useState("");
  const o = `nhan-${g.phong_id}`, tenNhan = g.nguoi.find((n) => n.id === nhan)?.ten ?? "";
  return (
    <div className="grid gap-3 rounded-xl bg-can-nhat p-4">
      <p>{t("{phong}: {n} tài liệu đang do {ten} phụ trách, phòng không có trưởng phòng khác.", { phong: g.phong, n: g.so, ten: u.ten })}</p>
      {!g.duoc ? <p>{t("{ten} là trưởng phòng nên việc này cần trưởng phòng nhân sự làm.", { ten: u.ten })}</p>
        : !g.nguoi.length ? <p>{t("Chưa có ai nhận được. Hãy thêm một người vào phòng này, hoặc nhờ quản trị viên bàn giao.")}</p> : (
          <form className="grid gap-3" onSubmit={(e) => (e.preventDefault(), datLoi(""), datMo(true))}>
            <div className="grid gap-1.5">
              <label htmlFor={o} className="nhan-o bat-buoc">{t("Người nhận")}</label>
              <select id={o} required className="o" value={nhan} onChange={(e) => datNhan(e.target.value)}>
                <option value="" disabled>{t("Chọn người")}</option>
                {g.nguoi.map((n) => <option key={n.id} value={n.id}>{n.nhan_su ? t("{ten} (Phòng Nhân sự)", { ten: n.ten }) : n.ten}</option>)}
              </select>
              {g.nguoi[0].nhan_su && <p className="phu">{t("Phòng này không còn ai khác nên người nhận là người của Phòng Nhân sự.")}</p>}
            </div>
            <button className="nut nut-chinh justify-self-start">{t("Bàn giao")}</button>
          </form>
        )}
      <HopThoai mo={mo} dong={() => datMo(false)} tieuDe={t("Bàn giao {n} tài liệu cho {ten}?", { n: g.so, ten: tenNhan })}>
        <p>{t("{nhan} thành người phụ trách và xem được các tài liệu này ngay. {ten} không còn sửa được, và không xem được nữa nếu không thuộc danh sách người xem.", { nhan: tenNhan, ten: u.ten })}</p>
        <LoiBao>{loi}</LoiBao>
        <div className="flex justify-end gap-3">
          <button type="button" className="nut nut-phu" onClick={() => datMo(false)}>{t("Hủy")}</button>
          <button type="button" className="nut nut-chinh" disabled={dang} onClick={() => lam(() => banGiao(u.id, g.phong_id, nhan), (kq) => (kq.ok ? (datMo(false), baoXong(t("Đã bàn giao {n} tài liệu", { n: kq.so }))) : datLoi(kq.loi)))}>{t("Bàn giao")}</button>
        </div>
      </HopThoai>
    </div>
  );
}

function KhoiPhuc({ id, ten, xong }: { id: string; ten: string; xong: (mk: string) => void }) {
  const t = useT();
  const { dang, lam } = useLam();
  const [loi, datLoi] = useState("");
  return (
    <section className="grid gap-4 rounded-xl bg-can-nhat p-5">
      <h2>{t("Khôi phục {ten}?", { ten })}</h2>
      <p>{t("Người này trở lại phòng với vai trò cũ và phải đổi mật khẩu khi đăng nhập. App cấp mật khẩu tạm, dùng được 7 ngày.")}</p>
      <LoiBao>{loi}</LoiBao>
      <div className="flex gap-3"><button type="button" className="nut nut-chinh" disabled={dang} onClick={() => lam(() => khoiPhucThanhVien(id), (kq) => (kq.ok ? xong(kq.mk) : datLoi(kq.loi)))}>{t("Khôi phục")}</button><Link href="/viec/thanh-vien" className="nut nut-phu">{t("Hủy")}</Link></div>
    </section>
  );
}
