import Link from "@/thanh-phan/lien-ket";
import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { mauPhong, TEN_VAI_TRO, type TrangThai, type VaiTro } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { quyetDinh } from "@/lib/thao-tac";
import { khoiPhucMau } from "@/lib/thao-tac-tai-khoan";
import { tieuDe } from "@/lib/tieu-de";
import { DauTrang, Nhan, NhanPhong } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { NutViec, NutXacNhan } from "@/thanh-phan/nut-viec";

export const generateMetadata = () => tieuDe("Thành viên|nhiều");
export const maxDuration = 60;

type Nguoi = {
  id: string; ten: string; dn: string; tt: TrangThai; qt: boolean; sai: boolean; sua: boolean; nhan_su: boolean; xoa_luc: Date | null; nguoi_xoa: string | null; de_nghi: string | null; cua_toi: boolean; truong: string[]; la_truong: boolean;
  phong: { id: string; ten: string; mau: string; rieng_tu: boolean; vai_tro: VaiTro }[];
};

export default async function ThanhVien() {
  const n = await canNguoi();
  if (!n.quanTri && !n.nhanSu) notFound();
  const t = await layT(), nn = await layNgonNgu();
  const ds = await voiPhien(n.phien, (hoi) => hoi<Nguoi>(
    `select n.id,n.ten,n.ten_dang_nhap dn,n.trang_thai tt,n.la_quan_tri qt,exists(select 1 from ho_so_sai h where h.nguoi_id=n.id) sai,sua_duoc_nguoi(n.id) sua,n.xoa_luc,x.ten nguoi_xoa,q.id de_nghi,coalesce(q.nguoi_de_nghi=toi(),false) cua_toi,
      coalesce(p.phong,'[]') phong,coalesce(p.nhan_su,false) nhan_su,coalesce(p.la_truong,false) la_truong,
      case when q.id is null then '{}' else array(select u.ten from nguoi_dung u where truong_phong_cua(u.id,n.id)) end truong
     from nguoi_dung n left join nguoi_dung x on x.id=n.nguoi_xoa left join de_nghi_xoa_thanh_vien q on q.nguoi_bi_xoa=n.id and q.trang_thai='cho'
     left join lateral (select jsonb_agg(jsonb_build_object('id',g.id,'ten',g.ten,'mau',g.mau,'rieng_tu',g.rieng_tu,'vai_tro',m.vai_tro) order by g.ten) phong,bool_or(g.la_nhan_su) nhan_su,bool_or(m.vai_tro='truong_phong') la_truong
       from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null where m.nguoi_id=n.id) p on true
     order by exists(select 1 from ho_so_sai h where h.nguoi_id=n.id) desc,n.trang_thai='da_xoa',n.trang_thai='dang_dung',n.ten`));
  return (
    <div className="grid gap-5">
      <DauTrang ve="/viec" veTen={t("Việc của tôi")} ten={t("Thành viên|nhiều")} t={t} phai={<Link href="/viec/thanh-vien/moi" className="nut nut-chinh">{t("Thêm thành viên")}</Link>}
        phu={n.quanTri ? t("Thêm, sửa, xóa và khôi phục thành viên.") : n.truongNhanSu ? t("Thêm, sửa và đề nghị xóa thành viên.") : t("Thêm, sửa và đề nghị xóa thành viên. Người của Phòng Nhân sự do trưởng phòng nhân sự sửa.")} />
      <LocBang nhan={t("Tìm thành viên")} goiY={t("Tìm theo tên hoặc tên đăng nhập")}
        dau={<thead><tr>{[t("Tên"), t("Tên đăng nhập"), t("Phòng|một"), t("Vai trò"), t("Trạng thái")].map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col"><span className="sr-only">{t("Việc làm được")}</span></th></tr></thead>}
        dong={ds.map((u) => ({
          chu: `${u.ten} ${u.dn} ${u.phong.map((g) => g.ten).join(" ")}`,
          o: (
            <tr key={u.id} className="max-md:border-l-8" style={{ borderLeftColor: mauPhong(u.phong[0]?.mau) }}>
              <th scope="row">{u.ten}</th><td className="md:min-w-[130px]">{u.dn}</td>
              <td className="max-md:hidden"><span className="grid justify-items-start gap-1.5">{u.phong.map((g) => <NhanPhong key={g.id} ten={g.ten} mau={g.mau} rieng={g.rieng_tu} t={t} />)}{!u.phong.length && !u.qt && <span className="phu">{t("Chưa ở phòng nào")}</span>}</span></td>
              <td className="max-md:hidden"><span className="grid gap-1.5 leading-[27px] whitespace-nowrap">{u.qt && <span>{t("Quản trị viên")}</span>}{u.phong.map((g) => <span key={g.id}>{t(TEN_VAI_TRO[g.vai_tro])}</span>)}</span></td>
              <td className="md:hidden"><span className="phu">{u.qt ? t("Quản trị viên") : u.phong.map((g) => `${g.ten}: ${t(TEN_VAI_TRO[g.vai_tro])}`).join(", ") || t("Chưa ở phòng nào")}</span></td>
              <td>
                {u.tt === "da_xoa" ? <><Nhan kieu="den">{t("Đã xóa")}</Nhan>{u.nguoi_xoa && u.xoa_luc && <span className="block text-[14px] text-phu">{t("{ten} xóa, {ngay}", { ten: u.nguoi_xoa, ngay: ngay(u.xoa_luc, nn) })}</span>}</>
                  : u.de_nghi ? <Nhan kieu="cho">{t("Chờ {ten} đồng ý xóa", { ten: u.la_truong || !u.truong.length ? t("trưởng phòng nhân sự") : u.truong.join(", ") })}</Nhan>
                  : u.sai ? <Nhan kieu="cho">{t("Báo sai thông tin")}</Nhan> : u.tt === "cho_xac_nhan" ? <Nhan kieu="cu">{t("Chưa kích hoạt")}</Nhan> : <Nhan kieu="tot">{t("Đang dùng")}</Nhan>}
              </td>
              <td>
                <span className="flex flex-wrap gap-x-4">
                  {u.tt === "da_xoa" ? (n.quanTri ? <Link href={`/viec/thanh-vien/${u.id}`} className="nut-chu" aria-label={`${t("Khôi phục")} ${u.ten}`}>{t("Khôi phục")}</Link> : <span className="phu">{t("Quản trị viên khôi phục")}</span>)
                    : u.id === n.id ? <span className="phu">{t("Bạn")}</span>
                    : u.sua ? <Link href={`/viec/thanh-vien/${u.id}`} className="nut-chu" aria-label={`${t("Sửa")} ${u.ten}`}>{t("Sửa")}</Link>
                    : <span className="phu">{u.qt ? t("Quản trị viên sửa") : t("Trưởng phòng nhân sự sửa")}</span>}
                  {u.de_nghi && (u.cua_toi || n.quanTri) && <NutViec viec={quyetDinh.bind(null, "xoa_thanh_vien", u.de_nghi, false)} xong={t("Đã hủy đề nghị")} className="nut-chu">{t("Hủy đề nghị")}</NutViec>}
                </span>
              </td>
            </tr>
          ),
        }))} />
      <div className="flex flex-wrap gap-3">
        <Link href="/viec/thanh-vien/nhat-ky" className="nut nut-phu">{t("Nhật ký thay đổi quyền")}</Link>
        {n.quanTri && <NutXacNhan nut={t("Khôi phục dữ liệu mẫu")} xoa tieuDe={t("Đưa app về dữ liệu mẫu ban đầu?")} dongY={t("Khôi phục dữ liệu mẫu")} viec={khoiPhucMau} xong={t("Đã khôi phục dữ liệu mẫu")}
          noiDung={<p>{t("Chỉ có trong bản dùng thử. Mọi tài liệu, tài khoản và thay đổi đã làm khi thử sẽ mất. Người khác phải đăng nhập lại.")}</p>} />}
      </div>
    </div>
  );
}
