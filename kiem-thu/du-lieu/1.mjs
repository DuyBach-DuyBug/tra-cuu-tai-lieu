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
for(const u of ['mai','admin','ha']){chk(`TC-01/13 ${u} tìm đúng tên tài liệu nội bộ`,JSON.stringify(await tim(u,L))===JSON.stringify(await tim(u,'zzqx vô nghĩa')));
 chk(`TC-02/13 ${u} gọi thẳng theo mã`,JSON.stringify(await as(u,`select * from tai_lieu where id='${T[L]}'`))===JSON.stringify(await as(u,`select * from tai_lieu where id='${id(999)}'`)));
 chk(`TC-02/13 ${u} đọc bảng phiên bản`,(await as(u,`select * from phien_ban where tai_lieu_id='${T[L]}'`)).length===0);
 const e1=await as(u,`select thay_ban('${T[L]}','${V[L]}','x','pdf','','x')`),e2=await as(u,`select thay_ban('${id(999)}','${V[L]}','x','pdf','','x')`);chk(`${u} ghi vào tài liệu nội bộ báo lỗi giống mã không tồn tại`,!!e1.err&&JSON.stringify(e1)===JSON.stringify(e2),e1.err)}
chk('Đức tìm và thấy tài liệu nội bộ',(await tim('duc',L))[0]?.ten===L);
for(const q of ['tam ung','tạm ưng','xin tiền trước','xin tien truoc','xin tiền truoc','tạm ứng'.normalize('NFD')]) {const r=await tim('mai',q);chk(`TC-04 "${q}"`,r.slice(0,3).some(x=>x.ten===U),r.slice(0,3).map(x=>x.ten).join(' | '))}
// mọi lỗi một ký tự trên tên tài liệu chung
let tot=0,hit=0,miss=[];const cong=docs.filter(d=>d[3]=='chung').map(d=>d[0]);
for(const t of cong){const w=t.split(' ').slice(t.startsWith('Quy trình')||t.startsWith('Biểu mẫu')||t.startsWith('Hướng dẫn')?2:0).join(' ');const v=new Set();for(let j=0;j<w.length;j++){v.add(w.slice(0,j)+w.slice(j+1));v.add(w.slice(0,j)+'x'+w.slice(j+1))}
 for(const q of v){if(q.length<5)continue;tot++;const r=await tim('mai',q);r.slice(0,3).some(x=>x.ten===t)?hit++:miss.push(q)}}
