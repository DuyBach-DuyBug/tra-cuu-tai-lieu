-- Nơi tài liệu hiện ra theo "Ai được xem", không chỉ theo phòng ghi trên tài liệu. Không đổi ai xem được gì, không đổi quyền của trưởng phòng.
-- Mức Chung: chỉ hiện ở phòng Chung. Giới hạn, Bảo mật cao: hiện ở từng phòng được chọn xem, chỉ chọn từng người thì hiện ở phòng của người viết (tai_lieu.phong_id).
-- Chỉ trả về tài liệu người gọi xem được và phòng người gọi thấy được, nên không lộ tên tài liệu kín hay phòng riêng tư. Không ghi n thì trả về mọi phòng.
create function tai_lieu_theo_phong(n uuid default null) returns table(phong_id uuid, tai_lieu_id uuid) language sql stable security definer set search_path = public, pg_temp as $$
  with p as materialized (select g.id,g.la_chung from phong g where g.xoa_luc is null and (n is null or g.id=n) and thay_phong(g.id)),
  d as materialized (select t.id,t.phong_id,t.pham_vi from tai_lieu t where t.id in (select tai_lieu_toi_xem_duoc()))
  select p.id,d.id from d join p on p.id=d.phong_id where d.pham_vi<>'chung' and not exists(select 1 from duoc_xem x join phong y on y.id=x.phong_id and y.xoa_luc is null where x.tai_lieu_id=d.id)
  union select p.id,d.id from d join p on p.la_chung where d.pham_vi='chung'
  union select p.id,d.id from duoc_xem x join p on p.id=x.phong_id join d on d.id=x.tai_lieu_id where d.pham_vi<>'chung' $$;
revoke execute on function tai_lieu_theo_phong(uuid) from public, anon, authenticated;
grant execute on function tai_lieu_theo_phong(uuid) to authenticated;

-- Danh sách tài liệu: chỉ đổi cách lọc theo phòng
create or replace function danh_sach_bai(cau text default '', loc_phong uuid default null, loc_loai text default null, trang int default 1, moi_trang int default 10)
returns table(id uuid, ten text, nguoi_viet text, phong_id uuid, phong text, mau text, loai text, pham_vi pham_vi, phong_xem text[], so int, ngay timestamptz, tong bigint)
language sql stable security invoker set search_path = public, pg_temp as $$
  with q as (select khong_dau(cau) q),
  d as (select t.id,t.ten,n.ten nv,g.id phong_id,g.ten ng,g.mau,l.ten lo,t.pham_vi,p.so,p.luc,count(*) over() tong
    from tai_lieu t cross join q join phien_ban p on p.id=t.ban_hieu_luc_id join nguoi_dung n on n.id=t.phu_trach_id left join phong g on g.id=t.phong_id join loai_tai_lieu l on l.ma=t.loai
    where (loc_phong is null or t.id in (select h.tai_lieu_id from tai_lieu_theo_phong(loc_phong) h)) and (loc_loai is null or t.loai=loc_loai)
      and (q='' or position(q in t.ten_kd)>0 or position(q in t.tu_khoa_kd)>0 or position(q in t.mo_ta_kd)>0 or position(q in khong_dau(n.ten))>0)
    order by p.luc desc,t.id limit least(greatest(moi_trang,1),50) offset (greatest(trang,1)-1)*least(greatest(moi_trang,1),50))
  select d.id,d.ten,nv,d.phong_id,ng,d.mau,lo,d.pham_vi,case when d.pham_vi='chung' then '{}'::text[] else phong_duoc_xem(d.id) end,d.so,d.luc,d.tong from d order by d.luc desc,d.id $$;

-- Tìm kiếm: chỉ đổi cách lọc theo phòng
create or replace function tim(cau text, loc_phong uuid default null, loc_loai text default null)
returns table(tai_lieu_id uuid, diem int) language sql stable security invoker set search_path = public, pg_temp as $$
  with q as materialized (select khong_dau(cau) q),   -- tính một lần, không tính lại ở từng tài liệu
  dn as materialized (select khong_dau(tu_chuan) c from tu_dong_nghia, q where length(q)>1 and
           (position(khong_dau(tu_thuong) in q)>0 or (length(q)>=5 and lech(q,khong_dau(tu_thuong))<=1))),
  d as (select t.id, t.ten, t.ten_kd, t.tu_khoa_kd tk, t.mo_ta_kd mt, p.chu_kd nd
        from tai_lieu t join phien_ban p on p.id=t.ban_hieu_luc_id
        where (loc_phong is null or t.id in (select h.tai_lieu_id from tai_lieu_theo_phong(loc_phong) h)) and (loc_loai is null or t.loai=loc_loai)),
  s as (select d.id, d.ten, greatest(
     case when ten_kd = q then 100 when position(q in ten_kd)>0 then 90 end,
     case when length(q)>=5 and lech(q,ten_kd)<=1 then 80 end,
     case when position(q in tk)>0 then 70 end,
     (select max(case when position(c in ten_kd)>0 then 69 when position(c in tk)>0 then 60 end) from dn),
     case when length(q)>=5 and lech(q,tk)<=1 then 55 end,
     case when position(' ' in q)>0 and string_to_array(q,' ') <@ string_to_array(translate(ten_kd||' '||tk||' '||mt,',.;:()','      '),' ') then 50 end,
     case when position(q in mt)>0 then 40 end,
     case when length(q)>=5 and position(q in nd)>0 then 20 end) diem from d, q where length(q)>1)
  select id, diem from s where diem is not null order by diem desc, length(ten), ten limit 50 $$;

-- Số chưa đọc trên thẻ phòng: thông báo quan trọng chưa xác nhận tính ở mọi phòng tài liệu đó hiện ra
create or replace function dem_chua_doc() returns table(phong_id uuid, so bigint) language sql stable security definer set search_path = public, pg_temp as $$
  with no as (select b.tai_lieu_id t from thong_bao b join tai_lieu d on d.id=b.tai_lieu_id and d.ban_hieu_luc_id=b.phien_ban_id
      where b.nguoi_id=toi() and b.muc='can_xac_nhan' and not exists(select 1 from xac_nhan x where x.nguoi_id=toi() and x.phien_ban_id=b.phien_ban_id)),
  c as (select r.phong_id n,r.tai_lieu_id t from doc_truoc r join tai_lieu d on d.id=r.tai_lieu_id where not exists(select 1 from luot_xem l where l.nguoi_id=toi() and l.phien_ban_id=d.ban_hieu_luc_id) or d.id in (select t from no)
    union select h.phong_id,h.tai_lieu_id from tai_lieu_theo_phong() h where h.tai_lieu_id in (select t from no))
  select m.phong_id,count(c.t) from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null left join c on c.n=m.phong_id and nguoi_xem_duoc(toi(),c.t) where m.nguoi_id=toi() group by m.phong_id $$;

-- Tài liệu Giới hạn, Bảo mật cao chọn được phòng Chung làm phòng được xem: mọi người xem được, vẫn ghi lượt tải hay lượt mở như mức đã chọn
drop trigger chan_phong_chung on duoc_xem;
