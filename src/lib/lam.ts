import "server-only";
import { revalidatePath } from "next/cache";
import { type Hoi, type Phien, voiPhien } from "./csdl";
import { dungMa, type KetQua } from "./kieu";
import { baoLoi, dichLoi } from "./loi";
import type { T } from "./ngon-ngu";
import { layT } from "./ngon-ngu-may-chu";
import { docPhien } from "./phien";

/** Lỗi do app tự kiểm tra: mang sẵn câu tiếng Việt để hiện cho người dùng. */
export class LoiO extends Error {
  constructor(readonly o: string, readonly cau: string) { super(o); }
}
/** Khung chung của mọi thao tác: kiểm tra phiên, chạy việc trong một giao dịch, đổi lỗi thành câu dễ hiểu, làm mới màn hình. */
export async function lam<X extends object>(viec: (hoi: Hoi, phien: Phien, t: T) => Promise<X>, lamMoi = true): Promise<KetQua<X>> {
  return lamTruoc(async () => ({}), (hoi, _, phien, t) => viec(hoi, phien, t), lamMoi);
}
/** Như trên, có thêm bước chuẩn bị chạy trước giao dịch, ví dụ đọc và chuyển file. */
export async function lamTruoc<C, X extends object>(truoc: (phien: Phien, t: T) => Promise<C>, viec: (hoi: Hoi, c: C, phien: Phien, t: T) => Promise<X>, lamMoi = true): Promise<KetQua<X>> {
  const t = await layT();
  const phien = await docPhien();
  if (!phien) return baoLoi(t, "HET_PHIEN");
  try {
    const [c] = await voiPhien(phien, (hoi) => hoi<{ u: string | null }>("select toi() u"));
    if (!c.u) return baoLoi(t, "HET_PHIEN");
    const chuanBi = await truoc(phien, t);
    const kq = await voiPhien(phien, (hoi) => viec(hoi, chuanBi, phien, t));
    if (lamMoi) revalidatePath("/", "layout");
    return { ok: true, ...kq };
  } catch (e) {
    return e instanceof LoiO ? baoLoi(t, e.o, e.cau) : dichLoi(t, e);
  }
}
/** Có ít nhất một chữ nhìn thấy được. Tên chỉ gồm ký tự vô hình thì coi như trống. */
export const coChu = (s: unknown) => /[^\p{C}\p{Z}\u115f\u1160\u2800\u3164\uffa0]/u.test(String(s ?? ""));
export const canMa = (...ds: unknown[]) => {
  if (!ds.every(dungMa)) throw new Error("KHONG_TIM_THAY");
};
