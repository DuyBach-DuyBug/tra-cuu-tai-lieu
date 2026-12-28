import "server-only";
import { moGoi } from "./goi-nen";
import type { LoaiFile } from "./kieu";

const TOI_DA = 400_000;

/** Nhận loại file theo nội dung thật, không tin đuôi tên file. */
export function nhanLoai(b: Buffer): LoaiFile | null {
  if (b.subarray(0, 1024).includes("%PDF-")) return "pdf";
  if (b.subarray(0, 4).toString("hex") !== "504b0304") return null;
  if (b.includes("word/document.xml")) return "docx";
  if (b.includes("xl/workbook.xml")) return "xlsx";
  return null;
}

/** Word, Excel đặt mật khẩu: nằm trong gói kiểu cũ có mục EncryptedPackage. */
export const coMatKhau = (b: Buffer) => b.subarray(0, 8).toString("hex") === "d0cf11e0a1b11ae1" && b.includes(Buffer.from("EncryptedPackage", "utf16le"));

/** Lấy chữ để tìm trong nội dung. File scan không có chữ thì trả về chuỗi rỗng, file hỏng thì báo lỗi. */
export async function layChu(b: Buffer, loai: LoaiFile): Promise<string> {
  let chu: string;
  if (loai === "xlsx") {
    const { excelThanhChu } = await import("./doi-sang-pdf");
    chu = (await excelThanhChu(b)).replace(/<[^>]+>/g, " ").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
  } else if (loai === "docx") {
    await moGoi(b, "docx");
    const { default: mammoth } = await import("mammoth");
    chu = (await mammoth.extractRawText({ buffer: b })).value;
  } else {
    const { extractText } = await import("unpdf");
    chu = (await extractText(new Uint8Array(b), { mergePages: true })).text;
  }
  // PostgreSQL không lưu được ký tự 0
  return chu.replaceAll("\0", " ").replace(/\s+/g, " ").trim().slice(0, TOI_DA);
}
