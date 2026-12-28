-- Tìm cả khi các từ không đứng liền nhau: "quy trình xin tạm ứng" ra "Quy trình tạm ứng chi phí đi thực địa".
-- Mọi từ người tìm gõ phải có trong tên, từ khóa hoặc mô tả của cùng một tài liệu. Các cách tính điểm khác giữ như bản 004.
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
     case when position(' ' in q)>0 and string_to_array(q,' ') <@ string_to_array(translate(ten_kd||' '||tk||' '||mt,',.;:()','      '),' ') then 50 end,
     case when position(q in mt)>0 then 40 end,
     case when length(q)>=5 and position(q in nd)>0 then 20 end) diem from d, q where length(q)>1)
  select id, diem from s where diem is not null order by diem desc, length(ten), ten limit 50 $$;
