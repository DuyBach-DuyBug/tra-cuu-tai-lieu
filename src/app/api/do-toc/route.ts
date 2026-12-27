import { voiPhien } from "@/lib/csdl";
import { docPhien } from "@/lib/phien";

/** Đo khoảng cách từ máy chủ tới database. Chỉ người đã đăng nhập gọi được, chỉ trả tên vùng và số đo. */
export async function GET() {
  const phien = await docPhien();
  if (!phien) return new Response(null, { status: 404 });
  const dau = performance.now();
  const kq = await voiPhien(phien, async (hoi) => {
    const mo = performance.now() - dau;
    if (!(await hoi<{ u: string | null }>("select toi() u"))[0].u) return null;
    const lan: number[] = [];
    for (let i = 0; i < 6; i++) {
      const t = performance.now();
      await hoi("select 1");
      lan.push(Math.round((performance.now() - t) * 10) / 10);
    }
    return { mo: Math.round(mo), lan };
  });
  if (!kq) return new Response(null, { status: 404 });
  const noi = Object.entries(process.env).filter(([k]) => /(POSTGRES|DATABASE)_URL$/.test(k)).map(([, v]) => v?.match(/\b(?:ap|us|eu|sa|ca|me|af)-[a-z]+-\d\b/)?.[0]).find(Boolean) ?? null;
  return Response.json({ hamChayO: process.env.VERCEL_REGION ?? null, databaseO: noi, ...kq, daChay: Math.round(process.uptime()) }, { headers: { "Cache-Control": "no-store" } });
}
