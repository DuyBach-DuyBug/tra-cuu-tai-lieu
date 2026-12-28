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
// --- đăng bài và người xem
const c=await one('mai',`select dang_tai_lieu('Bài của Mai','huong_dan','${id(11)}','chung','f','pdf','chữ trong bài','','','{}','{}','# Bài của Mai')`);
chk('Thành viên đăng được ở phòng mình, mọi người thấy ngay',await thay('ha',c)&&await thay('admin',c));
chk('Người đăng là người phụ trách',(await as('mai',`select phu_trach_id p from tai_lieu where id='${c}'`))[0].p===id(1));
chk('Giữ chữ gốc của bài viết trong app',(await as('mai',`select noi_dung_soan n from phien_ban where tai_lieu_id='${c}'`))[0].n==='# Bài của Mai');
chk('Quản trị viên không ở phòng nào thì không đăng được',await one('admin',`select dang_tai_lieu('X','huong_dan','${id(11)}','chung','f','pdf','')`)==='KHONG_CO_QUYEN');
for(const m of ['gioi_han','bao_mat']) chk(`${m}: chưa chọn người xem thì không đăng được`,await one('mai',`select dang_tai_lieu('X','huong_dan','${id(11)}','${m}','f','pdf','')`)==='CHUA_CHON_NGUOI_XEM');
const b=await one('mai',`select dang_tai_lieu('Mật của Mai','huong_dan','${id(11)}','bao_mat','f','pdf','chữ mật','','',${A(12)},${A(5)})`);
const ai=async t=>{const r=[];for(const u of ['mai','nam','duc','binh','ha','lan','admin','moi'])if(await thay(u,t))r.push(u);return r.join()};
chk('Bảo mật cao: chỉ người đăng, trưởng phòng, phòng và người được chọn thấy',await ai(b)==='mai,nam,duc,binh,lan',await ai(b));
chk('Tìm nội dung mật: người ngoài không ra',!(await tim('ha','Mật của Mai')).some(x=>x.ten==='Mật của Mai')&&(await tim('lan','Mật của Mai'))[0]?.ten==='Mật của Mai');
chk('Người ngoài không đọc được danh sách người được xem',(await as('ha',`select * from duoc_xem`)).length===0&&(await as('lan',`select * from duoc_xem where tai_lieu_id='${b}'`)).length===0&&(await as('mai',`select * from duoc_xem where tai_lieu_id='${b}'`)).length===2);
chk('Không hỏi hộ được người khác có xem được tài liệu không',/permission denied/.test((await as('ha',`select nguoi_xem_duoc('${id(3)}','${b}')`)).err||''));
chk('Không gọi được hàm phụ đặt người xem',/permission denied/.test((await as('ha',`select dat_duoc_xem('${b}','{}',${A(4)})`)).err||''));
const ma=await one('duc',`select ghi_luot_mo('${b}')`);chk('Mở bài Bảo mật cao có mã, người đăng và trưởng phòng thấy nhật ký',(await as('mai',`select 1 from nhat_ky where ma_truy_vet='${ma}'`)).length===1&&(await as('nam',`select 1 from nhat_ky where ma_truy_vet='${ma}'`)).length===1);
chk('Người chỉ được xem không thấy nhật ký',(await as('lan',`select 1 from nhat_ky where ma_truy_vet='${ma}'`)).length===0&&(await as('admin',`select 1 from nhat_ky where ma_truy_vet='${ma}'`)).length===0&&(await as('ha',`select 1 from nhat_ky where ma_truy_vet='${ma}'`)).length===0);
const nb=await one('mai',`select dang_tai_lieu('Nội bộ của Mai','bieu_mau','${id(11)}','gioi_han','f','xlsx','','','','{}',${A(4)})`);
chk('Nội bộ nhận mọi loại file, mở không ghi nhật ký',await ai(nb)==='mai,nam,ha'&&await one('ha',`select ghi_luot_mo('${nb}')`)===null);
chk('Người được xem không sửa được',await one('ha',`select thay_ban('${nb}',(select ban_hieu_luc_id from tai_lieu where id='${nb}'),'x','pdf','','x')`)==='KHONG_CO_QUYEN'&&await one('ha',`select doi_pham_vi('${nb}','chung')`)==='KHONG_CO_QUYEN');
chk('Người ngoài đổi người xem: như không tồn tại',await one('ha',`select doi_pham_vi('${b}','bao_mat','{}',${A(4)})`)==='KHONG_TIM_THAY');
chk('File XLSX không chuyển sang Bảo mật cao',await one('mai',`select doi_pham_vi('${nb}','bao_mat','{}',${A(4)})`)==='BAO_MAT_CHI_NHAN_PDF');
// Bảo mật cao đã đăng thì khóa hẳn mức xem, người xem và phòng, với mọi người và mọi đường
const xemB=async()=>JSON.stringify((await db.query(`select d.pham_vi,d.phong_id,(select array_agg(coalesce(x.phong_id,x.nguoi_id) order by 1) from duoc_xem x where x.tai_lieu_id=d.id) a from tai_lieu d where d.id='${b}'`)).rows),truocB=await xemB(),KH='BAO_MAT_DA_KHOA';
chk('Bảo mật cao đã đăng: người phụ trách và trưởng phòng đều không đổi được người xem hay mức xem',await one('mai',`select doi_pham_vi('${b}','bao_mat',${A(13)})`)===KH&&await one('nam',`select doi_pham_vi('${b}','gioi_han','{}',${A(5)})`)===KH&&await one('nam',`select doi_pham_vi('${b}','chung')`)===KH&&await xemB()===truocB);
chk('Bảo mật cao đã đăng: người không xem được vẫn nhận câu như không tồn tại',await one('ha',`select doi_pham_vi('${b}','chung')`)==='KHONG_TIM_THAY');
chk('Bảo mật cao đã đăng: máy chủ cũng không đổi được mức xem hay phòng',await db.exec(`update tai_lieu set phong_id='${id(12)}' where id='${b}'`).then(()=>'',e=>e.message)===KH&&await db.exec(`update tai_lieu set pham_vi='chung' where id='${b}'`).then(()=>'',e=>e.message)===KH&&await xemB()===truocB);
const ch=await one('mai',`select dang_tai_lieu('Giới hạn rồi mật','bieu_mau','${id(11)}','gioi_han','f','pdf','','','','{}',${A(4)})`);
chk('Giới hạn chuyển sang Bảo mật cao được một lần, xong thì khóa',await one('mai',`select doi_pham_vi('${ch}','bao_mat','{}',${A(5)})`)===''&&await ai(ch)==='mai,nam,lan'&&await one('mai',`select doi_pham_vi('${ch}','bao_mat','{}',${A(4)})`)===KH&&await ai(ch)==='mai,nam,lan',await ai(ch));
const luuCh=async(pv,ds)=>one('mai',`select luu_sua_doi('${ch}',(select ban_hieu_luc_id from tai_lieu where id='${ch}'),'Tên mới','bieu_mau','${id(11)}','${pv}',null,null,null,'','','',${ds})`);
await luuCh('chung',`'{}','{}'`);chk('Bản sửa lưu ở mức khác vẫn xuất bản được, mức xem và người xem giữ nguyên',await one('mai',`select xuat_ban_sua_doi('${ch}')`)===null&&await ai(ch)==='mai,nam,lan'&&(await db.query(`select ten||pham_vi x from tai_lieu where id='${ch}'`)).rows[0].x==='Tên mớibao_mat',await ai(ch));
const ch2=await one('mai',`select dang_tai_lieu('Bản sửa chờ','bieu_mau','${id(11)}','chung','f','pdf','')`);await one('mai',`select luu_sua_doi('${ch2}',(select ban_hieu_luc_id from tai_lieu where id='${ch2}'),'Chờ 2','bieu_mau','${id(11)}','chung')`);await one('nam',`select doi_pham_vi('${ch2}','bao_mat','{}',${A(5)})`);
chk('Bản sửa đang chờ lúc khóa không mở lại tài liệu cho mọi người',await one('mai',`select xuat_ban_sua_doi('${ch2}')`)===null&&await ai(ch2)==='mai,nam,lan',await ai(ch2));
await db.exec(`set session_replication_role=replica;update tai_lieu set pham_vi='gioi_han' where id='${b}';set session_replication_role=origin`);   // các phép sau thử đổi người xem ở mức Giới hạn
await as('mai',`select doi_pham_vi('${b}','gioi_han',${A(13)})`);chk('Người phụ trách đổi người xem: có hiệu lực ngay',await ai(b)==='mai,nam,ha',await ai(b));
await as('nam',`select doi_pham_vi('${b}','gioi_han','{}',${A(5)})`);chk('Trưởng phòng đổi được mức xem và người xem',await ai(b)==='mai,nam,lan');
chk('Không chọn riêng được quản trị viên làm người xem',await one('mai',`select doi_pham_vi('${b}','gioi_han','{}',${A(5,6)})`)==='KHONG_CHON_QUAN_TRI'&&await one('mai',`select dang_tai_lieu('X','huong_dan','${id(11)}','gioi_han','f','pdf','','','','{}',${A(6)})`)==='KHONG_CHON_QUAN_TRI'&&await ai(b)==='mai,nam,lan');
await db.exec(`update nguoi_dung set la_quan_tri=true where id='${id(5)}'`);chk('Người được chọn riêng rồi thành quản trị viên thì mất quyền xem đó',!(await thay('lan',b)));await db.exec(`update nguoi_dung set la_quan_tri=false where id='${id(5)}'`);
await db.exec(`insert into thanh_vien values('${id(12)}','${id(6)}','thanh_vien')`);await as('mai',`select doi_pham_vi('${b}','gioi_han',${A(12)})`);chk('Quản trị viên thuộc phòng được chọn thì xem được',await thay('admin',b));await db.exec(`delete from thanh_vien where nguoi_id='${id(6)}' and phong_id not in (select id from phong where la_chung)`);chk('Rời phòng là hết xem',!(await thay('admin',b)));
await as('nam',`select doi_pham_vi('${b}','chung')`);chk('Chuyển về Chung thì xóa danh sách',(await as('mai',`select 1 from duoc_xem where tai_lieu_id='${b}'`)).length===0&&await thay('ha',b));
// người cập nhật chỉ sửa bài mình xem được
const d1=await one('duc',`select dang_tai_lieu('Chỉ Đức và Lan','huong_dan','${id(12)}','bao_mat','f','pdf','','','','{}',${A(5)})`);
chk('Thành viên không thấy và không sửa được bài phòng mình khi không được chọn',!(await thay('binh',d1))&&await one('binh',`select thay_ban('${d1}','${id(999)}','x','pdf','','x')`)==='KHONG_TIM_THAY');
await db.exec(`insert into thanh_vien values('${id(12)}','${id(1)}','thanh_vien')`);
chk('Thành viên không sửa được bài của người khác',await one('mai',`select thay_ban('${T[U]}','${V[U]}','x','pdf','','x')`)==='KHONG_CO_QUYEN');
chk('Thành viên xem Bảo mật cao của phòng nhưng không thấy bản cũ',await thay('mai',LG)&&(await as('duc',`select thay_ban('${LG}','${V[L]}','f2','pdf','','Đổi') id`)).length===1&&(await as('mai',`select 1 from phien_ban where tai_lieu_id='${LG}'`)).length===1&&(await as('binh',`select 1 from phien_ban where tai_lieu_id='${LG}'`)).length===2);
await as('duc',`select giao_phu_trach('${LG}','${id(1)}')`);chk('Giao phụ trách cho thành viên thường được',(await as('duc',`select phu_trach_id p from tai_lieu where id='${LG}'`))[0].p===id(1)&&(await as('mai',`select 1 from phien_ban where tai_lieu_id='${LG}'`)).length===2);
await db.exec(`update tai_lieu set phu_trach_id='${id(3)}' where id='${LG}';delete from thanh_vien where nguoi_id='${id(1)}' and phong_id='${id(12)}'`);chk('Rời phòng là mất quyền xem ngay',!(await thay('mai',LG)));
const v2=await one('mai',`select thay_ban('${c}',(select ban_hieu_luc_id from tai_lieu where id='${c}'),'g','pdf','','Sửa',true,'# Sửa')`);await as('mai',`select lay_lai_ban((select id from phien_ban where tai_lieu_id='${c}' and so=1),'${v2}')`);
chk('Lấy lại bản cũ giữ cả chữ gốc',(await as('mai',`select noi_dung_soan n from phien_ban where tai_lieu_id='${c}' and so=3`))[0]?.n==='# Bài của Mai');
// --- Nhân sự
await db.exec(`update nguoi_dung set la_mau=false;insert into rieng.tai_khoan values('${id(30)}'),('${id(31)}'),('${id(32)}'),('${id(33)}');insert into nguoi_dung(id,ten,ten_dang_nhap,trang_thai) values('${id(33)}','Oanh','oanh','dang_dung');insert into thanh_vien values('${id(13)}','${id(33)}','thanh_vien')`);P.oanh=33;await db.exec(`insert into phien_dang_nhap(id,nguoi_id) values('${id(133)}','${id(33)}')`);P.moi30=30;
await as('oanh',`select tao_ho_so('${id(30)}','Người mới','nguoimoi',array['${id(11)}']::uuid[],array['thanh_vien']::vai_tro[])`);chk('Thành viên thường của Nhân sự thêm được nhân viên phòng khác',await vai('moi30','nuoc')==='thanh_vien');
chk('Nhân sự không thêm người vào phòng Nhân sự',await one('oanh',`select tao_ho_so('${id(31)}','X','x1',array['${id(13)}']::uuid[],array['thanh_vien']::vai_tro[])`)==='CAN_TRUONG_NHAN_SU');
chk('Lỗi thì không để lại hồ sơ dở dang',(await db.query(`select 1 from nguoi_dung where id='${id(31)}'`)).rows.length===0);
chk('Thành viên nhân sự không bỏ được trưởng phòng',await one('oanh',`select dat_vai_tro('${id(2)}','${id(11)}',null)`)==='CAN_TRUONG_NHAN_SU'&&await vai('nam','nuoc')==='truong_phong');
for(const [t,u] of [['chính mình',33],['người cùng Nhân sự',4],['quản trị viên',6]]) {const q=[`dat_vai_tro('${id(u)}','${id(12)}','thanh_vien')`,`cap_lai_mat_khau('${id(u)}')`,`sua_ten('${id(u)}','Y')`];const e=[];for(const x of q)e.push(await one('oanh',`select ${x}`));e.push(await one('oanh',`select xoa_thanh_vien('${id(u)}','Nghỉ việc')`));
 chk(`Thành viên nhân sự không đụng được tài khoản ${t}`,e.every(x=>x==='KHONG_CO_QUYEN'||x==='KHONG_TU_KHOA'),e.join())}
