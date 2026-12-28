"use client";
import { useState } from "react";
import type { KetQua } from "@/lib/kieu";
import { suaLoai, themLoai, xoaLoai } from "@/lib/thao-tac";
import { HopThoai } from "@/thanh-phan/hop-thoai";
import { baoXong, useLam } from "@/thanh-phan/lam";
import { useT } from "@/thanh-phan/ngon-ngu";
import { NutXacNhan } from "@/thanh-phan/nut-viec";
import { ONhap, veO } from "@/thanh-phan/o-nhap";

/** Không có `ma` là thêm loại mới, có `ma` là đổi tên. */
export function NutLoai({ ma, ten: goc = "" }: { ma?: string; ten?: string }) {
  const t = useT();
  const { dang, lam } = useLam();
  const [mo, datMo] = useState(false);
  const [ten, datTen] = useState(goc);
  const [loi, datLoi] = useState("");
  return (
    <>
      <button type="button" className={ma ? "nut-chu" : "nut nut-chinh"} aria-label={ma && `${t("Đổi tên")} ${goc}`} onClick={() => (datTen(goc), datLoi(""), datMo(true))}>{ma ? t("Đổi tên") : t("Thêm loại")}</button>
      <HopThoai mo={mo} dong={() => datMo(false)} tieuDe={ma ? t("Đổi tên {ten}", { ten: goc }) : t("Thêm loại")}>
        <form noValidate className="grid gap-4" onSubmit={(e) => {
          e.preventDefault();
          if (!ten.trim()) return datLoi(t("Bạn chưa nhập tên loại")), veO("ten-loai");
          lam(() => (ma ? suaLoai(ma, ten) : themLoai(ten)) as Promise<KetQua<{ daCo?: boolean }>>, (kq) => {
            if (!kq.ok || kq.daCo) return datLoi(kq.ok ? t("Đã có loại tên này.") : kq.loi), veO("ten-loai");
            datMo(false);
            baoXong(ma ? t("Đã đổi tên") : t("Đã thêm loại {ten}", { ten }));
          });
        }}>
          <ONhap id="ten-loai" nhan={ma ? t("Tên mới") : t("Tên loại")} batBuoc data-tro-truoc maxLength={50} value={ten} loi={loi} onChange={(e) => (datTen(e.target.value), datLoi(""))} />
          <div className="flex justify-end gap-3"><button type="button" className="nut nut-phu" onClick={() => datMo(false)}>{t("Hủy")}</button><button className="nut nut-chinh" disabled={dang}>{t("Lưu")}</button></div>
        </form>
      </HopThoai>
    </>
  );
}
export function XoaLoai({ ma, ten }: { ma: string; ten: string }) {
  const t = useT();
  return <NutXacNhan nut={t("Xóa")} className="nut-chu" xoa tieuDe={t("Xóa loại {ten}?", { ten })} noiDung={<p>{t("Loại này chưa có tài liệu nào dùng.")}</p>} dongY={t("Xóa loại")} viec={xoaLoai.bind(null, ma)} xong={t("Đã xóa loại")} />;
}
