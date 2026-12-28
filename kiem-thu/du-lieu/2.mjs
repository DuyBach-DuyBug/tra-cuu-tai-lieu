import {db,dong} from './khung.mjs';
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const P={mai:1,nam:2,duc:3,ha:4,lan:5,admin:6,moi:7,binh:8}; const G={nuoc:11,tc:12,ns:13,hc:14};
let s='';
for(const [k,v] of Object.entries(P)) s+=`insert into rieng.tai_khoan values('${id(v)}');insert into nguoi_dung values('${id(v)}','${k}','${k}','${k=='moi'?'cho_xac_nhan':'dang_dung'}',null,${k=='admin'},${v<=6});insert into phien_dang_nhap(id,nguoi_id) values('${id(100+v)}','${id(v)}');`;
for(const [k,v] of Object.entries(G)) s+=`insert into phong(id,ten,loai,gioi_thieu,la_nhan_su) values('${id(v)}','${k}','phong_ban','',${k=='ns'});`;
for(const [u,g,r] of [['mai','nuoc','thanh_vien'],['nam','nuoc','truong_phong'],['duc','tc','truong_phong'],['binh','tc','thanh_vien'],['ha','ns','truong_phong'],['lan','hc','truong_phong']]) s+=`insert into thanh_vien values('${id(G[g])}','${id(P[u])}','${r}');`;
await db.exec(s);
const docs=[ // ten, loai, phong, pham_vi, phu trach, tu khoa, noi dung
['Quy trình tạm ứng','quy_trinh','tc','chung','duc','ứng tiền, thanh toán trước','Mức tạm ứng tối đa cho chuyến công tác'],
['Biểu mẫu đề nghị tạm ứng','bieu_mau','tc','chung','duc','đơn xin ứng tiền',''],
['Quy trình hoàn ứng và quyết toán','quy_trinh','tc','chung','duc','quyết toán, hóa đơn',''],
['Bảng lương và phụ cấp 2027','chinh_sach','tc','bao_mat','binh','lương','Bậc lương phụ cấp'],
['Kế hoạch cắt giảm ngân sách','huong_dan','tc','bao_mat','duc','ngân sách',''],
['Chính sách nghỉ phép','chinh_sach','ns','chung','ha','phép năm, nghỉ ốm','Nhân viên được 14 ngày phép'],
['Quy trình tuyển dụng','quy_trinh','ns','chung','ha','phỏng vấn, ứng viên',''],
['Sổ tay nhân viên mới','huong_dan','ns','chung','ha','hội nhập, onboarding',''],
['Quy trình đặt xe công tác','quy_trinh','hc','chung','lan','ô tô, di chuyển',''],
['Quy trình đặt phòng họp','quy_trinh','hc','chung','lan','phòng họp',''],
['Biểu mẫu mua văn phòng phẩm','bieu_mau','hc','chung','lan','giấy bút',''],
['Hướng dẫn an toàn khi đi địa bàn','huong_dan','nuoc','chung','nam','thực địa, an toàn','Mang áo phao khi đi xuồng'],
['Hướng dẫn lấy mẫu nước','huong_dan','nuoc','chung','nam','kiểm nghiệm, xét nghiệm',''],
['Danh sách hộ dân tham gia','huong_dan','nuoc','bao_mat','nam','hộ dân','']];
const T={},V={}; let i=0; s='begin;';
for(const [t,l,g,p,o,k,n] of docs){i++;T[t]=id(200+i);V[t]=id(300+i);s+=`insert into tai_lieu(id,ten,loai,mo_ta,tu_khoa,phong_id,pham_vi,phu_trach_id,ban_hieu_luc_id) values('${T[t]}','${t}','${l}','','${k}','${id(G[g])}','${p}','${id(P[o])}','${V[t]}');insert into phien_ban(id,tai_lieu_id,so,duong_dan_file,loai_file,chu_trong_file,doi_gi,nguoi_dang) values('${V[t]}','${T[t]}',1,'${V[t]}','pdf','${n}','Bản đầu','${id(P[o])}');`}
s+=`insert into duoc_xem select id,phong_id,null from tai_lieu where pham_vi='bao_mat';`;await db.exec(s+'commit;'); 
await db.exec(`insert into tu_dong_nghia values('xin tiền trước','tạm ứng'),('ứng tiền','tạm ứng'),('đi xe','đặt xe'),('xin nghỉ','nghỉ phép');insert into danh_sach_nhan values('${T['Quy trình tạm ứng']}','${id(11)}',null,'de_biet'),('${T['Quy trình tạm ứng']}',null,'${id(1)}','can_xac_nhan'),('${T['Bảng lương và phụ cấp 2027']}','${id(11)}',null,'de_biet')`);
let ok=0,bad=0; const chk=(n,c,x='')=>{c?ok++:bad++;console.log(c?'ĐẠT ':'HỎNG',n,x)};
const as=async(u,q)=>{let r;await db.exec('begin');try{await db.exec(`set local role authenticated; set local request.jwt.claims='${JSON.stringify({sub:id(P[u]),session_id:id(100+P[u])})}'`);r=(await db.query(q)).rows;await db.exec('commit');return r}catch(e){await db.exec('rollback');return {err:e.message,detail:e.detail}}};
const tim=async(u,q)=>(await as(u,`select t.ten,s.diem from tim('${q}') s join tai_lieu t on t.id=s.tai_lieu_id `));
const L='Bảng lương và phụ cấp 2027', U='Quy trình tạm ứng';

