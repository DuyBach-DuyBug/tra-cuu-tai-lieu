import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { layNgonNgu, layT } from "@/lib/ngon-ngu-may-chu";
import { KhungNgonNgu } from "@/thanh-phan/ngon-ngu";
import { ThanhCho } from "@/thanh-phan/thanh-cho";

export async function generateMetadata(): Promise<Metadata> {
  const t = await layT();
  return {
    title: { default: t("Tài liệu nội bộ"), template: `%s · ${t("Tài liệu nội bộ")}` },
    description: t("Tìm đúng bản đang dùng."),
    robots: { index: false, follow: false },
    appleWebApp: { capable: true, title: t("Tài liệu"), statusBarStyle: "default" },
    icons: { icon: "/bieu-tuong-192.png", apple: "/bieu-tuong-180.png" },
  };
}
export const viewport: Viewport = { themeColor: "#0e3b31", width: "device-width", initialScale: 1 };

export default async function KhungGoc({ children }: { children: React.ReactNode }) {
  const nn = await layNgonNgu();
  return (
    <html lang={nn}>
      <body><KhungNgonNgu nn={nn}><Suspense><ThanhCho /></Suspense>{children}</KhungNgonNgu></body>
    </html>
  );
}
