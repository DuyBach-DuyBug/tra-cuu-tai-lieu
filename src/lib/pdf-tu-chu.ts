import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFArray, PDFDocument, type PDFFont, type PDFImage, PDFName, type PDFPage, PDFString, rgb } from "pdf-lib";
import { docChu, laThe, lamSach, LINK_HOP_LE, type Nut, thuocTinh } from "./chu-soan";

type Kieu = { b?: boolean; i?: boolean; u?: boolean; link?: string };
type Tu = Kieu & { chu: string; phu?: boolean; anh?: string };   // một từ, "\n" để xuống dòng, hoặc một ảnh trong ô bảng. phu: dùng phông ký hiệu
type Khoi =
  | { k: "chu"; tu: Tu[]; co: number; giua: boolean; lui: number; dau?: string; tren: number }
  | { k: "anh"; src: string; giua: boolean }
  | { k: "bang"; hang: { o: Tu[]; dam: boolean }[][] };

const KHO: [number, number] = [595.28, 841.89];
const LE = 56;
const MUC = rgb(0.071, 0.149, 0.122), PHU = rgb(0.31, 0.376, 0.349), VIEN = rgb(0.796, 0.839, 0.82), NHAN = rgb(0.039, 0.361, 0.286), NEN = rgb(0.851, 0.922, 0.89);

const phongChu = new Map<string, Promise<Buffer>>();
const docPhong = (ten: string) => {
  if (!phongChu.has(ten)) phongChu.set(ten, readFile(join(process.cwd(), "phong-chu", `${ten}.ttf`)));
  return phongChu.get(ten)!;
};
const KY_HIEU = "KyHieu-LiberationSans";   // phông phụ cho mũi tên, ô vuông, chữ Hy Lạp… mà Be Vietnam Pro không có
const tenPhong = (t: Tu | Kieu) => ("phu" in t && t.phu ? KY_HIEU : `BeVietnamPro-${t.b && t.i ? "BoldItalic" : t.b ? "Bold" : t.i ? "Italic" : "Regular"}`);
/** Ký hiệu mà cả hai phông đều không có thì đổi sang ký hiệu gần nghĩa, còn lại hiện ô vuông để người đọc biết có chỗ không hiện được. */
const GAN_NGHIA: Record<string, string> = { "✓": "√", "✔": "√", "☑": "√", "✗": "×", "✘": "×", "☒": "×", "☐": "□", "➔": "→", "➜": "→", "⇒": "→", "\uf0b7": "•", "\uf0e0": "→", "\uf0fc": "√", "\uf0a7": "▪" };

