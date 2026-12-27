"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { danhDauDaXem } from "@/lib/thao-tac";

/** Mở trang này là đã xem các tin để biết. Làm mới để số đỏ đổi ngay và các trang đã tải sẵn không giữ số cũ. */
export function DaXem() {
  const duong = useRouter();
  useEffect(() => void danhDauDaXem().then(() => duong.refresh(), () => {}), [duong]);
  return null;
}
