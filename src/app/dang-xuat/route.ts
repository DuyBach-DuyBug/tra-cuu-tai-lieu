import { voiPhien } from "@/lib/csdl";
import { docPhien, xoaCookie } from "@/lib/phien";

export async function POST(yc: Request) {
  const nguon = yc.headers.get("origin");
  if (nguon && nguon !== "null" && (!URL.canParse(nguon) || new URL(nguon).host !== yc.headers.get("host"))) return new Response(null, { status: 403 });
  const phien = await docPhien();
  if (phien) await voiPhien(phien, (hoi) => hoi("select dong_phien()"));
  await xoaCookie();
  // Đường dẫn tương đối để đúng cả khi mở bằng địa chỉ trong mạng nội bộ
  return new Response(null, { status: 303, headers: { Location: "/dang-nhap", "Clear-Site-Data": '"cache"' } });
}
