// Bàn giao tài liệu và việc duyệt khi đổi vai trò, rời phòng, bị xóa.
import {db,dong} from './khung.mjs';
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
let ok=0,bad=0; const chk=(n,c,x='')=>{c?ok++:bad++;console.log(c?'ĐẠT ':'HỎNG',n,x)};
const sql=async q=>(await db.query(q)).rows;
// 1 trưởng phòng A, 2 và 3 thành viên A, 4 trưởng nhân sự, 5 nhân sự, 6 quản trị viên, 7 trưởng phòng B một mình, 8 trưởng phòng C, 9 trưởng phòng C
for(let n=1;n<=9;n++) await db.exec(`insert into rieng.tai_khoan values('${id(n)}');insert into nguoi_dung(id,ten,ten_dang_nhap,trang_thai,la_quan_tri) values('${id(n)}','n${n}','n${n}','dang_dung',${n===6});insert into phien_dang_nhap(id,nguoi_id) values('${id(100+n)}','${id(n)}')`);
const [A,B,NS,C]=[11,12,13,14].map(id);
await db.exec(`insert into phong(id,ten,loai,la_nhan_su) values('${A}','A','phong_ban',false),('${B}','B','phong_ban',false),('${NS}','NS','phong_ban',true),('${C}','C','phong_ban',false);
insert into thanh_vien values('${A}','${id(1)}','truong_phong'),('${A}','${id(2)}','thanh_vien'),('${A}','${id(3)}','thanh_vien'),('${NS}','${id(4)}','truong_phong'),('${NS}','${id(5)}','thanh_vien'),('${B}','${id(7)}','truong_phong'),('${C}','${id(8)}','truong_phong'),('${C}','${id(9)}','truong_phong')`);
const as=async(u,q)=>{await db.exec('begin');try{await db.exec(`set local role authenticated;set local request.jwt.claims='${JSON.stringify({sub:id(u),session_id:id(100+u)})}'`);const r=(await db.query(q)).rows;await db.exec('commit');return r}catch(e){await db.exec('rollback');return e.message}};
const one=async(u,q)=>{const r=await as(u,q);return typeof r==='string'?r:Object.values(r[0]??{})[0]};
const dang=(u,p,ten,pv='gioi_han')=>one(u,`select dang_tai_lieu('${ten}','quy_trinh','${p}','${pv}','f${ten}','pdf','','','','{${pv==='chung'?'':p}}','{}')`);
const giu=async t=>(await sql(`select phu_trach_id p,cho_giao_lai_tu c from tai_lieu where id='${t}'`))[0];
const vai=(u,n,p,v)=>one(u,`select dat_vai_tro('${id(n)}','${p}',${v?`'${v}'`:'null'})`);
const giao=(u,n,p,q)=>one(u,`select ban_giao('${id(n)}','${p}','${id(q)}')`);
const can=(u,n)=>as(u,`select * from can_ban_giao('${id(n)}')`);
const a1=await dang(1,A,'a1'),a2=await dang(1,A,'a2','chung'),b1=await dang(7,B,'b1'),c1=await dang(8,C,'c1'),m1=await dang(2,A,'m1');

chk('Phòng còn trưởng phòng khác: tài liệu tự về người đó',await vai(4,8,C,null)==='xong'&&(await giu(c1)).p===id(9)&&(await can(4,9)).length===1);
chk('Trưởng phòng duy nhất: chưa đưa ra khỏi phòng, chưa xóa được, không mất gì',await vai(4,1,A,null)==='CAN_BAN_GIAO'&&await one(6,`select xoa_thanh_vien('${id(1)}','x')`)==='CAN_BAN_GIAO'&&await one(5,`select xoa_thanh_vien('${id(1)}','x')`)==='CAN_BAN_GIAO'&&(await sql(`select 1 from thanh_vien where nguoi_id='${id(1)}' and phong_id='${A}'`)).length===1&&(await sql('select 1 from de_nghi_xoa_thanh_vien')).length===0);
const [g]=await can(4,1);
chk('Nhân sự chỉ thấy số lượng, người trong phòng được gợi ý',g.so===2&&g.duoc===true&&g.nguoi.map(x=>x.ten).join()==='n2,n3'&&g.nguoi.every(x=>!x.nhan_su)&&!/a1|a2/.test(JSON.stringify(g)));
chk('Nhân viên nhân sự không bàn giao thay trưởng phòng được',(await can(5,1))[0].duoc===false&&await giao(5,1,A,2)==='CAN_TRUONG_NHAN_SU');
chk('Người ngoài Nhân sự không hỏi, không bàn giao được',await can(2,1)==='KHONG_CO_QUYEN'&&await giao(2,1,A,2)==='KHONG_CO_QUYEN'&&await giao(1,1,A,2)==='KHONG_CO_QUYEN');
chk('Còn người trong phòng thì không chọn Nhân sự, không chọn chính mình',await giao(4,1,A,5)==='NGUOI_KHONG_PHU_HOP'&&await giao(4,1,A,4)==='NGUOI_KHONG_PHU_HOP'&&await giao(4,1,A,1)==='NGUOI_KHONG_PHU_HOP');
const [gb]=await can(4,7);
chk('Phòng không còn ai: gợi ý Phòng Nhân sự, trừ người đang bàn giao',gb.nguoi.map(x=>x.ten+x.nhan_su).join()==='n5true'&&await giao(4,7,B,4)==='NGUOI_KHONG_PHU_HOP'&&await giao(4,7,B,5)===1&&(await giu(b1)).p===id(5));
chk('Người nhận xem được ngay, người cũ còn trong phòng vẫn xem được',(await as(5,`select 1 from tai_lieu where id='${b1}'`)).length===1&&(await as(7,`select 1 from tai_lieu where id='${b1}'`)).length===1);
chk('Bàn giao xong thì rời phòng được, mất quyền xem',await vai(4,7,B,null)==='xong'&&(await as(7,`select 1 from tai_lieu where id='${b1}'`)).length===0);

