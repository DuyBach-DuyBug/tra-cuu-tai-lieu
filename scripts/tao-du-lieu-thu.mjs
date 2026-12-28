// Tạo dữ liệu giả để thử app với số lượng lớn. Chỉ chạy với database trên máy, không bao giờ chạy với database đang dùng thật.
//   npm run tao-du-lieu -- --nguoi 200 --tai-lieu 3000
// Chạy app và đăng nhập một lần trước để có dữ liệu mẫu, rồi tắt app và chạy lệnh này.
// Người được tạo có tên đăng nhập thu.0001, thu.0002… và dùng chung mật khẩu của các tài khoản dùng thử.
// Muốn bỏ dữ liệu này: tắt app rồi xóa thư mục .du-lieu, lần mở sau app tự tạo lại dữ liệu mẫu.
import { existsSync } from "node:fs";
import { join } from "node:path";

process.on("uncaughtException", (e) => (console.error(e.message), process.exit(1)));   // chỉ in câu lỗi, không in chi tiết kỹ thuật
const so = (ten, mac) => {
  const i = process.argv.indexOf(`--${ten}`), n = i < 0 ? mac : Number(process.argv[i + 1]);
  if (!Number.isInteger(n) || n < 0 || n > 20_000) throw new Error(`--${ten} cần một số từ 0 đến 20000`);
  return n;
};
const NGUOI = so("nguoi", 200), TAI_LIEU = so("tai-lieu", 3000), PHONG = so("phong", 12);

async function mo() {
  const url = process.env.POSTGRES_URL || process.env.DATABASE_URL;
  if (url) {
    if (!["localhost", "127.0.0.1"].includes(new URL(url).hostname)) throw new Error("Địa chỉ database không nằm trên máy này. Lệnh dừng lại để không ghi dữ liệu giả vào database đang dùng thật.");
    const { default: pg } = await import("pg");
    const c = new pg.Client(url);
    await c.connect();
    return { chay: (q, t) => c.query(q, t), dong: () => c.end() };
  }
  const thuMuc = join(process.env.THU_MUC_DU_LIEU ?? join(process.cwd(), ".du-lieu"), "csdl-2");
  if (!existsSync(thuMuc)) throw new Error("Chưa có dữ liệu. Hãy chạy app, đăng nhập một lần, tắt app, rồi chạy lại lệnh này.");
  const [{ PGlite }, { unaccent }, { fuzzystrmatch }] = await Promise.all([import("@electric-sql/pglite"), import("@electric-sql/pglite/contrib/unaccent"), import("@electric-sql/pglite/contrib/fuzzystrmatch")]);
  const db = await PGlite.create({ dataDir: thuMuc, extensions: { unaccent, fuzzystrmatch } });
  return { chay: (q, t) => db.query(q, t), dong: () => db.close() };
}

const id = (loai, cot) => `('da7a000${loai}-0000-4000-8000-'||lpad((${cot})::text,12,'0'))::uuid`;
const mang = (ds) => `(array[${ds.map((x) => `'${x}'`).join(",")}])`;
const HO = mang(["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Phan", "Vũ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý"]);
const DEM = mang(["Văn", "Thị", "Minh", "Thu", "Đức", "Ngọc", "Quang", "Thanh", "Hải"]);
const TEN = mang(["An", "Bình", "Chi", "Dũng", "Giang", "Hà", "Hùng", "Khánh", "Linh", "Mai", "Nam", "Oanh", "Phúc", "Quỳnh", "Sơn", "Trang", "Uyên", "Vy", "Yến"]);
const VIEC = mang(["Quy trình tạm ứng", "Hướng dẫn thanh toán", "Biểu mẫu đăng ký", "Chính sách nghỉ phép", "Quy trình mua sắm", "Hướng dẫn an toàn", "Biên bản bàn giao", "Kế hoạch tập huấn", "Mẫu báo cáo", "Quy định dùng xe"]);
const CHO = mang(["điểm trường vùng cao", "văn phòng tỉnh", "đội khảo sát", "người mới", "nhóm tình nguyện", "kho vật tư", "hội thảo quý", "đối tác địa phương"]);
const DOAN = "Người phụ trách kiểm tra giấy tờ, ghi ngày tháng rồi gửi cho phòng liên quan trong ba ngày làm việc. ";

