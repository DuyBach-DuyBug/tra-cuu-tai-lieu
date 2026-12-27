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
/** Các trang từ tab của menu đến trang đang mở. */
function useDau() {
  const day = useDay(), k: Kho = JSON.parse(useSyncExternalStore(theoDoi, doc, () => TRONG));
  return { dau: diToi(k.dau, day), ten: k.ten };
}
/** Tab của menu mà người dùng đã đi từ đó vào. */
export const useTab = () => useDau().dau[0].split("?")[0];
function useTruoc() {
  const t = useT(), k = useDau();
  return k.dau.slice(0, -1).map((ve) => {
    const rieng = k.ten[khoaTrang(ve)];
    return { ve, ten: rieng ? tenLoai(t, rieng) : t(tenTrang(ve) ?? "Quay lại") };
  });
}
/** Trang vừa đi qua. */
export const useVe = () => useTruoc().at(-1)?.ve ?? "/";
/** Máy tính: đường dẫn từ tab của menu đến trang đang mở. Điện thoại: mũi tên về trang ngay trước. */
export function DuongDan({ ten }: { ten: string }) {
  const t = useT(), truoc = useTruoc(), cuoi = truoc.at(-1);
  if (!cuoi) return null;
  return (
    <>
      <Link href={cuoi.ve} aria-label={`${t("Quay lại")}: ${cuoi.ten}`} className="-ml-3 flex size-11 items-center justify-center text-muc no-underline md:hidden"><BieuTuong ten="lui" co={20} /></Link>
      <nav aria-label={t("Đường dẫn")} className="max-md:hidden">
        <ol className="flex flex-wrap items-center gap-x-1.5 text-[15px]">
          {truoc.map((x) => <li key={x.ve} className="flex items-center gap-1.5"><Link href={x.ve} className="flex min-h-11 items-center font-semibold">{x.ten}</Link><span className="text-phu"><BieuTuong ten="toi" co={14} /></span></li>)}
          <li aria-current="page" className="text-phu">{ten}</li>
        </ol>
      </nav>
    </>
  );
}
/** Nút Hủy: về trang vừa đi qua. */
export function NutHuy(p: Omit<ComponentProps<typeof Link>, "href">) {
  const t = useT();
  return <Link href={useVe()} className="nut nut-phu" {...p}>{t("Hủy")}</Link>;
}