// Thẻ đứng thành dòng riêng khi nằm trong ô bảng hay trong một mục danh sách
const DONG_RIENG = new Set(["p", "li", "h3", "h4", "ul", "ol", "table", "tr"]);
function layTu(ds: Nut[], kieu: Kieu, ra: Tu[], anh: (src: string) => void, ngat = { can: false }) {
  const them = (t: Tu) => {
    if (ngat.can && t.chu !== " ") {
      if (ra.some((x) => x.chu.trim() || x.anh)) ra.push({ chu: "\n" });
      ngat.can = false;
    }
    ra.push(t);
  };
  for (const n of ds) {
    if (n.nodeName === "#text") {
      for (const m of (n as { value: string }).value.normalize("NFC").replace(/\s+/g, " ").match(/ |[^ ]+/g) ?? []) them({ ...kieu, chu: m });
    } else if (laThe(n)) {
      if (n.tagName === "br") them({ chu: "\n" });
      else if (n.tagName === "img") anh(thuocTinh(n, "src"));
      else {
        const rieng = DONG_RIENG.has(n.tagName);
        if (rieng) ngat.can = true;
        if (n.tagName === "li") them({ chu: "•" }), them({ chu: " " });
        if (n.tagName === "td" || n.tagName === "th") them({ chu: " " });
        layTu(n.childNodes, { ...kieu, b: kieu.b || n.tagName === "b" || n.tagName === "th", i: kieu.i || n.tagName === "i", u: kieu.u || n.tagName === "u", link: n.tagName === "a" ? thuocTinh(n, "href") : kieu.link }, ra, anh, ngat);
        if (rieng) ngat.can = true;
      }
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
            layTu(o.childNodes, { b: o.tagName === "th" }, tu, (src) => tu.push({ chu: "\n" }, { chu: "", anh: src }, { chu: "\n" }));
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
  const can = async (t: Kieu | Tu) => {
    const ten = tenPhong(t);
    if (!nhung.has(ten)) nhung.set(ten, await pdf.embedFont(await docPhong(ten), { subset: true, features: { liga: false } }));
    return nhung.get(ten)!;
  };
  const bo = async (ten: string) => new Set(fontkit.create(await docPhong(ten)).characterSet as number[]);
  const chinh = await bo("BeVietnamPro-Regular"), phu = await bo(KY_HIEU);
  /** Tách một từ thành các đoạn theo phông viết được đoạn đó. */
  const tachPhong = (ds: Tu[]) => ds.flatMap((t): Tu[] => {
    if (t.chu === "\n" || [...t.chu].every((c) => chinh.has(c.codePointAt(0)!))) return [t];
    const doan: Tu[] = [];
    for (const goc of t.chu) {
      if (/[\p{Cf}\p{Cc}\ufe00-\ufe0f]/u.test(goc)) continue;   // ký tự không có hình
      const c = GAN_NGHIA[goc] ?? goc, ma = c.codePointAt(0)!, laPhu = !chinh.has(ma), cuoi = doan[doan.length - 1];
      const chu = laPhu && !phu.has(ma) ? "□" : c;
      if (cuoi && !!cuoi.phu === laPhu) cuoi.chu += chu;
      else doan.push({ ...t, chu, phu: laPhu });
    }
    return doan;
  });
  const anhDaNhung = new Map<string, PDFImage | null>();
  const nhungAnh = async (src: string) => {
    if (!anhDaNhung.has(src)) {
      // Chép ra vùng nhớ riêng: ảnh nhỏ được Node để chung vùng nhớ, pdf-lib đọc từ đầu vùng nên không nhận ra ảnh và ảnh bị mất
      const b = new Uint8Array(Buffer.from(src.slice(src.indexOf(",") + 1), "base64"));
      anhDaNhung.set(src, await (/^data:image\/png/i.test(src) ? pdf.embedPng(b) : pdf.embedJpg(b)).catch(() => null));
    }
    return anhDaNhung.get(src)!;
  };
  const khoi = tachKhoi(docChu(lamSach(html)));
  await can({});
  for (const k of khoi) {
    if (k.k === "chu") k.tu = tachPhong(k.tu);
    else if (k.k === "bang") for (const o of k.hang.flat()) o.o = tachPhong(o.o);
    for (const t of k.k === "chu" ? k.tu : k.k === "bang" ? k.hang.flat().flatMap((o) => o.o) : []) if (t.anh) await nhungAnh(t.anh); else await can(t);
  }
  const phong = (t: Kieu | Tu) => nhung.get(tenPhong(t))!;

  let trang!: PDFPage, y = 0;
  const sangTrang = () => { trang = pdf.addPage(KHO); y = KHO[1] - LE; };
  sangTrang();
  const canCho = (cao: number) => { if (y - cao < LE && y < KHO[1] - LE) sangTrang(); };

  /** Chia từ thành dòng vừa bề rộng. Từ dài hơn cả dòng thì cắt. */
  const chiaDong = (tu: Tu[], rong: number, co: number) => {
    const dong: { tu: (Tu & { r: number })[]; r: number; anh?: PDFImage }[] = [{ tu: [], r: 0 }];
    for (let t of tu) {
      if (t.anh) {
        const a = anhDaNhung.get(t.anh);
        if (a) dong[dong.length - 1].anh = a;
        continue;
      }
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
    // Các từ cùng kiểu đứng liền nhau thì vẽ một lần cho nhanh
    const doan: (Tu & { r: number })[] = [];
    for (const t of d.tu) {
      const c = doan[doan.length - 1];
      if (c && c.b === t.b && c.i === t.i && c.u === t.u && c.link === t.link && !!c.phu === !!t.phu) c.chu += t.chu, c.r += t.r;
      else doan.push({ ...t });
    }
    for (const t of doan) {
      const mau = t.link ? NHAN : MUC;
      if (t.chu.trim()) trang.drawText(t.chu, { x, y: yy, size: co, font: phong(t), color: mau });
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
      const a = await nhungAnh(k.src);
      if (!a) continue;
      const t = Math.min(1, (KHO[0] - 2 * LE) / a.width, 420 / a.height);
      canCho(a.height * t + 8);
      trang.drawImage(a, { x: k.giua ? (KHO[0] - a.width * t) / 2 : LE, y: y - a.height * t, width: a.width * t, height: a.height * t });
      y -= a.height * t + 12;
    } else {
      const cot = Math.max(1, ...k.hang.map((h) => h.length)), rong = (KHO[0] - 2 * LE) / cot, co = cot > 6 ? 8.5 : 10.5;
      for (const h of k.hang) {
        const coAnh = (a: PDFImage) => { const t = Math.min(1, (rong - 14) / a.width, 300 / a.height); return { width: a.width * t, height: a.height * t }; };
        // Dòng trống mà ảnh để lại ở hai đầu ô thì bỏ
        const o = h.map((x) => {
          const d = chiaDong(x.o, rong - 14, co);
          while (d.length > 1 && !d[0].tu.length && !d[0].anh) d.shift();
          while (d.length > 1 && !d[d.length - 1].tu.length && !d[d.length - 1].anh) d.pop();
          return d.map((m) => ({ ...m, cao: m.anh ? coAnh(m.anh).height + 6 : co * 1.5 }));
        });
        const caoCua = (ds: { cao: number }[]) => ds.reduce((s, d) => s + d.cao, 0);
        const caHang = Math.max(co * 1.5, ...o.map(caoCua)) + 12;
        // Hàng vừa một trang thì không cắt. Hàng cao hơn một trang thì vẽ tiếp sang trang sau, không bỏ dòng nào
        if (caHang <= KHO[1] - 2 * LE) canCho(caHang); else canCho(co * 1.5 * 4);
        do {
          const cho = y - LE - 12 + 0.01, phan = o.map((ds) => {
            let n = 0, s = 0;
            while (n < ds.length && s + ds[n].cao <= cho) s += ds[n++].cao;
            return ds.splice(0, n);
          });
          if (o.some((d) => d.length) && !phan.some((d) => d.length)) { sangTrang(); continue; }
          const cao = Math.max(co * 1.5, ...phan.map(caoCua)) + 12;
          for (let i = 0; i < cot; i++) {
            trang.drawRectangle({ x: LE + i * rong, y: y - cao, width: rong, height: cao, borderColor: VIEN, borderWidth: 0.8, ...(h[i]?.dam ? { color: NEN } : {}) });
            let yy = y - 6;
            for (const d of phan[i] ?? []) {
              if (d.anh) trang.drawImage(d.anh, { x: LE + i * rong + 7, y: yy - d.cao + 3, ...coAnh(d.anh) });
              else veDong(d, LE + i * rong + 7, yy - co, co);
              yy -= d.cao;
            }
          }
          y -= cao;
          if (o.some((d) => d.length)) sangTrang();
        } while (o.some((d) => d.length));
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

/** Địa chỉ có dấu cách hay chữ có dấu thì mã hóa, phần đã mã hóa sẵn như %20 giữ nguyên. */
const diaChi = (uri: string) => encodeURI(uri).replace(/%25(?=[0-9a-f]{2})/gi, "%").replace(/[()\\]/g, (c) => `%${c.charCodeAt(0).toString(16)}`);

function ganLink(pdf: PDFDocument, trang: PDFPage, o: number[], uri: string) {
  const ghiChu = pdf.context.register(pdf.context.obj({ Type: "Annot", Subtype: "Link", Rect: o, Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFString.of(diaChi(uri)) } }));
  const co = trang.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
  if (co) co.push(ghiChu);
  else trang.node.set(PDFName.of("Annots"), pdf.context.obj([ghiChu]));
}
