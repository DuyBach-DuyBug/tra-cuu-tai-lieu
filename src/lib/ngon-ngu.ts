export type NgonNgu = "vi" | "en";
export type TuDien = Record<string, string>;
/** Dịch một câu tiếng Việt của giao diện. {ten} trong câu được thay bằng giá trị cùng tên. Câu chưa có bản dịch thì giữ tiếng Việt. */
export type T = (cau: string, v?: Record<string, string | number>) => string;
/** Có `tuDien` thì ra tiếng Anh. Trình duyệt chỉ tải từ điển khi người dùng chọn tiếng Anh, nên file này không tự nạp nó. */
export const taoT = (tuDien: TuDien | null): T => (cau, v) => {
  // Một chữ tiếng Việt có hai nghĩa thì ghi thêm sau dấu |, ví dụ "Phòng|một" là Department còn "Phòng" là Departments
  const viet = cau.split("|")[0];
  const c = tuDien?.[cau] ?? viet;
  if (!v) return c;
  const s = c.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));
  return tuDien ? s.replace(/(?<![\d.,/])1 (document|member|row|page|result|request|alert|minute|second|department|opening)s\b/g, "1 $1").replace(/(?<![\d.,/])1 (more |other )?people\b/g, "1 $1person") : s;
};
const LOAI = ["Quy trình", "Chính sách", "Biểu mẫu", "Hướng dẫn"];
/** Bốn loại có sẵn thì dịch, loại do người dùng thêm thì giữ nguyên. */
export const tenLoai = (t: T, ten: string) => (LOAI.includes(ten) ? t(ten) : ten);
