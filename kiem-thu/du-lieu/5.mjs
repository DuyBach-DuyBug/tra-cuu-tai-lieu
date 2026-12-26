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
await db.exec('update nguoi_dung set la_mau=false');
// --- bản nháp
const la=x=>/^[0-9a-f-]{36}$/.test(x), nh=(x='null',t='Ghi chú khảo sát',s="'# Việc cần làm'",them='')=>`select luu_ban_nhap(${x},'${t}',null,null,null,${s}${them})`;
const b1=await one('mai',nh());chk('Lưu nháp khi chưa chọn loại, phòng, người xem',la(b1));
chk('Nháp trống hoàn toàn thì không lưu',await one('mai',nh('null',' ',"' '"))==='BAN_NHAP_TRONG');
chk('Người viết thấy nháp của mình',await co('mai','select 1 from ban_nhap')===1);
chk('Trưởng phòng, nhân sự, quản trị viên không thấy',await co('nam','select 1 from ban_nhap')===0&&await co('ha','select 1 from ban_nhap')===0&&await co('admin','select 1 from ban_nhap')===0);
chk('Người khác không sửa, không xóa được',await one('nam',nh(`'${b1}'`))==='KHONG_TIM_THAY'&&await one('admin',`select xoa_ban_nhap('${b1}')`)==='KHONG_TIM_THAY');
chk('Không ghi thẳng vào bảng được',/permission denied/.test((await as('mai',`update ban_nhap set ten='x'`)).err)&&/permission denied/.test((await as('mai',`insert into ban_nhap(nguoi_id) values('${id(1)}')`)).err));
chk('Lưu lại là sửa nháp cũ, không tạo thêm',await one('mai',nh(`'${b1}'`,'Ghi chú khảo sát hộ dân'))===b1&&(await as('mai','select ten from ban_nhap')).map(x=>x.ten).join()==='Ghi chú khảo sát hộ dân');
chk('Tìm kiếm không ra nháp, không ai được báo',(await tim('mai','ghi chú khảo sát hộ dân')).every(x=>!/Ghi chú/.test(x.ten))&&(await sql('select 1 from thong_bao')).length===0);
await db.exec(`update phong set rieng_tu=true where id='${id(12)}'`);chk('Không lưu nháp vào phòng riêng tư của người khác',await one('mai',`select luu_ban_nhap(null,'X','huong_dan','${id(12)}',null)`)==='KHONG_CO_QUYEN');await db.exec(`update phong set rieng_tu=false where id='${id(12)}'`);
const b2=await one('mai',`select luu_ban_nhap(null,'Bài hai','huong_dan','${id(11)}','gioi_han',null,'nhap/f.pdf','pdf','','',${A(11)})`);chk('Nháp giữ được file và lựa chọn người xem',(await as('mai',`select * from ban_nhap where id='${b2}'`))[0]?.phong_xem[0]===id(11));
const dang=(b,pv="'chung'",u='mai')=>one(u,`select dang_tai_lieu('Ghi chú khảo sát hộ dân','huong_dan','${id(u==='mai'?11:u==='lan'?14:12)}',${pv},'f.pdf','pdf','',tu_nhap=>'${b}')`);
chk('Đăng lỗi thì nháp còn nguyên',await dang(b1,'null')==='CHUA_CHON_PHAM_VI'&&await co('mai','select 1 from ban_nhap')===2);
chk('Người khác đăng kèm mã nháp của Mai không làm mất nháp',la(await dang(b1,"'chung'",'lan'))&&await co('mai','select 1 from ban_nhap')===2);
const tl=await dang(b1);chk('Đăng xong: thành tài liệu, nháp mất, nháp khác còn',la(tl)&&await thay('lan',tl)&&(await as('mai','select id from ban_nhap')).map(x=>x.id).join()===b2);
await as('mai',`select xoa_ban_nhap('${b2}')`);chk('Xóa nháp',await co('mai','select 1 from ban_nhap')===0);
// --- loại tài liệu thêm được
const ma=await one('mai',`select them_loai('  Biên   bản họp ')`);chk('Thành viên thêm loại mới, khoảng trắng được gọn lại',la(ma)&&(await as('lan',`select ten from loai_tai_lieu where ma='${ma}'`))[0].ten==='Biên bản họp');
chk('Trùng tên, khác dấu hoặc chữ hoa: dùng loại đã có',await one('lan',`select them_loai('BIEN BAN HOP')`)===ma&&await one('lan',`select them_loai('quy trinh')`)==='quy_trinh'&&(await sql('select 1 from loai_tai_lieu')).length===5);
chk('Tên trống hoặc quá dài thì không thêm',await one('mai',`select them_loai('  ')`)==='THIEU_THONG_TIN'&&await one('mai',`select them_loai('${'a'.repeat(51)}')`)==='THIEU_THONG_TIN');
const tm=await one('mai',`select dang_tai_lieu('Họp tổ nước','${ma}','${id(11)}','chung','f','pdf','')`);chk('Đăng và lọc theo loại mới',la(tm)&&(await as('lan',`select tai_lieu_id t from tim('họp',null,'${ma}')`)).map(x=>x.t).join()===tm);
chk('Loại không có thì không đăng được',await one('mai',`select dang_tai_lieu('X','khong_co','${id(11)}','chung','f','pdf','')`)==='KHONG_CO_LOAI');
chk('Chỉ quản trị viên đổi tên, xóa, đếm',await one('ha',`select sua_loai('${ma}','X')`)==='CHI_QUAN_TRI_VIEN'&&await one('nam',`select xoa_loai('${ma}')`)==='CHI_QUAN_TRI_VIEN'&&await one('mai',`select * from dem_loai()`)==='CHI_QUAN_TRI_VIEN');
chk('Đổi tên thì tài liệu theo tên mới; trùng thì báo',await one('admin',`select sua_loai('${ma}','quy trình')`)==='TRUNG_TEN_LOAI'&&!(await as('admin',`select sua_loai('${ma}','Biên bản')`)).err&&(await as('lan',`select l.ten from tai_lieu t join loai_tai_lieu l on l.ma=t.loai where t.id='${tm}'`))[0].ten==='Biên bản');
chk('Loại đang dùng thì không xóa được',await one('admin',`select xoa_loai('${ma}')`)==='LOAI_DANG_DUNG'&&Number((await as('admin','select * from dem_loai()')).find(x=>x.ma===ma).so)===1);
const m2=await one('lan',`select them_loai('Loại gõ nhầm')`), b3=await one('lan',`select luu_ban_nhap(null,'N','${m2}',null,null)`);chk('Loại chưa dùng thì xóa được, bản nháp quay về chưa chọn loại',!(await as('admin',`select xoa_loai('${m2}')`)).err&&(await as('lan',`select loai from ban_nhap where id='${b3}'`))[0].loai===null);
chk('Quản trị viên thêm được loại; không ghi thẳng vào bảng',la(await one('admin',`select them_loai('Hợp đồng')`))&&/permission denied/.test((await as('mai',`insert into loai_tai_lieu(ten) values('Z')`)).err));
await one('mai',nh());await as('admin',`select xoa_thanh_vien('${id(1)}','Nghỉ việc')`);chk('Người bị xóa không đọc và không lưu nháp được nữa',await co('mai','select 1 from ban_nhap')===0&&await one('mai',nh())==='KHONG_CO_QUYEN');
console.log(ok,'đạt',bad,'hỏng');
await dong();
