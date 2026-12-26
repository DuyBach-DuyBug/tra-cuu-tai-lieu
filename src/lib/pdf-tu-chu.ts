import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFArray, PDFDocument, type PDFFont, PDFName, type PDFPage, PDFString, rgb } from "pdf-lib";
import { docChu, laThe, lamSach, LINK_HOP_LE, type Nut, thuocTinh } from "./chu-soan";

type Kieu = { b?: boolean; i?: boolean; u?: boolean; link?: string };
type Tu = Kieu & { chu: string };   // một từ, hoặc "\n" để xuống dòng
type Khoi =
  | { k: "chu"; tu: Tu[]; co: number; giua: boolean; lui: number; dau?: string; tren: number }
  | { k: "anh"; src: string; giua: boolean }
  | { k: "bang"; hang: { o: Tu[]; dam: boolean }[][] };

const KHO: [number, number] = [595.28, 841.89];
const LE = 56;
const MUC = rgb(0.071, 0.149, 0.122), PHU = rgb(0.31, 0.376, 0.349), VIEN = rgb(0.796, 0.839, 0.82), NHAN = rgb(0.039, 0.361, 0.286), NEN = rgb(0.851, 0.922, 0.89);

const phongChu = new Map<string, Promise<Buffer>>();
const docPhong = (ten: string) => {
  if (!phongChu.has(ten)) phongChu.set(ten, readFile(join(process.cwd(), "phong-chu", `BeVietnamPro-${ten}.ttf`)));
  return phongChu.get(ten)!;
};

function layTu(ds: Nut[], kieu: Kieu, ra: Tu[], anh: (src: string) => void) {
  for (const n of ds) {
    if (n.nodeName === "#text") {
      for (const m of (n as { value: string }).value.replace(/\s+/g, " ").match(/ |[^ ]+/g) ?? []) ra.push({ ...kieu, chu: m });
    } else if (laThe(n)) {
      if (n.tagName === "br") ra.push({ chu: "\n" });
      else if (n.tagName === "img") anh(thuocTinh(n, "src"));
      else layTu(n.childNodes, { ...kieu, b: kieu.b || n.tagName === "b", i: kieu.i || n.tagName === "i", u: kieu.u || n.tagName === "u", link: n.tagName === "a" ? thuocTinh(n, "href") : kieu.link }, ra, anh);
    }
  }
}

function tachKhoi(ds: Nut[], lui = 0): Khoi[] {
  const ra: Khoi[] = [];
  let le: Nut[] = [];
  const themChu = (con: Nut[], co: number, dam: boolean, giua: boolean, dau?: string) => {
    const tu: Tu[] = [], anh: string[] = [];
    layTu(con, { b: dam }, tu, (s) => anh.push(s));
    if (tu.some((t) => t.chu.trim()) || dau || (!anh.length && con.length)) ra.push({ k: "chu", tu, co, giua, lui: lui + (dau ? 1 : 0), dau, tren: co > 12 ? 10 : 0 });
    for (const src of anh) ra.push({ k: "anh", src, giua });
  };
  const xa = () => {
    if (le.some((n) => laThe(n) || (n as { value?: string }).value?.trim())) themChu(le, 11.5, false, false);
    le = [];
  };
  for (const n of ds) {
    if (!laThe(n) || ["b", "i", "u", "a", "br", "img"].includes(n.tagName)) {
      le.push(n);
      continue;
    }
    xa();
    const giua = thuocTinh(n, "style").includes("center");
    if (n.tagName === "h3") themChu(n.childNodes, 17, true, giua);
    else if (n.tagName === "h4") themChu(n.childNodes, 13.5, true, giua);
    else if (n.tagName === "ul" || n.tagName === "ol") {
      let so = 0;
      for (const li of n.childNodes.filter(laThe)) {
        if (li.tagName !== "li") { ra.push(...tachKhoi([li], lui + 1)); continue; }
        so++;
        const long = li.childNodes.filter((x) => laThe(x) && (x.tagName === "ul" || x.tagName === "ol"));
        themChu(li.childNodes.filter((x) => !long.includes(x)), 11.5, false, false, n.tagName === "ol" ? `${so}.` : "•");
        ra.push(...tachKhoi(long, lui + 1));
      }
    } else if (n.tagName === "table") {
      const hang: Extract<Khoi, { k: "bang" }>["hang"] = [];
      const tim = (x: Nut[]) => {
        for (const h of x.filter(laThe)) {
          if (h.tagName !== "tr") { tim(h.childNodes); continue; }
          hang.push(h.childNodes.filter(laThe).map((o) => {
            const tu: Tu[] = [];
            layTu(o.childNodes, { b: o.tagName === "th" }, tu, () => {});
            return { o: tu, dam: o.tagName === "th" };
          }));
        }
      };
      tim(n.childNodes);
      if (hang.length) ra.push({ k: "bang", hang });
    } else if (n.tagName === "p" && n.childNodes.some((x) => laThe(x) && ["ul", "ol", "table", "p", "h3", "h4"].includes(x.tagName))) ra.push(...tachKhoi(n.childNodes, lui));
    else themChu(n.childNodes, 11.5, false, giua);
  }
  xa();
  return ra;
}

