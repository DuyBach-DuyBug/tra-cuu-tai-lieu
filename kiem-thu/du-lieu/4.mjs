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
// --- phiên đăng nhập 30 ngày
await db.exec(`update phien_dang_nhap set mo_luc=now()-interval '29 days' where nguoi_id='${id(5)}'`);chk('Phiên 29 ngày còn dùng được',await one('lan','select toi()')===id(5));
await db.exec(`update phien_dang_nhap set mo_luc=now()-interval '30 days 1 minute' where nguoi_id='${id(5)}'`);chk('Quá 30 ngày thì hết phiên',await one('lan','select toi()')===null&&await co('lan','select 1 from ho_so_cua_toi()')===0);
await db.exec(`update phien_dang_nhap set mo_luc=now() where nguoi_id='${id(5)}'`);
// --- phiên xem 15 phút
await db.exec(`insert into duoc_xem values('${LG}',null,'${id(5)}')`); // Lan được chọn, Bình phụ trách, Đức quản lý
const m1=await one('lan',`select ghi_luot_mo('${LG}')`);
chk('Mở bài mật có phiên đúng 15 phút',(await as('lan',`select extract(epoch from het_luc-mo_luc)::int s from phien_xem where ma_truy_vet='${m1}'`))[0]?.s===900);
chk('Trong phiên lấy được file, người khác không dùng được mã',await one('lan',`select kiem_ma('${m1}','${V[L]}')`)===true&&await one('duc',`select kiem_ma('${m1}','${V[L]}')`)===false);
chk('Người phụ trách và quản lý thấy ai đang xem',(await as('binh',`select ten from dang_xem('${LG}')`))[0]?.ten==='lan'&&(await as('duc',`select ten from dang_xem('${LG}')`)).length===1);
chk('Người xem và người ngoài không thấy ai đang xem',await one('lan',`select ten from dang_xem('${LG}')`)==='KHONG_CO_QUYEN'&&await one('ha',`select ten from dang_xem('${LG}')`)==='KHONG_TIM_THAY'&&await co('admin','select 1 from phien_xem')===0);
const tb=async u=>as(u,`select ma_xem,da_xem from thong_bao where loai='dang_xem'`);
chk('Chỉ người phụ trách nhận thông báo',(await tb('binh')).length===1&&(await tb('duc')).length===0&&(await tb('lan')).length===0);
const m2=await one('lan',`select ghi_luot_mo('${LG}')`);chk('Mở lại: mã mới, phiên cũ đóng, không dồn thông báo',m1!==m2&&(await as('binh',`select ma_truy_vet from dang_xem('${LG}')`)).map(x=>x.ma_truy_vet).join()===m2&&(await tb('binh')).map(x=>x.ma_xem).join()===m2&&await one('lan',`select kiem_ma('${m1}','${V[L]}')`)===false);
await as('binh','select danh_dau_da_xem()');await one('lan',`select ghi_luot_mo('${LG}')`);chk('Thông báo đã xem thì lần mở sau báo tiếp',(await tb('binh')).length===2);
await one('binh',`select ghi_luot_mo('${LG}')`);chk('Tự mở bài mình phụ trách thì không báo',(await tb('binh')).length===2);
const m3=await one('lan',`select ghi_luot_mo('${LG}')`);await as('duc',`select dong_xem('${m3}')`);const con=await one('lan',`select kiem_ma('${m3}','${V[L]}')`);await as('lan',`select dong_xem('${m3}')`);
chk('Rời trang thì hết đang xem, người khác không đóng hộ được',con===true&&await one('lan',`select kiem_ma('${m3}','${V[L]}')`)===false&&!(await as('duc',`select ten from dang_xem('${LG}')`)).some(x=>x.ten==='lan'));
const m4=await one('lan',`select ghi_luot_mo('${LG}')`);await db.exec(`update phien_xem set mo_luc=now()-interval '15 minutes',het_luc=now() where ma_truy_vet='${m4}'`);chk('Hết 15 phút: không lấy được file, hết đang xem, nhật ký vẫn còn',await one('lan',`select kiem_ma('${m4}','${V[L]}')`)===false&&!(await as('duc',`select ten from dang_xem('${LG}')`)).some(x=>x.ten==='lan')&&await co('duc',`select 1 from nhat_ky where ma_truy_vet='${m4}'`)===1);
const m5=await one('lan',`select ghi_luot_mo('${LG}')`);await db.exec(`delete from duoc_xem where nguoi_id='${id(5)}'`);chk('Bị bỏ quyền giữa phiên thì không lấy được file nữa',await one('lan',`select kiem_ma('${m5}','${V[L]}')`)===false);
await one('ha',`select ghi_luot_mo('${T[U]}')`);chk('Tài liệu Chung không tạo phiên xem, không báo',(await sql(`select 1 from phien_xem where tai_lieu_id='${T[U]}'`)).length===0);
chk('Không ghi thẳng được vào bảng mới',/permission denied/.test((await as('lan',`update phien_xem set het_luc=now()+interval '1 day'`)).err)&&/permission denied/.test((await as('ha',`insert into de_nghi_xoa_phong(phong_id,nguoi_de_nghi,ly_do) values('${id(11)}','${id(4)}','x')`)).err));
// --- thêm, sửa phòng
const gm=await one('ha',`select them_phong(' Phòng Truyền thông ','phong_ban','hong')`);chk('Nhân sự thêm phòng, mọi người thấy ngay với màu đã chọn',(await as('mai',`select ten,mau from phong where id='${gm}'`))[0]?.mau==='hong');
chk('Quản trị viên thêm được, người khác không',/^[0-9a-f-]{36}$/.test(await one('admin',`select them_phong('Dự án Mới','du_an','reu')`))&&await one('nam',`select them_phong('X','du_an','reu')`)==='KHONG_CO_QUYEN'&&await one('nam',`select sua_phong('${id(11)}','X','du_an','reu')`)==='KHONG_CO_QUYEN');
chk('Trùng tên phòng bị từ chối, kể cả khác chữ hoa',await one('ha',`select them_phong('phòng truyền thông','phong_ban','tim')`)==='TRUNG_TEN_PHONG');
chk('Màu ngoài bảng màu bị từ chối',/phong_mau_check/.test(await one('ha',`select them_phong('Y','phong_ban','do')`)));
await as('ha',`select sua_phong('${id(11)}','Dự án Nước','du_an','xanh_troi')`);chk('Nhân sự sửa tên, loại, màu và quản lý được báo',(await as('nam',`select ten,loai,mau from phong where id='${id(11)}'`)).map(x=>[x.ten,x.loai,x.mau].join())[0]==='Dự án Nước,du_an,xanh_troi'&&await co('nam',`select 1 from thong_bao where loai='phong'`)===1);
// --- xóa phòng
const xoa=(u,g,l='Dự án đã kết thúc')=>one(u,`select xoa_phong('${g}','${l}')`), cho=async u=>(await as(u,'select * from cho_toi_dong_y()'));
const conNhom=async g=>(await sql(`select xoa_luc is null c from phong where id='${g}'`))[0].c;
chk('Chặn: người thường, thiếu lý do, Phòng Nhân sự, phòng chưa có quản lý',await xoa('nam',id(11))==='KHONG_CO_QUYEN'&&await xoa('ha',id(11),' ')==='THIEU_LY_DO'&&await xoa('admin',id(13))==='KHONG_XOA_NHAN_SU'&&await xoa('ha',gm)==='PHONG_CHUA_CO_TRUONG_PHONG');
const n1=await xoa('oanh',id(11));chk('Nhân sự đề nghị: phòng còn nguyên, chờ cả hai bên',await conNhom(id(11))&&(await cho('nam')).length===1&&(await cho('ha')).length===1&&(await cho('admin')).length===0&&(await cho('oanh')).length===0&&(await cho('duc')).length===0);
{const x=(await cho('ha'))[0];chk('Đề nghị hiện số thành viên, không lộ số tài liệu',x.so_thanh_vien===2&&!('so_tai_lieu' in x));}
chk('Không gửi trùng đề nghị',await xoa('ha',id(11))==='DA_CO_DE_NGHI');
chk('Thành viên nhân sự và trưởng phòng khác không đồng ý thay được',await one('oanh',`select dong_y_xoa_phong('${n1}')`)==='CAN_NGUOI_KHAC_DONG_Y'&&await one('duc',`select dong_y_xoa_phong('${n1}')`)==='KHONG_TIM_THAY');
await as('nam',`select dung_xoa_phong('${n1}')`);chk('Quản lý từ chối: dừng, người đề nghị được báo',await conNhom(id(11))&&(await cho('ha')).length===0&&(await as('oanh',`select coalesce(cau_chu(cau),noi_dung) n from thong_bao where loai='phong'`)).some(x=>/nam từ chối/.test(x.n))&&await one('admin',`select dong_y_xoa_phong('${n1}')`)==='DE_NGHI_DA_XONG');
const n2=await xoa('oanh',id(11));await as('oanh',`select dung_xoa_phong('${n2}')`);chk('Người đề nghị hủy được',(await sql(`select trang_thai t from de_nghi_xoa_phong where id='${n2}'`))[0].t==='da_huy');
const n3=await xoa('oanh',id(11));chk('Một bên đồng ý thì chưa xóa, đồng ý hai lần không thay bên kia',await one('nam',`select dong_y_xoa_phong('${n3}')`)===false&&await one('nam',`select dong_y_xoa_phong('${n3}')`)==='CAN_NGUOI_KHAC_DONG_Y'&&await conNhom(id(11)));
const nuoc=T['Hướng dẫn lấy mẫu nước'], mat=T['Danh sách hộ dân tham gia'];await db.exec(`insert into duoc_xem values('${LG}','${id(11)}',null);insert into danh_sach_nhan values('${T['Quy trình đặt xe công tác']}','${id(11)}',null,'can_xac_nhan')`);
chk('Trước khi xóa: Mai thấy bài mật chia sẻ cho phòng',await thay('mai',LG));const mx=await one('mai',`select ghi_luot_mo('${mat}')`);
chk('Đủ hai bên thì phòng bị xóa ngay, có lưu người thêm và người xóa',await one('ha',`select dong_y_xoa_phong('${n3}')`)===true&&!(await conNhom(id(11)))&&(await sql(`select nguoi_xoa x from phong where id='${id(11)}'`))[0].x===id(33)&&(await sql(`select nguoi_them x from phong where id='${gm}'`))[0].x===id(4));
chk('Tài liệu của phòng ẩn với mọi người, cả tìm kiếm',!(await thay('mai',nuoc))&&!(await thay('nam',nuoc))&&!(await thay('nam',mat))&&!(await thay('admin',nuoc))&&(await tim('ha','lấy mẫu nước')).every(x=>x.ten!=='Hướng dẫn lấy mẫu nước')&&await one('nam',`select thay_ban('${nuoc}','${id(1)}','x','pdf','','x')`)==='KHONG_TIM_THAY');
chk('Phiên đang xem bị cắt',await one('mai',`select kiem_ma('${mx}','${V['Danh sách hộ dân tham gia']}')`)===false);
chk('Quyền xem nhờ phòng đã xóa mất theo, tài liệu Chung khác vẫn thấy',!(await thay('mai',LG))&&await thay('mai',T[U]));
chk('Phòng ẩn với mọi người trừ quản trị viên',await co('ha',`select 1 from phong where id='${id(11)}'`)===0&&await co('admin',`select 1 from phong where id='${id(11)}'`)===1);
chk('Thành viên vẫn dùng app và được báo',await one('mai','select toi()')===id(1)&&(await as('mai',`select coalesce(cau_chu(cau),noi_dung) n from thong_bao where loai='phong'`)).some(x=>/đã bị xóa/.test(x.n))&&(await as('mai','select phong from ho_so_cua_toi()'))[0].phong.length===0);
chk('Không đăng, không thêm người, không chia sẻ vào phòng đã xóa',await one('nam',`select dang_tai_lieu('X','huong_dan','${id(11)}','chung','f','pdf','')`)==='KHONG_CO_QUYEN'&&await one('admin',`select dat_vai_tro('${id(5)}','${id(11)}','thanh_vien')`)==='KHONG_TIM_THAY'&&await one('duc',`select doi_pham_vi('${T['Kế hoạch cắt giảm ngân sách']}','bao_mat',${A(11)})`)==='PHONG_DA_XOA');
await as('lan',`select thay_ban('${T['Quy trình đặt xe công tác']}','${V['Quy trình đặt xe công tác']}','g','pdf','','Đổi')`);chk('Danh sách nhận không gửi cho phòng đã xóa',(await sql(`select 1 from thong_bao where tai_lieu_id='${T['Quy trình đặt xe công tác']}'`)).length===0);
chk('Tên phòng đã xóa dùng lại được',/^[0-9a-f-]{36}$/.test(await one('ha',`select them_phong('Dự án Nước','du_an','ngoc')`)));
chk('Nhân sự không khôi phục được; trùng tên thì phải đổi',await one('ha',`select khoi_phuc_phong('${id(11)}')`)==='KHONG_CO_QUYEN'&&await one('admin',`select khoi_phuc_phong('${id(11)}')`)==='TRUNG_TEN_PHONG');
await as('admin',`select khoi_phuc_phong('${id(11)}','Dự án Nước cũ')`);chk('Khôi phục với tên mới',(await sql(`select ten t from phong where id='${id(11)}'`))[0].t==='Dự án Nước cũ');
chk('Khôi phục: phòng, vai trò, tài liệu và chia sẻ trở lại như cũ',await conNhom(id(11))&&await vai('nam','nuoc')==='truong_phong'&&await thay('mai',nuoc)&&await thay('nam',mat)&&await thay('mai',LG)&&!(await thay('lan',mat)));
// quản trị viên tự đề nghị; một người giữ hai vai trò
await db.exec('delete from thong_bao');const n4=await xoa('admin',id(12),'Dự án dừng');chk('Quản trị viên xóa phòng: xóa ngay, không cần ai đồng ý, trưởng phòng được báo kèm lý do',n4===null&&!(await conNhom(id(12)))&&(await as('duc','select coalesce(cau_chu(cau),noi_dung) n from thong_bao')).some(x=>x.n==='Phòng tc đã bị xóa. Lý do: Dự án dừng'));await as('admin',`select khoi_phuc_phong('${id(12)}')`);
await db.exec(`insert into thanh_vien values('${id(13)}','${id(8)}','truong_phong')`);const n5=await xoa('ha',id(12));chk('Trưởng phòng nhân sự đề nghị là đã đồng ý một bên',/^[0-9a-f-]{36}$/.test(n5)&&await conNhom(id(12))&&(await cho('duc')).length===1);
await db.exec(`update thanh_vien set vai_tro='thanh_vien' where nguoi_id='${id(4)}' and phong_id='${id(13)}'`);chk('Người đồng ý trước mất vai trò thì phải có người khác đồng ý lại',await one('duc',`select dong_y_xoa_phong('${n5}')`)===false&&await conNhom(id(12)));
chk('Quản trị viên đồng ý thay được cho bên còn thiếu',await one('admin',`select dong_y_xoa_phong('${n5}')`)===true&&!(await conNhom(id(12))));await db.exec(`update thanh_vien set vai_tro='truong_phong' where nguoi_id='${id(4)}' and phong_id='${id(13)}'`);
chk('Không đặt tên phòng là Chung',await one('ha',`select them_phong('Chung','phong_ban','tim')`)==='TEN_DANH_RIENG');
const nk=JSON.stringify(await as('ha','select viec from nhat_ky'));chk('Nhật ký quyền ghi đủ các bước về phòng',['them_phong','sua_phong','de_nghi_xoa_phong','dong_y_xoa_phong','dung_xoa_phong','xoa_phong','khoi_phuc_phong'].every(x=>nk.includes('quyen.'+x)));
console.log(ok,'đạt',bad,'hỏng');
await dong();
