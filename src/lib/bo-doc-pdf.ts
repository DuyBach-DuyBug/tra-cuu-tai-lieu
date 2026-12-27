const V = `?v=${process.env.PHIEN_BAN_PDF}`;
const BO_DOC = `/pdf/pdf.min.mjs${V}`, XU_LY = `/pdf/pdf.worker.min.mjs${V}`;

let dang: Promise<typeof import("pdfjs-dist")> | undefined;
/** Bộ đọc PDF nằm trong chính app, không tải từ nơi khác. */
export function layBoDoc() {
  dang ??= import(/* webpackIgnore: true */ /* turbopackIgnore: true */ BO_DOC).then(
    (m: typeof import("pdfjs-dist")) => {
      m.GlobalWorkerOptions.workerSrc = XU_LY;
      return m;
    },
    (e) => {
      dang = undefined;
      throw e;
    },
  );
  return dang;
}

let daNap = false;
/** Tải sẵn bộ đọc vào bộ nhớ của trình duyệt lúc máy rảnh, để lần đầu mở tài liệu không phải chờ. */
export function napSanBoDoc() {
  if (daNap || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  daNap = true;
  for (const f of [BO_DOC, XU_LY]) void fetch(f, { priority: "low" }).then((r) => r.blob()).catch(() => {});
}
