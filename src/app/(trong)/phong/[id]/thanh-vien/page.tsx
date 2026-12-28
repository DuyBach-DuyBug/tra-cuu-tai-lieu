import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { dungMa, TEN_VAI_TRO, type VaiTro } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { duaKhoiPhong } from "@/lib/thao-tac";
import { tieuDe } from "@/lib/tieu-de";
import { dsPhong, xepTen } from "@/lib/truy-van";
import { DauTrang } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { NutXacNhan } from "@/thanh-phan/nut-viec";
import { TenTrang } from "@/thanh-phan/duong-ve";

export const generateMetadata = () => tieuDe("Thành viên của phòng");

export default async function ThanhVienPhong({ params }: PageProps<"/phong/[id]/thanh-vien">) {
  const n = await canNguoi();
  const { id } = await params;
  if (!dungMa(id)) notFound();
  const t = await layT(), nn = await layNgonNgu();
  const kq = await voiPhien(n.phien, async (hoi) => {
    const [g] = await dsPhong(hoi, "g.id=$1 and g.xoa_luc is null and not g.la_chung and quan_ly_phong(g.id)", [id]);
    return g && { g, ds: await hoi<{ id: string; ten: string; vai_tro: VaiTro; vao_luc: Date; mau: boolean }>(
      "select n.id,n.ten,n.la_mau mau,m.vai_tro,m.vao_luc from thanh_vien m join nguoi_dung n on n.id=m.nguoi_id and n.trang_thai<>'da_xoa' where m.phong_id=$1", [id]) };
  });
  if (!kq) notFound();
  const { g, ds } = kq;
  xepTen(ds, (u) => (u.vai_tro === "truong_phong" ? 0 : 1));
  const duyet = n.quanTri || n.truongNhanSu;
  return (
    <div className="grid gap-5">
      <TenTrang duong={`/phong/${id}`} ten={g.ten} />
      <DauTrang ten={t("Thành viên của phòng")} phu={`${g.ten} · ${t("{n} thành viên", { n: ds.length })}`} t={t} />
      <LocBang nhan={t("Tìm thành viên")} goiY={t("Tìm theo tên")} rong={t("Phòng chưa có ai.")}
        dau={<thead><tr>{[t("Tên"), t("Vai trò"), t("Vào phòng ngày")].map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col"><span className="sr-only">{t("Việc làm được")}</span></th></tr></thead>}
        dong={ds.map((u) => ({
          chu: u.ten,
          o: (
            <tr key={u.id}>
              <th scope="row">{u.ten}{u.id === n.id && ` (${t("bạn")})`}</th><td>{t(TEN_VAI_TRO[u.vai_tro])}</td><td data-ten={t("Vào phòng ngày")}>{ngay(u.vao_luc, nn)}</td>
              <td>{u.id !== n.id && (u.vai_tro !== "truong_phong" || duyet) && (
                <NutXacNhan nut={t("Đưa ra khỏi phòng")} className="nut-chu" xoa tieuDe={t("Đưa {ten} ra khỏi phòng?", { ten: u.ten })} dongY={t("Đưa ra khỏi phòng")} viec={duaKhoiPhong.bind(null, u.id, id)} xong={t("Đã đưa {ten} ra khỏi phòng", { ten: u.ten })}
                  noiDung={<p>{t("Người này không còn xem được tài liệu riêng của {phong}. Tài khoản và các phòng khác vẫn giữ nguyên. Tài liệu đang phụ trách trong phòng chuyển về trưởng phòng.", { phong: g.ten })}</p>} />
              )}</td>
            </tr>
          ),
        }))} />
      <p className="phu">{t("Phòng Nhân sự và quản trị viên thêm người vào phòng.")}</p>
    </div>
  );
}
