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


const one=async(u,q)=>{const x=await as(u,q);return x.err?x.err:Object.values(x[0]??{})[0]};
const thay=async(u,t)=>(await as(u,`select 1 from tai_lieu where id='${t}'`)).length===1;
const A=(...x)=>`array[${x.map(v=>`'${id(v)}'`).join()}]::uuid[]`;
const vai=async(u,g)=>(await db.query(`select vai_tro v from thanh_vien where nguoi_id='${id(P[u])}' and phong_id='${id(G[g])}'`)).rows[0]?.v??null;
const LG=T[L];
const sql=async(q)=>(await db.query(q)).rows; const co=async(u,q)=>{const x=await as(u,q);if(x.err)throw Error(x.err);return x.length};
await db.exec(`update nguoi_dung set la_mau=false;insert into rieng.tai_khoan values('${id(33)}');insert into nguoi_dung(id,ten,ten_dang_nhap,trang_thai) values('${id(33)}','oanh','oanh','dang_dung');insert into thanh_vien values('${id(13)}','${id(33)}','thanh_vien');insert into phien_dang_nhap(id,nguoi_id) values('${id(133)}','${id(33)}')`);P.oanh=33;

const la=x=>/^[0-9a-f-]{36}$/.test(x), cho=async u=>as(u,'select * from cho_toi_dong_y()');
await db.exec(`insert into thanh_vien values('${id(11)}','${id(5)}','thanh_vien')`);
// --- sửa bài: lưu thay đổi và xuất bản thay đổi
const c=await one('mai',`select dang_tai_lieu('Chụp ảnh','huong_dan','${id(11)}','chung','f1','pdf','chữ một','','','{}','{}','# Một')`), b1=(await sql(`select ban_hieu_luc_id b from tai_lieu where id='${c}'`))[0].b;
await as('mai',`select dat_nguoi_nhan('${c}','can_xac_nhan',${A(11)},'{}')`);await db.exec('delete from thong_bao');
const luu=(u,o={})=>one(u,`select luu_sua_doi('${o.tl??c}','${o.ban??b1}','${o.ten??'Chụp ảnh'}','huong_dan','${id(o.n??11)}','${o.pv??'chung'}',${o.soan?`'${o.soan}'`:'null'},${o.f?`'${o.f}','${o.k??'pdf'}'`:'null,null'},'${o.chu??''}','','',${o.nx??`'{}'`},${o.ux??`'{}'`},'${o.doi??''}',${o.lan??0})`);
const xbtd=(u,t=c,x='')=>one(u,`select xuat_ban_sua_doi('${t}'${x})`), so=async t=>(await sql(`select p.so from tai_lieu d join phien_ban p on p.id=d.ban_hieu_luc_id where d.id='${t}'`))[0].so;
chk('Lưu thay đổi: trả về lần lưu',await luu('mai',{soan:'# Hai',doi:'Thêm cách đặt tên',ten:'Chụp ảnh thực địa'})===1);
chk('Đã lưu mà chưa xuất bản: mọi người vẫn thấy bản cũ, chưa ai được báo',await so(c)===1&&(await as('lan',`select ten t from tai_lieu where id='${c}'`))[0].t==='Chụp ảnh'&&(await sql('select 1 from thong_bao')).length===0);
chk('Chỉ người viết và trưởng phòng biết có thay đổi chờ; quản trị viên biết vì là bài Chung',await co('mai','select 1 from sua_doi')===1&&await co('nam','select 1 from sua_doi')===1&&await co('admin','select 1 from sua_doi')===1&&await co('lan','select 1 from sua_doi')===0&&await co('ha','select 1 from sua_doi')===0);
chk('Người khác không lưu, không xuất bản, không bỏ được',await luu('lan')==='KHONG_CO_QUYEN'&&await xbtd('lan')==='KHONG_CO_QUYEN'&&await one('lan',`select bo_sua_doi('${c}')`)==='KHONG_CO_QUYEN');
{const x=await as('nam',`select luu_sua_doi('${c}','${b1}','X','huong_dan','${id(11)}','chung')`);chk('Trưởng phòng chưa thấy lần lưu của Mai thì không ghi đè',x.err==='DA_CO_NGUOI_LUU'&&/mai đã lưu lúc/.test(x.detail));}
chk('Bài viết trong app chưa có file thì chưa xuất bản được',await xbtd('mai')==='THIEU_FILE');
const b2=await xbtd('mai',c,`,'f2','pdf','chữ hai'`);chk('Xuất bản: có phiên bản 2, tên mới, hết trạng thái chờ',la(b2)&&await so(c)===2&&(await as('lan',`select ten t from tai_lieu where id='${c}'`))[0].t==='Chụp ảnh thực địa'&&await co('mai','select 1 from sua_doi')===0&&(await tim('lan','chữ hai')).length===1);
chk('Xuất bản xong thì người nhận mới được báo, kèm Đổi gì',(await as('lan','select coalesce(cau_chu(cau),noi_dung) n,muc m from thong_bao')).map(x=>x.n+x.m).join()==='Thêm cách đặt têncan_xac_nhan');
chk('Không có gì để xuất bản thì báo',await xbtd('mai')==='KHONG_CO_THAY_DOI');
await db.exec('delete from thong_bao');await luu('mai',{ban:b2,ten:'Hướng dẫn chụp ảnh'});chk('Chỉ đổi thông tin: không có phiên bản mới, không báo ai',await xbtd('mai')===null&&await so(c)===2&&(await sql('select 1 from thong_bao')).length===0&&(await sql(`select ten t from tai_lieu where id='${c}'`))[0].t==='Hướng dẫn chụp ảnh');
await luu('mai',{ban:b2,soan:'# Hai',ten:'Hướng dẫn chụp ảnh'});chk('Chữ không khác bản đang dùng thì không tính là đổi nội dung',(await sql('select doi_noi_dung d from sua_doi'))[0].d===false);await as('mai',`select bo_sua_doi('${c}')`);chk('Bỏ thay đổi: giữ nguyên bản đang dùng',(await sql('select 1 from sua_doi')).length===0&&await so(c)===2);
await luu('mai',{ban:b2,f:'f3',soan:'# Ba'});chk('Đổi nội dung mà chưa ghi Đổi gì thì chưa xuất bản được',await xbtd('mai')==='THIEU_CAU_DOI_GI');
await luu('mai',{ban:b2,f:'f3',soan:'# Ba',doi:'x'});await as('nam',`select lay_lai_ban('${b1}','${b2}')`);chk('Trong lúc chờ có bản mới khác thì không ghi đè',await xbtd('mai')==='DA_CO_BAN_MOI'&&await so(c)===3);await as('mai',`select bo_sua_doi('${c}')`);
const b3=(await sql(`select ban_hieu_luc_id b from tai_lieu where id='${c}'`))[0].b;
await luu('mai',{ban:b3,pv:'gioi_han'});chk('Đổi sang Nội bộ mà chưa chọn người xem thì không xuất bản',await xbtd('mai')==='CHUA_CHON_NGUOI_XEM');
await luu('mai',{ban:b3,pv:'bao_mat',f:'f4',k:'docx',doi:'x',nx:A(11)});chk('Bảo mật cao chỉ nhận PDF, lỗi thì không đổi gì',await xbtd('mai')==='BAO_MAT_CHI_NHAN_PDF'&&(await sql(`select pham_vi p from tai_lieu where id='${c}'`))[0].p==='chung');
await luu('mai',{ban:b3,pv:'gioi_han',ux:A(4)});chk('Trước khi xuất bản người xem chưa đổi, xuất bản xong thì đổi ngay',await thay('duc',c)&&await xbtd('mai')===null&&!(await thay('duc',c))&&await thay('ha',c));
await db.exec(`update phong set rieng_tu=true where id='${id(12)}'`);chk('Không chuyển bài sang phòng riêng tư mình không thuộc về',await luu('mai',{ban:b3,n:12,pv:'gioi_han',ux:A(4)})==='CHUA_CHON_PHONG');await db.exec(`update phong set rieng_tu=false where id='${id(12)}'`);await as('mai',`select bo_sua_doi('${c}')`);
await db.exec(`insert into thanh_vien values('${id(12)}','${id(1)}','thanh_vien')`);await luu('mai',{ban:b3,n:12,pv:'gioi_han',ux:A(4)});chk('Chuyển được sang phòng khác của mình, trưởng phòng mới thấy bài',await xbtd('mai')===null&&await thay('duc',c)&&!(await thay('nam',c)));
chk('Không ghi thẳng được vào các bảng mới',/permission denied/.test((await as('mai',`update sua_doi set ten='x'`)).err)&&/permission denied/.test((await as('oanh',`update de_nghi_truong_phong set trang_thai='da_duyet'`)).err)&&/permission denied/.test((await as('mai',`insert into thong_tin_ca_nhan(nguoi_id) values('${id(1)}')`)).err));
chk('Không gọi được hàm phụ',(await (async()=>{const r=[];for(const q of [`thuc_dat_vai_tro('${id(1)}','${id(11)}','truong_phong')`,`thuc_xoa_phong('${id(11)}','${id(1)}','x')`,`thuc_dang_lai('${c}')`])r.push((await as('mai','select '+q)).err);return r})()).every(x=>/permission denied/.test(x)));
// --- quản trị viên với bài mức Chung
const Q=T['Quy trình đặt xe công tác'],q1=V['Quy trình đặt xe công tác'];
chk('Quản trị viên sửa và xuất bản được bài Chung của phòng khác',await luu('admin',{tl:Q,ban:q1,ten:'Quy trình đặt xe',n:14,f:'g',doi:'Đổi số điện thoại'})===1&&la(await xbtd('admin',Q))&&await so(Q)===2);
chk('Quản trị viên lấy lại bản cũ, xem được tiến độ xác nhận',la(await one('admin',`select lay_lai_ban('${q1}',(select ban_hieu_luc_id from tai_lieu where id='${Q}'))`))&&await so(Q)===3&&!(await as('admin',`select * from tien_do('${Q}')`)).err);
chk('Quản trị viên không đổi mức xem, không sửa được bài kín',await one('admin',`select doi_pham_vi('${Q}','gioi_han',${A(14)})`)==='KHONG_CO_QUYEN'&&await luu('admin',{tl:T[L],ban:V[L]})==='KHONG_TIM_THAY');
// --- đặt trưởng phòng
await db.exec('delete from thong_bao');
chk('Thành viên nhân sự chọn trưởng phòng: chờ duyệt, chưa có quyền trưởng phòng',await one('oanh',`select dat_vai_tro('${id(1)}','${id(11)}','truong_phong')`)==='cho_duyet'&&await vai('mai','nuoc')==='thanh_vien');
chk('Việc chờ hiện cho trưởng phòng nhân sự, không hiện cho người khác',(await cho('ha')).map(x=>x.viec+x.ten+x.nguoi_de_nghi+x.phong).join()==='dat_truong_phongmaioanhnuoc'&&(await cho('admin')).length+(await cho('nam')).length+(await cho('oanh')).length+(await cho('mai')).length===0);
let d=(await cho('ha'))[0].de_nghi_id;chk('Không ai khác duyệt được, không gửi trùng',await one('oanh',`select duyet_truong_phong('${d}',true)`)==='CAN_NGUOI_KHAC_DONG_Y'&&await one('mai',`select duyet_truong_phong('${d}',true)`)==='KHONG_TIM_THAY'&&await one('oanh',`select dat_vai_tro('${id(1)}','${id(11)}','truong_phong')`)==='DA_CO_DE_NGHI');
await as('ha',`select duyet_truong_phong('${d}',true)`);chk('Duyệt xong thành trưởng phòng, trưởng phòng cũ vẫn giữ, người đề nghị được báo',await vai('mai','nuoc')==='truong_phong'&&await vai('nam','nuoc')==='truong_phong'&&(await as('oanh','select coalesce(cau_chu(cau),noi_dung) n from thong_bao')).some(x=>/ha duyệt mai làm trưởng phòng/.test(x.n)));
await as('ha',`select dat_vai_tro('${id(1)}','${id(11)}','thanh_vien')`);chk('Trưởng phòng nhân sự đặt lại vai trò ngay, không cần duyệt',await vai('mai','nuoc')==='thanh_vien');
await as('oanh',`select dat_vai_tro('${id(1)}','${id(11)}','truong_phong')`);d=(await cho('ha'))[0].de_nghi_id;await as('ha',`select duyet_truong_phong('${d}',false)`);chk('Từ chối: vẫn là thành viên',await vai('mai','nuoc')==='thanh_vien'&&(await sql(`select trang_thai t from de_nghi_truong_phong where id='${d}'`))[0].t==='tu_choi');
await as('oanh',`select dat_vai_tro('${id(5)}','${id(12)}','truong_phong',true)`);chk('Người chưa ở phòng thì vào phòng làm thành viên trong lúc chờ',await vai('lan','tc')==='thanh_vien');d=(await cho('ha'))[0].de_nghi_id;await as('admin',`select duyet_truong_phong('${d}',true)`);chk('Chọn ở trang Sửa phòng: quản trị viên duyệt được, trưởng phòng cũ về thành viên',await vai('lan','tc')==='truong_phong'&&await vai('duc','tc')==='thanh_vien');
await as('oanh',`select dat_vai_tro('${id(3)}','${id(12)}','truong_phong')`);await as('oanh',`select dat_vai_tro('${id(3)}','${id(12)}','thanh_vien')`);chk('Đổi lại thành Thành viên thì đề nghị tự hủy',(await cho('ha')).length===0);
await db.exec(`insert into rieng.tai_khoan values('${id(41)}'),('${id(42)}')`);
chk('Tạo tài khoản nhiều phòng, mỗi phòng một vai trò',await one('oanh',`select tao_ho_so('${id(41)}','Châu','chau',${A(11,14)},array['thanh_vien','truong_phong']::vai_tro[])`)==='cho_duyet'&&(await sql(`select 1 from thanh_vien where nguoi_id='${id(41)}' and vai_tro='thanh_vien'`)).length===3);
await db.exec(`insert into rieng.tai_khoan values('${id(47)}')`);chk('Không chọn phòng nào vẫn tạo được, người đó ở phòng Chung',await one('oanh',`select tao_ho_so('${id(47)}','X','x','{}','{}')`)==='xong'&&(await sql(`select g.la_chung x from thanh_vien m join phong g on g.id=m.phong_id where m.nguoi_id='${id(47)}'`)).map(r=>r.x).join()==='true');
chk('Trưởng phòng nhân sự thêm được người và trưởng phòng vào Phòng Nhân sự',await one('ha',`select tao_ho_so('${id(42)}','Thảo','thao',${A(13)},array['truong_phong']::vai_tro[])`)==='xong'&&!(await as('ha',`select cap_lai_mat_khau('${id(33)}')`)).err);await db.exec(`update nguoi_dung set trang_thai='dang_dung' where id='${id(33)}';update phien_dang_nhap set dong_luc=null where nguoi_id='${id(33)}'`);
chk('Trưởng phòng nhân sự cấp lại mật khẩu cho trưởng phòng khác',!(await as('ha',`select cap_lai_mat_khau('${id(2)}')`)).err);await db.exec(`update nguoi_dung set trang_thai='dang_dung' where id='${id(2)}';update phien_dang_nhap set dong_luc=null where nguoi_id='${id(2)}'`);
// --- trưởng phòng đưa thành viên ra khỏi phòng
const mb=await one('mai',`select dang_tai_lieu('Bài ở phòng nước','huong_dan','${id(11)}','gioi_han','f','pdf','','','',${A(11)})`);
chk('Người khác không đưa ra khỏi phòng được',await one('duc',`select dua_khoi_phong('${id(1)}','${id(11)}')`)==='KHONG_CO_QUYEN'&&await one('nam',`select dua_khoi_phong('${id(2)}','${id(11)}')`)==='KHONG_CO_QUYEN');
await as('nam',`select dua_khoi_phong('${id(1)}','${id(11)}')`);chk('Đưa ra khỏi phòng: tài khoản và phòng khác còn, bài về trưởng phòng, hết xem bài kín',await vai('mai','nuoc')===null&&await vai('mai','tc')==='thanh_vien'&&await one('mai','select toi()')===id(1)&&!(await thay('mai',mb))&&(await sql(`select phu_trach_id p from tai_lieu where id='${mb}'`))[0].p===id(2)&&(await as('mai','select coalesce(cau_chu(cau),noi_dung) n from thong_bao')).some(x=>/nam đã đưa bạn ra khỏi phòng/.test(x.n)));
const cg=(await as('admin','select * from bai_cho_giao()'));chk('Quản trị viên thấy có bài chờ giao nhưng không thấy tên bài kín',cg.length===1&&cg[0].ten===null&&(await as('nam','select ten t from bai_cho_giao()'))[0].t==='Bài ở phòng nước');
await db.exec(`insert into thanh_vien values('${id(11)}','${id(6)}','thanh_vien')`);await db.exec(`delete from duoc_xem where tai_lieu_id='${mb}';insert into duoc_xem values('${mb}',null,'${id(5)}')`);
chk('Quản trị viên giao lại được, nhưng không giao bài kín cho chính mình',await one('admin',`select giao_phu_trach('${mb}','${id(6)}')`)==='NGUOI_KHONG_PHU_HOP'&&!(await as('admin',`select giao_phu_trach('${mb}','${id(5)}')`)).err&&(await as('admin','select * from bai_cho_giao()')).length===0);await db.exec(`delete from thanh_vien where nguoi_id='${id(6)}' and phong_id not in (select id from phong where la_chung)`);
// --- quản trị viên sửa giới thiệu, Đọc trước
await as('nam',`select sap_doc_truoc('${id(11)}',array['${Q}','${T['Danh sách hộ dân tham gia']}','${T[U]}']::uuid[])`);await as('admin',`select sap_doc_truoc('${id(11)}',array['${T[U]}']::uuid[])`);
chk('Quản trị viên sắp Đọc trước: bài kín không thấy vẫn được giữ',(await as('nam',`select tai_lieu_id t from doc_truoc where phong_id='${id(11)}' order by thu_tu`)).map(x=>x.t).join()===[T[U],T['Danh sách hộ dân tham gia']].join()&&!(await as('admin',`select dat_gioi_thieu('${id(11)}','Mới')`)).err&&await one('duc',`select dat_gioi_thieu('${id(11)}','X')`)==='KHONG_CO_QUYEN');
// --- thông tin cá nhân
await as('mai',`select sua_thong_tin('nu','1996-05-12','0900 000 000','mai@vidu.org','Số 1, đường Ví Dụ')`);await as('mai',`select sua_thong_tin('nu','1996-05-12','0900 000 001',' ','Số 1')`);
chk('Tự sửa thông tin cá nhân, sửa lại thì ghi đè',(await as('mai','select so_dien_thoai s,email e from thong_tin_ca_nhan')).map(x=>x.s+x.e).join()==='0900 000 001null');
chk('Phòng Nhân sự và quản trị viên đọc được, đồng nghiệp và trưởng phòng thì không',await co('oanh','select 1 from thong_tin_ca_nhan')===1&&await co('admin','select 1 from thong_tin_ca_nhan')===1&&await co('nam','select 1 from thong_tin_ca_nhan')===0&&await co('duc','select 1 from thong_tin_ca_nhan')===0);
// --- báo sai thông tin khi kích hoạt
await db.exec(`insert into phien_dang_nhap(id,nguoi_id) values('${id(141)}','${id(41)}')`);P.chau=41;await as('chau',`select bao_ho_so_sai('Tôi ở phòng khác')`);
const kh=async()=>{try{await db.exec(`set role service_role;select kich_hoat('${id(41)}');reset role`);return 'xong'}catch(e){await db.exec('reset role');return e.message}};
chk('Đã báo sai thì chưa kích hoạt, Nhân sự được báo',await kh()==='CHO_SUA_THONG_TIN'&&(await as('oanh','select coalesce(cau_chu(cau),noi_dung) n from thong_bao')).some(x=>/Châu báo thông tin chưa đúng/.test(x.n)));
await as('oanh',`select xu_ly_ho_so_sai('${id(41)}')`);chk('Nhân sự sửa xong thì kích hoạt được',await kh()==='xong');
// --- bài hết hiệu lực, người đã xóa không còn dùng app
await db.exec('delete from thong_bao');await as('duc',`select ghi_luot_mo('${Q}')`);await db.exec(`insert into thong_bao(nguoi_id,loai,tai_lieu_id) values('${id(8)}','ban_moi','${Q}'),('${id(8)}','ban_moi','${Q}')`);await as('ha',`select xoa_bai('${Q}','Hết dùng')`);
chk('Bài bị gỡ: chỉ người từng được báo nhận tin, một lần; người chỉ tự mở thì không',(await as('binh',`select coalesce(cau_chu(cau),noi_dung) n from thong_bao where loai='het_hieu_luc'`)).length===1&&(await as('duc',`select 1 from thong_bao where loai='het_hieu_luc'`)).length===0&&!(await thay('duc',Q)));
await as('lan',`select dang_lai('${Q}')`);await db.exec(`update nguoi_dung set trang_thai='da_xoa' where id='${id(4)}'`);chk('Người đã xóa bài không còn dùng app thì quản trị viên xác nhận',(await cho('admin')).some(x=>x.viec==='dang_lai')&&!(await as('admin',`select xac_nhan_dang_lai('${Q}',true)`)).err&&await thay('duc',Q)&&(await as('binh',`select 1 from thong_bao where loai='het_hieu_luc'`)).length===0);
await as('nam',`select xoa_bai('${mb}','x')`);await as('lan',`select dang_lai('${mb}')`);await db.exec(`update nguoi_dung set trang_thai='da_xoa' where id='${id(2)}'`);chk('Xác nhận thay cho bài kín thì không lộ tên bài',(await cho('admin')).filter(x=>x.viec==='dang_lai').map(x=>x.ten+x.ly_do).join()==='null');
await db.exec(`update nguoi_dung set trang_thai='dang_dung' where id in ('${id(2)}','${id(4)}')`);
// --- danh sách bài và số chưa đọc
s='begin;';for(let j=0;j<23;j++){const a=id(1000+j),v=id(2000+j);s+=`insert into tai_lieu(id,ten,loai,phong_id,pham_vi,phu_trach_id,ban_hieu_luc_id) values('${a}','Phiếu số ${j}','bieu_mau','${id(14)}','chung','${id(5)}','${v}');insert into phien_ban(id,tai_lieu_id,so,duong_dan_file,loai_file,doi_gi,nguoi_dang,luc) values('${v}','${a}',1,'x','pdf','x','${id(5)}',now()+interval '${j} minutes');`}await db.exec(s+'commit');
const ds=(u,x)=>as(u,`select * from danh_sach_bai(${x})`);
const CH7=(await db.query('select id from phong where la_chung')).rows[0].id;
const t1=await ds('mai',`'phieu so'`),t3=await ds('mai',`'phieu so',null,null,3`);chk('Trang 1 có 10 bài mới nhất ở trên, trang 3 có 3 bài, tổng 23',t1.length===10&&t1[0].ten==='Phiếu số 22'&&Number(t1[0].tong)===23&&t3.length===3&&t3[2].ten==='Phiếu số 0');
chk('Máy tính 12 bài một trang, lọc theo phòng và loại, tìm theo người viết',(await ds('mai',`'','${CH7}','bieu_mau',1,12`)).length===12&&(await ds('mai',`'','${id(14)}','bieu_mau',1,12`)).length===0&&(await ds('mai',`'','${id(12)}'`)).every(x=>x.phong==='tc')&&(await ds('mai',`'ha'`)).some(x=>x.nguoi_viet==='ha'));
const kin=(await ds('duc',`'bảng lương'`))[0];chk('Khối bài viết: bài kín có phòng được xem, bài Chung thì không; người ngoài không thấy bài kín',kin?.phong_xem.join()==='tc'&&t1[0].phong_xem.length===0&&(await ds('nam',`'bảng lương'`)).length===0&&(await as('nam',`select phong_duoc_xem('${T[L]}') n`))[0].n.length===0);
await db.exec(`insert into thanh_vien values('${id(11)}','${id(1)}','thanh_vien') on conflict do nothing;delete from thong_bao;delete from danh_sach_nhan where tai_lieu_id='${T[U]}'`);const dem=async()=>Number((await as('mai',`select so from dem_chua_doc() where phong_id='${id(11)}'`))[0].so);
const d0=await dem();await as('lan',`select dat_nguoi_nhan('${T[U]}','can_xac_nhan','{}',${A(1)})`);const u2=await one('lan',`select thay_ban('${T[U]}','${V[U]}','z','pdf','','Đổi')`);const d1=await dem();await as('mai',`select ghi_luot_mo('${T[U]}')`);const d2=await dem();await as('mai',`select xac_nhan_da_doc('${u2}')`);const d3=await dem();
chk('Số chưa đọc: bài vừa ở Đọc trước vừa là thông báo quan trọng đếm một lần, xác nhận xong mới trừ',d0===2&&d1===2&&d2===2&&d3===1,[d0,d1,d2,d3].join());

