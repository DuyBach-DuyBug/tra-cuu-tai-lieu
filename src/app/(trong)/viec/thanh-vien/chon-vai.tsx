"use client";
import { mauPhong, TEN_VAI_TRO, type VaiTro } from "@/lib/kieu";
import type { VaiPhong } from "@/lib/thao-tac-tai-khoan";
import { BieuTuong } from "@/thanh-phan/bieu-tuong";
import { useT } from "@/thanh-phan/ngon-ngu";

export type PhongChon = { id: string; ten: string; mau: string; rieng_tu: boolean; la_nhan_su: boolean; la_chung: boolean };
/** Phòng và vai trò của một người. `duyet`: người đang làm đặt được trưởng phòng ngay, không cần ai duyệt. */
export function ChonVai({ phong, vai, goc, doi, duyet }: { phong: PhongChon[]; vai: VaiPhong[]; goc: VaiPhong[]; doi: (v: VaiPhong[]) => void; duyet: boolean }) {
  const t = useT();
  const chung = phong.find((g) => g.la_chung);
  const them = phong.filter((g) => !g.la_chung && !vai.some((v) => v.phong === g.id) && (duyet || !g.la_nhan_su));
  return (
    <fieldset className="grid gap-3">
      <legend className="nhan-o mb-1.5">{t("Phòng và vai trò")}</legend>
      {chung && (
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 rounded-[10px] border border-l-8 border-vien bg-white px-4 py-1.5" style={{ borderLeftColor: mauPhong(chung.mau) }}>
          <span className="font-semibold">{chung.ten}</span><span className="phu">{t("Phòng mặc định, ai cũng ở trong")}</span>
        </div>
      )}
      {vai.map((v, i) => {
        const g = phong.find((x) => x.id === v.phong);
        const laTruong = goc.find((x) => x.phong === v.phong)?.vaiTro === "truong_phong";
        const khoa = !duyet && laTruong;
        return (
          <div key={v.phong} className="grid gap-2 rounded-[10px] border border-l-8 border-vien bg-white py-1.5 pr-2 pl-4" style={{ borderLeftColor: mauPhong(g?.mau) }}>
            <div className="flex min-h-11 items-center justify-between font-semibold">
              <span className="flex items-center gap-2">{g?.rieng_tu && <BieuTuong ten="khoa" co={16} />}{g?.ten}</span>
              {!khoa && <button type="button" aria-label={t("Bỏ {ten}", { ten: g?.ten ?? "" })} className="flex size-11 items-center justify-center text-phu" onClick={() => doi(vai.filter((x) => x !== v))}><BieuTuong ten="dong" co={18} /></button>}
            </div>
            <label className="flex items-center gap-3 pr-2 pb-2 text-[15px] font-semibold"><span className="whitespace-nowrap">{t("Vai trò")}</span>
              <select className="o font-normal" disabled={khoa} value={v.vaiTro} onChange={(e) => doi(vai.map((x, k) => (k === i ? { ...x, vaiTro: e.target.value as VaiTro } : x)))}>
                {Object.entries(TEN_VAI_TRO).map(([k, c]) => <option key={k} value={k}>{t(c)}</option>)}
              </select>
            </label>
            {khoa && <p className="phu pb-2">{t("Đổi vai trò của trưởng phòng do trưởng phòng nhân sự làm.")}</p>}
            {!duyet && !laTruong && v.vaiTro === "truong_phong" && <p className="mr-2 mb-2 rounded-lg bg-can-nhat px-3 py-1.5 text-[14px]">{t("Cần trưởng phòng nhân sự duyệt. Trong lúc chờ, người này là thành viên.")}</p>}
          </div>
        );
      })}
      {them.length > 0 && (
        <select id="phong" aria-label={t("Thêm vào phòng")} className="o font-semibold text-nhan" value="" onChange={(e) => doi([...vai, { phong: e.target.value, vaiTro: "thanh_vien" }])}>
          <option value="">{t("+ Thêm vào phòng khác")}</option>
          {them.map((g) => <option key={g.id} value={g.id}>{g.ten}{g.rieng_tu ? ` (${t("riêng tư")})` : ""}</option>)}
        </select>
      )}
      <p className="phu">{duyet ? t("Bạn đặt được mọi phòng và vai trò.") : t("Thêm thành viên không cần duyệt. Bạn không thêm được người vào Phòng Nhân sự.")}</p>
    </fieldset>
  );
}
/** Mật khẩu tạm chỉ hiện một lần, không lưu ở đâu khác. */
export function MatKhauTam({ mk, ten }: { mk: string; ten: string }) {
  const t = useT();
  return <p>{t("Mật khẩu tạm:")} <b className="font-mono text-[18px] select-all">{mk}</b>. {t("Dùng được 7 ngày, chỉ hiện một lần. Hãy gửi riêng cho {ten}.", { ten })}</p>;
}
