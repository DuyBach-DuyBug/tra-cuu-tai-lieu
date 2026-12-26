"use client";
import { useT } from "@/thanh-phan/ngon-ngu";

export default function CoLoi({ reset }: { error: Error; reset: () => void }) {
  const t = useT();
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4 p-5 text-center">
      <h1>{t("App chưa mở được trang này")}</h1>
      <p>{t("Kiểm tra mạng rồi thử lại. Nếu vẫn lỗi, hãy báo quản trị viên.")}</p>
      <button type="button" className="nut nut-chinh" onClick={reset}>{t("Thử lại")}</button>
    </main>
  );
}
