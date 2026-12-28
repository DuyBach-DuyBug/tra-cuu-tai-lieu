-- Phòng Chung: phòng mặc định, ai cũng ở trong, kể cả quản trị viên. Chủ dự án duyệt bản vẽ và 6 quy tắc ngày 28/12/2026.
-- Mỗi người có một dòng trong thanh_vien như mọi phòng khác, nên quyền xem, quyền đăng và số thành viên chạy theo các hàm sẵn có.
-- Những gì không được đổi thì chặn ngay ở bảng bằng trigger, nên hàm nào gọi tới cũng không vượt qua được. Mã cũ của app vẫn chạy được với database sau bản này.
alter table phong add column la_chung boolean not null default false;
create unique index mot_phong_chung on phong(la_chung) where la_chung;
insert into phong(ten,loai,mau,gioi_thieu,la_chung) values('Chung','phong_ban','xam','Tài liệu dành cho mọi thành viên.',true);

-- Các hàm trong file này đều là hàm phụ, không cấp cho người dùng gọi
create function la_phong_chung(n uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$ select exists(select 1 from phong where id=n and la_chung) $$;

-- Tài khoản mới vào phòng Chung ngay khi được tạo. Người đã xóa vẫn giữ dòng này, khôi phục thì trở lại phòng Chung
create function vao_phong_chung() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin insert into thanh_vien(phong_id,nguoi_id) select g.id,new.id from phong g where g.la_chung on conflict do nothing; return new; end $$;
create trigger vao_phong_chung after insert on nguoi_dung for each row execute function vao_phong_chung();
insert into thanh_vien(phong_id,nguoi_id,vao_luc) select g.id,n.id,n.them_luc from nguoi_dung n, phong g where g.la_chung;

-- Không đổi tên, không xóa, không chuyển riêng tư, không sửa giới thiệu
create function giu_phong_chung() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin raise exception 'PHONG_CHUNG_CO_DINH'; end $$;
create trigger giu_phong_chung before update or delete on phong for each row when (old.la_chung) execute function giu_phong_chung();
-- Không đưa ai ra khỏi phòng Chung, không đặt trưởng phòng, không đề nghị xóa phòng, không có Đọc trước, không chọn làm phòng được xem của tài liệu kín
create function chan_phong_chung() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare d record; begin
  if tg_op='DELETE' then d:=old; else d:=new; end if;
  if la_phong_chung(d.phong_id) then raise exception 'PHONG_CHUNG_CO_DINH'; end if;
  return d; end $$;
create trigger chan_phong_chung_ra before delete on thanh_vien for each row execute function chan_phong_chung();
create trigger chan_phong_chung_truong before insert or update on thanh_vien for each row when (new.vai_tro='truong_phong') execute function chan_phong_chung();
create trigger chan_phong_chung before insert on de_nghi_truong_phong for each row execute function chan_phong_chung();
create trigger chan_phong_chung before insert on de_nghi_xoa_phong for each row execute function chan_phong_chung();
create trigger chan_phong_chung before insert on doc_truoc for each row execute function chan_phong_chung();
create trigger chan_phong_chung before insert on duoc_xem for each row execute function chan_phong_chung();
-- Tài liệu trong phòng Chung luôn ở mức Chung
create function chan_muc_phong_chung() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin if la_phong_chung(new.phong_id) then raise exception 'PHONG_CHUNG_MUC_CHUNG'; end if; return new; end $$;
create trigger chan_muc_phong_chung before insert or update of phong_id,pham_vi on tai_lieu for each row when (new.pham_vi<>'chung') execute function chan_muc_phong_chung();
revoke execute on function la_phong_chung(uuid), vao_phong_chung(), giu_phong_chung(), chan_phong_chung(), chan_muc_phong_chung() from public, anon, authenticated;

-- Thêm thành viên không bắt buộc chọn phòng, vì đã có phòng Chung
create or replace function tao_ho_so(u uuid, t text, dn text, cac_phong uuid[], cac_vai vai_tro[]) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare i int; k text:='xong'; begin
  if not quan_ly_thanh_vien() then raise exception 'KHONG_CO_QUYEN'; end if;
  if trim(coalesce(t,''))='' or trim(coalesce(dn,''))='' or cac_phong is null or cardinality(cac_phong) is distinct from cardinality(cac_vai) or array_position(cac_vai,null) is not null then raise exception 'THIEU_THONG_TIN'; end if;
  if exists(select 1 from nguoi_dung where ten_dang_nhap=lower(trim(dn))) then raise exception 'TRUNG_TEN_DANG_NHAP'; end if;
  insert into nguoi_dung(id,ten,ten_dang_nhap,han_mk_tam,nguoi_them) values(u,trim(t),lower(trim(dn)),now()+interval '7 days',toi());
  for i in 1..cardinality(cac_phong) loop if dat_vai_tro(u,cac_phong[i],cac_vai[i])='cho_duyet' then k:='cho_duyet'; end if; end loop;
  return k; end $$;
-- Màn Kích hoạt chỉ ghi phòng riêng của người đó, như trước. Ai cũng ở phòng Chung nên không ghi
create or replace function ho_so_cua_toi() returns table(ten text, ten_dang_nhap text, trang_thai trang_thai_tk, phong text[]) language sql stable security definer
  set search_path = public, pg_temp as $$
  select n.ten,n.ten_dang_nhap,n.trang_thai, array(select g.ten||': '||m.vai_tro from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null and not g.la_chung where m.nguoi_id=n.id order by 1)
  from nguoi_dung n join phien_dang_nhap p on p.nguoi_id=n.id where n.id=auth.uid() and p.id=(auth.jwt()->>'session_id')::uuid
    and p.dong_luc is null and p.mo_luc>now()-interval '30 days' and n.trang_thai<>'da_xoa' $$;
