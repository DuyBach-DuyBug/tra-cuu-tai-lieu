import "server-only";

/** Cỡ lớn nhất sau khi bung ra. */
const TONG_TOI_DA = 100 * 1024 * 1024;
/** Số thẻ và thuộc tính XML nhiều nhất. Bộ nhớ dùng để đọc phụ thuộc số thẻ chứ không phải số MB. Bộ đọc Word dựng cả cây thẻ nên giới hạn chặt hơn Excel. */
const THE_TOI_DA = { docx: 1_000_000, xlsx: 6_000_000 };
const MO_THE = "<".charCodeAt(0), GAN = "=".charCodeAt(0);

/**
 * Mở file Word, Excel (thật ra là gói nén) sau khi đo cỡ thật lúc bung ra. File cố ý nén quá mức chỉ nặng vài trăm KB nhưng bung ra hàng trăm MB, làm máy chủ hết bộ nhớ và tắt.
 * Đếm từng khúc rồi bỏ đi, không tin cỡ và tên ghi trong file vì người gửi tự ghi được.
 */
export async function moGoi(b: Buffer, loai: keyof typeof THE_TOI_DA) {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(b);
  let tong = 0, the = 0;
  for (const f of Object.values(zip.files)) {
    if (f.dir) continue;
    await new Promise<void>((xong, hong) => {
      const luong = f.nodeStream();
      luong.on("data", (k: Buffer) => {
        tong += k.length;
        // Duyệt theo số thứ tự: nhanh hơn for...of nhiều lần với file hàng chục MB
        for (let i = 0; i < k.length; i++) if (k[i] === MO_THE || k[i] === GAN) the++;
        if (tong <= TONG_TOI_DA && the <= THE_TOI_DA[loai]) return;
        luong.pause();
        hong(new Error("FILE_HONG"));
      });
      luong.on("end", xong);
      luong.on("error", hong);
    });
  }
  return zip;
}
