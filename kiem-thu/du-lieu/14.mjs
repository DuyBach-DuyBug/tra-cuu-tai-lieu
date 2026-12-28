// Nơi tài liệu hiện ra: mức Chung chỉ ở phòng Chung, mức khác ở các phòng được chọn xem, chỉ chọn từng người thì ở phòng của người viết. Không ai thấy thêm tài liệu hay phòng riêng tư.
process.env.TRUOC_BAN='010';
const {db,doc,dong}=await import('./khung.mjs');
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const chk=(n,c,x='')=>console.log(c?'ĐẠT ':'HỎNG',n,c?'':typeof x==='string'?x:JSON.stringify(x));
// 1 trưởng A, 2 thành viên A, 3 thành viên B, 4 trưởng phòng riêng tư R, 5 thành viên R, 6 quản trị viên, 7 không phòng nào
for(const n of [1,2,3,4,5,6,7]) await db.exec(`insert into rieng.tai_khoan values('${id(n)}');insert into nguoi_dung(id,ten,ten_dang_nhap,trang_thai,la_quan_tri) values('${id(n)}','n${n}','n${n}','dang_dung',${n===6});insert into phien_dang_nhap(id,nguoi_id) values('${id(100+n)}','${id(n)}')`);
const [A,B,R]=[21,22,23].map(id);
await db.exec(`insert into phong(id,ten,loai,rieng_tu) values('${A}','A','phong_ban',false),('${B}','B','phong_ban',false),('${R}','Kín','du_an',true);
insert into thanh_vien values('${A}','${id(1)}','truong_phong'),('${A}','${id(2)}','thanh_vien'),('${B}','${id(3)}','thanh_vien'),('${R}','${id(4)}','truong_phong'),('${R}','${id(5)}','thanh_vien')`);
const as=async(u,q)=>{await db.exec('begin');try{await db.exec(`set local role authenticated;set local request.jwt.claims='${JSON.stringify({sub:id(u),session_id:id(100+u)})}'`);const r=(await db.query(q)).rows;await db.exec('commit');return r}catch(e){await db.exec('rollback');return e.message}};
const one=async(u,q)=>{const r=await as(u,q);return typeof r==='string'?r:Object.values(r[0]??{})[0]};
const dang=(u,p,ten,pv='chung',phong='',nguoi='')=>one(u,`select dang_tai_lieu('${ten}','quy_trinh','${p}','${pv}','f-${ten}','pdf','','','','{${phong}}','{${nguoi}}')`);
const CH=(await db.query('select id from phong where la_chung')).rows[0].id;
// Có từ trước khi cập nhật
const c=await dang(5,R,'bài chung'),g=await dang(2,A,'bài giới hạn','gioi_han',`${B},${A}`),k=await dang(5,R,'bài mật','bao_mat',B),n=await dang(2,A,'bài riêng','gioi_han','',id(3));
const thayTruoc={};for(const u of [1,2,3,4,5,6,7]) thayTruoc[u]=(await as(u,'select id from tai_lieu order by 1')).map(x=>x.id).join();
await db.exec(doc('cap-nhat/010_noi_hien_tai_lieu.sql'));

const o=async(u,p)=>(await as(u,`select ten from danh_sach_bai('','${p}') order by ten`)).map(x=>x.ten).join();
const bang=async(u,p,mong)=>{const x=await o(u,p);return x===mong||x};
const la=(ten,...x)=>chk(ten,x.every(y=>y===true),x);
la('Tài liệu mức Chung đăng từ trước tự hiện ở phòng Chung, với mọi người',await bang(7,CH,'bài chung'),await bang(6,CH,'bài chung'),await bang(5,CH,'bài chung'));
la('Mức Chung không hiện ở phòng của người viết, mức khác cũng không nếu phòng đó không được chọn',await bang(5,R,''),await bang(4,R,''));
la('Tài liệu Giới hạn và Bảo mật cao hiện ở phòng được chọn xem',await bang(3,B,'bài giới hạn,bài mật'));
la('Chỉ chọn từng người thì hiện ở phòng của người viết, với người được xem',await bang(3,A,'bài giới hạn,bài riêng'),await bang(2,A,'bài giới hạn,bài riêng'));
la('Người không được xem mở phòng đó thì không thấy gì',await bang(7,B,''),await bang(7,A,''),await bang(6,B,''),await bang(6,A,''));
const m=(await as(3,`select phong,phong_id,phong_xem from danh_sach_bai('','${B}') where ten='bài mật'`))[0];
chk('Ở phòng được xem không lộ tên phòng riêng tư của người viết',m?.phong===null&&m.phong_id===null&&m.phong_xem.join()==='B',m);
const m2=(await as(7,`select phong,phong_id from danh_sach_bai('','${CH}')`))[0];chk('Ở phòng Chung không lộ tên phòng riêng tư của người viết',m2?.phong===null&&m2.phong_id===null,m2);
chk('Người ngoài hỏi theo mã phòng riêng tư thì không ra gì, ở danh sách, tìm kiếm và số đếm',await o(3,R)===''&&(await as(3,`select * from tim('bài','${R}')`)).length===0&&(await as(3,`select * from tai_lieu_theo_phong('${R}')`)).length===0&&!(await as(3,'select phong_id p from tai_lieu_theo_phong()')).some(x=>x.p===R));
chk('Tìm có lọc phòng cho cùng kết quả với danh sách phòng',(await as(3,`select t.ten from tim('bài','${B}') x join tai_lieu t on t.id=x.tai_lieu_id order by 1`)).map(x=>x.ten).join()==='bài giới hạn,bài mật'&&(await as(7,`select 1 from tim('bài','${CH}')`)).length===1);
let khop=true;for(const u of [1,2,3,4,5,6,7]){const ds=(await as(u,'select id from tai_lieu order by 1')).map(x=>x.id).join(),h=(await as(u,'select distinct tai_lieu_id t from tai_lieu_theo_phong()')).map(x=>x.t);khop&&=ds===thayTruoc[u]&&h.every(x=>ds.includes(x));}
chk('Không ai được xem thêm hay mất tài liệu nào sau cập nhật',khop);
chk('Mỗi tài liệu chỉ đếm một lần trong một phòng, dù vừa là phòng người viết vừa được chọn xem',(await as(2,`select tai_lieu_id t from tai_lieu_theo_phong('${A}')`)).filter(x=>x.t===g).length===1);

