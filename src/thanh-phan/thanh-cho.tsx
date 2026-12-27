"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { batDauCho, coCho, daToiTrang, nhoVuaBam, theoDoiCho } from "@/lib/cho";
import { baoXong } from "./lam";
import { useT } from "./ngon-ngu";

/** Thanh chạy ở đầu màn hình khi app đang làm việc người dùng vừa bấm. */
export function ThanhCho() {
  const t = useT();
  const duong = usePathname(), tim = useSearchParams().toString();
  const cho = useSyncExternalStore(theoDoiCho, coCho, () => false);
  const [lau, datLau] = useState(false);
  useEffect(() => daToiTrang(duong, tim), [duong, tim]);
  useEffect(() => {
    if (!cho) return;
    // Trình đọc màn hình chỉ đọc khi phải chờ hơi lâu, để không đọc sau mỗi lần bấm
    const hen = setTimeout(() => datLau(true), 800);
    return () => (clearTimeout(hen), datLau(false));
  }, [cho]);
  useEffect(() => {
    const bam = (e: Event) => {
      const o = e.target instanceof Element ? e.target : null;
      nhoVuaBam(o?.closest(e.type === "change" ? "select" : "a, button") ?? null);
      // Trình duyệt không cho biết lúc nào tải file xong, nên báo là đã nhận rồi để trình duyệt lo tiếp
      if (e.type === "click" && o?.closest('a[href^="/api/tep/"]')) {
        baoXong(t("Đang tải file về máy"));
        setTimeout(batDauCho(), 2000);
      }
    };
    // Form gửi theo cách thường của trình duyệt, như Đăng xuất. Trang sẽ được tải lại nên không cần báo xong
    const gui = (e: SubmitEvent) => {
      if (!e.defaultPrevented && (e.target as HTMLFormElement).method === "post") batDauCho();
    };
    document.addEventListener("click", bam, true);
    document.addEventListener("change", bam, true);
    window.addEventListener("submit", gui);
    return () => {
      document.removeEventListener("click", bam, true);
      document.removeEventListener("change", bam, true);
      window.removeEventListener("submit", gui);
    };
  }, [t]);
  return (
    <>
      <div aria-hidden="true" data-chay={cho || undefined} className="thanh-cho print:hidden" />
      <span role="status" className="sr-only">{lau && t("Đang tải")}</span>
    </>
  );
}

/** Nối một việc đang chạy của trang vào thanh chờ. */
export function useCho(dang: boolean) {
  useEffect(() => (dang ? batDauCho() : undefined), [dang]);
}

export const VongQuay = ({ className = "" }: { className?: string }) => <span aria-hidden="true" className={`vong-quay ${className}`} />;
