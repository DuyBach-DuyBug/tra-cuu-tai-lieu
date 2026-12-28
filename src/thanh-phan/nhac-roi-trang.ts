"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useT } from "./ngon-ngu";

/** Nhắc người dùng khi rời một form còn thay đổi chưa lưu. `doi`: đang có thay đổi. */
export function useNhacRoiTrang(doi: boolean) {
  const t = useT();
  const duong = useRouter();
  const daRoi = useRef(false);

  // Nhắc trước khi đóng trang, hoặc bấm sang trang khác trong app, lúc còn thay đổi chưa lưu
  // Nút quay lại của trình duyệt rời trang trước khi app kịp hỏi, nên khi bắt đầu có thay đổi thì thêm một bước đệm cùng địa chỉ
  const dem = useRef(false);
  const coDoi = useRef(doi);
  const diaChi = useRef("");   // địa chỉ đang mở, có thể vừa thêm mã bản nháp
  useEffect(() => {
    coDoi.current = doi;
    if (doi && !dem.current && !daRoi.current) {
      diaChi.current = location.href;
      history.pushState(history.state, "", diaChi.current);
      dem.current = true;
    }
  }, [doi]);
  useEffect(() => {
    const lui = () => {
      if (!dem.current || daRoi.current || location.hash) return;
      if (coDoi.current && !confirm(t("Bạn có thay đổi chưa lưu. Rời trang này?"))) return history.pushState(history.state, "", diaChi.current);
      dem.current = false;
      daRoi.current = true;
      history.back();
    };
    addEventListener("popstate", lui);
    return () => removeEventListener("popstate", lui);
  }, [t]);
  useEffect(() => {
    if (!doi) return;
    const chan = (e: BeforeUnloadEvent) => !daRoi.current && e.preventDefault();
    const bam = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!a || a.target === "_blank" || a.closest("[contenteditable]") || a.hash || e.ctrlKey || e.metaKey || e.shiftKey || daRoi.current) return;
      if (!confirm(t("Bạn có thay đổi chưa lưu. Rời trang này?"))) return e.preventDefault(), e.stopPropagation();
      daRoi.current = true;
      if (a.origin !== location.origin || a.hasAttribute("download") || /^\/(api|dang-xuat)/.test(a.pathname)) return;
      e.preventDefault();
      e.stopPropagation();
      duong.replace(a.pathname + a.search);   // thay bước đệm, để nút quay lại không về form hai lần
    };
    addEventListener("beforeunload", chan);
    addEventListener("click", bam, true);
    return () => (removeEventListener("beforeunload", chan), removeEventListener("click", bam, true));
  }, [doi, t, duong]);

  return {
    /** Từ đây rời trang không hỏi nữa. */
    thoi: () => void (daRoi.current = true),
    /** Sang trang khác sau khi lưu xong. Có bước đệm thì thay bước đó, để nút quay lại không về form hai lần. */
    sang: (ve: string) => (dem.current ? duong.replace(ve) : duong.push(ve)),
    /** Đổi địa chỉ đang hiện mà không mở trang khác. */
    doiDiaChi: (ve: string) => {
      history.replaceState(null, "", ve);
      diaChi.current = location.href;
    },
  };
}
