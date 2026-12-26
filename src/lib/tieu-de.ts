import "server-only";
import type { Metadata } from "next";
import { layT } from "./ngon-ngu-may-chu";

/** Tên trang trên thanh trình duyệt, theo ngôn ngữ đang chọn. */
export const tieuDe = async (ten: string): Promise<Metadata> => ({ title: (await layT())(ten) });
