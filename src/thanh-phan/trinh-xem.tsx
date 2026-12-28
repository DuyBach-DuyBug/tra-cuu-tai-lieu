"use client";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { layBoDoc } from "@/lib/bo-doc-pdf";
import { batDauCho } from "@/lib/cho";
import { ngay, gio } from "@/lib/ngay";
import { dongXem, moTaiLieu, xacNhanDaDoc } from "@/lib/thao-tac";
import { BieuTuong } from "./bieu-tuong";
import { LoiBao } from "./chung";
import { baoXong, useLam } from "./lam";
import { useNn, useT } from "./ngon-ngu";
import { VongQuay } from "./thanh-cho";

const HET = 15 * 60_000;
/** Một point của PDF bằng 4/3 px trên màn hình ở cỡ thật. */
const CO_THAT = 96 / 72;

/** Vẽ bản PDF của tài liệu ngay trong app. `kho`: xem lại tài liệu của mình trong mục Đã xóa, không ghi lượt mở. */
export function TrinhXem({ taiLieu, ban, so, mat, nguoi, canXacNhan, kho }: { taiLieu: string; ban: string; so: number; mat: boolean; nguoi: string; canXacNhan: boolean; kho?: boolean }) {
  const t = useT(), nn = useNn(), duong = useRouter();
  const [pdf, datPdf] = useState<PDFDocumentProxy | null>(null);
  const [ngang, datNgang] = useState(false);
  const [phien, datPhien] = useState<{ dau: string; het: number } | null>(null);
  const [hetGio, datHetGio] = useState(false);
  const [loi, datLoi] = useState("");
  const [lan, datLan] = useState(0);
  const hetHan = hetGio && mat;

  useEffect(() => {
    let bo = false;
    let ma: string | null = null;
    let tl: PDFDocumentProxy | undefined;
    let hen: ReturnType<typeof setTimeout>;
    // Rời trang thì đóng phiên xem ngay, để người viết không thấy "Đang xem" khi không còn ai xem
    const dong = () => {
      if (ma) void dongXem(ma).catch(() => {});
      ma = null;
    };
    // Đóng thẻ, tải lại hay sang trang ngoài: trình duyệt hủy yêu cầu thường, chỉ sendBeacon còn tới được máy chủ
    const dongKhiRoi = () => {
      if (ma && navigator.sendBeacon("/api/dong-xem", ma)) ma = null;
      dong();
    };
    (async () => {
      datLoi("");
      datHetGio(false);
      // Tải bộ đọc cùng lúc với tài liệu, không đợi xong cái này mới tới cái kia
      const choBoDoc = layBoDoc();
      choBoDoc.catch(() => {});
      const mo = kho ? null : await moTaiLieu(taiLieu, ban);
      if (mo && !mo.ok) return void (bo || datLoi(mo.loi));
      ma = mo?.ma ?? null;
      // Đã rời trang cũng làm mới, để trang vừa quay về không còn ghi Chưa đọc
      if (mo?.canLamMoi) duong.refresh();
      if (bo) return dong();
      const f = await fetch(`/api/tep/${ban}${kho ? "?kho" : ma ? `?ma=${ma}` : ""}`, { cache: "no-store" });
      if (bo) return;
      if (!f.ok) return datLoi(t("Không mở được tài liệu này. Bạn thử lại sau ít phút."));
      const boDoc = await choBoDoc;
      tl = await boDoc.getDocument({ data: await f.arrayBuffer(), cMapUrl: "/pdf/cmaps/", cMapPacked: true, standardFontDataUrl: "/pdf/standard_fonts/", wasmUrl: "/pdf/wasm/" }).promise;
      if (bo) return void tl.loadingTask.destroy();
      const { width, height } = (await tl.getPage(1)).getViewport({ scale: 1 });
      if (bo) return;
      datNgang(width > height);
      if (ma && mo) {
        datPhien({ dau: `${nguoi} · ${ngay(mo.luc, nn)} ${gio(mo.luc)} · ${ma}`, het: Date.now() + HET });
        hen = setTimeout(() => (datPdf(null), datHetGio(true)), HET);
        addEventListener("pagehide", dongKhiRoi);
      }
      datPdf(tl);
    })().catch(() => !bo && datLoi(t("Chưa mở được tài liệu. Kiểm tra mạng rồi thử lại.")));
    return () => {
      bo = true;
      clearTimeout(hen);
      removeEventListener("pagehide", dongKhiRoi);
      dong();
      datPdf(null);
      datPhien(null);
      void tl?.loadingTask.destroy();
    };
  }, [taiLieu, ban, nguoi, kho, lan, t, nn, duong]);

  if (hetHan)
    return (
      <div className="the grid min-h-[320px] place-content-center justify-items-center gap-3 p-6 text-center">
        <span className="text-phu"><BieuTuong ten="khoa" co={32} /></span>
        <h2>{t("Đã hết 15 phút xem")}</h2>
        <p className="phu max-w-[420px]">{t("Nội dung đã được che. Mở lại nếu bạn cần xem tiếp, lượt mở mới được ghi lại và báo cho người viết.")}</p>
        <button type="button" className="nut nut-chinh" onClick={() => datLan(lan + 1)}>{t("Mở lại")}</button>
      </div>
    );
  return (
    <div className="grid gap-3">
      {phien && <DemGio het={phien.het} />}
      {loi ? (
        <div className="grid justify-items-start gap-3"><LoiBao>{loi}</LoiBao><button type="button" className="nut nut-phu" onClick={() => datLan(lan + 1)}>{t("Thử lại")}</button></div>
      ) : (
        <>
          <div data-trinh-xem={pdf ? "xong" : "cho"} data-ngang={ngang || undefined} tabIndex={0} role="region" aria-label={t("Nội dung tài liệu")} className={mat ? "bao-mat" : undefined} onContextMenu={mat ? (e) => e.preventDefault() : undefined}>
            <div className="grid gap-3">
              {pdf ? Array.from({ length: pdf.numPages }, (_, i) => <Trang key={i} pdf={pdf} so={i + 1} dau={phien?.dau ?? ""} />) : <p className="flex h-96 flex-col items-center justify-center gap-3 border border-vien bg-white text-phu" role="status"><VongQuay className="text-[32px] text-nhan" />{t("Đang mở tài liệu…")}</p>}
            </div>
          </div>
          {mat && <p className="chi-khi-in">{t("Tài liệu Bảo mật cao không in được từ app.")}</p>}
        </>
      )}
      {canXacNhan && pdf && <XacNhan ban={ban} so={so} />}
    </div>
  );
}

