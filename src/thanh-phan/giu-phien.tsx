"use client";
import { useEffect } from "react";

/** Không để nội dung nằm lại trên màn hình khi bấm quay lại sau lúc đăng xuất. */
export function GiuPhien() {
  useEffect(() => {
    const khiHien = (e: PageTransitionEvent) => e.persisted && location.reload();
    addEventListener("pageshow", khiHien);
    return () => removeEventListener("pageshow", khiHien);
  }, []);
  return null;
}
