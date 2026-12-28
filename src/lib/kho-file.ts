import "server-only";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { nhanLoai } from "./chu-trong-file";
import { type Hoi, voiMayChu } from "./csdl";
import type { LoaiFile } from "./kieu";
import { pdfTuChu } from "./pdf-tu-chu";
import { fileThanhPdf } from "./doi-sang-pdf";

// Kho file nằm trong database, ở schema riêng mà người dùng không đọc trực tiếp được. Ba kiểu tên:
//   mau-…    file mẫu đi kèm app
//   soan-…   tài liệu viết trong app: không có file, PDF được dựng từ chữ đã lưu mỗi khi có người mở
//   <mã>.…   file người dùng gửi lên
const MAU = join(/* turbopackIgnore: true */ process.cwd(), "du-lieu-mau", "files");
const TEN_HOP_LE = /^[a-z0-9-]+\.(pdf|docx|xlsx)$/;
export const tenSoan = () => `soan-${randomUUID()}.pdf`;
export const laSoan = (ten: string | null | undefined) => !!ten?.startsWith("soan-");

export async function docFile(ten: string, soan?: string | null, tieuDe = ""): Promise<Buffer> {
  if (!TEN_HOP_LE.test(ten)) throw new Error("FILE_MAT");
  if (laSoan(ten)) return pdfTuChu(soan ?? "", tieuDe);
  if (ten.startsWith("mau-")) return readFile(/* turbopackIgnore: true */ join(MAU, ten.slice(4)));
  const [f] = await voiMayChu((hoi) => hoi<{ b: Uint8Array }>("select noi_dung b from rieng.tep where ten=$1", [ten]));
  if (!f) throw new Error("FILE_MAT");
  return Buffer.from(f.b);
}
export const laFileCuaToi = async (nguoi: string, ten: string) =>
  (await voiMayChu((hoi) => hoi("select 1 from rieng.tep where ten=$1 and nguoi=$2", [ten, nguoi]))).length > 0;

export async function themFile(nguoi: string, loai: LoaiFile, b: Buffer, cho: boolean) {
  const ten = `${randomUUID()}.${loai}`;
  await voiMayChu((hoi) => hoi("insert into rieng.tep(ten,loai,noi_dung,nguoi,cho) values($1,$2,$3,$4,$5)", [ten, loai, b, nguoi, cho]));
  return ten;
}
/** File đã được bản nháp hoặc tài liệu dùng thì không bị dọn. */
export const giuFile = (ten: string) => voiMayChu((hoi) => hoi("update rieng.tep set cho=false where ten=$1", [ten]));

/** Máy chủ trên mạng chỉ nhận mỗi lần tối đa 4,5 MB, nên file được gửi thành nhiều phần rồi ghép lại ở đây. */
export async function luuPhan(nguoi: string, ma: string, phan: number, tong: number, b: Buffer): Promise<Buffer | null> {
  return voiMayChu(async (hoi: Hoi) => {
    if (phan === 0) {
      await hoi("delete from rieng.tep_phan where luc<now()-interval '1 hour'");
      await hoi("delete from rieng.tep where cho and luc<now()-interval '1 day'");
    }
    await hoi("insert into rieng.tep_phan(ma,phan,nguoi,noi_dung) values($1,$2,$3,$4) on conflict(ma,phan) do update set noi_dung=excluded.noi_dung where tep_phan.nguoi=excluded.nguoi", [ma, phan, nguoi, b]);
    if (phan < tong - 1) return null;
    const ds = await hoi<{ b: Uint8Array }>("delete from rieng.tep_phan where ma=$1 and nguoi=$2 returning phan,noi_dung b", [ma, nguoi]) as { phan: number; b: Uint8Array }[];
    if (ds.length !== tong) throw new Error("FILE_MAT");
    return Buffer.concat(ds.sort((x, y) => x.phan - y.phan).map((x) => Buffer.from(x.b)));
  });
}

/** Tên bản PDF dựng sẵn của một file Word, Excel người dùng gửi lên. Đổi cách dựng PDF thì tăng số ở cuối để dựng lại. */
const tenDungSan = (ten: string) => ten.replace(".", "-") + "-xem-1.pdf";
/** Bản PDF để xem trong app. File Word, Excel chỉ dựng một lần rồi giữ lại, vì file dài dựng mất nhiều giây và bắt mọi người cùng chờ. */
export async function docDeXem(ten: string, loai: LoaiFile, soan: string | null, tieuDe: string): Promise<Buffer> {
  if (loai === "pdf" || ten.startsWith("mau-")) return fileThanhPdf(await docFile(ten, soan, tieuDe), loai, tieuDe);
  const san = tenDungSan(ten);
  const [co] = await voiMayChu((hoi) => hoi<{ b: Uint8Array }>("select noi_dung b from rieng.tep where ten=$1", [san]));
  if (co) return Buffer.from(co.b);
  // Nhiều người mở lần đầu cùng lúc thì chờ chung một lần dựng
  let viec = dangDung.get(san);
  if (!viec) dangDung.set(san, (viec = dungPdf(ten, loai, san).finally(() => dangDung.delete(san))));
  return viec;
}
const dangDung = new Map<string, Promise<Buffer>>();
async function dungPdf(ten: string, loai: LoaiFile, san: string): Promise<Buffer> {
  const b = await fileThanhPdf(await docFile(ten), loai);
  await voiMayChu((hoi) => hoi("insert into rieng.tep(ten,loai,noi_dung,cho) values($1,'pdf',$2,false) on conflict(ten) do nothing", [san, b]));
  return b;
}

/** Tài liệu Bảo mật cao chỉ lưu PDF: file Word, Excel được dựng lại thành PDF. */
export async function banPdf(nguoi: string, ten: string): Promise<string> {
  const b = await docFile(ten);
  const loai = nhanLoai(b);
  if (loai === "pdf") return ten;
  if (!loai) throw new Error("FILE_HONG");
  return themFile(nguoi, "pdf", await fileThanhPdf(b, loai), false);
}
