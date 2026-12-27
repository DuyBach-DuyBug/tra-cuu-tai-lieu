-- Bàn giao khi một người rời phòng, bị xóa hoặc thôi làm trưởng phòng.
-- Phòng còn trưởng phòng khác: tài liệu về trưởng phòng đó. Không còn ai: Nhân sự phải chọn người nhận trước, rồi mới đưa ra khỏi phòng hoặc xóa được.
-- Trưởng phòng xuống làm thành viên trong cùng phòng: tài liệu giữ nguyên, chỉ việc duyệt và xác nhận chuyển cho người khác.

-- Các phòng mà người này còn phụ trách tài liệu nhưng không có trưởng phòng khác để nhận. Phòng đã xóa thì không tính. Hàm phụ, không cấp cho người dùng gọi
create function phong_can_nhan(u uuid) returns table(phong_id uuid, so bigint) language sql stable security definer set search_path = public, pg_temp as $$
  select d.phong_id,count(*) from tai_lieu d join phong g on g.id=d.phong_id and g.xoa_luc is null where d.phu_trach_id=u
    and not exists(select 1 from thanh_vien m join nguoi_dung n on n.id=m.nguoi_id and n.trang_thai='dang_dung' where m.phong_id=d.phong_id and m.vai_tro='truong_phong' and m.nguoi_id<>u) group by d.phong_id $$;
-- Ai nhận được: thành viên trong phòng. Phòng không còn thành viên nào khác thì mới đến Phòng Nhân sự. Người bàn giao không tự chọn mình, để không tự mở tài liệu kín cho mình. Hàm phụ
create function nguoi_nhan_duoc(u uuid, n uuid) returns setof uuid language sql stable security definer set search_path = public, pg_temp as $$
  with tp as (select x.id from thanh_vien m join nguoi_dung x on x.id=m.nguoi_id and x.trang_thai='dang_dung' where m.phong_id=n and x.id<>u and x.id is distinct from toi())
  select id from tp union all select x.id from nguoi_dung x where x.trang_thai='dang_dung' and x.id<>u and x.id is distinct from toi() and not x.la_quan_tri and o_nhan_su(x.id) and not exists(select 1 from tp) $$;
-- Trang Sửa thành viên hỏi hàm này. Chỉ trả số lượng, không trả tên tài liệu. duoc=false: người này là trưởng phòng nên cần trưởng phòng nhân sự bàn giao
create function can_ban_giao(u uuid) returns table(phong_id uuid, phong text, so int, duoc boolean, nguoi jsonb) language plpgsql stable security definer set search_path = public, pg_temp as $$
#variable_conflict use_column
begin
  if toi() is null or not sua_duoc_nguoi(u) then raise exception 'KHONG_CO_QUYEN'; end if;
  return query select g.id,g.ten,c.so::int,duyet_nhan_su() or not exists(select 1 from thanh_vien m where m.phong_id=g.id and m.nguoi_id=u and m.vai_tro='truong_phong'),
    coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'ten',x.ten,'nhan_su',not trong_phong(x.id,g.id)) order by x.ten) from nguoi_dung x where x.id in (select nguoi_nhan_duoc(u,g.id))),'[]')
    from phong_can_nhan(u) c join phong g on g.id=c.phong_id order by g.ten; end $$;
create function ban_giao(u uuid, n uuid, nhan uuid) returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare k record; c int:=0; begin
  if toi() is null or not sua_duoc_nguoi(u) then raise exception 'KHONG_CO_QUYEN'; end if;
  if (select la_mau from nguoi_dung where id=u) then raise exception 'TAI_KHOAN_MAU'; end if;
  if not duyet_nhan_su() and exists(select 1 from thanh_vien where phong_id=n and nguoi_id=u and vai_tro='truong_phong') then raise exception 'CAN_TRUONG_NHAN_SU'; end if;
  if not exists(select 1 from phong_can_nhan(u) x where x.phong_id=n) then raise exception 'KHONG_TIM_THAY'; end if;
  if nhan is null or not exists(select 1 from nguoi_nhan_duoc(u,n) x where x=nhan) then raise exception 'NGUOI_KHONG_PHU_HOP'; end if;
  for k in update tai_lieu set phu_trach_id=nhan, cho_giao_lai_tu=null where phong_id=n and phu_trach_id=u returning id,trang_thai loop
    c:=c+1;
    if nhan<>toi() and k.trang_thai='xuat_ban' then insert into thong_bao(nguoi_id,loai,tai_lieu_id,cau) values(nhan,'phu_trach',k.id,jsonb_build_object('ma','phu_trach_moi')); end if;
    insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id,chi_tiet) values(toi(),'tai_lieu.giao_phu_trach',k.id,n,jsonb_build_object('nguoi',nhan,'tu',u)); end loop;
  insert into nhat_ky(nguoi_id,viec,phong_id,chi_tiet) values(toi(),'quyen.ban_giao',n,jsonb_build_object('nguoi',u,'nhan',nhan,'nhan_ten',(select ten from nguoi_dung where id=nhan),'so',c));
  return c; end $$;

