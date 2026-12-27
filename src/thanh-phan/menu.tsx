"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { BieuTuong, type TenBieuTuong } from "./bieu-tuong";
import { useT } from "./ngon-ngu";

export type Tab = { ten: string; ve: string; bt: TenBieuTuong; so?: number };
/** Trang con không có tab riêng thì sáng tab mà người dùng đã đi từ đó vào. */
const TU: Record<string, string> = { phong: "/phong", "thong-bao": "/thong-bao", viec: "/viec" };

/** Tải sẵn cả năm trang để bấm là hiện ngay. Một danh sách tab dùng chung: cột bên trái trên máy tính, thanh dưới trên điện thoại. */
export function Menu({ tab, doc }: { tab: Tab[]; doc?: boolean }) {
  const t = useT();
  const [, goc, , con] = usePathname().split("/");
  const tu = useSearchParams().get("tu") ?? "";
  const dang = goc === "kho" ? "/viec" : goc === "tai-lieu" ? (con ? "/viec" : (TU[tu] ?? "/")) : goc === "tim" || goc === "tat-ca" ? "/" : `/${goc}`;
  return (
    <nav aria-label={t("Menu chính")} className={doc ? "grid gap-1" : "grid h-[72px] grid-cols-5"}>
      {tab.map((m) => {
        const chon = m.ve === dang;
        const kieu = doc
          ? `flex min-h-12 items-center gap-3 rounded-[10px] px-4 text-[16px] ${chon ? "bg-nen font-bold text-muc hover:text-muc" : "font-medium text-white hover:bg-white/10 hover:text-white"}`
          : `flex flex-col items-center justify-center gap-1 border-t-4 px-0.5 text-center text-[12px] leading-tight ${chon ? "border-nhan font-semibold text-nhan" : "border-transparent font-medium text-phu"}`;
        return (
          <Link key={m.ve} href={m.ve} prefetch aria-current={chon ? "page" : undefined} className={`no-underline ${kieu}`}>
            <span className="relative">
              <BieuTuong ten={m.bt} co={22} />
              {!!m.so && !doc && <SoMoi so={m.so} nhan={t("mới")} className="absolute -top-2.5 left-3" />}
            </span>
            {m.ten}
            {!!m.so && doc && <SoMoi so={m.so} nhan={t("mới")} className="ml-auto" />}
          </Link>
        );
      })}
    </nav>
  );
}
const SoMoi = ({ so, nhan, className }: { so: number; nhan: string; className: string }) => (
  <span className={`${className} inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-do px-1.5 text-[12px] font-bold text-white`}>
    {so > 99 ? "99+" : so}<span className="sr-only"> {nhan}</span>
  </span>
);
