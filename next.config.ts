import type { NextConfig } from "next";
import boDocPdf from "pdfjs-dist/package.json";

const cauHinh: NextConfig = {
  // PGlite đọc file .wasm và .tar.gz nằm cạnh mã của nó, nên không gộp vào gói
  serverExternalPackages: ["@electric-sql/pglite", "mammoth", "unpdf", "pg", "jszip", "@pdf-lib/fontkit"],
  env: { PHIEN_BAN_PDF: boDocPdf.version },
  poweredByHeader: false,
  agentRules: false,
  // Các file app tự đọc khi chạy, phải đi kèm khi đưa lên mạng
  outputFileTracingIncludes: { "/**": ["./sql/**/*", "./du-lieu-mau/files/**/*", "./phong-chu/*.ttf"] },
  outputFileTracingExcludes: { "/**": ["./.du-lieu/**/*", "./kiem-thu/**/*"] },
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
    // Trang vừa xem hoặc đã tải sẵn được giữ trong bộ nhớ của trình duyệt chừng này giây. Lưu, đăng hay xóa bất cứ gì thì bỏ hết và lấy lại.
    staleTimes: { dynamic: 60, static: 120 },
  },
  async headers() {
    return [
      // Bộ đọc PDF nặng 0,6 MB, chỉ đổi khi nâng phiên bản và khi đó địa chỉ cũng đổi (?v=)
      { source: "/pdf/:tep*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/bieu-tuong-:co.png", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
    ];
  },
};

export default cauHinh;