// --- phòng riêng tư (Đức và Bình trong phòng; Hà ở Phòng Nhân sự; Mai, Nam, Lan là người ngoài)
const mang=(...x)=>`array[${x.map(v=>`'${v}'`).join()}]::uuid[]`;
const dang=(u,n,t,pv='chung',nx=mang(),ux=mang())=>one(u,`select dang_tai_lieu('${t}','huong_dan','${n}','${pv}','f','pdf','từ khóa ${t}','','',${nx},${ux})`);
chk('Mọi thành viên đăng được vào phòng công khai',la(await dang('ha',id(12),'Bài Hà gửi Tài chính'))&&la(await dang('mai',id(12),'Bài Mai gửi Tài chính')));
const R=await one('ha',`select them_phong('Dự án Kín','du_an','reu',true)`);
await db.exec(`insert into thanh_vien values('${R}','${id(3)}','truong_phong'),('${R}','${id(8)}','thanh_vien')`);
const nh=u=>co(u,`select 1 from phong where id='${R}'`),tv=u=>co(u,`select 1 from thanh_vien where phong_id='${R}'`);
chk('Phòng riêng tư: người trong phòng, Phòng Nhân sự và quản trị viên thấy phòng',await nh('duc')===1&&await nh('binh')===1&&await nh('ha')===1&&await nh('admin')===1&&await tv('ha')===2);
chk('Người ngoài không thấy phòng và không thấy thành viên của phòng',await nh('mai')===0&&await nh('nam')===0&&await nh('lan')===0&&await tv('nam')===0);
const k1=await dang('binh',R,'Sổ tay vườn rau');
chk('Bài mức Chung trong phòng riêng tư: mọi thành viên đọc được',la(k1)&&await thay('duc',k1)&&await thay('ha',k1)&&await thay('mai',k1)&&await thay('nam',k1)&&await thay('admin',k1));
const dsb=async(u,c,n)=>as(u,`select * from danh_sach_bai('${c}'${n?`,'${n}'`:''})`);const m1=(await dsb('mai','vườn rau'))[0],d1_=(await dsb('duc','vườn rau'))[0];
chk('Người ngoài thấy bài trong danh sách mà không thấy tên phòng, người trong phòng thì thấy',m1?.id===k1&&m1.nguoi_viet==='binh'&&m1.phong===null&&m1.phong_id===null&&d1_.phong==='Dự án Kín');
chk('Người ngoài không lọc được theo phòng riêng tư',(await dsb('mai','',R)).length===0&&(await dsb('duc','',R)).length===0&&(await dsb('mai','vườn rau',CH7)).length===1);
chk('Tìm kiếm thấy bài Chung của phòng riêng tư',(await tim('mai','vườn rau')).some(x=>x.ten==='Sổ tay vườn rau'));
chk('Người ngoài và quản trị viên không đăng, không lưu nháp vào phòng riêng tư',await dang('mai',R,'X')==='KHONG_CO_QUYEN'&&await dang('admin',R,'X')==='KHONG_CO_QUYEN'&&await one('nam',`select luu_ban_nhap(null,'X','huong_dan','${R}',null)`)==='KHONG_CO_QUYEN');
const k2=await dang('ha',R,'Bài Hà vào phòng kín');chk('Phòng Nhân sự đăng được vào phòng riêng tư',la(k2)&&await thay('binh',k2));
const k3=await dang('duc',R,'Bài nội bộ phòng kín','gioi_han',mang(R));chk('Bài Nội bộ trong phòng riêng tư: Phòng Nhân sự không đọc được nếu không được chọn',la(k3)&&await thay('binh',k3)&&!(await thay('ha',k3)));
const k4=await dang('duc',R,'Bài gửi ra ngoài','gioi_han',mang(R,id(14)),mang(id(1)));chk('Bài Giới hạn trong phòng riêng tư: chọn được phòng mình, phòng công khai và từng người',la(k4)&&await thay('binh',k4)&&await thay('lan',k4)&&await thay('mai',k4)&&!(await thay('nam',k4)));
chk('Người được chọn không thấy tên phòng riêng tư trong các phòng được xem',(await one('mai',`select phong_duoc_xem('${k4}')`)).join()==='hc');
chk('Người ngoài không chọn được phòng riêng tư làm phòng xem',await dang('lan',id(14),'Z','gioi_han',mang(R))==='KHONG_TIM_THAY');
await db.exec(`insert into thanh_vien values('${id(14)}','${id(1)}','thanh_vien') on conflict do nothing;delete from thong_bao`);
const c1=await dang('ha',id(14),'Bài Hà ở Hành chính'),c2=await dang('lan',id(14),'Bài Lan ở Hành chính'),c3=await dang('mai',id(14),'Bài Mai ở Hành chính');await db.exec(`delete from thanh_vien where phong_id='${id(14)}' and nguoi_id='${id(1)}'`);
const hc=(await db.query(`select ten,loai,mau from phong where id='${id(14)}'`)).rows[0];const doiHC=k=>as('ha',`select sua_phong('${id(14)}','${hc.ten}','${hc.loai}','${hc.mau}'${k===undefined?'':','+k})`);
const pt=async t=>(await db.query(`select phu_trach_id p from tai_lieu where id='${t}'`)).rows[0].p;
const nhHC=u=>co(u,`select 1 from phong where id='${id(14)}'`);const tr=la(c2)&&la(c3)&&await thay('duc',c2)&&await thay('duc',c3);const kq=await doiHC(true);
chk('Chuyển sang riêng tư: bài Chung mọi người vẫn đọc, trưởng phòng được báo',tr&&!kq.err&&await thay('duc',c2)&&(await as('lan','select coalesce(cau_chu(cau),noi_dung) n from thong_bao')).some(x=>/sang riêng tư/.test(x.n)),kq.err);
chk('Bài của người ngoài vẫn ở trong phòng, người viết giữ nguyên',await pt(c3)===id(1)&&await pt(c1)===id(4)&&(await dsb('lan','Bài Mai ở')).length===1);
const bh=async t=>(await db.query(`select ban_hieu_luc_id b,phong_id n from tai_lieu where id='${t}'`)).rows[0];const b3_=(await bh(c3)).b;
const suaMai=(n,pv='chung',nx=mang())=>one('mai',`select luu_sua_doi('${c3}','${b3_}','Bài Mai sửa','huong_dan',${n?`'${n}'`:'null'},'${pv}',null,null,null,'','','',${nx})`);
chk('Người ngoài sửa bài mà giữ phòng riêng tư thì báo chưa chọn phòng',await suaMai(id(14))==='CHUA_CHON_PHONG'&&await suaMai(null)==='CHUA_CHON_PHONG'&&await one('mai',`select thay_ban('${c3}','${b3_}','z','pdf','','Đổi')`)==='CHUA_CHON_PHONG');
const s1=await suaMai(id(12),'gioi_han',mang(id(14)));chk('Người ngoài không giữ được phòng riêng tư làm phòng được xem',s1===1&&await one('mai',`select xuat_ban_sua_doi('${c3}')`)==='KHONG_TIM_THAY');
await as('mai',`select bo_sua_doi('${c3}')`);await suaMai(id(12));await as('mai',`select xuat_ban_sua_doi('${c3}')`);chk('Chọn phòng khác thì xuất bản được',(await bh(c3)).n===id(12));
chk('Người trong phòng và quản trị viên sửa mà vẫn giữ phòng',await one('lan',`select luu_sua_doi('${c2}','${(await bh(c2)).b}','Lan sửa','huong_dan','${id(14)}','chung')`)===1&&typeof await one('admin',`select luu_sua_doi('${c1}','${(await bh(c1)).b}','Sửa hộ','huong_dan','${id(14)}','chung')`)==='number');
await doiHC();chk('Sửa phòng mà không gửi lựa chọn thì vẫn riêng tư',await nhHC('mai')===0);await doiHC(false);chk('Chuyển lại công khai thì mọi người thấy phòng',await nhHC('mai')===1);
// Ngôn ngữ và chữ của thông báo
chk('Ngôn ngữ mặc định là tiếng Việt',await one('mai',`select ngon_ngu from nguoi_dung where id=toi()`)==='vi');
await as('mai',`select dat_ngon_ngu('en')`);
chk('Đổi ngôn ngữ chỉ đổi của chính mình',await one('mai',`select ngon_ngu from nguoi_dung where id=toi()`)==='en'&&await one('mai',`select count(*)::int from nguoi_dung where ngon_ngu='en'`)===1);
const saiNN=String((await as('mai',`select dat_ngon_ngu('fr')`)).err);
chk('Ngôn ngữ lạ thì từ chối',/NGON_NGU_KHONG_HOP_LE/.test(saiNN));
const cauNN={ma:'xoa_tai_lieu',nguoi:'Nam',ten:'Lịch {trực}',ly_do:'Trùng lịch'};
chk('Một thông báo đọc được bằng hai ngôn ngữ, tên giữ nguyên',await one('mai',`select cau_chu('${JSON.stringify(cauNN)}')`)==='Nam đã xóa tài liệu Lịch {trực}. Lý do: Trùng lịch'&&await one('mai',`select cau_chu('${JSON.stringify(cauNN)}','en')`)==='Nam deleted Lịch {trực}. Reason: Trùng lịch');
const thieuCau=(await as('mai',`select cau_chu('{"ma":"khong_co"}') c`))[0].c;chk('Mã câu lạ thì không ra chữ',thieuCau===null);
console.log(ok,'đạt',bad,'hỏng');
await dong();
