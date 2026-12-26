import { layT } from "@/lib/ngon-ngu-may-chu";

export default async function DangTai() {
  const t = await layT();
  return (
    <div role="status" className="xuong-song grid gap-5 pt-2">
      <span className="sr-only">{t("Đang tải")}</span>
      <div className="h-10 w-2/3 max-w-[420px] rounded-lg bg-vien" />
      <div className="h-12 rounded-[10px] bg-vien" />
      <div className="luoi">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-[112px] rounded-[10px] bg-vien" />)}</div>
    </div>
  );
}