/** Đồng hồ phiên xem. Trình đọc màn hình chỉ đọc khi còn 1 phút, không đọc từng giây. */
function DemGio({ het }: { het: number }) {
  const t = useT();
  const [con, dat] = useState(() => het - Date.now());
  useEffect(() => {
    const d = setInterval(() => dat(het - Date.now()), 1000);
    return () => clearInterval(d);
  }, [het]);
  const giay = Math.max(0, Math.round(con / 1000));
  return (
    <span className="flex min-h-11 flex-1 items-center gap-2 rounded-[10px] bg-can-nhat px-4 text-[15px]">
      <BieuTuong ten="dongHo" co={18} />{t("Phiên xem còn")} <b className="tabular-nums">{String(Math.floor(giay / 60)).padStart(2, "0")}:{String(giay % 60).padStart(2, "0")}</b>
      <span role="status" className="sr-only">{giay <= 60 ? t("Phiên xem còn dưới 1 phút") : ""}</span>
    </span>
  );
}

/** Vẽ một trang khi sắp cuộn tới. Dấu chìm được vẽ thẳng vào ảnh trang nên không gỡ riêng ra được. */
function Trang({ pdf, so, dau }: { pdf: PDFDocumentProxy; so: number; dau: string }) {
  const t = useT();
  const o = useRef<HTMLDivElement>(null);
  const tranh = useRef<HTMLCanvasElement>(null);
  const [gan, datGan] = useState(so === 1);
  const [tiLe, datTiLe] = useState(1.414);
  const [rongThat, datRongThat] = useState<number>();
  const [chu, datChu] = useState("");
  const [loi, datLoi] = useState(false);
  const [daVe, datDaVe] = useState(false);
  useEffect(() => {
    if (gan || !o.current) return;
    const nhin = new IntersectionObserver(([e]) => e.isIntersecting && datGan(true), { rootMargin: "600px" });
    nhin.observe(o.current);
    return () => nhin.disconnect();
  }, [gan]);
  useEffect(() => {
    if (!gan) return;
    let viec: { cancel: () => void } | undefined;
    let bo = false;
    (async () => {
      const trang = await pdf.getPage(so);
      const goc = trang.getViewport({ scale: 1 });
      const rong = Math.min(o.current?.parentElement?.clientWidth ?? 0, goc.width * CO_THAT);
      if (bo || !rong || !tranh.current) return;
      datTiLe(goc.height / goc.width);
      datRongThat(goc.width * CO_THAT);
      const nen = document.createElement("canvas");
      // Điện thoại: vẽ nét hơn cỡ màn hình để chụm hai ngón phóng to vẫn rõ chữ. Tài liệu dài thì thôi, để máy không hết bộ nhớ
      const net = rong < 700 && pdf.numPages <= 20 ? 1.5 : 1;
      const khung = trang.getViewport({ scale: Math.min((rong * devicePixelRatio * net) / goc.width, 4) });
      nen.width = khung.width;
      nen.height = khung.height;
      const ve = trang.render({ canvas: nen, viewport: khung });
      viec = ve;
      await ve.promise;
      if (bo || !tranh.current) return;
      if (dau) dongDau(nen, dau);
      // Chỉ đưa lên màn hình sau khi đã có dấu chìm
      tranh.current.width = nen.width;
      tranh.current.height = nen.height;
      tranh.current.getContext("2d")?.drawImage(nen, 0, 0);
      datDaVe(true);
      // Chữ của trang cho trình đọc màn hình. Tài liệu Bảo mật cao cũng có, nhưng không bôi đen hay chép được từ màn hình
      const c = await trang.getTextContent();
      if (!bo) datChu(c.items.map((x) => ("str" in x ? x.str + (x.hasEOL ? "\n" : "") : "")).join(""));
    })().catch((e) => !bo && e?.name !== "RenderingCancelledException" && datLoi(true));
    return () => {
      bo = true;
      viec?.cancel();
    };
  }, [gan, pdf, so, dau]);
  return (
    <div ref={o} className="relative mx-auto w-full border border-vien bg-white" style={{ aspectRatio: `1 / ${tiLe}`, maxWidth: rongThat }}>
      <canvas ref={tranh} aria-hidden="true" className="absolute inset-0 size-full" />
      {!daVe && !loi && <span className="absolute inset-0 grid place-items-center text-[28px] text-nhan"><VongQuay /></span>}
      <section aria-label={t("Trang {a} trên {b}", { a: so, b: pdf.numPages })} className="sr-only">{chu}</section>
      {loi && <p className="p-4 text-loi">{t("Không hiện được trang {n}.", { n: so })}</p>}
    </div>
  );
}

