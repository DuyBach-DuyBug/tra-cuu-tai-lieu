import type { NextConfig } from "next";

const cauHinh: NextConfig = {
  // PGlite đọc file .wasm và .tar.gz nằm cạnh mã của nó, nên không gộp vào gói
  serverExternalPackages: ["@electric-sql/pglite", "mammoth", "unpdf", "pg", "jszip", "@pdf-lib/fontkit"],
  poweredByHeader: false,
  agentRules: false,
  // Các file app tự đọc khi chạy, phải đi kèm khi đưa lên mạng
  outputFileTracingIncludes: { "/**": ["./sql/**/*", "./du-lieu-mau/files/**/*", "./phong-chu/*.ttf"] },
  outputFileTracingExcludes: { "/**": ["./.du-lieu/**/*", "./kiem-thu/**/*"] },
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  async headers() {
    return [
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
