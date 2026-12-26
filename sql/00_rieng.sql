-- Phần chỉ máy chủ của app dùng: mật khẩu đã băm, file, khóa ký phiên. Người dùng và API công khai không đọc được
create schema rieng;
create table rieng.tai_khoan(id uuid primary key, mat_khau text);   -- mật khẩu đã băm bằng scrypt, trống nghĩa là chưa đăng nhập được
create table rieng.tep(ten text primary key, loai text not null check (loai in ('pdf','docx','xlsx')), noi_dung bytea not null,
  nguoi uuid references rieng.tai_khoan(id) on delete set null, cho boolean not null default true, luc timestamptz not null default now());   -- cho=true: vừa gửi lên, quá một ngày không dùng thì xóa
create table rieng.tep_phan(ma uuid, phan int, nguoi uuid not null, noi_dung bytea not null, luc timestamptz not null default now(), primary key(ma,phan));   -- file lớn gửi thành nhiều phần
create table rieng.khoa(ten text primary key, gia_tri text not null);
revoke all on schema rieng from public;
revoke all on all tables in schema rieng from public, anon, authenticated;
grant usage on schema rieng to service_role;
grant all on all tables in schema rieng to service_role;
