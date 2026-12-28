import { MOI_TRANG } from "./kieu";

export const kd = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
export const khoaTim = (khoa: string) => (khoa === "trang" ? "q" : `q_${khoa}`);
export type MayChu = { q: string; tong: number; trang: number };

/** Danh sách có thể rất dài: tìm trong mọi dòng ở máy chủ, chỉ gửi về trình duyệt một trang. */
export function locDong<D>(ds: D[], chu: (d: D) => string, thamSo: Record<string, string | string[] | undefined>, khoa = "trang"): { muc: D[]; mayChu: MayChu } {
  const o = (k: string) => (typeof thamSo[k] === "string" ? thamSo[k] : "");
  const q = o(khoaTim(khoa)).slice(0, 100), tim = kd(q.trim());
  const khop = tim ? ds.filter((d) => kd(chu(d)).includes(tim)) : ds;
  const trang = Math.min(Math.max(1, Math.ceil(khop.length / MOI_TRANG)), Math.max(1, Math.trunc(Number(o(khoa))) || 1));
  return { muc: khop.slice((trang - 1) * MOI_TRANG, trang * MOI_TRANG), mayChu: { q, tong: khop.length, trang } };
}
