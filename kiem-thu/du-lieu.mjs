// Chạy các file kiểm thử database, mỗi lúc vài file để không hết bộ nhớ, chỉ in những phép thử hỏng và tổng số.
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const thuMuc = new URL("./du-lieu/", import.meta.url);
const files = readdirSync(thuMuc).filter((f) => /^\d+\.mjs$/.test(f));
const chay = (f) => new Promise((xong) => {
  let ra = "";
  const p = spawn(process.execPath, [fileURLToPath(new URL(f, thuMuc))]);
  p.stdout.on("data", (d) => (ra += d));
  p.stderr.on("data", (d) => (ra += d));
  p.on("close", (ma) => xong({ f, ma, ra }));
});
const kq = [], cho = [...files];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (cho.length) kq.push(await chay(cho.shift()));
}));
let dat = 0, hong = 0;
for (const { f, ma, ra } of kq) {
  dat += ra.match(/^ĐẠT/gm)?.length ?? 0;
  const h = ra.split("\n").filter((d) => d.startsWith("HỎNG"));
  hong += h.length;
  h.forEach((d) => console.log(f, d));
  if (ma !== 0 && !h.length) hong++, console.log(f, "dừng giữa chừng:\n", ra.slice(-1500));
}
console.log(`Database: ${dat} đạt, ${hong} hỏng`);
process.exit(hong ? 1 : 0);
