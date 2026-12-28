// Bản 012 chỉ làm nhanh hơn: mỗi người vẫn thấy đúng những phòng, thành viên, số chưa đọc và kết quả tìm như trước khi cập nhật.
process.env.TRUOC_BAN='012';
const {db,doc,dong}=await import('./khung.mjs');
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const chk=(n,c,x='')=>console.log(c?'ĐẠT ':'HỎNG',n,c?'':typeof x==='string'?x:JSON.stringify(x));
const sql=async q=>(await db.query(q)).rows;
// 1 trưởng A, 2 thành viên A, 3 thành viên B và R, 4 trưởng phòng riêng tư R, 5 nhân sự, 6 quản trị viên, 7 không phòng nào, 8 đã xóa, 9 chưa kích hoạt
const NGUOI=[1,2,3,4,5,6,7,8,9];
for(const n of NGUOI) await db.exec(`insert into rieng.tai_khoan values('${id(n)}');insert into nguoi_dung(id,ten,ten_dang_nhap,trang_thai,la_quan_tri) values('${id(n)}','n${n}','n${n}','${n===8?'da_xoa':n===9?'cho_xac_nhan':'dang_dung'}',${n===6});insert into phien_dang_nhap(id,nguoi_id) values('${id(100+n)}','${id(n)}')`);
const [A,B,R,NS,X]=[21,22,23,24,25].map(id);
await db.exec(`insert into phong(id,ten,loai,la_nhan_su,rieng_tu) values('${A}','A','phong_ban',false,false),('${B}','B','phong_ban',false,false),('${R}','Kín','du_an',false,true),('${NS}','NS','phong_ban',true,false),('${X}','Kín đã xóa','du_an',false,true);
insert into thanh_vien values('${A}','${id(1)}','truong_phong'),('${A}','${id(2)}','thanh_vien'),('${A}','${id(8)}','thanh_vien'),('${A}','${id(9)}','thanh_vien'),('${B}','${id(3)}','thanh_vien'),('${R}','${id(3)}','thanh_vien'),('${R}','${id(4)}','truong_phong'),('${NS}','${id(5)}','thanh_vien'),('${X}','${id(4)}','truong_phong')`);
const as=async(u,q)=>{await db.exec('begin');try{await db.exec(`set local role authenticated;set local request.jwt.claims='${JSON.stringify({sub:id(u),session_id:id(100+u)})}'`);const r=(await db.query(q)).rows;await db.exec('commit');return r}catch(e){await db.exec('rollback');return e.message}};
const one=async(u,q)=>{const r=await as(u,q);return typeof r==='string'?r:Object.values(r[0]??{})[0]};
const dang=(u,p,ten,pv='chung',phong='',nguoi='',khoa='',mo='',nd='')=>one(u,`select dang_tai_lieu('${ten}','quy_trinh','${p}','${pv}','f-${ten}','pdf','${khoa}','${mo}','${nd}','{${phong}}','{${nguoi}}')`);
await db.exec(`insert into tu_dong_nghia values('ứng tiền','tạm ứng'),('nghỉ mát','du lịch')`);
const tl=[await dang(1,A,'Quy trình tạm ứng','chung','','','xin tien truoc','Các bước xin tạm ứng khi đi thực địa.','Phiếu đề nghị gửi kế toán'),await dang(2,A,'Tạm ứng','gioi_han',`${A},${B}`,'','cong tac phi'),await dang(4,R,'Kế hoạch du lịch','bao_mat',R,'','tạm ứng'),await dang(5,NS,'Bảng lương','bao_mat',NS,id(3)),
  await dang(3,B,'Giảm 50% phí in','gioi_han','',id(7)),await dang(2,A,'Mẫu trống')];
