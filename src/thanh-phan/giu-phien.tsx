"use client";
import { useEffect } from "react";
import { napSanBoDoc } from "@/lib/bo-doc-pdf";

/** Không để nội dung nằm lại trên màn hình khi bấm quay lại sau lúc đăng xuất. */
export function GiuPhien() {
  useEffect(() => {
    const khiHien = (e: PageTransitionEvent) => e.persisted && location.reload();
    addEventListener("pageshow", khiHien);
    return () => removeEventListener("pageshow", khiHien);
  }, []);
  useEffect(() => {
    const hen = setTimeout(napSanBoDoc, 3000);
    return () => clearTimeout(hen);
  }, []);
  return null;
}
