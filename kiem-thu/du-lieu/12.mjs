// Phòng Chung: ai cũng ở trong, không có trưởng phòng, không ai ra được, không đổi tên hay xóa được, tài liệu luôn ở mức Chung.
process.env.TRUOC_BAN='006';
const {db,doc,dong}=await import('./khung.mjs');
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const chk=(n,c,x='')=>console.log(c?'ĐẠT ':'HỎNG',n,c?'':typeof x==='string'?x:JSON.stringify(x));
const sql=async q=>(await db.query(q)).rows;
// 1 trưởng phòng A, 2 thành viên A, 4 trưởng phòng nhân sự, 5 nhân sự, 6 quản trị viên, 7 không phòng nào, 8 đã xóa, 9 chưa kích hoạt
const them=(n,qt=false,tt='dang_dung')=>db.exec(`insert into rieng.tai_khoan values('${id(n)}');insert into nguoi_dung(id,ten,ten_dang_nhap,trang_thai,la_quan_tri) values('${id(n)}','n${n}','n${n}','${tt}',${qt});insert into phien_dang_nhap(id,nguoi_id) values('${id(100+n)}','${id(n)}')`);
for(const n of [1,2,4,5,6,7]) await them(n,n===6);await them(8,false,'da_xoa');await them(9,false,'cho_xac_nhan');
const [A,NS]=[21,23].map(id);
await db.exec(`insert into phong(id,ten,loai,la_nhan_su) values('${A}','A','phong_ban',false),('${NS}','NS','phong_ban',true);
insert into thanh_vien values('${A}','${id(1)}','truong_phong'),('${A}','${id(2)}','thanh_vien'),('${NS}','${id(4)}','truong_phong'),('${NS}','${id(5)}','thanh_vien')`);
const as=async(u,q)=>{await db.exec('begin');try{await db.exec(`set local role authenticated;set local request.jwt.claims='${JSON.stringify({sub:id(u),session_id:id(100+u)})}'`);const r=(await db.query(q)).rows;await db.exec('commit');return r}catch(e){await db.exec('rollback');return e.message}};
const one=async(u,q)=>{const r=await as(u,q);return typeof r==='string'?r:Object.values(r[0]??{})[0]};
const dang=(u,p,ten,pv='chung',phong='',nguoi='')=>one(u,`select dang_tai_lieu('${ten}','quy_trinh','${p}','${pv}','f-${ten}','pdf','','','','{${phong}}','{${nguoi}}')`);
const lanLuot=async(...viec)=>{const r=[];for(const v of viec) r.push(await v());return r};   // một kết nối không mở được hai giao dịch cùng lúc
const laMa=x=>/^[0-9a-f-]{36}$/.test(x);
const cu=await dang(2,A,'Bài Chung cũ');

// ===== Cập nhật database đã có người và tài liệu =====
await db.exec(doc('cap-nhat/006_phong_chung.sql'));
const [{id:CH}]=await sql('select id from phong where la_chung');
const o=async()=>(await sql(`select nguoi_id i from thanh_vien where phong_id='${CH}' order by 1`)).map(x=>x.i);
chk('Cập nhật xong thì mọi tài khoản đã có đều ở phòng Chung',(await o()).length===(await sql('select 1 from nguoi_dung')).length,await o());
chk('Tài liệu mức Chung đã có vẫn ở phòng cũ',(await sql(`select phong_id p from tai_lieu where id='${cu}'`))[0].p===A&&(await sql(`select 1 from tai_lieu where phong_id='${CH}'`)).length===0);
await them(10);chk('Tài khoản tạo sau tự vào phòng Chung, làm thành viên',(await sql(`select vai_tro v from thanh_vien where phong_id='${CH}' and nguoi_id='${id(10)}'`))[0]?.v==='thanh_vien');
chk('Ai cũng thấy phòng Chung, kể cả người không ở phòng nào khác và quản trị viên',(await lanLuot(()=>one(7,`select ten from phong where id='${CH}'`),()=>one(6,`select vai_tro_cua_toi('${CH}')`))).join()==='Chung,thanh_vien');

// ===== Không thay đổi được, với người có quyền cao nhất =====
const CD='PHONG_CHUNG_CO_DINH';
for(const [n,u] of [['Quản trị viên',6],['Trưởng phòng nhân sự',4]]){
  chk(`${n} không đổi tên được`,await one(u,`select sua_phong('${CH}','Tên khác','du_an','cam',true)`)===CD);
  chk(`${n} không xóa hay đề nghị xóa được`,(r=>r===CD||r==='PHONG_CHUA_CO_TRUONG_PHONG')(await one(u,`select xoa_phong('${CH}','x')`)));
  chk(`${n} không đặt được trưởng phòng`,await one(u,`select dat_vai_tro('${id(2)}','${CH}','truong_phong')`)===CD);
  chk(`${n} không đưa ai ra được`,await one(u,`select dat_vai_tro('${id(2)}','${CH}',null)`)===CD);
}
chk('Quản trị viên không đưa ra được từ trang phòng, không sửa giới thiệu, không xếp Đọc trước',(await lanLuot(()=>one(6,`select dua_khoi_phong('${id(2)}','${CH}')`),()=>one(6,`select dat_gioi_thieu('${CH}','x')`),()=>one(6,`select sap_doc_truoc('${CH}','{${cu}}')`))).every(x=>x===CD));
chk('Thành viên nhân sự không đề nghị trưởng phòng được',await one(5,`select dat_vai_tro('${id(2)}','${CH}','truong_phong')`)===CD);
chk('Thành viên thường không có quyền gì ở phòng Chung',(await lanLuot(()=>one(2,`select sua_phong('${CH}','X','du_an','cam')`),()=>one(2,`select dua_khoi_phong('${id(1)}','${CH}')`),()=>one(2,`select xoa_phong('${CH}','x')`))).every(x=>x==='KHONG_CO_QUYEN'));
chk('Không tạo được tài khoản làm trưởng phòng Chung',await (async()=>{await db.exec(`insert into rieng.tai_khoan values('${id(41)}')`);return await one(6,`select tao_ho_so('${id(41)}','X','x41','{${CH}}',array['truong_phong']::vai_tro[])`)})()===CD);
chk('Phòng Chung còn nguyên',JSON.stringify((await sql(`select ten,mau,rieng_tu r,xoa_luc x,(select count(*)::int from thanh_vien where phong_id=id and vai_tro='truong_phong') t from phong where la_chung`))[0])==='{"ten":"Chung","mau":"xam","r":false,"x":null,"t":0}');
chk('Không ai tự gọi được hàm phụ',(await lanLuot(()=>one(6,`select la_phong_chung('${CH}')`),()=>one(2,`select la_phong_chung('${CH}')`))).every(x=>/permission denied/.test(x)));

