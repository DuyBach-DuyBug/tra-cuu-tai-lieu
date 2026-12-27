"use client";
import Link from "next/link";
import { type ComponentProps, useState } from "react";

/**
 * Link giữa các trang trong app. Trang đích được tải ngay khi ngón tay chạm xuống hoặc chuột lướt tới, trước lúc bấm xong.
 * Không tải trước mọi link đang thấy trên màn hình: một danh sách tài liệu sẽ gọi máy chủ vài chục lần và làm chậm chính lần bấm thật.
 */
export default function LienKet(p: ComponentProps<typeof Link>) {
  const [sapBam, dat] = useState(false);
  const chuanBi = () => dat(true);
  return <Link prefetch={sapBam} onTouchStart={chuanBi} onMouseEnter={chuanBi} onFocus={chuanBi} {...p} />;
}
