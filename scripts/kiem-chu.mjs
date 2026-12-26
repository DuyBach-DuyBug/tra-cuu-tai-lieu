// Kiểm tra mọi câu tiếng Việt của giao diện đều có bản tiếng Anh, và các chỗ thay {tên} khớp nhau.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const goc = new URL("../src", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const BO_QUA = ["du-lieu-mau.ts", "tieng-anh.ts", "tu-dong-nghia.ts"];
const VIET = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
/** Chữ tiếng Việt cố ý không dịch: chỉ người làm app đọc, hoặc là tên ngôn ngữ. */
const GIU = new Set(["Tiếng Việt", "đ", "Đ"]);
const files = readdirSync(goc, { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f) && !BO_QUA.some((b) => f.endsWith(b)));
const cau = new Map([["Chung", "kieu.ts"], ["Cam", "kieu.ts"]]);
for (const f of files) {
  const ma = readFileSync(join(goc, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[\s;{}),])\/\/.*$/gm, "$1");
  for (const m of ma.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)) {
    const truoc = ma.slice(Math.max(0, m.index - 12), m.index);
    if (VIET.test(m[1]) || /(\bt|tieuDe)\($/.test(truoc)) cau.set(JSON.parse(`"${m[1]}"`), f);
  }
  // Chữ viết thẳng trong thẻ, quên gọi t(...)
  for (const m of ma.matchAll(/>([^<>{}"`=;]+)</g)) if (VIET.test(m[1])) cau.set(m[1].trim(), `${f} (viết thẳng, chưa gọi t)`);
}
const bo = Object.fromEntries([...readFileSync(join(goc, "lib/tieng-anh.ts"), "utf8").matchAll(/^\s*("(?:[^"\\]|\\.)*"):\s*("(?:[^"\\]|\\.)*"),?$/gm)].map((m) => [JSON.parse(m[1]), JSON.parse(m[2])]));
const cho = (s) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();
const thieu = [...cau].filter(([c]) => !GIU.has(c) && !(c in bo));
const lech = Object.entries(bo).filter(([v, e]) => cho(v) !== cho(e));
const thua = Object.keys(bo).filter((c) => !cau.has(c));
if (process.argv.includes("--liet-ke")) console.log(thieu.map(([c]) => c).join("\n"));
else {
  for (const [c, f] of thieu) console.log(`Thiếu bản dịch: ${c}   [${f}]`);
  for (const [v, e] of lech) console.log(`Lệch chỗ thay: ${v} -> ${e}`);
  for (const c of thua) console.log(`Không còn dùng: ${c}`);
  console.log(`${cau.size} câu, thiếu ${thieu.length}, lệch ${lech.length}, thừa ${thua.length}`);
}
process.exitCode = thieu.length || lech.length ? 1 : 0;
