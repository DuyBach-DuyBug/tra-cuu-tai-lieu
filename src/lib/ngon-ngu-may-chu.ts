import "server-only";
import { cookies } from "next/headers";
import { type NgonNgu, taoT } from "./ngon-ngu";
import { TIENG_ANH } from "./tieng-anh";

const COOKIE = "ngon_ngu";
export const layNgonNgu = async (): Promise<NgonNgu> => ((await cookies()).get(COOKIE)?.value === "en" ? "en" : "vi");
export const layT = async () => taoT((await layNgonNgu()) === "en" ? TIENG_ANH : null);
export const nhoNgonNgu = async (nn: NgonNgu) => {
  (await cookies()).set(COOKIE, nn, { sameSite: "lax", path: "/", maxAge: 365 * 86_400 });
};
