-- Lưu thay đổi mà chưa xuất bản thì nhớ cả việc đã tắt Gửi thông báo, để lần sau xuất bản không gửi nhầm. Chủ dự án duyệt mục R04 ngày 28/12/2026.
alter table sua_doi add column im_lang boolean not null default false;
create function dat_im_lang(tl uuid, im boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin perform quyen_sua(tl); update sua_doi set im_lang=im where tai_lieu_id=tl; end $$;
revoke execute on function dat_im_lang(uuid,boolean) from public, anon;
grant execute on function dat_im_lang(uuid,boolean) to authenticated;