// Trưởng phòng xuống làm thành viên: tài liệu ở nguyên, việc duyệt chuyển
await as(1,`select xoa_bai('${m1}','sai')`);await as(2,`select dang_lai('${m1}')`);
const cho=async u=>(await as(u,'select * from cho_toi_dong_y()')).map(x=>x.viec+(x.ten??''));
chk('Còn làm trưởng phòng: chính người đó xác nhận đăng lại',(await cho(1)).includes('dang_laim1')&&(await cho(4)).length===0);
const dp=await one(5,`select xoa_phong('${A}','thử')`);
chk('Xuống thành viên: không cần bàn giao tài liệu',await vai(4,1,A,'thanh_vien')==='xong'&&(await giu(a1)).p===id(1)&&(await giu(a1)).c===null&&(await as(1,`select 1 from tai_lieu where id='${a1}'`)).length===1);
chk('Phòng chưa có trưởng phòng mới: việc xác nhận chuyển cho trưởng nhân sự, không lộ tên tài liệu kín',!(await cho(1)).some(x=>x.startsWith('dang_lai'))&&(await cho(4)).includes('dang_lai')&&!(await cho(4)).includes('dang_laim1')&&await one(1,`select xac_nhan_dang_lai('${m1}',true)`)==='KHONG_TIM_THAY');
chk('Đề nghị xóa phòng: phần của trưởng phòng hiện cho quản trị viên',!(await cho(1)).includes('xoa_phongA')&&(await cho(6)).includes('xoa_phongA')&&(await cho(4)).includes('xoa_phongA'));
await vai(4,3,A,'truong_phong');
chk('Có trưởng phòng mới: các việc chuyển sang người đó, thấy tên tài liệu',(await cho(3)).includes('dang_laim1')&&(await cho(3)).includes('xoa_phongA')&&!(await cho(4)).some(x=>x.startsWith('dang_lai'))&&!(await cho(6)).includes('xoa_phongA'));
chk('Trưởng phòng mới đồng ý đăng lại',await one(3,`select xac_nhan_dang_lai('${m1}',true)`)!=='KHONG_TIM_THAY'&&(await sql(`select trang_thai t from tai_lieu where id='${m1}'`))[0].t==='xuat_ban');
await one(5,`select dung_xoa_phong('${dp}')`);

// Thành viên thường ở phòng không có trưởng phòng
await vai(4,3,A,'thanh_vien');
chk('Thành viên thường ở phòng không có trưởng phòng: cũng phải bàn giao trước',await vai(5,2,A,null)==='CAN_BAN_GIAO'&&await giao(5,2,A,3)===1&&(await giu(m1)).p===id(3)&&await vai(5,2,A,null)==='xong');
chk('Không còn gì để giao: báo không tìm thấy',await giao(5,2,A,3)==='KHONG_TIM_THAY'&&(await can(5,2)).length===0);
chk('Có nhật ký và thông báo cho người nhận',(await sql(`select chi_tiet c from nhat_ky where viec='quyen.ban_giao' order by id`)).map(x=>x.c.so+x.c.nhan_ten).join()==='1n5,1n3'&&(await sql(`select 1 from thong_bao where loai='phu_trach' and nguoi_id='${id(3)}' and tai_lieu_id='${m1}'`)).length===1);
await giao(4,1,A,3);chk('Bàn giao xong thì xóa được',await one(6,`select xoa_thanh_vien('${id(1)}','Nghỉ')`)===true&&(await giu(a2)).p===id(3));
await one(6,`select xoa_phong('${B}','thử')`);chk('Phòng đã xóa không bắt bàn giao',(await can(6,5)).length===0);
chk('anon và hàm phụ bị chặn',(await sql(`select has_function_privilege('anon','ban_giao(uuid,uuid,uuid)','execute') or has_function_privilege('authenticated','phong_can_nhan(uuid)','execute') or has_function_privilege('authenticated','nguoi_nhan_duoc(uuid,uuid)','execute') a`))[0].a===false);
await dong();process.exit(bad?1:0);