// ===== Tài liệu =====
const b2=await dang(2,CH,'Của 2'),b7=await dang(7,CH,'Của 7'),b6=await dang(6,CH,'Của quản trị viên');
chk('Ai cũng đăng được vào phòng Chung, kể cả quản trị viên',[b2,b7,b6].every(laMa),[b2,b7,b6]);
chk('Người khác xem được ngay',(await as(10,`select id from tai_lieu where phong_id='${CH}'`)).length===3);
chk('Không đăng được tài liệu Giới hạn hay Bảo mật cao vào phòng Chung',(await lanLuot(()=>dang(2,CH,'gh','gioi_han',A),()=>dang(2,CH,'bm','bao_mat',A))).every(x=>x==='PHONG_CHUNG_MUC_CHUNG'));
chk('Không đổi mức xem của tài liệu trong phòng Chung được',await one(2,`select doi_pham_vi('${b2}','gioi_han','{${A}}')`)==='PHONG_CHUNG_MUC_CHUNG');
chk('Không chọn được phòng Chung làm phòng được xem của tài liệu kín',await dang(2,A,'kin-ch','gioi_han',CH)===CD);
const kin=await dang(2,A,'Bài kín','gioi_han',A);
const chuyen=async(u,t,p,pv,phong='')=>{const {b}=(await sql(`select ban_hieu_luc_id b from tai_lieu where id='${t}'`))[0];const r=await one(u,`select luu_sua_doi('${t}','${b}','Tên','quy_trinh','${p}','${pv}',null,null,null,'','','','{${phong}}','{}')`);return typeof r==='string'?r:one(u,`select xuat_ban_sua_doi('${t}')`)};
chk('Chuyển tài liệu kín vào phòng Chung mà giữ mức cũ thì không xuất bản được',await chuyen(2,kin,CH,'gioi_han',A)==='PHONG_CHUNG_MUC_CHUNG'&&!(await as(7,`select id from tai_lieu where id='${kin}'`)).length);
chk('Chuyển vào phòng Chung cùng mức Chung thì được',await chuyen(2,kin,CH,'chung')===null&&(await as(7,`select id from tai_lieu where id='${kin}'`)).length===1);
chk('Người viết và quản trị viên sửa được, người khác thì không',(await lanLuot(...[2,6,7,4,1].map(u=>()=>one(u,`select sua_duoc('${b2}')`)))).join()==='true,true,false,false,false');
chk('Người viết, quản trị viên và Nhân sự xóa được, người khác thì không',(await lanLuot(...[2,6,4,5,7,1].map(u=>()=>one(u,`select xoa_bai_duoc('${b2}')`)))).join()==='true,true,true,true,false,false');

// ===== Xóa, khôi phục, bàn giao =====
chk('Còn tài liệu trong phòng Chung thì phải bàn giao trước khi xóa',await one(6,`select xoa_thanh_vien('${id(7)}','Nghỉ')`)==='CAN_BAN_GIAO');
const cb=(await as(6,`select * from can_ban_giao('${id(7)}')`))[0];
chk('Bàn giao được cho người trong phòng Chung',cb?.phong==='Chung'&&cb.so===1&&cb.duoc&&await one(6,`select ban_giao('${id(7)}','${CH}','${id(2)}')`)===1,cb);
chk('Bàn giao xong thì xóa được',await one(6,`select xoa_thanh_vien('${id(7)}','Nghỉ')`)===true&&(await as(7,'select id from phong')).length===0);
chk('Khôi phục thì vẫn ở phòng Chung',await (async()=>{await as(6,`select khoi_phuc_thanh_vien('${id(7)}')`);return (await o()).includes(id(7))})());
chk('Người chỉ ở phòng Chung: đề nghị xóa chờ trưởng phòng nhân sự, vì phòng Chung không có trưởng phòng',await one(5,`select xoa_thanh_vien('${id(10)}','Nghỉ')`)===false&&(await as(4,'select viec from cho_toi_dong_y()')).length===1&&(await as(2,'select viec from cho_toi_dong_y()')).length===0);
await db.exec(`update nguoi_dung set trang_thai='cho_xac_nhan' where id='${id(2)}'`);
chk('Màn Kích hoạt chỉ ghi phòng riêng, không ghi phòng Chung',(await one(2,'select phong from ho_so_cua_toi()')).join()==='A: thanh_vien');
await dong();
