import "server-only";
import type { LoaiFile } from "./kieu";
import { pdfTuChu } from "./pdf-tu-chu";

const thoat = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const boThoat = (s: string) =>
  s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|amp|quot|apos));/gi, (_, h, d, t) => (t ? { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" }[t.toLowerCase() as "lt"] : String.fromCodePoint(h ? Number.parseInt(h, 16) : Number(d))));
const chuTrong = (xml: string) => boThoat([...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(""));

/** Mỗi trang tính thành một bảng. Công thức lấy giá trị đã tính sẵn trong file. */
async function excelThanhChu(b: Buffer) {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(b);
  const doc = async (p: string) => (await zip.file(p)?.async("string")) ?? "";
  const dung = [...(await doc("xl/sharedStrings.xml")).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => chuTrong(m[1]));
  const duong = new Map([...(await doc("xl/_rels/workbook.xml.rels")).matchAll(/<Relationship\s[^>]*>/g)].map((m) => [m[0].match(/\sId="([^"]+)"/)?.[1], m[0].match(/\sTarget="([^"]+)"/)?.[1]]));
  let ra = "";
  for (const m of (await doc("xl/workbook.xml")).matchAll(/<sheet\s[^>]*>/g)) {
    const ten = boThoat(m[0].match(/\sname="([^"]*)"/)?.[1] ?? ""), d = duong.get(m[0].match(/\sr:id="([^"]+)"/)?.[1]);
    if (!d) continue;
    const hang = [...(await doc(d.startsWith("/") ? d.slice(1) : `xl/${d}`)).matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].slice(0, 2000).map((r) => {
      const o: string[] = [];
      for (const c of r[1].matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const cot = [...(c[1].match(/r="([A-Z]+)/)?.[1] ?? "A")].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1;
        if (cot > 25) continue;
        const v = c[2]?.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? "";
        o[cot] = /t="s"/.test(c[1]) ? (dung[Number(v)] ?? "") : /t="inlineStr"/.test(c[1]) ? chuTrong(c[2] ?? "") : boThoat(v);
      }
      return Array.from(o, (x) => x ?? "");
    });
    const cot = Math.max(0, ...hang.map((h) => h.length));
    if (cot) ra += `<h4>${thoat(ten)}</h4><table>${hang.map((h, i) => `<tr>${Array.from({ length: cot }, (_, j) => `<t${i ? "d" : "h"}>${thoat(h[j] ?? "")}</t${i ? "d" : "h"}>`).join("")}</tr>`).join("")}</table>`;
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
