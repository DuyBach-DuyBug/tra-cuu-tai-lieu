// Chép bộ đọc PDF vào public/pdf để trình duyệt tải từ chính app, không gọi ra ngoài.
import { cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const goc = join(dirname(fileURLToPath(import.meta.url)), "..");
const nguon = join(goc, "node_modules", "pdfjs-dist");
const dich = join(goc, "public", "pdf");

mkdirSync(dich, { recursive: true });
for (const f of ["pdf.min.mjs", "pdf.worker.min.mjs"]) cpSync(join(nguon, "legacy", "build", f), join(dich, f));
for (const thuMuc of ["cmaps", "standard_fonts", "wasm"]) cpSync(join(nguon, thuMuc), join(dich, thuMuc), { recursive: true });
