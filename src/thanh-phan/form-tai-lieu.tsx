"use client";
import Link from "@/thanh-phan/lien-ket";
import { maMoi } from "@/lib/ma-moi";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { type Chon, type DoiXem, type KetQua, type PhamVi, SOAN_TOI_DA, TEN_PHAM_VI } from "@/lib/kieu";
import { gio, ngayGio } from "@/lib/ngay";
import { giuVietDo, layVietDo } from "@/lib/viet-do";
import { tenLoai } from "@/lib/ngon-ngu";
import { boSuaDoi, dangTaiLieu, luuNhap, luuSuaDoi, type MauDang, themLoai, timTrungTen, xuatBanSuaDoi } from "@/lib/thao-tac";
import type { MucChon } from "@/lib/truy-van";
import { ChonFile, type FileGui } from "./chon-file";
import { ChonXem, DaChon, HopChon, RONG, XacNhanMat } from "./chon-xem";
import { LoiBao, LoiODuoi, Nhan, nguoiViet, TieuDeMuc } from "./chung";
import { NutHuy } from "./duong-ve";
import { HopThoai } from "./hop-thoai";
import { baoXong, useLam } from "./lam";
import { useNn, useT } from "./ngon-ngu";
import { NutXacNhan } from "./nut-viec";
import { OChon, ONhap, veO } from "./o-nhap";
import { Soan } from "./soan";

export type GiaTri = { ten: string; loai: string; phong: string; moTa: string; pv: PhamVi | null; xem: Chon; soan: string; file: FileGui | null };
export type DangSua = {
  id: string; ban: string; so: number; lan: number; luuLuc: string | null; doiNoiDung: boolean; doiGi: string; deBiet: Chon; quanTrong: Chon; imLang: boolean; quyetXem: boolean; daKhoa: boolean; phuTrach: string; cuaToi: boolean;
};
type P = { goc: GiaTri; ds: MucChon[]; loai: { ma: string; ten: string }[]; nguoi: string; toi: string; nhap?: { id: string | null }; sua?: DangSua };

/** Những gì đang viết dở, giữ lại khi hết phiên. `ban` và `lan` là bản người viết đang nhìn, để không ghi đè lên thay đổi của người khác. */
type VietDo = { v: GiaTri; the: "soan" | "file"; doiND: boolean; doiGi: string; nhan: { deBiet: Chon; quanTrong: Chon; imLang: boolean }; nhapId: string | null; ban?: string; lan: number };

