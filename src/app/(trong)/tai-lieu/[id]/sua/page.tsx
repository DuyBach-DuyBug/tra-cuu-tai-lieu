import type { LoaiFile, PhamVi } from "@/lib/kieu";
import { layT } from "@/lib/ngon-ngu-may-chu";
import { tieuDe } from "@/lib/tieu-de";
import { canTaiLieu, dsChon, dsLoai, moTaVaTuKhoa } from "@/lib/truy-van";
import { DauTrang } from "@/thanh-phan/chung";
import { FormTaiLieu } from "@/thanh-phan/form-tai-lieu";

export const generateMetadata = () => tieuDe("Sửa tài liệu");
export const maxDuration = 60;

type Doi = { ten: string; loai: string; mo_ta: string; tu_khoa: string; phong_id: string; pham_vi: PhamVi; phong_xem: string[]; nguoi_xem: string[]; doi: boolean; soan: string | null; tep: string | null; loai_file: LoaiFile | null; doi_gi: string; luc: Date; im: boolean };

export default async function Sua({ params }: PageProps<"/tai-lieu/[id]/sua">) {
  const { id } = await params;
  const t = await layT();
  const kq = await canTaiLieu(id, "sua", async (hoi, d) => {
    const [s] = await hoi<Doi>("select ten,loai,mo_ta,tu_khoa,phong_id,pham_vi,phong_xem,nguoi_xem,doi_noi_dung doi,noi_dung_soan soan,duong_dan_file tep,loai_file,doi_gi,luc,im_lang im from sua_doi where tai_lieu_id=$1", [d.id]);
    const [p] = await hoi<{ soan: string | null; tep: string }>("select noi_dung_soan soan,duong_dan_file tep from phien_ban where id=$1", [d.ban_id]);
    const xem = await hoi<{ phong_id: string | null; nguoi_id: string | null }>("select phong_id,nguoi_id from duoc_xem where tai_lieu_id=$1", [d.id]);
    const nhan = await hoi<{ phong_id: string | null; nguoi_id: string | null; muc: string }>("select phong_id,nguoi_id,muc from danh_sach_nhan where tai_lieu_id=$1", [d.id]);
    const [{ lan }] = await hoi<{ lan: number }>("select lan_sua lan from tai_lieu where id=$1", [d.id]);
    return { s, lan, p, xem, nhan, ds: await dsChon(hoi), loai: await dsLoai(hoi) };
  });
  const { d, n, s, p, xem } = kq;
  // Bảo mật cao thì phòng, mức xem và người xem đã khóa, luôn lấy theo tài liệu đang dùng
  const daKhoa = d.pham_vi === "bao_mat", sx = daKhoa ? undefined : s;
  const tenFile = (l: string) => t("File đang dùng ({loai})", { loai: l.toUpperCase() });
  // Có thay đổi đã lưu về nội dung thì sửa tiếp từ đó, không thì từ bản đang dùng
  const soan = s?.doi ? s.soan : p.soan;
  const file = s?.doi ? (s.tep ? { tep: s.tep, ten: tenFile(s.loai_file ?? "") } : null) : p.soan === null ? { tep: p.tep, ten: tenFile(d.loai_file) } : null;
  const muc = (m: string) => {
    const ds = kq.nhan.filter((x) => x.muc === m);
    return { phong: ds.flatMap((x) => x.phong_id ?? []), nguoi: ds.flatMap((x) => x.nguoi_id ?? []) };
  };
  return (
    <div className="kho-giay co-o grid gap-5">
      <DauTrang ten={t("Sửa tài liệu")} t={t} />
      <FormTaiLieu ds={kq.ds} loai={kq.loai} nguoi={n.ten} toi={n.id}
        goc={{ ten: s?.ten ?? d.ten, loai: s?.loai ?? d.ma_loai, phong: sx?.phong_id ?? d.ma_phong, moTa: moTaVaTuKhoa(s ?? d), pv: sx?.pham_vi ?? d.pham_vi, soan: soan ?? "", file,
          xem: sx ? { phong: sx.phong_xem, nguoi: sx.nguoi_xem } : { phong: xem.flatMap((x) => x.phong_id ?? []), nguoi: xem.flatMap((x) => x.nguoi_id ?? []) } }}
        sua={{ id: d.id, ban: d.ban_id, so: d.so, lan: kq.lan, luuLuc: s ? new Date(s.luc).toISOString() : null, doiNoiDung: s?.doi ?? false, doiGi: s?.doi_gi ?? "", deBiet: muc("de_biet"), quanTrong: muc("can_xac_nhan"), imLang: s?.im ?? false,
          quyetXem: d.quyet_xem, daKhoa, phuTrach: d.nguoi_viet, cuaToi: d.phu_trach_id === n.id }} />
    </div>
  );
}
