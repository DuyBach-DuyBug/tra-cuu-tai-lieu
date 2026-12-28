import Link from "@/thanh-phan/lien-ket";
import type { T } from "@/lib/ngon-ngu";

/** Hàng số trang dưới mọi danh sách. `ve`: mỗi trang là một địa chỉ. `chon`: đổi trang ngay tại chỗ. */
export function SoTrang({ trang, so, ve, chon, t }: { trang: number; so: number; ve?: (n: number) => string; chon?: (n: number) => void; t: T }) {
  if (so <= 1) return null;
  const nut = (n: number, chu: React.ReactNode, nhan?: string) => {
    const dang = n === trang && !!nhan, kieu = `nut min-w-12 px-4 max-md:min-w-11 max-md:px-2.5 ${dang ? "nut-chinh" : "nut-phu"}`, chung = { "aria-label": nhan, "aria-current": dang ? ("page" as const) : undefined, className: kieu };
    if (n < 1 || n > so) return <span aria-disabled="true" className="nut nut-phu min-w-12 px-4 text-phu opacity-60 max-md:min-w-11 max-md:px-2.5">{chu}</span>;
    return ve ? <Link href={ve(n)} {...chung}>{chu}</Link> : <button type="button" onClick={() => chon?.(n)} {...chung}>{chu}</button>;
  };
  const hien = Array.from({ length: so }, (_, i) => i + 1).filter((i) => i === 1 || i === so || Math.abs(i - trang) <= 1);
  return (
    <nav aria-label={t("Phân trang")} className="flex flex-wrap items-center justify-center gap-2 max-md:gap-1.5">
      {nut(trang - 1, t("Trước"))}
      {hien.map((i, k) => (
        <span key={i} className="flex items-center gap-2 max-md:gap-1.5">
          {k > 0 && i - hien[k - 1] > 1 && <span aria-hidden="true" className="text-phu">…</span>}
          {nut(i, i, t("Trang {n}", { n: i }))}
        </span>
      ))}
      {nut(trang + 1, t("Sau"))}
    </nav>
  );
}
