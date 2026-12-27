import Link from "@/thanh-phan/lien-ket";
import { ngay } from "@/lib/ngay";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { layLaiBan } from "@/lib/thao-tac";
import { tieuDe } from "@/lib/tieu-de";
import { canTaiLieu } from "@/lib/truy-van";
import { BieuTuong } from "@/thanh-phan/bieu-tuong";
import { DauTrang, Nhan } from "@/thanh-phan/chung";
import { LocBang } from "@/thanh-phan/loc-bang";
import { NutXacNhan } from "@/thanh-phan/nut-viec";

export const generateMetadata = () => tieuDe("Lịch sử phiên bản");

export default async function LichSu({ params }: PageProps<"/tai-lieu/[id]/lich-su">) {
  const { id } = await params;
  const t = await layT(), nn = await layNgonNgu();
  const { d, ds } = await canTaiLieu(id, "sua", async (hoi) => ({
    ds: await hoi<{ id: string; so: number; doi_gi: string; nguoi: string; luc: Date }>("select p.id,p.so,p.doi_gi,n.ten nguoi,p.luc from phien_ban p join nguoi_dung n on n.id=p.nguoi_dang where p.tai_lieu_id=$1 order by p.so desc", [id]),
  }));
  return (
    <div className="grid gap-5">
      <DauTrang ve={`/tai-lieu/${id}?tu=viec`} veTen={t("Tài liệu")} ten={t("Lịch sử phiên bản")} phu={d.ten} t={t} />
      <LocBang tim={false}
        dau={<thead><tr>{[t("Phiên bản"), t("Trạng thái"), t("Đổi gì"), t("Người đăng"), t("Ngày")].map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col"><span className="sr-only">{t("Việc làm được")}</span></th></tr></thead>}
        dong={ds.map((p) => ({ o: (
            <tr key={p.id}>
              <th scope="row"><span className="md:hidden">{t("Phiên bản")} </span>{p.so}</th>
              <td>{p.id === d.ban_id ? <Nhan kieu="tot"><BieuTuong ten="dau" co={14} />{t("Bản đang dùng")}</Nhan> : <Nhan kieu="cu">{t("Bản cũ")}</Nhan>}</td>
              <td data-ten={t("Đổi gì")}>{p.doi_gi === "Bản đầu tiên" ? t("Bản đầu tiên") : p.doi_gi}</td><td data-ten={t("Người đăng")}>{p.nguoi}</td><td data-ten={t("Ngày")}>{ngay(p.luc, nn)}</td>
              <td>
                <span className="flex flex-wrap gap-x-5">
                  <Link href={p.id === d.ban_id ? `/tai-lieu/${id}?tu=viec` : `/tai-lieu/${id}?ban=${p.so}`} className="nut-chu">{t("Xem")}</Link>
                  {p.id !== d.ban_id && (
                    <NutXacNhan nut={t("Lấy lại")} className="nut-chu" tieuDe={t("Lấy lại phiên bản {n}?", { n: p.so })} dongY={t("Lấy lại")} viec={layLaiBan.bind(null, id, p.id, d.ban_id)} xong={t("Đã đăng phiên bản {n}", { n: d.so + 1 })}
                      noiDung={<p>{t("App đăng phiên bản {moi} có nội dung giống phiên bản {cu} và dùng ngay. Phiên bản {nay} vẫn nằm trong lịch sử.", { moi: d.so + 1, cu: p.so, nay: d.so })}</p>} />
                  )}
                </span>
              </td>
            </tr>
          ) }))} />
      <p className="phu">{t("Lấy lại được bất kỳ bản cũ nào. Các bản khác vẫn nằm trong lịch sử.")}</p>
    </div>
  );
}
