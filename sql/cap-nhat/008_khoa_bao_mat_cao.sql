-- Tài liệu đã ở mức Bảo mật cao thì khóa hẳn mức xem, người xem và phòng. Chủ dự án chọn ngày 28/12/2026 (mục P08).
-- Bản nháp vẫn đổi được. Tài liệu Chung, Giới hạn vẫn chuyển sang Bảo mật cao được, chuyển xong thì khóa. Đổi người phụ trách, xóa và đăng lại không bị ảnh hưởng.
create function giu_bao_mat() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$   -- hàm phụ, không cấp cho người dùng gọi
begin raise exception 'BAO_MAT_DA_KHOA'; end $$;
revoke execute on function giu_bao_mat() from public, anon, authenticated;
create trigger giu_bao_mat before update on tai_lieu for each row when (old.pham_vi='bao_mat' and (new.pham_vi<>old.pham_vi or new.phong_id<>old.phong_id)) execute function giu_bao_mat();

-- Mọi đường đổi người xem đều qua hàm này. Tài liệu vừa đăng chưa có dòng nào nên không bị chặn
create or replace function dat_duoc_xem(tl uuid, cac_phong uuid[], cac_nguoi uuid[]) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists(select 1 from tai_lieu where id=tl and pham_vi='bao_mat') and exists(select 1 from duoc_xem where tai_lieu_id=tl) then raise exception 'BAO_MAT_DA_KHOA'; end if;
  if exists(select 1 from phong where id=any(cac_phong) and xoa_luc is not null) then raise exception 'PHONG_DA_XOA'; end if;
  if exists(select 1 from nguoi_dung where id=any(cac_nguoi) and la_quan_tri) then raise exception 'KHONG_CHON_QUAN_TRI'; end if;
  if exists(select 1 from unnest(cac_phong) x where not dang_duoc(toi(),x)) then raise exception 'KHONG_TIM_THAY'; end if;   -- phòng riêng tư mình không thuộc về
  delete from duoc_xem where tai_lieu_id=tl;
  insert into duoc_xem(tai_lieu_id,phong_id) select distinct tl,x from unnest(cac_phong) x;
  insert into duoc_xem(tai_lieu_id,nguoi_id) select distinct tl,x from unnest(cac_nguoi) x; end $$;
-- Như cũ, chỉ ghi người xem trước rồi mới đổi mức, để lần chuyển sang Bảo mật cao không bị chính khóa này chặn
create or replace function doi_pham_vi(tl uuid, moi pham_vi, cac_phong uuid[] default '{}', cac_nguoi uuid[] default '{}') returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; begin
  select * into d from tai_lieu where id=tl for update;
  if d.id is null or not nguoi_xem_duoc(toi(),tl) then raise exception 'KHONG_TIM_THAY'; end if;
  if not quyet_nguoi_xem(tl) then raise exception 'KHONG_CO_QUYEN'; end if;
  if d.pham_vi='bao_mat' then raise exception 'BAO_MAT_DA_KHOA'; end if;
  if moi is null then raise exception 'CHUA_CHON_PHAM_VI'; end if;
  if moi<>'chung' and cardinality(cac_phong)+cardinality(cac_nguoi)=0 then raise exception 'CHUA_CHON_NGUOI_XEM'; end if;
  if moi='bao_mat' and (select loai_file from phien_ban where id=d.ban_hieu_luc_id)<>'pdf' then raise exception 'BAO_MAT_CHI_NHAN_PDF'; end if;
  perform dat_duoc_xem(tl, case when moi='chung' then '{}' else cac_phong end, case when moi='chung' then '{}' else cac_nguoi end);
  update tai_lieu set pham_vi=moi where id=tl;
  if moi='bao_mat' then update sua_doi set pham_vi=moi where tai_lieu_id=tl; end if;   -- bản sửa đang chờ theo luôn mức mới
  insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id,chi_tiet) values(toi(),'tai_lieu.doi_pham_vi',tl,d.phong_id,jsonb_build_object('tu',d.pham_vi,'sang',moi,'phong',cac_phong,'nguoi',cac_nguoi)); end $$;

-- Bản sửa chưa xuất bản của tài liệu Bảo mật cao luôn mang đúng phòng, mức xem và người xem đang dùng. Nếu không thì bản sửa lưu từ trước lúc khóa sẽ không xuất bản được nữa
create function khop_bao_mat() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$   -- hàm phụ, không cấp cho người dùng gọi
declare d tai_lieu; begin
  select * into d from tai_lieu where id=new.tai_lieu_id;
  if d.pham_vi='bao_mat' then
    new.pham_vi:=d.pham_vi; new.phong_id:=d.phong_id;
    new.phong_xem:=array(select phong_id from duoc_xem where tai_lieu_id=d.id and phong_id is not null);
    new.nguoi_xem:=array(select nguoi_id from duoc_xem where tai_lieu_id=d.id and nguoi_id is not null); end if;
  return new; end $$;
revoke execute on function khop_bao_mat() from public, anon, authenticated;
create trigger khop_bao_mat before insert or update on sua_doi for each row execute function khop_bao_mat();
update sua_doi s set pham_vi='bao_mat' from tai_lieu d where d.id=s.tai_lieu_id and d.pham_vi='bao_mat';
