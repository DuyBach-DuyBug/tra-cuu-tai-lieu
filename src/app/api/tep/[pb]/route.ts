import { voiPhien } from "@/lib/csdl";
import { fileThanhPdf } from "@/lib/doi-sang-pdf";
import { docFile } from "@/lib/kho-file";
import { dungMa, type LoaiFile, type PhamVi } from "@/lib/kieu";
import { docPhien } from "@/lib/phien";

const KIEU: Record<LoaiFile, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};
// Mọi lý do từ chối đều trả đúng một phản hồi, để không ai dò được tài liệu nào có thật
const khongThay = () => new Response("Không tìm thấy tài liệu", { status: 404, headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } });

type F = { ten: string; so: number; file: string; loai: LoaiFile; soan: string | null; mat: boolean };

/** `?tai`: tải file gốc. Không có: bản PDF để trình xem trong app vẽ ra. `?kho`: xem lại tài liệu của mình trong mục Đã xóa. */
export async function GET(yc: Request, { params }: { params: Promise<{ pb: string }> }) {
  const { pb } = await params;
  const h = new URL(yc.url).searchParams;
  const tai = h.has("tai");
  const phien = await docPhien();
  if (!phien || !dungMa(pb)) return khongThay();
  try {
    const f = await voiPhien(phien, async (hoi): Promise<F | null> => {
      if (h.has("kho")) {
        const [k] = await hoi<F>("select k.ten,0 so,m.duong_dan_file file,m.loai_file loai,m.noi_dung_soan soan,false mat from kho_luu_tru() k, mo_kho(k.id) m where k.id=$1", [pb]);
        return k ?? null;
      }
      const [d] = await hoi<F & { tl: string; pv: PhamVi; dung_ma: boolean }>(
        `select d.id tl,d.ten,p.so,p.duong_dan_file file,p.loai_file loai,p.noi_dung_soan soan,d.pham_vi pv,kiem_ma($2,p.id) dung_ma
         from phien_ban p join tai_lieu d on d.id=p.tai_lieu_id where p.id=$1`, [pb, h.get("ma") ?? ""]);
      const mat = d?.pv === "bao_mat";
      if (!d || (mat && (tai || !d.dung_ma))) return null;
      if (tai) {
        await hoi("select ghi_luot_mo($1,$2)", [d.tl, pb]);
        if (d.pv === "gioi_han") await hoi("select ghi_luot_tai($1)", [pb]);
      }
      return { ...d, mat };
    });
    if (!f) return khongThay();
    const goc = await docFile(f.file, f.soan, f.ten);
    const b = tai ? goc : await fileThanhPdf(goc, f.loai, f.ten);
    const dau = new Headers({ "Cache-Control": "private, no-store", "Content-Type": f.mat ? "application/octet-stream" : KIEU[tai ? f.loai : "pdf"] });
    if (tai) dau.set("Content-Disposition", `attachment; filename="tai-lieu.${f.loai}"; filename*=UTF-8''${encodeURIComponent(`${f.ten} - ${f.so}.${f.loai}`)}`);
    // Gửi dần từng khúc, vì máy chủ trên mạng không trả một lần quá 4,5 MB
    let i = 0;
    const dong = new ReadableStream<Uint8Array>({
      pull(c) {
        if (i >= b.length) return c.close();
        c.enqueue(new Uint8Array(b.subarray(i, (i += 256 * 1024))));
      },
    });
    return new Response(dong, { headers: dau });
  } catch (e) {
    console.error(e);
    return khongThay();
  }
}
