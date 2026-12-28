-- Sửa lỗi tìm được khi rà toàn bộ app ngày 28/12/2026. Mã cũ của app vẫn chạy được với database sau bản này.

-- ===== Hai người cùng sửa một tài liệu =====
-- lan_sua tăng mỗi lần có người lưu, bỏ hoặc xuất bản thay đổi và không bao giờ quay về số cũ. sua_boi là người làm lần gần nhất.
-- Trước đây số lần lưu nằm trong sua_doi nên mất khi bỏ hoặc xuất bản: form mở từ trước ghi đè được thay đổi của người khác mà không ai hay
alter table tai_lieu add column lan_sua int not null default 0, add column sua_boi uuid references nguoi_dung(id);
update tai_lieu d set lan_sua=s.lan, sua_boi=s.nguoi_id from sua_doi s where s.tai_lieu_id=d.id;
-- App gọi trước khi lưu: lan là số lần sửa mà form đang nhìn thấy. Khóa dòng tài liệu nên không ai chen vào giữa lúc kiểm tra và lúc lưu
create function kiem_lan_sua(tl uuid, lan int) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; begin
  perform 1 from tai_lieu where id=tl for update; d:=quyen_sua(tl);
  if d.lan_sua<>lan and d.sua_boi is distinct from toi() then raise exception 'DA_CO_NGUOI_LUU'; end if; end $$;
revoke execute on function kiem_lan_sua(uuid,int) from public, anon, authenticated;
grant execute on function kiem_lan_sua(uuid,int) to authenticated;
create or replace function luu_sua_doi(tl uuid, ban_dang_sua uuid, t text, l text, n uuid, pv pham_vi, soan text default null, duong_dan text default null, kieu text default null, chu text default '',
  mt text default '', tk text default '', cac_phong uuid[] default '{}', cac_nguoi uuid[] default '{}', cau_doi text default '', lan_truoc int default 0) returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; p phien_ban; c sua_doi; doi boolean; k int; begin
  perform 1 from tai_lieu where id=tl for update; d:=quyen_sua(tl); select * into p from phien_ban where id=d.ban_hieu_luc_id;
  if trim(coalesce(t,''))='' or l is null or pv is null then raise exception 'THIEU_THONG_TIN'; end if;
  perform kiem_phong(tl,n);
  if ban_dang_sua<>d.ban_hieu_luc_id then raise exception 'DA_CO_BAN_MOI'; end if;
  select * into c from sua_doi where tai_lieu_id=tl;
  if c.tai_lieu_id is not null and c.nguoi_id<>toi() and c.lan<>lan_truoc then raise exception 'DA_CO_NGUOI_LUU' using detail=(select ten from nguoi_dung where id=c.nguoi_id)||' đã lưu lúc '||to_char(c.luc at time zone 'Asia/Ho_Chi_Minh','HH24:MI, DD/MM/YYYY'); end if;
  update tai_lieu set lan_sua=lan_sua+1, sua_boi=toi() where id=tl returning lan_sua into k;
  doi:=(duong_dan is not null and duong_dan<>p.duong_dan_file) or (soan is not null and soan is distinct from p.noi_dung_soan);
  insert into sua_doi(tai_lieu_id,nguoi_id,dua_tren_ban,ten,loai,mo_ta,tu_khoa,phong_id,pham_vi,phong_xem,nguoi_xem,doi_noi_dung,noi_dung_soan,duong_dan_file,loai_file,chu_trong_file,doi_gi,lan)
    values(tl,toi(),ban_dang_sua,trim(t),l,mt,tk,n,pv,cac_phong,cac_nguoi,doi,soan,duong_dan,kieu,chu,trim(coalesce(cau_doi,'')),k)
  on conflict(tai_lieu_id) do update set nguoi_id=excluded.nguoi_id,dua_tren_ban=excluded.dua_tren_ban,lan=excluded.lan,ten=excluded.ten,loai=excluded.loai,mo_ta=excluded.mo_ta,tu_khoa=excluded.tu_khoa,
    phong_id=excluded.phong_id,pham_vi=excluded.pham_vi,phong_xem=excluded.phong_xem,nguoi_xem=excluded.nguoi_xem,doi_noi_dung=excluded.doi_noi_dung,noi_dung_soan=excluded.noi_dung_soan,
    duong_dan_file=excluded.duong_dan_file,loai_file=excluded.loai_file,chu_trong_file=excluded.chu_trong_file,doi_gi=excluded.doi_gi,luc=now();
  return k; end $$;
