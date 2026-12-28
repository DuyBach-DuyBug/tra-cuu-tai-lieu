// Bấm thử app thật bằng trình duyệt, đủ các việc chính của từng vai trò.
// Cần chạy `npm run build` trước. Máy chưa có Chrome ở chỗ thường gặp thì đặt CHROMIUM là đường dẫn tới trình duyệt.
// App chạy với dữ liệu riêng trong thư mục tạm, không đụng dữ liệu đang dùng. Đặt POSTGRES_URL để thử trên một database trống khác.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const CONG = process.env.CONG ?? "3177", G = `http://localhost:${CONG}`, MK = `Thu-${randomBytes(6).toString("hex")}`;
const DL = mkdtempSync(join(tmpdir(), "tai-lieu-"));
const mc = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "localhost", "-p", CONG], { env: { ...process.env, THU_MUC_DU_LIEU: DL, MAT_KHAU_MAU: MK } });
let nhatKy = "";
mc.stderr.on("data", (d) => (nhatKy += d));
for (let i = 0; i < 80; i++) try { await fetch(`${G}/dang-nhap`); break; } catch { await new Promise((r) => setTimeout(r, 250)); }
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: "chrome" });

let dat = 0, hong = 0;
const chk = (ten, dung, them = "") => (dung ? dat++ : hong++, console.log(dung ? "ĐẠT " : "HỎNG", ten, dung ? "" : them));
const CHI = process.argv.slice(2);   // ghi tên nhóm để chỉ chạy nhóm đó, ví dụ: npm run test:app -- "Nhân sự"
const nhom = async (ten, viec) => { if (CHI.length && !CHI.includes(ten)) return; try { await viec(); } catch (e) { chk(`${ten}: dừng giữa chừng`, false, String(e.stack).split("\n").slice(0, 7).join("\n    ")); } };
const loiTrang = [];
const ma = (loai, n) => `0000000${loai}-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [ANTOAN, KIEMKE, TAMUNG, CHUPANH, KHAOSAT, LUONG] = [3, 5, 6, 10, 11, 23].map((n) => ma(3, n));
const NUOC = ma(1, 1), RUNG = ma(1, 6);

async function may(rong = 1280) {
  const c = await b.newContext({ baseURL: G, viewport: { width: rong, height: 900 }, locale: "vi-VN", timezoneId: "Asia/Ho_Chi_Minh" });
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => loiTrang.push(String(e)));
  p.on("console", (m) => m.type() === "error" && !/status of 4\d\d/.test(m.text()) && loiTrang.push(m.text()));
  return p;
}
async function nhap(p, ten, mk = MK) {
  await p.getByLabel("Tên đăng nhập").fill(ten);
  await p.getByLabel("Mật khẩu", { exact: true }).fill(mk);
  await p.getByRole("button", { name: "Đăng nhập", exact: true }).click();
}
async function vao(ten, mk, rong) {
  const p = await may(rong);
  await p.goto("/dang-nhap");
  await nhap(p, ten, mk);
  await p.waitForURL((u) => u.pathname !== "/dang-nhap");
  return p;
}
const nut = (p, ten) => p.getByRole("button", { name: ten, exact: true });
const lienKet = (p, ten) => p.getByRole("link", { name: ten, exact: true });
const h1 = (p) => p.locator("h1").first().textContent();
const co = (p, chu) => p.getByText(chu).first().waitFor().then(() => true, () => false);
const khong = async (p, chu) => (await p.getByText(chu).count()) === 0;
const hop = (p) => p.locator("dialog[open]");

/** Đăng một tài liệu viết trong app ở phòng Dự án Nước sạch, xong thì đang ở trang tài liệu đó. `muc` là mức xem, `nguoi` là tên người được chọn. */
async function dangMoi(p, ten, muc, nguoi = [], hoiLai) {
  await p.goto("/viec/dang");
  await p.getByLabel("Tên tài liệu").fill(ten);
  await p.getByLabel("Loại tài liệu").selectOption({ label: "Hướng dẫn" });
  await p.getByLabel("Thuộc phòng", { exact: true }).selectOption({ label: "Dự án Nước sạch" });
  await p.locator("[contenteditable]").fill("Nội dung thử");
  await p.getByLabel(muc).check();
  if (nguoi.length) await hop(p).getByRole("button", { name: /^Người/ }).click();   // nhóm Người đóng sẵn
  for (const x of nguoi) await hop(p).getByRole("checkbox", { name: new RegExp(`^${x} `) }).check();
  if (nguoi.length) await hop(p).getByRole("button", { name: /^Xong/ }).click();
  await nut(p, "Lưu và đăng tài liệu").click();
  await hoiLai?.();
  await p.waitForURL(/\/tai-lieu\/[0-9a-f-]{36}/, { timeout: 20000 });
}

const mai = await vao("mai"), nam = await vao("nam"), lan = await vao("lan"), ha = await vao("ha"), oanh = await vao("oanh"), qt = await vao("quantri");

await nhom("Đăng nhập", async () => {
  const p = await may();
  await p.goto(`/tai-lieu/${TAMUNG}`);
  chk("Chưa đăng nhập thì về trang đăng nhập", p.url().includes("/dang-nhap"));
  await nhap(p, "mai", "sai-mat-khau");
  chk("Sai mật khẩu báo đúng câu", await co(p, "Tên đăng nhập hoặc mật khẩu chưa đúng."));
  chk("Trang đăng nhập không lộ tài khoản dùng thử", !(await p.content()).includes(MK) && (await khong(p, "quantri")));
  await nhap(p, "mai");
  await p.waitForURL((u) => u.pathname === `/tai-lieu/${TAMUNG}`);
  chk("Đăng nhập xong về đúng trang đang mở", true);
  await p.goto("/");
  await nut(p, "Đăng xuất").first().click();
  await p.waitForURL("**/dang-nhap");
  await p.goto("/");
  chk("Đăng xuất xong không vào lại được", p.url().includes("/dang-nhap"));
  const ngoai = await p.goto("/dang-nhap?tiep=//vidu.org");
  await nhap(p, "lan");
  await p.waitForURL((u) => u.pathname !== "/dang-nhap");
  chk("Không bị dẫn sang trang ngoài sau khi đăng nhập", ngoai.ok() && p.url().startsWith(G));
  const q = await may();
  await q.goto("/dang-nhap?tiep=/%09/vidu.org");
  await nhap(q, "lan");
  await q.waitForURL((u) => u.pathname !== "/dang-nhap");
  chk("Địa chỉ giấu ký tự tab cũng không dẫn ra trang ngoài", q.url().startsWith(G), q.url());
  const nhieu = await Promise.all(Array.from({ length: 8 }, () => may()));
  await Promise.all(nhieu.map(async (x) => (await x.goto("/dang-nhap"), await x.getByLabel("Tên đăng nhập").fill("thu.sai"), await x.getByLabel("Mật khẩu", { exact: true }).fill("sai-mat-khau"))));
  await Promise.all(nhieu.map((x) => nut(x, "Đăng nhập").click()));
  const cau = await Promise.all(nhieu.map((x) => x.getByText(/chưa đúng\.|nhiều lần/).first().innerText()));
  chk("Gửi 8 mật khẩu sai cùng lúc thì chỉ 5 lần được thử", cau.filter((c) => c.includes("nhiều lần")).length === 3, cau.join(" | "));
  await Promise.all(nhieu.map((x) => x.goto("/dang-nhap").then(async () => (await x.getByLabel("Tên đăng nhập").fill("duc"), await x.getByLabel("Mật khẩu", { exact: true }).fill(MK)))));
  await Promise.all(nhieu.map((x) => nut(x, "Đăng nhập").click()));
  chk("Tám máy đăng nhập đúng cùng lúc một tài khoản đều vào được", (await Promise.all(nhieu.map((x) => x.waitForURL((u) => u.pathname !== "/dang-nhap").then(() => true, () => false)))).every(Boolean));
  await Promise.all(nhieu.map((x) => x.context().close()));
});

await nhom("Tìm và xem", async () => {
  const o = mai.getByRole("searchbox").or(mai.getByPlaceholder("Gõ thử: xin tien truoc")).first();
  await mai.goto("/");
  await o.fill("xin tien truoc");
  await o.press("Enter");
  await mai.waitForURL("**/tim**");
  chk("Tìm không dấu ra tài liệu tạm ứng", await co(mai, "Quy trình tạm ứng chi phí đi thực địa"));
  await mai.goto("/tim?q=quy+trinh+xin+tam+ung");
  chk("Tìm đủ từ nhưng không liền nhau ra tài liệu tạm ứng", await co(mai, "Quy trình tạm ứng chi phí đi thực địa"));
  await mai.goto("/tim?q=khung+luong");
  chk("Tìm không lộ tài liệu Bảo mật cao", await khong(mai, "Khung lương 2027"));
  await mai.goto(`/tai-lieu/${LUONG}`);
  const kin = await mai.locator("main").innerText();
  await mai.goto(`/tai-lieu/${ma(3, 999)}`);
  chk("Tài liệu kín và tài liệu không có thật hiện y như nhau", kin === (await mai.locator("main").innerText()) && kin.includes("Không mở được trang này"));
  await mai.goto("/tim?q=visa+cong+tac+nuoc+ngoai");
  await nut(mai, "Báo thiếu tài liệu").click();
  await hop(mai).getByRole("combobox").selectOption({ label: "Phòng Hành chính" }).catch(() => {});
  await hop(mai).getByRole("button", { name: "Gửi", exact: true }).click();
  chk("Báo thiếu tài liệu", await co(mai, "Đã gửi cho trưởng phòng. Cảm ơn bạn."));
  await mai.goto(`/tai-lieu/${TAMUNG}`);
  chk("Trình xem hiện nội dung", await mai.getByLabel("Trang 1 trên 1").filter({ hasText: "Giấy đề nghị" }).waitFor().then(() => true, () => false));
  await nut(mai, "Báo lỗi").click();
  await hop(mai).getByLabel("Chỗ nào sai hoặc đã cũ?").fill("Mức ăn uống chưa đúng");
  await hop(mai).getByRole("button", { name: "Gửi", exact: true }).click();
  chk("Báo lỗi tài liệu", await co(mai, "Đã gửi cho người phụ trách"));
  await lan.goto("/viec");
  chk("Người phụ trách thấy báo lỗi", await co(lan, "Mức ăn uống chưa đúng"));
});

let moi = "";
await nhom("Đăng tài liệu viết trong app", async () => {
  await mai.goto("/viec/dang");
  await nut(mai, "Lưu và đăng tài liệu").click();
  chk("Thiếu tên thì báo ngay dưới ô", await co(mai, "Bạn chưa nhập tên tài liệu"));
  await mai.getByLabel("Tên tài liệu").fill("Cách ghi nhật ký bơm nước");
  await mai.getByLabel("Loại tài liệu").selectOption({ label: "Hướng dẫn" });
  await mai.getByLabel("Thuộc phòng", { exact: true }).selectOption({ label: "Dự án Nước sạch" });
  await mai.getByLabel("Giới hạn").check();
  chk("Chọn Giới hạn thì mở luôn popup chọn người", await hop(mai).getByRole("searchbox").waitFor().then(() => true, () => false));
  await mai.keyboard.press("Escape");
  await nut(mai, "Lưu và đăng tài liệu").click();
  chk("Giới hạn mà chưa chọn ai thì báo", await co(mai, "Bạn chưa chọn phòng hoặc người"));
  await nut(mai, "Chọn phòng và người").click();
  await hop(mai).getByRole("searchbox").fill("vu thi hanh");
  await hop(mai).getByRole("checkbox").first().check();
  await hop(mai).getByRole("button", { name: "Xong, đã chọn 1" }).click();
  await nut(mai, "Lưu và đăng tài liệu").click();
  chk("Chưa có nội dung thì báo", await co(mai, "Bạn chưa viết nội dung").then((x) => x || co(mai, "Bạn chưa có nội dung")));
  const o = mai.getByRole("textbox", { name: "Nội dung" });
  await o.click();
  await nut(mai, "Đậm").click();
  await mai.keyboard.type("Ghi mỗi sáng");
  await mai.keyboard.press("Enter");
  await nut(mai, "Danh sách dấu chấm").click();
  await mai.keyboard.type("Giờ bật máy");
  await mai.keyboard.press("Enter");
  await mai.keyboard.type("Mực nước trong bể");
  const html = await o.innerHTML();
  chk("Vùng soạn có chữ đậm và danh sách", /<(b|strong)[ >]/.test(html) && html.includes("<li>"), html);
  await nut(mai, "Lưu và đăng tài liệu").click();
  await mai.waitForURL(/\/tai-lieu\/[0-9a-f-]{36}/);
  moi = mai.url().match(/tai-lieu\/([0-9a-f-]{36})/)[1];
  chk("Đăng xong mở đúng tài liệu", (await h1(mai)).includes("Cách ghi nhật ký bơm nước") || (await co(mai, "Cách ghi nhật ký bơm nước")));
  await nam.goto(`/tai-lieu/${moi}`);
  chk("Trưởng phòng xem được tài liệu Giới hạn", await co(nam, "Cách ghi nhật ký bơm nước"));
  await lan.goto(`/tai-lieu/${moi}`);
  chk("Người không được chọn không mở được", await co(lan, "Không mở được trang này"));
  await qt.goto(`/tai-lieu/${moi}`);
  chk("Quản trị viên cũng không mở được", await co(qt, "Không mở được trang này"));
});

await nhom("Bản nháp và gửi file", async () => {
  await mai.goto("/viec/dang");
  await mai.getByLabel("Tên tài liệu").fill("Đơn mượn dụng cụ");
  await mai.getByRole("tab", { name: "Gửi file" }).click();
  const chon = mai.locator('input[type="file"][accept*=".docx"]');
  await chon.setInputFiles({ name: "hinh.png", mimeType: "image/png", buffer: Buffer.from("x") });
  chk("Từ chối file sai loại", await co(mai, "App chỉ nhận file PDF, DOCX hoặc XLSX."));
  await chon.setInputFiles({ name: "gia.pdf", mimeType: "application/pdf", buffer: Buffer.from("khong phai pdf") });
  chk("Từ chối file giả đuôi PDF", await co(mai, "Không gửi được gia.pdf"));
  await chon.setInputFiles("du-lieu-mau/files/don-xin-nghi.docx");
  chk("Gửi file Word xong", await co(mai, "Chọn file khác"));
  await nut(mai, "Lưu bản nháp").click();
  chk("Lưu bản nháp", await co(mai, "Đã lưu bản nháp"));
  await nam.goto("/viec/nhap");
  chk("Người khác không thấy bản nháp", await khong(nam, "Đơn mượn dụng cụ"));
  await mai.goto("/viec/nhap");
  await mai.locator("div,li").filter({ hasText: /^Đơn mượn dụng cụ/ }).getByRole("link", { name: "Viết tiếp" }).first().click();
  await mai.waitForURL("**/viec/dang?nhap=*");
  chk("Mở lại bản nháp còn đủ tên và file", (await mai.getByLabel("Tên tài liệu").inputValue()) === "Đơn mượn dụng cụ" && (await co(mai, "Chọn file khác")));
  await mai.getByLabel("Loại tài liệu").selectOption("+");
  await mai.getByLabel("Tên loại mới").fill("Đơn từ");
  await nut(mai, "Thêm loại").click();
  chk("Thêm loại ngay khi đăng", await co(mai, "Đã thêm loại Đơn từ"));
  await mai.getByLabel("Thuộc phòng", { exact: true }).selectOption({ label: "Dự án Nước sạch" });
  await mai.getByLabel("Bảo mật cao").check();
  await hop(mai).getByLabel("Dự án Nước sạch").first().check();
  await hop(mai).getByRole("button", { name: "Xong, đã chọn 1" }).click();
  await nut(mai, "Lưu và đăng tài liệu").click();
  await nut(mai, "Vẫn đăng").click();
  await mai.waitForURL(/\/tai-lieu\/[0-9a-f-]{36}/);
  chk("File Word Bảo mật cao xem được trong app", (await co(mai, "Phiên xem còn")) && (await co(mai.getByLabel("Trang 1 trên 1"), /nghỉ phép/)));
  chk("Bảo mật cao không có nút tải", (await lienKet(mai, "Tải về").count()) === 0);
  await mai.goto("/viec/nhap");
  chk("Đăng xong bản nháp tự hết", await khong(mai, "Đơn mượn dụng cụ"));
});

await nhom("Bảo mật cao", async () => {
  const goi = [];
  mai.on("request", (r) => r.url().includes("/api/tep/") && goi.push(r.url()));
  await mai.goto(`/tai-lieu/${KHAOSAT}`);
  await mai.getByLabel("Trang 1 trên 1").waitFor();
  const dia = goi.at(-1);
  const pb = dia.match(/tep\/([0-9a-f-]{36})/)[1];
  chk("Không tải file gốc được bằng đường dẫn", (await mai.request.get(`/api/tep/${pb}?tai=1`)).status() === 404);
  chk("Không mã phiên xem thì không lấy được nội dung", (await mai.request.get(`/api/tep/${pb}`)).status() === 404);
  chk("Người khác dùng lại đường dẫn của Mai cũng không được", (await nam.request.get(dia)).status() === 404 && (await qt.request.get(dia)).status() === 404);
  await nam.goto(`/tai-lieu/${KHAOSAT}`);
  await nam.getByLabel("Trang 1 trên 1").waitFor();
  await mai.goto("/thong-bao");
  chk("Người viết nhận tin có người đang xem", await co(mai, /Nam (đang xem|đã xem) Ghi chú khảo sát hộ dân của bạn/));
  await mai.goto(`/tai-lieu/${KHAOSAT}/nhat-ky`);
  await mai.getByRole("table").waitFor();
  chk("Nhật ký mở có tên Nam", (await mai.locator("main").innerText()).includes("Nam"));
  const dangXem = async () => { await mai.reload(); await mai.getByRole("table").waitFor(); return mai.locator("main").innerText(); };
  chk("Đang mở thì nhật ký ghi Nam đang xem", /Đang xem \(1\)/.test(await dangXem()));
  // Phải gửi bằng sendBeacon: yêu cầu thường bị trình duyệt hủy khi mạng chậm, trên máy thử thì vẫn kịp tới
  await nam.evaluate(() => { const gui = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = (u, d) => (sessionStorage.setItem("da-bao", u), gui(u, d)); });
  await nam.goto("/tai-khoan");
  await nam.waitForTimeout(1000);
  chk("Đóng thẻ hay sang trang khác thì hết ghi đang xem", (await nam.evaluate(() => sessionStorage.getItem("da-bao"))) === "/api/dong-xem" && !/Đang xem \([1-9]/.test(await dangXem()));
  chk("Trang ngoài không gọi được đường đóng phiên xem", (await mai.request.post("/api/dong-xem", { data: "ABCDEF", headers: { origin: "https://vidu.org" } })).status() === 403);
});

await nhom("Sửa, xuất bản, xác nhận", async () => {
  await mai.goto(`/tai-lieu/${CHUPANH}/sua`);
  chk("Thấy thay đổi đã lưu mà chưa xuất bản", await co(mai, "Có thay đổi chưa xuất bản"));
  await mai.getByLabel("Tên tài liệu").fill("Hướng dẫn chụp ảnh thực địa mới");
  await nut(mai, "Lưu thay đổi").click();
  chk("Lưu thay đổi", await co(mai, "Đã lưu thay đổi"));
  await nam.goto(`/tai-lieu/${CHUPANH}`);
  chk("Người khác vẫn thấy bản cũ", (await co(nam, "Hướng dẫn chụp ảnh thực địa")) && (await khong(nam, "Hướng dẫn chụp ảnh thực địa mới")));
  const tin = mai.getByRole("switch", { name: "Gửi thông báo" }), khoi = mai.getByRole("heading", { name: "Thông báo quan trọng" });
  chk("Công tắc thông báo bật sẵn, có hai khối", (await tin.getAttribute("aria-checked")) === "true" && (await khoi.isVisible()));
  await tin.click();
  chk("Tắt thông báo thì hai khối ẩn", await khoi.waitFor({ state: "detached" }).then(() => true, () => false));
  await tin.click();
  await mai.getByRole("button", { name: /^Thông báo quan trọng: / }).click();
  chk("Popup mở nhóm Phòng, thu nhóm Người", (await hop(mai).getByLabel("Phòng Nhân sự").isVisible()) && (await hop(mai).getByLabel(/^Lan/).count()) === 0);
  await hop(mai).getByRole("button", { name: /^Phòng/ }).click();
  chk("Thu được nhóm Phòng", (await hop(mai).getByLabel("Phòng Nhân sự").count()) === 0);
  await hop(mai).getByRole("button", { name: /^Người/ }).click();
  await hop(mai).getByLabel(/^Lan/).first().check();
  chk("Nhóm Người ghi số đã chọn", await co(hop(mai).getByRole("button", { name: /^Người/ }), "Đã chọn 1"));
  await hop(mai).getByRole("button", { name: /^Xong/ }).click();
  await nut(mai, "Lưu thay đổi").click();
  await nut(mai, "Đã lưu").waitFor();
  await mai.reload();
  chk("Lưu thay đổi nhớ cả người nhận", await co(mai, /^Lan · /));
  await nut(mai, "Xuất bản").click();
  chk("Xuất bản phiên bản 4", await co(mai, "Đã xuất bản phiên bản 4"));
  await lan.goto("/thong-bao");
  chk("Người được chọn riêng nhận thông báo quan trọng", await co(lan.locator("article").filter({ hasText: "Hướng dẫn chụp ảnh thực địa mới" }), "Mở để đọc"));
  await mai.goto(`/tai-lieu/${CHUPANH}/sua`);
  chk("Mở lại vẫn nhớ người nhận", await co(mai, /^Lan · /));
  await nam.goto("/");
  chk("Nam thấy băng thông báo quan trọng", await co(nam, /thông báo quan trọng/));
  await nam.goto(`/tai-lieu/${CHUPANH}`);
  chk("Nam thấy bản mới", await co(nam, "Hướng dẫn chụp ảnh thực địa mới"));
  await nut(nam, "Tôi đã đọc phiên bản 4").click();
  chk("Nam xác nhận", await co(nam, "Bạn đã xác nhận lúc"));
  await mai.goto(`/tai-lieu/${CHUPANH}/theo-doi`);
  await mai.getByRole("link", { name: /^Đã xác nhận/ }).or(mai.getByRole("button", { name: /^Đã xác nhận/ })).or(mai.getByRole("tab", { name: /^Đã xác nhận/ })).first().click();
  chk("Mai thấy Nam đã xác nhận", await mai.getByRole("rowheader", { name: "Nam", exact: true }).waitFor().then(() => true, () => false));
  await mai.goto(`/tai-lieu/${CHUPANH}/theo-doi`);
  await mai.getByRole("button", { name: /^Nhắc \d+ người/ }).click();
  chk("Nhắc người chưa xác nhận", await co(mai, "Đã nhắc những người chưa được nhắc trong 24 giờ qua"));
  await mai.goto(`/tai-lieu/${CHUPANH}/lich-su`);
  await nut(mai, "Lấy lại").first().click();
  await hop(mai).getByRole("button", { name: "Lấy lại", exact: true }).click();
  chk("Lấy lại bản cũ thành phiên bản 5", await co(mai, "Đã đăng phiên bản 5"));
  await mai.goto(`/tai-lieu/${CHUPANH}/nguoi-xem`);
  await mai.getByLabel("Giới hạn").check();
  await hop(mai).getByLabel("Dự án Nước sạch").first().check();
  await hop(mai).getByRole("button", { name: /^Xong/ }).click();
  await nut(mai, "Lưu").click();
  chk("Đổi người được xem", await co(mai, "Đã lưu người được xem"));
  await lan.goto(`/tai-lieu/${CHUPANH}`);
  chk("Đổi xong Lan không mở được nữa", await co(lan, "Không mở được trang này"));
});

await nhom("Cảnh báo đổi người xem, nhật ký tải", async () => {
  // Mai lưu bản sửa ở mức Chung, sau đó trưởng phòng thu hẹp người xem
  await nam.goto(`/tai-lieu/${CHUPANH}/nguoi-xem`);
  if (!(await nam.getByLabel("Chung").isChecked())) {
    await nam.getByLabel("Chung").check();
    await nam.getByLabel("Tôi hiểu ai sẽ thấy tài liệu").check();
    await nut(nam, "Lưu").click();
    await nam.waitForURL((u) => !u.pathname.endsWith("/nguoi-xem"));
  }
  await mai.goto(`/tai-lieu/${CHUPANH}/sua`);
  await mai.getByLabel("Tên tài liệu").fill("Hướng dẫn chụp ảnh, sửa lần nữa");
  await nut(mai, "Lưu thay đổi").click();
  await co(mai, "Đã lưu thay đổi");
  await nam.goto(`/tai-lieu/${CHUPANH}/nguoi-xem`);
  await nam.getByLabel("Giới hạn").check();
  await hop(nam).getByLabel("Dự án Nước sạch").first().check();
  await hop(nam).getByRole("button", { name: "Xong, đã chọn 1" }).click();
  await nut(nam, "Lưu").click();
  await nam.waitForURL((u) => !u.pathname.endsWith("/nguoi-xem"));
  await oanh.goto(`/tai-lieu/${CHUPANH}`);
  chk("Thu hẹp xong thì người ngoài phòng không xem được", await co(oanh, "Không mở được trang này"));
  await mai.goto(`/tai-lieu/${CHUPANH}/sua`);
  await nut(mai, "Xuất bản").click();
  await hop(mai).waitFor();
  const chu = await hop(mai).innerText();
  chk("Hỏi lại trước khi xuất bản, nêu mức hiện nay, mức mới và người đã đổi", /Giới hạn: Dự án Nước sạch/.test(chu) && /Chung: mọi thành viên/.test(chu) && /Nam đã đổi người xem/.test(chu), chu);
  if (process.env.ANH) await mai.waitForTimeout(500), await mai.screenshot({ path: `${process.env.ANH}/canh-bao.png` });
  await nut(mai, "Xem lại").click();
  await oanh.goto(`/tai-lieu/${CHUPANH}`);
  chk("Chưa đồng ý thì chưa có gì đổi", await co(oanh, "Không mở được trang này"));
  await nam.goto(`/tai-lieu/${CHUPANH}`);
  const tep = await lienKet(nam, "Tải về").getAttribute("href");
  chk("Tải được tài liệu Giới hạn", (await nam.request.get(tep)).ok());
  await nam.goto(`/tai-lieu/${CHUPANH}/nhat-ky`);
  await nam.getByRole("table").waitFor();
  chk("Nhật ký tải có tên người tải", (await nam.locator("h1").first().innerText()) === "Nhật ký tải" && /Nam/.test(await nam.getByRole("table").innerText()));
  if (process.env.ANH) await nam.screenshot({ path: `${process.env.ANH}/nhat-ky-tai.png` });
  await nut(mai, "Xuất bản").click();
  await nut(mai, "Vẫn xuất bản").click();
  await hop(mai).waitFor({ state: "detached" });
  await oanh.goto(`/tai-lieu/${CHUPANH}`);
  chk("Đồng ý thì xuất bản, mọi người xem được", await co(oanh, "Hướng dẫn chụp ảnh, sửa lần nữa"));
});

await nhom("Xóa và đăng lại", async () => {
  await nam.goto(`/tai-lieu/${moi}/xoa`);
  await nut(nam, "Xóa tài liệu").click();
  chk("Trưởng phòng xóa phải ghi lý do", await co(nam, "Bạn chưa ghi lý do"));
  await nam.getByRole("textbox", { name: /Lý do/ }).fill("Trùng nội dung");
  await nut(nam, "Xóa tài liệu").click();
  chk("Trưởng phòng xóa xong", await co(nam, "Đã xóa tài liệu"));
  await mai.goto("/viec/da-xoa");
  const dong = mai.getByRole("row").filter({ hasText: "Cách ghi nhật ký bơm nước" });
  chk("Người viết thấy lý do", (await dong.innerText()).includes("Trùng nội dung"));
  await lienKet(dong, "Xem: Cách ghi nhật ký bơm nước").click();
  await mai.waitForURL("**/kho/**");
  chk("Lời giải thích trạng thái ẩn sẵn", await mai.getByText("Muốn đăng lại, bạn gửi đề nghị để Nam đồng ý.").isHidden());
  await mai.locator('summary[aria-label="Giải thích: Bị Nam xóa"]').click();
  chk("Bấm dấu ? thì hiện lời giải thích", await co(mai, "Muốn đăng lại, bạn gửi đề nghị để Nam đồng ý."));
  chk("Trang chi tiết có nút thao tác", await nut(mai, "Đề nghị đăng lại").isVisible());
  await mai.goto("/viec/da-xoa");
  await nut(dong, "Đề nghị đăng lại").click();
  chk("Gửi đề nghị đăng lại", await co(mai, /^Đã gửi đề nghị$/));
  chk("Danh sách ghi rõ đang chờ ai", await co(dong, "Chờ Nam đồng ý đăng lại"));
  await nam.goto("/thong-bao");
  const the = nam.locator("section > *, li, article").filter({ hasText: "Đăng lại tài liệu Cách ghi nhật ký bơm nước?" }).last();
  await nut(the, "Đồng ý đăng lại").click();
  chk("Trưởng phòng đồng ý", await co(nam, "Đã đồng ý"));
  await mai.goto(`/tai-lieu/${moi}`);
  chk("Tài liệu hiện lại", await co(mai, "Cách ghi nhật ký bơm nước"));
  await mai.goto(`/tai-lieu/${moi}/xoa`);
  await nut(mai, "Xóa tài liệu").click();
  await mai.waitForURL("**/viec/da-xoa**");
  await nut(dong, "Đăng lại").click();
  chk("Tự xóa thì đăng lại được ngay", await co(mai, "Đã đăng lại"));
});

await nhom("Trưởng phòng", async () => {
  await nam.goto(`/phong/${NUOC}/sua`);
  await nam.getByLabel("Giới thiệu phòng").fill("Đưa nước sạch về trường.");
  await nut(nam, "Lưu").click();
  chk("Sửa trang phòng", await co(nam, "Đã lưu trang phòng"));
  await nam.goto("/viec");
  await nut(nam, "Chọn người").click();
  await hop(nam).getByRole("combobox").selectOption({ label: "Mai" });
  await nut(hop(nam), "Giao").click();
  chk("Giao người phụ trách mới", await co(nam, "Đã giao người phụ trách"));
  await nam.goto(`/phong/${NUOC}/thanh-vien`);
  await nut(nam.getByRole("row").filter({ hasText: "Tạ Đức Long" }), "Đưa ra khỏi phòng").click();
  await nut(hop(nam), "Đưa ra khỏi phòng").click();
  chk("Đưa một người ra khỏi phòng", await co(nam, "Đã đưa Tạ Đức Long ra khỏi phòng"));
  await mai.goto(`/phong/${NUOC}/sua`);
  chk("Thành viên thường không vào được trang sửa phòng", await co(mai, "Không mở được trang này"));
});

await nhom("Nhân sự", async () => {
  await oanh.goto("/viec/thanh-vien/moi");
  await nut(oanh, "Tạo tài khoản").click();
  chk("Thiếu họ tên thì báo", await co(oanh, "Bạn chưa nhập họ tên"));
  await oanh.getByLabel("Họ tên").fill("Lý Thử Nghiệm");
  await oanh.getByLabel("Tên đăng nhập").fill("mai");
  await oanh.getByLabel("Thêm vào phòng").selectOption({ label: "Dự án Nước sạch" });
  chk("Nhân sự thường không thêm người vào Phòng Nhân sự", (await oanh.getByLabel("Thêm vào phòng").getByRole("option", { name: "Phòng Nhân sự" }).count()) === 0);
  await nut(oanh, "Tạo tài khoản").click();
  chk("Trùng tên đăng nhập thì báo", await co(oanh, "Tên đăng nhập này đã có. Hãy chọn tên khác."));
  await oanh.getByLabel("Tên đăng nhập").fill("thu.ly");
  await nut(oanh, "Tạo tài khoản").click();
  chk("Tạo tài khoản", await co(oanh, "Đã tạo tài khoản thu.ly"));
  const tam = await oanh.locator("b.font-mono").textContent();
  const thu = await vao("thu.ly", tam);
  chk("Người mới phải kích hoạt trước", thu.url().includes("/kich-hoat"));
  await nut(thu, "Thông tin chưa đúng").click();
  await thu.getByLabel("Thông tin nào chưa đúng?").fill("Tên tôi là Lý Thử");
  await nut(thu, "Gửi Phòng Nhân sự").click();
  chk("Người mới báo sai thông tin", await co(thu, "Đã gửi Phòng Nhân sự."));
  await oanh.goto("/viec/thanh-vien");
  await oanh.getByLabel("Tìm thành viên").fill("ly thu");
  await lienKet(oanh, "Sửa Lý Thử Nghiệm").click();
  chk("Nhân sự thấy chỗ báo sai", await co(oanh, /Tên tôi là Lý Thử/));
  await oanh.getByLabel("Họ tên").fill("Lý Thử");
  await oanh.getByLabel("Vai trò").selectOption({ label: "Trưởng phòng" });
  chk("Nói rõ trưởng phòng cần duyệt", await co(oanh, "Cần trưởng phòng nhân sự duyệt."));
  await nut(oanh, "Lưu").click();
  chk("Lưu thành viên", await co(oanh, "Đã lưu. Vai trò trưởng phòng đang chờ duyệt"));
  const p = await vao("thu.ly", tam), khac = await vao("thu.ly", tam);
  await p.getByLabel("Mật khẩu mới", { exact: true }).fill("        ");
  await p.getByLabel("Nhập lại mật khẩu mới").fill("        ");
  await nut(p, "Bắt đầu dùng").click();
  chk("Mật khẩu toàn dấu cách bị từ chối", await co(p, "Mật khẩu cần từ 8 ký tự."));
  await p.getByLabel("Mật khẩu mới", { exact: true }).fill("matkhaumoi1");
  await p.getByLabel("Nhập lại mật khẩu mới").fill("matkhaumoi1");
  await nut(p, "Bắt đầu dùng").click();
  await p.waitForURL((u) => u.pathname === "/");
  chk("Đặt mật khẩu xong vào được app", await co(p, "Bạn cần tìm gì?"));
  await khac.goto("/");
  chk("Máy khác đã vào bằng mật khẩu tạm thì bị đăng xuất", khac.url().includes("/dang-nhap"), khac.url());
  await ha.goto("/thong-bao");
  const the = ha.locator("section > *, li, article").filter({ hasText: "Đặt Lý Thử làm trưởng phòng?" }).last();
  await nut(the, "Đồng ý").click();
  chk("Trưởng phòng nhân sự duyệt", await co(ha, "Đã đồng ý"));
  await p.goto(`/phong/${NUOC}/sua`);
  chk("Duyệt xong có quyền trưởng phòng", await co(p, "Sửa trang phòng"));
  await oanh.goto("/viec/thanh-vien");
  await oanh.getByLabel("Tìm thành viên").fill("dang.bui");
  await lienKet(oanh, "Sửa Bùi Hải Đăng").click();
  await oanh.getByRole("button", { name: /^Cấp lại mật khẩu tạm/ }).click();
  await nut(hop(oanh), "Cấp lại mật khẩu").click();
  chk("Cấp lại mật khẩu", await co(oanh, "Mật khẩu tạm:"));
  await nut(oanh, "Tôi đã ghi lại").click();
  await oanh.getByRole("button", { name: /^Đề nghị xóa thành viên/ }).click();
  await hop(oanh).getByLabel("Lý do").fill("Nghỉ việc");
  await nut(hop(oanh), "Gửi đề nghị").click();
  chk("Đề nghị xóa thành viên", await co(oanh, "Đã gửi đề nghị xóa"));
  await oanh.getByLabel("Tìm thành viên").fill("dang.bui");
  await nut(oanh, "Hủy đề nghị").click();
  chk("Hủy đề nghị xóa", await co(oanh, "Đã hủy đề nghị"));
  await oanh.goto("/viec/thanh-vien/nhat-ky");
  await oanh.getByRole("table").waitFor();
  const nk = await oanh.locator("main").innerText();
  chk("Nhật ký quyền ghi đủ", ["Cấp lại mật khẩu cho Bùi Hải Đăng", "Đề nghị xóa Bùi Hải Đăng. Lý do: Nghỉ việc", "Duyệt Lý Thử làm trưởng phòng Dự án Nước sạch"].every((x) => nk.includes(x)), nk.slice(0, 900));
  await oanh.goto("/viec/phong/moi");
  await oanh.getByRole("textbox", { name: "Tên phòng" }).fill("Dự án Vườn trường");
  await oanh.getByText("Hồng", { exact: true }).click();
  await oanh.getByText("Riêng tư", { exact: true }).click();
  await nut(oanh, "Thêm phòng").click();
  chk("Thêm phòng", await co(oanh, "Đã thêm phòng"));
  await lan.goto("/viec/dang");
  chk("Phòng riêng tư không hiện với người ngoài", !(await lan.content()).includes("Vườn trường"));
});

await nhom("Bảng quản trị", async () => {
  await qt.goto("/viec");
  await qt.locator('main a[href="/viec/bang-quan-tri"]').click();
  await qt.waitForURL("**/viec/bang-quan-tri");
  const bang = qt.locator("table.bang"), muc = (ten) => qt.getByRole("navigation", { name: "Bảng quản trị" }).getByRole("link", { name: ten });
  await qt.getByLabel("Tìm thành viên").fill("oanh");
  chk("Bảng quản trị: mục Thành viên có phòng và trạng thái", /Phòng Nhân sự[\s\S]*Đang dùng/.test(await bang.getByRole("row").filter({ hasText: "oanh" }).first().innerText()));
  chk("Bảng quản trị chỉ để xem", (await bang.getByRole("button").count()) === 0 && (await bang.getByRole("link").count()) === 0);
  await muc("Phòng").click();
  await qt.waitForURL("**muc=phong");
  chk("Bảng quản trị: mục Phòng có trưởng phòng và phòng riêng tư", /Nam[\s\S]*Riêng tư/.test(await bang.getByRole("row").filter({ hasText: "Dự án Thư viện xã" }).innerText()));
  await muc("Tài liệu").click();
  await qt.waitForURL("**muc=tai-lieu");
  await qt.getByRole("searchbox").fill("tam ung");
  await qt.waitForURL("**q=tam**");
  chk("Bảng quản trị: tìm tài liệu không dấu, vẫn ở mục Tài liệu", (await bang.getByRole("link", { name: "Quy trình tạm ứng chi phí đi thực địa" }).waitFor().then(() => true, () => false)) && qt.url().includes("muc=tai-lieu"));
  await qt.goto("/viec/bang-quan-tri?muc=tai-lieu&q=khung+luong");
  chk("Bảng quản trị không lộ tài liệu Bảo mật cao", (await co(qt, "Không tìm thấy tài liệu nào")) && (await khong(qt, "Khung lương 2027")));
  for (const [p, ten] of [[mai, "Mai"], [nam, "Nam"], [oanh, "Oanh"], [ha, "Hà"]]) {
    await p.goto("/viec/bang-quan-tri");
    chk(`${ten} không vào được Bảng quản trị`, await co(p, "Không mở được trang này"));
  }
});

await nhom("Quản trị viên", async () => {
  await qt.goto("/tai-lieu/00000003-0000-4000-8000-000000000001/sua");
  await qt.getByRole("heading", { name: "Sửa tài liệu" }).waitFor();
  chk("Sửa tài liệu Chung: thấy đúng tên phòng", (await qt.locator("#phong option:checked").innerText()) === "Phòng Nhân sự" && (await khong(qt, "Phòng bạn không thấy được")));
  await qt.goto("/viec/loai");
  await nut(qt, "Thêm loại").click();
  await qt.getByLabel("Tên loại").fill("Biên bản");
  await nut(hop(qt), "Lưu").click();
  chk("Thêm loại tài liệu", await co(qt, "Đã thêm loại Biên bản"));
  await nut(qt, "Đổi tên Biên bản").click();
  await qt.getByLabel("Tên mới").fill("Biên bản họp");
  await nut(hop(qt), "Lưu").click();
  chk("Đổi tên loại", await co(qt, "Đã đổi tên"));
  await nut(qt.getByRole("row").filter({ hasText: "Biên bản họp" }), "Xóa").click();
  await nut(hop(qt), "Xóa loại").click();
  chk("Xóa loại chưa dùng", await co(qt, "Đã xóa loại"));
  chk("Loại đang dùng không có nút xóa", (await nut(qt.getByRole("row").filter({ hasText: "Đơn từ" }), "Xóa").count()) === 0);
  await qt.goto(`/viec/phong/${RUNG}`);
  await nut(qt, "Khôi phục").click();
  chk("Khôi phục phòng", await co(qt, "Đã khôi phục phòng"));
  await lienKet(qt, "Sửa Dự án Trồng rừng").click();
  await qt.getByRole("button", { name: /^Xóa phòng/ }).click();
  await hop(qt).getByLabel("Lý do").fill("Thử xóa");
  await nut(hop(qt), "Xóa phòng").click();
  chk("Xóa phòng ngay", await co(qt, "Đã xóa phòng"));
  await qt.goto("/viec/thanh-vien");
  await qt.getByLabel("Tìm thành viên").fill("binh.le");
  await lienKet(qt, "Khôi phục Lê Văn Bình").click();
  await nut(qt, "Khôi phục").click();
  chk("Khôi phục thành viên", await co(qt, "Đã khôi phục Lê Văn Bình"));
  await qt.goto("/viec/thanh-vien");
  await qt.getByLabel("Tìm thành viên").fill("quach tan khoa");
  await lienKet(qt, "Sửa Quách Tấn Khoa").click();
  await qt.getByRole("button", { name: /^Xóa thành viên/ }).click();
  await hop(qt).getByLabel("Lý do").fill("Thử xóa");
  await nut(hop(qt), "Xóa thành viên").click();
  chk("Xóa thành viên ngay", await co(qt, "Đã xóa thành viên"));
  for (const [p, ten] of [[mai, "Mai"], [nam, "Nam"], [lan, "Lan"]]) {
    await p.goto("/viec/thanh-vien");
    chk(`${ten} không vào được trang Thành viên`, await co(p, "Không mở được trang này"));
  }
});

await nhom("Bàn giao", async () => {
  const mo = async (p, dn, ten) => {
    await p.goto("/viec/thanh-vien");
    await p.getByLabel("Tìm thành viên").fill(dn);
    await lienKet(p, `Sửa ${ten}`).click();
    await p.getByRole("heading", { name: "Thao tác khác" }).waitFor();
  };
  // Trưởng phòng nhân sự tự đề nghị thì không tự đồng ý được, nên người duyệt là quản trị viên
  await ha.goto("/viec/thanh-vien");
  await ha.getByLabel("Tìm thành viên").fill("hoa.nguyen");
  chk("Hà đề nghị xóa: ghi đúng người duyệt là quản trị viên", await co(ha, "Chờ quản trị viên đồng ý xóa"));
  await ha.goto("/viec/phong/moi");
  await ha.locator("#ten").fill("Phòng chưa có trưởng");
  await nut(ha, "Thêm phòng").click();
  await ha.getByRole("row", { name: /Phòng chưa có trưởng/ }).getByRole("link", { name: /Sửa/ }).click();
  await ha.getByRole("button", { name: /^Đề nghị xóa phòng/ }).click();
  chk("Xóa phòng chưa có trưởng phòng: hộp nói rõ phải đặt trưởng phòng trước", (await co(hop(ha), "Phòng này chưa có trưởng phòng để đồng ý")) && (await khong(ha, "Phòng bị xóa khi")));
  await nut(hop(ha), "Hủy").click();
  await mo(ha, "hoa.nguyen", "Nguyễn Thị Hoa");
  await ha.getByLabel("Vai trò").first().selectOption({ label: "Thành viên" });
  await nut(ha, "Lưu").click();
  chk("Trưởng phòng xuống thành viên không cần bàn giao", await co(ha, "Đã lưu"));
  await mo(oanh, "cuong.pham", "Phạm Văn Cường");
  chk("Phòng không còn trưởng phòng: hiện số tài liệu cần bàn giao, không hiện tên", (await co(oanh, /Phòng Hành chính: \d+ tài liệu đang do Phạm Văn Cường phụ trách/)) && (await khong(oanh, "Hướng dẫn nhận thư từ")));
  await oanh.getByRole("button", { name: /^Đề nghị xóa thành viên/ }).click();
  await hop(oanh).getByLabel("Lý do").fill("Nghỉ việc");
  await nut(hop(oanh), "Gửi đề nghị").click();
  chk("Chưa bàn giao thì không xóa được", await co(oanh, /Phòng Nhân sự cần chọn người nhận/));
  await nut(hop(oanh), "Hủy").click();
  const chon = oanh.getByLabel("Người nhận");
  const ds = await chon.locator("option").allTextContents();
  chk("Gợi ý người trong phòng, chưa đến Phòng Nhân sự", ds.includes("Nguyễn Thị Hoa") && !ds.some((x) => x.includes("Phòng Nhân sự")), ds.join(", "));
  if (process.env.ANH) await oanh.screenshot({ path: `${process.env.ANH}/ban-giao.png`, fullPage: true });
  await chon.selectOption({ label: "Nguyễn Thị Hoa" });
  await nut(oanh, "Bàn giao").click();
  if (process.env.ANH) await oanh.screenshot({ path: `${process.env.ANH}/ban-giao-hoi.png` });
  await nut(hop(oanh), "Bàn giao").click();
  chk("Bàn giao xong", await co(oanh, /Đã bàn giao \d+ tài liệu/));
  await oanh.getByRole("heading", { name: "Bàn giao tài liệu" }).waitFor({ state: "detached" });
  await oanh.getByRole("button", { name: /^Đề nghị xóa thành viên/ }).click();
  await hop(oanh).getByLabel("Lý do").fill("Nghỉ việc");
  await nut(hop(oanh), "Gửi đề nghị").click();
  chk("Bàn giao rồi thì gửi đề nghị xóa được", await co(oanh, "Đã gửi đề nghị xóa"));
  await oanh.goto("/viec/thanh-vien/nhat-ky?loai=vai");
  chk("Nhật ký ghi việc bàn giao", await co(oanh, /Bàn giao \d+ tài liệu của Phạm Văn Cường ở Phòng Hành chính cho Nguyễn Thị Hoa/));
});

await nhom("File lớn", async () => {
  // PDF thật 7 MB: một trang cộng một khối dữ liệu đi kèm
  const { PDFDocument } = await import("pdf-lib");
  const d = await PDFDocument.create();
  d.addPage([300, 400]).drawText("Tep lon");
  await d.attach(randomBytes(7 * 1024 * 1024), "kem.bin");
  await lan.goto("/viec/dang");
  await lan.getByRole("tab", { name: "Gửi file" }).click();
  await lan.locator('input[type="file"][accept*=".docx"]').setInputFiles({ name: "lon.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save()) });
  await lan.getByRole("button", { name: "Chọn file khác" }).waitFor({ timeout: 20000 });
  await lan.getByLabel("Tên tài liệu").fill("Bản vẽ khổ lớn");
  await lan.getByLabel("Loại tài liệu").selectOption({ label: "Hướng dẫn" });
  await lan.getByLabel("Thuộc phòng", { exact: true }).selectOption({ label: "Phòng Hành chính" });
  await lan.getByLabel("Chung", { exact: false }).first().check();
  await nut(lan, "Lưu và đăng tài liệu").click();
  await lan.waitForURL(/\/tai-lieu\/[0-9a-f-]{36}/);
  chk("Đăng và xem file 7 MB", await lan.locator("[data-trinh-xem=xong]").waitFor().then(() => true, () => false));
  const tai = await lan.request.get(await lienKet(lan, "Tải về").getAttribute("href"));
  chk("Tải về đủ dung lượng", (await tai.body()).length > 7 * 1024 * 1024);
});

await nhom("Hai người cùng sửa", async () => {
  await lan.goto(`/tai-lieu/${TAMUNG}/sua`);
  const tenCu = await lan.getByLabel("Tên tài liệu").inputValue();
  await qt.goto(`/tai-lieu/${TAMUNG}/sua`);
  await qt.getByLabel("Tên tài liệu").fill("Quy trình tạm ứng, tên quản trị viên đặt");
  await nut(qt, "Lưu và xuất bản").click();
  await qt.waitForURL((u) => u.pathname === `/tai-lieu/${TAMUNG}`);
  await lan.getByLabel("Mô tả ngắn và từ khóa").fill("Lan sửa mô tả từ form mở trước");
  await nut(lan, "Lưu và xuất bản").click();
  chk("Form mở trước không trả lại tên cũ mà báo có người vừa lưu", await co(lan, "Có người khác vừa lưu thay đổi. Hãy tải lại trang để xem trước khi lưu."));
  await lan.goto(`/tai-lieu/${TAMUNG}`);
  chk("Tên mới còn nguyên", (await h1(lan)) === "Quy trình tạm ứng, tên quản trị viên đặt");
  await lan.goto(`/tai-lieu/${TAMUNG}/sua`);
  chk("Không có gì chờ xuất bản thì không hiện nhãn chờ", await khong(lan, "Có thay đổi chưa xuất bản"));
  await lan.getByLabel("Tên tài liệu").fill(tenCu);
  await lan.getByRole("button", { name: /^Thông báo: / }).click();
  await hop(lan).getByLabel("Phòng Tài chính").first().check();
  await hop(lan).getByRole("button", { name: /^Xong/ }).click();
  await nut(lan, "Lưu và xuất bản").click();
  await lan.waitForURL((u) => u.pathname === `/tai-lieu/${TAMUNG}`);
  await lan.goto(`/tai-lieu/${TAMUNG}/sua`);
  chk("Xuất bản mà không đổi nội dung vẫn nhớ người nhận vừa chọn", await nut(lan, "Bỏ Phòng Tài chính").first().waitFor().then(() => true, () => false));
});

await nhom("Form đã mở từ trước", async () => {
  const AN = await (async () => (await oanh.goto("/viec/thanh-vien"), await oanh.getByLabel("Tìm thành viên").fill("bach"), (await lienKet(oanh, "Sửa Bạch Hữu Thắng").getAttribute("href"))))();
  await oanh.goto(AN);
  await oanh.getByLabel("Họ tên").waitFor();
  await ha.goto(AN);
  await ha.getByLabel("Thêm vào phòng").selectOption({ label: "Dự án Nước sạch" });
  await nut(ha, "Lưu").click();
  await co(ha, "Đã lưu");
  await oanh.getByLabel("Họ tên").fill("Bạch Hữu Thắng B");
  await nut(oanh, "Lưu").click();
  await co(oanh, "Đã lưu");
  await ha.goto("/viec/thanh-vien");
  await ha.getByLabel("Tìm thành viên").fill("bach");
  const dongBach = await ha.locator("tbody tr").first().innerText();
  chk("Sửa thành viên từ form cũ không xóa mất phòng người khác vừa thêm", dongBach.includes("Bạch Hữu Thắng B") && dongBach.includes("Dự án Nước sạch"), dongBach);

  // Hai form cùng mở lúc người này ở hai phòng, mỗi người bỏ một phòng
  await oanh.goto(AN);
  await ha.goto(AN);
  const boPhong = (p) => p.locator("main").getByRole("button", { name: /^Bỏ/ });
  await boPhong(ha).first().click();
  await nut(ha, "Lưu").click();
  await co(ha, "Đã lưu");
  await boPhong(oanh).last().click();
  await nut(oanh, "Lưu").click();
  await co(oanh, "Đã lưu");
  await ha.goto(AN);
  chk("Hai người mỗi người bỏ một phòng thì người đó vẫn ở phòng Chung", (await co(ha, "Phòng mặc định, ai cũng ở trong")) && (await boPhong(ha).count()) === 0);

  const TC = `/viec/phong/${ma(1, 4)}`;
  await oanh.goto(TC);
  const tenPhong = oanh.getByRole("textbox", { name: "Tên phòng" }), cu = await tenPhong.inputValue();
  await ha.goto(TC);
  await ha.getByText("Riêng tư", { exact: true }).click();
  await nut(ha, "Lưu").click();
  await co(ha, "Đã lưu");
  await tenPhong.fill(`${cu} B`);
  await nut(oanh, "Lưu").click();
  await co(oanh, "Đã lưu");
  await ha.goto(TC);
  chk("Sửa phòng từ form cũ không mở lại phòng vừa chuyển riêng tư", (await ha.getByRole("textbox", { name: "Tên phòng" }).inputValue()) === `${cu} B` && (await ha.getByLabel(/^Riêng tư/).isChecked()));

  const m2 = await vao("mai"), n2 = await vao("nam");
  await dangMoi(m2, "Hai người đổi người xem", /^Giới hạn/, ["Đức", "Lan"]);
  const X = `${new URL(m2.url()).pathname}/nguoi-xem`;
  await m2.goto(X);
  await n2.goto(X);
  const bo = (p, ten) => p.getByRole("button", { name: new RegExp(`^Bỏ .*${ten}`) }).first();
  await bo(n2, "Đức").click();
  await nut(n2, "Lưu").click();
  await co(n2, "Đã lưu người được xem");
  await bo(m2, "Lan").click();
  await nut(m2, "Lưu").click();
  chk("Lưu người xem từ form cũ thì dừng, không mở lại quyền cho người vừa bị bỏ", await co(m2, "Có người khác vừa lưu thay đổi."));
  await n2.goto(X);
  chk("Người vừa bị bỏ vẫn không được xem", (await co(n2, /^Lan ·/)) && (await khong(n2, /^Đức ·/)));

  await m2.goto("/viec/dang");
  await m2.getByLabel("Tên tài liệu").fill("Mạng rớt khi đăng");
  await m2.getByLabel(/^Mô tả/).fill("Có cả mô tả");
  await m2.getByLabel("Loại tài liệu").selectOption({ label: "Hướng dẫn" });
  await m2.getByLabel("Thuộc phòng", { exact: true }).selectOption({ label: "Dự án Nước sạch" });
  await m2.locator("[contenteditable]").fill("Nội dung thử");
  await m2.getByLabel(/^Chung/).check();
  // Máy chủ ghi xong rồi mạng mới rớt: người đăng không nhận được câu trả lời
  await m2.route("**/viec/dang*", async (r) => (r.request().method() === "POST" ? (await r.fetch(), await r.abort()) : r.continue()));
  await nut(m2, "Lưu và đăng tài liệu").click();
  chk("Mạng rớt lúc đăng thì báo, chữ còn nguyên", (await co(m2, "Chưa gửi được.")) && (await m2.getByLabel("Tên tài liệu").inputValue()) === "Mạng rớt khi đăng");
  await m2.unroute("**/viec/dang*");
  for (let i; (i = loiTrang.findIndex((x) => x.includes("ERR_FAILED"))) >= 0; ) loiTrang.splice(i, 1);   // lỗi mạng do phép thử này cố ý tạo ra
  await nut(m2, "Lưu và đăng tài liệu").click();
  await m2.waitForURL("**/tai-lieu/**");
  await m2.goto("/viec/da-dang");
  chk("Bấm đăng lại sau khi mạng rớt vẫn chỉ có một tài liệu", (await m2.locator("tbody th", { hasText: "Mạng rớt khi đăng" }).count()) === 1);
  const o = (p) => p.getByLabel("Mô tả ngắn và từ khóa");
  await m2.goto("/tim?q=ca+mo+ta");
  const L = (await m2.locator("main").getByRole("link", { name: /Mạng rớt khi đăng/ }).first().getAttribute("href")).split("?")[0];
  await m2.goto(`${L}/sua`);
  const dau = await o(m2).inputValue();
  await o(m2).fill("Mô tả vừa sửa");
  await nut(m2, "Lưu thay đổi").click();
  await co(m2, "Đã lưu thay đổi");
  await m2.goto(`${L}/sua`);
  chk("Sửa tài liệu: mô tả đã ghi hiện lại, sửa rồi lưu vẫn còn", dau === "Có cả mô tả" && (await o(m2).inputValue()) === "Mô tả vừa sửa", `${dau} | ${await o(m2).inputValue()}`);
  await m2.goto("/viec/dang");
  await m2.getByLabel("Tên tài liệu").fill("Nháp có mô tả");
  await o(m2).fill("Mô tả của nháp");
  await nut(m2, "Lưu bản nháp").click();
  await m2.waitForURL("**/viec/dang?nhap=*");
  await m2.reload();
  chk("Mở lại bản nháp còn đủ mô tả", (await o(m2).inputValue()) === "Mô tả của nháp");
  await m2.goto("/viec/dang");
  await m2.getByLabel("Tên tài liệu").fill("Nháp rồi lùi");
  await nut(m2, "Lưu bản nháp").click();
  await m2.waitForURL("**/viec/dang?nhap=*");
  await o(m2).fill("Sửa tiếp");
  const dia = m2.url();
  m2.once("dialog", (d) => d.dismiss());
  await m2.evaluate(() => history.back());
  await m2.waitForTimeout(500);
  chk("Lưu nháp, sửa tiếp, bấm lùi rồi ở lại thì địa chỉ vẫn là bản nháp", m2.url() === dia && (await o(m2).inputValue()) === "Sửa tiếp", m2.url());
  await m2.goto("/tim?q=%00tam%20ung");
  chk("Địa chỉ có ký tự lạ vẫn tìm được", await co(m2, "Giấy đề nghị tạm ứng"));
});

await nhom("Phòng Chung", async () => {
  const CHUNG = "Tài liệu trong phòng Chung luôn cho mọi thành viên xem.";
  for (const [p, ten] of [[mai, "Mai"], [qt, "Quản trị viên"]]) {
    await p.goto("/phong");
    const the = p.locator('main a[href^="/phong/"]').first();
    const chu = await the.innerText();
    chk(`${ten} thấy phòng Chung đứng đầu, không có dòng trưởng phòng và vai trò`, chu.startsWith("Chung") && chu.includes("Tài liệu dành cho mọi thành viên.") && /\d+ thành viên · [1-9]\d* tài liệu/.test(chu) && !/Trưởng phòng|Bạn là/.test(chu), chu);
    chk(`${ten}: đầu trang không ghi phòng Chung`, (await p.locator("header").getByText("Chung", { exact: true }).count()) === 0);
    await the.click();
    await p.waitForURL(/\/phong\/[0-9a-f-]{36}$/);
    chk(`${ten} mở phòng Chung, không có nút sửa và nút thành viên`, (await co(p, /^Tất cả tài liệu \([1-9]\d*\)$/)) && (await p.locator("main").getByRole("link", { name: /^(Sửa giới thiệu|Thành viên$)/ }).count()) === 0 && !(await p.locator("main").innerText()).includes("Trưởng phòng"));
  }
  const trang = new URL(mai.url()).pathname;
  const dem = async (p, ve = trang) => { await p.goto(ve); return Number((await p.getByText(/^Tất cả tài liệu \(\d+\)$/).first().innerText()).match(/\d+/)[0]); };
  const truoc = await dem(lan);
  for (const ve of [`${trang}/sua`, `${trang}/thanh-vien`, `/viec${trang}`]) {
    await qt.goto(ve);
    chk(`Quản trị viên không mở được trang sửa phòng Chung: ${ve.replace(/[0-9a-f-]{36}/, "…")}`, await co(qt, "Không mở được trang này"));
  }

  const dang = async (p, ten, phong) => {
    await p.goto("/viec/dang");
    await p.getByLabel("Tên tài liệu").fill(ten);
    await p.getByLabel("Loại tài liệu").selectOption({ label: "Chính sách" });
    if (phong) await p.locator("#phong").selectOption({ label: phong });
    await p.getByRole("textbox", { name: "Nội dung" }).click();
    await p.keyboard.type("Nội dung cho mọi người");
  };
  await dang(mai, "Nội quy chung", "Dự án Nước sạch");
  chk("Ô Thuộc phòng chỉ có phòng mình ở trong, không có phòng Chung", (await mai.locator("#phong option:not([disabled])").allTextContents()).join() === "Dự án Nước sạch,Dự án Thư viện xã (riêng tư)");
  chk("Form ghi người viết thuộc phòng đã chọn", await co(mai, "Người viết: Mai - thuộc phòng Dự án Nước sạch."));
  await mai.getByLabel(/^Chung/).check();
  await nut(mai, "Lưu và đăng tài liệu").click();
  await mai.waitForURL(/\/tai-lieu\/[0-9a-f-]{36}/);
  chk("Trang tài liệu ghi Người viết và phòng", await co(mai, /^Người viết: Mai - thuộc phòng Dự án Nước sạch ·/));
  chk("Tài liệu mức Chung hiện ở phòng Chung cho người phòng khác", (await dem(lan)) === truoc + 1 && (await co(lan, "Nội quy chung")) && (await co(lan, "Mai - thuộc phòng Dự án Nước sạch")));
  const nuoc = await dem(mai, `/phong/${NUOC}`);
  chk("Tài liệu mức Chung không hiện ở phòng của người viết", await khong(mai, "Nội quy chung"));
  // Giới hạn, chọn phòng Chung làm phòng được xem
  await dang(mai, "Giới hạn cho mọi người", "Dự án Nước sạch");
  await mai.getByLabel("Giới hạn").check();
  const mau = (ten) => hop(mai).locator("label", { hasText: ten }).locator(".nhan").evaluate((e) => getComputedStyle(e).backgroundColor);
  chk("Popup người xem: có phòng Chung, thu gọn được, phòng có màu riêng", (await nut(hop(mai), "Phòng").getAttribute("aria-expanded")) === "true" && (await nut(hop(mai), "Người").getAttribute("aria-expanded")) === "false" && (await mau("Phòng Tài chính")) === "rgb(205, 233, 220)" && (await mau("Dự án Nước sạch")) === "rgb(205, 226, 248)");
  await hop(mai).getByRole("checkbox", { name: "Chung", exact: true }).check();
  await nut(hop(mai), "Xong, đã chọn 1").click();
  await nut(mai, "Lưu và đăng tài liệu").click();
  await mai.waitForURL(/\/tai-lieu\/[0-9a-f-]{36}/);
  chk("Giới hạn chia sẻ cho phòng Chung: mọi người thấy ở phòng Chung, không thấy ở phòng của người viết", (await dem(lan)) === truoc + 2 && (await co(lan, "Giới hạn cho mọi người")) && (await dem(mai, `/phong/${NUOC}`)) === nuoc);
  await dang(qt, "Thông báo từ quản trị viên");
  chk("Người chỉ ở phòng Chung: không có ô Thuộc phòng, mức Chung chọn sẵn", (await qt.locator("#phong").count()) === 0 && (await qt.locator('input[name="pv"]').count()) === 1 && (await qt.locator('input[name="pv"]').isChecked()) && (await co(qt, "Người viết: Quản trị viên.")) && (await co(qt, CHUNG)));
  await nut(qt, "Lưu và đăng tài liệu").click();
  chk("Quản trị viên đăng được vào phòng Chung", await qt.waitForURL(/\/tai-lieu\/[0-9a-f-]{36}/).then(() => true, () => false));
  const cuaQt = qt.url().match(/tai-lieu\/([0-9a-f-]{36})/)[1];
  chk("Trang tài liệu không ghi phòng khi người viết chỉ ở phòng Chung", await co(qt, /^Người viết: Quản trị viên ·/));
  await qt.goto(`/tai-lieu/${cuaQt}/nguoi-xem`);
  chk("Trang Người được xem của tài liệu trong phòng Chung chỉ có mức Chung", (await co(qt, CHUNG)) && (await qt.locator('input[name="pv"]').count()) === 1);
  const tl = (await lan.goto(trang), await lan.locator('main a[href^="/tai-lieu/"]', { hasText: "Nội quy chung" }).first().getAttribute("href")).match(/[0-9a-f-]{36}/)[0];
  await qt.goto(`/tai-lieu/${tl}/sua`);
  await qt.getByLabel("Tên tài liệu").fill("Nội quy chung 2027");
  await nut(qt, "Lưu và xuất bản").click();
  chk("Quản trị viên sửa được tài liệu người khác đăng ở phòng Chung", await co(qt, "Đã xuất bản thay đổi"));
  await lan.goto(`/tai-lieu/${tl}/sua`);
  chk("Thành viên khác không sửa được", await co(lan, "Không mở được trang này"));

  await qt.goto("/viec/phong");
  const dong = (await qt.locator("tbody tr").first().innerText()).replace(/\s+/g, " ");
  chk("Quản lý phòng: phòng Chung đứng đầu, không sửa, không xóa được", /^Chung Mặc định không có \d+ Không sửa, không xóa được$/.test(dong), dong);
  await ha.goto("/viec/thanh-vien/moi");
  chk("Thêm thành viên có sẵn dòng phòng Chung", (await co(ha, "Phòng mặc định, ai cũng ở trong")) && (await ha.getByLabel("Thêm vào phòng").getByRole("option", { name: "Chung", exact: true }).count()) === 0);
  await ha.getByLabel("Họ tên").fill("Tô Chỉ Chung");
  await ha.getByLabel("Tên đăng nhập").fill("chi.chung");
  await nut(ha, "Tạo tài khoản").click();
  chk("Tạo tài khoản không cần chọn phòng khác", await co(ha, "Đã tạo tài khoản chi.chung"));
  const tam = await ha.locator("b.font-mono").textContent();
  await ha.goto("/viec/thanh-vien");
  await ha.getByLabel("Tìm thành viên").fill("chi.chung");
  chk("Người chỉ ở phòng Chung ghi đúng phòng", (await ha.locator("tbody tr").first().innerText()).includes("Phòng Chung"));
  await lienKet(ha, "Sửa Tô Chỉ Chung").click();
  await ha.getByLabel("Họ tên").fill("Tô Chỉ Chung B");
  await nut(ha, "Lưu").click();
  chk("Sửa người chỉ ở phòng Chung vẫn lưu được", await co(ha, "Đã lưu"));
  const moiVao = await vao("chi.chung", tam);
  await moiVao.getByLabel("Mật khẩu mới", { exact: true }).fill("matkhaumoi1");
  await moiVao.getByLabel("Nhập lại mật khẩu mới").fill("matkhaumoi1");
  await nut(moiVao, "Bắt đầu dùng").click();
  await moiVao.waitForURL((u) => u.pathname === "/");
  await moiVao.goto("/phong");
  chk("Người mới thấy đúng một phòng là Chung", (await moiVao.locator('main a[href^="/phong/"]').count()) === 1 && (await co(moiVao, "Tài liệu dành cho mọi thành viên.")));
  await moiVao.goto("/tai-khoan");
  chk("Trang Tài khoản của người chỉ ở phòng Chung", await co(moiVao, "Phòng Chung"));
});

await nhom("Trang không còn và yêu cầu lạ", async () => {
  await mai.goto("/tat-ca?trang=9999");
  chk("Trang quá lớn thì về trang cuối còn tài liệu", (await co(mai, /\d+ đến \d+ trong \d+ tài liệu/)) && (await khong(mai, "Chưa có tài liệu nào.")));
  await mai.goto("/tat-ca?trang=9999&q=khong-co-tai-lieu-nay");
  chk("Lọc không ra gì thì vẫn báo như cũ", await co(mai, "Không tìm thấy tài liệu nào"));
  const gui = (nguon) => mai.request.post("/api/tep?ma=00000000-0000-4000-8000-000000000001&phan=0&tong=1", { headers: { origin: nguon }, data: Buffer.from("x") }).then((r) => r.status());
  chk("Gửi file từ trang ngoài hoặc nguồn không rõ thì bị từ chối", (await gui("https://vidu.org")) === 403 && (await gui("null")) === 403);
  await mai.goto("/tim?q=%25%25");
  chk("Tìm %% không ra mọi tài liệu", await co(mai, "Chưa tìm thấy tài liệu phù hợp"));
});

await nhom("Word và Excel sang PDF", async () => {
  const { default: JSZip } = await import("jszip");
  const { extractText } = await import("unpdf");
  const z = new JSZip();
  z.file("[Content_Types].xml", "<Types/>");
  z.file("xl/workbook.xml", '<workbook><sheets><sheet name="Lịch" sheetId="1" r:id="r1"/><sheet name="Trang ẩn" sheetId="2" state="hidden" r:id="r2"/></sheets></workbook>');
  z.file("xl/_rels/workbook.xml.rels", '<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Target="worksheets/sheet2.xml"/></Relationships>');
  z.file("xl/worksheets/sheet2.xml", '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Bí mật trang ẩn</t></is></c></row></sheetData></worksheet>');
  z.file("xl/styles.xml", '<styleSheet><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><cellXfs count="4"><xf numFmtId="0"/><xf numFmtId="164"/><xf numFmtId="9"/><xf numFmtId="22"/></cellXfs></styleSheet>');
  z.file("xl/sharedStrings.xml", "<sst><si><t>Hạn nộp</t></si><si/><si><t>Tỷ lệ → đạt</t></si></sst>");
  z.file("xl/worksheets/sheet1.xml", `<worksheet><cols><col min="5" max="5" hidden="1"/></cols><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>2</v></c><c r="AC1" t="inlineStr"><is><t>Cột thứ 29</t></is></c></row><row r="2"/>
    <row r="3"><c r="A3" s="1"><v>46385</v></c><c r="B3" s="2"><v>0.055</v></c><c r="C3" s="3"><v>46385.5</v></c><c r="D3"><v>0.30000000000000004</v></c><c r="E3" t="inlineStr"><is><t>Bí mật cột ẩn</t></is></c></row><row r="4" hidden="1"><c r="A4" t="inlineStr"><is><t>Bí mật hàng ẩn</t></is></c></row></sheetData></worksheet>`);
  const dang = async (ten, name, buffer) => {
    await lan.goto("/viec/dang");
    await lan.getByRole("tab", { name: "Gửi file" }).click();
    await lan.locator('input[type="file"][accept*=".docx"]').setInputFiles({ name, mimeType: "application/octet-stream", buffer });
    await lan.getByRole("button", { name: "Chọn file khác" }).waitFor();
    await lan.getByLabel("Tên tài liệu").fill(ten);
    await lan.getByLabel("Loại tài liệu").selectOption({ label: "Hướng dẫn" });
    await lan.getByLabel("Thuộc phòng", { exact: true }).selectOption({ label: "Phòng Hành chính" });
    await lan.getByLabel("Chung", { exact: false }).first().check();
    const [r] = await Promise.all([lan.waitForResponse((x) => x.url().includes("/api/tep/")), nut(lan, "Lưu và đăng tài liệu").click()]);
    await lan.locator("[data-trinh-xem=xong]").waitFor();
    return { id: lan.url().match(/tai-lieu\/([0-9a-f-]{36})/)[1], chu: (await extractText(new Uint8Array(await (await lan.request.get(r.url())).body()), { mergePages: true })).text.replace(/\s+/g, " ") };
  };
  const x = await dang("Lịch nộp thử", "lich.xlsx", await z.generateAsync({ type: "nodebuffer" }));
  chk("Excel: ngày, giờ, phần trăm, số lẻ hiện như trong Excel", ["29/12/2026", "5.5%", "29/12/2026 12:00", "0.3"].every((c) => x.chu.includes(c)) && !x.chu.includes("46385") && !x.chu.includes("0.30000"), x.chu);
  chk("Excel: ô chữ trống không làm lệch ô khác, cột thứ 29 không mất, có mũi tên", ["Hạn nộp", "Tỷ lệ → đạt", "Cột thứ 29"].every((c) => x.chu.includes(c)), x.chu);
  chk("Excel: trang tính, hàng, cột đang ẩn không hiện trong app", !x.chu.includes("Bí mật") && !x.chu.includes("Trang ẩn"), x.chu);
  await lan.goto("/tim?q=bi+mat+hang+an");
  chk("Excel: phần ẩn không tìm ra được", await khong(lan, "Lịch nộp thử"));
  const hongXl = new JSZip();
  hongXl.file("xl/workbook.xml", '<workbook><sheets><sheet name="A" sheetId="1" r:id="r1"/></sheets></workbook>');
  hongXl.file("xl/_rels/workbook.xml.rels", '<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/></Relationships>');
  hongXl.file("xl/worksheets/sheet1.xml", `<worksheet><sheetData>${"<row>".repeat(300_000)}</sheetData></worksheet>`);
  hongXl.file("xl/sharedStrings.xml", `<sst>${"<si><rPh>".repeat(200_000)}</sst>`);
  const bd = Date.now(), tl = await lan.request.post(`/api/tep?ma=${crypto.randomUUID()}&phan=0&tong=1`, { data: await hongXl.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }) });
  chk("Excel cố ý làm hỏng không làm máy chủ chạy mãi", tl.status() < 500 && Date.now() - bd < 3000, `${tl.status()} ${Date.now() - bd}ms`);
  const guiGoi = async (tep) => {
    const g = new JSZip();
    for (const [ten, nd] of Object.entries(tep)) g.file(ten, nd);
    const tu = Date.now(), r = await lan.request.post(`/api/tep?ma=${crypto.randomUUID()}&phan=0&tong=1`, { data: await g.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }), timeout: 20000 });
    return { ma: r.status(), ms: Date.now() - tu };
  };
  const GOI_XL = { "xl/workbook.xml": '<workbook><sheets><sheet name="A" r:id="r1"/></sheets></workbook>', "xl/_rels/workbook.xml.rels": '<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/></Relationships>' };
  const O_XL = '<sheetData><row><c t="inlineStr"><is><t>a</t></is></c></row></sheetData>';
  const cotAm = await guiGoi({ ...GOI_XL, "xl/worksheets/sheet1.xml": `<worksheet><cols><col min="-1e300" max="5" hidden="1"/></cols>${O_XL}</worksheet>` });
  chk("Excel ghi số cột âm rất lớn không làm máy chủ chạy mãi", cotAm.ma < 500 && cotAm.ms < 3000, JSON.stringify(cotAm));
  const kieuDai = await guiGoi({ ...GOI_XL, "xl/styles.xml": `<styleSheet><numFmts><numFmt numFmtId="164" formatCode="${"[".repeat(300_000)}"/></numFmts><cellXfs><xf numFmtId="164"/></cellXfs></styleSheet>`, "xl/worksheets/sheet1.xml": `<worksheet>${O_XL}</worksheet>` });
  chk("Excel ghi kiểu số dài bất thường không làm máy chủ đứng", kieuDai.ma < 500 && kieuDai.ms < 3000, JSON.stringify(kieuDai));
  const lap = await guiGoi({ ...GOI_XL, "xl/workbook.xml": `<workbook><sheets>${'<sheet name="A" r:id="r1"/>'.repeat(300)}</sheets></workbook>`, "xl/worksheets/sheet1.xml": `<worksheet><sheetData>${`<row>${'<c t="inlineStr"><is><t>abc</t></is></c>'.repeat(100)}</row>`.repeat(2000)}</sheetData></worksheet>` });
  chk("Excel nhắc lại một trang tính hàng trăm lần thì chỉ đọc một lần", lap.ma === 200 && lap.ms < 5000, JSON.stringify(lap));
  const chuLap = await guiGoi({ ...GOI_XL, "xl/sharedStrings.xml": `<sst><si><t>${"a".repeat(1_000_000)}</t></si></sst>`, "xl/worksheets/sheet1.xml": `<worksheet><sheetData>${`<row>${'<c t="s"><v>0</v></c>'.repeat(100)}</row>`.repeat(1000)}</sheetData></worksheet>` });
  chk("Excel nhắc lại một chữ rất dài ở hàng nghìn ô thì bị từ chối", chuLap.ma === 422 && chuLap.ms < 5000, JSON.stringify(chuLap));
  const phong = await guiGoi({ "word/document.xml": `<w:document>${"<w:p><w:r><w:t>a</w:t></w:r></w:p>".repeat(1_400_000)}</w:document>` });
  chk("Word nén quá mức bị từ chối trước khi máy chủ hết bộ nhớ", phong.ma === 422 && phong.ms < 5000, JSON.stringify(phong));
  await lan.goto("/tim?q=cot+thu+29");
  chk("Tìm được chữ nằm ở cột xa", await co(lan, "Lịch nộp thử"));

  const w = new JSZip(), p = (c) => `<w:p><w:r><w:t>${c}</w:t></w:r></w:p>`;
  w.file("[Content_Types].xml", '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  w.file("_rels/.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  w.file("word/document.xml", `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:tbl><w:tr><w:tc>${Array.from({ length: 150 }, (_, i) => p(`Việc số ${i + 1}.`)).join("")}</w:tc><w:tc>${p("Dòng trên") + p("Dòng dưới")}</w:tc></w:tr></w:tbl></w:body></w:document>`);
  const d = await dang("Bảng việc dài thử", "bang.docx", await w.generateAsync({ type: "nodebuffer" }));
  chk("Word: hàng cao hơn một trang không mất dòng nào", Array.from({ length: 150 }, (_, i) => `Việc số ${i + 1}.`).every((c) => d.chu.includes(c)));
  chk("Word: hai đoạn trong một ô không dính chữ vào nhau", !d.chu.includes("trênDòng"));

  await lan.goto(`/tai-lieu/${d.id}/nguoi-xem`);
  await lan.getByLabel("Bảo mật cao").check();
  await hop(lan).getByLabel("Phòng Hành chính").first().check();
  await hop(lan).getByRole("button", { name: /^Xong/ }).click();
  await nut(lan, "Lưu").click();
  await nut(lan, "Vẫn lưu").click();
  await co(lan, "Đã lưu người được xem");
  await lan.goto(`/tai-lieu/${d.id}/lich-su`);
  await nut(lan, "Lấy lại").first().click();
  await hop(lan).getByRole("button", { name: "Lấy lại", exact: true }).click();
  chk("Bảo mật cao vẫn lấy lại được bản Word cũ", await co(lan, "Đã đăng phiên bản 3"));
  await lan.goto(`/tai-lieu/${d.id}`);
  chk("Bản lấy lại xem được, có phiên xem", (await co(lan, "Phiên xem còn")) && (await lan.locator("[data-trinh-xem=xong]").waitFor().then(() => true, () => false)));
});

await nhom("Cài app", async () => {
  const c = await b.newContext({ baseURL: G, viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.0.0 Mobile/15E148 Safari/604.1" });
  const i = await c.newPage();
  await i.goto("/dang-nhap");
  await nut(i, "Cài app vào điện thoại").click();
  chk("iPhone hiện chỉ dẫn", await co(i, "Kéo xuống, chọn Thêm vào MH chính."));
  await nut(i, "Đã hiểu").click();
  await i.reload();
  chk("Mở bằng trình duyệt thì lần sau vẫn còn nút", await co(i, "Cài app vào điện thoại"));
  await i.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  await i.reload();
  await i.waitForLoadState("networkidle");
  chk("Mở từ app đã cài thì không có nút", await khong(i, "Cài app vào điện thoại"));
  const a = await may(390);
  await a.goto("/dang-nhap");
  await a.waitForLoadState("networkidle");
  chk("Máy không mời cài thì không có nút", await khong(a, "Cài app vào điện thoại"));
  await a.evaluate(() => { const e = new Event("beforeinstallprompt", { cancelable: true }); e.prompt = async () => { window.daGoi = true; return { outcome: "accepted" }; }; dispatchEvent(e); });
  await nut(a, "Cài app vào điện thoại").click();
  await nut(a, "Cài app vào điện thoại").waitFor({ state: "detached" });
  chk("Android bấm một lần là gọi khung cài của máy, xong thì ẩn nút", await a.evaluate(() => window.daGoi));
});

await nhom("Hiệu ứng khi chờ", async () => {
  const p = await vao("mai"), thanh = p.locator(".thanh-cho");
  // Giữ mọi câu trả lời của máy chủ lại cho đến khi mở, để thấy đúng lúc đang chờ
  let mo = () => {};
  const giu = async () => {
    const cho = new Promise((r) => (mo = r));
    await p.unroute("**/*");
    await p.route("**/*", async (r) => (r.request().resourceType() === "fetch" || r.request().method() === "POST" || r.request().isNavigationRequest() ? (await cho, r.continue()) : r.continue()));
  };
  const xem = async (ten, bam, dau) => {
    await giu();
    await bam();
    const chay = await thanh.and(p.locator("[data-chay]")).waitFor({ state: "attached" }).then(() => true, () => false);
    chk(`${ten}: thanh chờ chạy`, chay);
    if (dau) chk(`${ten}: đúng chỗ vừa bấm có dấu`, await dau.evaluate((e) => e.hasAttribute("data-cho")).catch(() => false));
    mo();
    await p.waitForFunction(() => !document.querySelector(".thanh-cho[data-chay], [data-cho]"));
    chk(`${ten}: xong thì hết`, true);
  };
  await p.goto("/viec");
  const muc = p.locator('main a[href="/viec/da-dang"]').first();
  await xem("Mở một mục", () => muc.click(), muc);
  await p.waitForURL((u) => u.pathname === "/viec/da-dang");
  await giu();
  await p.evaluate(() => history.back());
  chk("Nút quay lại: trang cũ hiện ngay, không phải chờ máy chủ", await muc.waitFor().then(() => true, () => false));
  mo();
  chk("Nút quay lại: thanh chờ không kẹt", await p.waitForFunction(() => !document.querySelector("[data-chay], [data-cho]")).then(() => true, () => false));
  await p.goto("/tat-ca");
  await xem("Lọc danh sách", () => p.getByLabel("Lọc theo loại").selectOption({ index: 1 }), p.getByLabel("Lọc theo loại"));
  await xem("Gõ ô tìm", () => p.getByLabel("Tìm tài liệu").fill("quy"));
  await p.goto("/tai-khoan");
  await xem("Đổi ngôn ngữ", () => p.getByLabel("Ngôn ngữ").last().selectOption("en"), p.getByLabel("Ngôn ngữ").last());
  await p.getByLabel("Language").last().selectOption("vi");
  await p.getByRole("heading", { name: "Tài khoản" }).waitFor();
  await p.goto("/tai-khoan/sua");
  await xem("Lưu", () => nut(p, "Lưu").click(), nut(p, "Lưu"));
  await p.goto("/tai-khoan");
  const tab = p.getByRole("link", { name: "Tài khoản", exact: true }).first();
  await tab.click();
  await p.waitForTimeout(200);
  chk("Bấm lại trang đang mở thì không chờ mãi", (await p.locator("[data-chay], [data-cho]").count()) === 0);
  // Trang đang rời đi thì không hỏi được từ ngoài, nên để trang tự ghi lại điều đã thấy
  await p.evaluate(() => new MutationObserver(() => document.querySelector(".thanh-cho[data-chay]") && document.querySelector("button[data-cho]") && sessionStorage.setItem("thay", "1")).observe(document.body, { subtree: true, attributes: true }));
  mo();
  await nut(p, "Đăng xuất").last().click();
  await p.waitForURL((u) => u.pathname === "/dang-nhap");
  chk("Đăng xuất: thanh chờ chạy và nút có dấu", await p.evaluate(() => sessionStorage.getItem("thay") === "1"));
  await xem("Đăng nhập", () => nhap(p, "mai"), p.locator("form button.nut-chinh"));
});

await nhom("Tải nhanh", async () => {
  const p = await vao("nam");
  const tab = (ten) => p.locator("nav:visible a", { hasText: ten }).first();
  const toi = (d) => p.waitForFunction((x) => location.pathname === x && !document.querySelector(".xuong-song"), d);
  await p.goto("/");
  await p.waitForLoadState("networkidle");
  const goi = [];
  p.on("request", (r) => r.url().includes("_rsc") && goi.push(r.url()));
  for (const [ten, d] of [["Phòng", "/phong"], ["Tài khoản", "/tai-khoan"], ["Phòng", "/phong"], ["Trang chủ", "/"]]) {
    await tab(ten).click();
    await toi(d);
  }
  chk("Chuyển giữa các trang chính không phải gọi lại máy chủ", goi.length === 0, `${goi.length} lần`);
  const so = async () => Number(((await tab("Thông báo").innerText()).match(/\d+/) ?? [0])[0]);
  const truoc = await so();
  await tab("Thông báo").click();
  await toi("/thong-bao");
  await nut(p, "Đánh dấu tất cả đã đọc").click();
  await nut(p, "Đánh dấu tất cả đã đọc").waitFor({ state: "detached" });
  const sau = await so();
  chk("Đọc hết thông báo thì số đỏ giảm ngay", sau < truoc, `${truoc} → ${sau}`);
  await tab("Trang chủ").click();
  await toi("/");
  chk("Về trang chủ không hiện lại số cũ", (await so()) === sau);
  await p.goto("/tai-khoan");
  const ten = p.locator("main");
  await p.waitForLoadState("networkidle");
  await p.goto("/tai-khoan/sua");
  // Sửa yêu cầu trên đường đi, vì ô nhập chỉ cho gõ 200 ký tự
  await p.route("**/tai-khoan/sua", (r) => r.request().method() === "POST" ? r.continue({ postData: r.request().postData().replace("dai@thu.vn", `a@${".".repeat(200_000)}@`) }) : r.continue());
  await p.locator("#email").fill("dai@thu.vn");
  const tu = Date.now();
  await nut(p, "Lưu").click();
  chk("Email dài bất thường bị từ chối ngay, máy chủ không đứng", (await co(p, "Email chưa đúng")) && Date.now() - tu < 3000, `${Date.now() - tu}ms`);
  await p.unroute("**/tai-khoan/sua");
  await p.goto("/tai-khoan/sua");
  await p.locator("#dc").fill("Số 9, đường Mới");
  await nut(p, "Lưu").click();
  await toi("/tai-khoan");
  chk("Vừa lưu xong thì thấy ngay nội dung mới", await co(ten, "Số 9, đường Mới"));
});

await nhom("Thông báo và phân trang", async () => {
  const p = await may(414);
  await p.goto("/dang-nhap");
  await nhap(p, "mai");
  await p.waitForURL((u) => u.pathname === "/");
  const chua = p.locator("[data-tin=chua]"), so = async () => Number((await p.getByRole("link", { name: /^(Chưa đọc|Unread) \(/ }).innerText()).match(/\d+/)[0]);
  await p.goto("/thong-bao");
  const dau = await so();
  await p.reload();
  chk("Chỉ mở trang Thông báo thì tin chưa thành đã đọc", dau > 0 && (await so()) === dau && (await chua.count()) === dau, `${dau}`);
  const xoa = p.getByRole("link", { name: /Nam đã xóa tài liệu Lịch trực điểm trường/ });
  await xoa.click();
  await p.waitForURL("**/kho/**");
  chk("Bấm tin bị xóa thì mở đúng tài liệu, có nút", (await co(p, "Lịch trực điểm trường")) && (await p.getByRole("button", { name: /đăng lại|Hủy đề nghị/ }).isVisible()));
  await p.goto("/thong-bao");
  chk("Tin vừa bấm thành đã đọc, tin khác vẫn chưa đọc", (await so()) === dau - 1 && (await xoa.getAttribute("data-tin")) === "da");
  const tl = p.locator('[data-tin=chua][href^="/tai-lieu/"]:not([href*="/nhat-ky"])').first(), dia = await tl.getAttribute("href");
  await p.goto(dia.split("?")[0]);
  await p.locator("[data-trinh-xem=xong]").waitFor();
  await p.waitForTimeout(800);
  await p.goto("/thong-bao");
  chk("Mở tài liệu từ chỗ khác thì tin về tài liệu đó cũng là đã đọc", (await so()) === dau - 2);
  await p.getByRole("link", { name: /^Chưa đọc \(/ }).click();
  await p.waitForURL("**loc=chua");
  chk("Lọc Chưa đọc chỉ còn tin chưa đọc", await p.waitForFunction((n) => document.querySelectorAll("[data-tin=chua]").length === n && !document.querySelector("[data-tin=da]"), dau - 2).then(() => true, () => false));
  for (const d of ["/", "/thong-bao", "/viec", `/phong/${NUOC}`]) {
    await p.goto(d);
    for (const g of await p.locator("details.giai-thich summary").all()) {
      await g.click();
      const o = await p.locator("details.giai-thich[open] p").boundingBox();
      chk(`Lời giải thích nằm gọn trong màn hình ở ${d}`, o.x >= 0 && o.x + o.width <= 414, JSON.stringify(o));
    }
    await p.locator("body").click({ position: { x: 5, y: 300 } });
    chk(`Bấm ra ngoài thì đóng ở ${d}`, (await p.locator("details.giai-thich[open]").count()) === 0);
  }
  await ha.goto("/viec/thanh-vien");
  const dong = ha.locator("tbody tr"), dau1 = await dong.first().innerText();
  chk("Danh sách dài được chia trang", (await dong.count()) === 12);
  await ha.getByRole("button", { name: "Trang 2" }).click();
  chk("Sang trang 2 hiện người khác", await ha.waitForFunction((x) => document.querySelector("tbody tr")?.innerText !== x && location.search.includes("trang=2"), dau1).then(() => true, () => false));
  const nguoi = await dong.first().innerText();
  await dong.first().getByRole("link").first().click();
  await ha.waitForURL(/thanh-vien\/[0-9a-f-]{36}/);
  await ha.goBack();
  chk("Mở một người rồi quay lại vẫn ở trang 2", await ha.waitForFunction((x) => document.querySelector("tbody tr")?.innerText === x, nguoi).then(() => true, () => false));
  await ha.getByLabel("Tìm thành viên").fill("mai");
  chk("Tìm thì tìm trong mọi trang", await co(ha.locator("tbody"), /^Mai$/));
});

await nhom("Nút quay lại", async () => {
  // Mỗi dòng: người, các bước đi (địa chỉ mở đầu rồi đuôi của link cần bấm), các trang nút quay lại phải dẫn về, và cỡ màn hình nếu link chỉ có ở một cỡ
  const D = `/tai-lieu/${CHUPANH}`;
  const DUONG = [
    ["mai", ["/viec/da-dang", `${D}/theo-doi`], ["/viec/da-dang", "/viec"], 1280],
    ["mai", ["/viec/da-dang", `${D}/lich-su`], ["/viec/da-dang"], 1280],
    ["mai", ["/viec/da-dang", `${D}/nguoi-xem`], ["/viec/da-dang"], 1280],
    ["mai", ["/viec/da-dang", `${D}/sua`], ["/viec/da-dang"]],
    ["mai", ["/viec/da-dang", `/tai-lieu/${KHAOSAT}/nhat-ky`], ["/viec/da-dang"], 1280],
    ["mai", ["/viec/da-dang", `${D}?tu=viec`, `${D}/xoa`], [`${D}?tu=viec`, "/viec/da-dang", "/viec"]],
    ["mai", ["/viec/da-dang", `${D}?tu=viec`, `${D}/lich-su`, `${D}?ban=2`], [`${D}/lich-su`, `${D}?tu=viec`, "/viec/da-dang"], 1280],
    ["mai", ["/thong-bao", `/tai-lieu/${ANTOAN}?tu=thong-bao`], ["/thong-bao"]],
    ["mai", ["/tat-ca?trang=2", "/tai-lieu/"], ["/tat-ca?trang=2", "/"]],
    ["mai", ["/tim?q=tam+ung", "/tai-lieu/"], ["/tim?q=tam+ung", "/"]],
    ["mai", ["/phong", `/phong/${NUOC}`, "/loai/huong_dan", "/tai-lieu/"], ["/loai/huong_dan", `/phong/${NUOC}`, "/phong"], 390],
    ["mai", ["/viec", "/viec/nhap", "/viec/dang?nhap="], ["/viec/nhap", "/viec"]],
    ["mai", ["/viec", "/viec/dang"], ["/viec"]],
    ["mai", ["/tai-khoan", "/tai-khoan/sua"], ["/tai-khoan"]],
    ["nam", ["/phong", `/phong/${NUOC}`, `/phong/${NUOC}/thanh-vien`], [`/phong/${NUOC}`, "/phong"]],
    ["nam", ["/phong", `/phong/${NUOC}`, `/phong/${NUOC}/sua`], [`/phong/${NUOC}`]],
    ["quantri", ["/viec/thanh-vien?trang=2", "/viec/thanh-vien/0"], ["/viec/thanh-vien?trang=2", "/viec"]],
    ["quantri", ["/viec/thanh-vien", "/viec/thanh-vien/nhat-ky"], ["/viec/thanh-vien", "/viec"]],
    ["quantri", ["/viec", "/viec/phong", `/viec/phong/${NUOC}`], ["/viec/phong", "/viec"]],
    ["quantri", ["/viec", "/viec/loai"], ["/viec"]],
  ];
  // Điện thoại là mũi tên, máy tính là mục ngay trước trong đường dẫn
  const lui = (p) => p.locator('main a[aria-label^="Quay lại"]:visible, main nav[aria-label="Đường dẫn"]:visible li:nth-last-child(2) a');
  const dan = (p, c) => p.locator('main nav[aria-label="Đường dẫn"] ol').filter({ hasText: new RegExp(`^${c.replaceAll(" > ", "")}$`) }).waitFor().then(() => true, () => false);
  const o = (p) => { const u = new URL(p.url()); return u.pathname + u.search; };
  for (const rong of [1280, 390]) {
    const may = { mai: await vao("mai", undefined, rong), nam: await vao("nam", undefined, rong), quantri: await vao("quantri", undefined, rong) };
    for (const [ai, di, ve, chi] of DUONG) {
      if (chi && chi !== rong) continue;
      const p = may[ai], sai = [];
      await p.goto(di[0]);
      try {
        for (const d of di.slice(1)) {
          const l = p.locator(`main a[href*="${d}"]:visible`).first(), h = await l.getAttribute("href");
          await l.click();
          await p.waitForURL((u) => u.pathname + u.search === h);
        }
        for (const v of ve) {
          const ten = await lui(p).evaluate((a) => a.ariaLabel ?? a.textContent);
          await lui(p).click();
          await p.waitForURL((u) => (u.pathname + u.search).endsWith(v)).catch(() => sai.push(`${ten} về ${o(p)}, cần ${v}`));
          if (sai.length) break;
        }
      } catch (e) { sai.push(`kẹt ở ${o(p)}: ${String(e).slice(0, 160)}`); }
      chk(`Quay lại đúng (${ai}, ${rong}): ${di.map((x) => x.replace(/0000000\d-[0-9a-f-]+/, "…")).join(" → ")}`, !sai.length, sai.join("; "));
    }
  }
  const p = await vao("mai");
  await p.goto("/viec/da-dang");
  await p.locator(`main a[href="${D}/theo-doi"]:visible`).click();
  await p.waitForURL("**/theo-doi");
  chk("Đường dẫn đi từ tab của menu", await dan(p, "Việc của tôi > Đã xuất bản > Theo dõi xác nhận"));
  await p.reload();
  chk("Tải lại trang vẫn nhớ", await dan(p, "Việc của tôi > Đã xuất bản > Theo dõi xác nhận"));
  await p.goto(`/phong/${NUOC}`);
  await p.locator('main a[href*="/tai-lieu/"]:visible').first().click();
  await p.waitForURL("**/tai-lieu/**");
  chk("Đi từ trang phòng thì đường dẫn ghi tên phòng", await dan(p, "Phòng > Dự án Nước sạch > Tài liệu"));
  const q = await vao("mai");
  await q.goto("/tat-ca");
  await q.goto(`${D}/theo-doi`);
  chk("Gõ thẳng địa chỉ thì có đường dẫn mặc định, không theo dấu đường cũ", await dan(q, "Việc của tôi > Đã xuất bản > Tài liệu > Theo dõi xác nhận"));
  await q.locator('main nav[aria-label="Đường dẫn"] a').first().click();
  chk("Bấm mục đầu của đường dẫn thì về tab", await q.waitForURL("**/viec").then(() => true, () => false));
});

await nhom("Không mất chữ đang viết", async () => {
  const p = await vao("mai"), D = `/tai-lieu/${CHUPANH}/sua`, ten = p.getByLabel("Tên tài liệu");
  let hoi = 0, dongY = false;
  p.on("dialog", (d) => (hoi++, dongY ? d.accept() : d.dismiss()));
  await p.goto(D);
  await p.getByRole("tab", { name: "Gửi file" }).click();
  await p.getByRole("tab", { name: "Viết trong app" }).click();
  await lienKet(p, "Hủy").click();
  await p.waitForURL((u) => u.pathname !== D);
  chk("Đổi thẻ rồi quay lại chưa phải là thay đổi, bấm Hủy không bị hỏi", hoi === 0, `${hoi}`);
  await p.goto(D);
  await ten.fill("Tên đang sửa dở");
  await p.getByRole("navigation", { name: "Menu chính" }).getByRole("link", { name: "Trang chủ" }).click();
  await p.waitForTimeout(500);
  chk("Đang sửa dở mà bấm menu thì app hỏi, không rời thì chữ còn nguyên", hoi === 1 && p.url().endsWith(D) && (await ten.inputValue()) === "Tên đang sửa dở", `${hoi}`);
  await lienKet(p, "Hủy").click();
  await p.waitForTimeout(300);
  chk("Bấm Hủy cũng hỏi đúng một lần", hoi === 2 && p.url().endsWith(D), `${hoi}`);
  await nut(p, "Chèn link").click();
  chk("Mở hộp Chèn link thì con trỏ ở ô địa chỉ", await p.evaluate(() => document.activeElement?.id === "soan-link"));
  await p.keyboard.press("Escape");
  await p.evaluate(() => history.back());
  await p.waitForTimeout(500);
  chk("Bấm nút quay lại của trình duyệt cũng hỏi, không rời thì chữ còn nguyên", hoi === 3 && p.url().endsWith(D) && (await ten.inputValue()) === "Tên đang sửa dở", `${hoi} ${p.url()}`);
  dongY = true;
  await p.getByRole("navigation", { name: "Menu chính" }).getByRole("link", { name: "Trang chủ" }).click();
  chk("Đồng ý rời thì sang trang khác, không hỏi thêm", await p.waitForURL((u) => u.pathname === "/").then(() => hoi === 4, () => false), `${hoi}`);
  await p.goto("/viec/da-dang");
  await p.goto(D);
  await ten.fill("Tên đang sửa dở");
  await p.waitForTimeout(200);
  await p.evaluate(() => history.back());
  chk("Đồng ý rời bằng nút quay lại thì về đúng trang trước", await p.waitForURL("**/viec/da-dang").then(() => hoi === 5, () => false), `${hoi} ${p.url()}`);
  await p.goto(`/tai-lieu/${ANTOAN}`);
  await nut(p, "Báo lỗi").click();
  const o = hop(p).locator("textarea");
  await o.fill("Chữ đang gõ");
  const k = await o.boundingBox();
  await p.mouse.move(k.x + 60, k.y + 15);
  await p.mouse.down();
  await p.mouse.move(15, 15, { steps: 4 });
  await p.mouse.up();
  chk("Kéo chuột bôi đen ra ngoài hộp thì hộp vẫn mở, chữ còn", (await hop(p).count()) === 1 && (await o.inputValue()) === "Chữ đang gõ");
  await p.mouse.click(15, 15);
  await p.waitForTimeout(200);
  chk("Bấm ra nền thì hộp đóng", (await hop(p).count()) === 0);
  await p.goto("/thong-bao?loc=chua&trang=9");
  chk("Trang thông báo không còn tin thì về trang cuối còn tin", (await khong(p, "Bạn đã đọc hết thông báo.")) && (await p.locator("[data-tin=chua]").count()) > 0);
  await qt.goto("/viec/da-dang");
  chk("Quản trị viên không ở phòng nào khác vẫn có nút Đăng tài liệu, vì đăng được vào phòng Chung", await qt.locator('main a[href="/viec/dang"]').first().waitFor().then(() => true, () => false));
});

await nhom("Hết phiên khi đang viết", async () => {
  const p = await vao("mai"), D = `/tai-lieu/${CHUPANH}/sua`, ten = p.getByLabel("Tên tài liệu"), CAU = "Bạn có một tài liệu đang viết dở";
  const truoc = (await nam.request.get(`/tai-lieu/${CHUPANH}`).then((r) => r.text())).includes("Tên giữ lại");
  await p.goto(D);
  const cu = await ten.inputValue();
  await ten.fill("Tên giữ lại sau hết phiên");
  await p.context().clearCookies();
  await nut(p, "Lưu và xuất bản").click();
  await p.waitForURL(/\/dang-nhap/);
  chk("Hết phiên khi đang sửa thì về trang đăng nhập, báo có tài liệu viết dở", await co(p, CAU));
  await nhap(p, "mai");
  await p.waitForURL((u) => u.pathname === D);
  chk("Đăng nhập lại thì mở tiếp đúng tài liệu, chữ còn nguyên", (await co(p, "Bạn đang viết dở tài liệu này")) && (await ten.inputValue()) === "Tên giữ lại sau hết phiên");
  await nut(p, "Đã lưu").waitFor();
  await nam.goto(`/tai-lieu/${CHUPANH}`);
  chk("App chỉ lưu, chưa xuất bản khi chưa bấm", !truoc && (await h1(nam)).includes(cu) && (await khong(nam, "Tên giữ lại sau hết phiên")));
  await p.reload();
  chk("Tải lại trang thì phần đã giữ nằm trong thay đổi chưa xuất bản", (await ten.inputValue()) === "Tên giữ lại sau hết phiên");

  await p.goto("/viec/dang");
  await ten.fill("Bài mới viết dở");
  await p.locator("[contenteditable]").fill("Đoạn đang viết");
  await p.context().clearCookies();
  await nut(p, "Lưu bản nháp").click();
  await p.waitForURL(/\/dang-nhap/);
  await nhap(p, "mai");
  await p.waitForURL((u) => u.pathname === "/viec/dang");
  chk("Tài liệu mới viết dở cũng còn đủ tên và nội dung", (await co(p, "Bạn đang viết dở tài liệu này")) && (await ten.inputValue()) === "Bài mới viết dở" && (await p.locator("[contenteditable]").innerText()).includes("Đoạn đang viết"));
  await co(p, /^Đã lưu bản nháp lúc/);
  await p.goto("/viec/nhap");
  chk("Tài liệu mới viết dở nằm ở bản nháp, chưa đăng", await co(p, "Bài mới viết dở"));

  await p.goto("/viec/dang");
  await ten.fill("Chuyện riêng của Mai");
  await p.context().clearCookies();
  await nut(p, "Lưu bản nháp").click();
  await p.waitForURL(/\/dang-nhap/);
  await nhap(p, "lan");
  await p.waitForURL((u) => u.pathname !== "/dang-nhap");
  await p.goto("/viec/dang");
  chk("Người khác đăng nhập ở thẻ đó không thấy phần viết dở", (await ten.inputValue()) === "" && (await p.evaluate(() => sessionStorage.length === 0 || !JSON.stringify(sessionStorage).includes("Chuyện riêng"))));
  await p.context().close();
});

await nhom("Nhớ tắt thông báo", async () => {
  const p = await vao("mai"), l = await vao("lan"), TEN = "Tài liệu không báo";
  await dangMoi(p, TEN, /^Chung/);
  const D = `${new URL(p.url()).pathname}/sua`, cong = p.getByRole("switch", { name: "Gửi thông báo" });
  await p.goto(D);
  await p.locator("[contenteditable]").fill("Nội dung đã sửa");
  await p.getByLabel(/^Đổi gì/).fill("Sửa lỗi gõ");
  await cong.click();
  await nut(p, "Lưu thay đổi").click();
  await co(p, "Đã lưu thay đổi");
  await p.goto(D);
  chk("Tắt Gửi thông báo rồi lưu, mở lại vẫn tắt", (await cong.getAttribute("aria-checked")) === "false");
  await nut(p, "Xuất bản").click();
  chk("Xuất bản sau khi mở lại", await co(p, /xuất bản thay đổi|Đã đăng phiên bản 2/));
  await l.goto("/thong-bao");
  chk("Không ai nhận thông báo", await khong(l, new RegExp(TEN)));
  await p.context().close(), await l.context().close();
});

await nhom("Tìm trong nhật ký", async () => {
  const p = await vao("nam"), D = `/tai-lieu/${KHAOSAT}`, o = p.getByLabel("Tìm theo mã truy vết trên dấu chìm");
  const l = await vao("mai");
  await l.goto(D);
  await l.getByLabel("Trang 1 trên 1").waitFor();
  await p.goto(`${D}/nhat-ky`);
  const ma = (await p.locator("table.bang tbody").last().innerText()).match(/\b[A-Z0-9]{6}\b/)[0];
  await o.fill(ma.toLowerCase());
  chk("Tìm mã truy vết ở máy chủ, gõ chữ thường cũng được", (await co(p, "1 dòng khớp")) && p.url().includes(`q=${ma.toLowerCase()}`));
  await p.reload();
  chk("Tải lại trang vẫn giữ chữ đang tìm", (await o.inputValue()) === ma.toLowerCase() && (await co(p, "1 dòng khớp")));
  await o.fill("khongcoma");
  chk("Không có thì báo không khớp", await co(p, "Không có dòng nào khớp"));
  await o.fill("");
  chk("Xóa chữ thì hiện lại đủ", await p.waitForURL((u) => !u.search).then(() => co(p, ma), () => false));
  await p.context().close(), await l.context().close();
});

await nhom("Quản lý tài liệu", async () => {
  const VIEC = ["Lịch sử phiên bản", "Người xem", "Theo dõi xác nhận", "Đổi người phụ trách"];
  for (const rong of [320, 390, 1280]) {
    const p = await vao("nam", MK, rong);
    await p.goto(`/tai-lieu/${CHUPANH}`);
    const thay = await p.locator(".muc-viec").allInnerTexts();
    chk(`Màn ${rong}px: đủ việc quản lý, đúng thứ tự`, VIEC.every((x) => thay.some((y) => y.trim() === x)) && (await lienKet(p, "Sửa tài liệu").count()) === 1 && (await lienKet(p, "Xóa tài liệu").count()) === 1, thay.join());
    const cao = await p.locator(".muc-viec").evaluateAll((ds) => ds.map((d) => [d.getBoundingClientRect().height, d.scrollWidth - d.clientWidth]));
    chk(`Màn ${rong}px: dòng đủ cao để chạm, chữ không tràn`, cao.every(([h, tran]) => h >= 48 && tran <= 0), JSON.stringify(cao));
    await p.getByRole("button", { name: "Đổi người phụ trách" }).click();
    chk(`Màn ${rong}px: mở được hộp Chọn người phụ trách`, await co(hop(p), "Người phụ trách mới"));
    await p.keyboard.press("Escape");
    await lienKet(p, "Lịch sử phiên bản").click();
    chk(`Màn ${rong}px: vào được Lịch sử phiên bản`, await p.waitForURL(/lich-su/).then(() => true, () => false));
    await p.context().close();
  }
  await oanh.goto(`/tai-lieu/${ANTOAN}`);
  chk("Người không quản lý không thấy nhóm này", (await oanh.locator(".muc-viec").count()) === 0);
});

await nhom("Khóa Bảo mật cao", async () => {
  const p = await vao("mai"), LUU_Y = /Khi tài liệu đã ở mức Bảo mật cao/, CHI = "Phòng và người được xem";
  await p.goto("/viec/dang");
  chk("Chưa chọn Bảo mật cao thì chưa có lưu ý", await khong(p, LUU_Y));
  await p.getByLabel(/^Bảo mật cao/).check();
  await p.keyboard.press("Escape");
  chk("Chọn Bảo mật cao thì hiện lưu ý trước khi đăng", await co(p, LUU_Y));
  await p.getByLabel(/^Giới hạn/).check();
  chk("Chọn mức khác thì lưu ý mất", await khong(p, LUU_Y));
  await p.goto(`/tai-lieu/${KHAOSAT}/nguoi-xem`);
  chk("Trang Người được xem của tài liệu Bảo mật cao chỉ để xem", (await co(p, CHI)) && (await co(p, "Dự án Nước sạch")) && (await nut(p, "Lưu").count()) === 0 && (await p.getByRole("button", { name: /^Bỏ |Thêm, bớt/ }).count()) === 0);
  chk("Tài liệu đã khóa không còn hiện ba mức để chọn", (await p.locator("input[name=pv]").count()) === 0);
  await p.goto(`/tai-lieu/${KHAOSAT}/sua`);
  chk("Trang Sửa khóa phòng, mức xem và người xem", (await co(p, CHI)) && (await p.locator("#phong").isDisabled()) && (await p.locator("input[name=pv]").count()) === 0);
  await p.getByLabel("Tên tài liệu").fill("Ghi chú khảo sát hộ dân, sửa tên");
  await nut(p, "Lưu và xuất bản").click();
  chk("Vẫn sửa được tên và nội dung", await co(p, "Đã xuất bản thay đổi"));
  await dangMoi(p, "Mật cần hỏi lại", /^Bảo mật cao/, ["Lan"], async () => {
    chk("Đăng Bảo mật cao thì hỏi lại, nêu người được xem", (await co(hop(p), "Đăng tài liệu Bảo mật cao?")) && (await co(hop(p), /^Lan/)));
    await nut(p, "Xem lại").click();
    await p.waitForTimeout(400);
    chk("Bấm Xem lại thì chưa đăng", p.url().includes("/viec/dang"));
    await nut(p, "Lưu và đăng tài liệu").click();
    await nut(p, "Vẫn đăng").click();
  });
  await dangMoi(p, "Chuyển lên mật", /^Giới hạn/, ["Lan"]);
  // Trang mở từ trước lúc khóa: máy chủ phải chặn
  const X = `${new URL(p.url()).pathname}/nguoi-xem`, cu = await p.context().newPage();
  await cu.goto(X), await p.goto(X);
  await p.getByLabel(/^Bảo mật cao/).check();
  await hop(p).getByRole("button", { name: /^Xong/ }).click();
  chk("Đổi từ Giới hạn sang Bảo mật cao cũng có lưu ý", await co(p, LUU_Y));
  await nut(p, "Lưu").click();
  chk("Lưu sang Bảo mật cao thì hỏi lại, nêu người được xem", (await co(hop(p), "Chuyển tài liệu sang Bảo mật cao?")) && (await co(hop(p), /^Lan/)));
  await nut(p, "Vẫn lưu").click();
  await co(p, "Đã lưu người được xem");
  await cu.getByLabel(/^Chung/).check();
  await cu.getByLabel("Tôi hiểu ai sẽ thấy tài liệu").check();
  await nut(cu, "Lưu").click();
  chk("Lưu từ trang mở trước lúc khóa thì bị từ chối", await co(cu, /Có người khác vừa lưu|đã đăng thì không đổi được/));
  await cu.goto(X);
  chk("Tài liệu vẫn ở mức Bảo mật cao", (await co(cu, CHI)) && (await cu.locator("input[name=pv]").count()) === 0);
  await p.context().close();
});

await nhom("Đọc trước", async () => {
  const p = await vao("oanh"), muc = (so) => p.locator("ol li").nth(so), chuaDoc = (so) => muc(so).getByText("Chưa đọc", { exact: true });
  const soThe = async () => Number((await p.locator("main a", { hasText: "Phòng Nhân sự" }).first().innerText()).match(/Chưa đọc (\d+)/)?.[1] ?? 0);
  await lienKet(p, "Phòng").first().click();
  await p.locator("main a", { hasText: "Phòng Nhân sự" }).first().waitFor();
  const truoc = await soThe(), chua = [];
  await p.locator("main a", { hasText: "Phòng Nhân sự" }).first().click();
  await p.getByRole("heading", { name: /^Đọc trước/ }).waitFor();
  for (let i = 0; i < (await p.locator("ol li").count()); i++) if (await chuaDoc(i).count()) chua.push(i);
  chk("Dữ liệu mẫu có hai tài liệu Đọc trước chưa đọc", chua.length === 2);
  // Quay lại ngay, trước khi app kịp ghi lượt mở
  const cham = async (r) => (r.request().method() === "POST" && (await new Promise((x) => setTimeout(x, 1000))), r.continue());
  await p.route("**/tai-lieu/**", cham);
  const ghi = p.waitForRequest((r) => r.method() === "POST" && r.url().includes("/tai-lieu/"));
  await muc(chua[0]).getByRole("link").click();
  await ghi;
  await p.goBack();
  chk("Quay lại ngay lúc đang mở thì trang phòng vẫn tự đổi thành Đã đọc", await muc(chua[0]).getByText("Đã đọc", { exact: true }).waitFor().then(() => true, () => false));
  await p.unroute("**/tai-lieu/**", cham);
  for (const i of chua.slice(1)) {
    await muc(i).getByRole("link").click();
    await p.locator("[data-trinh-xem=xong]").waitFor({ timeout: 20000 });
    await p.goBack();
    chk("Mở tài liệu Đọc trước rồi quay lại thì thành Đã đọc, không cần tải lại trang", await muc(i).getByText("Đã đọc", { exact: true }).waitFor().then(() => true, () => false));
  }
  await lienKet(p, "Phòng").first().click();
  await p.waitForURL((u) => u.pathname === "/phong");
  chk("Số chưa đọc trên thẻ phòng giảm theo", await p.waitForTimeout(800).then(soThe) === truoc - chua.length, `trước ${truoc}`);
  await p.context().close();
});

await nhom("Vừa mọi cỡ màn hình", async () => {
  for (const rong of [320, 1152]) {
    const p = await vao("mai", undefined, rong);
    await p.goto(`/tai-lieu/${CHUPANH}/xoa`);
    await p.locator("main p").first().evaluate((e) => (e.textContent = "Tenrấtdàikhôngcódấucách".repeat(9)));
    const thua = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    chk(`Chữ rất dài không có dấu cách không đẩy trang ra ngoài màn hình (${rong})`, thua <= 0, `thừa ${thua}px`);
  }
  for (const rong of [320, 768, 1024, 1152]) {
    for (const [ai, ds] of [["mai", ["/viec/da-dang", "/viec/da-xoa", `/tai-lieu/${CHUPANH}/lich-su`, "/tat-ca"]], ["quantri", ["/viec/thanh-vien", "/viec/phong", "/viec/bang-quan-tri", "/viec/bang-quan-tri?muc=phong", "/viec/bang-quan-tri?muc=tai-lieu"]]]) {
      const p = await vao(ai, undefined, rong);
      for (const d of ds) {
        await p.goto(d);
        await p.locator("main h1").waitFor();
        const thua = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        chk(`Không phải kéo ngang (${rong}): ${d.replace(CHUPANH, "…")}`, thua <= 0, `thừa ${thua}px`);
      }
    }
  }
  for (const rong of [1440, 1920, 2560]) {
    const r = await vao("mai", undefined, rong);
    const do1 = (o) => r.locator(o).first().evaluate((e) => Math.round(e.getBoundingClientRect().width));
    await r.goto(`/tai-lieu/${CHUPANH}`);
    await r.locator('[data-trinh-xem="xong"] canvas').first().waitFor();
    await r.waitForTimeout(300);
    const giay = await do1('[data-trinh-xem="xong"] div.relative');
    chk(`Trang giấy giữ cỡ chuẩn (${rong})`, Math.abs(giay - 794) <= 1, `${giay}px`);
    await r.goto("/viec/da-dang");
    await r.locator("table.bang").waitFor();
    const bang = await do1("table.bang"), dung = Math.min(rong - 250, 1670) - 80;
    chk(`Bảng rộng hết chỗ, tối đa 1590px (${rong})`, Math.abs(bang - dung) <= 1, `${bang}px, cần ${dung}px`);
  }
  const p = await vao("mai");
  await p.goto("/viec/dang");
  await p.getByLabel("Tên tài liệu").fill("Thiếu nội dung");
  await p.getByLabel("Loại tài liệu").selectOption({ label: "Hướng dẫn" });
  await p.getByLabel("Thuộc phòng", { exact: true }).selectOption({ label: "Dự án Nước sạch" });
  await p.getByLabel("Chung").check();
  await nut(p, "Lưu và đăng tài liệu").click();
  await co(p, "Bạn chưa viết nội dung");
  chk("Thiếu nội dung thì con trỏ về đúng ô soạn", await p.evaluate(() => document.activeElement?.isContentEditable === true));
  await p.goto("/thong-bao");
  await p.locator(`main a[href*="${ANTOAN}"]:visible`).first().click();
  await p.waitForURL("**/tai-lieu/**");
  await p.locator("header a[href^='/phong/']").first().click();
  await p.waitForURL("**/phong/**");
  const sang = p.locator('nav[aria-label="Menu chính"]:visible [aria-current="page"]'), dau = p.locator('main nav[aria-label="Đường dẫn"] a').first();
  chk("Tab đang sáng là tab đầu của đường dẫn", (await sang.innerText()).startsWith((await dau.innerText()).trim()));
  // Màn nhỏ như điện thoại: chữ không vỡ, chỗ bấm đủ to
  const q = await vao("nam", undefined, 393);
  await q.goto("/viec/dang");
  await q.locator(".soan").evaluate((o) => {
    o.focus();
    const d = new DataTransfer();
    d.setData("text/html", `<table><tr>${"<td>Nội dung cột</td>".repeat(8)}</tr></table>`);
    o.dispatchEvent(new ClipboardEvent("paste", { clipboardData: d, bubbles: true, cancelable: true }));
  });
  const cot = await q.locator(".soan td").first().evaluate((e) => [e.offsetHeight, document.documentElement.scrollWidth - innerWidth]);
  chk("Bảng nhiều cột trong ô soạn (393): chữ không vỡ từng ký tự, trang không tràn", cot[0] < 110 && cot[1] <= 0, `ô cao ${cot[0]}px, trang thừa ${cot[1]}px`);
  await q.goto("/tai-khoan");
  const cao = await q.locator('main dl a[href^="/phong/"]').evaluateAll((ds) => Math.min(...ds.map((e) => e.getBoundingClientRect().height)));
  chk("Tên phòng ở trang Tài khoản đủ to để chạm (393)", cao >= 44, `${cao}px`);
  await q.goto(`/phong/${NUOC}/sua`);
  const ho = await q.locator("main ol.the li").evaluateAll((ds) => Math.min(...ds.map((l) => (l.offsetHeight - l.children[1].offsetHeight) / 2)));
  chk("Tên dài ở Đọc trước không chạm viền (393)", ho >= 5, `cách ${ho}px`);
});

await nhom("Ô soạn thảo", async () => {
  const p = await vao("mai");
  p.on("dialog", (d) => d.accept());
  const chu = () => p.locator(".soan").evaluate((e) => e.innerHTML.replace(/base64,[^"]+/g, "").replace(/ style="[^"]*"/g, ""));
  const moi = async () => { await p.goto("/viec/dang"); await p.waitForLoadState("networkidle"); await p.locator(".soan").click(); };
  const go = async (c) => { await p.keyboard.type(c); await p.waitForTimeout(100); };
  await moi();
  await go("Một");
  await nut(p, "Danh sách dấu chấm").click();
  await go(" tiếp");
  chk("Bật danh sách rồi gõ tiếp thì chữ nằm ở cuối dòng", (await chu()).replace("&nbsp;", " ") === "<ul><li>Một tiếp</li></ul>", await chu());
  await moi();
  await nut(p, "Đậm").click();
  await nut(p, "Nghiêng").click();
  await go("hai kiểu");
  chk("Bấm Đậm rồi Nghiêng thì chữ có cả hai kiểu", /<b><i>hai kiểu|<i><b>hai kiểu/.test(await chu()), await chu());
  const sang = (n) => nut(p, n).getAttribute("aria-pressed");
  for (const n of ["Đậm", "Nghiêng", "Gạch chân"]) {
    await moi();
    await nut(p, n).click();
    const bat = await sang(n);
    await nut(p, n).click();
    chk(`Chưa gõ chữ: bấm ${n} thì nút sáng, bấm lại thì tắt`, bat === "true" && (await sang(n)) === "false", `${bat} ${await sang(n)}`);
    await nut(p, n).click();
    await go("chữ");
    await nut(p, n).click();
    chk(`Gõ xong bấm lại ${n} thì nút tắt`, (await sang(n)) === "false", await sang(n));
  }
  await moi();
  await p.keyboard.type("Tên phần mục");
  await p.locator('select[aria-label="Kiểu chữ"]').selectOption("h3");
  await p.keyboard.type(" thêm");
  chk("Gõ xong chọn ngay Tiêu đề lớn, chữ gõ tiếp nằm ở cuối dòng", /^<h3>Tên phần mục(&nbsp;| )thêm<\/h3>$/.test(await chu()), await chu());
  await moi();
  await go("Trước");
  await p.locator(".soan").evaluate(async (o) => {
    const c = document.createElement("canvas");
    c.width = 120; c.height = 60;
    c.getContext("2d").fillRect(0, 0, 120, 60);
    const d = new DataTransfer();
    d.setData("text/html", '<img src="https://vidu.org/anh.png">');
    d.items.add(new File([await new Promise((r) => c.toBlob(r, "image/png"))], "image.png", { type: "image/png" }));
    o.dispatchEvent(new ClipboardEvent("paste", { clipboardData: d, bubbles: true, cancelable: true }));
  });
  chk("Dán ảnh thì ảnh vào ô soạn, đã thu nhỏ như nút Chèn ảnh", await p.locator('.soan img[src^="data:image/jpeg"]').waitFor().then(() => true, () => false), await chu());

  await p.getByLabel("Tên tài liệu").fill("Thử ô soạn thảo");
  await p.getByLabel("Loại tài liệu").selectOption({ label: "Hướng dẫn" });
  await p.locator("#phong").selectOption({ label: "Dự án Nước sạch" });
  await p.locator("input[name=pv]").first().check();
  await p.locator(".soan p").first().click();
  await nut(p, "Chèn link").click();
  await p.locator("#soan-link").fill("https://vidu.org");
  await p.keyboard.press("Enter");
  await p.waitForTimeout(1500);
  chk("Enter ở hộp Chèn link chỉ chèn link, không đăng tài liệu", p.url().endsWith("/viec/dang") && (await chu()).includes('<a href="https://vidu.org">'), `${p.url()} ${await chu()}`);
  await p.locator(".soan").evaluate((o) => { o.focus(); getSelection().selectAllChildren(o); getSelection().collapseToEnd(); });
  await p.keyboard.press("Enter");
  await go("Dòng giữa");
  await nut(p, "Căn giữa").click();
  await nut(p, "Danh sách số").click();
  await nut(p, "Lưu và đăng tài liệu").click();
  await p.waitForURL((u) => u.pathname.startsWith("/tai-lieu/"));
  const [f] = await Promise.all([p.waitForResponse((r) => r.url().includes("/api/tep/")), p.reload()]);
  chk("Ảnh nhỏ trong tài liệu không bị mất khi xem", (await f.body()).toString("latin1").includes("/Subtype /Image"));

  await p.goto(`${new URL(p.url()).pathname}/sua`);
  chk("Căn giữa rồi bật danh sách, lưu xong danh sách vẫn ở giữa", (await p.locator(".soan li", { hasText: "Dòng giữa" }).evaluate((e) => getComputedStyle(e).textAlign)) === "center", await chu());
  await p.locator(".soan p").first().click();
  await go("thêm");
  await p.getByLabel("Đổi gì so với bản cũ?").fill("Thử Enter");
  await p.getByRole("button", { name: "Thông báo quan trọng: Chọn phòng hoặc người" }).click();
  await hop(p).getByRole("searchbox").fill("nam");
  await p.keyboard.press("Enter");
  await p.waitForTimeout(1500);
  chk("Enter ở ô tìm người nhận không xuất bản tài liệu", (await hop(p).count()) === 1 && (await khong(p, "Đã xuất bản phiên bản 2")));
  await nut(hop(p), "Đóng").click();
  await p.locator(".soan").evaluate((o) => (o.append("a".repeat(3_600_000)), o.dispatchEvent(new Event("input", { bubbles: true }))));
  await nut(p, "Lưu thay đổi").click();
  chk("Nội dung quá dài thì báo rõ, không báo lỗi mạng và không mất phần cuối", await co(p, "Nội dung quá dài. Hãy bớt ảnh, hoặc gửi file."));
});

await nhom("Tiếng Anh và điện thoại", async () => {
  await mai.goto("/");
  await mai.getByLabel("Ngôn ngữ").first().selectOption("en");
  chk("Đổi sang tiếng Anh", await co(mai, "What are you looking for?"));
  await mai.goto(`/tai-lieu/${KIEMKE}`);
  chk("Tên tài liệu giữ nguyên, nút đã dịch", (await co(mai, "Quy trình kiểm kê sách")) && (await co(mai, "Download")));
  const p = await may(390);
  await p.goto("/dang-nhap");
  await nhap(p, "mai");
  await p.waitForURL((u) => u.pathname === "/");
  chk("Ngôn ngữ nhớ theo tài khoản, trên máy khác cũng vậy", await co(p, "Hello Mai"));
  for (const d of ["/", "/phong", "/thong-bao", "/viec", "/viec/dang", "/viec/da-dang", "/viec/da-xoa", "/tai-khoan", `/tai-lieu/${ANTOAN}`]) {
    await p.goto(d);
    const du = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    chk(`Điện thoại không phải kéo ngang ở ${d}`, du <= 0, `${du}px`);
  }
  // iPhone tự phóng to trang khi bấm vào ô có chữ nhỏ hơn 16px, và vẽ ô ngày của trình duyệt tràn khỏi khung
  for (const d of ["/", "/tim?q=tam", "/tat-ca", "/viec/dang", "/tai-khoan", "/tai-khoan/sua"]) {
    await p.goto(d);
    const hong = await p.evaluate(() =>
      [...document.querySelectorAll("input:not([type=hidden],[type=radio],[type=checkbox],[type=file]), select, textarea")]
        .filter((e) => e.checkVisibility() && (parseFloat(getComputedStyle(e).fontSize) < 16 || e.type === "date" || e.getBoundingClientRect().right > innerWidth))
        .map((e) => e.id || e.name || e.ariaLabel));
    chk(`Ô nhập hợp với iPhone ở ${d}`, hong.length === 0, hong.join(", "));
  }
  const o = (ten) => p.getByLabel(`Date of birth: ${ten}`);
  await o("Date").selectOption("31");
  await o("Month").selectOption("02");
  await nut(p, "Save").click();
  chk("Không nhận ngày 31 tháng 2", await p.locator("#ngay-sinh[aria-invalid=true]").waitFor({ timeout: 5000 }).then(() => true, () => false));
  await o("Date").selectOption("05");
  await o("Month").selectOption("12");
  await nut(p, "Save").click();
  await p.waitForURL((u) => u.pathname === "/tai-khoan");
  chk("Lưu đúng ngày sinh đã chọn", await co(p, "05 Dec 1996") || await co(p, "5 Dec 1996"));
});

chk("Không có lỗi nào trong trình duyệt", loiTrang.length === 0, [...new Set(loiTrang)].slice(0, 6).join("\n    "));
chk("Máy chủ không ghi lỗi", !nhatKy.trim(), nhatKy.slice(0, 1500));
await b.close();
mc.kill();
await new Promise((r) => setTimeout(r, 500));
rmSync(DL, { recursive: true, force: true });
console.log(`App: ${dat} đạt, ${hong} hỏng`);
process.exit(hong ? 1 : 0);
