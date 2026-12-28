// Các lỗi tìm được khi rà toàn bộ app ngày 28/12/2026: hai người cùng sửa, tài khoản dùng thử, người đã xóa, tên phòng Chung, ký tự lạ khi tìm, danh sách xem được lập một lần.
import {db,dong} from './khung.mjs';
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const chk=(n,c,x='')=>console.log(c?'ĐẠT ':'HỎNG',n,c?'':typeof x==='string'?x:JSON.stringify(x));
const sql=async q=>(await db.query(q)).rows;
// 1 trưởng phòng A, 2 và 3 thành viên A, 4 trưởng phòng nhân sự, 5 nhân sự, 6 quản trị viên, 7 trưởng phòng B là tài khoản dùng thử, 8 thành viên B và C, 9 trưởng phòng C (riêng tư), 10 đã xóa, 11 chưa kích hoạt
for(let n=1;n<=11;n++) await db.exec(`insert into rieng.tai_khoan values('${id(n)}');insert into nguoi_dung(id,ten,ten_dang_nhap,trang_thai,la_quan_tri,la_mau) values('${id(n)}','n${n}','n${n}','${n===10?'da_xoa':n===11?'cho_xac_nhan':'dang_dung'}',${n===6},${n===7});insert into phien_dang_nhap(id,nguoi_id) values('${id(100+n)}','${id(n)}')`);
const [A,B,NS,C]=[21,22,23,24].map(id);
await db.exec(`insert into phong(id,ten,loai,la_nhan_su,rieng_tu) values('${A}','A','phong_ban',false,false),('${B}','B','phong_ban',false,false),('${NS}','NS','phong_ban',true,false),('${C}','C','phong_ban',false,true);
insert into thanh_vien values('${A}','${id(1)}','truong_phong'),('${A}','${id(2)}','thanh_vien'),('${A}','${id(3)}','thanh_vien'),('${A}','${id(10)}','thanh_vien'),('${NS}','${id(4)}','truong_phong'),('${NS}','${id(5)}','thanh_vien'),('${B}','${id(7)}','truong_phong'),('${B}','${id(8)}','thanh_vien'),('${C}','${id(8)}','thanh_vien'),('${C}','${id(9)}','truong_phong')`);
const as=async(u,q)=>{await db.exec('begin');try{await db.exec(`set local role authenticated;set local request.jwt.claims='${JSON.stringify({sub:id(u),session_id:id(100+u)})}'`);const r=(await db.query(q)).rows;await db.exec('commit');return r}catch(e){await db.exec('rollback');return e.message}};
const one=async(u,q)=>{const r=await as(u,q);return typeof r==='string'?r:Object.values(r[0]??{})[0]};
const dang=(u,p,ten,pv='chung',phong='',nguoi='')=>one(u,`select dang_tai_lieu('${ten}','quy_trinh','${p}','${pv}','f-${ten}','pdf','','','','{${phong}}','{${nguoi}}')`);
const mot=async t=>(await sql(`select ban_hieu_luc_id b,lan_sua lan,ten from tai_lieu where id='${t}'`))[0];

// ===== Hai người cùng sửa. App gọi kiem_lan_sua rồi luu_sua_doi trong cùng một giao dịch =====
const d=await dang(2,A,'Bài chung');
const luu=async(u,ten,lan)=>{const b=(await mot(d)).b;return one(u,`with k as materialized (select kiem_lan_sua('${d}',${lan})) select luu_sua_doi('${d}','${b}','${ten}','quy_trinh','${A}','chung',null,null,null,'','','','{}','{}','',${lan}) from k`)};
const xb=u=>one(u,`select xuat_ban_sua_doi('${d}')`);
let lan0=(await mot(d)).lan;
chk('Tài liệu mới chưa có lần sửa nào',lan0===0);
chk('Lưu lần đầu',await luu(1,'Một lưu',0)===1);
chk('Người khác mở form từ trước không ghi đè được',await luu(2,'Hai đè',0)==='DA_CO_NGUOI_LUU');
chk('Mở lại, thấy lần lưu mới thì lưu được',await luu(2,'Hai lưu',1)===2);
chk('Cùng một người lưu tiếp từ form cũ thì được',await luu(2,'Hai lưu nữa',1)===3);
await as(2,`select bo_sua_doi('${d}')`);
chk('Bỏ thay đổi rồi lưu lại thì số lần không quay về 1',await luu(2,'Hai làm lại',4)===5,await mot(d));
chk('Form cũ có số lần nhỏ không ghi đè bản vừa làm lại',await luu(1,'Một đè',1)==='DA_CO_NGUOI_LUU');
await xb(2);
{const {lan,ten}=await mot(d);
chk('Xuất bản chỉ đổi tên',ten==='Hai làm lại');
await luu(1,'Tên mới của Một',lan);await xb(1);
chk('Người kia xuất bản tên mới xong thì form mở từ trước không trả lại tên cũ được',await luu(2,'Hai làm lại',lan)==='DA_CO_NGUOI_LUU'&&(await mot(d)).ten==='Tên mới của Một',await mot(d));
chk('Người ngoài không hỏi được số lần sửa',await one(8,`select kiem_lan_sua('${d}',0)`)==='KHONG_CO_QUYEN');}
const kin=await dang(2,A,'Bài kín','gioi_han',A);
chk('Tài liệu không được xem thì báo như không có thật',await one(8,`select kiem_lan_sua('${kin}',0)`)==='KHONG_TIM_THAY'&&await one(8,`select kiem_lan_sua('${id(999)}',0)`)==='KHONG_TIM_THAY');

