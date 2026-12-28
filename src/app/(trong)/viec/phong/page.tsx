import Link from "@/thanh-phan/lien-ket";
import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { mauPhong, TEN_LOAI_PHONG } from "@/lib/kieu";
import { layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { quyetDinh } from "@/lib/thao-tac";
import { tieuDe } from "@/lib/tieu-de";
import { dsPhong } from "@/lib/truy-van";
import { BieuTuong } from "@/thanh-phan/bieu-tuong";
import { DauTrang, Nhan } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { NutViec } from "@/thanh-phan/nut-viec";

export const generateMetadata = () => tieuDe("Quản lý phòng");

export default async function QuanLyPhong() {
  const n = await canNguoi();
  if (!n.quanTri && !n.nhanSu) notFound();
  const t = await layT();
  const { ds, cho } = await voiPhien(n.phien, async (hoi) => ({
    ds: await dsPhong(hoi, n.quanTri ? "true" : undefined),
    cho: new Map((await hoi<{ phong_id: string; id: string; toi: boolean }>("select phong_id,id,nguoi_de_nghi=toi() toi from de_nghi_xoa_phong where trang_thai='cho'")).map((x) => [x.phong_id, x])),
  }));
  return (
    <div className="grid gap-5">
      <DauTrang ten={t("Quản lý phòng")} phu={n.quanTri ? t("Bạn xóa phòng ngay được, và khôi phục được phòng đã xóa.") : t("Xóa phòng cần trưởng phòng đó và trưởng phòng nhân sự cùng đồng ý.")} t={t}
        phai={<Link href="/viec/phong/moi" className="nut nut-chinh">{t("Thêm phòng")}</Link>} />
      <LocBang nhan={t("Tìm phòng")} goiY={t("Tên phòng")} hep
        dau={<thead><tr>{[t("Tên phòng"), t("Loại"), t("Trưởng phòng"), t("Thành viên|nhiều")].map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col"><span className="sr-only">{t("Việc làm được")}</span></th></tr></thead>}
        dong={ds.map((g) => {
            const x = cho.get(g.id);
            return { chu: g.ten, o: (
              <tr key={g.id}>
                <th scope="row"><span className="flex flex-wrap items-center gap-2.5"><span className="size-5 rounded border border-vien" style={{ background: mauPhong(g.mau) }} />{g.ten}{g.rieng_tu && <Nhan kieu="cu"><BieuTuong ten="khoa" co={14} />{t("Riêng tư")}</Nhan>}</span></th>
                <td data-ten={t("Loại")}>{g.la_chung ? t("Mặc định") : t(TEN_LOAI_PHONG[g.loai])}</td><td data-ten={t("Trưởng phòng")}>{g.la_chung ? t("không có") : g.truong.join(", ") || t("chưa có")}</td><td data-ten={t("Thành viên|nhiều")}>{g.so_nguoi}</td>
                <td>{g.la_chung ? <span className="phu">{t("Không sửa, không xóa được")}</span> : (
                  <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    {g.xoa_luc && <Nhan kieu="den">{t("Đã xóa")}</Nhan>}{x && <Nhan kieu="cho">{t("Chờ đồng ý xóa")}</Nhan>}
                    <Link href={`/viec/phong/${g.id}`} className="nut-chu" aria-label={`${g.xoa_luc ? t("Khôi phục") : t("Sửa")} ${g.ten}`}>{g.xoa_luc ? t("Khôi phục") : t("Sửa")}</Link>
                    {x && (x.toi || n.quanTri || n.truongNhanSu) && <NutViec viec={quyetDinh.bind(null, "xoa_phong", x.id, false)} xong={t("Đã hủy đề nghị")} className="nut-chu">{t("Hủy đề nghị")}</NutViec>}
                  </span>
                )}</td>
              </tr>
            ) };
          })} />
    </div>
  );
}