chk(`SRS-FR-013 sai hoặc thiếu một ký tự: ${hit}/${tot} ra đúng trong ba kết quả đầu`,hit===tot,miss.slice(0,20).join(' ; '));
const nh=await tim('mai','sao hỏa xyz');chk('Từ vô nghĩa không ra kết quả',nh.length===0);chk('Đúng tên đứng đầu: "tam ung"',(await tim('mai','tam ung'))[0].ten===U);let r=await as('duc',`select thay_ban('${T[U]}','${V[U]}','f2','pdf','','Tăng mức ứng') id`);const v2=r[0].id;
chk('TC-05 Mai mở lại link cũ thấy bản 2',(await as('mai',`select p.so from tai_lieu t join phien_ban p on p.id=t.ban_hieu_luc_id where t.id='${T[U]}'`))[0].so===2);
chk('Bản cũ Mai không đọc được',(await as('mai',`select * from phien_ban where tai_lieu_id='${T[U]}'`)).length===1);
chk('QT-08 Mai nhận một thông báo mức cần xác nhận',JSON.stringify((await as('mai',`select muc from thong_bao`)))==='[{"muc":"can_xac_nhan"}]');
r=await as('duc',`select thay_ban('${T[U]}','${V[U]}','f3','pdf','','x')`);chk('TC-07 người thay sau bị từ chối',r.err==='DA_CO_BAN_MOI',r.detail);
r=await as('mai',`select thay_ban('${T[U]}','${v2}','f3','pdf','','x')`);chk('Mai không được thay bản',r.err==='KHONG_CO_QUYEN');
await as('mai',`select ghi_luot_mo('${T[U]}')`);await as('mai',`select xac_nhan_da_doc('${v2}')`);r=await as('duc',`select thay_ban('${T[U]}','${v2}','f3','pdf','','Sửa mẫu') id`);const v3=r[0].id;
chk('TC-08 Xác nhận bản 2 không tính cho bản 3',(await as('duc',`select * from xac_nhan where phien_ban_id='${v3}'`)).length===0&&(await as('duc',`select * from xac_nhan where phien_ban_id='${v2}'`)).length===1);
r=await as('mai',`select xac_nhan_da_doc('${v2}')`);chk('SRS-FR-033 từ chối xác nhận bản cũ',r.err==='DA_CO_BAN_MOI');
await as('duc',`select thay_ban('${T[L]}','${V[L]}','f','pdf','','x')`);chk('QT-07 người ngoài phòng không nhận thông báo tài liệu nội bộ',(await db.query(`select * from thong_bao where tai_lieu_id='${T[L]}'`)).rows.length===0);
const n0=(await as('mai',`select * from thong_bao`)).length;await as('duc',`select doi_pham_vi('${T[U]}','gioi_han',array['${id(12)}']::uuid[])`);
chk('TC-03 thông báo của Mai biến mất',n0===2&&(await as('mai',`select * from thong_bao`)).length===0);chk('TC-03 link báo không tìm thấy',(await as('mai',`select * from tai_lieu where id='${T[U]}'`)).length===0);
chk('TC-12 tài khoản chờ xác nhận không thấy gì',(await as('moi',`select * from tai_lieu`)).length===0&&(await tim('moi','nghi phep')).length===0);
await as('admin',`select dat_vai_tro('${id(6)}','${id(12)}','thanh_vien')`);chk('TC-14 Đức được báo ngay',(await as('duc',`select * from thong_bao where loai='quyen'`)).length===1,(await as('duc',`select coalesce(cau_chu(cau),noi_dung) noi_dung from thong_bao where loai='quyen'`))[0]?.noi_dung);
await as('admin',`select dat_vai_tro('${id(6)}','${id(12)}',null)`);
await as('admin',`select xoa_thanh_vien('${id(8)}','Nghỉ việc')`);chk('TC-15 người bị xóa mất quyền ngay',(await as('binh',`select * from tai_lieu`)).length===0);
chk('TC-15 tài liệu về trưởng phòng, Đức được báo',(await as('duc',`select * from tai_lieu where phu_trach_id='${id(3)}' and ten='${L}'`)).length===1&&(await as('duc',`select * from thong_bao where loai='giao_lai'`)).length===1);
chk('TC-15 quản trị không thấy tên tài liệu',!JSON.stringify(await as('admin','select * from nhat_ky')).includes(T[L])&&!JSON.stringify(await as('admin','select * from tai_lieu')).includes(L));
r=await as('admin',`select xoa_thanh_vien('${id(1)}','Nghỉ việc')`);chk('TC-16 không xóa được tài khoản mẫu',r.err==='TAI_KHOAN_MAU');
r=await as('mai',`update tai_lieu set pham_vi='chung'`);chk('Không ghi thẳng vào bảng được',/permission denied/.test(r.err||''));
r=await as('mai',`insert into thanh_vien values('${id(12)}','${id(1)}','truong_phong')`);chk('Không tự thêm mình vào phòng được',/permission denied/.test(r.err||''));
await db.exec(`update phien_dang_nhap set mo_luc=now()-interval '31 days' where nguoi_id='${id(5)}'; update phien_dang_nhap set dong_luc=now() where nguoi_id='${id(2)}'`);
for(const [u,m] of [['lan','quá 30 ngày'],['nam','đã đăng xuất']]) chk(`SRS-FR-004/005 phiên ${m} không đọc được gì`,(await as(u,`select * from tai_lieu`)).length===0);
let e;try{await db.exec(`begin;update tai_lieu set ban_hieu_luc_id='${V['Quy trình đặt phòng họp']}' where id='${T['Quy trình đặt xe công tác']}';commit`)}catch(x){e=x;await db.exec('rollback')}chk('SRS-FR-019 CSDL chặn trỏ sang bản của tài liệu khác',!!e);
s='begin;';for(let j=0;j<186;j++){const a=id(1000+j),b=id(2000+j);s+=`insert into tai_lieu(id,ten,loai,mo_ta,tu_khoa,phong_id,pham_vi,phu_trach_id,ban_hieu_luc_id) values('${a}','Tài liệu mẫu số ${j} về vận hành','huong_dan','mô tả','vận hành','${id(14)}','chung','${id(5)}','${b}');insert into phien_ban(id,tai_lieu_id,so,duong_dan_file,loai_file,chu_trong_file,doi_gi,nguoi_dang) values('${b}','${a}',1,'x','pdf','${'nội dung giả lập dài '.repeat(300)}','x','${id(5)}');`}
await db.exec(s+'commit');let ts=[];for(let j=0;j<20;j++){const t0=performance.now();await tim('mai','xin tiền truoc');ts.push(performance.now()-t0)}ts.sort((a,b)=>a-b);console.log('200 tài liệu, tìm p95 ms',ts[18].toFixed(0));
console.log(ok,'đạt',bad,'hỏng');
await dong();