const { chay, dong } = await mo();
try {
  const [{ co }] = (await chay("select to_regclass('rieng.khoa') is not null and exists(select 1 from pg_attribute where attrelid=to_regclass('public.tai_lieu') and attname='lan_sua') co")).rows;
  if (!co) throw new Error("Database chưa có cấu trúc mới nhất. Hãy chạy app, đăng nhập một lần, tắt app, rồi chạy lại lệnh này.");
  if ((await chay("select 1 from phong where id::text like 'da7a%' limit 1")).rows.length) throw new Error("Đã có dữ liệu thử trong database này. Xóa thư mục .du-lieu nếu muốn tạo lại từ đầu.");
  await chay("begin");
  await chay("select setseed(0.42)");
  // Mỗi phòng thứ năm là phòng riêng tư. Người chia đều vào các phòng, người đầu tiên của mỗi phòng là trưởng phòng
  await chay(`insert into phong(id,ten,loai,mau,rieng_tu,gioi_thieu) select ${id(1, "i")},(case when i%3=0 then 'Dự án thử số ' else 'Phòng thử số ' end)||i,case when i%3=0 then 'du_an' else 'phong_ban' end,'xam',i%5=0,'Phòng tạo tự động để thử app.' from generate_series(1,${PHONG}) i`);
  await chay(`insert into rieng.tai_khoan(id,mat_khau) select ${id(2, "i")},(select u.mat_khau from rieng.tai_khoan u join nguoi_dung n on n.id=u.id where n.ten_dang_nhap='mai') from generate_series(1,${NGUOI}) i`);
  await chay(`insert into nguoi_dung(id,ten,ten_dang_nhap,trang_thai) select ${id(2, "i")},${HO}[1+i%14]||' '||${DEM}[1+i%9]||' '||${TEN}[1+i%19],'thu.'||lpad(i::text,4,'0'),'dang_dung' from generate_series(1,${NGUOI}) i`);
  if (PHONG) await chay(`insert into thanh_vien(phong_id,nguoi_id,vai_tro) select ${id(1, `1+(i-1)%${PHONG}`)},${id(2, "i")},(case when i<=${PHONG} then 'truong_phong' else 'thanh_vien' end)::vai_tro from generate_series(1,${NGUOI}) i`);
  // Bảy phần mười tài liệu mức Chung, hai phần Giới hạn, một phần Bảo mật cao. Người viết là người trong phòng
  if (PHONG && NGUOI >= PHONG) {
    await chay(`create temp table tam on commit drop as select i,1+(i-1)%${PHONG} g,case when i%10<7 then 'chung' when i%10<9 then 'gioi_han' else 'bao_mat' end pv,now()-random()*interval '700 days' luc from generate_series(1,${TAI_LIEU}) i`);
    await chay(`insert into tai_lieu(id,ten,loai,mo_ta,phong_id,pham_vi,phu_trach_id,ban_hieu_luc_id)
      select ${id(3, "i")},${VIEC}[1+i%10]||' cho '||${CHO}[1+(i/10)%8]||' số '||i,(array['quy_trinh','huong_dan','bieu_mau','chinh_sach'])[1+i%4],'Tài liệu thử '||i,${id(1, "g")},pv::pham_vi,${id(2, `g+${PHONG}*(i%greatest(1,${Math.floor(NGUOI / PHONG)}))`)},${id(4, "i")} from tam`);
    await chay(`insert into phien_ban(id,tai_lieu_id,so,duong_dan_file,loai_file,noi_dung_soan,chu_trong_file,doi_gi,nguoi_dang,luc)
      select ${id(4, "i")},${id(3, "i")},1,'soan-'||${id(4, "i")}||'.pdf','pdf','<p>Mã thử '||i||'. '||repeat('${DOAN}',5+i%40)||'</p>','Mã thử '||i||'. '||repeat('${DOAN}',5+i%40),'Bản đầu tiên',(select phu_trach_id from tai_lieu where id=${id(3, "i")}),luc from tam`);
    await chay(`insert into duoc_xem(tai_lieu_id,phong_id) select ${id(3, "i")},${id(1, "g")} from tam where pv<>'chung'`);
    // Mỗi tài liệu thứ hai mươi gửi thông báo quan trọng cho cả phòng
    await chay(`insert into danh_sach_nhan(tai_lieu_id,phong_id,muc) select ${id(3, "i")},${id(1, "g")},'can_xac_nhan' from tam where i%20=0`);
    await chay(`insert into thong_bao(nguoi_id,loai,tai_lieu_id,phien_ban_id,muc,noi_dung,luc,da_xem) select m.nguoi_id,'ban_moi',${id(3, "i")},${id(4, "i")},'can_xac_nhan','Bản đầu tiên',luc,random()<0.8 from tam join thanh_vien m on m.phong_id=${id(1, "g")} where i%20=0`);
  }
  await chay("commit");
  await chay("analyze");
  console.log(`Đã tạo ${PHONG} phòng, ${NGUOI} người (thu.0001 đến thu.${String(NGUOI).padStart(4, "0")}), ${PHONG && NGUOI >= PHONG ? TAI_LIEU : 0} tài liệu.`);
} catch (e) {
  await chay("rollback").catch(() => {});
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await dong();
}
