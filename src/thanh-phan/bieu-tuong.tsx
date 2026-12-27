const NET = {
  tim: "M11 4a7 7 0 100 14 7 7 0 000-14M20 20l-4-4",
  nha: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  phong: "M3 7h7l2 2h9v10H3z",
  chuong: "M6 16V10a6 6 0 0112 0v6l2 2H4zM10 21h4",
  viec: "M4 6h16M4 12h16M4 18h10",
  nguoi: "M12 4a4 4 0 100 8 4 4 0 000-8M4 21c1-5 4-7 8-7s7 2 8 7",
  nhieuNguoi: "M9 5a3.5 3.5 0 100 7 3.5 3.5 0 000-7M2.5 20c.6-4 3-6 6.500-6s5.900 2 6.500 6M16 5.500a3.200 3.200 0 010 6.200M18 14.500c2 .8 3.100 2.600 3.500 5.500",
  dau: "M5 12l5 5 9-10",
  khoa: "M7 11h10a2 2 0 012 2v5a2 2 0 01-2 2H7a2 2 0 01-2-2v-5a2 2 0 012-2zM8 11V8a4 4 0 018 0v3",
  lui: "M15 5l-7 7 7 7",
  toi: "M9 5l7 7-7 7",
  moXuong: "M5 9l7 7 7-7",
  co: "M6 21V4h12l-3 4 3 4H6",
  tai: "M12 4v11M7 11l5 5 5-5M5 20h14",
  len: "M12 19V6M6 12l6-6 6 6",
  xuong: "M12 5v13M6 12l6 6 6-6",
  guiLen: "M12 16V5M7 10l5-5 5 5M5 20h14",
  dong: "M6 6l12 12M18 6L6 18",
  file: "M6 3h8l4 4v14H6zM14 3v4h4",
  canhBao: "M12 4l9 16H3zM12 10v4M12 17.200v.1",
  them: "M12 5v14M5 12h14",
  but: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3",
  thung: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  chia: "M8 11a4 4 0 100 8 4 4 0 000-8M11 12l9-9M16 7l3 3M13 10l2 2",
  diaCau: "M12 3a9 9 0 100 18 9 9 0 000-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  nhanLoai: "M4 4h8l8 8-8 8-8-8zM8.500 8.500v.1",
  gachDau: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  danhSo: "M10 6h10M10 12h10M10 18h10M4 4.500L5.500 4v4M4 11h2.500L4 14.500h2.500M4 17h2.500L5 19l1.500 1.500L4 21",
  canTrai: "M4 6h16M4 12h10M4 18h14",
  canGiua: "M4 6h16M7 12h10M5 18h14",
  lienKet: "M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1",
  bang: "M5 5h14v14H5zM5 10h14M5 14.500h14M12 5v14",
  anh: "M4 5h16v14H4zM9 8.500a1.500 1.500 0 100 3 1.500 1.500 0 000-3M5 18l5-5 3 3 3-3 4 4",
  mat: "M2 12c2.500-4.500 6-7 10-7s7.500 2.500 10 7c-2.500 4.500-6 7-10 7s-7.500-2.500-10-7zM12 9a3 3 0 100 6 3 3 0 000-6",
  dongHo: "M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5l3 2",
  theoDoi: "M4 6l1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M12 6h8M12 12h8M12 18h8",
  gui: "M21 3L10 14M21 3l-7 18-4-7-7-4z",
  hoanTac: "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3",
  lamLai: "M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3",
} as const;
export type TenBieuTuong = keyof typeof NET;

export function BieuTuong({ ten, co = 20 }: { ten: TenBieuTuong; co?: number }) {
  return (
    <svg aria-hidden="true" width={co} height={co} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d={NET[ten]} />
    </svg>
  );
}
