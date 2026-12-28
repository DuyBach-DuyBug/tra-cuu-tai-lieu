import { coMatKhau, layChu, nhanLoai } from "@/lib/chu-trong-file";
import { voiPhien } from "@/lib/csdl";
import { luuPhan, themFile } from "@/lib/kho-file";
import { dungMa, FILE_TOI_DA } from "@/lib/kieu";
import { baoLoi, dichLoi } from "@/lib/loi";
import { layT } from "@/lib/ngon-ngu-may-chu";
import { docPhien } from "@/lib/phien";

const PHAN = 3 * 1024 * 1024;

/** Nhận file vào khu chờ, mỗi lần một phần. File chỉ có hiệu lực khi người gửi lưu nháp, đăng hoặc xuất bản. */
export async function POST(yc: Request) {
  const t = await layT();
  const tra = (ma: string, status: number) => Response.json(baoLoi(t, ma), { status });
  const nguon = yc.headers.get("origin");
  if (nguon && (!URL.canParse(nguon) || new URL(nguon).host !== (yc.headers.get("x-forwarded-host") ?? yc.headers.get("host")))) return tra("KHONG_CO_QUYEN", 403);
  const phien = await docPhien();
  if (!phien) return tra("HET_PHIEN", 401);
  const [q] = await voiPhien(phien, (hoi) => hoi<{ u: string | null }>("select toi() u"));
  if (!q.u) return tra("HET_PHIEN", 401);

  const h = new URL(yc.url).searchParams;
  const ma = h.get("ma"), phan = Number(h.get("phan")), tong = Number(h.get("tong"));
  if (!dungMa(ma) || !Number.isInteger(phan) || !Number.isInteger(tong) || phan < 0 || phan >= tong) return tra("LOI_KHAC", 400);
  if (tong > Math.ceil(FILE_TOI_DA / PHAN) || Number(yc.headers.get("content-length")) > PHAN) return tra("FILE_QUA_LON", 413);
  const khuc: Uint8Array[] = [];
  let dai = 0;
  for await (const k of yc.body ?? []) {
    dai += k.length;
    if (dai > PHAN) return tra("FILE_QUA_LON", 413);
    khuc.push(k);
  }
  try {
    const b = await luuPhan(phien.sub, ma, phan, tong, Buffer.concat(khuc));
    if (!b) return Response.json({ ok: true });
    if (b.length > FILE_TOI_DA) return tra("FILE_QUA_LON", 413);
    const loai = nhanLoai(b);
    if (!loai) return coMatKhau(b) ? tra("FILE_HONG", 422) : tra("FILE_SAI_LOAI", 415);
    try {
      await layChu(b, loai);
    } catch {
      return tra("FILE_HONG", 422);
    }
    return Response.json({ ok: true, tep: await themFile(phien.sub, loai, b, true), loai });
  } catch (e) {
    return Response.json(dichLoi(t, e), { status: 400 });
  }
}