// Đổi mức xem thì nơi hiện đổi theo
await as(2,`select doi_pham_vi('${g}','chung')`);la('Chuyển sang mức Chung: hiện ở phòng Chung, không còn ở phòng được chọn trước đó',await bang(7,CH,'bài chung,bài giới hạn'),await bang(3,B,'bài mật'));
await as(2,`select doi_pham_vi('${g}','gioi_han','{${B}}')`);la('Thu hẹp lại: rời phòng Chung ngay',await bang(7,CH,'bài chung'),await bang(3,B,'bài giới hạn,bài mật'));
// Chọn phòng Chung làm phòng được xem
const gc=await dang(2,A,'hạn cho mọi người','gioi_han',CH),mc=await dang(2,A,'mật cho mọi người','bao_mat',CH);
la('Giới hạn và Bảo mật cao chọn được phòng Chung: mọi người xem được, kể cả quản trị viên, và chỉ hiện ở phòng Chung',/^[0-9a-f-]{36}$/.test(gc)&&/^[0-9a-f-]{36}$/.test(mc),await bang(7,CH,'bài chung,hạn cho mọi người,mật cho mọi người'),await bang(6,CH,'bài chung,hạn cho mọi người,mật cho mọi người'),await bang(2,A,'bài riêng'));
chk('Vẫn giữ mức đã chọn và ghi tên phòng Chung là phòng được xem',(await as(7,`select pham_vi v,phong_xem x from danh_sach_bai('mật cho')`)).map(x=>x.v+x.x).join()==='bao_matChung');
chk('Bảo mật cao cho phòng Chung vẫn bị khóa người xem',await one(2,`select doi_pham_vi('${mc}','gioi_han','{${A}}')`)==='BAO_MAT_DA_KHOA');
for(const x of [gc,mc]) await as(2,`select xoa_bai('${x}','')`);
await db.exec(`update phong set xoa_luc=now() where id='${B}'`);la('Phòng được xem duy nhất bị xóa thì tài liệu về phòng của người viết',await bang(2,A,'bài giới hạn,bài riêng'));await db.exec(`update phong set xoa_luc=null where id='${B}'`);
// Số chưa đọc
await db.exec('delete from thong_bao');await as(2,`select dat_nguoi_nhan('${g}','can_xac_nhan','{}','{${id(3)}}')`);
await db.exec(`insert into thong_bao(nguoi_id,loai,muc,tai_lieu_id,phien_ban_id,noi_dung) select '${id(3)}','ban_moi','can_xac_nhan',id,ban_hieu_luc_id,'x' from tai_lieu where id='${g}'`);
const so=async(u,p)=>Number(await one(u,`select so from dem_chua_doc() where phong_id='${p}'`));
chk('Thông báo quan trọng chưa đọc đếm ở phòng tài liệu hiện ra',await so(3,B)===1&&await so(3,CH)===0,[await so(3,B),await so(3,CH)]);
// Xóa
await as(5,`select xoa_bai('${c}','')`);await as(5,`select xoa_bai('${k}','')`);la('Xóa tài liệu thì biến mất ở mọi phòng',await bang(7,CH,''),await bang(3,B,'bài giới hạn'));
chk('Chưa đăng nhập thì không gọi được',/permission denied/.test(await (async()=>{await db.exec('begin');try{await db.exec('set local role anon');await db.query('select * from tai_lieu_theo_phong()');return ''}catch(e){return e.message}finally{await db.exec('rollback')}})()));
await dong();
