import type { NgonNgu } from "./ngon-ngu";

const TZ = "Asia/Ho_Chi_Minh";
const khuon = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const THANG = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const phan = (d: Date | string) => Object.fromEntries(khuon.formatToParts(new Date(d)).map((p) => [p.type, p.value]));
const ghep = (n: string, t: string, nam: string, nn: NgonNgu) => (nn === "en" ? `${Number(n)} ${THANG[Number(t) - 1]} ${nam}` : `${n}/${t}/${nam}`);

/** 25/12/2026, tiếng Anh là 25 Dec 2026. Chuỗi dạng 2026-12-25 là ngày không kèm giờ nên không đổi múi giờ. */
export function ngay(d: Date | string, nn: NgonNgu = "vi") {
  if (typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d)) {
    const [nam, t, n] = d.split("-");
    return ghep(n, t, nam, nn);
  }
  const p = phan(d);
  return ghep(p.day, p.month, p.year, nn);
}
export const gio = (d: Date | string) => ((p) => `${p.hour}:${p.minute}`)(phan(d));
/** 09:12, 25/12/2026 */
export const ngayGio = (d: Date | string, nn: NgonNgu = "vi") => `${gio(d)}, ${ngay(d, nn)}`;
