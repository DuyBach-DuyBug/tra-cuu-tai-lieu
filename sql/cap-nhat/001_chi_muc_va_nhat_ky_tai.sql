-- Chỉ mục cho các bảng hay tra. Không đổi dữ liệu
create index if not exists thanh_vien_nguoi on thanh_vien(nguoi_id);
create index if not exists thong_bao_nguoi on thong_bao(nguoi_id,luc desc);
create index if not exists thong_bao_tai_lieu on thong_bao(tai_lieu_id);
create index if not exists thong_bao_phien_ban on thong_bao(phien_ban_id);
create index if not exists tai_lieu_phong on tai_lieu(phong_id);
create index if not exists tai_lieu_phu_trach on tai_lieu(phu_trach_id);
create index if not exists tai_lieu_ban_hieu_luc on tai_lieu(ban_hieu_luc_id);
create index if not exists nhat_ky_tai_lieu on nhat_ky(tai_lieu_id,luc desc);
create index if not exists nhat_ky_phong on nhat_ky(phong_id,luc desc);
create index if not exists danh_sach_nhan_tai_lieu on danh_sach_nhan(tai_lieu_id);
create index if not exists phien_xem_tai_lieu on phien_xem(tai_lieu_id);
create index if not exists phien_xem_nguoi on phien_xem(nguoi_id);
create index if not exists phien_dang_nhap_nguoi on phien_dang_nhap(nguoi_id);
create index if not exists luot_xem_tai_lieu on luot_xem(tai_lieu_id);
create index if not exists bao_sai_phong on bao_sai(phong_id);
create index if not exists bao_sai_tai_lieu on bao_sai(tai_lieu_id);

-- Ghi lượt tải của tài liệu mức Giới hạn. Mức Chung không ghi, mức Bảo mật cao không tải được
create function ghi_luot_tai(pb uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; begin
  select t.* into d from tai_lieu t join phien_ban p on p.tai_lieu_id=t.id where p.id=pb;
  if d.id is null or toi() is null or not nguoi_xem_duoc(toi(),d.id) or (d.ban_hieu_luc_id<>pb and not sua_duoc(d.id)) then raise exception 'KHONG_TIM_THAY'; end if;
  if d.pham_vi='gioi_han' then insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phien_ban_id,phong_id) values(toi(),'tai_lieu.tai',d.id,pb,d.phong_id); end if; end $$;
revoke execute on function ghi_luot_tai(uuid) from public, anon, authenticated;
grant execute on function ghi_luot_tai(uuid) to authenticated;
