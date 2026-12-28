-- Đọc nhanh hơn khi có nhiều người và nhiều tài liệu. Không đổi ai xem được gì, không đổi kết quả tìm.

-- Người đang đăng nhập: hàm này được gọi nhiều lần trong mọi câu hỏi. Viết bằng plpgsql thì database giữ lại cách chạy, không phải tính lại ở từng lần gọi. Điều kiện như cũ
create or replace function toi() returns uuid language plpgsql stable security definer set search_path = public, pg_temp as $$
begin return (select n.id from nguoi_dung n join phien_dang_nhap p on p.nguoi_id=n.id
  where n.id=auth.uid() and p.id=(auth.jwt()->>'session_id')::uuid and n.trang_thai='dang_dung'
    and p.dong_luc is null and p.mo_luc > now()-interval '30 days'); end $$;

-- Danh sách phòng và thành viên: trước đây mỗi dòng gọi riêng thay_phong, hơn 200 người thì một trang gọi hàng trăm lần. Nay lập danh sách phòng người đang đăng nhập thấy được một lần cho mỗi câu hỏi.
-- Quy tắc phải luôn giống thay_phong. Phép thử trong kiem-thu/du-lieu/16.mjs so hai hàm với mọi người và mọi phòng.
create function phong_toi_thay() returns setof uuid language sql stable security definer set search_path = public, pg_temp as $$
  with t as materialized (select n.id,n.la_quan_tri or o_nhan_su(n.id) moi_phong from nguoi_dung n where n.id=toi())
  select g.id from t cross join phong g where not g.rieng_tu or t.moi_phong or g.id in (select m.phong_id from thanh_vien m where m.nguoi_id=(select id from t)) $$;
revoke execute on function phong_toi_thay() from public, anon, authenticated;
grant execute on function phong_toi_thay() to authenticated;
alter policy doc on thanh_vien using (phong_id in (select phong_toi_thay()));
alter policy doc on phong using ((select toi()) is not null and (xoa_luc is null or (select la_quan_tri())) and (not rieng_tu or id in (select phong_toi_thay())));

-- Số chưa đọc trên thẻ phòng: kiểm quyền bằng danh sách lập một lần, không kiểm riêng từng tài liệu của mọi phòng
create or replace function dem_chua_doc() returns table(phong_id uuid, so bigint) language sql stable security definer set search_path = public, pg_temp as $$
  with no as (select b.tai_lieu_id t from thong_bao b join tai_lieu d on d.id=b.tai_lieu_id and d.ban_hieu_luc_id=b.phien_ban_id
      where b.nguoi_id=toi() and b.muc='can_xac_nhan' and not exists(select 1 from xac_nhan x where x.nguoi_id=toi() and x.phien_ban_id=b.phien_ban_id)),
  c as (select r.phong_id n,r.tai_lieu_id t from doc_truoc r join tai_lieu d on d.id=r.tai_lieu_id
      where d.id in (select tai_lieu_toi_xem_duoc()) and (not exists(select 1 from luot_xem l where l.nguoi_id=toi() and l.phien_ban_id=d.ban_hieu_luc_id) or d.id in (select t from no))
    union select h.phong_id,h.tai_lieu_id from tai_lieu_theo_phong() h where h.tai_lieu_id in (select t from no))   -- hàm này chỉ trả về tài liệu người gọi xem được
  select m.phong_id,count(c.t) from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null left join c on c.n=m.phong_id where m.nguoi_id=toi() group by m.phong_id $$;

-- Tìm kiếm: các cách khớp xếp từ điểm cao xuống thấp và dừng ở cách khớp đầu tiên, nên không phải so sai chính tả và đọc cả nội dung file của tài liệu đã khớp theo tên. Điểm và thứ tự như bản 010
create or replace function tim(cau text, loc_phong uuid default null, loc_loai text default null)
returns table(tai_lieu_id uuid, diem int) language sql stable security invoker set search_path = public, pg_temp as $$
  with q as materialized (select khong_dau(cau) q),   -- tính một lần, không tính lại ở từng tài liệu
  dn as materialized (select khong_dau(tu_chuan) c from tu_dong_nghia, q where length(q)>1 and
           (position(khong_dau(tu_thuong) in q)>0 or (length(q)>=5 and lech(q,khong_dau(tu_thuong))<=1))),
  d as (select t.id, t.ten, t.ten_kd, t.tu_khoa_kd tk, t.mo_ta_kd mt, p.chu_kd nd
        from tai_lieu t join phien_ban p on p.id=t.ban_hieu_luc_id
        where (loc_phong is null or t.id in (select h.tai_lieu_id from tai_lieu_theo_phong(loc_phong) h)) and (loc_loai is null or t.loai=loc_loai)),
  s as (select d.id, d.ten, coalesce(
     case when ten_kd = q then 100 when position(q in ten_kd)>0 then 90 end,
     case when length(q)>=5 and lech(q,ten_kd)<=1 then 80 end,
     case when position(q in tk)>0 then 70 end,
     (select max(case when position(c in ten_kd)>0 then 69 when position(c in tk)>0 then 60 end) from dn),
     case when length(q)>=5 and tk<>'' and lech(q,tk)<=1 then 55 end,
     case when position(' ' in q)>0 and string_to_array(q,' ') <@ string_to_array(translate(ten_kd||' '||tk||' '||mt,',.;:()','      '),' ') then 50 end,
     case when position(q in mt)>0 then 40 end,
     case when length(q)>=5 and position(q in nd)>0 then 20 end) diem from d, q where length(q)>1)
  select id, diem from s where diem is not null order by diem desc, length(ten), ten limit 50 $$;