-- Đưa ra khỏi phòng và xóa thành viên đều qua hàm này, nên không còn cách nào để tài liệu ở lại với người đã rời phòng
create or replace function tam_giao(u uuid, n uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare q uuid; begin
  if not exists(select 1 from tai_lieu where phong_id=n and phu_trach_id=u) then return; end if;
  if exists(select 1 from phong_can_nhan(u) x where x.phong_id=n) then raise exception 'CAN_BAN_GIAO'; end if;
  select m.nguoi_id into q from thanh_vien m join nguoi_dung x on x.id=m.nguoi_id and x.trang_thai='dang_dung'
    where m.phong_id=n and m.vai_tro='truong_phong' and m.nguoi_id<>u order by m.nguoi_id is not distinct from toi() desc, x.ten limit 1;
  update tai_lieu set cho_giao_lai_tu=u, phu_trach_id=coalesce(q,phu_trach_id) where phong_id=n and phu_trach_id=u;
  perform bao_truong_phong(n,'giao_lai','',jsonb_build_object('ma','can_giao_lai')); end $$;
-- Nhân sự đề nghị xóa thì phải bàn giao từ lúc đề nghị, để người duyệt không bị dừng giữa chừng
create or replace function xoa_thanh_vien(u uuid, vi_sao text) returns boolean language plpgsql security definer set search_path = public, pg_temp as $$   -- true: đã xóa. false: đang chờ xác nhận
declare i uuid; begin
  if u=toi() then raise exception 'KHONG_TU_KHOA'; end if;
  if not sua_duoc_nguoi(u) or not exists(select 1 from nguoi_dung where id=u and trang_thai<>'da_xoa') then raise exception 'KHONG_CO_QUYEN'; end if;
  if (select la_mau from nguoi_dung where id=u) then raise exception 'TAI_KHOAN_MAU'; end if;
  if trim(coalesce(vi_sao,''))='' then raise exception 'THIEU_LY_DO'; end if;
  if exists(select 1 from phong_can_nhan(u)) then raise exception 'CAN_BAN_GIAO'; end if;
  if la_quan_tri() then perform thuc_xoa(u,toi(),trim(vi_sao)); return true; end if;
  begin insert into de_nghi_xoa_thanh_vien(nguoi_bi_xoa,nguoi_de_nghi,ly_do) values(u,toi(),trim(vi_sao)) returning id into i; exception when unique_violation then raise exception 'DA_CO_DE_NGHI'; end;
  insert into nhat_ky(nguoi_id,viec,chi_tiet) values(toi(),'quyen.de_nghi_xoa',jsonb_build_object('nguoi',u,'de_nghi',i,'ly_do',trim(vi_sao)));
  if xac_nhan_xoa_duoc(i) then perform thuc_xoa(u,toi(),trim(vi_sao)); return true; end if;   -- người đề nghị cũng là trưởng phòng của người này
  return false; end $$;

-- ===== Việc duyệt đi theo vai trò, không theo người =====
-- Đăng lại: người đã xóa xác nhận, khi còn giữ vai trò cho phép xóa. Thôi vai trò thì trưởng phòng hiện tại của phòng, không có thì trưởng phòng nhân sự, không có nữa thì quản trị viên
create or replace function xac_nhan_dang_lai_duoc(t uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select toi() is not null and coalesce((select case
      when con then d.nguoi_xoa=toi() or (la_quan_tri() and n.la_quan_tri)
      when exists(select 1 from thanh_vien m join nguoi_dung x on x.id=m.nguoi_id and x.trang_thai='dang_dung' where m.phong_id=d.phong_id and m.vai_tro='truong_phong') then coalesce(vai_tro_cua_toi(d.phong_id)='truong_phong',false) or (la_quan_tri() and n.trang_thai<>'dang_dung')
      else truong_nhan_su(toi()) or (la_quan_tri() and (n.trang_thai<>'dang_dung' or not exists(select 1 from nguoi_dung x where truong_nhan_su(x.id)))) end
    from tai_lieu d join nguoi_dung n on n.id=d.nguoi_xoa, lateral (select n.trang_thai='dang_dung' and (n.la_quan_tri or (d.pham_vi='chung' and o_nhan_su(n.id))
      or exists(select 1 from thanh_vien m where m.phong_id=d.phong_id and m.nguoi_id=n.id and m.vai_tro='truong_phong')) con) v
    where d.id=t and d.trang_thai='chua_xuat_ban'),false) $$;
-- Xóa phòng: phòng không còn trưởng phòng đang dùng app thì phần của trưởng phòng hiện ra cho quản trị viên
create or replace function toi_dong_y_duoc(d uuid) returns text language sql stable security definer set search_path = public, pg_temp as $$
  select case when x.truong_phong_dong_y is null and x.nhan_su_dong_y is distinct from toi() and (vai_tro_cua_toi(x.phong_id)='truong_phong'
                or (la_quan_tri() and not exists(select 1 from thanh_vien m join nguoi_dung n on n.id=m.nguoi_id and n.trang_thai='dang_dung' where m.phong_id=x.phong_id and m.vai_tro='truong_phong'))) then 'truong_phong'
              when x.nhan_su_dong_y is null and x.truong_phong_dong_y is distinct from toi() and
                (truong_nhan_su(toi()) or (la_quan_tri() and not exists(select 1 from nguoi_dung n where n.id is distinct from x.truong_phong_dong_y and truong_nhan_su(n.id)))) then 'nhan_su' end
  from de_nghi_xoa_phong x where x.id=d and x.trang_thai='cho' $$;
-- Như cũ, thêm: trưởng phòng hiện tại nhận việc của trưởng phòng cũ thì thấy tên tài liệu
create or replace function cho_toi_dong_y() returns table(de_nghi_id uuid, viec text, ten text, nguoi_de_nghi text, ly_do text, luc timestamptz, so_thanh_vien int, phong text) language sql stable security definer set search_path = public, pg_temp as $$
  select x.id,'xoa_phong',g.ten,u.ten,x.ly_do,x.luc,(select count(*)::int from thanh_vien m join nguoi_dung z on z.id=m.nguoi_id and z.trang_thai='dang_dung' where m.phong_id=g.id),g.ten
  from de_nghi_xoa_phong x join phong g on g.id=x.phong_id join nguoi_dung u on u.id=x.nguoi_de_nghi where x.trang_thai='cho' and toi_dong_y_duoc(x.id) is not null
  union all select x.id,'xoa_thanh_vien',b.ten,u.ten,x.ly_do,x.luc,null,null from de_nghi_xoa_thanh_vien x join nguoi_dung b on b.id=x.nguoi_bi_xoa join nguoi_dung u on u.id=x.nguoi_de_nghi
  where x.trang_thai='cho' and xac_nhan_xoa_duoc(x.id)
  union all select x.id,'dat_truong_phong',b.ten,u.ten,'',x.luc,null,g.ten from de_nghi_truong_phong x join nguoi_dung b on b.id=x.nguoi_duoc_dat join nguoi_dung u on u.id=x.nguoi_de_nghi join phong g on g.id=x.phong_id
  where x.trang_thai='cho' and ((truong_nhan_su(toi()) and x.nguoi_duoc_dat<>toi()) or (la_quan_tri() and not exists(select 1 from nguoi_dung n where n.id<>x.nguoi_duoc_dat and truong_nhan_su(n.id))))
  -- Tài liệu kín do người khác xóa: quản trị viên xác nhận thay mà không thấy tên tài liệu. Tên trống thì app ghi "Một tài liệu bạn không được xem"
  union all select d.id,'dang_lai',case when d.pham_vi='chung' or d.nguoi_xoa=toi() or vai_tro_cua_toi(d.phong_id)='truong_phong' then d.ten else null end,p.ten,case when d.pham_vi='chung' or d.nguoi_xoa=toi() or vai_tro_cua_toi(d.phong_id)='truong_phong' then d.ly_do_xoa else '' end,d.xin_dang_lai_luc,null,g.ten
  from tai_lieu d join phong g on g.id=d.phong_id and g.xoa_luc is null join nguoi_dung p on p.id=d.phu_trach_id where d.xin_dang_lai_luc is not null and xac_nhan_dang_lai_duoc(d.id) order by 6 $$;

revoke execute on function phong_can_nhan(uuid), nguoi_nhan_duoc(uuid,uuid), can_ban_giao(uuid), ban_giao(uuid,uuid,uuid) from public, anon, authenticated;
grant execute on function can_ban_giao(uuid), ban_giao(uuid,uuid,uuid) to authenticated;