chk('Thành viên nhân sự không cấp lại mật khẩu cho trưởng phòng',await one('oanh',`select cap_lai_mat_khau('${id(3)}')`)==='CAN_TRUONG_NHAN_SU');
chk('Nhân sự không cấp được quyền quản trị, không khôi phục được',await one('ha',`select dat_quan_tri('${id(1)}',true)`)==='KHONG_CO_QUYEN'&&await one('ha',`select khoi_phuc_thanh_vien('${id(1)}')`)==='KHONG_CO_QUYEN');
await as('ha',`select sua_ten('${id(1)}','Mai Anh')`);await as('ha',`select dat_vai_tro('${id(1)}','${id(14)}','thanh_vien')`);chk('Nhân sự sửa tên và thêm vào phòng khác',await vai('mai','hc')==='thanh_vien'&&(await db.query(`select ten from nguoi_dung where id='${id(1)}'`)).rows[0].ten==='Mai Anh');
await as('ha',`select dat_vai_tro('${id(1)}','${id(14)}',null)`);chk('Bỏ khỏi phòng khác không lấy mất bài mình phụ trách',(await as('mai',`select phu_trach_id p from tai_lieu where id='${c}'`))[0].p===id(1));
await db.exec('delete from thong_bao');await as('ha',`select cap_lai_mat_khau('${id(8)}')`);chk('Cấp lại mật khẩu thì trưởng phòng được báo',/ha cấp lại mật khẩu cho binh/.test((await as('duc',`select coalesce(cau_chu(cau),noi_dung) noi_dung from thong_bao where loai='quyen'`))[0]?.noi_dung));
await db.exec(`update nguoi_dung set trang_thai='dang_dung' where id='${id(8)}'`);
await db.exec('delete from thong_bao');await as('admin',`select xoa_thanh_vien('${id(1)}','Nghỉ việc')`);chk('Xóa: mất quyền ngay, tên còn trong lịch sử, quản lý được báo',(await as('mai','select 1 from tai_lieu')).length===0&&(await as('nam',`select ten from nguoi_dung where id='${id(1)}'`))[0]?.ten==='Mai Anh'&&(await as('nam',`select 1 from thong_bao where loai='quyen'`)).length===1);
chk('Bài của người bị xóa tạm về trưởng phòng',(await as('nam',`select phu_trach_id p,cho_giao_lai_tu g from tai_lieu where id='${c}'`))[0].p===id(2));
chk('Xóa hai lần bị từ chối, Nhân sự không cấp lại mật khẩu để mở lại',await one('ha',`select xoa_thanh_vien('${id(1)}','Nghỉ việc')`)==='KHONG_CO_QUYEN'&&!!(await as('ha',`select cap_lai_mat_khau('${id(1)}')`)).err);
await as('admin',`select khoi_phuc_thanh_vien('${id(1)}')`);const kp=(await db.query(`select trang_thai t,han_mk_tam>now() h from nguoi_dung where id='${id(1)}'`)).rows[0];chk('Quản trị viên khôi phục: giữ phòng và vai trò cũ, chờ đặt mật khẩu mới',kp.t==='cho_xac_nhan'&&kp.h&&await vai('mai','nuoc')==='thanh_vien'&&(await as('mai','select 1 from tai_lieu')).length===0);
chk('Khôi phục người đang dùng bị từ chối',await one('admin',`select khoi_phuc_thanh_vien('${id(5)}')`)==='KHONG_CO_QUYEN');
await as('admin',`select dat_vai_tro('${id(33)}','${id(13)}',null)`);chk('Ra khỏi phòng Nhân sự là mất quyền nhân sự ngay',await one('oanh',`select tao_ho_so('${id(32)}','Z','z1',array['${id(11)}']::uuid[],array['thanh_vien']::vai_tro[])`)==='KHONG_CO_QUYEN');
const nq=await as('nam',`select phong_id g from nhat_ky where viec like 'quyen.%'`);chk('Trưởng phòng không thấy nhật ký thay đổi quyền',nq.length===0);
const nk=JSON.stringify(await as('ha','select viec from nhat_ky'));chk('Nhân sự thấy nhật ký quyền, không thấy nhật ký tài liệu',/quyen.xoa/.test(nk)&&/quyen.khoi_phuc/.test(nk)&&!/tai_lieu/.test(nk));
console.log(ok,'đạt',bad,'hỏng');
await dong();
