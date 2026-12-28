"use client";
import { useState } from "react";
import { type Chon, mauPhong, type PhamVi, TEN_PHAM_VI } from "@/lib/kieu";
import type { MucChon } from "@/lib/truy-van";
import { BieuTuong } from "./bieu-tuong";
import { LoiODuoi } from "./chung";
import { HopThoai } from "./hop-thoai";
import { useT } from "./ngon-ngu";

const kd = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
export const RONG: Chon = { phong: [], nguoi: [] };

/** Hộp chọn phòng và người, tìm được khi gõ không dấu. Chỉ áp dụng khi bấm Xong. `gap`: nhóm Phòng và nhóm Người thu gọn được. */
export function HopChon({ mo, dong, tieuDe, ds, chon, xong, gap, coChung }: { mo: boolean; dong: () => void; tieuDe: string; ds: MucChon[]; chon: Chon; xong: (c: Chon) => void; gap?: boolean; coChung?: boolean }) {
  return <HopThoai mo={mo} dong={dong} tieuDe={tieuDe}><Trong ds={ds} dau={chon} xong={xong} dong={dong} gap={gap} coChung={coChung} /></HopThoai>;
}
function Trong({ ds, dau, xong, dong, gap, coChung }: { ds: MucChon[]; dau: Chon; xong: (c: Chon) => void; dong: () => void; gap?: boolean; coChung?: boolean }) {
  const t = useT();
  const [c, dat] = useState(dau);
  const [q, datQ] = useState("");
  const [thu, datThu] = useState({ phong: false, nguoi: true });
  const k = kd(q.trim());
  const hien = ds.filter((x) => !x.chiTen && (coChung || !x.laChung) && kd(`${x.ten} ${x.phu}`).includes(k));
  const doi = (x: MucChon) => dat({ ...c, [x.loai]: c[x.loai].includes(x.id) ? c[x.loai].filter((i) => i !== x.id) : [...c[x.loai], x.id] });
  const so = c.phong.length + c.nguoi.length;
  const coNguoi = ds.some((x) => x.loai === "nguoi");
  return (
    <>
      <input type="search" className="o" autoFocus aria-label={coNguoi ? t("Tìm tên hoặc phòng") : t("Tìm phòng")} placeholder={coNguoi ? t("Tìm tên hoặc phòng") : t("Tìm phòng")} value={q} onChange={(e) => datQ(e.target.value)} />
      <div className="grid max-h-[46dvh] gap-1 overflow-y-auto">
        {(["phong", "nguoi"] as const).map((l) => {
          const nhom = hien.filter((x) => x.loai === l);
          // Đang tìm thì mở cả hai nhóm để không giấu kết quả
          const ten = l === "phong" ? t("Phòng") : t("Người"), mo = !gap || !!k || !thu[l];
          return nhom.length > 0 && (
            <fieldset key={l} className="min-w-0">
              <legend className={gap ? "w-full" : "phu py-1 font-semibold"}>{gap ? (
                <button type="button" aria-expanded={mo} className="flex min-h-12 w-full items-center gap-2.5 rounded-lg bg-nen px-3 text-left font-semibold" onClick={() => datThu({ ...thu, [l]: !thu[l] })}>
                  <span className="text-phu"><BieuTuong ten={mo ? "moXuong" : "toi"} /></span><span className="flex-1">{ten}</span>{c[l].length > 0 && <span className="text-[14px] font-normal text-phu">{t("Đã chọn {n}", { n: c[l].length })}</span>}
                </button>
              ) : ten}</legend>
              {mo && nhom.map((x) => (
                <label key={x.id} className="ml-5 flex min-h-12 items-center gap-3 border-l-2 border-vien pr-2 pl-4 hover:bg-nen">
                  <input type="checkbox" className="size-5 accent-nhan" checked={c[l].includes(x.id)} onChange={() => doi(x)} />
                  <span className="grid flex-1"><span className={x.loai === "phong" ? "nhan w-fit text-muc" : "font-medium"} style={x.loai === "phong" ? { background: mauPhong(x.mau ?? null) } : undefined}>{x.ten}{x.rieng && ` (${t("riêng tư")})`}</span>{x.phu && <span className="text-[14px] text-phu">{x.phu}</span>}</span>
                </label>
              ))}
            </fieldset>
          );
        })}
        {!hien.length && <p className="phu p-2">{t("Không có tên phù hợp")}</p>}
      </div>
      <button type="button" className="nut nut-chinh" onClick={() => (xong(c), dong())}>{so ? t("Xong, đã chọn {n}", { n: so }) : t("Xong")}</button>
    </>
  );
}
/** Các mục đã chọn, mỗi mục có nút bỏ. */
export function DaChon({ ds, chon, doi, khoa }: { ds: MucChon[]; chon: Chon; doi: (c: Chon) => void; khoa?: boolean }) {
  const t = useT();
  const muc = [...chon.phong.map((id) => ["phong", id] as const), ...chon.nguoi.map((id) => ["nguoi", id] as const)];
  if (!muc.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {muc.map(([l, id]) => {
        const x = ds.find((d) => d.id === id), ten = x?.ten ?? t("Phòng bạn không thấy được");
        return (
          <li key={id} className={`flex items-center rounded-lg border border-vien bg-white pl-3 text-[15px] font-medium ${khoa ? "min-h-11 pr-3" : ""}`}>
            {ten}{x?.phu && ` · ${x.phu}`}
            {!khoa && <button type="button" aria-label={t("Bỏ {ten}", { ten })} className="flex size-11 items-center justify-center" onClick={() => doi({ ...chon, [l]: chon[l].filter((i) => i !== id) })}><BieuTuong ten="dong" co={16} /></button>}
          </li>
        );
      })}
    </ul>
  );
}