function dongDau(c: HTMLCanvasElement, dau: string) {
  const g = c.getContext("2d");
  if (!g) return;
  const co = c.width / 34;
  g.save();
  g.font = `600 ${co}px "Be Vietnam Pro", sans-serif`;
  g.fillStyle = "rgb(18 38 31 / 0.2)";
  g.textAlign = "center";
  g.translate(c.width / 2, c.height / 2);
  g.rotate(-Math.PI / 7.5);
  const buocX = g.measureText(dau).width + co * 3;
  for (let y = -c.height; y < c.height; y += co * 6)
    for (let x = -2; x <= 2; x++) g.fillText(dau, x * buocX + (Math.round(y / (co * 6)) % 2 ? buocX / 2 : 0), y);
  g.restore();
}

function XacNhan({ ban, so }: { ban: string; so: number }) {
  const t = useT();
  const { dang, lam } = useLam();
  const [loi, datLoi] = useState<{ ma: string; loi: string } | null>(null);
  const cu = loi?.ma === "DA_CO_BAN_MOI";
  return (
    <div className="sticky bottom-[calc(80px+var(--day))] z-10 grid gap-3 rounded-xl border border-vien bg-white p-3 shadow-lg md:bottom-4">
      {loi && <LoiBao>{cu ? t("Tài liệu đã có bản mới hơn, nên bản {n} không cần xác nhận nữa.", { n: so }) : loi.loi}</LoiBao>}
      {cu ? <button type="button" className="nut nut-chinh" onClick={() => (batDauCho(), location.reload())}>{t("Mở bản mới")}</button> : (
        <button type="button" className="nut nut-chinh" disabled={dang} onClick={() => lam(() => xacNhanDaDoc(ban), (kq) => (datLoi(kq.ok ? null : kq), kq.ok && baoXong(t("Đã xác nhận"))))}>
          <BieuTuong ten="dau" />{t("Tôi đã đọc phiên bản {n}", { n: so })}
        </button>
      )}
    </div>
  );
}
