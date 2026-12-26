import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tài liệu nội bộ",
    short_name: "Tài liệu",
    description: "Tra cứu tài liệu của tổ chức, luôn đúng bản đang hiệu lực.",
    lang: "vi",
    start_url: "/",
    display: "standalone",
    background_color: "#f2f6f4",
    theme_color: "#0e3b31",
    icons: [
      { src: "/bieu-tuong-192.png", sizes: "192x192", type: "image/png" },
      { src: "/bieu-tuong-512.png", sizes: "512x512", type: "image/png" },
      { src: "/bieu-tuong-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