const MO_TA: Record<PhamVi, string> = {
  chung: "Mọi thành viên đều xem được", gioi_han: "Chỉ phòng hoặc người bạn chọn, tải về được",
  bao_mat: "Chỉ phòng hoặc người bạn chọn. Có dấu chìm, không tải được, có nhật ký mở. File xem sẽ là định dạng PDF",
};
/** Hỏi lại trước khi tài liệu vào mức Bảo mật cao, vì sau đó người xem bị khóa. */
export function XacNhanMat({ mo, dong, tieuDe, ds, xem, luon, nut, dang, dongY }: { mo: boolean; dong: () => void; tieuDe: string; ds: MucChon[]; xem: Chon; luon: string; nut: string; dang: boolean; dongY: () => void }) {
  const t = useT();
  return (
    <HopThoai mo={mo} dong={dong} tieuDe={tieuDe}>
      <div className="grid gap-3 rounded-xl bg-nhat p-4">
        <p className="nhan-o">{t("Phòng và người được xem")}</p>
        <DaChon ds={ds} chon={xem} doi={() => {}} khoa />
        <p className="phu">{luon}</p>
      </div>
      <p>{t("Sau bước này, không ai đổi được mức xem, người xem và phòng nữa. Chọn sai thì phải xóa rồi đăng tài liệu mới.")}</p>
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" data-tro-truoc className="nut nut-phu" onClick={dong}>{t("Xem lại")}</button>
        <button type="button" className="nut nut-chinh" disabled={dang} onClick={dongY}>{nut}</button>
      </div>
    </HopThoai>
  );
}
/** Ai được xem: ba mức, và danh sách phòng, người khi không chọn Chung. `khoa`: Bảo mật cao đã đăng, chỉ hiện đang cho ai xem. `chiChung`: tài liệu trong phòng Chung chỉ có mức Chung. */
export function ChonXem({ pv, doiPv, xem, doiXem, ds, loiPv, loiXem, luon, phongRieng, khoa, chiChung }: {
  pv: PhamVi | null; doiPv: (p: PhamVi) => void; xem: Chon; doiXem: (c: Chon) => void; ds: MucChon[]; loiPv?: string; loiXem?: string; luon: string; phongRieng?: string; khoa?: boolean; chiChung?: boolean;
}) {
  const t = useT();
  const [mo, datMo] = useState(false);
  if (khoa)
    return (
      <section className="grid gap-3 rounded-xl bg-nhat p-4">
        <h2 className="nhan-o">{t("Phòng và người được xem")}</h2>
        <DaChon ds={ds} chon={xem} doi={doiXem} khoa />
        <p className="phu">{luon}</p>
      </section>
    );
  return (
    <fieldset className="grid gap-2.5" aria-describedby="pv-l">
      <legend className="nhan-o bat-buoc mb-2">{t("Ai được xem?")}</legend>
      {(["chung", "gioi_han", "bao_mat"] as const).filter((k) => !chiChung || k === "chung").map((k, i) => (
        <label key={k} className={`flex gap-3 rounded-[10px] border-2 bg-white px-4 py-3 ${pv === k ? "border-nhan" : loiPv ? "border-loi" : "border-vien"}`}>
          <input id={i ? undefined : "pv"} type="radio" name="pv" className="mt-0.5 size-5 shrink-0 accent-nhan" checked={pv === k} onChange={() => (doiPv(k), datMo(k !== "chung"))} />
          <span className="grid"><span className="font-semibold">{t(TEN_PHAM_VI[k])}</span><span className="phu">{t(MO_TA[k])}</span></span>
        </label>
      ))}
      <LoiODuoi id="pv-l">{loiPv}</LoiODuoi>
      {pv === "bao_mat" && <p role="status" className="rounded-[10px] bg-can-nhat p-3 text-[15px]">{t("Khi tài liệu đã ở mức Bảo mật cao, không ai đổi được mức xem, người xem và phòng nữa. Chọn sai thì phải xóa rồi đăng tài liệu mới. Hãy kiểm tra kỹ trước.")}</p>}
      {chiChung && <p className="phu">{t("Tài liệu trong phòng Chung luôn cho mọi thành viên xem.")}</p>}
      {pv === "chung" && phongRieng && <p className="rounded-[10px] bg-can-nhat p-3 text-[15px]">{t("{phong} là phòng riêng tư. Mọi người vẫn xem được tài liệu này, nhưng người ngoài phòng không thấy tên phòng.", { phong: phongRieng })}</p>}
      {pv && pv !== "chung" && (
        <div className="grid gap-3 rounded-xl bg-nhat p-4">
          <p className="nhan-o bat-buoc">{t("Phòng và người được xem")}</p>
          <DaChon ds={ds} chon={xem} doi={doiXem} />
          <button id="xem" type="button" className="nut nut-phu" aria-describedby="xem-l" onClick={() => datMo(true)}>{xem.phong.length + xem.nguoi.length ? t("Thêm, bớt người xem") : t("Chọn phòng và người")}</button>
          <LoiODuoi id="xem-l">{loiXem}</LoiODuoi>
          <p className="phu">{luon}</p>
        </div>
      )}
      <HopChon mo={mo} dong={() => datMo(false)} tieuDe={t("Chọn phòng và người được xem")} ds={ds} chon={xem} xong={doiXem} gap coChung />
    </fieldset>
  );
}
