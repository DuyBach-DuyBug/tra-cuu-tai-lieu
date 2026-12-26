"use client";
import { useEffect } from "react";
import { danhDauDaXem } from "@/lib/thao-tac";

/** Mở trang này là đã xem các tin để biết. Số đỏ đổi ở lần chuyển trang tiếp theo. */
export function DaXem() {
  useEffect(() => void danhDauDaXem().catch(() => {}), []);
  return null;
}
