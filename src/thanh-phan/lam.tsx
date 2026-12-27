"use client";
import { unstable_rethrow } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import type { KetQua } from "@/lib/kieu";
import { BieuTuong } from "./bieu-tuong";
import { useT } from "./ngon-ngu";
import { useCho } from "./thanh-cho";

/** Gọi một thao tác ở máy chủ. Mất mạng thì trả về một câu lỗi, không làm mất những gì đang viết trên trang. */
export function useLam() {
  const t = useT();
  const [dang, batDau] = useTransition();
  useCho(dang);
  const goi = useCallback(async <X,>(viec: () => Promise<KetQua<X>>): Promise<KetQua<X>> => {
    try {
      return await viec();
    } catch (e) {
      unstable_rethrow(e);
      return { ok: false, ma: "MANG", loi: t("Chưa gửi được. Những gì bạn nhập vẫn còn trên trang. Kiểm tra mạng rồi thử lại.") };
    }
  }, [t]);
  const lam = useCallback(<X,>(viec: () => Promise<KetQua<X>>, xong: (kq: KetQua<X>) => void) => batDau(async () => {
    const kq = await goi(viec);
    batDau(() => xong(kq));
  }), [goi]);
  return { dang, lam, goi };
}

const SU_KIEN = "bao-xong";
/** Câu báo làm xong ở cuối màn hình, hiện 5 giây. Còn nguyên khi chuyển sang trang khác trong app. */
export const baoXong = (cau: string) => dispatchEvent(new CustomEvent(SU_KIEN, { detail: cau }));
export function BaoXong() {
  const [cau, dat] = useState("");
  useEffect(() => {
    let hen: ReturnType<typeof setTimeout>;
    const nhan = (e: Event) => {
      clearTimeout(hen);
      dat((e as CustomEvent<string>).detail);
      hen = setTimeout(() => dat(""), 5000);
    };
    addEventListener(SU_KIEN, nhan);
    return () => (clearTimeout(hen), removeEventListener(SU_KIEN, nhan));
  }, []);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-[calc(92px+var(--day))] z-50 flex justify-center md:bottom-8">
      {cau && <p key={cau} className="hien flex items-center gap-2 rounded-[10px] bg-muc px-5 py-3.5 font-semibold text-white shadow-lg"><BieuTuong ten="dau" />{cau}</p>}
    </div>
  );
}