create or replace function bo_sua_doi(tl uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin perform quyen_sua(tl); delete from sua_doi where tai_lieu_id=tl; if not found then raise exception 'KHONG_TIM_THAY'; end if;
  update tai_lieu set lan_sua=lan_sua+1, sua_boi=toi() where id=tl; end $$;
create or replace function xuat_ban_sua_doi(tl uuid, duong_dan text default null, kieu text default null, chu text default null, bao boolean default true) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; c sua_doi; f text; lf text; v uuid; doi_xem boolean; begin
  perform 1 from tai_lieu where id=tl for update; d:=quyen_sua(tl);
  select * into c from sua_doi where tai_lieu_id=tl for update; if c.tai_lieu_id is null then raise exception 'KHONG_CO_THAY_DOI'; end if;
  f:=coalesce(duong_dan,c.duong_dan_file); lf:=coalesce(kieu,c.loai_file);
  if c.doi_noi_dung and (f is null or lf is null) then raise exception 'THIEU_FILE'; end if;
  if c.doi_noi_dung and c.doi_gi='' then raise exception 'THIEU_CAU_DOI_GI'; end if;
  if c.doi_noi_dung and c.dua_tren_ban<>d.ban_hieu_luc_id then raise exception 'DA_CO_BAN_MOI'; end if;
  if not c.doi_noi_dung then select loai_file into lf from phien_ban where id=d.ban_hieu_luc_id; end if;
  if c.pham_vi='bao_mat' and lf<>'pdf' then raise exception 'BAO_MAT_CHI_NHAN_PDF'; end if;
  perform kiem_phong(tl,c.phong_id);   -- phòng có thể vừa chuyển sang riêng tư sau khi lưu
  if c.phong_id<>d.phong_id then
    if not dang_duoc(d.phu_trach_id,c.phong_id) then raise exception 'NGUOI_KHONG_PHU_HOP'; end if; end if;   -- người viết phải đăng được vào phòng mới
  doi_xem:=c.pham_vi<>d.pham_vi or (c.pham_vi<>'chung' and (array(select x.phong_id from duoc_xem x where x.tai_lieu_id=tl and x.phong_id is not null order by 1)<>array(select distinct x from unnest(c.phong_xem) x order by 1)
    or array(select x.nguoi_id from duoc_xem x where x.tai_lieu_id=tl and x.nguoi_id is not null order by 1)<>array(select distinct x from unnest(c.nguoi_xem) x order by 1)));
  if doi_xem then
    if not quyet_nguoi_xem(tl) then raise exception 'KHONG_CO_QUYEN'; end if;
    if c.pham_vi<>'chung' and cardinality(c.phong_xem)+cardinality(c.nguoi_xem)=0 then raise exception 'CHUA_CHON_NGUOI_XEM'; end if;
    perform dat_duoc_xem(tl,case when c.pham_vi='chung' then '{}' else c.phong_xem end,case when c.pham_vi='chung' then '{}' else c.nguoi_xem end);
    insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id,chi_tiet) values(toi(),'tai_lieu.doi_pham_vi',tl,c.phong_id,jsonb_build_object('tu',d.pham_vi,'sang',c.pham_vi,'phong',c.phong_xem,'nguoi',c.nguoi_xem)); end if;
  update tai_lieu set ten=c.ten,loai=c.loai,mo_ta=c.mo_ta,tu_khoa=c.tu_khoa,phong_id=c.phong_id,pham_vi=c.pham_vi,lan_sua=lan_sua+1,sua_boi=toi() where id=tl;
  insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id,chi_tiet) values(toi(),'tai_lieu.sua',tl,c.phong_id,jsonb_build_object('ten_cu',d.ten,'phong_cu',d.phong_id,'doi_noi_dung',c.doi_noi_dung));
  if c.doi_noi_dung then v:=thay_ban(tl,d.ban_hieu_luc_id,f,lf,coalesce(chu,c.chu_trong_file),c.doi_gi,bao,c.noi_dung_soan); end if;
  delete from sua_doi where tai_lieu_id=tl;
  return v; end $$;

