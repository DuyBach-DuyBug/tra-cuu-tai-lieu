"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { type ComponentProps, useEffect, useSyncExternalStore } from "react";
import { diToi, khoaTrang, tenTrang } from "@/lib/duong-ve";
import { tenLoai } from "@/lib/ngon-ngu";
import { BieuTuong } from "./bieu-tuong";
import Link from "./lien-ket";
import { useT } from "./ngon-ngu";

/** Lưu theo từng thẻ trình duyệt, tải lại trang vẫn còn. `ten`: tên riêng của trang, như tên phòng. */
type Kho = { dau: string[]; ten: Record<string, string> };
const O = "duong-ve", TRONG = '{"dau":[],"ten":{}}';
const nghe = new Set<() => void>();
let nho: string | null = null;
const doc = () => {
  // Tải lại trang hay bấm lùi của trình duyệt thì nhớ tiếp. Gõ địa chỉ hoặc mở từ link ngoài thì bắt đầu lại
  if (nho === null) try {
    const [kieu] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    nho = (kieu?.type !== "navigate" && sessionStorage.getItem(O)) || TRONG;
  } catch { nho = TRONG; }
  return nho;
};
const ghi = (k: Kho) => {
  const s = JSON.stringify(k);
  if (s === doc()) return;
  nho = s;
  try { sessionStorage.setItem(O, s); } catch { /* Trình duyệt chặn lưu thì vẫn nhớ đến khi tải lại trang */ }
  nghe.forEach((f) => f());
};
const theoDoi = (f: () => void) => (nghe.add(f), () => void nghe.delete(f));
function useDay() {
  const duong = usePathname(), tham = useSearchParams().toString();
  return tham ? `${duong}?${tham}` : duong;
}

/** Đặt một lần ở khung app, ghi lại mỗi trang vừa mở. */
export function GhiDuong() {
  const day = useDay();
  useEffect(() => {
    const k: Kho = JSON.parse(doc()), dau = diToi(k.dau, day), con = new Set(dau.map(khoaTrang));
    ghi({ dau, ten: Object.fromEntries(Object.entries(k.ten).filter(([x]) => con.has(x))) });
  }, [day]);
  return null;
}
/** Trang có tên riêng thì ghi tên ấy, để nút quay lại ở trang sau hiện đúng. */
export function TenTrang({ duong, ten }: { duong: string; ten: string }) {
  useEffect(() => {
    const k: Kho = JSON.parse(doc()), dau = k.dau.some((d) => khoaTrang(d) === duong) ? k.dau : diToi(k.dau, duong);
    ghi({ dau, ten: { ...k.ten, [duong]: ten } });
  }, [duong, ten]);
  return null;
}
/** Trang vừa đi qua. Mở thẳng bằng link thì chưa có, dùng trang mặc định. */
export function useVe(ve: string, ten = "") {
  const t = useT(), day = useDay();
  const s = useSyncExternalStore(theoDoi, doc, () => TRONG);
  const k: Kho = JSON.parse(s), truoc = diToi(k.dau, day).at(-2);
  if (!truoc) return { ve, ten };
  const rieng = k.ten[khoaTrang(truoc)], chung = tenTrang(truoc);
  return { ve: truoc, ten: rieng ? tenLoai(t, rieng) : chung ? t(chung) : ten };
}
export function Lui(p: { ve: string; ten: string }) {
  const t = useT(), { ve, ten } = useVe(p.ve, p.ten);
  return (
    <Link href={ve} aria-label={`${t("Quay lại")}: ${ten}`} className="-ml-3 flex h-11 min-w-11 items-center justify-center text-muc max-md:no-underline md:ml-0 md:inline-flex md:justify-start md:gap-1 md:text-[15px] md:font-semibold md:text-nhan">
      <BieuTuong ten="lui" co={20} />
      <span className="hidden md:inline">{ten}</span>
    </Link>
  );
}
/** Nút Hủy: về cùng nơi với nút quay lại. */
export function NutHuy({ href, ...p }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const t = useT();
  return <Link href={useVe(href).ve} className="nut nut-phu" {...p}>{t("Hủy")}</Link>;
}
