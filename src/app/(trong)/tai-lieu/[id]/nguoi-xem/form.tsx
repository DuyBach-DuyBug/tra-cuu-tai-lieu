"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Chon, PhamVi } from "@/lib/kieu";
import { doiNguoiXem } from "@/lib/thao-tac";
import type { MucChon } from "@/lib/truy-van";
import { ChonXem, XacNhanMat } from "@/thanh-phan/chon-xem";
import { LoiBao, LoiODuoi } from "@/thanh-phan/chung";
import { baoXong, useLam } from "@/thanh-phan/lam";
import { useT } from "@/thanh-phan/ngon-ngu";
import { veO } from "@/thanh-phan/o-nhap";
import { NutHuy, useVe } from "@/thanh-phan/duong-ve";

export function FormNguoiXem({ id, chiChung, pvGoc, xemGoc, ds, phong, rieng, nguoi }: { id: string; chiChung: boolean; pvGoc: PhamVi; xemGoc: Chon; ds: MucChon[]; phong: string; rieng: boolean; nguoi: string }) {
  const t = useT();
  const duong = useRouter();
  const { dang, lam } = useLam();
  const ve = useVe();
  const [pv, datPv] = useState<PhamVi | null>(pvGoc);
  const [xem, datXem] = useState(xemGoc);
  const [cu] = useState({ pv: pvGoc, xem: xemGoc });
  const [hoiMat, datHoiMat] = useState(false);
  const [hieu, datHieu] = useState(false);
  const [loi, datLoi] = useState<{ ma: string; loi: string } | null>(null);
  // Mở tài liệu kín cho mọi người là việc khó thu lại, nên phải tự tay đánh dấu đã hiểu
  const khoa = pvGoc === "bao_mat";
  const moRong = pv === "chung" && pvGoc !== "chung";
  const doi = pv !== pvGoc || JSON.stringify(xem) !== JSON.stringify(xemGoc);
  const luon = t(phong ? "Luôn xem được: {nguoi} và trưởng phòng {phong}." : "Luôn xem được: {nguoi} và trưởng phòng.", { nguoi, phong });
  const luu = () => lam(() => doiNguoiXem(id, pv!, xem, cu), (kq) => {
    datHoiMat(false);
    if (!kq.ok) return datLoi(kq), veO(kq.ma);
    baoXong(t("Đã lưu người được xem"));
    duong.push(ve);
  });
  if (khoa) return <ChonXem khoa pv={pv} doiPv={datPv} xem={xemGoc} doiXem={datXem} ds={ds} luon={luon} />;
  return (
    <form className="grid gap-5" onSubmit={(e) => {
      e.preventDefault();
      if (moRong && !hieu) return datLoi({ ma: "hieu", loi: t("Hãy đánh dấu vào ô này trước khi lưu") }), veO("hieu");
      if (pv === "bao_mat" && xem.phong.length + xem.nguoi.length) return datHoiMat(true);
      luu();
    }}>
      <XacNhanMat mo={hoiMat} dong={() => datHoiMat(false)} tieuDe={t("Chuyển tài liệu sang Bảo mật cao?")} ds={ds} xem={xem} luon={luon} nut={t("Vẫn lưu")} dang={dang} dongY={luu} />
      <ChonXem chiChung={chiChung} pv={pv} doiPv={(x) => (datPv(x), datLoi(null))} xem={xem} doiXem={(x) => (datXem(x), datLoi(null))} ds={ds} loiXem={loi?.ma === "xem" ? loi.loi : undefined} phongRieng={rieng ? phong : undefined} luon={luon} />
      {moRong && (
        <div className="grid gap-2 rounded-xl bg-can-nhat p-4">
          <p className="font-semibold">{t("Mọi thành viên sẽ tìm thấy và tải được tài liệu này.")}</p>
          <label className="flex min-h-11 items-center gap-3"><input id="hieu" type="checkbox" className="size-5 accent-nhan" checked={hieu} aria-describedby="hieu-l" onChange={(e) => (datHieu(e.target.checked), datLoi(null))} />{t("Tôi hiểu ai sẽ thấy tài liệu")}</label>
          <LoiODuoi id="hieu-l">{loi?.ma === "hieu" && loi.loi}</LoiODuoi>
        </div>
      )}
      <p className="phu">{t("Có hiệu lực ngay khi lưu. Người bị bỏ ra sẽ không tìm thấy tài liệu này nữa.")}</p>
      {loi && loi.ma !== "xem" && loi.ma !== "hieu" && <LoiBao>{loi.loi}</LoiBao>}
      <div className="flex gap-3"><button className="nut nut-chinh" disabled={dang || !doi}>{t("Lưu")}</button><NutHuy /></div>
    </form>
  );
}
