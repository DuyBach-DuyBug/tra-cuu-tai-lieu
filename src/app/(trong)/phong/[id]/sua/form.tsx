"use client";
import Link from "@/thanh-phan/lien-ket";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { luuTrangPhong } from "@/lib/thao-tac";
import { BieuTuong } from "@/thanh-phan/bieu-tuong";
import { LoiBao } from "@/thanh-phan/chung";
import { HopThoai } from "@/thanh-phan/hop-thoai";
import { baoXong, useLam } from "@/thanh-phan/lam";
import { useT } from "@/thanh-phan/ngon-ngu";

const kd = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
export function FormTrangPhong({ id, gioiThieu, dau, ds }: { id: string; gioiThieu: string; dau: string[]; ds: { id: string; ten: string; phong: string | null }[] }) {
  const t = useT();
  const duong = useRouter();
  const { dang, lam } = useLam();
  const [gt, datGt] = useState(gioiThieu);
  const [chon, datChon] = useState(dau);
  const [mo, datMo] = useState(false);
  const [q, datQ] = useState("");
  const [loi, datLoi] = useState("");
  const ten = (i: string) => ds.find((d) => d.id === i)?.ten ?? "";
  const doiCho = (i: number, j: number) => datChon(chon.map((x, k) => (k === i ? chon[j] : k === j ? chon[i] : x)));
  const con = ds.filter((d) => !chon.includes(d.id) && kd(d.ten).includes(kd(q.trim()))).slice(0, 30);
  const nut = "flex size-11 items-center justify-center rounded-lg text-nhan hover:bg-nhat disabled:text-vien";
  return (
    <form className="grid gap-5" onSubmit={(e) => (e.preventDefault(), lam(() => luuTrangPhong(id, gt, chon), (kq) => (kq.ok ? (baoXong(t("Đã lưu trang phòng")), duong.push(`/phong/${id}`)) : datLoi(kq.loi))))}>
      <div className="grid gap-1.5">
        <label htmlFor="gt" className="nhan-o">{t("Giới thiệu phòng")}</label>
        <textarea id="gt" rows={3} maxLength={300} className="o" value={gt} onChange={(e) => datGt(e.target.value)} />
      </div>
      <section className="grid gap-3">
        <div><h2>{t("Đọc trước")}</h2><p className="phu">{t("Tài liệu người mới nên đọc, theo thứ tự từ trên xuống. Ai chưa được xem tài liệu nào thì không thấy tài liệu đó.")}</p></div>
        {chon.length > 0 && (
          <ol className="the divide-y divide-vien">
            {chon.map((x, i) => (
              <li key={x} className="flex min-h-14 items-center gap-1 px-4">
                <span className="w-8 text-[18px] font-bold text-nhan">{i + 1}</span><span className="min-w-0 flex-1 font-medium">{ten(x)}</span>
                <button type="button" className={nut} disabled={!i} aria-label={t("Đưa {ten} lên", { ten: ten(x) })} onClick={() => doiCho(i, i - 1)}><BieuTuong ten="len" /></button>
                <button type="button" className={nut} disabled={i === chon.length - 1} aria-label={t("Đưa {ten} xuống", { ten: ten(x) })} onClick={() => doiCho(i, i + 1)}><BieuTuong ten="xuong" /></button>
                <button type="button" className={nut} aria-label={t("Bỏ {ten}", { ten: ten(x) })} onClick={() => datChon(chon.filter((y) => y !== x))}><BieuTuong ten="dong" /></button>
              </li>
            ))}
          </ol>
        )}
        <button type="button" className="nut nut-phu justify-self-start" onClick={() => (datQ(""), datMo(true))}><BieuTuong ten="them" />{t("Thêm tài liệu")}</button>
      </section>
      <LoiBao>{loi}</LoiBao>
      <div className="flex gap-3"><button className="nut nut-chinh" disabled={dang}>{t("Lưu")}</button><Link href={`/phong/${id}`} className="nut nut-phu">{t("Hủy")}</Link></div>
      <HopThoai mo={mo} dong={() => datMo(false)} tieuDe={t("Thêm tài liệu vào Đọc trước")}>
        <input type="search" autoFocus className="o" aria-label={t("Tìm tài liệu")} placeholder={t("Tìm tài liệu")} value={q} onChange={(e) => datQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} />
        <ul className="grid max-h-[50dvh] overflow-y-auto">
          {con.map((d) => <li key={d.id}><button type="button" className="grid min-h-12 w-full rounded-lg px-3 py-2 text-left hover:bg-nen" onClick={() => (datChon([...chon, d.id]), datMo(false))}><span className="font-medium">{d.ten}</span><span className="text-[14px] text-phu">{d.phong}</span></button></li>)}
          {!con.length && <li className="phu p-3">{t("Không có tên phù hợp")}</li>}
        </ul>
      </HopThoai>
    </form>
  );
}
