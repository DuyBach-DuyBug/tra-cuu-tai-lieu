"use client";
import { type DoiXem, TEN_PHAM_VI } from "@/lib/kieu";
import { ngayGio } from "@/lib/ngay";
import type { MucChon } from "@/lib/truy-van";
import { HopThoai } from "./hop-thoai";
import { useNn, useT } from "./ngon-ngu";

/** Hỏi lại khi xuất bản sẽ đổi người xem: cho thấy ai xem được hiện nay và sau khi xuất bản. */
export function HopDoiXem({ doiXem, dong, ds, dang, dongY }: { doiXem: DoiXem | null; dong: () => void; ds: MucChon[]; dang: boolean; dongY: (ma: string) => void }) {
  const t = useT(), nn = useNn();
  const tenXem = (x: DoiXem["nay"]) => {
    if (x.pv === "chung") return t("mọi thành viên");
    const an = t("một mục bạn không thấy tên");
    return [...x.xem.phong, ...x.xem.nguoi].map((id) => ds.find((m) => m.id === id)?.ten ?? an).join(", ");
  };
  return (
    <HopThoai mo={!!doiXem} dong={dong} tieuDe={t("Xuất bản sẽ đổi người xem")}>
      {doiXem && (
        <>
          <dl className="grid gap-3">
            {([["Hiện nay", doiXem.nay], ["Sau khi xuất bản", doiXem.sau]] as const).map(([c, x]) => (
              <div key={c} className="rounded-xl bg-nhat p-3"><dt className="phu">{t(c)}</dt><dd className="[overflow-wrap:anywhere]"><b>{t(TEN_PHAM_VI[x.pv])}</b>: {tenXem(x)}</dd></div>
            ))}
          </dl>
          {doiXem.lan && <p>{t("{ten} đã đổi người xem lúc {luc}.", { ten: doiXem.lan.ten, luc: ngayGio(doiXem.lan.luc, nn) })}</p>}
          {doiXem.sau.pv === "chung" && <p className="font-semibold text-loi">{t("Mọi thành viên sẽ đọc được tài liệu này.")}</p>}
          {doiXem.sau.pv === "bao_mat" && <p>{t("Sau bước này, không ai đổi được mức xem, người xem và phòng nữa. Chọn sai thì phải xóa rồi đăng tài liệu mới.")}</p>}
          <p>{t("Nếu chưa đúng, bấm Xem lại rồi sửa mục Ai được xem.")}</p>
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" className="nut nut-phu" onClick={dong}>{t("Xem lại")}</button>
            <button type="button" className="nut nut-chinh" disabled={dang} onClick={() => dongY(doiXem.ma)}>{t("Vẫn xuất bản")}</button>
          </div>
        </>
      )}
    </HopThoai>
  );
}
