import "server-only";
import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

const bam = (mk: string, muoi: Buffer) =>
  new Promise<Buffer>((ok, loi) => scrypt(mk.normalize("NFC"), muoi, 32, (e, k) => (e ? loi(e) : ok(k))));

export async function bamMatKhau(mk: string) {
  const muoi = randomBytes(16);
  return `${muoi.toString("hex")}:${(await bam(mk, muoi)).toString("hex")}`;
}

const GIA = `${"0".repeat(32)}:${"0".repeat(64)}`;
/** Khi không có tài khoản vẫn tính băm như thường, để thời gian trả lời không cho biết tên nào có thật. */
export async function dungMatKhau(mk: string, daLuu: string | null | undefined) {
  const [muoi, k] = (daLuu || GIA).split(":");
  return timingSafeEqual(await bam(mk, Buffer.from(muoi, "hex")), Buffer.from(k, "hex")) && !!daLuu;
}

export function matKhauTam() {
  const c = "abcdefghjkmnpqrstuvwxyz23456789";
  const khuc = () => Array.from({ length: 4 }, () => c[randomInt(c.length)]).join("");
  return `${khuc()}-${khuc()}-${khuc()}`;
}
