// Nâng cấp database đang chạy lên bản 007, 008: tài liệu Bảo mật cao và bản sửa đang chờ có từ trước.
process.env.TRUOC_BAN='007';
const {db,doc,dong}=await import('./khung.mjs');
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const chk=(n,c,x='')=>console.log(c?'ĐẠT ':'HỎNG',n,c?'':typeof x==='string'?x:JSON.stringify(x));
for(const n of [1,2,3]) await db.exec(`insert into rieng.tai_khoan values('${id(n)}');insert into nguoi_dung(id,ten,ten_dang_nhap,trang_thai) values('${id(n)}','n${n}','n${n}','dang_dung');insert into phien_dang_nhap(id,nguoi_id) values('${id(100+n)}','${id(n)}')`);
const A=id(21),B=id(22);
await db.exec(`insert into phong(id,ten,loai) values('${A}','A','phong_ban'),('${B}','B','phong_ban');insert into thanh_vien values('${A}','${id(1)}','truong_phong'),('${A}','${id(2)}','thanh_vien')`);
const as=async(u,q)=>{await db.exec('begin');try{await db.exec(`set local role authenticated;set local request.jwt.claims='${JSON.stringify({sub:id(u),session_id:id(100+u)})}'`);const r=(await db.query(q)).rows;await db.exec('commit');return Object.values(r[0]??{})[0]}catch(e){await db.exec('rollback');return e.message}};
const tl=await as(2,`select dang_tai_lieu('Mật cũ','quy_trinh','${A}','bao_mat','f','pdf','','','','{}','{${id(3)}}')`);
await as(2,`select luu_sua_doi('${tl}',(select ban_hieu_luc_id from tai_lieu where id='${tl}'),'Tên sửa','quy_trinh','${B}','chung')`);
await db.exec(doc('cap-nhat/007_nho_tat_thong_bao.sql'));await db.exec(doc('cap-nhat/008_khoa_bao_mat_cao.sql'));
const xem=async()=>(await db.query(`select d.ten||'|'||d.pham_vi||'|'||(d.phong_id='${A}')||'|'||(select string_agg(nguoi_id::text,',') from duoc_xem where tai_lieu_id=d.id) x from tai_lieu d where id='${tl}'`)).rows[0].x;
chk('Cập nhật xong, tài liệu Bảo mật cao có từ trước giữ nguyên người xem và bị khóa',await xem()===`Mật cũ|bao_mat|true|${id(3)}`&&await as(1,`select doi_pham_vi('${tl}','chung')`)==='BAO_MAT_DA_KHOA',await xem());
chk('Bản sửa chờ từ trước xuất bản được, không mở rộng người xem hay đổi phòng',await as(2,`select xuat_ban_sua_doi('${tl}')`)===null&&await xem()===`Tên sửa|bao_mat|true|${id(3)}`,await xem());
await dong();
