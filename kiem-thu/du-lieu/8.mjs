// Các bản cập nhật cấu trúc: chỉ mục và nhật ký lượt tải.
import {db,dong} from './khung.mjs';
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
let ok=0,bad=0; const chk=(n,c,x='')=>{c?ok++:bad++;console.log(c?'ĐẠT ':'HỎNG',n,x)};
const sql=async q=>(await db.query(q)).rows;
// 1 người viết, 2 trưởng phòng, 3 người phòng khác
for(const n of [1,2,3]) await db.exec(`insert into rieng.tai_khoan values('${id(n)}');insert into nguoi_dung(id,ten,ten_dang_nhap,trang_thai) values('${id(n)}','n${n}','n${n}','dang_dung');insert into phien_dang_nhap(id,nguoi_id) values('${id(100+n)}','${id(n)}')`);
await db.exec(`insert into phong(id,ten,loai) values('${id(11)}','A','phong_ban'),('${id(12)}','B','phong_ban');insert into thanh_vien values('${id(11)}','${id(1)}','thanh_vien'),('${id(11)}','${id(2)}','truong_phong'),('${id(12)}','${id(3)}','thanh_vien')`);
const as=async(u,q)=>{await db.exec('begin');try{await db.exec(`set local role authenticated;set local request.jwt.claims='${JSON.stringify({sub:id(u),session_id:id(100+u)})}'`);const r=(await db.query(q)).rows;await db.exec('commit');return r}catch(e){await db.exec('rollback');return e.message}};
const dang=async pv=>{const [{i}]=await as(1,`select dang_tai_lieu('${pv}','quy_trinh','${id(11)}','${pv}','f','pdf','','','','{${pv==='chung'?'':id(11)}}','{}') i`);return {i,b:(await sql(`select ban_hieu_luc_id b from tai_lieu where id='${i}'`))[0].b}};
const luot=async i=>(await sql(`select nguoi_id,phien_ban_id from nhat_ky where viec='tai_lieu.tai' and tai_lieu_id='${i}'`));
const gh=await dang('gioi_han'),ch=await dang('chung');
await as(2,`select ghi_luot_tai('${gh.b}')`);
chk('Tải tài liệu Giới hạn: ghi đúng người và phiên bản',JSON.stringify(await luot(gh.i))===JSON.stringify([{nguoi_id:id(2),phien_ban_id:gh.b}]));
await as(3,`select ghi_luot_tai('${ch.b}')`);chk('Tải tài liệu Chung: không ghi',(await luot(ch.i)).length===0);
chk('Người không được xem: báo không tìm thấy, không ghi',await as(3,`select ghi_luot_tai('${gh.b}')`)==='KHONG_TIM_THAY'&&(await luot(gh.i)).length===1);
const thay=async u=>(await as(u,`select 1 from nhat_ky where viec='tai_lieu.tai'`)).length;
chk('Người viết và trưởng phòng đọc được nhật ký tải, người khác thì không',await thay(1)===1&&await thay(2)===1&&await thay(3)===0);
await as(1,`select thay_ban('${gh.i}','${gh.b}','f2','pdf','','v2')`);
chk('Bản cũ: người sửa được thì tải và có ghi',Array.isArray(await as(1,`select ghi_luot_tai('${gh.b}')`))&&(await luot(gh.i)).length===2);
chk('anon không gọi được hàm',(await sql(`select has_function_privilege('anon','ghi_luot_tai(uuid)','execute') a`))[0].a===false);
chk('Có chỉ mục cho thông báo và thành viên',(await sql(`select 1 from pg_indexes where indexname in('thong_bao_nguoi','thanh_vien_nguoi')`)).length===2);
await dong();process.exit(bad?1:0);