// ===== Tài khoản dùng thử và người đã xóa =====
const vai=async u=>(await sql(`select vai_tro v from thanh_vien where nguoi_id='${id(u)}' and phong_id='${B}'`))[0]?.v;
chk('Đổi trưởng phòng ở Sửa phòng không hạ vai trò tài khoản dùng thử',await one(4,`select dat_vai_tro('${id(8)}','${B}','truong_phong',true)`)==='TAI_KHOAN_MAU'&&await vai(7)==='truong_phong'&&await vai(8)==='thanh_vien');
chk('Nhân sự đề nghị cũng dừng ngay, không để người duyệt bị kẹt',await one(5,`select dat_vai_tro('${id(8)}','${B}','truong_phong',true)`)==='TAI_KHOAN_MAU'&&(await sql('select 1 from de_nghi_truong_phong')).length===0);
await db.exec(`insert into de_nghi_truong_phong(nguoi_duoc_dat,phong_id,nguoi_de_nghi,thay_truong_cu) values('${id(8)}','${B}','${id(5)}',true)`);
{const [{id:dn}]=await sql('select id from de_nghi_truong_phong');
chk('Đề nghị cũ còn sót lúc duyệt cũng không hạ vai trò tài khoản dùng thử',await one(4,`select duyet_truong_phong('${dn}',true)`)==='TAI_KHOAN_MAU'&&await vai(7)==='truong_phong');
chk('Vẫn từ chối được đề nghị đó',typeof await as(4,`select duyet_truong_phong('${dn}',false)`)!=='string');}
chk('Thêm trưởng phòng thứ hai mà không thay người cũ thì được',await one(4,`select dat_vai_tro('${id(8)}','${B}','truong_phong')`)==='xong'&&await vai(7)==='truong_phong');
chk('Phòng không có tài khoản dùng thử thì đổi trưởng phòng như cũ',await one(4,`select dat_vai_tro('${id(3)}','${A}','truong_phong',true)`)==='xong'&&(await sql(`select nguoi_id from thanh_vien where phong_id='${A}' and vai_tro='truong_phong'`)).map(x=>x.nguoi_id).join()===id(3));
await as(4,`select dat_vai_tro('${id(1)}','${A}','truong_phong',true)`);
chk('Không đặt vai trò cho người đã xóa',await one(4,`select dat_vai_tro('${id(10)}','${B}','truong_phong')`)==='KHONG_CO_QUYEN'&&await one(6,`select dat_vai_tro('${id(10)}','${A}',null)`)==='KHONG_CO_QUYEN');
chk('Không cấp quyền quản trị cho người đã xóa',await one(6,`select dat_quan_tri('${id(10)}',true)`)==='KHONG_CO_QUYEN'&&(await sql(`select la_quan_tri q from nguoi_dung where id='${id(10)}'`))[0].q===false);
chk('Hàm phụ không gọi thẳng được',/permission denied/.test(await one(6,`select giu_truong_mau('${B}','${id(8)}')`)));

// ===== Khôi phục phòng =====
await as(6,`select xoa_phong('${C}','hết việc')`);
for(const t of ['Chung','  chung ','PHÒNG CHUNG']) chk(`Khôi phục phòng không lấy được tên "${t}"`,await one(6,`select khoi_phuc_phong('${C}','${t}')`)==='TEN_DANH_RIENG');
chk('Khôi phục với tên cũ vẫn được',typeof await as(6,`select khoi_phuc_phong('${C}')`)!=='string'&&(await sql(`select ten from phong where id='${C}' and xoa_luc is null`))[0]?.ten==='C');

