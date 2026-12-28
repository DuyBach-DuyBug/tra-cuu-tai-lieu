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

const cho=async u=>as(u,'select * from cho_toi_dong_y()'), con=async u=>(await sql(`select trang_thai<>'da_xoa' c from nguoi_dung where id='${id(P[u])}'`))[0].c;
const xoa=(u,v,l='Nghỉ việc')=>one(u,`select xoa_thanh_vien('${id(P[v])}','${l}')`), dn=async v=>(await sql(`select id from de_nghi_xoa_thanh_vien where nguoi_bi_xoa='${id(P[v])}' and trang_thai='cho'`))[0]?.id;
const ok1=(u,d)=>one(u,`select dong_y_xoa_thanh_vien('${d}')`);
// --- xóa thành viên
chk('Chỉ còn hai vai trò trong phòng',(await sql(`select enum_range(null::vai_tro)::text e`))[0].e==='{thanh_vien,truong_phong}');
chk('Người thường và trưởng phòng không tự xóa thành viên được, thiếu lý do bị chặn',await xoa('nam','mai')==='KHONG_CO_QUYEN'&&await xoa('oanh','mai',' ')==='THIEU_LY_DO');
chk('Nhân sự xóa: chờ xác nhận, người đó vẫn dùng app',await xoa('oanh','mai')===false&&await con('mai')&&await one('mai','select toi()')===id(1));
chk('Đề nghị chỉ hiện cho trưởng phòng của người đó',(await cho('nam')).map(x=>x.viec+x.ten+x.nguoi_de_nghi).join()==='xoa_thanh_vienmaioanh'&&(await cho('duc')).length+(await cho('ha')).length+(await cho('admin')).length+(await cho('mai')).length===0);
chk('Không gửi trùng đề nghị',await xoa('ha','mai')==='DA_CO_DE_NGHI');
let d=await dn('mai');chk('Người khác không xác nhận thay được',await ok1('oanh',d)==='CAN_NGUOI_KHAC_DONG_Y'&&await ok1('ha',d)==='CAN_NGUOI_KHAC_DONG_Y'&&await ok1('duc',d)==='KHONG_TIM_THAY'&&await ok1('mai',d)==='KHONG_TIM_THAY'&&await con('mai'));
chk('Người bị đề nghị không thấy đề nghị',(await as('mai','select 1 from de_nghi_xoa_thanh_vien')).length===0&&(await as('nam','select 1 from de_nghi_xoa_thanh_vien')).length===1);
await as('nam',`select dung_xoa_thanh_vien('${d}')`);chk('Trưởng phòng từ chối: người đề nghị được báo, không ai bị xóa',await con('mai')&&(await as('oanh','select coalesce(cau_chu(cau),noi_dung) n from thong_bao')).some(x=>/nam từ chối/.test(x.n))&&await ok1('nam',d)==='DE_NGHI_DA_XONG');
await xoa('oanh','mai');d=await dn('mai');await as('oanh',`select dung_xoa_thanh_vien('${d}')`);chk('Người đề nghị hủy được',(await sql(`select trang_thai t from de_nghi_xoa_thanh_vien where id='${d}'`))[0].t==='da_huy'&&(await cho('nam')).length===0);
await db.exec(`insert into thanh_vien values('${id(12)}','${id(1)}','thanh_vien');delete from thong_bao`);await xoa('oanh','mai');d=await dn('mai');chk('Người ở hai phòng: cả hai trưởng phòng đều xác nhận được',(await cho('nam')).length===1&&(await cho('duc')).length===1);
await ok1('duc',d);const mx=(await sql(`select nguoi_xoa x,xoa_luc is not null l from nguoi_dung where id='${id(1)}'`))[0];chk('Một trưởng phòng xác nhận là đủ, có lưu người xóa và giờ',!(await con('mai'))&&mx.x===id(33)&&mx.l&&(await cho('nam')).length===0&&await one('mai','select toi()')===null);
chk('Trưởng phòng kia và người đề nghị được báo',(await as('nam','select coalesce(cau_chu(cau),noi_dung) n from thong_bao')).some(x=>/đã xóa thành viên mai/.test(x.n))&&(await as('oanh','select coalesce(cau_chu(cau),noi_dung) n from thong_bao')).some(x=>/duc đã xác nhận/.test(x.n)));
await as('admin',`select khoi_phuc_thanh_vien('${id(1)}')`);chk('Khôi phục thì xóa dấu người xóa',(await sql(`select nguoi_xoa x from nguoi_dung where id='${id(1)}'`))[0].x===null);await db.exec(`update nguoi_dung set trang_thai='dang_dung' where id='${id(1)}';delete from thanh_vien where nguoi_id='${id(1)}' and phong_id='${id(12)}'`);await db.exec(`update phien_dang_nhap set dong_luc=null where nguoi_id='${id(1)}'`);
chk('Trưởng phòng duy nhất còn tài liệu: chưa đề nghị xóa được',await xoa('oanh','lan')==='CAN_BAN_GIAO'&&await xoa('admin','lan')==='CAN_BAN_GIAO'&&await con('lan'));
await as('ha',`select ban_giao('${id(5)}','${id(14)}','${id(33)}')`);await as('ha',`select ban_giao('${id(3)}','${id(12)}','${id(8)}')`);
chk('Xóa trưởng phòng: trưởng phòng nhân sự xác nhận',await xoa('oanh','lan')===false&&(await cho('ha')).length===1&&(await ok1('ha',await dn('lan')))!=='CAN_NGUOI_KHAC_DONG_Y'&&!(await con('lan')));
chk('Trưởng phòng nhân sự tự đề nghị xóa trưởng phòng: người khác phải xác nhận',await xoa('ha','duc')===false&&await ok1('ha',await dn('duc'))==='CAN_NGUOI_KHAC_DONG_Y'&&(await cho('admin')).length===1);
await as('admin',`select dung_xoa_thanh_vien('${await dn('duc')}')`);
await db.exec(`insert into thanh_vien values('${id(11)}','${id(33)}','truong_phong')`);chk('Người đề nghị cũng là trưởng phòng của người đó thì xóa ngay',await xoa('oanh','mai')===true&&!(await con('mai')));await db.exec(`delete from thanh_vien where nguoi_id='${id(33)}' and phong_id='${id(11)}'`);
chk('Quản trị viên xóa ngay; thành viên nhân sự không xóa được người Phòng Nhân sự',await xoa('oanh','ha')==='KHONG_CO_QUYEN'&&await xoa('admin','binh')===true&&!(await con('binh')));
await xoa('oanh','moi');d=await dn('moi');chk('Người chưa có phòng: trưởng phòng nhân sự xác nhận',(await cho('ha')).length===1);await db.exec(`insert into thanh_vien values('${id(13)}','${id(7)}','thanh_vien')`);chk('Thành quản trị viên trong lúc chờ thì chỉ quản trị viên xóa được',await (async()=>{await db.exec(`update nguoi_dung set la_quan_tri=true where id='${id(7)}'`);const e=await ok1('ha',d);await db.exec(`update nguoi_dung set la_quan_tri=false where id='${id(7)}'`);return e==='CHI_QUAN_TRI_VIEN'&&await con('moi')})());
await db.exec(`insert into rieng.tai_khoan values('${id(40)}') on conflict do nothing`);await as('oanh',`select tao_ho_so('${id(40)}','Mới','moi40',array['${id(11)}']::uuid[],array['thanh_vien']::vai_tro[])`);chk('Lưu người thêm thành viên',(await sql(`select nguoi_them x from nguoi_dung where id='${id(40)}'`))[0]?.x===id(33));
// --- xóa phòng khi Phòng Nhân sự không có trưởng phòng khác
await db.exec(`update thanh_vien set vai_tro='thanh_vien' where nguoi_id='${id(4)}' and phong_id not in (select id from phong where la_chung)`);const n1=await one('oanh',`select xoa_phong('${id(11)}','Kết thúc')`);chk('Nhân sự chưa có trưởng phòng: quản trị viên xác nhận thay',(await cho('admin')).filter(x=>x.viec==='xoa_phong').length===1&&(await cho('nam')).length===1);await as('oanh',`select dung_xoa_phong('${n1}')`);
await db.exec(`update thanh_vien set vai_tro='truong_phong' where nguoi_id='${id(4)}' and phong_id not in (select id from phong where la_chung)`);const n2=await one('ha',`select xoa_phong('${id(11)}','Kết thúc')`);chk('Trưởng phòng nhân sự đề nghị là đã xác nhận một bên',(await cho('admin')).length===0&&(await cho('nam')).length===1&&await one('nam',`select dong_y_xoa_phong('${n2}')`)===true);await as('admin',`select khoi_phuc_phong('${id(11)}')`);
await db.exec(`insert into thanh_vien values('${id(11)}','${id(4)}','truong_phong')`);const n3=await one('ha',`select xoa_phong('${id(11)}','Kết thúc')`);chk('Một người giữ cả hai vai không tự xóa một mình',(await sql(`select xoa_luc x from phong where id='${id(11)}'`))[0].x===null&&await one('ha',`select dong_y_xoa_phong('${n3}')`)==='CAN_NGUOI_KHAC_DONG_Y'&&(await cho('admin')).length===1);await as('ha',`select dung_xoa_phong('${n3}')`);await db.exec(`delete from thanh_vien where nguoi_id='${id(4)}' and phong_id='${id(11)}'`);
// --- xóa bài và kho lưu trữ
await db.exec(`update nguoi_dung set trang_thai='dang_dung' where id in ('${id(1)}','${id(5)}','${id(8)}');update phien_dang_nhap set dong_luc=null;delete from thong_bao`);
const kho=async u=>as(u,'select * from kho_luu_tru()'), xb=(u,t,l='')=>one(u,`select xoa_bai('${t}','${l}')`), dl=(u,t)=>one(u,`select dang_lai('${t}')`);
const c=await one('mai',`select dang_tai_lieu('Bài thử kho','huong_dan','${id(11)}','chung','fkho','pdf','chữ kho')`), nb=await one('mai',`select dang_tai_lieu('Bài nội bộ kho','huong_dan','${id(11)}','gioi_han','f','pdf','','','','{}','{${id(2)},${id(33)}}')`);
chk('Người xem thường không xóa được bài',await xb('duc',c,'x')==='KHONG_CO_QUYEN'&&await thay('duc',c));
chk('Nhân sự không xóa được bài Nội bộ dù được xem',await thay('oanh',nb)&&await xb('oanh',nb,'x')==='KHONG_CO_QUYEN');
chk('Người ngoài xóa bài Nội bộ: như không tồn tại',await xb('admin',nb,'x')==='KHONG_TIM_THAY');
chk('Xóa bài người khác phải ghi lý do',await xb('nam',c)==='THIEU_LY_DO'&&await xb('oanh',c,' ')==='THIEU_LY_DO');
await xb('oanh',c,'Trùng nội dung');chk('Nhân sự xóa bài mức Chung: ẩn với mọi người, kể cả người viết và tìm kiếm',!(await thay('mai',c))&&!(await thay('nam',c))&&!(await thay('oanh',c))&&(await tim('mai','Bài thử kho')).length===0&&await one('mai',`select ghi_luot_mo('${c}')`)==='KHONG_TIM_THAY');
chk('Người viết được báo kèm lý do',(await as('mai','select coalesce(cau_chu(cau),noi_dung) n from thong_bao')).some(x=>x.n==='oanh đã xóa tài liệu Bài thử kho. Lý do: Trùng nội dung'));
const k=(await kho('mai'))[0];chk('Bài đã xóa: chỉ người viết thấy, có người xóa, giờ và lý do',k?.id===c&&k.nguoi_xoa==='oanh'&&!!k.xoa_luc&&k.ly_do==='Trùng nội dung'&&k.dang_lai==='can_xac_nhan'&&(await kho('nam')).length+(await kho('oanh')).length+(await kho('admin')).length+(await kho('duc')).length===0);
chk('Đọc lại được nội dung trong kho, người ngoài thì không',(await as('mai',`select * from mo_kho('${c}')`))[0]?.duong_dan_file==='fkho'&&await one('oanh',`select mo_kho('${c}')`)==='KHONG_TIM_THAY');
chk('Người viết gửi đề nghị, chỉ người đã xóa nhận việc xác nhận',await dl('mai',c)===false&&(await kho('mai'))[0].dang_lai==='dang_cho'&&(await cho('oanh')).some(x=>x.viec==='dang_lai'&&x.ten==='Bài thử kho')&&(await cho('nam')).every(x=>x.viec!=='dang_lai')&&(await cho('admin')).every(x=>x.viec!=='dang_lai'));
const xn=(u,t,y)=>one(u,`select xac_nhan_dang_lai('${t}',${y})`);chk('Trưởng phòng, người viết không xác nhận thay được, không gửi trùng',await xn('nam',c,true)==='KHONG_TIM_THAY'&&await xn('mai',c,true)==='KHONG_TIM_THAY'&&await dl('mai',c)==='DA_CO_DE_NGHI'&&await dl('nam',c)==='KHONG_TIM_THAY');
await xn('oanh',c,false);chk('Từ chối: bài vẫn ẩn, người viết được báo và gửi lại được',!(await thay('mai',c))&&(await as('mai','select coalesce(cau_chu(cau),noi_dung) n from thong_bao')).some(x=>x.n==='oanh từ chối đăng lại tài liệu Bài thử kho')&&await dl('mai',c)===false);
await as('mai',`select huy_dang_lai('${c}')`);chk('Người viết hủy được đề nghị',(await cho('oanh')).every(x=>x.viec!=='dang_lai')&&await xn('oanh',c,true)==='DE_NGHI_DA_XONG');
await dl('mai',c);await xn('oanh',c,true);chk('Đồng ý: bài hiện lại như trước',await thay('duc',c)&&(await kho('mai')).length===0);
await xb('mai',nb);chk('Tự xóa bài mình không cần lý do, tự đăng lại được, giữ người xem cũ',(await kho('mai'))[0]?.dang_lai==='ngay'&&!(await as('mai',`select dang_lai('${nb}')`)).err&&await thay('oanh',nb)&&!(await thay('duc',nb)));
chk('Bài chưa xuất bản không sửa, không đổi người xem được',await (async()=>{await xb('nam',nb,'Sai số liệu');const r=[await one('mai',`select doi_pham_vi('${nb}','chung')`),await one('nam',`select thay_ban('${nb}',(select gen_random_uuid()),'x','pdf','','x')`)];return r.every(x=>x==='KHONG_TIM_THAY')})());
const M='Danh sách hộ dân tham gia',mm=await one('mai',`select ghi_luot_mo('${T[M]}')`);await xb('nam',T[M]);chk('Bài Bảo mật cao: phiên đang xem bị cắt, trong kho không mở được nội dung',await one('mai',`select kiem_ma('${mm}','${V[M]}')`)===false&&await one('nam',`select mo_kho('${T[M]}')`)==='BAO_MAT_TRONG_KHO'&&(await kho('mai')).every(x=>x.id!==T[M]));
chk('Nhật ký ghi xóa và đăng lại, Nhân sự không thấy',(await as('nam',`select 1 from nhat_ky where viec='tai_lieu.xoa'`)).length>0&&(await as('nam',`select 1 from nhat_ky where viec='tai_lieu.dang_lai'`)).length>0&&(await as('oanh',`select 1 from nhat_ky where viec like 'tai_lieu%' and tai_lieu_id not in(select id from tai_lieu where phu_trach_id=toi())`)).length===0);
chk('Không gọi được hàm phụ xóa thẳng',/permission denied/.test((await as('oanh',`select thuc_xoa('${id(2)}','${id(33)}','x')`)).err||'')&&/permission denied/.test((await as('oanh',`update tai_lieu set trang_thai='xuat_ban'`)).err||''));
console.log(ok,'đạt',bad,'hỏng');
await dong();
