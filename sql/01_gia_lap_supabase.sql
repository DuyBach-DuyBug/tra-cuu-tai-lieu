-- Chỉ dùng khi database không phải Supabase: tạo các vai trò và hàm mà Supabase có sẵn. App tự bỏ qua file này khi đã có schema auth
do $$ declare r text; begin
  foreach r in array array['authenticated','anon','service_role'] loop
    if not exists(select 1 from pg_roles where rolname=r) then execute format('create role %I nologin',r); end if; end loop;
  alter role service_role bypassrls; end $$;
create schema auth;
create schema if not exists extensions;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
grant usage on schema auth, extensions, public to authenticated, anon, service_role;