/** Form dùng chung cho Đăng tài liệu và Sửa tài liệu. Đăng nhập lại sau khi hết phiên thì mở tiếp phần đang viết dở. */
export function FormTaiLieu(p: P) {
  const [vietDo, dat] = useState<VietDo | null>(null);
  useEffect(() => {
    const x = layVietDo<VietDo>(p.toi);
    if (x) dat(x);
  }, [p.toi]);
  return <FormTrong key={vietDo ? "viet-do" : "goc"} {...p} vietDo={vietDo} />;
}
function FormTrong({ goc: gocRieng, ds, loai: loaiGoc, nguoi, toi, nhap, sua, vietDo }: P & { vietDo: VietDo | null }) {
  const dsPhong = ds.filter((x) => x.loai === "phong" && !x.chiTen);
  /** Ô Thuộc phòng: các phòng người đăng ở trong, không có phòng Chung vì ai cũng ở đó. */
  const dsThuoc = dsPhong.filter((g) => g.cuaToi && !g.laChung), chungId = dsPhong.find((g) => g.laChung)?.id ?? "";
  // Người chỉ ở phòng Chung thì không có gì để chọn. Người khác sửa tài liệu chưa ghi phòng thì không chọn hộ người viết. Cả hai: ẩn ô này, tài liệu giữ ở phòng Chung
  const gocChung = !gocRieng.phong || gocRieng.phong === chungId;
  const anPhong = gocChung && (!dsThuoc.length || (!!sua && !sua.cuaToi));
  const gocTrang: GiaTri = !gocChung ? gocRieng : anPhong ? { ...gocRieng, phong: chungId, pv: "chung", xem: RONG } : { ...gocRieng, phong: "" };
  // Tài liệu vừa bị khóa ở mức Bảo mật cao trong lúc hết phiên thì phòng, mức xem và người xem theo tài liệu
  const goc = vietDo ? { ...vietDo.v, ...(sua?.daKhoa && { phong: gocTrang.phong, pv: gocTrang.pv, xem: gocTrang.xem }) } : gocTrang;
  const t = useT(), nn = useNn();
  const duong = useRouter();
  const { dang, lam } = useLam();
  const [v, dat] = useState(goc);
  const [theGoc, datTheGoc] = useState<"soan" | "file">(vietDo?.the ?? (goc.file ? "file" : "soan"));
  const [the, datThe] = useState(theGoc);
  const [loai, datLoai] = useState(loaiGoc);
  const [themMoi, datThemMoi] = useState<{ ten: string; loi: string } | null>(null);
  const [trung, datTrung] = useState<{ id: string; ten: string; sua: boolean } | null>(null);
  const [loi, datLoi] = useState<{ ma: string; loi: string } | null>(null);
  const [dangGui, datDangGui] = useState(false);
  const [nhapId, datNhapId] = useState(vietDo ? vietDo.nhapId : (nhap?.id ?? null));
  const [luu, datLuu] = useState<{ lan: number; luc: string | null }>({ lan: vietDo?.lan ?? sua?.lan ?? 0, luc: sua?.luuLuc ?? null });
  const [daSua, datDoi] = useState(!!vietDo);
  const [suaND, datDoiND] = useState(vietDo?.doiND ?? sua?.doiNoiDung ?? false);
  // Mở thử thẻ kia rồi quay lại thì chưa phải là thay đổi
  const doi = daSua || the !== theGoc, doiND = suaND || the !== theGoc;
  const [hoiMat, datHoiMat] = useState(false);
  const [doiGi, datDoiGi] = useState(vietDo?.doiGi ?? sua?.doiGi ?? "");
  const [nhan, datNhan] = useState(vietDo?.nhan ?? { deBiet: sua?.deBiet ?? RONG, quanTrong: sua?.quanTrong ?? RONG, imLang: sua?.imLang ?? false });
  const [xong, datXong] = useState<{ so: number; soNguoi: number; luc: string } | null>(null);
  const [doiXem, datDoiXem] = useState<DoiXem | null>(null);
  const daRoi = useRef(false);
  const lanDang = useRef("");
  useEffect(() => void (lanDang.current = maMoi()), [v]);   // đổi gì trong form thì là một lần đăng khác

  // Nhắc trước khi đóng trang, hoặc bấm sang trang khác trong app, lúc còn thay đổi chưa lưu
  // Nút quay lại của trình duyệt rời trang trước khi app kịp hỏi, nên khi bắt đầu có thay đổi thì thêm một bước đệm cùng địa chỉ
  const dem = useRef(false);
  const coDoi = useRef(doi);
  const diaChi = useRef("");   // địa chỉ đang mở, có thể vừa thêm mã bản nháp
  useEffect(() => {
    coDoi.current = doi;
    if (doi && !dem.current && !daRoi.current) {
      diaChi.current = location.href;
      history.pushState(history.state, "", diaChi.current);
      dem.current = true;
    }
  }, [doi]);
  useEffect(() => {
    const lui = () => {
      if (!dem.current || daRoi.current || location.hash) return;
      if (coDoi.current && !confirm(t("Bạn có thay đổi chưa lưu. Rời trang này?"))) return history.pushState(history.state, "", diaChi.current);
      dem.current = false;
      daRoi.current = true;
      history.back();
    };
    addEventListener("popstate", lui);
    return () => removeEventListener("popstate", lui);
  }, [t]);
  useEffect(() => {
    if (!doi) return;
    const chan = (e: BeforeUnloadEvent) => !daRoi.current && e.preventDefault();
    const bam = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!a || a.target === "_blank" || a.closest("[contenteditable]") || a.hash || e.ctrlKey || e.metaKey || e.shiftKey || daRoi.current) return;
      if (!confirm(t("Bạn có thay đổi chưa lưu. Rời trang này?"))) return e.preventDefault(), e.stopPropagation();
      daRoi.current = true;
      if (a.origin !== location.origin || a.hasAttribute("download") || /^\/(api|dang-xuat)/.test(a.pathname)) return;
      e.preventDefault();
      e.stopPropagation();
      duong.replace(a.pathname + a.search);   // thay bước đệm, để nút quay lại không về form hai lần
    };
    addEventListener("beforeunload", chan);
    addEventListener("click", bam, true);
    return () => (removeEventListener("beforeunload", chan), removeEventListener("click", bam, true));
  }, [doi, t, duong]);

  const sua1 = (x: Partial<GiaTri>, noiDung = false) => {
    dat((c) => ({ ...c, ...x }));
    datDoi(true);
    if (noiDung) datDoiND(true);
    // Sửa ô nào thì câu lỗi của ô đó mất
    if (loi) datLoi(null);
  };
  const cua = (o: string) => (loi?.ma === o ? loi.loi : undefined);
  const O = ["ten", "loai", "phong", "pv", "xem", "noi-dung", "doi-gi"];
  /** Hết phiên lúc đang viết: giữ lại rồi về trang đăng nhập. Không giữ được thì ở lại trang, chữ vẫn còn. */
  const hetPhien = () => {
    const bai: VietDo = { v, the, doiND, doiGi, nhan, nhapId, ban: sua && (vietDo?.ban ?? sua.ban), lan: luu.lan };
    if (!giuVietDo(toi, bai)) return false;
    daRoi.current = true;
    location.replace(`/dang-nhap?tiep=${encodeURIComponent(location.pathname + location.search)}&het=1&do=1`);
    return true;
  };
  const hong = (kq: Extract<KetQua, { ok: false }>) => {
    if (kq.ma === "HET_PHIEN" && hetPhien()) return;
    datLoi(kq);
    if (O.includes(kq.ma)) veO(kq.ma);
  };
  const phong = dsPhong.find((g) => g.id === v.phong);
  const phongLa = v.phong && !dsThuoc.some((g) => g.id === v.phong);
  const nhanh: MauDang = { ten: v.ten, loai: v.loai, phong: v.phong, moTa: v.moTa, pv: v.pv, xem: v.xem, nd: the === "file" ? (v.file ? { kieu: "file", tep: v.file.tep } : null) : { kieu: "soan", html: v.soan } };
  /** Kiểm ngay trên máy các ô bắt buộc, theo thứ tự trên trang. */
  const thieu = (dayDu: boolean) => {
    const cau: [string, boolean, string][] = [
      ["ten", !v.ten.trim(), "Bạn chưa nhập tên tài liệu"], ["loai", !v.loai, "Bạn chưa chọn loại tài liệu"], ["phong", !v.phong, "Bạn chưa chọn phòng nào"],
      ["doi-gi", !!sua && dayDu && doiND && !doiGi.trim(), "Bạn chưa ghi đã đổi gì"],
      ["pv", !v.pv, "Bạn chưa chọn ai được xem"], ["xem", !!v.pv && v.pv !== "chung" && !v.xem.phong.length && !v.xem.nguoi.length, "Bạn chưa chọn phòng hoặc người"],
    ];
    const s = cau.find((x) => x[1]);
    if (s) hong({ ok: false, ma: s[0], loi: t(s[2]) });
    return !!s;
  };
  const roi = (ve: string, cau: string) => {
    daRoi.current = true;
    datDoi(false);
    baoXong(cau);
    if (dem.current) duong.replace(ve);
    else duong.push(ve);
  };
  const mauSua = () => ({ ...nhanh, taiLieu: sua!.id, ban: vietDo?.ban ?? sua!.ban, lan: luu.lan, doiNoiDung: doiND, doiGi });

  /** Quá dài thì máy chủ từ chối cả lần gửi và app chỉ báo được là lỗi mạng, nên kiểm trước ở đây. */
  const quaDai = () => {
    const dai = the === "soan" && v.soan.length > SOAN_TOI_DA;
    if (dai) hong({ ok: false, ma: "noi-dung", loi: t("Nội dung quá dài. Hãy bớt ảnh, hoặc gửi file.") });
    return dai;
  };
  const luuTam = () => {
    datLoi(null);
    if (quaDai()) return;
    if (sua) {
      if (thieu(false)) return;
      return lam(() => luuSuaDoi(mauSua(), nhan), (kq) => (kq.ok ? (datLuu(kq), datDoi(false), datDoiND(doiND), datTheGoc(the), baoXong(t("Đã lưu thay đổi"))) : hong(kq)));
    }
    lam(() => luuNhap({ ...nhanh, nhap: nhapId }), (kq) => {
      if (!kq.ok) return hong(kq);
      datNhapId(kq.id);
      datLuu({ lan: 0, luc: kq.luc });
      datDoi(false);
      datTheGoc(the);
      baoXong(t("Đã lưu bản nháp"));
      history.replaceState(null, "", `/viec/dang?nhap=${kq.id}`);
      diaChi.current = location.href;
    });
  };
  // Mở lại phần viết dở thì lưu ngay thành bản nháp hoặc thay đổi chưa xuất bản. Không tự đăng, không tự xuất bản
  const daLuuLai = useRef(false);
  useEffect(() => {
    if (!vietDo || daLuuLai.current) return;
    daLuuLai.current = true;
    luuTam();
  });
  const gui = (dongY?: string) => {
    datLoi(null);
    if (thieu(true) || quaDai()) return;
    if (!sua && v.pv === "bao_mat" && !dongY) return datHoiMat(true);
    if (!sua) return lam(() => dangTaiLieu({ ...nhanh, nhap: nhapId, lan: lanDang.current }), (kq) => (datHoiMat(false), kq.ok ? roi(`/tai-lieu/${kq.id}?tu=viec`, t("Đã đăng tài liệu")) : hong(kq)));
    lam(() => xuatBanSuaDoi(mauSua(), nhan, dongY), (kq) => {
      if (!kq.ok && kq.doiXem) return datDoiXem(kq.doiXem);
      datDoiXem(null);
      if (!kq.ok) return hong(kq);
      datTheGoc(the);
      if (!kq.moi) return roi(`/tai-lieu/${sua.id}?tu=viec`, t("Đã xuất bản thay đổi"));
      datDoi(false);
      datXong(kq);
      scrollTo({ top: 0 });
    });
  };

  if (xong && sua)
    return (
      <section role="status" className="grid justify-items-start gap-3 rounded-xl bg-nhat p-6">
        <h2>{t("Đã xuất bản phiên bản {n}", { n: xong.so })}</h2>
        <p>{xong.soNguoi ? t("Đã báo cho {n} người. Link cũ mở ra bản mới.", { n: xong.soNguoi }) : t("Không gửi thông báo cho ai. Link cũ mở ra bản mới.")}</p>
        <div className="flex flex-wrap gap-3"><Link href={`/tai-lieu/${sua.id}?tu=viec`} className="nut nut-chinh">{t("Xem tài liệu")}</Link><Link href="/viec/da-dang" className="nut nut-phu">{t("Về Đã xuất bản")}</Link></div>
      </section>
    );

  const coCho = !!luu.luc;
  const luon = t(phong ? "Luôn xem được: {nguoi} và trưởng phòng {phong}." : "Luôn xem được: {nguoi} và trưởng phòng.", { nguoi: !sua || sua.cuaToi ? t("bạn") : sua.phuTrach, phong: phong?.ten ?? "" });
  const nutTab = (k: "soan" | "file", c: string) => (
    <button type="button" role="tab" id={`tab-${k}`} aria-selected={the === k} aria-controls={`o-${k}`} onClick={() => the !== k && (datThe(k), datLoi(null))} className={`min-h-11 rounded-lg font-semibold ${the === k ? "bg-white text-nhan shadow-sm" : ""}`}>{c}</button>
  );
  const chonLoai = (ma: string) => (ma === "+" ? datThemMoi({ ten: "", loi: "" }) : sua1({ loai: ma }));
  const luuLoai = () => {
    if (!themMoi?.ten.trim()) return datThemMoi({ ten: "", loi: t("Bạn chưa nhập tên loại") });
    lam(() => themLoai(themMoi.ten), (kq) => {
      if (!kq.ok) return void ((kq.ma === "HET_PHIEN" && hetPhien()) || datThemMoi({ ...themMoi, loi: kq.loi }));
      if (!loai.some((l) => l.ma === kq.ma)) datLoai([...loai, { ma: kq.ma, ten: kq.ten }]);
      sua1({ loai: kq.ma });
      datThemMoi(null);
      baoXong(kq.daCo ? t("Đã có loại này, app chọn sẵn cho bạn") : t("Đã thêm loại {ten}", { ten: kq.ten }));
    });
  };
  const mucNhan = (k: "deBiet" | "quanTrong", ten: string, giai: string, hop: string) => <MucNhan ten={ten} giai={giai} hop={hop} ds={ds} chon={nhan[k]} doi={(x) => (datNhan({ ...nhan, [k]: x }), datDoi(true))} />;

  const tenXem = (x: DoiXem["nay"]) => {
    if (x.pv === "chung") return t("mọi thành viên");
    const an = t("một mục bạn không thấy tên");
    return [...x.xem.phong, ...x.xem.nguoi].map((id) => ds.find((m) => m.id === id)?.ten ?? an).join(", ");
  };

  return (
    <form noValidate className="grid gap-5" onSubmit={(e) => (e.preventDefault(), gui())}>
      <XacNhanMat mo={hoiMat} dong={() => datHoiMat(false)} tieuDe={t("Đăng tài liệu Bảo mật cao?")} ds={ds} xem={v.xem} luon={luon} nut={t("Vẫn đăng")} dang={dang} dongY={() => gui("mat")} />
      <HopThoai mo={!!doiXem} dong={() => datDoiXem(null)} tieuDe={t("Xuất bản sẽ đổi người xem")}>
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
              <button type="button" className="nut nut-phu" onClick={() => datDoiXem(null)}>{t("Xem lại")}</button>
              <button type="button" className="nut nut-chinh" disabled={dang} onClick={() => gui(doiXem.ma)}>{t("Vẫn xuất bản")}</button>
            </div>
          </>
        )}
      </HopThoai>
      {vietDo && (
        <div role="status" className="rounded-xl bg-can-nhat p-4 text-[15px]">
          <p className="font-semibold">{t("Bạn đang viết dở tài liệu này")}</p>
          <p>{sua ? t("App đã giữ lại những gì bạn viết lúc phiên đăng nhập hết hạn. Chưa có gì được xuất bản. Xem lại, rồi bấm xuất bản khi bạn muốn.") : t("App đã giữ lại những gì bạn viết lúc phiên đăng nhập hết hạn. Tài liệu chưa được đăng. Xem lại, rồi bấm đăng khi bạn muốn.")}</p>
        </div>
      )}
      {sua && (coCho ? (
        <div className="grid justify-items-start gap-1 rounded-xl bg-can-nhat p-4 text-[15px]">
          <Nhan kieu="den">{t("Có thay đổi chưa xuất bản")}</Nhan>
          <p>{luu.luc && t("Đã lưu lúc {luc}.", { luc: ngayGio(luu.luc, nn) })} {t("Mọi người vẫn đang xem phiên bản {n} và chưa nhận thông báo.", { n: sua.so })}</p>
          <NutXacNhan nut={t("Bỏ thay đổi, giữ phiên bản {n}", { n: sua.so })} tieuDe={t("Bỏ thay đổi chưa xuất bản?")} noiDung={<p>{t("Những gì đã lưu mà chưa xuất bản sẽ mất. Phiên bản {n} vẫn giữ nguyên.", { n: sua.so })}</p>} dongY={t("Bỏ thay đổi")} xoa className="nut-chu text-loi"
            viec={() => boSuaDoi(sua.id)} xong={t("Đã bỏ thay đổi")} ve={`/tai-lieu/${sua.id}?tu=viec`} />
        </div>
      ) : (
        <div className="the flex flex-wrap items-center gap-3 px-4 py-3 text-[15px]"><Nhan kieu="tot">{t("Đã xuất bản")}</Nhan><p>{t("Mọi người đang xem phiên bản {n}. Không có thay đổi nào chờ xuất bản.", { n: sua.so })}</p></div>
      ))}
      <div className="grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-9">
        <div className="grid gap-4">
          <ONhap id="ten" nhan={t("Tên tài liệu")} batBuoc maxLength={200} value={v.ten} loi={cua("ten")} onChange={(e) => (sua1({ ten: e.target.value }), datTrung(null))}
            onBlur={() => !sua && v.ten.trim().length > 2 && void timTrungTen(v.ten).then((kq) => kq.ok && datTrung(kq.trung)).catch(() => {})} />
          {trung && <p role="status" className="rounded-[10px] bg-can-nhat p-3 text-[15px]">{t("Đã có tài liệu tên này.")} <Link href={trung.sua ? `/tai-lieu/${trung.id}/sua` : `/tai-lieu/${trung.id}`} target="_blank" className="font-semibold">{trung.sua ? t("Sửa tài liệu đó") : t("Xem tài liệu đó")}</Link></p>}
          <OChon id="loai" nhan={t("Loại tài liệu")} batBuoc value={v.loai} loi={cua("loai")} onChange={(e) => chonLoai(e.target.value)}>
            <option value="" disabled>{t("Chọn loại tài liệu")}</option>
            {loai.map((l) => <option key={l.ma} value={l.ma}>{tenLoai(t, l.ten)}</option>)}
            <option value="+">{t("+ Thêm loại mới")}</option>
          </OChon>
          {themMoi && (
            <div className="grid gap-3 rounded-xl bg-nhat p-4">
              <ONhap id="loai-moi" nhan={t("Tên loại mới")} batBuoc autoFocus maxLength={50} placeholder={t("Ví dụ: Biên bản họp")} value={themMoi.ten} loi={themMoi.loi} onChange={(e) => datThemMoi({ ten: e.target.value, loi: "" })} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), luuLoai())} />
              <div className="flex gap-3"><button type="button" className="nut nut-chinh" disabled={dang} onClick={luuLoai}>{t("Thêm loại")}</button><button type="button" className="nut nut-phu" onClick={() => datThemMoi(null)}>{t("Hủy")}</button></div>
            </div>
          )}
          {!anPhong && <OChon id="phong" nhan={t("Thuộc phòng")} batBuoc disabled={sua?.daKhoa} value={v.phong} loi={cua("phong")} onChange={(e) => sua1({ phong: e.target.value })}>
            <option value="" disabled>{t("Chọn phòng")}</option>
            {phongLa && <option value={v.phong}>{ds.find((x) => x.id === v.phong)?.ten ?? t("Phòng hiện tại của tài liệu")}</option>}
            {dsThuoc.map((g) => <option key={g.id} value={g.id}>{g.ten}{g.rieng ? ` (${t("riêng tư")})` : ""}</option>)}
          </OChon>}
          <ONhap id="mo-ta" nhan={t("Mô tả ngắn và từ khóa")} placeholder={t("Không bắt buộc, giúp tìm dễ hơn")} maxLength={500} value={v.moTa} onChange={(e) => sua1({ moTa: e.target.value })} />
          <p className="phu">{t("Người viết: {ten}.", { ten: nguoiViet({ nguoi_viet: sua?.phuTrach ?? nguoi, phong: ds.find((x) => x.id === v.phong)?.ten ?? null }, t) })}</p>
        </div>
        {sua && (
          <section className="the grid gap-3 p-4 max-lg:order-last lg:col-start-1">
            <h2 className="text-[16px]">{t("Khi xuất bản thay đổi")}</h2>
            <p className="phu">{nhan.imLang ? t("Mọi người xem phiên bản {n}.", { n: sua.so + 1 }) : t("Mọi người xem phiên bản {n} và nhận thông báo.", { n: sua.so + 1 })} {t("Phiên bản cũ nằm trong lịch sử. Nếu bạn không sửa nội dung, app không tạo phiên bản mới và không gửi thông báo.")}</p>
            <ONhap id="doi-gi" nhan={t("Đổi gì so với bản cũ?")} batBuoc={doiND} maxLength={300} value={doiGi} loi={cua("doi-gi")} onChange={(e) => (datDoiGi(e.target.value), datDoi(true), datLoi(null))} />
            <button type="button" role="switch" aria-checked={!nhan.imLang} className="cong-tac" onClick={() => (datNhan({ ...nhan, imLang: !nhan.imLang }), datDoi(true))}>{t("Gửi thông báo")}<span aria-hidden="true" /></button>
            {!nhan.imLang && (
              <>
                {mucNhan("deBiet", t("Thông báo"), t("Những phòng và người này nhận thông báo, không cần xác nhận."), t("Chọn phòng và người nhận thông báo"))}
                {mucNhan("quanTrong", t("Thông báo quan trọng"), t("Từng người nhận phải bấm xác nhận sau khi đọc."), t("Chọn phòng và người nhận thông báo quan trọng"))}
              </>
            )}
          </section>
        )}
        <div className="grid gap-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="grid gap-2">
            <p className="nhan-o bat-buoc">{t("Nội dung")}</p>
            <div role="tablist" aria-label={t("Nội dung")} className="grid grid-cols-2 gap-1 rounded-[10px] bg-[#e1e8e5] p-1">{nutTab("soan", t("Viết trong app"))}{nutTab("file", t("Gửi file"))}</div>
            <div role="tabpanel" id="o-soan" aria-labelledby="tab-soan" hidden={the !== "soan"} className="grid gap-2">
              <Soan id={the === "soan" ? "noi-dung" : "noi-dung-soan"} goc={goc.soan} doi={(h) => sua1({ soan: h }, true)} loi={!!cua("noi-dung")} />
              <LoiODuoi id="nd-l">{the === "soan" && cua("noi-dung")}</LoiODuoi>
              <p className="phu">{t("Nếu chọn Bảo mật cao, app sẽ chuyển tài liệu thành PDF.")}</p>
            </div>
            <div role="tabpanel" id="o-file" aria-labelledby="tab-file" hidden={the !== "file"}>
              <ChonFile id={the === "file" ? "noi-dung" : "noi-dung-file"} file={v.file} chon={(f) => sua1({ file: f }, true)} loi={the === "file" ? cua("noi-dung") : undefined} dangGui={datDangGui} hetPhien={hetPhien} />
            </div>
          </div>
          {sua && !sua.quyetXem ? <p className="the phu p-4">{t("Người phụ trách và trưởng phòng quyết định ai được xem.")}</p> : (
            <ChonXem khoa={sua?.daKhoa} pv={v.pv} doiPv={(pv) => sua1({ pv })} xem={v.xem} doiXem={(xem) => sua1({ xem: xem ?? RONG })} ds={ds} chiChung={phong?.laChung} loiPv={cua("pv")} loiXem={cua("xem")} phongRieng={phong?.rieng ? phong.ten : undefined} luon={luon} />
          )}
        </div>
      </div>
      {loi && !O.includes(loi.ma) && <LoiBao>{loi.loi}</LoiBao>}
      {loi && O.includes(loi.ma) && <p className="phu text-loi lg:text-right" aria-hidden="true">{loi.loi}</p>}
      {!sua && luu.luc && <p role="status" className="phu lg:text-right">{t("Đã lưu bản nháp lúc {gio}. Mở lại ở Việc của tôi. Chỉ bạn thấy.", { gio: gio(luu.luc) })}</p>}
      <div className="grid grid-cols-2 gap-3 border-t border-vien pt-5 md:flex md:justify-end">
        <button className="nut nut-chinh col-span-2 md:order-last" disabled={dang || dangGui || (!!sua && !doi && !coCho)}>{dangGui ? t("Đang gửi file") : dang ? t("Đang lưu") : doi || (!sua && !luu.luc) ? t(sua ? "Lưu và xuất bản" : "Lưu và đăng tài liệu") : t(sua ? "Xuất bản" : "Đăng tài liệu")}</button>
        <NutHuy />
        <button type="button" className="nut nut-phu" disabled={dang || dangGui || (!doi && (!!sua || !!luu.luc))} onClick={luuTam}>{sua ? (doi ? t("Lưu thay đổi") : t("Đã lưu")) : t("Lưu bản nháp")}</button>
      </div>
    </form>
  );
}

function MucNhan({ ten, giai, hop, ds, chon, doi }: { ten: string; giai: string; hop: string; ds: MucChon[]; chon: Chon; doi: (x: Chon) => void }) {
  const t = useT();
  const [mo, datMo] = useState(false);
  return (
    <div className="grid gap-2 rounded-xl bg-nhat p-3.5 pt-1 [&_h2]:text-[16px]">
      <TieuDeMuc ten={ten} giai={giai} t={t} />
      <DaChon ds={ds} chon={chon} doi={doi} />
      <button type="button" className="nut nut-phu" aria-label={`${ten}: ${chon.phong.length + chon.nguoi.length ? t("Thêm, bớt người nhận") : t("Chọn phòng hoặc người")}`} onClick={() => datMo(true)}>{chon.phong.length + chon.nguoi.length ? t("Thêm, bớt người nhận") : t("Chọn phòng hoặc người")}</button>
      <HopChon mo={mo} dong={() => datMo(false)} tieuDe={hop} ds={ds} chon={chon} xong={doi} gap />
    </div>
  );
}
