-- Thông báo có trạng thái chưa đọc và đã đọc theo từng tin. Trước đây chỉ mở trang Thông báo là mọi tin thành đã xem
create function doc_tin(tin uuid) returns void language sql security definer set search_path = public, pg_temp as
$$ update thong_bao set da_xem=true where id=tin and nguoi_id=toi() and not da_xem $$;
-- Mở tài liệu bằng đường nào thì tin về tài liệu đó cũng là đã đọc. Trả về true khi có tin vừa đổi, để app làm mới số đỏ
create function doc_tin_cua(tl uuid) returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
begin update thong_bao set da_xem=true where tai_lieu_id=tl and nguoi_id=toi() and muc='de_biet' and loai in ('ban_moi','phu_trach') and not da_xem; return found; end $$;
revoke execute on function doc_tin(uuid), doc_tin_cua(uuid) from public, anon, authenticated;
grant execute on function doc_tin(uuid), doc_tin_cua(uuid) to authenticated;

-- Tin về tài liệu bị xóa hoặc được đăng lại mang thêm mã tài liệu (tl) trong câu, để bấm vào là mở đúng tài liệu đó. Vẫn không gắn tai_lieu_id, vì tin của tài liệu chưa xuất bản bị ẩn
create or replace function xoa_bai(tl uuid, vi_sao text default '') returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; v text:=trim(coalesce(vi_sao,'')); begin
  select * into d from tai_lieu where id=tl for update;
  if d.id is null or not nguoi_xem_duoc(toi(),tl) then raise exception 'KHONG_TIM_THAY'; end if;
  if not xoa_bai_duoc(tl) then raise exception 'KHONG_CO_QUYEN'; end if;
  if d.phu_trach_id<>toi() and v='' then raise exception 'THIEU_LY_DO'; end if;
  insert into thong_bao(nguoi_id,loai,tai_lieu_id,phong_id,noi_dung) select u,'het_hieu_luc',tl,d.phong_id,d.ten from (select distinct nguoi_id u from thong_bao where tai_lieu_id=tl and loai='ban_moi') x
    where u not in (toi(),d.phu_trach_id) and nguoi_xem_duoc(u,tl);
  update tai_lieu set trang_thai='chua_xuat_ban', nguoi_xoa=toi(), xoa_luc=now(), ly_do_xoa=v where id=tl;
  update phien_xem set dong_luc=now() where tai_lieu_id=tl and dong_luc is null and het_luc>now();
  -- Thông báo không gắn tai_lieu_id, vì thông báo của tài liệu chưa xuất bản bị ẩn
  if d.phu_trach_id<>toi() then insert into thong_bao(nguoi_id,loai,phong_id,cau) values(d.phu_trach_id,'xoa_bai',d.phong_id,jsonb_build_object('ma','xoa_tai_lieu','nguoi',(select ten from nguoi_dung where id=toi()),'ten',d.ten,'ly_do',v,'tl',tl)); end if;
  insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id,chi_tiet) values(toi(),'tai_lieu.xoa',tl,d.phong_id,jsonb_build_object('ly_do',v)); end $$;
create or replace function xac_nhan_dang_lai(tl uuid, dong_y boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; begin
  select * into d from tai_lieu where id=tl for update;
  if d.id is null or not xac_nhan_dang_lai_duoc(tl) or not exists(select 1 from phong where id=d.phong_id and xoa_luc is null) then raise exception 'KHONG_TIM_THAY'; end if;
  if d.xin_dang_lai_luc is null then raise exception 'DE_NGHI_DA_XONG'; end if;
  if dong_y then perform thuc_dang_lai(tl); else update tai_lieu set xin_dang_lai_luc=null where id=tl;
    insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id) values(toi(),'tai_lieu.tu_choi_dang_lai',tl,d.phong_id); end if;
  if d.phu_trach_id<>toi() then insert into thong_bao(nguoi_id,loai,phong_id,cau) values(d.phu_trach_id,'dang_lai',d.phong_id,jsonb_build_object('ma',case when dong_y then 'dong_y_dang_lai' else 'tu_choi_dang_lai' end,'nguoi',(select ten from nguoi_dung where id=toi()),'ten',d.ten,'tl',tl)); end if; end $$;
update thong_bao b set cau=b.cau||jsonb_build_object('tl',d.id) from tai_lieu d
  where b.loai in ('xoa_bai','dang_lai') and not b.cau ? 'tl' and d.phu_trach_id=b.nguoi_id and d.ten=b.cau->>'ten' and not exists(select 1 from tai_lieu k where k.phu_trach_id=d.phu_trach_id and k.ten=d.ten and k.id<>d.id);
