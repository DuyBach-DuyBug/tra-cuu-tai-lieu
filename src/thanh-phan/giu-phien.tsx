"use client";
import { useEffect } from "react";
import { napSanBoDoc } from "@/lib/bo-doc-pdf";
import { boCuaNguoiKhac } from "@/lib/viet-do";

/** Không để nội dung nằm lại trên màn hình khi bấm quay lại sau lúc đăng xuất. */
export function GiuPhien({ toi }: { toi?: string }) {
  useEffect(() => void (toi && boCuaNguoiKhac(toi)), [toi]);
  useEffect(() => {
    const khiHien = (e: PageTransitionEvent) => e.persisted && location.reload();
    addEventListener("pageshow", khiHien);
    return () => removeEventListener("pageshow", khiHien);
  }, []);
  // Bấm ra ngoài hoặc bấm Esc thì đóng lời giải thích đang mở
  useEffect(() => {
    const dong = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      document.querySelectorAll<HTMLDetailsElement>("details.giai-thich[open]").forEach((d) => (e instanceof KeyboardEvent || !d.contains(e.target as Node)) && (d.open = false));
    };
    addEventListener("click", dong);
    addEventListener("keydown", dong);
    return () => (removeEventListener("click", dong), removeEventListener("keydown", dong));
  }, []);
  useEffect(() => {
    const hen = setTimeout(napSanBoDoc, 3000);
    return () => clearTimeout(hen);
  }, []);
  return null;
}
