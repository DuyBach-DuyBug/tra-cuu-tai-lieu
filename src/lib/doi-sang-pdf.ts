import "server-only";
import { moGoi } from "./goi-nen";
import type { LoaiFile } from "./kieu";
import { pdfTuChu } from "./pdf-tu-chu";

const thoat = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const boThoat = (s: string) =>
  s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|amp|quot|apos));/gi, (_, h, d, t) => (t ? { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" }[t.toLowerCase() as "lt"] : String.fromCodePoint(h ? Number.parseInt(h, 16) : Number(d))));
/** Lần lượt từng thẻ `ten` trong XML: thuộc tính và phần bên trong. Đi một lượt từ đầu đến cuối, nên file cố ý viết thiếu thẻ đóng cũng không làm máy chủ chạy mãi. */
function* moiThe(xml: string, ten: string): Generator<{ thuoc: string; trong: string }> {
  const mo = `<${ten}`, dong = `</${ten}>`;
  let i = 0;
  while ((i = xml.indexOf(mo, i)) >= 0) {
    const sau = i + mo.length;
    if (!/[\s/>]/.test(xml[sau] ?? "")) { i = sau; continue; }
    const het = xml.indexOf(">", sau);
    if (het < 0) return;
    if (xml[het - 1] === "/") { yield { thuoc: xml.slice(sau, het - 1), trong: "" }; i = het + 1; continue; }
    const cuoi = xml.indexOf(dong, het);
    if (cuoi < 0) return;
    yield { thuoc: xml.slice(sau, het), trong: xml.slice(het + 1, cuoi) };
    i = cuoi + dong.length;
  }
}
/** Các thẻ mở, không cần thẻ đóng. */
function* moiTheMo(xml: string, ten: string): Generator<string> {
  for (let i = 0; (i = xml.indexOf(`<${ten}`, i)) >= 0; ) {
    const het = xml.indexOf(">", i);
    if (het < 0) return;
    if (/[\s/>]/.test(xml[i + ten.length + 1])) yield xml.slice(i, het + 1);
    i = het + 1;
  }
}
const mot = (xml: string, ten: string) => moiThe(xml, ten).next().value?.trong ?? "";
const thuocTinh = (the: string, ten: string) => the.match(new RegExp(`(?:^|\\s)${ten}="([^"]*)"`))?.[1];
const dangAn = (the: string) => /^(1|true)$/.test(thuocTinh(the, "hidden") ?? "");
/** Chữ của một ô, bỏ phần phiên âm tiếng Nhật. */
const chuTrong = (xml: string) => {
  let s = "", i = 0;
  for (let j; (j = xml.indexOf("<rPh", i)) >= 0; ) {
    s += xml.slice(i, j);
    const k = xml.indexOf("</rPh>", j);
    i = k < 0 ? xml.length : k + 6;
  }
  return boThoat([...moiThe(s + xml.slice(i), "t")].map((m) => m.trong).join(""));
};

const HANG_TOI_DA = 5_000, COT_TOI_DA = 200, COT_MOT_BANG = 7;
/** Một chữ dùng chung có thể được nhắc lại ở hàng nghìn ô, nên giới hạn cả lượng chữ sau khi ghép. */
const CHU_TOI_DA = 40_000_000;
/** Excel lưu ngày và phần trăm dưới dạng số, kiểu hiện nằm trong styles.xml. Trả về kiểu của từng số thứ tự kiểu ô. */
function docKieuO(xml: string): ("ngay" | "phan-tram" | "")[] {
  const rieng = new Map([...moiTheMo(xml, "numFmt")].map((m) => [thuocTinh(m, "numFmtId"), boThoat((thuocTinh(m, "formatCode") ?? "").slice(0, 1000))]));
  return [...moiTheMo(mot(xml, "cellXfs"), "xf")].map((m) => {
    const ma = thuocTinh(m, "numFmtId") ?? "0", so = Number(ma);
    const cau = (rieng.get(ma) ?? "").replace(/"[^"]*"|\[[^\]]*\]|\\.|_./g, "");
    if ((so >= 14 && so <= 22) || (so >= 45 && so <= 47) || /[ymdhs]/i.test(cau)) return "ngay";
    return so === 9 || so === 10 || cau.includes("%") ? "phan-tram" : "";
  });
}
const hai = (n: number) => String(n).padStart(2, "0");
/** Số ngày tính từ 30/12/1899, phần lẻ là giờ. */
function ngayExcel(so: number, goc1904: boolean) {
  const d = new Date(Math.round((so + (goc1904 ? 1462 : 0) - 25_569) * 86_400) * 1000), gio = `${hai(d.getUTCHours())}:${hai(d.getUTCMinutes())}`;
  if (Number.isNaN(d.getTime())) return String(so);
  const ngay = `${hai(d.getUTCDate())}/${hai(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  return so < 1 ? gio : so % 1 ? `${ngay} ${gio}` : ngay;
}
const gonSo = (n: number) => String(Number(n.toPrecision(15)));

/** Mỗi trang tính thành một bảng, bảng rộng thì tách thành nhiều bảng. Công thức lấy giá trị đã tính sẵn trong file. */
async function excelThanhChu(b: Buffer) {
  const zip = await moGoi(b, "xlsx");
  // Vài phần mềm viết tên thẻ có tiền tố, ví dụ <x:row>
  const doc = async (p: string) => {
    const xml = (await zip.file(p)?.async("string")) ?? "", dau = xml.match(/<(\w+):(?:workbook|worksheet|sst|styleSheet)[\s>]/)?.[1];
    return dau ? xml.replaceAll(`<${dau}:`, "<").replaceAll(`</${dau}:`, "</") : xml;
  };
  const dung = [...moiThe(await doc("xl/sharedStrings.xml"), "si")].map((m) => chuTrong(m.trong));
  const kieu = docKieuO(await doc("xl/styles.xml")), so = await doc("xl/workbook.xml"), goc1904 = /^(1|true)$/.test(thuocTinh(moiTheMo(so, "workbookPr").next().value ?? "", "date1904") ?? "");
  const giaTri = (thuoc: string, trong: string) => {
    const v = mot(trong, "v"), loai = thuoc.match(/(?:^|\s)t="(\w+)"/)?.[1] ?? "n";
    if (loai === "s") return dung[Number(v)] ?? "";
    if (loai === "inlineStr") return chuTrong(trong);
    if (loai === "b") return v === "1" ? "TRUE" : "FALSE";
    if (loai !== "n" || !v || Number.isNaN(Number(v))) return boThoat(v);
    const k = kieu[Number(thuoc.match(/(?:^|\s)s="(\d+)"/)?.[1] ?? 0)];
    return k === "ngay" ? ngayExcel(Number(v), goc1904) : k === "phan-tram" ? `${gonSo(Number((Number(v) * 100).toPrecision(12)))}%` : gonSo(Number(v));
  };
  const duong = new Map([...moiTheMo(await doc("xl/_rels/workbook.xml.rels"), "Relationship")].map((m) => [thuocTinh(m, "Id"), thuocTinh(m, "Target")]));
  const daDoc = new Set<string>();
  let ra = "", chu = 0;
  const demChu = (n: number) => {
    chu += n;
    if (chu > CHU_TOI_DA) throw new Error("FILE_HONG");
  };
  for (const m of moiTheMo(so, "sheet")) {
    const ten = boThoat(thuocTinh(m, "name") ?? ""), d = duong.get(thuocTinh(m, "r:id"));
    // Trang tính, hàng và cột đang ẩn trong Excel thì cũng không hiện và không tìm được trong app
    if (!d || /^(hidden|veryHidden)$/.test(thuocTinh(m, "state") ?? "")) continue;
    // Mỗi trang tính có file riêng. Trỏ lại file đã đọc là file cố ý làm sai, đọc lại hàng trăm lần thì máy chủ đứng
    const o = d.startsWith("/") ? d.slice(1) : `xl/${d}`;
    if (daDoc.has(o)) continue;
    daDoc.add(o);
    const xml = await doc(o), cotAn = new Set<number>();
    for (const c of moiTheMo(mot(xml, "cols"), "col")) if (dangAn(c)) for (let i = Math.max(1, Math.trunc(Number(thuocTinh(c, "min")))); i <= Math.min(COT_TOI_DA, Number(thuocTinh(c, "max"))); i++) cotAn.add(i - 1);
    const dong: string[] = [];
    for (const r of moiThe(xml, "row")) {
      if (dong.length >= HANG_TOI_DA) break;
      if (r.trong && !dangAn(r.thuoc)) dong.push(r.trong);
    }
    const hang = dong.map((r) => {
      const o: string[] = [];
      for (const c of moiThe(r, "c")) {
        const cot = !/(?:^|\s)r="/.test(c.thuoc) ? o.length : [...(c.thuoc.match(/(?:^|\s)r="([A-Z]+)/)?.[1] ?? "A")].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1;
        if (cot >= COT_TOI_DA) continue;
        o[cot] = giaTri(c.thuoc, c.trong);
        demChu(o[cot].length);
      }
      return Array.from(o, (x) => x ?? "").filter((_, i) => !cotAn.has(i));
    });
    // Cột chỉ có định dạng mà không có chữ ở bên phải bảng thì bỏ
    const cot = hang.reduce((m, h) => Math.max(m, h.findLastIndex((x) => x !== "") + 1), 0);
    demChu(hang.length * cot * 9);   // mỗi ô thêm một cặp thẻ td
    if (cot) ra += `<h4>${thoat(ten)}</h4>`;
    for (let dau = 0; dau < cot; dau += COT_MOT_BANG) {
      const n = Math.min(COT_MOT_BANG, cot - dau);
      ra += `<table>${hang.map((h, i) => `<tr>${Array.from({ length: n }, (_, j) => `<t${i ? "d" : "h"}>${thoat(h[dau + j] ?? "")}</t${i ? "d" : "h"}>`).join("")}</tr>`).join("")}</table>`;
    }
  }
  return ra;
}

export async function fileThanhPdf(b: Buffer, loai: LoaiFile, tieuDe = ""): Promise<Buffer> {
  if (loai === "pdf") return b;
  if (loai === "xlsx") return pdfTuChu(await excelThanhChu(b), tieuDe);
  await moGoi(b, "docx");
  const { default: mammoth } = await import("mammoth");
  return pdfTuChu((await mammoth.convertToHtml({ buffer: b })).value, tieuDe);
}
export { excelThanhChu };