for(const [i,t] of tl.entries()){await db.exec(`insert into thong_bao(nguoi_id,loai,muc,tai_lieu_id,phien_ban_id) select n.id,'ban_moi','can_xac_nhan',d.id,d.ban_hieu_luc_id from nguoi_dung n,tai_lieu d where d.id='${t}' and right(n.id::text,1)::int%3=${i%3} on conflict do nothing`)}
await as(6,`select xoa_phong('${X}','hết việc')`);
await as(2,`select xac_nhan('${tl[0]}')`);

const CAU=['tạm ứng','tam ung','tam unh','ung tien','xin tiền trước','cong tac phj','ke toan','thực địa','bước xin thực địa','nghi mat','50%','%%','a','','khong co gi ca'];
const HOI={phong:'select id,ten from phong order by 1','thành viên':'select phong_id,nguoi_id,vai_tro from thanh_vien order by 1,2','số chưa đọc':'select * from dem_chua_doc() order by 1',
  ...Object.fromEntries(CAU.map(c=>[`tìm "${c}"`,`select * from tim('${c}')`])),'tìm trong phòng':`select * from tim('tạm ứng','${B}')`,'tìm theo loại':`select * from tim('tạm ứng',null,'quy_trinh')`};
const chup=async()=>{const r={};for(const u of NGUOI) for(const [k,q] of Object.entries(HOI)) r[`${u} ${k}`]=JSON.stringify(await as(u,q));return r};
const truoc=await chup();
chk('Phép thử có dữ liệu để so',JSON.parse(truoc['2 tìm "tạm ứng"']).length>=2&&Object.entries(truoc).some(([k,v])=>k.endsWith('số chưa đọc')&&JSON.parse(v).some(x=>x.so>0)),truoc['2 tìm "tạm ứng"']);
await db.exec(doc('cap-nhat/012_doc_nhanh_hon.sql'));
const sau=await chup(),khac=Object.keys(truoc).filter(k=>truoc[k]!==sau[k]);
chk('Phòng, thành viên, số chưa đọc và kết quả tìm của mọi người giống hệt trước khi cập nhật',!khac.length,khac.map(k=>[k,truoc[k],sau[k]]));

// Danh sách lập một lần phải luôn giống quy tắc từng phòng
const so=async()=>{const sai=[];for(const u of NGUOI){const ds=(await as(u,'select phong_toi_thay() i')).map(x=>x.i).sort().join(),dung=[8,9].includes(u)?'':(await as(u,`select p i from unnest(array(select unnest('{${(await sql('select id from phong')).map(x=>x.id)}}'::uuid[]))) p where thay_phong(p)`)).map(x=>x.i).sort().join();if(ds!==dung)sai.push([u,ds,dung])}return sai};
let s=await so();chk('Danh sách phòng thấy được giống quy tắc thay_phong với mọi người',!s.length,s);
chk('Người ngoài không thấy phòng riêng tư',!(await as(1,'select phong_toi_thay() i')).some(x=>[R,X].includes(x.i))&&(await as(1,`select 1 from thanh_vien where phong_id='${R}'`)).length===0);
await db.exec(`insert into thanh_vien values('${R}','${id(7)}','thanh_vien');delete from thanh_vien where phong_id='${R}' and nguoi_id='${id(3)}'`);
s=await so();chk('Đổi thành viên phòng riêng tư: vẫn giống',!s.length&&(await as(7,`select 1 from phong where id='${R}'`)).length===1&&(await as(3,`select 1 from phong where id='${R}'`)).length===0,s);
await db.exec(`update phien_dang_nhap set dong_luc=now() where nguoi_id='${id(4)}'`);
chk('Đăng xuất rồi thì không thấy phòng nào',(await as(4,'select phong_toi_thay() i')).length===0&&(await as(4,'select id from phong')).length===0&&(await as(4,'select phong_id from thanh_vien')).length===0);
await db.exec('begin;set local role anon');let ma='';try{await db.query('select phong_toi_thay()')}catch(e){ma=e.message}await db.exec('rollback');
chk('Người chưa đăng nhập không gọi được hàm',/permission denied/.test(ma),ma);
await dong();