-- ===== Vai trò =====
-- Đổi trưởng phòng ở trang Sửa phòng làm trưởng phòng cũ về thành viên. Trưởng phòng cũ là tài khoản dùng thử thì dừng lại, vì tài khoản dùng thử không đổi được vai trò
create function giu_truong_mau(n uuid, moi uuid) returns void language plpgsql stable security definer set search_path = public, pg_temp as $$   -- hàm phụ, không cấp cho người dùng gọi
begin if exists(select 1 from thanh_vien m join nguoi_dung x on x.id=m.nguoi_id and x.la_mau where m.phong_id=n and m.vai_tro='truong_phong' and m.nguoi_id<>moi and m.nguoi_id<>toi()) then raise exception 'TAI_KHOAN_MAU'; end if; end $$;
revoke execute on function giu_truong_mau(uuid,uuid) from public, anon, authenticated;
-- Thêm: không đặt vai trò cho người đã xóa
create or replace function dat_vai_tro(u uuid, n uuid, v vai_tro, thay_cu boolean default false) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare cu vai_tro; k record; begin
  if not sua_duoc_nguoi(u) or exists(select 1 from nguoi_dung where id=u and trang_thai='da_xoa') then raise exception 'KHONG_CO_QUYEN'; end if;
  if (select la_mau from nguoi_dung where id=u) and not (u=toi()) then raise exception 'TAI_KHOAN_MAU'; end if;
  if not exists(select 1 from phong where id=n and xoa_luc is null) then raise exception 'KHONG_TIM_THAY'; end if;
  if thay_cu and v='truong_phong' then perform giu_truong_mau(n,u); end if;
  select vai_tro into cu from thanh_vien where phong_id=n and nguoi_id=u;
  if not duyet_nhan_su() then
    if (select la_nhan_su from phong where id=n) or (cu='truong_phong' and v is distinct from 'truong_phong') then raise exception 'CAN_TRUONG_NHAN_SU'; end if;
    if v='truong_phong' and cu is distinct from 'truong_phong' then
      if cu is null then perform thuc_dat_vai_tro(u,n,'thanh_vien'); end if;
      begin insert into de_nghi_truong_phong(nguoi_duoc_dat,phong_id,nguoi_de_nghi,thay_truong_cu) values(u,n,toi(),thay_cu); exception when unique_violation then raise exception 'DA_CO_DE_NGHI'; end;
      insert into nhat_ky(nguoi_id,viec,phong_id,chi_tiet) values(toi(),'quyen.de_nghi_truong_phong',n,jsonb_build_object('nguoi',u));
      return 'cho_duyet'; end if; end if;
  if thay_cu and v='truong_phong' then
    for k in select nguoi_id from thanh_vien where phong_id=n and vai_tro='truong_phong' and nguoi_id<>u loop perform thuc_dat_vai_tro(k.nguoi_id,n,'thanh_vien'); end loop; end if;
  perform thuc_dat_vai_tro(u,n,v); return 'xong'; end $$;
