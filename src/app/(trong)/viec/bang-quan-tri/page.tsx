import Link from "@/thanh-phan/lien-ket";
import { notFound } from "next/navigation";
import { voiPhien } from "@/lib/csdl";
import { mauPhong, MOI_TRANG, TEN_LOAI_PHONG, TEN_PHAM_VI, TEN_VAI_TRO, type TrangThai, type VaiTro } from "@/lib/kieu";
import { ngay } from "@/lib/ngay";
import { tenLoai } from "@/lib/ngon-ngu";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { canNguoi } from "@/lib/phien";
import { tieuDe } from "@/lib/tieu-de";
import { danhSach, docLoc, dsLoai, dsPhong, xepTen } from "@/lib/truy-van";
import { DauTrang, Nhan, NhanBaoMat, NhanPhong } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { LocTaiLieu } from "@/thanh-phan/loc-tai-lieu";
import { SoTrang } from "@/thanh-phan/so-trang";

export const generateMetadata = () => tieuDe("Bảng quản trị");

const GOC = "/viec/bang-quan-tri";
type Nguoi = {
  id: string; ten: string; dn: string; tt: TrangThai; qt: boolean; luc: Date; so: number;
  phong: { id: string; ten: string; mau: string; rieng_tu: boolean; vai_tro: VaiTro }[];
};

