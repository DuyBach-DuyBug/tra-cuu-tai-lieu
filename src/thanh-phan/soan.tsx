"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BieuTuong, type TenBieuTuong } from "./bieu-tuong";
import { HopThoai } from "./hop-thoai";
import { useT } from "./ngon-ngu";

const CANH_TOI_DA = 1400;
/** Thu nhỏ ảnh ngay trên máy trước khi chèn, để tài liệu nhẹ và gửi được trên mạng chậm. */
async function thuAnh(f: File) {
  const a = await createImageBitmap(f);
  const k = Math.min(1, CANH_TOI_DA / Math.max(a.width, a.height));
  const c = document.createElement("canvas");
  c.width = Math.round(a.width * k);
  c.height = Math.round(a.height * k);
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(a, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}
const DUOC_DAN = new Set("P H1 H2 H3 H4 H5 H6 UL OL LI B STRONG I EM U A BR TABLE THEAD TBODY TR TD TH".split(" "));
const BO = "script,style,template,iframe,object,svg,math,noscript,head,meta,link,title,textarea,select,button,input,img";
/** Chữ dán từ Word hay trang web: chỉ giữ cấu trúc, bỏ màu, cỡ chữ và mọi thứ khác. Máy chủ lọc lại lần nữa khi lưu. */
function locDan(html: string) {
  const d = new DOMParser().parseFromString(html, "text/html");
  d.querySelectorAll(BO).forEach((x) => x.remove());
  for (const e of [...d.body.querySelectorAll("*")].reverse()) {
    const href = e.tagName === "A" ? e.getAttribute("href") : null;
    if (e.tagName === "DIV") {
      const p = d.createElement("p");
      p.append(...e.childNodes);
      e.replaceWith(p);
    } else if (!DUOC_DAN.has(e.tagName)) e.replaceWith(...e.childNodes);
    else {
      for (const a of [...e.attributes]) e.removeAttribute(a.name);
      if (href && /^(https?:|mailto:|tel:)/i.test(href)) e.setAttribute("href", href);
    }
  }
  return d.body.innerHTML;
}

/** Chrome đặt danh sách nằm trong thẻ đoạn văn. Khi lưu, thẻ đó bị tách ra và danh sách mất căn giữa, nên gửi đi bản đã tách sẵn, từng dòng giữ căn giữa. */
function chuGui(o: HTMLElement | null) {
  if (!o?.querySelector("p > ul, p > ol")) return o?.innerHTML ?? "";
  const ban = o.cloneNode(true) as HTMLElement;
  for (const p of [...ban.querySelectorAll("p")].reverse()) {
    const ds = [...p.children].filter((e) => e.tagName === "UL" || e.tagName === "OL");
    if (!ds.length || ds.length !== p.childNodes.length) continue;
    if (p.style.textAlign === "center") ds.flatMap((d) => [...d.children] as HTMLElement[]).forEach((li) => { li.style.textAlign ||= "center"; });
    p.replaceWith(...ds);
  }
  return ban.innerHTML;
}

/** Số chữ đứng trước con trỏ trong vùng viết. Bằng 0 khi đang bôi đen, hoặc con trỏ ở đầu dòng: khi đó không cần đặt lại con trỏ. */
function soChuTruoc(o: HTMLElement | null) {
  const s = getSelection();
  if (!o || !s?.isCollapsed || s.anchorNode?.nodeType !== Node.TEXT_NODE || !s.anchorOffset || !o.contains(s.anchorNode)) return 0;
  const r = document.createRange();
  r.setStart(o, 0);
  r.setEnd(s.anchorNode, s.anchorOffset);
  return r.toString().length;
}
function datSauChu(o: HTMLElement | null, so: number) {
  if (!o) return;
  const di = document.createTreeWalker(o, NodeFilter.SHOW_TEXT);
  for (let con = so; di.nextNode(); ) {
    const dai = di.currentNode.nodeValue?.length ?? 0;
    if (con <= dai) return getSelection()?.collapse(di.currentNode, con);
    con -= dai;
  }
}

/** Vùng viết tài liệu trong app. Nội dung ban đầu chỉ nạp một lần, sau đó vùng viết tự giữ. */
export function Soan({ id, goc, doi, loi }: { id: string; goc: string; doi: (html: string) => void; loi?: boolean }) {
  const t = useT();
  const o = useRef<HTMLDivElement>(null);
  const chonAnh = useRef<HTMLInputElement>(null);
  const vung = useRef<Range | null>(null);
  const [dang, datDang] = useState<Record<string, boolean>>({});
  const [kieu, datKieu] = useState("p");
  const [link, datLink] = useState<string | null>(null);
  const [anhLoi, datAnhLoi] = useState(false);
  useEffect(() => {
    if (o.current) o.current.innerHTML = goc;
    document.execCommand("defaultParagraphSeparator", false, "p");
    // Chỉ nạp lần đầu: nạp lại khi đang viết sẽ làm mất con trỏ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /** Nhớ chỗ con trỏ và làm sáng đúng các nút đang bật ở đó. */
  const xem = useCallback(() => {
    const s = getSelection();
    if (!s?.rangeCount || !o.current?.contains(s.anchorNode)) return;
    vung.current = s.getRangeAt(0).cloneRange();
    const co = (l: string) => document.queryCommandState(l);
    datDang({ bold: co("bold"), italic: co("italic"), underline: co("underline"), insertUnorderedList: co("insertUnorderedList"), insertOrderedList: co("insertOrderedList"), justifyCenter: co("justifyCenter") });
    const k = document.queryCommandValue("formatBlock").toLowerCase();
    datKieu(k === "h3" || k === "h4" ? k : "p");
  }, []);
  useEffect(() => {
    document.addEventListener("selectionchange", xem);
    return () => document.removeEventListener("selectionchange", xem);
  }, [xem]);
  const veVung = () => {
    const s = getSelection(), trong = !!s?.rangeCount && !!o.current?.contains(s.anchorNode);
    // Con trỏ còn trong vùng viết thì giữ nguyên: đặt lại sẽ làm mất kiểu chữ vừa bật mà chưa gõ, ví dụ bấm Đậm rồi bấm Nghiêng
    if (trong && document.activeElement === o.current) return;
    // Chỗ con trỏ đang đứng đúng hơn chỗ đã nhớ: vừa gõ xong mà chọn ngay kiểu chữ thì trình duyệt chưa kịp báo chỗ mới
    const cho = trong ? s.getRangeAt(0).cloneRange() : vung.current;
    o.current?.focus();
    if (!cho) return;
    s?.removeAllRanges();
    s?.addRange(cho);
  };
  const lenh = (l: string, v?: string) => {
    veVung();
    const viTri = /List$/.test(l) ? soChuTruoc(o.current) : 0;
    document.execCommand(l, false, v);
    // Chrome đưa con trỏ về đầu dòng khi bật hoặc tắt danh sách
    if (viTri) datSauChu(o.current, viTri);
    // Bật, tắt kiểu chữ khi chưa gõ gì thì con trỏ đứng yên nên trình duyệt không báo, nút phải tự cập nhật
    xem();
    doi(chuGui(o.current));
  };
  const chenAnh = async (f: File) => {
    try {
      lenh("insertHTML", `<img src="${await thuAnh(f)}" alt="${f.name.replace(/[<>"&]/g, "").replace(/\.\w+$/, "")}"><p><br></p>`);
      datAnhLoi(false);
    } catch {
      datAnhLoi(true);
    }
  };
  const linkDung = /^(https?:\/\/|mailto:|tel:)\S{3,}/i.test(link ?? "");
  const chenLink = () => {
    const d = link!.replace(/["<>]/g, "");
    datLink(null);
    requestAnimationFrame(() => (vung.current?.collapsed === false ? lenh("createLink", d) : lenh("insertHTML", `<a href="${d}">${d}</a>`)));
  };
  const nut = (nhan: string, bt: TenBieuTuong | string, l: string | (() => void)) => {
    const bam = typeof l === "string" && l in dang ? dang[l] : undefined;
    return (
      <button key={nhan} type="button" title={nhan} aria-label={nhan} aria-pressed={bam} onMouseDown={(e) => e.preventDefault()} onClick={() => (typeof l === "string" ? lenh(l) : l())}
        className={`flex h-11 min-w-11 flex-1 items-center justify-center rounded-lg hover:bg-nhat md:flex-none ${bam ? "bg-nhat text-nhan" : ""}`}>
        {bt === "B" ? <b>B</b> : bt === "I" ? <i className="font-serif text-[18px]">I</i> : bt === "U" ? <u>U</u> : <BieuTuong ten={bt as TenBieuTuong} />}
      </button>
    );
  };
  return (
    <div className={`overflow-hidden rounded-[10px] border bg-white focus-within:border-nhan focus-within:outline-2 focus-within:outline-nhan ${loi ? "border-loi" : "border-vien-o"}`}>
      <div role="toolbar" aria-label={t("Định dạng chữ")} className="grid gap-1 border-b border-vien p-1.5">
        <select aria-label={t("Kiểu chữ")} value={kieu} onChange={(e) => lenh("formatBlock", e.target.value)} className="o">
          <option value="p">{t("Đoạn văn")}</option><option value="h3">{t("Tiêu đề lớn")}</option><option value="h4">{t("Tiêu đề nhỏ")}</option>
        </select>
        <div className="grid grid-cols-6 md:flex md:flex-wrap md:justify-between">
          {nut(t("Đậm"), "B", "bold")}{nut(t("Nghiêng"), "I", "italic")}{nut(t("Gạch chân"), "U", "underline")}
          {nut(t("Danh sách dấu chấm"), "gachDau", "insertUnorderedList")}{nut(t("Danh sách số"), "danhSo", "insertOrderedList")}
          {nut(t("Căn trái"), "canTrai", "justifyLeft")}{nut(t("Căn giữa"), "canGiua", "justifyCenter")}
          {nut(t("Chèn link"), "lienKet", () => datLink("https://"))}
          {nut(t("Chèn bảng"), "bang", () => lenh("insertHTML", `<table><tbody>${"<tr><td><br></td><td><br></td><td><br></td></tr>".repeat(3)}</tbody></table><p><br></p>`))}
          {nut(t("Chèn ảnh"), "anh", () => chonAnh.current?.click())}
          {nut(t("Hoàn tác"), "hoanTac", "undo")}{nut(t("Làm lại"), "lamLai", "redo")}
        </div>
      </div>
      <div ref={o} id={id} className="soan" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={t("Nội dung")} aria-required="true" aria-invalid={loi} tabIndex={0} onKeyUp={xem}
        onInput={(e) => doi(chuGui(e.currentTarget))}
        onPaste={(e) => {
          const html = locDan(e.clipboardData.getData("text/html")), anh = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
          if (!html && !anh) return;
          e.preventDefault();
          // Ảnh chụp màn hình hay ảnh chép từ trang web: thu nhỏ như khi bấm nút Chèn ảnh. Word và Excel gửi kèm cả ảnh lẫn chữ thì lấy chữ
          if (anh && !/[^\s]/.test(html.replace(/<[^>]*>/g, ""))) void chenAnh(anh);
          else lenh("insertHTML", html);
        }}
        onDrop={(e) => e.dataTransfer.files.length && e.preventDefault()} />
      <input ref={chonAnh} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" tabIndex={-1} aria-hidden="true" onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        await chenAnh(f);
      }} />
      {anhLoi && <p role="alert" className="px-5 pb-3 text-[15px] text-loi">{t("Không đọc được ảnh này. Hãy chọn ảnh PNG hoặc JPG.")}</p>}
      <HopThoai mo={link !== null} dong={() => datLink(null)} tieuDe={t("Chèn link")}>
        <div className="grid gap-1.5">
          <label htmlFor="soan-link" className="nhan-o">{t("Địa chỉ")}</label>
          <input id="soan-link" type="url" data-tro-truoc className="o" value={link ?? ""} onChange={(e) => datLink(e.target.value)} onKeyDown={(e) => e.key === "Enter" && linkDung && (e.preventDefault(), chenLink())} />
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" className="nut nut-phu" onClick={() => datLink(null)}>{t("Hủy")}</button>
          <button type="button" className="nut nut-chinh" disabled={!linkDung} onClick={chenLink}>{t("Chèn")}</button>
        </div>
      </HopThoai>
    </div>
  );
}