create or replace function duyet_truong_phong(d uuid, dong_y boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare x de_nghi_truong_phong; k text; o record; begin
  select * into x from de_nghi_truong_phong where id=d for update;
  if x.id is null or toi() is null or not (duyet_nhan_su() or x.nguoi_de_nghi=toi()) then raise exception 'KHONG_TIM_THAY'; end if;
  if x.trang_thai<>'cho' then raise exception 'DE_NGHI_DA_XONG'; end if;
  if dong_y then
    if not duyet_nhan_su() or (x.nguoi_duoc_dat=toi() and not la_quan_tri()) then raise exception 'CAN_NGUOI_KHAC_DONG_Y'; end if;
    if not exists(select 1 from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null join nguoi_dung n on n.id=m.nguoi_id and n.trang_thai<>'da_xoa' where m.phong_id=x.phong_id and m.nguoi_id=x.nguoi_duoc_dat) then raise exception 'NGUOI_KHONG_PHU_HOP'; end if;
    if x.thay_truong_cu then perform giu_truong_mau(x.phong_id,x.nguoi_duoc_dat); for o in select nguoi_id from thanh_vien where phong_id=x.phong_id and vai_tro='truong_phong' and nguoi_id<>x.nguoi_duoc_dat loop perform thuc_dat_vai_tro(o.nguoi_id,x.phong_id,'thanh_vien'); end loop; end if;
    perform thuc_dat_vai_tro(x.nguoi_duoc_dat,x.phong_id,'truong_phong'); k:='da_duyet';
  else k:=case when x.nguoi_de_nghi=toi() then 'da_huy' else 'tu_choi' end;
    update de_nghi_truong_phong set trang_thai=k, nguoi_ket_thuc=toi(), ket_thuc_luc=now() where id=d; end if;
  if x.nguoi_de_nghi<>toi() then insert into thong_bao(nguoi_id,loai,phong_id,cau) values(x.nguoi_de_nghi,'quyen',x.phong_id,jsonb_build_object('ma',case when dong_y then 'duyet_truong_phong' else 'tu_choi_truong_phong' end,'nguoi',(select ten from nguoi_dung where id=toi()),'ai',(select ten from nguoi_dung where id=x.nguoi_duoc_dat),'phong',(select ten from phong where id=x.phong_id))); end if;
  insert into nhat_ky(nguoi_id,viec,phong_id,chi_tiet) values(toi(),'quyen.duyet_truong_phong',x.phong_id,jsonb_build_object('nguoi',x.nguoi_duoc_dat,'de_nghi',d,'ket_qua',k)); end $$;
create or replace function dat_quan_tri(u uuid, bat boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not la_quan_tri() then raise exception 'KHONG_CO_QUYEN'; end if;
  if not exists(select 1 from nguoi_dung where id=u and trang_thai<>'da_xoa') then raise exception 'KHONG_CO_QUYEN'; end if;
  perform 1 from nguoi_dung where la_quan_tri for update;
  if not bat and (select count(*) from nguoi_dung where la_quan_tri and trang_thai='dang_dung' and id<>u)=0 then raise exception 'QUAN_TRI_CUOI_CUNG'; end if;
  if (select la_mau from nguoi_dung where id=u) then raise exception 'TAI_KHOAN_MAU'; end if;
  update nguoi_dung set la_quan_tri=bat where id=u;
  insert into nhat_ky(nguoi_id,viec,chi_tiet) values(toi(),'quyen.quan_tri',jsonb_build_object('nguoi',u,'bat',bat)); end $$;

-- ===== Phòng =====
-- Khôi phục phòng cũng không được lấy tên Chung, giống lúc thêm và sửa phòng
create or replace function khoi_phuc_phong(n uuid, ten_moi text default null) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin   -- tên cũ đã có phòng khác dùng thì báo lỗi, quản trị viên nhập tên mới rồi khôi phục
  if not la_quan_tri() then raise exception 'KHONG_CO_QUYEN'; end if;
  if khong_dau(ten_moi) in ('chung','phong chung') then raise exception 'TEN_DANH_RIENG'; end if;
  begin update phong set xoa_luc=null, nguoi_xoa=null, ten=coalesce(nullif(trim(ten_moi),''),ten) where id=n and xoa_luc is not null; if not found then raise exception 'KHONG_TIM_THAY'; end if;
  exception when unique_violation then raise exception 'TRUNG_TEN_PHONG'; end;
  perform bao_ca_phong(n,jsonb_build_object('ma','khoi_phuc_phong','phong',(select ten from phong where id=n)));
  insert into nhat_ky(nguoi_id,viec,phong_id) values(toi(),'quyen.khoi_phuc_phong',n); end $$;

-- ===== Tìm kiếm =====
-- Dấu % và _ trong câu tìm là chữ thường, không phải ký tự đại diện. Trước đây tìm %% ra mọi tài liệu
create or replace function tim(cau text, loc_phong uuid default null, loc_loai text default null)
returns table(tai_lieu_id uuid, diem int) language sql stable security invoker set search_path = public, pg_temp as $$
  with q as materialized (select khong_dau(cau) q),   -- tính một lần, không tính lại ở từng tài liệu
  dn as materialized (select khong_dau(tu_chuan) c from tu_dong_nghia, q where length(q)>1 and
           (position(khong_dau(tu_thuong) in q)>0 or (length(q)>=5 and lech(q,khong_dau(tu_thuong))<=1))),
  d as (select t.id, t.ten, t.ten_kd, t.tu_khoa_kd tk, t.mo_ta_kd mt, p.chu_kd nd
        from tai_lieu t join phien_ban p on p.id=t.ban_hieu_luc_id
        where (loc_phong is null or t.phong_id=loc_phong) and (loc_loai is null or t.loai=loc_loai)),
  s as (select d.id, d.ten, greatest(
     case when ten_kd = q then 100 when position(q in ten_kd)>0 then 90 end,
     case when length(q)>=5 and lech(q,ten_kd)<=1 then 80 end,
     case when position(q in tk)>0 then 70 end,
     (select max(case when position(c in ten_kd)>0 then 69 when position(c in tk)>0 then 60 end) from dn),
     case when length(q)>=5 and lech(q,tk)<=1 then 55 end,
     case when position(q in mt)>0 then 40 end,
     case when length(q)>=5 and position(q in nd)>0 then 20 end) diem from d, q where length(q)>1)
  select id, diem from s where diem is not null order by diem desc, length(ten), ten limit 50 $$;
create or replace function dong_nghia(cau text) returns text[] language sql stable security invoker set search_path = public, pg_temp as $$
  select coalesce(array_agg(distinct tu_chuan),'{}') from tu_dong_nghia, (select khong_dau(cau) q) x where length(q)>1 and position(khong_dau(tu_chuan) in q)=0
    and (position(khong_dau(tu_thuong) in q)>0 or (length(q)>=5 and lech(q,khong_dau(tu_thuong))<=1)) $$;