/** Chỉ xem. Mọi câu đọc chạy bằng quyền của quản trị viên, nên tài liệu Giới hạn và Bảo mật cao không được xem thì không có trong danh sách và số đếm. */
export default async function BangQuanTri({ searchParams }: PageProps<"/viec/bang-quan-tri">) {
  const n = await canNguoi();
  if (!n.quanTri) notFound();
  const tham = await searchParams, loc = docLoc(tham), muc = tham.muc === "phong" || tham.muc === "tai-lieu" ? tham.muc : "nguoi";
  const t = await layT(), nn = await layNgonNgu();
  const kq = await voiPhien(n.phien, async (hoi) => ({
    dem: (await hoi<{ nguoi: number; phong: number; tl: number }>("select (select count(*)::int from nguoi_dung) nguoi,(select count(*)::int from phong) phong,(select count(*)::int from tai_lieu where trang_thai='xuat_ban') tl"))[0],
    nguoi: muc !== "nguoi" ? [] : await hoi<Nguoi>(
      `select n.id,n.ten,n.ten_dang_nhap dn,n.trang_thai tt,n.la_quan_tri qt,n.them_luc luc,coalesce(d.so,0) so,coalesce(p.phong,'[]') phong
       from nguoi_dung n left join (select phu_trach_id,count(*)::int so from tai_lieu where trang_thai='xuat_ban' group by 1) d on d.phu_trach_id=n.id
       left join lateral (select jsonb_agg(jsonb_build_object('id',g.id,'ten',g.ten,'mau',g.mau,'rieng_tu',g.rieng_tu,'vai_tro',m.vai_tro) order by g.ten) phong
         from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null and not g.la_chung where m.nguoi_id=n.id) p on true`),
    phong: muc === "nguoi" ? [] : await dsPhong(hoi, muc === "phong" ? "true" : undefined),
    loai: muc === "tai-lieu" ? await dsLoai(hoi) : [],
    tl: muc === "tai-lieu" ? await danhSach(hoi, loc, MOI_TRANG) : null,
  }));
  xepTen(kq.nguoi, (u) => (u.tt === "da_xoa" ? 1 : 0));
  const dau = (cot: string[]) => <thead><tr>{cot.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>;
  const the = [["nguoi", t("Thành viên|nhiều"), kq.dem.nguoi], ["phong", t("Phòng"), kq.dem.phong], ["tai-lieu", t("Tài liệu|nhiều"), kq.dem.tl]] as const;
  return (
    <div className="grid gap-5">
      <DauTrang ten={t("Bảng quản trị")} phu={t("Chỉ để xem. Danh sách và số tài liệu chỉ tính tài liệu bạn được xem.")} t={t} />
      <nav aria-label={t("Bảng quản trị")} className="grid grid-cols-3 gap-2 md:gap-3">
        {the.map(([ma, ten, so]) => (
          <Link key={ma} href={`${GOC}?muc=${ma}`} aria-current={muc === ma ? "page" : undefined}
            className={`the flex flex-col justify-between gap-0.5 px-1.5 py-3 min-[360px]:px-2 text-muc no-underline hover:text-muc md:px-4 ${muc === ma ? "border-nhan bg-nhat shadow-[inset_0_0_0_1px_var(--color-nhan)]" : ""}`}>
            <span className="text-[13px] font-semibold max-[374px]:text-[12px] max-[374px]:tracking-tight max-[359px]:text-[11px] md:text-[15px]">{ten}</span><span className="text-[24px] leading-tight font-bold md:text-[28px]">{so}</span>
          </Link>
        ))}
      </nav>
      {muc === "nguoi" && (
        <LocBang nhan={t("Tìm thành viên")} goiY={t("Tìm theo tên hoặc tên đăng nhập")} hep
          dau={dau([t("Tên"), t("Tên đăng nhập"), t("Phòng|một"), t("Vai trò"), t("Trạng thái"), t("Tài liệu|nhiều"), t("Ngày thêm")])}
          dong={kq.nguoi.map((u) => ({ chu: `${u.ten} ${u.dn} ${u.phong.map((g) => g.ten).join(" ")}`, o: (
            <tr key={u.id}>
              <th scope="row">{u.ten}</th><td data-ten={t("Tên đăng nhập")}>{u.dn}</td>
              <td className="max-md:hidden"><span className="grid justify-items-start gap-1.5">{u.phong.map((g) => <NhanPhong key={g.id} ten={g.ten} mau={g.mau} rieng={g.rieng_tu} t={t} />)}{!u.phong.length && !u.qt && <span className="phu">{t("Phòng Chung")}</span>}</span></td>
              <td className="max-md:hidden"><span className="grid gap-1.5 leading-[27px] whitespace-nowrap">{u.qt && <span>{t("Quản trị viên")}</span>}{u.phong.map((g) => <span key={g.id}>{t(TEN_VAI_TRO[g.vai_tro])}</span>)}</span></td>
              <td className="md:hidden"><span className="phu">{[u.qt && t("Quản trị viên"), ...u.phong.map((g) => `${g.ten}: ${t(TEN_VAI_TRO[g.vai_tro])}`)].filter(Boolean).join(", ") || t("Phòng Chung")}</span></td>
              <td>{u.tt === "da_xoa" ? <Nhan kieu="den">{t("Đã xóa")}</Nhan> : u.tt === "cho_xac_nhan" ? <Nhan kieu="cu">{t("Chưa kích hoạt")}</Nhan> : <Nhan kieu="tot">{t("Đang dùng")}</Nhan>}</td>
              <td data-ten={t("Tài liệu|nhiều")}>{u.so}</td><td data-ten={t("Ngày thêm")} className="md:whitespace-nowrap">{ngay(u.luc, nn)}</td>
            </tr>
          ) }))} />
      )}
      {muc === "phong" && (
        <LocBang tim={false}
          dau={dau([t("Tên phòng"), t("Loại"), t("Trưởng phòng"), t("Thành viên|nhiều"), t("Tài liệu|nhiều"), t("Trạng thái")])}
          dong={kq.phong.map((g) => ({ o: (
            <tr key={g.id}>
              <th scope="row"><span className="flex flex-wrap items-center gap-2.5"><span className="size-5 rounded border border-vien" style={{ background: mauPhong(g.mau) }} />{g.ten}</span></th>
              <td data-ten={t("Loại")}>{g.la_chung ? t("Mặc định") : t(TEN_LOAI_PHONG[g.loai])}</td><td data-ten={t("Trưởng phòng")}>{g.la_chung ? t("không có") : g.truong.join(", ") || t("chưa có")}</td>
              <td data-ten={t("Thành viên|nhiều")}>{g.so_nguoi}</td><td data-ten={t("Tài liệu|nhiều")}>{g.so_tai_lieu}</td>
              <td>{g.xoa_luc ? <Nhan kieu="den">{t("Đã xóa")}</Nhan> : g.rieng_tu ? <Nhan kieu="cu">{t("Riêng tư")}</Nhan> : <Nhan kieu="tot">{t("Công khai")}</Nhan>}</td>
            </tr>
          ) }))} />
      )}
      {kq.tl && (
        <div className="grid gap-4">
          <LocTaiLieu goc={GOC} an={{ muc }} q={loc.q} phong={kq.phong} chonPhong={loc.phong} loai={kq.loai} chonLoai={loc.loai} />
          <p role="status" className="phu">{kq.tl.tong ? t("{n} tài liệu, mới nhất ở trên", { n: kq.tl.tong }) : t("Không tìm thấy tài liệu nào")}</p>
          {kq.tl.ds.length > 0 && (
            <table className="bang">
              {dau([t("Tên"), t("Người viết"), t("Phòng|một"), t("Loại"), t("Mức xem"), t("Phiên bản"), t("Cập nhật")])}
              <tbody>{kq.tl.ds.map((d) => (
                <tr key={d.id}>
                  <th scope="row"><Link href={`/tai-lieu/${d.id}?tu=viec`}>{d.ten}</Link></th>
                  <td data-ten={t("Người viết")}>{d.nguoi_viet}</td><td data-ten={t("Phòng|một")}>{d.phong}</td><td data-ten={t("Loại")}>{tenLoai(t, d.loai)}</td>
                  <td>{d.pham_vi === "bao_mat" ? <NhanBaoMat t={t} /> : <Nhan kieu="cu">{t(TEN_PHAM_VI[d.pham_vi])}</Nhan>}</td>
                  <td data-ten={t("Phiên bản")}>{d.so}</td><td data-ten={t("Cập nhật")} className="md:whitespace-nowrap">{ngay(d.ngay, nn)}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
          <SoTrang trang={kq.tl.trang} so={Math.ceil(kq.tl.tong / MOI_TRANG)} t={t}
            ve={(trang) => `${GOC}?${new URLSearchParams(Object.entries({ muc, q: loc.q, phong: loc.phong, loai: loc.loai, trang: trang > 1 ? String(trang) : "" }).filter(([, v]) => v))}`} />
        </div>
      )}
    </div>
  );
}