/** Dựng PDF khổ A4 từ chữ soạn trong app. */
export async function pdfTuChu(html: string, tieuDe = ""): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  if (tieuDe) pdf.setTitle(tieuDe);
  const nhung = new Map<string, PDFFont>();
  const can = async (t: Kieu) => {
    const ten = t.b && t.i ? "BoldItalic" : t.b ? "Bold" : t.i ? "Italic" : "Regular";
    if (!nhung.has(ten)) nhung.set(ten, await pdf.embedFont(await docPhong(ten), { subset: true, features: { liga: false } }));
    return nhung.get(ten)!;
  };
  const khoi = tachKhoi(docChu(lamSach(html)));
  await can({});
  for (const k of khoi) for (const t of k.k === "chu" ? k.tu : k.k === "bang" ? k.hang.flat().flatMap((o) => o.o) : []) await can(t);
  const phong = (t: Kieu) => nhung.get(t.b && t.i ? "BoldItalic" : t.b ? "Bold" : t.i ? "Italic" : "Regular")!;

  let trang!: PDFPage, y = 0;
  const sangTrang = () => { trang = pdf.addPage(KHO); y = KHO[1] - LE; };
  sangTrang();
  const canCho = (cao: number) => { if (y - cao < LE && y < KHO[1] - LE) sangTrang(); };

  /** Chia từ thành dòng vừa bề rộng. Từ dài hơn cả dòng thì cắt. */
  const chiaDong = (tu: Tu[], rong: number, co: number) => {
    const dong: { tu: (Tu & { r: number })[]; r: number }[] = [{ tu: [], r: 0 }];
    for (let t of tu) {
      if (t.chu === "\n") { dong.push({ tu: [], r: 0 }); continue; }
      let r = phong(t).widthOfTextAtSize(t.chu, co);
      while (r > rong) {
        let n = t.chu.length;
        while (n > 1 && phong(t).widthOfTextAtSize(t.chu.slice(0, n), co) > rong) n--;
        if (dong[dong.length - 1].tu.length) dong.push({ tu: [], r: 0 });
        dong[dong.length - 1].tu.push({ ...t, chu: t.chu.slice(0, n), r: phong(t).widthOfTextAtSize(t.chu.slice(0, n), co) });
        dong.push({ tu: [], r: 0 });
        if (n >= t.chu.length) { r = 0; t = { ...t, chu: "" }; break; }
        t = { ...t, chu: t.chu.slice(n) };
        r = phong(t).widthOfTextAtSize(t.chu, co);
      }
      if (!t.chu) continue;
      let d = dong[dong.length - 1];
      if (d.r + r > rong && t.chu !== " ") dong.push((d = { tu: [], r: 0 }));
      if (t.chu === " " && !d.tu.length) continue;
      d.tu.push({ ...t, r });
      d.r += r;
    }
    return dong;
  };
  const veDong = (d: { tu: (Tu & { r: number })[] }, x: number, yy: number, co: number) => {
    for (const t of d.tu) {
      const mau = t.link ? NHAN : MUC;
      if (t.chu !== " ") trang.drawText(t.chu, { x, y: yy, size: co, font: phong(t), color: mau });
      if (t.u || t.link) trang.drawLine({ start: { x, y: yy - co * 0.14 }, end: { x: x + t.r, y: yy - co * 0.14 }, thickness: co * 0.06, color: mau });
      if (t.link && LINK_HOP_LE.test(t.link) && !t.link.startsWith("/")) ganLink(pdf, trang, [x, yy - 3, x + t.r, yy + co], t.link);
      x += t.r;
    }
  };

  for (const k of khoi) {
    if (k.k === "chu") {
      const cao = k.co * 1.55, x = LE + k.lui * 20, rong = KHO[0] - LE - x;
      if (k.tren && y < KHO[1] - LE) y -= k.tren;
      if (k.co > 12) canCho(cao * 2.5);
      const dong = chiaDong(k.tu, rong, k.co);
      dong.forEach((d, i) => {
        canCho(cao);
        if (!i && k.dau) trang.drawText(k.dau, { x: x - 6 - phong({}).widthOfTextAtSize(k.dau, k.co), y: y - k.co, size: k.co, font: phong({}), color: MUC });
        veDong(d, k.giua ? x + (rong - d.r) / 2 : x, y - k.co, k.co);
        y -= cao;
      });
      y -= k.dau ? 2 : 6;
    } else if (k.k === "anh") {
      const b = Buffer.from(k.src.slice(k.src.indexOf(",") + 1), "base64");
      const a = await (/^data:image\/png/i.test(k.src) ? pdf.embedPng(b) : pdf.embedJpg(b)).catch(() => null);
      if (!a) continue;
      const t = Math.min(1, (KHO[0] - 2 * LE) / a.width, 420 / a.height);
      canCho(a.height * t + 8);
      trang.drawImage(a, { x: LE, y: y - a.height * t, width: a.width * t, height: a.height * t });
      y -= a.height * t + 12;
    } else {
      const cot = Math.max(1, ...k.hang.map((h) => h.length)), rong = (KHO[0] - 2 * LE) / cot, co = cot > 6 ? 8.5 : 10.5;
      for (const h of k.hang) {
        const o = h.map((x) => chiaDong(x.o, rong - 14, co));
        const cao = Math.min(Math.max(1, ...o.map((d) => d.length)) * co * 1.5 + 12, KHO[1] - 2 * LE);
        canCho(cao);
        for (let i = 0; i < cot; i++) {
          trang.drawRectangle({ x: LE + i * rong, y: y - cao, width: rong, height: cao, borderColor: VIEN, borderWidth: 0.8, ...(h[i]?.dam ? { color: NEN } : {}) });
          o[i]?.forEach((d, j) => (j + 1) * co * 1.5 + 6 <= cao && veDong(d, LE + i * rong + 7, y - 6 - co - j * co * 1.5, co));
        }
        y -= cao;
      }
      y -= 12;
    }
  }
  const tatCa = pdf.getPages();
  if (tatCa.length > 1) tatCa.forEach((t, i) => {
    const s = `${i + 1}/${tatCa.length}`;
    t.drawText(s, { x: KHO[0] - LE - phong({}).widthOfTextAtSize(s, 9), y: 28, size: 9, font: phong({}), color: PHU });
  });
  return Buffer.from(await pdf.save());
}

function ganLink(pdf: PDFDocument, trang: PDFPage, o: number[], uri: string) {
  const ghiChu = pdf.context.register(pdf.context.obj({ Type: "Annot", Subtype: "Link", Rect: o, Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFString.of(encodeURI(uri)) } }));
  const co = trang.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
  if (co) co.push(ghiChu);
  else trang.node.set(PDFName.of("Annots"), pdf.context.obj([ghiChu]));
}
