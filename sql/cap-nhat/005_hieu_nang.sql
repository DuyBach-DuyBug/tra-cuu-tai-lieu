-- Danh sách và tìm kiếm nhanh hơn khi có nhiều tài liệu. Không đổi ai xem được gì.
-- Trước đây mỗi dòng tài liệu gọi riêng một hàm kiểm tra quyền, có 3.000 tài liệu thì mỗi trang gọi hàng nghìn lần. Nay lập danh sách tài liệu người đang đăng nhập xem được một lần cho mỗi câu hỏi.
-- Quy tắc phải luôn giống nguoi_xem_duoc. Phép thử trong kiem-thu/du-lieu/11.mjs so hai hàm với mọi người và mọi tài liệu.
create function tai_lieu_toi_xem_duoc() returns setof uuid language sql stable security definer set search_path = public, pg_temp as $$
  with t as materialized (select n.id,n.la_quan_tri from nguoi_dung n where n.id=toi()),
  p as materialized (select m.phong_id,m.vai_tro from t join thanh_vien m on m.nguoi_id=t.id join phong y on y.id=m.phong_id and y.xoa_luc is null)
  select d.id from t cross join tai_lieu d join phong g on g.id=d.phong_id and g.xoa_luc is null where d.trang_thai='xuat_ban' and
    (d.pham_vi='chung' or d.phu_trach_id=t.id or d.phong_id in (select phong_id from p where vai_tro='truong_phong')
     or d.id in (select x.tai_lieu_id from duoc_xem x join p on p.phong_id=x.phong_id)
     or (not t.la_quan_tri and d.id in (select x.tai_lieu_id from duoc_xem x where x.nguoi_id=(select id from t)))) $$;
revoke execute on function tai_lieu_toi_xem_duoc() from public, anon, authenticated;
grant execute on function tai_lieu_toi_xem_duoc() to authenticated;
alter policy doc on tai_lieu using ((select toi()) is not null and trang_thai='xuat_ban' and id in (select tai_lieu_toi_xem_duoc()));

-- Trang Việc của tôi: chọn các tài liệu đang chờ giao trước rồi mới kiểm tra quyền. Trước đây kiểm tra quyền ở mọi tài liệu trong tổ chức
create or replace function bai_cho_giao() returns table(id uuid, ten text, phong_id uuid, nguoi_cu text) language sql stable security definer set search_path = public, pg_temp as $$
  with c as materialized (select * from tai_lieu where cho_giao_lai_tu is not null and trang_thai='xuat_ban')
  select d.id,case when nguoi_xem_duoc(toi(),d.id) then d.ten else null end,d.phong_id,n.ten from c d join phong g on g.id=d.phong_id and g.xoa_luc is null join nguoi_dung n on n.id=d.cho_giao_lai_tu
  where toi() is not null and quan_ly_phong(d.phong_id) order by d.ten $$;
