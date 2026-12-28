import "server-only";
import type { LoaiFile } from "./kieu";
import { pdfTuChu } from "./pdf-tu-chu";

const thoat = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const boThoat = (s: string) =>
  s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|amp|quot|apos));/gi, (_, h, d, t) => (t ? { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" }[t.toLowerCase() as "lt"] : String.fromCodePoint(h ? Number.parseInt(h, 16) : Number(d))));
const chuTrong = (xml: string) => boThoat([...xml.replace(/<rPh[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(""));

const HANG_TOI_DA = 5_000, COT_TOI_DA = 200, COT_MOT_BANG = 7;
/** Excel lưu ngày và phần trăm dưới dạng số, kiểu hiện nằm trong styles.xml. Trả về kiểu của từng số thứ tự kiểu ô. */
function docKieuO(xml: string): ("ngay" | "phan-tram" | "")[] {
  const rieng = new Map([...xml.matchAll(/<numFmt\s[^>]*>/g)].map((m) => [m[0].match(/\snumFmtId="(\d+)"/)?.[1], boThoat(m[0].match(/\sformatCode="([^"]*)"/)?.[1] ?? "")]));
  return [...(xml.match(/<cellXfs[\s\S]*?<\/cellXfs>/)?.[0] ?? "").matchAll(/<xf\s[^>]*>/g)].map((m) => {
    const ma = m[0].match(/\snumFmtId="(\d+)"/)?.[1] ?? "0", so = Number(ma);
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
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(b);
  // Vài phần mềm viết tên thẻ có tiền tố, ví dụ <x:row>
  const doc = async (p: string) => {
    const xml = (await zip.file(p)?.async("string")) ?? "", dau = xml.match(/<(\w+):(?:workbook|worksheet|sst|styleSheet)[\s>]/)?.[1];
    return dau ? xml.replaceAll(`<${dau}:`, "<").replaceAll(`</${dau}:`, "</") : xml;
  };
  const dung = [...(await doc("xl/sharedStrings.xml")).matchAll(/<si(?:\s[^>]*)?(?:\/>|>([\s\S]*?)<\/si>)/g)].map((m) => chuTrong(m[1] ?? ""));
  const kieu = docKieuO(await doc("xl/styles.xml")), so = await doc("xl/workbook.xml"), goc1904 = /<workbookPr[^>]*\sdate1904="(?:1|true)"/.test(so);
  const giaTri = (thuoc: string, trong: string) => {
    const v = trong.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/)?.[1] ?? "", loai = thuoc.match(/(?:^|\s)t="(\w+)"/)?.[1] ?? "n";
    if (loai === "s") return dung[Number(v)] ?? "";
    if (loai === "inlineStr") return chuTrong(trong);
    if (loai === "b") return v === "1" ? "TRUE" : "FALSE";
    if (loai !== "n" || !v || Number.isNaN(Number(v))) return boThoat(v);
    const k = kieu[Number(thuoc.match(/(?:^|\s)s="(\d+)"/)?.[1] ?? 0)];
    return k === "ngay" ? ngayExcel(Number(v), goc1904) : k === "phan-tram" ? `${gonSo(Number((Number(v) * 100).toPrecision(12)))}%` : gonSo(Number(v));
  };
  const duong = new Map([...(await doc("xl/_rels/workbook.xml.rels")).matchAll(/<Relationship\s[^>]*>/g)].map((m) => [m[0].match(/\sId="([^"]+)"/)?.[1], m[0].match(/\sTarget="([^"]+)"/)?.[1]]));
  let ra = "";
  for (const m of so.matchAll(/<sheet\s[^>]*>/g)) {
    const ten = boThoat(m[0].match(/\sname="([^"]*)"/)?.[1] ?? ""), d = duong.get(m[0].match(/\sr:id="([^"]+)"/)?.[1]);
    if (!d) continue;
    const hang = [...(await doc(d.startsWith("/") ? d.slice(1) : `xl/${d}`)).matchAll(/<row(?:\s[^>]*[^/])?>([\s\S]*?)<\/row>/g)].slice(0, HANG_TOI_DA).map((r) => {
      const o: string[] = [];
      for (const c of r[1].matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const cot = !/(?:^|\s)r="/.test(c[1]) ? o.length : [...(c[1].match(/(?:^|\s)r="([A-Z]+)/)?.[1] ?? "A")].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1;
        if (cot < COT_TOI_DA) o[cot] = giaTri(c[1], c[2] ?? "");
      }
      return Array.from(o, (x) => x ?? "");
    });
    // Cột chỉ có định dạng mà không có chữ ở bên phải bảng thì bỏ
    const cot = hang.reduce((m, h) => Math.max(m, h.findLastIndex((x) => x !== "") + 1), 0);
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
  const { default: mammoth } = await import("mammoth");
  return pdfTuChu((await mammoth.convertToHtml({ buffer: b })).value, tieuDe);
}
export { excelThanhChu };