let r; const CS='Chính sách nghỉ phép',cs=T[CS]; const one=async(u,q)=>{const x=await as(u,q);return x.err?x.err:Object.values(x[0]??{})[0]};
const jwt=async(sub,ses,q)=>{await db.exec('begin');try{await db.exec(`set local role authenticated; set local request.jwt.claims='${JSON.stringify({sub,session_id:ses})}'`);const x=(await db.query(q)).rows;await db.exec('commit');return x}catch(e){await db.exec('rollback');return {err:e.message}}};
chk('TC-11 chưa chọn phạm vi thì chưa đăng được',await one('ha',`select dang_tai_lieu('X','bieu_mau','${id(13)}',null,'f','pdf','')`)==='CHUA_CHON_PHAM_VI');
chk('Bảo mật cao chỉ nhận PDF',await one('ha',`select dang_tai_lieu('X','bieu_mau','${id(13)}','bao_mat','f','docx','','','',array['${id(13)}']::uuid[])`)==='BAO_MAT_CHI_NHAN_PDF');
await db.exec(`update phong set rieng_tu=true where id='${id(12)}'`);chk('Mai không đăng được vào phòng riêng tư của người khác',await one('mai',`select dang_tai_lieu('X','bieu_mau','${id(12)}','chung','f','pdf','')`)==='KHONG_CO_QUYEN');
chk('Trưởng phòng khác và quản trị viên không đăng được vào phòng riêng tư mình không thuộc',await one('nam',`select dang_tai_lieu('X','bieu_mau','${id(12)}','chung','f','pdf','')`)==='KHONG_CO_QUYEN'&&await one('admin',`select dang_tai_lieu('X','bieu_mau','${id(12)}','chung','f','pdf','')`)==='KHONG_CO_QUYEN');await db.exec(`update phong set rieng_tu=false where id='${id(12)}'`);
chk('Quản trị viên không đăng vào phòng công khai mình không thuộc',await one('admin',`select dang_tai_lieu('X','bieu_mau','${id(12)}','chung','f','pdf','')`)==='KHONG_CO_QUYEN');
const moi=await one('ha',`select dang_tai_lieu('Mẫu đơn nghỉ không lương','bieu_mau','${id(13)}','chung','f','pdf','')`);chk('Đăng xong Mai tìm thấy ngay',(await tim('mai','nghi khong luong'))[0]?.ten==='Mẫu đơn nghỉ không lương');
await as('ha',`select dat_nguoi_nhan('${cs}','can_xac_nhan',array['${id(11)}']::uuid[],array['${id(5)}']::uuid[])`);
const v2=await one('ha',`select thay_ban('${cs}','${V[CS]}','f2','pdf','','Tăng ngày phép')`);
await as('mai',`select ghi_luot_mo('${cs}')`);await as('mai',`select xac_nhan_da_doc('${v2}')`);
chk('FR-034 Hà thấy đúng ai chưa xác nhận',JSON.stringify((await as('ha',`select ten from tien_do('${cs}') where xac_nhan_luc is null`)).map(x=>x.ten))==='["lan","nam"]');
chk('TC-09 chỉ nhắc người chưa xác nhận',await one('ha',`select nhac('${cs}')`)===2);chk('FR-035 nhắc lại trong 24 giờ không gửi thêm',await one('ha',`select nhac('${cs}')`)===0);
chk('Mai không xem được tiến độ',await one('mai',`select * from tien_do('${cs}')`)==='KHONG_CO_QUYEN');
const v3=await one('ha',`select thay_ban('${cs}','${v2}','f3','pdf','','Sửa chính tả',false)`);chk('Sửa nhỏ không báo: người còn nợ chuyển sang bản mới, người đã xong thì thôi',JSON.stringify((await as('ha',`select ten from tien_do('${cs}')`)).map(x=>x.ten))==='["lan","nam"]');
const v4=await one('ha',`select lay_lai_ban('${V[CS]}','${v3}')`);r=await as('ha',`select so,doi_gi,duong_dan_file from phien_ban where tai_lieu_id='${cs}' order by so`);chk('FR-026 lấy lại bản 1 thành bản 4, giữ đủ lịch sử',r.length===4&&r[3].duong_dan_file===r[0].duong_dan_file,r[3].doi_gi);
await as('mai',`select ghi_tu_khong_co('mẫu xin visa')`);await as('nam',`select ghi_tu_khong_co('Mau xin visa')`);chk('FR-017 lưu từ khóa gộp số lần, không kèm tên',JSON.stringify((await as('ha',`select tu,so_lan from tu_khong_co`)))==='[{"tu":"mau xin visa","so_lan":2}]');
const ma=await one('duc',`select ghi_luot_mo('${T['Bảng lương và phụ cấp 2027']}')`);chk('FR-040 Đức thấy lượt mở, quản trị viên không',(await as('duc',`select * from nhat_ky where ma_truy_vet='${ma}'`)).length===1&&(await as('admin',`select * from nhat_ky where ma_truy_vet='${ma}'`)).length===0);
chk('Mai ghi lượt mở tài liệu nội bộ bị từ chối như không tồn tại',await one('mai',`select ghi_luot_mo('${T['Bảng lương và phụ cấp 2027']}')`)==='KHONG_TIM_THAY');
const N=id(20),S=id(120),S2=id(121);await db.exec(`insert into rieng.tai_khoan values('${N}')`);
chk('Lan (không ở Nhân sự) không tạo được tài khoản',await one('lan',`select tao_ho_so('${N}','Bình An','binhan',array['${id(11)}']::uuid[],array['thanh_vien']::vai_tro[])`)==='KHONG_CO_QUYEN');
await as('admin',`select tao_ho_so('${N}','Bình An','BinhAn',array['${id(11)}']::uuid[],array['thanh_vien']::vai_tro[])`);chk('FR-048 trùng tên đăng nhập',await one('admin',`select tao_ho_so('${id(21)}','B','binhan',array['${id(11)}']::uuid[],array['thanh_vien']::vai_tro[])`)==='TRUNG_TEN_DANG_NHAP');
chk('Nam được báo có người mới',(await as('nam',`select * from thong_bao where loai='quyen'`)).length===1);
r=await jwt(N,S,`select mo_phien() m`);chk('FR-049 đăng nhập bằng mật khẩu tạm: vào được, chưa thấy tài liệu',r[0]?.m==='cho_xac_nhan'&&(await jwt(N,S,'select * from tai_lieu')).length===0&&(await jwt(N,S,'select * from ho_so_cua_toi()'))[0]?.ten==='Bình An');
chk('Không tự kích hoạt được khi chưa đổi mật khẩu',/permission denied/.test((await jwt(N,S,`select kich_hoat('${N}')`)).err||''));
await db.exec(`set role service_role;select kich_hoat('${N}');reset role`);chk('FR-050 kích hoạt xong thấy tài liệu',(await jwt(N,S,'select * from tai_lieu')).length>0);
await jwt(N,S,'select dong_phien()');await jwt(N,S,'select mo_phien()');chk('FR-005 phiên đã đóng không mở lại được bằng mã cũ',(await jwt(N,S,'select * from tai_lieu')).length===0);
await as('admin',`select cap_lai_mat_khau('${N}')`);await db.exec(`update nguoi_dung set han_mk_tam=now()-interval '1 minute' where id='${N}'`);chk('FR-051 mật khẩu tạm quá hạn bị từ chối',(await jwt(N,S2,'select mo_phien()')).err==='DANG_NHAP_SAI');
await as('admin',`select xoa_thanh_vien('${N}','Nghỉ việc')`);chk('FR-002 tài khoản khóa cùng mã lỗi',(await jwt(N,S2,'select mo_phien()')).err==='DANG_NHAP_SAI');
chk('FR-055 không tự khóa mình',await one('admin',`select xoa_thanh_vien('${id(6)}','Nghỉ việc')`)==='KHONG_TU_KHOA');chk('FR-055 không gỡ quản trị viên cuối cùng',await one('admin',`select dat_quan_tri('${id(6)}',false)`)==='QUAN_TRI_CUOI_CUNG');
const sv=async q=>{await db.exec('set role service_role');const x=(await db.query(q)).rows[0];await db.exec('reset role');return Object.values(x)[0]};
for(let k=0;k<4;k++)await sv(`select ghi_dang_nhap('mai',false)`);const c4=await sv(`select cho_dang_nhap('mai')`);await sv(`select ghi_dang_nhap('Mai',false)`);const c5=await sv(`select cho_dang_nhap('mai')`);chk('FR-003 sai 5 lần thì chờ 60 giây',c4===0&&c5>55&&c5<=60);
await db.exec(`update dang_nhap_sai set lan_cuoi=now()-interval '61 seconds'`);chk('FR-003 hết 60 giây thử lại được',await sv(`select cho_dang_nhap('mai')`)===0);
r=(await db.query(`select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and has_function_privilege('anon',p.oid,'execute')`)).rows;chk('Người chưa đăng nhập không gọi được hàm nào',r.length===0,r.map(x=>x.proname).join());
const LG=T['Bảng lương và phụ cấp 2027'],DB=T['Quy trình đặt xe công tác'];
chk('Mã truy vết đúng 6 ký tự',/^[A-HJ-NP-Z2-9]{6}$/.test(ma),ma);
chk('Mở tài liệu Chung không ghi nhật ký',(await one('mai',`select ghi_luot_mo('${DB}')`))===null&&(await db.query(`select 1 from nhat_ky where tai_lieu_id='${DB}'`)).rows.length===0);
await as('nam',`select ghi_luot_mo('${DB}')`);await as('nam',`select ghi_luot_mo('${DB}')`);chk('FR-046 mỗi người tính một lượt xem',await one('lan',`select so_nguoi_xem('${DB}')`)===2);
chk('FR-032 chưa mở thì chưa xác nhận được',await one('nam',`select xac_nhan_da_doc('${v4}')`)==='CHUA_MO');
chk('AF-10.1 xem lại danh sách của phiên bản 2',(await as('ha',`select ten from tien_do('${cs}','${v2}')`)).length===3);
chk('Không dùng mã phiên bản của tài liệu khác để xem danh sách',(await as('ha',`select ten from tien_do('${cs}','${V['Quy trình đặt xe công tác']}')`)).length===0);
await as('mai',`select gui_bao('${DB}',null,'Sai số điện thoại')`);const bs=(await as('lan',`select id,noi_dung from bao_sai where not da_xu_ly`));chk('FR-045 người phụ trách nhận câu báo sai',bs.length===1&&bs[0].noi_dung==='Sai số điện thoại');
chk('Người khác không đóng được câu báo',await one('ha',`select xu_ly_bao('${bs[0].id}')`)==='KHONG_TIM_THAY');await as('lan',`select xu_ly_bao('${bs[0].id}')`);chk('Đã xử lý thì đóng',(await as('lan',`select 1 from bao_sai where not da_xu_ly`)).length===0);
chk('Mai báo sai tài liệu nội bộ bị từ chối như không tồn tại',await one('mai',`select gui_bao('${LG}',null,'x')`)==='KHONG_TIM_THAY');
await as('mai',`select gui_bao(null,'${id(12)}','Thiếu mẫu thanh toán')`);chk('FR-045 báo thiếu tới trưởng phòng',(await as('duc',`select 1 from bao_sai where tai_lieu_id is null`)).length===1);
await as('nam',`select sap_doc_truoc('${id(11)}',array['${T['Hướng dẫn an toàn khi đi địa bàn']}','${DB}','${T['Danh sách hộ dân tham gia']}']::uuid[])`);
chk('FR-036 Đọc trước đúng thứ tự, người ngoài không thấy mục nội bộ',(await as('mai',`select 1 from doc_truoc where phong_id='${id(11)}'`)).length===3&&(await as('ha',`select 1 from doc_truoc where phong_id='${id(11)}'`)).length===2);
chk('Nam không thêm được tài liệu nội bộ phòng khác',await one('nam',`select sap_doc_truoc('${id(11)}',array['${LG}']::uuid[])`)==='KHONG_TIM_THAY');chk('Mai không sắp được Đọc trước',await one('mai',`select sap_doc_truoc('${id(11)}','{}')`)==='KHONG_CO_QUYEN');
await as('admin',`select xoa_thanh_vien('${id(8)}','Nghỉ việc')`);chk('BR-2.13.4 tạm giao cho Đức và đánh dấu chờ chọn người',(await as('duc',`select phu_trach_id from tai_lieu where cho_giao_lai_tu='${id(8)}'`))[0]?.phu_trach_id===id(3));
chk('Thông báo giao lại không nêu tên hay số tài liệu',(await as('duc',`select coalesce(cau_chu(cau),noi_dung) noi_dung from thong_bao where loai='giao_lai'`))[0]?.noi_dung==='Có tài liệu cần người phụ trách mới');
chk('Không giao cho người ngoài phòng',await one('duc',`select giao_phu_trach('${LG}','${id(4)}')`)==='NGUOI_KHONG_PHU_HOP');await as('duc',`select giao_phu_trach('${LG}','${id(3)}')`);chk('AF-12.2 chọn xong thì hết chờ',(await as('duc',`select 1 from tai_lieu where cho_giao_lai_tu is not null`)).length===0);
await db.exec(`insert into rieng.tai_khoan values('${id(22)}')`);await as('admin',`select tao_ho_so('${id(22)}','Cúc','cuc',array['${id(11)}']::uuid[],array['thanh_vien']::vai_tro[])`);await jwt(id(22),id(122),'select mo_phien()');await jwt(id(22),id(122),`select bao_ho_so_sai('Sai phòng')`);
chk('AF-2.1 Nhân sự và quản trị viên thấy câu báo hồ sơ sai',(await as('admin','select 1 from ho_so_sai')).length===1&&(await as('ha','select 1 from ho_so_sai')).length===1&&(await as('nam','select 1 from ho_so_sai')).length===0);
const dx=await one('lan',`select dang_tai_lieu('Bảng tính xe','bieu_mau','${id(14)}','chung','f','xlsx','')`);await db.exec(`update thanh_vien set vai_tro='truong_phong' where nguoi_id='${id(5)}' and phong_id not in (select id from phong where la_chung)`);
chk('BR-2.11.3 không chuyển file XLSX sang Nội bộ',await one('lan',`select doi_pham_vi('${dx}','bao_mat',array['${id(14)}']::uuid[])`)==='BAO_MAT_CHI_NHAN_PDF');
console.log(ok,'đạt',bad,'hỏng');
await dong();