// ===== Tìm kiếm với ký tự lạ =====
await dang(2,A,'Giảm 50% phí in');await dang(2,A,'ma_so_thue');
const tim=async q=>(await as(3,`select t.ten from tim('${q}') x join tai_lieu t on t.id=x.tai_lieu_id`)).map(x=>x.ten);
chk('Tìm %% không ra mọi tài liệu',(await tim('%%')).length===0,await tim('%%'));
chk('Tìm __ không ra mọi tài liệu',(await tim('__')).length===0,await tim('__'));
chk('Dấu % trong tên vẫn tìm được đúng',(await tim('50%')).join()==='Giảm 50% phí in',await tim('50%'));
chk('Dấu _ trong tên vẫn tìm được đúng',(await tim('ma_so')).join()==='ma_so_thue',await tim('ma_so'));
chk('Tìm không dấu như cũ',(await tim('giam')).join()==='Giảm 50% phí in');
await db.exec(`insert into tu_dong_nghia values('ứng tiền','tạm ứng')`);await dang(2,A,'Quy trình tạm ứng');
chk('Từ đồng nghĩa như cũ',(await tim('ung tien')).join()==='Quy trình tạm ứng'&&(await one(3,`select dong_nghia('ung tien')`)).join()==='tạm ứng');

await db.exec(`update tai_lieu set mo_ta='Các bước xin tạm ứng khi đi thực địa.' where ten='Quy trình tạm ứng'`);await dang(2,A,'Quy trình xin tạm ứng kín','gioi_han','',id(8));
for(const q of ['quy trình xin tạm ứng','quy trinh xin tam ung']) chk(`Các từ không đứng liền nhau vẫn ra, người ngoài không thấy bản kín: "${q}"`,(await tim(q)).join()==='Quy trình tạm ứng',await tim(q));
chk('Thiếu một từ thì không ra',(await tim('quy trình xin tạm ứng sao hỏa')).length===0);

// ===== Danh sách xem được lập một lần phải giống hệt quy tắc từng tài liệu =====
await dang(1,A,'gh-phong-B','gioi_han',B);await dang(1,A,'gh-nguoi-8','gioi_han','',id(8));await dang(2,A,'bm-A','bao_mat',A);await dang(9,C,'chung-phong-rieng');await dang(9,C,'bm-C-cho-3','bao_mat','',id(3));await dang(5,NS,'ns-kin','bao_mat',NS);
const xoa=await dang(2,A,'da-xoa');await as(2,`select xoa_bai('${xoa}')`);
await db.exec(`insert into duoc_xem(tai_lieu_id,nguoi_id) select id,'${id(6)}' from tai_lieu where ten='gh-phong-B'`);   // quản trị viên bị chọn riêng: vẫn không xem được
const soSanh=async()=>{let sai=[],tong=0;for(let n=1;n<=11;n++){
  const moi=(await as(n,'select tai_lieu_toi_xem_duoc() i')).map(x=>x.i).sort(),thay=(await as(n,'select id i from tai_lieu')).map(x=>x.i).sort();
  const dung=[10,11].includes(n)?[]:(await sql(`select id i from tai_lieu where nguoi_xem_duoc('${id(n)}',id)`)).map(x=>x.i).sort();
  tong+=dung.length;if(moi.join()!==dung.join()||thay.join()!==dung.join())sai.push([n,moi.length,thay.length,dung.length])}return {sai,tong}};
let k=await soSanh();chk('Mọi người, mọi mức xem: danh sách giống quy tắc',!k.sai.length&&k.tong>30,k);
await as(6,`select xoa_phong('${B}','thử')`);k=await soSanh();chk('Xóa một phòng: vẫn giống',!k.sai.length,k);
await as(6,`select khoi_phuc_phong('${B}')`);await db.exec(`insert into thanh_vien values('${A}','${id(6)}','thanh_vien')`);k=await soSanh();chk('Quản trị viên vào phòng được xem: vẫn giống',!k.sai.length,k);
await db.exec(`update phien_dang_nhap set dong_luc=now() where nguoi_id='${id(2)}'`);chk('Đăng xuất rồi thì danh sách trống',(await as(2,'select tai_lieu_toi_xem_duoc() i')).length===0&&(await as(2,'select id from tai_lieu')).length===0);

// ===== Tài liệu chờ giao lại =====
await db.exec(`update tai_lieu set cho_giao_lai_tu='${id(3)}' where ten in ('Bài kín','gh-phong-B')`);
chk('Trưởng phòng thấy tài liệu chờ giao của phòng mình',(await as(1,'select ten from bai_cho_giao()')).map(x=>x.ten).join()==='Bài kín,gh-phong-B');
chk('Quản trị viên thấy số lượng, không thấy tên tài liệu mình không được xem',(await as(6,'select ten from bai_cho_giao()')).filter(x=>x.ten===null).length===(await sql(`select 1 from tai_lieu where cho_giao_lai_tu is not null and not nguoi_xem_duoc('${id(6)}',id)`)).length);
chk('Thành viên thường không thấy',(await as(8,'select ten from bai_cho_giao()')).length===0);
await dong();
