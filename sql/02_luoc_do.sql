-- Lược đồ cơ sở dữ liệu: app tra cứu tài liệu nội bộ, theo SRS.
-- Nguyên tắc: ĐỌC đi qua chính sách từng dòng (RLS), GHI chỉ đi qua các hàm bên dưới.
create extension if not exists unaccent with schema extensions;
create extension if not exists fuzzystrmatch with schema extensions;

-- chung: mọi thành viên. gioi_han: chỉ phòng hoặc người được chọn. bao_mat: như gioi_han, chỉ PDF, có dấu chìm, không tải, có nhật ký mở
create type pham_vi as enum ('chung','gioi_han','bao_mat');
create type vai_tro as enum ('thanh_vien','truong_phong');
create type trang_thai_tk as enum ('cho_xac_nhan','dang_dung','da_xoa');
create type muc_bao as enum ('de_biet','can_xac_nhan');

-- Chuẩn hóa để tìm: gộp dấu kiểu iPhone (NFD), bỏ dấu, chữ thường
create function khong_dau(t text) returns text language sql immutable parallel safe
  set search_path = extensions, public, pg_temp as
$$ select trim(regexp_replace(lower(unaccent('unaccent'::regdictionary, normalize(coalesce(t,''), NFC))),'\s+',' ','g')) $$;

create table nguoi_dung(
  id uuid primary key references rieng.tai_khoan(id),
  ten text not null check (length(ten) between 1 and 100), ten_dang_nhap text not null unique check (length(ten_dang_nhap) between 1 and 50),
  trang_thai trang_thai_tk not null default 'cho_xac_nhan',
  han_mk_tam timestamptz, la_quan_tri boolean not null default false, la_mau boolean not null default false,
  ngon_ngu text not null default 'vi' check (ngon_ngu in ('vi','en')),   -- ngôn ngữ của giao diện, mặc định tiếng Việt. Không dịch nội dung người dùng viết
  nguoi_them uuid references nguoi_dung(id), them_luc timestamptz not null default now(), nguoi_xoa uuid references nguoi_dung(id), xoa_luc timestamptz);
-- Thông tin cá nhân nằm bảng riêng vì họ tên thì ai cũng thấy, còn các mục này chỉ người đó, Phòng Nhân sự và quản trị viên thấy
create table thong_tin_ca_nhan(nguoi_id uuid primary key references nguoi_dung(id) on delete cascade,
  gioi_tinh text check (gioi_tinh in ('nu','nam','khac','khong_neu')), ngay_sinh date check (ngay_sinh between '1900-01-01' and '2100-01-01'),
  so_dien_thoai text check (length(so_dien_thoai)<=20), email text check (length(email)<=200), dia_chi text check (length(dia_chi)<=300), sua_luc timestamptz not null default now());
create table phien_dang_nhap(
  id uuid primary key, nguoi_id uuid not null references nguoi_dung(id) on delete cascade,
  mo_luc timestamptz not null default now(),  -- hết hạn sau 30 ngày
  dong_luc timestamptz);  -- phiên đã đóng được giữ lại để không ai mở lại bằng mã cũ
create table phong(id uuid primary key default gen_random_uuid(), ten text not null check (length(ten) between 1 and 100),
  loai text not null check (loai in ('phong_ban','du_an')), gioi_thieu text not null default '',
  mau text not null default 'xam' check (mau in ('xanh_la','xanh_troi','tim','cam','hong','ngoc','cham','reu','dat','xam')),
  -- Riêng tư: chỉ người trong phòng và Phòng Nhân sự tìm thấy phòng và đăng tài liệu vào phòng. Tài liệu mức Chung vẫn ai cũng xem được, chỉ ẩn tên phòng với người ngoài. Quản trị viên thấy phòng để quản lý
  rieng_tu boolean not null default false,
  xoa_luc timestamptz,                    -- có giá trị là phòng đã xóa: phòng và tài liệu của phòng bị ẩn, dữ liệu vẫn giữ để khôi phục
  la_nhan_su boolean not null default false,  -- Phòng Nhân sự: người trong phòng này thêm, sửa, đề nghị xóa được thành viên và phòng
  nguoi_them uuid references nguoi_dung(id), them_luc timestamptz not null default now(), nguoi_xoa uuid references nguoi_dung(id));  -- mức Chung là mọi thành viên, không phải một phòng nên không có trong bảng này
create unique index ten_phong_khong_trung on phong(lower(ten)) where xoa_luc is null;
create table thanh_vien(phong_id uuid references phong(id), nguoi_id uuid references nguoi_dung(id),
  vai_tro vai_tro not null default 'thanh_vien', vao_luc timestamptz not null default now(), primary key(phong_id,nguoi_id));

-- Loại tài liệu thêm được khi đăng. ma không đổi khi đổi tên. ten_kd chặn hai loại chỉ khác dấu hoặc chữ hoa
create table loai_tai_lieu(
  ma text primary key default gen_random_uuid()::text, ten text not null check (length(ten) between 1 and 50),
  ten_kd text generated always as (khong_dau(ten)) stored unique, nguoi_tao uuid references nguoi_dung(id), luc timestamptz not null default now());
insert into loai_tai_lieu(ma,ten) values('quy_trinh','Quy trình'),('chinh_sach','Chính sách'),('bieu_mau','Biểu mẫu'),('huong_dan','Hướng dẫn');
create table tai_lieu(
  id uuid primary key default gen_random_uuid(),
  ten text not null check (length(ten) between 1 and 200), loai text not null references loai_tai_lieu(ma),
  mo_ta text not null default '' check (length(mo_ta)<=500), tu_khoa text not null default '' check (length(tu_khoa)<=500),
  phong_id uuid not null references phong(id), pham_vi pham_vi not null,   -- không có mặc định: người đăng phải tự chọn
  phu_trach_id uuid not null references nguoi_dung(id),
  cho_giao_lai_tu uuid references nguoi_dung(id),  -- người phụ trách cũ đã khóa hoặc rời phòng, trưởng phòng cần chọn người mới
  ban_hieu_luc_id uuid not null,
  -- Tài liệu đã xóa ở trạng thái chưa xuất bản: chỉ người viết thấy, không ai mở được cho tới khi đăng lại
  trang_thai text not null default 'xuat_ban' check (trang_thai in ('xuat_ban','chua_xuat_ban')),
  nguoi_xoa uuid references nguoi_dung(id), xoa_luc timestamptz, ly_do_xoa text not null default '' check (length(ly_do_xoa)<=300),
  xin_dang_lai_luc timestamptz,  -- người viết đã đề nghị đăng lại, đang chờ người đã xóa xác nhận
  check ((trang_thai='xuat_ban')=(nguoi_xoa is null)),
  ten_kd text generated always as (khong_dau(ten)) stored, mo_ta_kd text generated always as (khong_dau(mo_ta)) stored,
  tu_khoa_kd text generated always as (khong_dau(tu_khoa)) stored);                                         -- luôn có đúng một bản hiệu lực
create table phien_ban(
  id uuid primary key default gen_random_uuid(),
  tai_lieu_id uuid not null references tai_lieu(id) deferrable initially deferred,
  so int not null, duong_dan_file text not null, loai_file text not null check (loai_file in ('pdf','docx','xlsx')),
  noi_dung_soan text check (length(noi_dung_soan)<=3000000),  -- chữ gốc của tài liệu viết ngay trong app, để lần sau sửa tiếp
  chu_trong_file text not null default '', chu_kd text generated always as (khong_dau(chu_trong_file)) stored, doi_gi text not null check (length(doi_gi)<=300),
  nguoi_dang uuid not null references nguoi_dung(id), luc timestamptz not null default now(),
  unique(tai_lieu_id,so), unique(tai_lieu_id,id));
alter table tai_lieu add constraint ban_hieu_luc_cua_chinh_no
  foreign key (id,ban_hieu_luc_id) references phien_ban(tai_lieu_id,id) deferrable initially deferred;

-- Bản nháp của form đăng tài liệu: chỉ người viết thấy. Chưa phải tài liệu nên không tìm thấy, không có phiên bản, không báo cho ai
create table ban_nhap(
  id uuid primary key default gen_random_uuid(), nguoi_id uuid not null references nguoi_dung(id),
  ten text not null default '' check (length(ten)<=200), loai text references loai_tai_lieu(ma) on delete set null, mo_ta text not null default '' check (length(mo_ta)<=500),
  tu_khoa text not null default '' check (length(tu_khoa)<=500), phong_id uuid references phong(id), pham_vi pham_vi,
  phong_xem uuid[] not null default '{}', nguoi_xem uuid[] not null default '{}',   -- lựa chọn tạm, kiểm lại khi đăng
  noi_dung_soan text check (length(noi_dung_soan)<=3000000), duong_dan_file text, loai_file text check (loai_file in ('pdf','docx','xlsx')),
  luc timestamptz not null default now());
create index on ban_nhap(nguoi_id);

-- Thay đổi đã lưu nhưng chưa xuất bản của một tài liệu đang dùng. Có dòng ở đây nghĩa là tài liệu "Có thay đổi chưa xuất bản".
-- Mỗi tài liệu tối đa một dòng, người viết và trưởng phòng sửa chung. Mọi người vẫn đọc bản đang dùng, chưa ai được báo
create table sua_doi(tai_lieu_id uuid primary key references tai_lieu(id), nguoi_id uuid not null references nguoi_dung(id),
  dua_tren_ban uuid not null references phien_ban(id), lan int not null default 1,   -- lan tăng mỗi lần lưu, để hai người không ghi đè nhau
  ten text not null check (length(ten)<=200), loai text not null references loai_tai_lieu(ma), mo_ta text not null default '' check (length(mo_ta)<=500),
  tu_khoa text not null default '' check (length(tu_khoa)<=500), phong_id uuid not null references phong(id), pham_vi pham_vi not null,
  phong_xem uuid[] not null default '{}', nguoi_xem uuid[] not null default '{}',
  doi_noi_dung boolean not null,   -- true thì xuất bản sẽ có phiên bản mới, false thì chỉ sửa thông tin của tài liệu
  noi_dung_soan text check (length(noi_dung_soan)<=3000000), duong_dan_file text, loai_file text check (loai_file in ('pdf','docx','xlsx')), chu_trong_file text not null default '',
  doi_gi text not null default '' check (length(doi_gi)<=300), luc timestamptz not null default now());
create table duoc_xem(tai_lieu_id uuid not null references tai_lieu(id), phong_id uuid references phong(id),
  nguoi_id uuid references nguoi_dung(id), check (num_nonnulls(phong_id,nguoi_id)=1), unique nulls not distinct (tai_lieu_id,phong_id,nguoi_id));
create table danh_sach_nhan(tai_lieu_id uuid not null references tai_lieu(id), phong_id uuid references phong(id),
  nguoi_id uuid references nguoi_dung(id), muc muc_bao not null, check (num_nonnulls(phong_id,nguoi_id)=1));
-- Mỗi lần mở tài liệu Bảo mật cao là một phiên xem 15 phút. Còn hạn và chưa đóng nghĩa là đang xem
create table phien_xem(ma_truy_vet text primary key, nguoi_id uuid not null references nguoi_dung(id),
  tai_lieu_id uuid not null references tai_lieu(id), phien_ban_id uuid not null references phien_ban(id),
  mo_luc timestamptz not null default now(), het_luc timestamptz not null default now()+interval '15 minutes', dong_luc timestamptz);
-- Nhân sự xóa phòng: cần trưởng phòng bị xóa và trưởng phòng nhân sự, hai người khác nhau. Quản trị viên xóa thì không cần ai đồng ý nên không có đề nghị
create table de_nghi_xoa_phong(id uuid primary key default gen_random_uuid(), phong_id uuid not null references phong(id),
  nguoi_de_nghi uuid not null references nguoi_dung(id), ly_do text not null check (length(ly_do) between 1 and 300), luc timestamptz not null default now(),
  nhan_su_dong_y uuid references nguoi_dung(id), truong_phong_dong_y uuid references nguoi_dung(id),
  trang_thai text not null default 'cho' check (trang_thai in ('cho','da_xoa','tu_choi','da_huy')), nguoi_ket_thuc uuid references nguoi_dung(id), ket_thuc_luc timestamptz,
  check (nhan_su_dong_y<>truong_phong_dong_y));
-- Thành viên nhân sự chọn trưởng phòng thì chỉ là đề nghị, trưởng phòng nhân sự duyệt. Trong lúc chờ người đó là thành viên
create table de_nghi_truong_phong(id uuid primary key default gen_random_uuid(), nguoi_duoc_dat uuid not null references nguoi_dung(id), phong_id uuid not null references phong(id),
  thay_truong_cu boolean not null default false,   -- true: chọn ở trang Sửa phòng, duyệt xong thì trưởng phòng cũ về thành viên
  nguoi_de_nghi uuid not null references nguoi_dung(id), luc timestamptz not null default now(),
  trang_thai text not null default 'cho' check (trang_thai in ('cho','da_duyet','tu_choi','da_huy')), nguoi_ket_thuc uuid references nguoi_dung(id), ket_thuc_luc timestamptz);
create unique index mot_de_nghi_truong_phong on de_nghi_truong_phong(nguoi_duoc_dat,phong_id) where trang_thai='cho';
-- Nhân sự xóa thành viên thì cần trưởng phòng của người đó xác nhận
create table de_nghi_xoa_thanh_vien(id uuid primary key default gen_random_uuid(), nguoi_bi_xoa uuid not null references nguoi_dung(id),
  nguoi_de_nghi uuid not null references nguoi_dung(id), ly_do text not null check (length(ly_do) between 1 and 300), luc timestamptz not null default now(),
  trang_thai text not null default 'cho' check (trang_thai in ('cho','da_xoa','tu_choi','da_huy')), nguoi_ket_thuc uuid references nguoi_dung(id), ket_thuc_luc timestamptz);
create unique index mot_de_nghi_xoa_nguoi on de_nghi_xoa_thanh_vien(nguoi_bi_xoa) where trang_thai='cho';
create unique index mot_de_nghi_dang_cho on de_nghi_xoa_phong(phong_id) where trang_thai='cho';
create table thong_bao(id uuid primary key default gen_random_uuid(), nguoi_id uuid not null references nguoi_dung(id),
  loai text not null, tai_lieu_id uuid references tai_lieu(id), phien_ban_id uuid references phien_ban(id),
  phong_id uuid references phong(id), ma_xem text references phien_xem(ma_truy_vet), muc muc_bao not null default 'de_biet', noi_dung text not null default '',
  cau jsonb,   -- câu do app viết: mã câu và các tên trong câu, hiện bằng cau_chu theo ngôn ngữ người đọc. noi_dung chỉ giữ chữ người dùng gõ
  luc timestamptz not null default now(), da_xem boolean not null default false, nhac_luc timestamptz);
create table xac_nhan(nguoi_id uuid references nguoi_dung(id), phien_ban_id uuid references phien_ban(id),
  luc timestamptz not null default now(), primary key(nguoi_id,phien_ban_id));
create table luot_xem(nguoi_id uuid references nguoi_dung(id), phien_ban_id uuid references phien_ban(id), tai_lieu_id uuid not null references tai_lieu(id),
  luc timestamptz not null default now(), primary key(nguoi_id,phien_ban_id));
create table ho_so_sai(nguoi_id uuid primary key references nguoi_dung(id), noi_dung text not null, luc timestamptz not null default now());
create table doc_truoc(phong_id uuid references phong(id), tai_lieu_id uuid references tai_lieu(id), thu_tu int not null,
  primary key(phong_id,tai_lieu_id));
create table bao_sai(id uuid primary key default gen_random_uuid(), tai_lieu_id uuid references tai_lieu(id),
  phong_id uuid not null references phong(id), nguoi_bao uuid not null references nguoi_dung(id), noi_dung text not null,
  luc timestamptz not null default now(), da_xu_ly boolean not null default false);
create table nhat_ky(id bigint generated always as identity primary key, nguoi_id uuid, viec text not null,
  tai_lieu_id uuid, phien_ban_id uuid, phong_id uuid, chi_tiet jsonb not null default '{}', ma_truy_vet text,
  luc timestamptz not null default now());
create table tu_khong_co(tu text primary key, hien text not null default '', so_lan int not null default 1, lan_cuoi timestamptz not null default now());
create table tu_dong_nghia(tu_thuong text primary key, tu_chuan text not null);

-- ===== Cổng quyền: mọi chính sách đều đi qua ba hàm này =====
-- Trả về người đang gọi, hoặc NULL nếu phiên hết hạn, tài khoản khóa hay chưa xác nhận.
create function toi() returns uuid language sql stable security definer set search_path = public, pg_temp as $$
  select n.id from nguoi_dung n join phien_dang_nhap p on p.nguoi_id=n.id
  where n.id=auth.uid() and p.id=(auth.jwt()->>'session_id')::uuid and n.trang_thai='dang_dung'
    and p.dong_luc is null and p.mo_luc > now()-interval '30 days' $$;
create function vai_tro_cua_toi(n uuid) returns vai_tro language sql stable security definer set search_path = public, pg_temp as
$$ select m.vai_tro from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null where m.phong_id=n and m.nguoi_id=toi() $$;
create function trong_phong(u uuid, n uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$ select exists(select 1 from thanh_vien m where m.phong_id=n and m.nguoi_id=u) $$;
create function o_nhan_su(u uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from thanh_vien m join phong g on g.id=m.phong_id where m.nguoi_id=u and g.la_nhan_su) $$;
create function phong_con(n uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$ select exists(select 1 from phong where id=n and xoa_luc is null) $$;
-- Tôi có thấy phòng này không
create function thay_phong(n uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select toi() is not null and exists(select 1 from phong g where g.id=n and (not g.rieng_tu or trong_phong(toi(),n) or o_nhan_su(toi()) or (select la_quan_tri from nguoi_dung where id=toi()))) $$;
-- Ai đăng tài liệu được vào phòng. Công khai: mọi thành viên. Riêng tư: người trong phòng và Phòng Nhân sự. Quản trị viên chỉ đăng vào phòng mình thuộc về
-- Danh sách phòng được xem cũng chỉ chọn được các phòng này
create function dang_duoc(u uuid, n uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select u is not null and exists(select 1 from phong g where g.id=n and g.xoa_luc is null and (trong_phong(u,n) or o_nhan_su(u) or (not g.rieng_tu and exists(select 1 from nguoi_dung x where x.id=u and not x.la_quan_tri)))) $$;
-- Phòng riêng tư không đổi ai xem được tài liệu, chỉ đổi ai thấy tên phòng
-- Ai xem được: tài liệu Chung thì mọi người. Còn lại chỉ người đăng (phụ trách), trưởng phòng chứa tài liệu, phòng và người được chọn.
-- Quản trị viên không xem được nhờ chọn riêng, chỉ khi là thành viên của một phòng được xem
create function nguoi_xem_duoc(u uuid, t uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from tai_lieu d join nguoi_dung n on n.id=u and n.trang_thai='dang_dung' join phong g on g.id=d.phong_id and g.xoa_luc is null where d.id=t and d.trang_thai='xuat_ban' and
    (d.pham_vi='chung' or d.phu_trach_id=u
     or exists(select 1 from thanh_vien m where m.phong_id=d.phong_id and m.nguoi_id=u and m.vai_tro='truong_phong')
     or exists(select 1 from duoc_xem x where x.tai_lieu_id=d.id and ((x.nguoi_id=u and not n.la_quan_tri)
        or exists(select 1 from thanh_vien m join phong y on y.id=m.phong_id and y.xoa_luc is null where m.phong_id=x.phong_id and m.nguoi_id=u))))) $$;
-- Dùng trong chính sách đọc. Người dùng chỉ hỏi được cho chính mình, không hỏi hộ người khác
create function xem_duoc(t uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$ select toi() is not null and nguoi_xem_duoc(toi(),t) $$;
-- Ai sửa được: người phụ trách, trưởng phòng của phòng chứa tài liệu, và quản trị viên với tài liệu mức Chung. Luôn phải xem được tài liệu đó
create function sua_duoc(t uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select toi() is not null and nguoi_xem_duoc(toi(),t) and exists(select 1 from tai_lieu d where d.id=t and
    (d.phu_trach_id=toi() or coalesce(vai_tro_cua_toi(d.phong_id)='truong_phong',false)
     or (d.pham_vi='chung' and exists(select 1 from nguoi_dung n where n.id=toi() and n.la_quan_tri)))) $$;
-- Ai đổi được người xem: người phụ trách và trưởng phòng
create function quyet_nguoi_xem(t uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select toi() is not null and exists(select 1 from tai_lieu d where d.id=t and (d.phu_trach_id=toi() or coalesce(vai_tro_cua_toi(d.phong_id)='truong_phong',false))) $$;
create function la_quan_tri() returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select coalesce((select la_quan_tri from nguoi_dung where id=toi()),false) $$;

create function la_nhan_su() returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select exists(select 1 from thanh_vien m join phong g on g.id=m.phong_id where m.nguoi_id=toi() and g.la_nhan_su) $$;
create function quan_ly_thanh_vien() returns boolean language sql stable security definer set search_path = public, pg_temp as $$ select la_quan_tri() or la_nhan_su() $$;
-- Trưởng phòng nhân sự: trưởng phòng của Phòng Nhân sự
create function truong_nhan_su(u uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from thanh_vien m join phong g on g.id=m.phong_id join nguoi_dung n on n.id=m.nguoi_id where m.nguoi_id=u and g.la_nhan_su and m.vai_tro='truong_phong' and n.trang_thai='dang_dung') $$;
-- Nhân sự không đụng được tài khoản của mình và của quản trị viên. Người trong Phòng Nhân sự thì chỉ trưởng phòng nhân sự sửa được
create function sua_duoc_nguoi(u uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select la_quan_tri() or (la_nhan_su() and u<>toi() and not exists(select 1 from nguoi_dung n where n.id=u and n.la_quan_tri)
    and (truong_nhan_su(toi()) or not o_nhan_su(u))) $$;
create function duyet_nhan_su() returns boolean language sql stable security definer set search_path = public, pg_temp as $$ select toi() is not null and (la_quan_tri() or truong_nhan_su(toi())) $$;
-- Quản lý một phòng: trưởng phòng của phòng đó, hoặc quản trị viên
create function quan_ly_phong(n uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$ select coalesce(vai_tro_cua_toi(n)='truong_phong',false) or la_quan_tri() $$;
-- Có phải trưởng phòng của một phòng mà người u thuộc về không
create function truong_phong_cua(q uuid, u uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select q<>u and exists(select 1 from thanh_vien a join thanh_vien b on b.phong_id=a.phong_id and b.nguoi_id=q and b.vai_tro='truong_phong' join phong g on g.id=a.phong_id and g.xoa_luc is null
    join nguoi_dung n on n.id=q and n.trang_thai='dang_dung' where a.nguoi_id=u) $$;
-- Ai xóa được tài liệu: người viết (người phụ trách), trưởng phòng. Tài liệu mức Chung thì thêm Nhân sự và quản trị viên
create function xoa_bai_duoc(t uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select toi() is not null and nguoi_xem_duoc(toi(),t) and exists(select 1 from tai_lieu d where d.id=t and
    (d.phu_trach_id=toi() or coalesce(vai_tro_cua_toi(d.phong_id)='truong_phong',false) or (d.pham_vi='chung' and quan_ly_thanh_vien()))) $$;

do $$ declare t text; begin
  foreach t in array array['nguoi_dung','phien_dang_nhap','phong','thanh_vien','tai_lieu','phien_ban','duoc_xem','danh_sach_nhan','thong_bao',
    'xac_nhan','doc_truoc','bao_sai','nhat_ky','tu_khong_co','tu_dong_nghia','luot_xem','ho_so_sai','phien_xem','de_nghi_xoa_phong','de_nghi_xoa_thanh_vien','de_nghi_truong_phong','thong_tin_ca_nhan','sua_doi','ban_nhap','loai_tai_lieu'] loop
    execute format('alter table %I enable row level security; revoke all on %I from anon, authenticated; grant select on %I to authenticated',t,t,t);
  end loop; end $$;

-- Phòng đã xóa chỉ quản trị viên thấy, để khôi phục
create policy doc on phong           for select to authenticated using ((select toi()) is not null and (xoa_luc is null or (select la_quan_tri())) and (not rieng_tu or thay_phong(id)));
create policy doc on nguoi_dung     for select to authenticated using ((select toi()) is not null);
create policy doc on thanh_vien     for select to authenticated using (thay_phong(phong_id));
create policy doc on tai_lieu       for select to authenticated using ((select toi()) is not null and trang_thai='xuat_ban' and
   ((pham_vi='chung' and phong_con(phong_id)) or xem_duoc(id)));
-- Bản đang hiệu lực: ai xem được tài liệu thì xem được. Bản cũ: chỉ người sửa được tài liệu.
create policy doc on phien_ban      for select to authenticated using (exists(select 1 from tai_lieu d where d.id=tai_lieu_id
   and (d.ban_hieu_luc_id=phien_ban.id or sua_duoc(d.id))));
create policy doc on loai_tai_lieu  for select to authenticated using ((select toi()) is not null);
create policy doc on sua_doi        for select to authenticated using (sua_duoc(tai_lieu_id));
create policy doc on thong_tin_ca_nhan for select to authenticated using (nguoi_id=(select toi()) or (select quan_ly_thanh_vien()));
create policy doc on de_nghi_truong_phong for select to authenticated using (quan_ly_thanh_vien() or vai_tro_cua_toi(phong_id)='truong_phong');
create policy doc on ban_nhap       for select to authenticated using (nguoi_id=(select toi()));
create policy doc on danh_sach_nhan for select to authenticated using (sua_duoc(tai_lieu_id));
create policy doc on duoc_xem       for select to authenticated using (sua_duoc(tai_lieu_id));
create policy doc on thong_bao      for select to authenticated using (nguoi_id=(select toi()) and
   (tai_lieu_id is null or loai='het_hieu_luc' or exists(select 1 from tai_lieu d where d.id=tai_lieu_id)));
create policy doc on phien_xem      for select to authenticated using (nguoi_id=(select toi()) or quyet_nguoi_xem(tai_lieu_id));
create policy doc on de_nghi_xoa_phong for select to authenticated using (quan_ly_thanh_vien() or vai_tro_cua_toi(phong_id)='truong_phong');
create policy doc on de_nghi_xoa_thanh_vien for select to authenticated using (quan_ly_thanh_vien() or truong_phong_cua((select toi()),nguoi_bi_xoa));
create policy doc on xac_nhan       for select to authenticated using (nguoi_id=(select toi()) or exists(
   select 1 from phien_ban p join tai_lieu d on d.id=p.tai_lieu_id where p.id=phien_ban_id and sua_duoc(d.id)));
create policy doc on luot_xem       for select to authenticated using (nguoi_id=(select toi()));
create policy doc on ho_so_sai      for select to authenticated using (sua_duoc_nguoi(nguoi_id));
create policy doc on doc_truoc      for select to authenticated using (thay_phong(phong_id) and exists(select 1 from tai_lieu d where d.id=tai_lieu_id));
create policy doc on bao_sai        for select to authenticated using (vai_tro_cua_toi(phong_id)='truong_phong'
   or exists(select 1 from tai_lieu d where d.id=tai_lieu_id and d.phu_trach_id=(select toi())));
-- Nhật ký tài liệu: người phụ trách và trưởng phòng. Nhật ký thay đổi quyền: chỉ Nhân sự và quản trị viên. Nhật ký loại tài liệu: quản trị viên
create policy doc on nhat_ky        for select to authenticated using ((viec like 'tai_lieu.%' and vai_tro_cua_toi(phong_id)='truong_phong')
   or (quan_ly_thanh_vien() and viec like 'quyen.%' and tai_lieu_id is null) or (viec like 'loai.%' and la_quan_tri())
   or exists(select 1 from tai_lieu d where d.id=tai_lieu_id and d.phu_trach_id=(select toi())));
create policy doc on tu_khong_co    for select to authenticated using (exists(select 1 from thanh_vien m where m.nguoi_id=(select toi()) and m.vai_tro='truong_phong'));
create policy doc on tu_dong_nghia  for select to authenticated using ((select toi()) is not null);

-- ===== Tìm kiếm: chạy bằng quyền người gọi, nên chính sách ở trên tự lọc trước =====
-- Số lỗi gõ nhỏ nhất giữa cụm q và một đoạn liên tiếp trong t (đoạn hơn kém q một từ, để bắt cả lỗi thiếu dấu cách)
create function lech(q text, t text) returns int language sql immutable set search_path = extensions, public, pg_temp as $$
  with w as (select string_to_array(t,' ') a, cardinality(string_to_array(q,' ')) n)
  select coalesce(min(levenshtein_less_equal(left(q,200), left(array_to_string(a[i:i+k-1],' '),200), 2)),99)
  from w, generate_series(greatest(n-1,1),n+1) k, generate_series(1,greatest(cardinality(a)-k+1,1)) i $$;
create function tim(cau text, loc_phong uuid default null, loc_loai text default null)
returns table(tai_lieu_id uuid, diem int) language sql stable security invoker set search_path = public, pg_temp as $$
  with q as (select khong_dau(cau) q),
  dn as (select khong_dau(tu_chuan) c from tu_dong_nghia, q where length(q)>1 and
           (q like '%'||khong_dau(tu_thuong)||'%' or (length(q)>=5 and lech(q,khong_dau(tu_thuong))<=1))),
  d as (select t.id, t.ten, t.ten_kd, t.tu_khoa_kd tk, t.mo_ta_kd mt, p.chu_kd nd
        from tai_lieu t join phien_ban p on p.id=t.ban_hieu_luc_id
        where (loc_phong is null or t.phong_id=loc_phong) and (loc_loai is null or t.loai=loc_loai)),
  s as (select d.id, d.ten, greatest(
     case when ten_kd = q then 100 when ten_kd like '%'||q||'%' then 90 end,
     case when length(q)>=5 and lech(q,ten_kd)<=1 then 80 end,
     case when tk like '%'||q||'%' then 70 end,
     (select max(case when ten_kd like '%'||c||'%' then 69 when tk like '%'||c||'%' then 60 end) from dn),
     case when length(q)>=5 and lech(q,tk)<=1 then 55 end,
     case when mt like '%'||q||'%' then 40 end,
     case when length(q)>=5 and nd like '%'||q||'%' then 20 end) diem from d, q where length(q)>1)
  select id, diem from s where diem is not null order by diem desc, length(ten), ten limit 50 $$;

-- Từ chuẩn đã dùng thay cho từ người tìm gõ, để màn hình nói rõ "tính cả ..."
create function dong_nghia(cau text) returns text[] language sql stable security invoker set search_path = public, pg_temp as $$
  select coalesce(array_agg(distinct tu_chuan),'{}') from tu_dong_nghia, (select khong_dau(cau) q) x where length(q)>1 and q not like '%'||khong_dau(tu_chuan)||'%'
    and (q like '%'||khong_dau(tu_thuong)||'%' or (length(q)>=5 and lech(q,khong_dau(tu_thuong))<=1)) $$;

-- ===== Ghi: mỗi việc một hàm, hàm tự kiểm tra vai trò =====
create function thay_ban(tl uuid, ban_dang_thay uuid, duong_dan text, kieu text, chu text, cau_doi text, bao boolean default true, soan text default null)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; m uuid := gen_random_uuid(); k record; begin
  select * into d from tai_lieu where id=tl for update;                       -- khóa dòng: hai người cùng thay thì xếp hàng
  if d.id is null or not nguoi_xem_duoc(toi(),tl) then raise exception 'KHONG_TIM_THAY'; end if;
  if not sua_duoc(tl) then raise exception 'KHONG_CO_QUYEN'; end if;
  if d.ban_hieu_luc_id<>ban_dang_thay then
    select n.ten,p.luc into k from phien_ban p join nguoi_dung n on n.id=p.nguoi_dang where p.id=d.ban_hieu_luc_id;
    raise exception 'DA_CO_BAN_MOI' using detail=k.ten||' đã thay lúc '||to_char(k.luc at time zone 'Asia/Ho_Chi_Minh','HH24:MI, DD/MM/YYYY'); end if;
  if d.pham_vi='bao_mat' and kieu<>'pdf' then raise exception 'BAO_MAT_CHI_NHAN_PDF'; end if;
  if trim(cau_doi)='' then raise exception 'THIEU_CAU_DOI_GI'; end if;
  perform kiem_phong(tl,d.phong_id);
  insert into phien_ban(id,tai_lieu_id,so,duong_dan_file,loai_file,chu_trong_file,doi_gi,nguoi_dang,noi_dung_soan)
    select m,tl,max(so)+1,duong_dan,kieu,chu,cau_doi,toi(),soan from phien_ban where tai_lieu_id=tl;
  update tai_lieu set ban_hieu_luc_id=m where id=tl;
  -- Ai còn nợ xác nhận bản trước thì chuyển sang nợ bản mới, kể cả khi lần này không gửi thông báo
  if not bao then insert into thong_bao(nguoi_id,loai,tai_lieu_id,phien_ban_id,muc,noi_dung)
    select b.nguoi_id,'ban_moi',tl,m,'can_xac_nhan',cau_doi from thong_bao b where b.phien_ban_id=d.ban_hieu_luc_id and b.muc='can_xac_nhan' and nguoi_xem_duoc(b.nguoi_id,tl)
    and not exists(select 1 from xac_nhan x where x.nguoi_id=b.nguoi_id and x.phien_ban_id=b.phien_ban_id); end if;
  if bao then
    insert into thong_bao(nguoi_id,loai,tai_lieu_id,phien_ban_id,muc,noi_dung)
    select u,'ban_moi',tl,m,max(muc),cau_doi from (                            -- ở cả hai danh sách thì lấy mức cao hơn
      select coalesce(v.nguoi_id,s.nguoi_id) u, s.muc from danh_sach_nhan s left join (thanh_vien v join phong g on g.id=v.phong_id and g.xoa_luc is null) on v.phong_id=s.phong_id where s.tai_lieu_id=tl) x
    where u is not null and nguoi_xem_duoc(u,tl) group by u;
  end if;
  insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phien_ban_id,phong_id) values(toi(),'tai_lieu.thay_ban',tl,m,d.phong_id);
  return m; end $$;

create function xac_nhan_da_doc(pb uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; begin
  select t.* into d from tai_lieu t join phien_ban p on p.tai_lieu_id=t.id where p.id=pb;
  if d.id is null or not nguoi_xem_duoc(toi(),d.id) then raise exception 'KHONG_TIM_THAY'; end if;
  if d.ban_hieu_luc_id<>pb then raise exception 'DA_CO_BAN_MOI'; end if;
  if not exists(select 1 from luot_xem where nguoi_id=toi() and phien_ban_id=pb) then raise exception 'CHUA_MO'; end if;
  insert into xac_nhan(nguoi_id,phien_ban_id) values(toi(),pb) on conflict do nothing; end $$;

create function dat_duoc_xem(tl uuid, cac_phong uuid[], cac_nguoi uuid[]) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists(select 1 from phong where id=any(cac_phong) and xoa_luc is not null) then raise exception 'PHONG_DA_XOA'; end if;
  if exists(select 1 from nguoi_dung where id=any(cac_nguoi) and la_quan_tri) then raise exception 'KHONG_CHON_QUAN_TRI'; end if;
  if exists(select 1 from unnest(cac_phong) x where not dang_duoc(toi(),x)) then raise exception 'KHONG_TIM_THAY'; end if;   -- phòng riêng tư mình không thuộc về
  delete from duoc_xem where tai_lieu_id=tl;
  insert into duoc_xem(tai_lieu_id,phong_id) select distinct tl,x from unnest(cac_phong) x;
  insert into duoc_xem(tai_lieu_id,nguoi_id) select distinct tl,x from unnest(cac_nguoi) x; end $$;   -- hàm phụ, không cấp cho người dùng gọi
create function doi_pham_vi(tl uuid, moi pham_vi, cac_phong uuid[] default '{}', cac_nguoi uuid[] default '{}') returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; begin
  select * into d from tai_lieu where id=tl for update;
  if d.id is null or not nguoi_xem_duoc(toi(),tl) then raise exception 'KHONG_TIM_THAY'; end if;
  if not quyet_nguoi_xem(tl) then raise exception 'KHONG_CO_QUYEN'; end if;
  if moi is null then raise exception 'CHUA_CHON_PHAM_VI'; end if;
  if moi<>'chung' and cardinality(cac_phong)+cardinality(cac_nguoi)=0 then raise exception 'CHUA_CHON_NGUOI_XEM'; end if;
  if moi='bao_mat' and (select loai_file from phien_ban where id=d.ban_hieu_luc_id)<>'pdf' then raise exception 'BAO_MAT_CHI_NHAN_PDF'; end if;
  update tai_lieu set pham_vi=moi where id=tl;
  perform dat_duoc_xem(tl, case when moi='chung' then '{}' else cac_phong end, case when moi='chung' then '{}' else cac_nguoi end);
  insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id,chi_tiet) values(toi(),'tai_lieu.doi_pham_vi',tl,d.phong_id,jsonb_build_object('tu',d.pham_vi,'sang',moi,'phong',cac_phong,'nguoi',cac_nguoi)); end $$;

-- Chữ của thông báo theo ngôn ngữ người đọc. Tên người, tên phòng, tên tài liệu và lý do giữ nguyên như đã viết
create function cau_chu(c jsonb, nn text default 'vi') returns text language sql immutable set search_path = public, pg_temp as $$
  select string_agg(case when x.m[1] like '{%}' then coalesce(c->>trim(x.m[1],'{}'),'') else x.m[1] end,'' order by x.i)
  from regexp_matches(case c->>'ma'
    when 'can_giao_lai' then case nn when 'en' then 'A document needs a new owner' else 'Có tài liệu cần người phụ trách mới' end
    when 'phu_trach_moi' then case nn when 'en' then 'You are the new owner' else 'Bạn là người phụ trách mới' end
    when 'dat_thanh_vien' then case nn when 'en' then '{nguoi} made {ai} a Member' else '{nguoi} đặt {ai} là Thành viên' end
    when 'dat_truong_phong' then case nn when 'en' then '{nguoi} made {ai} a Department head' else '{nguoi} đặt {ai} là Trưởng phòng' end
    when 'dat_ra_ngoai' then case nn when 'en' then '{nguoi} removed {ai} from the department' else '{nguoi} đưa {ai} ra khỏi phòng' end
    when 'duyet_truong_phong' then case nn when 'en' then '{nguoi} approved {ai} as head of {phong}' else '{nguoi} duyệt {ai} làm trưởng phòng {phong}' end
    when 'tu_choi_truong_phong' then case nn when 'en' then '{nguoi} declined {ai} as head of {phong}' else '{nguoi} từ chối {ai} làm trưởng phòng {phong}' end
    when 'dua_khoi_phong' then case nn when 'en' then '{nguoi} removed you from {phong}' else '{nguoi} đã đưa bạn ra khỏi phòng {phong}' end
    when 'xoa_thanh_vien' then case nn when 'en' then '{nguoi} deleted member {ai}' else '{nguoi} đã xóa thành viên {ai}' end
    when 'khoi_phuc_thanh_vien' then case nn when 'en' then '{nguoi} restored member {ai}' else '{nguoi} đã khôi phục thành viên {ai}' end
    when 'cap_lai_mat_khau' then case nn when 'en' then '{nguoi} reset the password of {ai}' else '{nguoi} cấp lại mật khẩu cho {ai}' end
    when 'xac_nhan_xoa_thanh_vien' then case nn when 'en' then '{nguoi} approved deleting member {ai}' else '{nguoi} đã xác nhận xóa thành viên {ai}' end
    when 'tu_choi_xoa_thanh_vien' then case nn when 'en' then '{nguoi} declined the request to delete member {ai}' else '{nguoi} từ chối đề nghị xóa thành viên {ai}' end
    when 'sang_rieng_tu' then case nn when 'en' then '{nguoi} made {phong} private' else '{nguoi} chuyển phòng {phong} sang riêng tư' end
    when 'sang_cong_khai' then case nn when 'en' then '{nguoi} made {phong} public' else '{nguoi} chuyển phòng {phong} sang công khai' end
    when 'doi_ten_phong' then case nn when 'en' then '{nguoi} renamed {cu} to {phong}' else '{nguoi} đổi tên phòng {cu} thành {phong}' end
    when 'xoa_phong' then case nn when 'en' then '{phong} was deleted' else 'Phòng {phong} đã bị xóa' end
    when 'xoa_phong_ly_do' then case nn when 'en' then '{phong} was deleted. Reason: {ly_do}' else 'Phòng {phong} đã bị xóa. Lý do: {ly_do}' end
    when 'khoi_phuc_phong' then case nn when 'en' then '{phong} was restored' else 'Phòng {phong} đã được khôi phục' end
    when 'huy_xoa_phong' then case nn when 'en' then '{nguoi} withdrew the request to delete {phong}' else '{nguoi} đã hủy đề nghị xóa phòng {phong}' end
    when 'tu_choi_xoa_phong' then case nn when 'en' then '{nguoi} declined the request to delete {phong}' else '{nguoi} từ chối đề nghị xóa phòng {phong}' end
    when 'xoa_tai_lieu' then case nn when 'en' then '{nguoi} deleted {ten}. Reason: {ly_do}' else '{nguoi} đã xóa tài liệu {ten}. Lý do: {ly_do}' end
    when 'dong_y_dang_lai' then case nn when 'en' then '{nguoi} approved republishing {ten}' else '{nguoi} đồng ý đăng lại tài liệu {ten}' end
    when 'tu_choi_dang_lai' then case nn when 'en' then '{nguoi} declined republishing {ten}' else '{nguoi} từ chối đăng lại tài liệu {ten}' end
    when 'sai_thong_tin' then case nn when 'en' then '{nguoi} reported incorrect details: {noi_dung}' else '{nguoi} báo thông tin chưa đúng: {noi_dung}' end
    end,'(\{[a-z_]+\}|[^{}]+)','g') with ordinality x(m,i) $$;
create function bao_truong_phong(n uuid, l text, nd text, c jsonb default null) returns void language sql security definer set search_path = public, pg_temp as
$$ insert into thong_bao(nguoi_id,loai,phong_id,noi_dung,cau) select m.nguoi_id,l,n,nd,c from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null where m.phong_id=n and m.vai_tro='truong_phong' $$;
create function tam_giao(u uuid, n uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare q uuid; begin
  if not exists(select 1 from tai_lieu where phong_id=n and phu_trach_id=u) then return; end if;
  select m.nguoi_id into q from thanh_vien m join nguoi_dung x on x.id=m.nguoi_id and x.trang_thai='dang_dung'
    where m.phong_id=n and m.vai_tro='truong_phong' and m.nguoi_id<>u order by m.nguoi_id is not distinct from toi() desc, x.ten limit 1;
  update tai_lieu set cho_giao_lai_tu=u, phu_trach_id=coalesce(q,phu_trach_id) where phong_id=n and phu_trach_id=u;
  perform bao_truong_phong(n,'giao_lai','',jsonb_build_object('ma','can_giao_lai')); end $$;
create function thuc_dat_vai_tro(u uuid, n uuid, v vai_tro) returns void language plpgsql security definer set search_path = public, pg_temp as $$   -- hàm phụ, không cấp cho người dùng gọi
begin
  perform bao_truong_phong(n,'quyen','',jsonb_build_object('ma',case v when 'thanh_vien' then 'dat_thanh_vien' when 'truong_phong' then 'dat_truong_phong' else 'dat_ra_ngoai' end,'nguoi',(select ten from nguoi_dung where id=toi()),'ai',(select ten from nguoi_dung where id=u)));
  update de_nghi_truong_phong set trang_thai=case when v='truong_phong' then 'da_duyet' else 'da_huy' end, nguoi_ket_thuc=toi(), ket_thuc_luc=now() where nguoi_duoc_dat=u and phong_id=n and trang_thai='cho';
  if v is null then
    perform tam_giao(u,n);
    delete from thanh_vien where phong_id=n and nguoi_id=u;
  else insert into thanh_vien(phong_id,nguoi_id,vai_tro) values(n,u,v) on conflict(phong_id,nguoi_id) do update set vai_tro=excluded.vai_tro; end if;
  insert into nhat_ky(nguoi_id,viec,phong_id,chi_tiet) values(toi(),'quyen.vai_tro',n,jsonb_build_object('nguoi',u,'vai_tro',v)); end $$;
-- v trống nghĩa là bỏ khỏi phòng. Trả về 'xong', hoặc 'cho_duyet' khi thành viên nhân sự chọn trưởng phòng và phải chờ trưởng phòng nhân sự duyệt
create function dat_vai_tro(u uuid, n uuid, v vai_tro, thay_cu boolean default false) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare cu vai_tro; k record; begin
  if not sua_duoc_nguoi(u) then raise exception 'KHONG_CO_QUYEN'; end if;
  if (select la_mau from nguoi_dung where id=u) and not (u=toi()) then raise exception 'TAI_KHOAN_MAU'; end if;
  if not exists(select 1 from phong where id=n and xoa_luc is null) then raise exception 'KHONG_TIM_THAY'; end if;
  select vai_tro into cu from thanh_vien where phong_id=n and nguoi_id=u;
  if not duyet_nhan_su() then
    if (select la_nhan_su from phong where id=n) or (cu='truong_phong' and v is distinct from 'truong_phong') then raise exception 'CAN_TRUONG_NHAN_SU'; end if;
    if v='truong_phong' and cu is distinct from 'truong_phong' then
      if cu is null then perform thuc_dat_vai_tro(u,n,'thanh_vien'); end if;
      begin insert into de_nghi_truong_phong(nguoi_duoc_dat,phong_id,nguoi_de_nghi,thay_truong_cu) values(u,n,toi(),thay_cu); exception when unique_violation then raise exception 'DA_CO_DE_NGHI'; end;
      insert into nhat_ky(nguoi_id,viec,phong_id,chi_tiet) values(toi(),'quyen.de_nghi_truong_phong',n,jsonb_build_object('nguoi',u));
      return 'cho_duyet'; end if; end if;
  if thay_cu and v='truong_phong' then
    for k in select nguoi_id from thanh_vien where phong_id=n and vai_tro='truong_phong' and nguoi_id<>u loop perform thuc_dat_vai_tro(k.nguoi_id,n,'thanh_vien'); end loop; end if;
  perform thuc_dat_vai_tro(u,n,v); return 'xong'; end $$;
-- Trưởng phòng nhân sự hoặc quản trị viên duyệt, từ chối. Người đề nghị gọi với dong_y=false là hủy
create function duyet_truong_phong(d uuid, dong_y boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare x de_nghi_truong_phong; k text; o record; begin
  select * into x from de_nghi_truong_phong where id=d for update;
  if x.id is null or toi() is null or not (duyet_nhan_su() or x.nguoi_de_nghi=toi()) then raise exception 'KHONG_TIM_THAY'; end if;
  if x.trang_thai<>'cho' then raise exception 'DE_NGHI_DA_XONG'; end if;
  if dong_y then
    if not duyet_nhan_su() or (x.nguoi_duoc_dat=toi() and not la_quan_tri()) then raise exception 'CAN_NGUOI_KHAC_DONG_Y'; end if;
    if not exists(select 1 from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null join nguoi_dung n on n.id=m.nguoi_id and n.trang_thai<>'da_xoa' where m.phong_id=x.phong_id and m.nguoi_id=x.nguoi_duoc_dat) then raise exception 'NGUOI_KHONG_PHU_HOP'; end if;
    if x.thay_truong_cu then for o in select nguoi_id from thanh_vien where phong_id=x.phong_id and vai_tro='truong_phong' and nguoi_id<>x.nguoi_duoc_dat loop perform thuc_dat_vai_tro(o.nguoi_id,x.phong_id,'thanh_vien'); end loop; end if;
    perform thuc_dat_vai_tro(x.nguoi_duoc_dat,x.phong_id,'truong_phong'); k:='da_duyet';
  else k:=case when x.nguoi_de_nghi=toi() then 'da_huy' else 'tu_choi' end;
    update de_nghi_truong_phong set trang_thai=k, nguoi_ket_thuc=toi(), ket_thuc_luc=now() where id=d; end if;
  if x.nguoi_de_nghi<>toi() then insert into thong_bao(nguoi_id,loai,phong_id,cau) values(x.nguoi_de_nghi,'quyen',x.phong_id,jsonb_build_object('ma',case when dong_y then 'duyet_truong_phong' else 'tu_choi_truong_phong' end,'nguoi',(select ten from nguoi_dung where id=toi()),'ai',(select ten from nguoi_dung where id=x.nguoi_duoc_dat),'phong',(select ten from phong where id=x.phong_id))); end if;
  insert into nhat_ky(nguoi_id,viec,phong_id,chi_tiet) values(toi(),'quyen.duyet_truong_phong',x.phong_id,jsonb_build_object('nguoi',x.nguoi_duoc_dat,'de_nghi',d,'ket_qua',k)); end $$;
-- Trưởng phòng đưa thành viên ra khỏi phòng mình. Tài khoản và các phòng khác giữ nguyên, tài liệu đang phụ trách trong phòng về trưởng phòng
create function dua_khoi_phong(u uuid, n uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v vai_tro; begin
  if not quan_ly_phong(n) or u=toi() then raise exception 'KHONG_CO_QUYEN'; end if;
  select vai_tro into v from thanh_vien where phong_id=n and nguoi_id=u; if v is null then raise exception 'KHONG_TIM_THAY'; end if;
  if (select la_mau from nguoi_dung where id=u) then raise exception 'TAI_KHOAN_MAU'; end if;
  if v='truong_phong' and not duyet_nhan_su() then raise exception 'CAN_TRUONG_NHAN_SU'; end if;
  perform thuc_dat_vai_tro(u,n,null);
  insert into thong_bao(nguoi_id,loai,cau) values(u,'quyen',jsonb_build_object('ma','dua_khoi_phong','nguoi',(select ten from nguoi_dung where id=toi()),'phong',(select ten from phong where id=n))); end $$;
-- Báo trưởng phòng của mọi phòng mà người này thuộc về
create function bao_ve_nguoi(u uuid, viec text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare g record; begin
  for g in select phong_id from thanh_vien where nguoi_id=u loop
    perform bao_truong_phong(g.phong_id,'quyen','',jsonb_build_object('ma',viec,'nguoi',(select ten from nguoi_dung where id=toi()),'ai',(select ten from nguoi_dung where id=u))); end loop; end $$;
-- Xóa thành viên: mất quyền ngay, tên trong lịch sử vẫn giữ. Chỉ quản trị viên khôi phục được
create function thuc_xoa(u uuid, nguoi_yeu_cau uuid, vi_sao text) returns void language plpgsql security definer set search_path = public, pg_temp as $$   -- hàm phụ, không cấp cho người dùng gọi
declare g record; begin
  update nguoi_dung set trang_thai='da_xoa', nguoi_xoa=nguoi_yeu_cau, xoa_luc=now() where id=u and trang_thai<>'da_xoa'; if not found then raise exception 'KHONG_CO_QUYEN'; end if;
  update phien_dang_nhap set dong_luc=now() where nguoi_id=u and dong_luc is null;
  update de_nghi_xoa_thanh_vien set trang_thai='da_xoa', nguoi_ket_thuc=toi(), ket_thuc_luc=now() where nguoi_bi_xoa=u and trang_thai='cho';
  update de_nghi_truong_phong set trang_thai='da_huy', nguoi_ket_thuc=toi(), ket_thuc_luc=now() where nguoi_duoc_dat=u and trang_thai='cho';
  perform bao_ve_nguoi(u,'xoa_thanh_vien');
  if nguoi_yeu_cau<>toi() then insert into thong_bao(nguoi_id,loai,cau) values(nguoi_yeu_cau,'quyen',jsonb_build_object('ma','xac_nhan_xoa_thanh_vien','nguoi',(select ten from nguoi_dung where id=toi()),'ai',(select ten from nguoi_dung where id=u))); end if;
  for g in select distinct phong_id from tai_lieu where phu_trach_id=u loop perform tam_giao(u,g.phong_id); end loop;
  insert into nhat_ky(nguoi_id,viec,chi_tiet) values(toi(),'quyen.xoa',jsonb_build_object('nguoi',u,'nguoi_yeu_cau',nguoi_yeu_cau,'ly_do',vi_sao)); end $$;
-- Trưởng phòng của người bị xóa xác nhận, một trưởng phòng là đủ. Người bị xóa là trưởng phòng, hoặc không có trưởng phòng nào,
-- thì trưởng phòng nhân sự hoặc quản trị viên xác nhận, và phải khác người đề nghị. Hàm này cho biết việc có đang chờ chính tôi không
create function xac_nhan_xoa_duoc(d uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select case when exists(select 1 from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null where m.nguoi_id=x.nguoi_bi_xoa and m.vai_tro='truong_phong')
      or not exists(select 1 from nguoi_dung n where truong_phong_cua(n.id,x.nguoi_bi_xoa))
    then (truong_nhan_su(toi()) or la_quan_tri()) and toi()<>x.nguoi_de_nghi and toi()<>x.nguoi_bi_xoa
    else truong_phong_cua(toi(),x.nguoi_bi_xoa) end from de_nghi_xoa_thanh_vien x where x.id=d and x.trang_thai='cho'),false) $$;
create function xoa_thanh_vien(u uuid, vi_sao text) returns boolean language plpgsql security definer set search_path = public, pg_temp as $$   -- true: đã xóa. false: đang chờ xác nhận
declare i uuid; begin
  if u=toi() then raise exception 'KHONG_TU_KHOA'; end if;
  if not sua_duoc_nguoi(u) or not exists(select 1 from nguoi_dung where id=u and trang_thai<>'da_xoa') then raise exception 'KHONG_CO_QUYEN'; end if;
  if (select la_mau from nguoi_dung where id=u) then raise exception 'TAI_KHOAN_MAU'; end if;
  if trim(coalesce(vi_sao,''))='' then raise exception 'THIEU_LY_DO'; end if;
  if la_quan_tri() then perform thuc_xoa(u,toi(),trim(vi_sao)); return true; end if;
  begin insert into de_nghi_xoa_thanh_vien(nguoi_bi_xoa,nguoi_de_nghi,ly_do) values(u,toi(),trim(vi_sao)) returning id into i; exception when unique_violation then raise exception 'DA_CO_DE_NGHI'; end;
  insert into nhat_ky(nguoi_id,viec,chi_tiet) values(toi(),'quyen.de_nghi_xoa',jsonb_build_object('nguoi',u,'de_nghi',i,'ly_do',trim(vi_sao)));
  if xac_nhan_xoa_duoc(i) then perform thuc_xoa(u,toi(),trim(vi_sao)); return true; end if;   -- người đề nghị cũng là trưởng phòng của người này
  return false; end $$;
create function dong_y_xoa_thanh_vien(d uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare x de_nghi_xoa_thanh_vien; begin
  select * into x from de_nghi_xoa_thanh_vien where id=d for update;
  if x.id is null or toi() is null or not (quan_ly_thanh_vien() or truong_phong_cua(toi(),x.nguoi_bi_xoa)) then raise exception 'KHONG_TIM_THAY'; end if;
  if x.trang_thai<>'cho' then raise exception 'DE_NGHI_DA_XONG'; end if;
  if not xac_nhan_xoa_duoc(d) and not (la_quan_tri() and x.nguoi_bi_xoa<>toi()) then raise exception 'CAN_NGUOI_KHAC_DONG_Y'; end if;   -- quản trị viên thay được cho người phải đồng ý
  -- Trong lúc chờ mà người này thành quản trị viên hoặc vào Phòng Nhân sự thì cần đúng cấp
  if not la_quan_tri() and exists(select 1 from nguoi_dung where id=x.nguoi_bi_xoa and la_quan_tri) then raise exception 'CHI_QUAN_TRI_VIEN'; end if;
  if not duyet_nhan_su() and o_nhan_su(x.nguoi_bi_xoa) then raise exception 'CAN_TRUONG_NHAN_SU'; end if;
  perform thuc_xoa(x.nguoi_bi_xoa,x.nguoi_de_nghi,x.ly_do); end $$;
-- Người xác nhận được thì từ chối được. Người đề nghị hủy được
create function dung_xoa_thanh_vien(d uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare x de_nghi_xoa_thanh_vien; k text; begin
  select * into x from de_nghi_xoa_thanh_vien where id=d for update;
  if x.id is null or toi() is null or not (x.nguoi_de_nghi=toi() or la_quan_tri() or truong_nhan_su(toi()) or truong_phong_cua(toi(),x.nguoi_bi_xoa)) then raise exception 'KHONG_TIM_THAY'; end if;
  if x.trang_thai<>'cho' then raise exception 'DE_NGHI_DA_XONG'; end if;
  k:=case when x.nguoi_de_nghi=toi() then 'da_huy' else 'tu_choi' end;
  update de_nghi_xoa_thanh_vien set trang_thai=k, nguoi_ket_thuc=toi(), ket_thuc_luc=now() where id=d;
  if k='tu_choi' then insert into thong_bao(nguoi_id,loai,cau) values(x.nguoi_de_nghi,'quyen',jsonb_build_object('ma','tu_choi_xoa_thanh_vien','nguoi',(select ten from nguoi_dung where id=toi()),'ai',(select ten from nguoi_dung where id=x.nguoi_bi_xoa))); end if;
  insert into nhat_ky(nguoi_id,viec,chi_tiet) values(toi(),'quyen.dung_xoa',jsonb_build_object('nguoi',x.nguoi_bi_xoa,'de_nghi',d,'ket_qua',k)); end $$;
create function khoi_phuc_thanh_vien(u uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not la_quan_tri() then raise exception 'KHONG_CO_QUYEN'; end if;
  update nguoi_dung set trang_thai='cho_xac_nhan', nguoi_xoa=null, xoa_luc=null, han_mk_tam=now()+interval '7 days' where id=u and trang_thai='da_xoa'; if not found then raise exception 'KHONG_CO_QUYEN'; end if;
  perform bao_ve_nguoi(u,'khoi_phuc_thanh_vien');
  insert into nhat_ky(nguoi_id,viec,chi_tiet) values(toi(),'quyen.khoi_phuc',jsonb_build_object('nguoi',u)); end $$;

create table dang_nhap_sai(ten_dang_nhap text primary key, so_lan int not null, lan_cuoi timestamptz not null default now());
alter table dang_nhap_sai enable row level security; revoke all on dang_nhap_sai from anon, authenticated;

-- ===== Phiên và tài khoản =====
create function mo_phien() returns trang_thai_tk language plpgsql security definer set search_path = public, pg_temp as $$
declare n nguoi_dung; begin
  select * into n from nguoi_dung where id=auth.uid();
  if n.id is null or n.trang_thai='da_xoa' or (n.trang_thai='cho_xac_nhan' and coalesce(n.han_mk_tam,'-infinity')<now()) then
    raise exception 'DANG_NHAP_SAI'; end if;
  insert into phien_dang_nhap(id,nguoi_id) values((auth.jwt()->>'session_id')::uuid,n.id) on conflict do nothing;
  return n.trang_thai; end $$;
create function dong_phien() returns void language sql security definer set search_path = public, pg_temp as
$$ update phien_dang_nhap set dong_luc=now() where id=(auth.jwt()->>'session_id')::uuid and nguoi_id=auth.uid() $$;
-- Chỉ máy chủ gọi được các hàm dưới đây (khóa bí mật)
create function cho_dang_nhap(t text) returns int language sql stable security definer set search_path = public, pg_temp as
$$ select coalesce((select greatest(0,ceil(60-extract(epoch from now()-lan_cuoi)))::int from dang_nhap_sai where ten_dang_nhap=lower(t) and so_lan>=5),0) $$;
create function ghi_dang_nhap(t text, dung boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin if dung then delete from dang_nhap_sai where ten_dang_nhap=lower(t);
  else insert into dang_nhap_sai values(lower(t),1) on conflict(ten_dang_nhap) do update set lan_cuoi=now(),
    so_lan=case when dang_nhap_sai.so_lan>=5 then 1 else dang_nhap_sai.so_lan+1 end; end if; end $$;
create function kich_hoat(u uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists(select 1 from ho_so_sai where nguoi_id=u) then raise exception 'CHO_SUA_THONG_TIN'; end if;   -- đã báo thông tin chưa đúng thì Nhân sự sửa xong mới kích hoạt
  update nguoi_dung set trang_thai='dang_dung', han_mk_tam=null where id=u and trang_thai='cho_xac_nhan' and han_mk_tam>now();
  if not found then raise exception 'DANG_NHAP_SAI'; end if; end $$;

create function ho_so_cua_toi() returns table(ten text, ten_dang_nhap text, trang_thai trang_thai_tk, phong text[]) language sql stable security definer
  set search_path = public, pg_temp as $$
  select n.ten,n.ten_dang_nhap,n.trang_thai, array(select g.ten||': '||m.vai_tro from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null where m.nguoi_id=n.id order by 1)
  from nguoi_dung n join phien_dang_nhap p on p.nguoi_id=n.id where n.id=auth.uid() and p.id=(auth.jwt()->>'session_id')::uuid
    and p.dong_luc is null and p.mo_luc>now()-interval '30 days' and n.trang_thai<>'da_xoa' $$;
-- Mỗi phòng một vai trò, theo cùng thứ tự. Trả về 'cho_duyet' nếu có phòng mà vai trò trưởng phòng còn chờ duyệt
create function tao_ho_so(u uuid, t text, dn text, cac_phong uuid[], cac_vai vai_tro[]) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare i int; k text:='xong'; begin
  if not quan_ly_thanh_vien() then raise exception 'KHONG_CO_QUYEN'; end if;
  if trim(coalesce(t,''))='' or trim(coalesce(dn,''))='' or cardinality(cac_phong)=0 or cardinality(cac_phong) is distinct from cardinality(cac_vai) or array_position(cac_vai,null) is not null then raise exception 'THIEU_THONG_TIN'; end if;
  if exists(select 1 from nguoi_dung where ten_dang_nhap=lower(trim(dn))) then raise exception 'TRUNG_TEN_DANG_NHAP'; end if;
  insert into nguoi_dung(id,ten,ten_dang_nhap,han_mk_tam,nguoi_them) values(u,trim(t),lower(trim(dn)),now()+interval '7 days',toi());
  for i in 1..cardinality(cac_phong) loop if dat_vai_tro(u,cac_phong[i],cac_vai[i])='cho_duyet' then k:='cho_duyet'; end if; end loop;
  return k; end $$;
-- Người dùng tự sửa thông tin cá nhân của mình. Họ tên, phòng và vai trò không sửa ở đây
-- Mỗi người tự chọn ngôn ngữ giao diện của mình
create function dat_ngon_ngu(nn text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin if toi() is null then raise exception 'KHONG_CO_QUYEN'; end if;
  if nn is null or nn not in ('vi','en') then raise exception 'NGON_NGU_KHONG_HOP_LE'; end if;
  update nguoi_dung set ngon_ngu=nn where id=toi(); end $$;
create function sua_thong_tin(gt text, ns date, sdt text, em text, dc text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin if toi() is null then raise exception 'KHONG_CO_QUYEN'; end if;
  insert into thong_tin_ca_nhan(nguoi_id,gioi_tinh,ngay_sinh,so_dien_thoai,email,dia_chi) values(toi(),gt,ns,nullif(trim(sdt),''),nullif(trim(em),''),nullif(trim(dc),''))
    on conflict(nguoi_id) do update set gioi_tinh=excluded.gioi_tinh, ngay_sinh=excluded.ngay_sinh, so_dien_thoai=excluded.so_dien_thoai, email=excluded.email, dia_chi=excluded.dia_chi, sua_luc=now(); end $$;
create function cap_lai_mat_khau(u uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not sua_duoc_nguoi(u) then raise exception 'KHONG_CO_QUYEN'; end if;
  -- Thành viên nhân sự không cấp lại mật khẩu cho trưởng phòng, để không đăng nhập thay họ được
  if not duyet_nhan_su() and exists(select 1 from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null where m.nguoi_id=u and m.vai_tro='truong_phong') then raise exception 'CAN_TRUONG_NHAN_SU'; end if;
  if (select la_mau from nguoi_dung where id=u) then raise exception 'TAI_KHOAN_MAU'; end if;
  update nguoi_dung set trang_thai='cho_xac_nhan', han_mk_tam=now()+interval '7 days' where id=u and trang_thai<>'da_xoa';
  if not found then raise exception 'KHONG_TIM_THAY'; end if;
  update phien_dang_nhap set dong_luc=now() where nguoi_id=u and dong_luc is null;
  perform bao_ve_nguoi(u,'cap_lai_mat_khau');
  insert into nhat_ky(nguoi_id,viec,chi_tiet) values(toi(),'quyen.cap_lai_mat_khau',jsonb_build_object('nguoi',u)); end $$;
-- Sửa họ tên khi thành viên báo thông tin sai. Tên đăng nhập không đổi
create function sua_ten(u uuid, t text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not sua_duoc_nguoi(u) then raise exception 'KHONG_CO_QUYEN'; end if;
  if (select la_mau from nguoi_dung where id=u) then raise exception 'TAI_KHOAN_MAU'; end if;
  if trim(coalesce(t,''))='' then raise exception 'THIEU_THONG_TIN'; end if;
  update nguoi_dung set ten=trim(t) where id=u and ten<>trim(t);
  if found then insert into nhat_ky(nguoi_id,viec,chi_tiet) values(toi(),'quyen.sua_ten',jsonb_build_object('nguoi',u)); end if; end $$;
create function xu_ly_ho_so_sai(u uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin if not sua_duoc_nguoi(u) then raise exception 'KHONG_CO_QUYEN'; end if; delete from ho_so_sai where nguoi_id=u; end $$;
create function dat_quan_tri(u uuid, bat boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not la_quan_tri() then raise exception 'KHONG_CO_QUYEN'; end if;
  perform 1 from nguoi_dung where la_quan_tri for update;
  if not bat and (select count(*) from nguoi_dung where la_quan_tri and trang_thai='dang_dung' and id<>u)=0 then raise exception 'QUAN_TRI_CUOI_CUNG'; end if;
  if (select la_mau from nguoi_dung where id=u) then raise exception 'TAI_KHOAN_MAU'; end if;
  update nguoi_dung set la_quan_tri=bat where id=u;
  insert into nhat_ky(nguoi_id,viec,chi_tiet) values(toi(),'quyen.quan_tri',jsonb_build_object('nguoi',u,'bat',bat)); end $$;

-- ===== Phòng: Nhân sự và quản trị viên thêm, sửa. Nhân sự xóa thì cần hai bên đồng ý, quản trị viên xóa ngay. Chỉ quản trị viên khôi phục =====
create function them_phong(t text, l text, m text, kin boolean default false) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare i uuid; begin
  if not quan_ly_thanh_vien() then raise exception 'KHONG_CO_QUYEN'; end if;
  if trim(coalesce(t,''))='' or l is null or m is null then raise exception 'THIEU_THONG_TIN'; end if;
  if khong_dau(t) in ('chung','phong chung') then raise exception 'TEN_DANH_RIENG'; end if;   -- Chung là mức xem của mọi thành viên
  begin insert into phong(ten,loai,mau,rieng_tu,nguoi_them) values(trim(t),l,m,coalesce(kin,false),toi()) returning id into i; exception when unique_violation then raise exception 'TRUNG_TEN_PHONG'; end;
  insert into nhat_ky(nguoi_id,viec,phong_id,chi_tiet) values(toi(),'quyen.them_phong',i,jsonb_build_object('ten',trim(t),'loai',l,'mau',m,'rieng_tu',kin)); return i; end $$;
-- kin trống thì giữ như cũ. Chuyển sang riêng tư: mọi tài liệu vẫn ở trong phòng, người viết giữ nguyên. Người ngoài phòng sửa tài liệu sau đó thì phải chọn phòng khác
create function sua_phong(n uuid, t text, l text, m text, kin boolean default null) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare cu phong; begin
  if not quan_ly_thanh_vien() then raise exception 'KHONG_CO_QUYEN'; end if;
  if trim(coalesce(t,''))='' or l is null or m is null then raise exception 'THIEU_THONG_TIN'; end if;
  if khong_dau(t) in ('chung','phong chung') then raise exception 'TEN_DANH_RIENG'; end if;   -- Chung là mức xem của mọi thành viên
  select * into cu from phong where id=n and xoa_luc is null for update; if cu.id is null then raise exception 'KHONG_TIM_THAY'; end if;
  begin update phong set ten=trim(t), loai=l, mau=m, rieng_tu=coalesce(kin,rieng_tu) where id=n; exception when unique_violation then raise exception 'TRUNG_TEN_PHONG'; end;
  if kin is not null and kin<>cu.rieng_tu then perform bao_truong_phong(n,'phong','',jsonb_build_object('ma',case when kin then 'sang_rieng_tu' else 'sang_cong_khai' end,'nguoi',(select ten from nguoi_dung where id=toi()),'phong',trim(t))); end if;
  if cu.ten<>trim(t) then perform bao_truong_phong(n,'phong','',jsonb_build_object('ma','doi_ten_phong','nguoi',(select ten from nguoi_dung where id=toi()),'cu',cu.ten,'phong',trim(t))); end if;
  insert into nhat_ky(nguoi_id,viec,phong_id,chi_tiet) values(toi(),'quyen.sua_phong',n,jsonb_build_object('tu',jsonb_build_object('ten',cu.ten,'loai',cu.loai,'mau',cu.mau,'rieng_tu',cu.rieng_tu),'sang',jsonb_build_object('ten',trim(t),'loai',l,'mau',m,'rieng_tu',coalesce(kin,cu.rieng_tu)))); end $$;
create function bao_ca_phong(n uuid, c jsonb) returns void language sql security definer set search_path = public, pg_temp as
$$ insert into thong_bao(nguoi_id,loai,phong_id,cau) select m.nguoi_id,'phong',n,c from thanh_vien m join nguoi_dung x on x.id=m.nguoi_id and x.trang_thai='dang_dung' where m.phong_id=n and m.nguoi_id<>toi() $$;
-- Đề nghị này đang chờ tôi xác nhận cho bên nào: 'truong_phong', 'nhan_su' hoặc NULL. Người đã xác nhận một bên thì không xác nhận thay bên kia
-- Phòng Nhân sự không có trưởng phòng nào khác thì việc hiện ra cho quản trị viên
create function toi_dong_y_duoc(d uuid) returns text language sql stable security definer set search_path = public, pg_temp as $$
  select case when x.truong_phong_dong_y is null and vai_tro_cua_toi(x.phong_id)='truong_phong' and x.nhan_su_dong_y is distinct from toi() then 'truong_phong'
              when x.nhan_su_dong_y is null and x.truong_phong_dong_y is distinct from toi() and
                (truong_nhan_su(toi()) or (la_quan_tri() and not exists(select 1 from nguoi_dung n where n.id is distinct from x.truong_phong_dong_y and truong_nhan_su(n.id)))) then 'nhan_su' end
  from de_nghi_xoa_phong x where x.id=d and x.trang_thai='cho' $$;
create function thuc_xoa_phong(n uuid, nguoi_yeu_cau uuid, vi_sao text) returns void language plpgsql security definer set search_path = public, pg_temp as $$   -- hàm phụ, không cấp cho người dùng gọi
declare t text; begin
  update phong set xoa_luc=now(), nguoi_xoa=nguoi_yeu_cau where id=n returning ten into t;
  update de_nghi_xoa_phong set trang_thai='da_xoa', nguoi_ket_thuc=toi(), ket_thuc_luc=now() where phong_id=n and trang_thai='cho';
  update de_nghi_truong_phong set trang_thai='da_huy', nguoi_ket_thuc=toi(), ket_thuc_luc=now() where phong_id=n and trang_thai='cho';
  update phien_xem p set dong_luc=now() from tai_lieu d where d.id=p.tai_lieu_id and d.phong_id=n and p.dong_luc is null and p.het_luc>now();
  perform bao_ca_phong(n,jsonb_build_object('ma','xoa_phong_ly_do','phong',t,'ly_do',vi_sao));
  if nguoi_yeu_cau<>toi() and not exists(select 1 from thanh_vien where phong_id=n and nguoi_id=nguoi_yeu_cau) then
    insert into thong_bao(nguoi_id,loai,phong_id,cau) values(nguoi_yeu_cau,'phong',n,jsonb_build_object('ma','xoa_phong','phong',t)); end if;
  insert into nhat_ky(nguoi_id,viec,phong_id,chi_tiet) values(toi(),'quyen.xoa_phong',n,jsonb_build_object('ten',(select ten from phong where id=n),'nguoi_yeu_cau',nguoi_yeu_cau,'ly_do',vi_sao)); end $$;
create function dong_y_xoa_phong(d uuid) returns boolean language plpgsql security definer set search_path = public, pg_temp as $$   -- trả về true khi đã đủ hai bên và phòng vừa bị xóa
declare x de_nghi_xoa_phong; v text; begin
  select * into x from de_nghi_xoa_phong where id=d for update;
  if x.id is null or not (quan_ly_thanh_vien() or coalesce(vai_tro_cua_toi(x.phong_id)='truong_phong',false)) then raise exception 'KHONG_TIM_THAY'; end if;
  if x.trang_thai<>'cho' then raise exception 'DE_NGHI_DA_XONG'; end if;
  if la_quan_tri() then perform thuc_xoa_phong(x.phong_id,x.nguoi_de_nghi,x.ly_do); return true; end if;   -- quản trị viên thay được cho cả hai bên
  -- Người đồng ý trước đó không còn giữ vai trò thì sự đồng ý đó mất hiệu lực
  update de_nghi_xoa_phong set nhan_su_dong_y=(select id from nguoi_dung where id=x.nhan_su_dong_y and truong_nhan_su(id)),
    truong_phong_dong_y=(select m.nguoi_id from thanh_vien m join nguoi_dung u on u.id=m.nguoi_id and u.trang_thai='dang_dung' where m.phong_id=x.phong_id and m.nguoi_id=x.truong_phong_dong_y and m.vai_tro='truong_phong') where id=d;
  v:=toi_dong_y_duoc(d); if v is null then raise exception 'CAN_NGUOI_KHAC_DONG_Y'; end if;
  update de_nghi_xoa_phong set nhan_su_dong_y=case v when 'nhan_su' then toi() else nhan_su_dong_y end, truong_phong_dong_y=case v when 'truong_phong' then toi() else truong_phong_dong_y end
    where id=d returning * into x;
  insert into nhat_ky(nguoi_id,viec,phong_id,chi_tiet) values(toi(),'quyen.dong_y_xoa_phong',x.phong_id,jsonb_build_object('ten',(select ten from phong where id=x.phong_id),'de_nghi',d,'vai',v));
  if x.nhan_su_dong_y is null or x.truong_phong_dong_y is null then return false; end if;
  perform thuc_xoa_phong(x.phong_id,x.nguoi_de_nghi,x.ly_do); return true; end $$;
-- Quản trị viên: xóa ngay, trả về NULL. Nhân sự: tạo đề nghị, trả về mã đề nghị
create function xoa_phong(n uuid, vi_sao text) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare g phong; i uuid; begin
  if not quan_ly_thanh_vien() then raise exception 'KHONG_CO_QUYEN'; end if;
  select * into g from phong where id=n and xoa_luc is null for update; if g.id is null then raise exception 'KHONG_TIM_THAY'; end if;
  if g.la_nhan_su then raise exception 'KHONG_XOA_NHAN_SU'; end if;
  if trim(coalesce(vi_sao,''))='' then raise exception 'THIEU_LY_DO'; end if;
  if la_quan_tri() then perform thuc_xoa_phong(n,toi(),trim(vi_sao)); return null; end if;
  if not exists(select 1 from thanh_vien m join nguoi_dung u on u.id=m.nguoi_id and u.trang_thai='dang_dung' where m.phong_id=n and m.vai_tro='truong_phong') then raise exception 'PHONG_CHUA_CO_TRUONG_PHONG'; end if;
  begin insert into de_nghi_xoa_phong(phong_id,nguoi_de_nghi,ly_do) values(n,toi(),trim(vi_sao)) returning id into i; exception when unique_violation then raise exception 'DA_CO_DE_NGHI'; end;
  insert into nhat_ky(nguoi_id,viec,phong_id,chi_tiet) values(toi(),'quyen.de_nghi_xoa_phong',n,jsonb_build_object('ten',(select ten from phong where id=n),'de_nghi',i,'ly_do',trim(vi_sao)));
  if toi_dong_y_duoc(i) is not null then perform dong_y_xoa_phong(i); end if;   -- người đề nghị giữ vai nào thì tính là đã xác nhận bên đó
  return i; end $$;
-- Quản trị viên và trưởng phòng từ chối được. Người đề nghị hủy được đề nghị của mình
create function dung_xoa_phong(d uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare x de_nghi_xoa_phong; k text; u uuid; begin
  select * into x from de_nghi_xoa_phong where id=d for update;
  if x.id is null or toi() is null or not (x.nguoi_de_nghi=toi() or la_quan_tri() or truong_nhan_su(toi()) or coalesce(vai_tro_cua_toi(x.phong_id)='truong_phong',false)) then raise exception 'KHONG_TIM_THAY'; end if;
  if x.trang_thai<>'cho' then raise exception 'DE_NGHI_DA_XONG'; end if;
  k:=case when x.nguoi_de_nghi=toi() then 'da_huy' else 'tu_choi' end;
  update de_nghi_xoa_phong set trang_thai=k, nguoi_ket_thuc=toi(), ket_thuc_luc=now() where id=d;
  for u in select distinct y from unnest(array[x.nguoi_de_nghi,x.nhan_su_dong_y,x.truong_phong_dong_y]) y where y is not null and y<>toi() loop
    insert into thong_bao(nguoi_id,loai,phong_id,cau) values(u,'phong',x.phong_id,jsonb_build_object('ma',case k when 'da_huy' then 'huy_xoa_phong' else 'tu_choi_xoa_phong' end,'nguoi',(select ten from nguoi_dung where id=toi()),'phong',(select ten from phong where id=x.phong_id))); end loop;
  insert into nhat_ky(nguoi_id,viec,phong_id,chi_tiet) values(toi(),'quyen.dung_xoa_phong',x.phong_id,jsonb_build_object('ten',(select ten from phong where id=x.phong_id),'de_nghi',d,'ket_qua',k)); end $$;
-- Ai xác nhận đăng lại: chính người đã xóa. Người đó không còn dùng app, hoặc là quản trị viên, thì quản trị viên nào cũng xác nhận được
create function xac_nhan_dang_lai_duoc(t uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select toi() is not null and exists(select 1 from tai_lieu d join nguoi_dung n on n.id=d.nguoi_xoa where d.id=t and d.trang_thai='chua_xuat_ban' and
    (d.nguoi_xoa=toi() or (la_quan_tri() and (n.la_quan_tri or n.trang_thai<>'dang_dung')))) $$;
-- Mọi việc đang chờ chính tôi xác nhận: hiện đầu trang Thông báo và tính vào số đỏ. Không trả về số tài liệu, vì quản trị viên không được biết
create function cho_toi_dong_y() returns table(de_nghi_id uuid, viec text, ten text, nguoi_de_nghi text, ly_do text, luc timestamptz, so_thanh_vien int, phong text) language sql stable security definer set search_path = public, pg_temp as $$
  select x.id,'xoa_phong',g.ten,u.ten,x.ly_do,x.luc,(select count(*)::int from thanh_vien m join nguoi_dung z on z.id=m.nguoi_id and z.trang_thai='dang_dung' where m.phong_id=g.id),g.ten
  from de_nghi_xoa_phong x join phong g on g.id=x.phong_id join nguoi_dung u on u.id=x.nguoi_de_nghi where x.trang_thai='cho' and toi_dong_y_duoc(x.id) is not null
  union all select x.id,'xoa_thanh_vien',b.ten,u.ten,x.ly_do,x.luc,null,null from de_nghi_xoa_thanh_vien x join nguoi_dung b on b.id=x.nguoi_bi_xoa join nguoi_dung u on u.id=x.nguoi_de_nghi
  where x.trang_thai='cho' and xac_nhan_xoa_duoc(x.id)
  union all select x.id,'dat_truong_phong',b.ten,u.ten,'',x.luc,null,g.ten from de_nghi_truong_phong x join nguoi_dung b on b.id=x.nguoi_duoc_dat join nguoi_dung u on u.id=x.nguoi_de_nghi join phong g on g.id=x.phong_id
  where x.trang_thai='cho' and ((truong_nhan_su(toi()) and x.nguoi_duoc_dat<>toi()) or (la_quan_tri() and not exists(select 1 from nguoi_dung n where n.id<>x.nguoi_duoc_dat and truong_nhan_su(n.id))))
  -- Tài liệu kín do người khác xóa: quản trị viên xác nhận thay mà không thấy tên tài liệu. Tên trống thì app ghi "Một tài liệu bạn không được xem"
  union all select d.id,'dang_lai',case when d.pham_vi='chung' or d.nguoi_xoa=toi() then d.ten else null end,p.ten,case when d.pham_vi='chung' or d.nguoi_xoa=toi() then d.ly_do_xoa else '' end,d.xin_dang_lai_luc,null,g.ten
  from tai_lieu d join phong g on g.id=d.phong_id and g.xoa_luc is null join nguoi_dung p on p.id=d.phu_trach_id where d.xin_dang_lai_luc is not null and xac_nhan_dang_lai_duoc(d.id) order by 6 $$;
create function khoi_phuc_phong(n uuid, ten_moi text default null) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin   -- tên cũ đã có phòng khác dùng thì báo lỗi, quản trị viên nhập tên mới rồi khôi phục
  if not la_quan_tri() then raise exception 'KHONG_CO_QUYEN'; end if;
  begin update phong set xoa_luc=null, nguoi_xoa=null, ten=coalesce(nullif(trim(ten_moi),''),ten) where id=n and xoa_luc is not null; if not found then raise exception 'KHONG_TIM_THAY'; end if;
  exception when unique_violation then raise exception 'TRUNG_TEN_PHONG'; end;
  perform bao_ca_phong(n,jsonb_build_object('ma','khoi_phuc_phong','phong',(select ten from phong where id=n)));
  insert into nhat_ky(nguoi_id,viec,phong_id) values(toi(),'quyen.khoi_phuc_phong',n); end $$;

-- ===== Tài liệu: đăng, lấy lại, sửa và xuất bản thay đổi, danh sách nhận, nhắc, ghi lượt mở =====
create function ten_loai_gon(t text) returns text language sql immutable set search_path = public, pg_temp as $$ select trim(regexp_replace(coalesce(t,''),'\s+',' ','g')) $$;
-- Trùng tên thì trả về loại đã có, để người đăng dùng luôn
create function them_loai(t text) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare g text:=ten_loai_gon(t); m text; begin
  if not (la_quan_tri() or exists(select 1 from thanh_vien v where v.nguoi_id=toi() and vai_tro_cua_toi(v.phong_id) is not null)) then raise exception 'KHONG_CO_QUYEN'; end if;
  if khong_dau(g)='' or length(g)>50 then raise exception 'THIEU_THONG_TIN'; end if;
  insert into loai_tai_lieu(ten,nguoi_tao) values(g,toi()) on conflict(ten_kd) do nothing returning ma into m;
  if m is null then select ma into m from loai_tai_lieu where ten_kd=khong_dau(g); return m; end if;
  insert into nhat_ky(nguoi_id,viec,chi_tiet) values(toi(),'loai.them',jsonb_build_object('ma',m,'ten',g)); return m; end $$;
create function sua_loai(m text, t text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare g text:=ten_loai_gon(t); cu text; begin
  if not la_quan_tri() then raise exception 'CHI_QUAN_TRI_VIEN'; end if;
  if khong_dau(g)='' or length(g)>50 then raise exception 'THIEU_THONG_TIN'; end if;
  select ten into cu from loai_tai_lieu where ma=m for update; if cu is null then raise exception 'KHONG_TIM_THAY'; end if;
  begin update loai_tai_lieu set ten=g where ma=m; exception when unique_violation then raise exception 'TRUNG_TEN_LOAI'; end;
  insert into nhat_ky(nguoi_id,viec,chi_tiet) values(toi(),'loai.sua',jsonb_build_object('ma',m,'truoc',cu,'sau',g)); end $$;
create function xoa_loai(m text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare cu text; begin
  if not la_quan_tri() then raise exception 'CHI_QUAN_TRI_VIEN'; end if;
  begin delete from loai_tai_lieu where ma=m returning ten into cu; exception when foreign_key_violation then raise exception 'LOAI_DANG_DUNG'; end;
  if cu is null then raise exception 'KHONG_TIM_THAY'; end if;
  insert into nhat_ky(nguoi_id,viec,chi_tiet) values(toi(),'loai.xoa',jsonb_build_object('ma',m,'ten',cu)); end $$;
-- Chỉ trả số lượng, không lộ tên tài liệu
create function dem_loai() returns table(ma text, so bigint) language plpgsql stable security definer set search_path = public, pg_temp as $$
begin if not la_quan_tri() then raise exception 'CHI_QUAN_TRI_VIEN'; end if;
  return query select l.ma,count(d.id) from loai_tai_lieu l left join tai_lieu d on d.loai=l.ma group by l.ma; end $$;
create function dang_tai_lieu(t text, l text, n uuid, pv pham_vi, duong_dan text, kieu text, chu text, mt text default '', tk text default '',
  cac_phong uuid[] default '{}', cac_nguoi uuid[] default '{}', soan text default null, tu_nhap uuid default null)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare i uuid:=gen_random_uuid(); m uuid:=gen_random_uuid(); begin
  if not dang_duoc(toi(),n) then raise exception 'KHONG_CO_QUYEN'; end if;
  if trim(coalesce(t,''))='' or l is null or duong_dan is null then raise exception 'THIEU_THONG_TIN'; end if;
  if not exists(select 1 from loai_tai_lieu where ma=l) then raise exception 'KHONG_CO_LOAI'; end if;
  if pv is null then raise exception 'CHUA_CHON_PHAM_VI'; end if;
  if pv<>'chung' and cardinality(cac_phong)+cardinality(cac_nguoi)=0 then raise exception 'CHUA_CHON_NGUOI_XEM'; end if;
  if pv='bao_mat' and kieu<>'pdf' then raise exception 'BAO_MAT_CHI_NHAN_PDF'; end if;
  insert into tai_lieu(id,ten,loai,mo_ta,tu_khoa,phong_id,pham_vi,phu_trach_id,ban_hieu_luc_id)
    values(i,trim(t),l,mt,tk,n,pv,toi(),m);
  insert into phien_ban(id,tai_lieu_id,so,duong_dan_file,loai_file,chu_trong_file,doi_gi,nguoi_dang,noi_dung_soan) values(m,i,1,duong_dan,kieu,chu,'Bản đầu tiên',toi(),soan);
  if pv<>'chung' then perform dat_duoc_xem(i,cac_phong,cac_nguoi); end if;
  insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phien_ban_id,phong_id) values(toi(),'tai_lieu.dang',i,m,n);
  delete from ban_nhap where id=tu_nhap and nguoi_id=toi();   -- đăng xong thì bản nháp mất, cùng một giao dịch
  return i; end $$;
-- bn trống: tạo mới. Lưu nháp không đòi mục bắt buộc, chỉ cần có tên, nội dung hoặc file
create function luu_ban_nhap(bn uuid, t text, l text, n uuid, pv pham_vi, soan text default null, duong_dan text default null, kieu text default null,
  mt text default '', tk text default '', cac_phong uuid[] default '{}', cac_nguoi uuid[] default '{}') returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare i uuid; begin
  if toi() is null then raise exception 'KHONG_CO_QUYEN'; end if;
  if trim(coalesce(t,''))='' and trim(coalesce(soan,''))='' and duong_dan is null then raise exception 'BAN_NHAP_TRONG'; end if;
  if n is not null and not dang_duoc(toi(),n) then raise exception 'KHONG_CO_QUYEN'; end if;
  if bn is null then
    insert into ban_nhap(nguoi_id,ten,loai,mo_ta,tu_khoa,phong_id,pham_vi,phong_xem,nguoi_xem,noi_dung_soan,duong_dan_file,loai_file)
      values(toi(),trim(coalesce(t,'')),l,mt,tk,n,pv,cac_phong,cac_nguoi,soan,duong_dan,kieu) returning id into i;
  else
    update ban_nhap set ten=trim(coalesce(t,'')),loai=l,mo_ta=mt,tu_khoa=tk,phong_id=n,pham_vi=pv,phong_xem=cac_phong,nguoi_xem=cac_nguoi,noi_dung_soan=soan,
      duong_dan_file=duong_dan,loai_file=kieu,luc=now() where id=bn and nguoi_id=toi() returning id into i;
    if i is null then raise exception 'KHONG_TIM_THAY'; end if;
  end if;
  return i; end $$;
create function xoa_ban_nhap(bn uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin delete from ban_nhap where id=bn and nguoi_id=toi(); if not found then raise exception 'KHONG_TIM_THAY'; end if; end $$;
create function lay_lai_ban(pb uuid, ban_dang_thay uuid, bao boolean default true) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare p phien_ban; begin
  select * into p from phien_ban where id=pb;
  if p.id is null or not nguoi_xem_duoc(toi(),p.tai_lieu_id) then raise exception 'KHONG_TIM_THAY'; end if;
  return thay_ban(p.tai_lieu_id,ban_dang_thay,p.duong_dan_file,p.loai_file,p.chu_trong_file,'Lấy lại bản '||p.so,bao,p.noi_dung_soan); end $$;
-- Phòng của tài liệu khi sửa: phòng mình đăng được. Quản trị viên giữ được phòng cũ của tài liệu
create function kiem_phong(tl uuid, n uuid) returns void language plpgsql stable security definer set search_path = public, pg_temp as $$
begin if n is null or not (dang_duoc(toi(),n) or (la_quan_tri() and exists(select 1 from phong g where g.id=n and (not g.rieng_tu or n=(select phong_id from tai_lieu where id=tl)))))
  then raise exception 'CHUA_CHON_PHONG'; end if; end $$;
create function quyen_sua(tl uuid) returns tai_lieu language plpgsql stable security definer set search_path = public, pg_temp as $$
declare d tai_lieu; begin
  select * into d from tai_lieu where id=tl;
  if d.id is null or not nguoi_xem_duoc(toi(),tl) then raise exception 'KHONG_TIM_THAY'; end if;
  if not sua_duoc(tl) then raise exception 'KHONG_CO_QUYEN'; end if;
  return d; end $$;
-- Lưu thay đổi: chưa ai thấy, chưa ai được báo. ban_dang_sua là bản người sửa đang nhìn, lan_truoc là số lần lưu đang nhìn thấy (0 nếu chưa có)
create function luu_sua_doi(tl uuid, ban_dang_sua uuid, t text, l text, n uuid, pv pham_vi, soan text default null, duong_dan text default null, kieu text default null, chu text default '',
  mt text default '', tk text default '', cac_phong uuid[] default '{}', cac_nguoi uuid[] default '{}', cau_doi text default '', lan_truoc int default 0) returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; p phien_ban; c sua_doi; doi boolean; k int; begin
  perform 1 from tai_lieu where id=tl for update; d:=quyen_sua(tl); select * into p from phien_ban where id=d.ban_hieu_luc_id;
  if trim(coalesce(t,''))='' or l is null or pv is null then raise exception 'THIEU_THONG_TIN'; end if;
  perform kiem_phong(tl,n);
  if ban_dang_sua<>d.ban_hieu_luc_id then raise exception 'DA_CO_BAN_MOI'; end if;
  select * into c from sua_doi where tai_lieu_id=tl;
  if c.tai_lieu_id is not null and c.nguoi_id<>toi() and c.lan<>lan_truoc then raise exception 'DA_CO_NGUOI_LUU' using detail=(select ten from nguoi_dung where id=c.nguoi_id)||' đã lưu lúc '||to_char(c.luc at time zone 'Asia/Ho_Chi_Minh','HH24:MI, DD/MM/YYYY'); end if;
  doi:=(duong_dan is not null and duong_dan<>p.duong_dan_file) or (soan is not null and soan is distinct from p.noi_dung_soan);
  insert into sua_doi(tai_lieu_id,nguoi_id,dua_tren_ban,ten,loai,mo_ta,tu_khoa,phong_id,pham_vi,phong_xem,nguoi_xem,doi_noi_dung,noi_dung_soan,duong_dan_file,loai_file,chu_trong_file,doi_gi)
    values(tl,toi(),ban_dang_sua,trim(t),l,mt,tk,n,pv,cac_phong,cac_nguoi,doi,soan,duong_dan,kieu,chu,trim(coalesce(cau_doi,'')))
  on conflict(tai_lieu_id) do update set nguoi_id=excluded.nguoi_id,dua_tren_ban=excluded.dua_tren_ban,lan=sua_doi.lan+1,ten=excluded.ten,loai=excluded.loai,mo_ta=excluded.mo_ta,tu_khoa=excluded.tu_khoa,
    phong_id=excluded.phong_id,pham_vi=excluded.pham_vi,phong_xem=excluded.phong_xem,nguoi_xem=excluded.nguoi_xem,doi_noi_dung=excluded.doi_noi_dung,noi_dung_soan=excluded.noi_dung_soan,
    duong_dan_file=excluded.duong_dan_file,loai_file=excluded.loai_file,chu_trong_file=excluded.chu_trong_file,doi_gi=excluded.doi_gi,luc=now() returning lan into k;
  return k; end $$;
create function bo_sua_doi(tl uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin perform quyen_sua(tl); delete from sua_doi where tai_lieu_id=tl; if not found then raise exception 'KHONG_TIM_THAY'; end if; end $$;
-- Xuất bản thay đổi, trong một giao dịch. Đổi nội dung: có phiên bản mới và báo mọi người. Chỉ đổi thông tin: không có phiên bản mới, không báo ai, trả về NULL
-- Tài liệu viết trong app: máy chủ tạo file từ chữ đã lưu rồi truyền đường dẫn vào đây
create function xuat_ban_sua_doi(tl uuid, duong_dan text default null, kieu text default null, chu text default null, bao boolean default true) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; c sua_doi; f text; lf text; v uuid; doi_xem boolean; begin
  perform 1 from tai_lieu where id=tl for update; d:=quyen_sua(tl);
  select * into c from sua_doi where tai_lieu_id=tl for update; if c.tai_lieu_id is null then raise exception 'KHONG_CO_THAY_DOI'; end if;
  f:=coalesce(duong_dan,c.duong_dan_file); lf:=coalesce(kieu,c.loai_file);
  if c.doi_noi_dung and (f is null or lf is null) then raise exception 'THIEU_FILE'; end if;
  if c.doi_noi_dung and c.doi_gi='' then raise exception 'THIEU_CAU_DOI_GI'; end if;
  if c.doi_noi_dung and c.dua_tren_ban<>d.ban_hieu_luc_id then raise exception 'DA_CO_BAN_MOI'; end if;
  if not c.doi_noi_dung then select loai_file into lf from phien_ban where id=d.ban_hieu_luc_id; end if;
  if c.pham_vi='bao_mat' and lf<>'pdf' then raise exception 'BAO_MAT_CHI_NHAN_PDF'; end if;
  perform kiem_phong(tl,c.phong_id);   -- phòng có thể vừa chuyển sang riêng tư sau khi lưu
  if c.phong_id<>d.phong_id then
    if not dang_duoc(d.phu_trach_id,c.phong_id) then raise exception 'NGUOI_KHONG_PHU_HOP'; end if; end if;   -- người viết phải đăng được vào phòng mới
  doi_xem:=c.pham_vi<>d.pham_vi or (c.pham_vi<>'chung' and (array(select x.phong_id from duoc_xem x where x.tai_lieu_id=tl and x.phong_id is not null order by 1)<>array(select distinct x from unnest(c.phong_xem) x order by 1)
    or array(select x.nguoi_id from duoc_xem x where x.tai_lieu_id=tl and x.nguoi_id is not null order by 1)<>array(select distinct x from unnest(c.nguoi_xem) x order by 1)));
  if doi_xem then
    if not quyet_nguoi_xem(tl) then raise exception 'KHONG_CO_QUYEN'; end if;
    if c.pham_vi<>'chung' and cardinality(c.phong_xem)+cardinality(c.nguoi_xem)=0 then raise exception 'CHUA_CHON_NGUOI_XEM'; end if;
    perform dat_duoc_xem(tl,case when c.pham_vi='chung' then '{}' else c.phong_xem end,case when c.pham_vi='chung' then '{}' else c.nguoi_xem end);
    insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id,chi_tiet) values(toi(),'tai_lieu.doi_pham_vi',tl,c.phong_id,jsonb_build_object('tu',d.pham_vi,'sang',c.pham_vi,'phong',c.phong_xem,'nguoi',c.nguoi_xem)); end if;
  update tai_lieu set ten=c.ten,loai=c.loai,mo_ta=c.mo_ta,tu_khoa=c.tu_khoa,phong_id=c.phong_id,pham_vi=c.pham_vi where id=tl;
  insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id,chi_tiet) values(toi(),'tai_lieu.sua',tl,c.phong_id,jsonb_build_object('ten_cu',d.ten,'phong_cu',d.phong_id,'doi_noi_dung',c.doi_noi_dung));
  if c.doi_noi_dung then v:=thay_ban(tl,d.ban_hieu_luc_id,f,lf,coalesce(chu,c.chu_trong_file),c.doi_gi,bao,c.noi_dung_soan); end if;
  delete from sua_doi where tai_lieu_id=tl;
  return v; end $$;
create function dat_nguoi_nhan(tl uuid, m muc_bao, cac_phong uuid[], cac_nguoi uuid[]) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin perform quyen_sua(tl); delete from danh_sach_nhan where tai_lieu_id=tl and muc=m;
  insert into danh_sach_nhan(tai_lieu_id,phong_id,muc) select tl,x,m from unnest(cac_phong) x;
  insert into danh_sach_nhan(tai_lieu_id,nguoi_id,muc) select tl,x,m from unnest(cac_nguoi) x; end $$;
create function tien_do(tl uuid, pb uuid default null) returns table(nguoi_id uuid, ten text, xac_nhan_luc timestamptz, nhac_luc timestamptz) language plpgsql stable security definer
  set search_path = public, pg_temp as $$
#variable_conflict use_column
declare d tai_lieu:=quyen_sua(tl); begin return query
  select n.id,n.ten,x.luc,b.nhac_luc from thong_bao b join nguoi_dung n on n.id=b.nguoi_id
    left join xac_nhan x on x.nguoi_id=n.id and x.phien_ban_id=b.phien_ban_id
  where b.tai_lieu_id=tl and b.phien_ban_id=coalesce(pb,d.ban_hieu_luc_id) and b.muc='can_xac_nhan' and nguoi_xem_duoc(n.id,tl) order by x.luc nulls first,n.ten; end $$;
create function nhac(tl uuid) returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu:=quyen_sua(tl); c int; begin
  update thong_bao b set nhac_luc=now(), da_xem=false where b.phien_ban_id=d.ban_hieu_luc_id and b.muc='can_xac_nhan'
    and (b.nhac_luc is null or b.nhac_luc<now()-interval '24 hours') and nguoi_xem_duoc(b.nguoi_id,tl)
    and not exists(select 1 from xac_nhan x where x.nguoi_id=b.nguoi_id and x.phien_ban_id=b.phien_ban_id);
  get diagnostics c=row_count; return c; end $$;
create unique index mot_ma_mot_luot on nhat_ky(ma_truy_vet);
create function ma_moi() returns text language plpgsql volatile set search_path = public, pg_temp as $$   -- 6 ký tự, bỏ các chữ số dễ nhầm như 0/O, 1/I
declare c text:='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; k text; begin loop
  k:=(select string_agg(substr(c,1+(get_byte(decode(replace(gen_random_uuid()::text,'-',''),'hex'),i)&31),1),'') from unnest(array[0,1,2,3,4,5]) i);
  exit when not exists(select 1 from nhat_ky where ma_truy_vet=k); end loop; return k; end $$;
create function so_nguoi_xem(tl uuid) returns int language plpgsql stable security definer set search_path = public, pg_temp as $$
begin perform quyen_sua(tl); return (select count(distinct nguoi_id) from luot_xem where tai_lieu_id=tl); end $$;
create function so_nguoi_bao(tl uuid) returns int language plpgsql stable security definer set search_path = public, pg_temp as $$
declare d tai_lieu:=quyen_sua(tl); begin return (select count(*) from thong_bao where phien_ban_id=d.ban_hieu_luc_id and loai='ban_moi'); end $$;
-- Xóa tài liệu: chuyển sang chưa xuất bản, giữ đủ phiên bản và người xem. Không có xóa vĩnh viễn. Chỉ người từng được báo về tài liệu nhận tin tài liệu không còn hiệu lực, người chỉ tự mở thì không
create function xoa_bai(tl uuid, vi_sao text default '') returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; v text:=trim(coalesce(vi_sao,'')); begin
  select * into d from tai_lieu where id=tl for update;
  if d.id is null or not nguoi_xem_duoc(toi(),tl) then raise exception 'KHONG_TIM_THAY'; end if;
  if not xoa_bai_duoc(tl) then raise exception 'KHONG_CO_QUYEN'; end if;
  if d.phu_trach_id<>toi() and v='' then raise exception 'THIEU_LY_DO'; end if;
  insert into thong_bao(nguoi_id,loai,tai_lieu_id,phong_id,noi_dung) select u,'het_hieu_luc',tl,d.phong_id,d.ten from (select distinct nguoi_id u from thong_bao where tai_lieu_id=tl and loai='ban_moi') x
    where u not in (toi(),d.phu_trach_id) and nguoi_xem_duoc(u,tl);
  update tai_lieu set trang_thai='chua_xuat_ban', nguoi_xoa=toi(), xoa_luc=now(), ly_do_xoa=v where id=tl;
  update phien_xem set dong_luc=now() where tai_lieu_id=tl and dong_luc is null and het_luc>now();
  -- Thông báo không gắn tai_lieu_id, vì thông báo của tài liệu chưa xuất bản bị ẩn
  if d.phu_trach_id<>toi() then insert into thong_bao(nguoi_id,loai,phong_id,cau) values(d.phu_trach_id,'xoa_bai',d.phong_id,jsonb_build_object('ma','xoa_tai_lieu','nguoi',(select ten from nguoi_dung where id=toi()),'ten',d.ten,'ly_do',v)); end if;
  insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id,chi_tiet) values(toi(),'tai_lieu.xoa',tl,d.phong_id,jsonb_build_object('ly_do',v)); end $$;
-- Tài liệu đã xóa: chỉ người viết thấy. dang_lai: 'ngay' (tự xóa), 'can_xac_nhan' (người khác xóa), 'dang_cho' (đã gửi đề nghị)
create function kho_luu_tru() returns table(id uuid, ten text, loai text, phong_id uuid, pham_vi pham_vi, nguoi_xoa text, xoa_luc timestamptz, ly_do text, dang_lai text)
language sql stable security definer set search_path = public, pg_temp as $$
  select d.id,d.ten,d.loai,d.phong_id,d.pham_vi,x.ten,d.xoa_luc,d.ly_do_xoa,case when d.nguoi_xoa=toi() then 'ngay' when d.xin_dang_lai_luc is null then 'can_xac_nhan' else 'dang_cho' end
  from tai_lieu d join phong g on g.id=d.phong_id and g.xoa_luc is null join nguoi_dung x on x.id=d.nguoi_xoa
  where toi() is not null and d.trang_thai='chua_xuat_ban' and d.phu_trach_id=toi() order by d.xoa_luc desc $$;
-- Xem lại nội dung trong kho. Tài liệu Bảo mật cao phải đăng lại rồi mới mở, để lượt mở nào cũng có nhật ký
create function mo_kho(tl uuid) returns table(duong_dan_file text, loai_file text, noi_dung_soan text) language plpgsql stable security definer set search_path = public, pg_temp as $$
declare k record; begin
  select x.pham_vi into k from kho_luu_tru() x where x.id=tl; if not found then raise exception 'KHONG_TIM_THAY'; end if;
  if k.pham_vi='bao_mat' then raise exception 'BAO_MAT_TRONG_KHO'; end if;
  return query select p.duong_dan_file,p.loai_file,p.noi_dung_soan from phien_ban p join tai_lieu d on d.ban_hieu_luc_id=p.id where d.id=tl; end $$;
create function thuc_dang_lai(tl uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$   -- hàm phụ, không cấp cho người dùng gọi
begin
  update tai_lieu set trang_thai='xuat_ban', nguoi_xoa=null, xoa_luc=null, ly_do_xoa='', xin_dang_lai_luc=null where id=tl;
  delete from thong_bao where tai_lieu_id=tl and loai='het_hieu_luc';
  insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id) select toi(),'tai_lieu.dang_lai',id,phong_id from tai_lieu where id=tl; end $$;
-- Người viết bấm đăng lại. Tự xóa thì đăng ngay, trả về true. Người khác xóa thì gửi đề nghị cho người đó, trả về false
create function dang_lai(tl uuid) returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare k text; begin
  perform 1 from tai_lieu where id=tl for update;
  select x.dang_lai into k from kho_luu_tru() x where x.id=tl; if k is null then raise exception 'KHONG_TIM_THAY'; end if;
  if k='ngay' then perform thuc_dang_lai(tl); return true; end if;
  if k='dang_cho' then raise exception 'DA_CO_DE_NGHI'; end if;
  update tai_lieu set xin_dang_lai_luc=now() where id=tl; return false; end $$;
create function huy_dang_lai(tl uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin update tai_lieu set xin_dang_lai_luc=null where id=tl and phu_trach_id=toi() and xin_dang_lai_luc is not null; if not found then raise exception 'KHONG_TIM_THAY'; end if; end $$;
create function xac_nhan_dang_lai(tl uuid, dong_y boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; begin
  select * into d from tai_lieu where id=tl for update;
  if d.id is null or not xac_nhan_dang_lai_duoc(tl) or not exists(select 1 from phong where id=d.phong_id and xoa_luc is null) then raise exception 'KHONG_TIM_THAY'; end if;
  if d.xin_dang_lai_luc is null then raise exception 'DE_NGHI_DA_XONG'; end if;
  if dong_y then perform thuc_dang_lai(tl); else update tai_lieu set xin_dang_lai_luc=null where id=tl;
    insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id) values(toi(),'tai_lieu.tu_choi_dang_lai',tl,d.phong_id); end if;
  if d.phu_trach_id<>toi() then insert into thong_bao(nguoi_id,loai,phong_id,cau) values(d.phu_trach_id,'dang_lai',d.phong_id,jsonb_build_object('ma',case when dong_y then 'dong_y_dang_lai' else 'tu_choi_dang_lai' end,'nguoi',(select ten from nguoi_dung where id=toi()),'ten',d.ten)); end if; end $$;
-- Tài liệu đang chờ chọn người phụ trách mới. Quản trị viên thấy ở mọi phòng, tên tài liệu mà mình không được xem thì để trống
create function bai_cho_giao() returns table(id uuid, ten text, phong_id uuid, nguoi_cu text) language sql stable security definer set search_path = public, pg_temp as $$
  select d.id,case when nguoi_xem_duoc(toi(),d.id) then d.ten else null end,d.phong_id,n.ten from tai_lieu d join phong g on g.id=d.phong_id and g.xoa_luc is null join nguoi_dung n on n.id=d.cho_giao_lai_tu
  where toi() is not null and d.trang_thai='xuat_ban' and quan_ly_phong(d.phong_id) order by d.ten $$;
create function giao_phu_trach(tl uuid, u uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; begin
  select * into d from tai_lieu where id=tl and trang_thai='xuat_ban' for update;
  if d.id is null or not (nguoi_xem_duoc(toi(),tl) or la_quan_tri()) then raise exception 'KHONG_TIM_THAY'; end if;
  if not quan_ly_phong(d.phong_id) then raise exception 'KHONG_CO_QUYEN'; end if;
  if u=toi() and not nguoi_xem_duoc(u,tl) then raise exception 'NGUOI_KHONG_PHU_HOP'; end if;   -- quản trị viên không tự giao tài liệu kín cho mình để đọc
  if not exists(select 1 from thanh_vien m join nguoi_dung n on n.id=m.nguoi_id where m.phong_id=d.phong_id and m.nguoi_id=u and n.trang_thai='dang_dung')
    then raise exception 'NGUOI_KHONG_PHU_HOP'; end if;
  update tai_lieu set phu_trach_id=u, cho_giao_lai_tu=null where id=tl;
  if u<>toi() then insert into thong_bao(nguoi_id,loai,tai_lieu_id,cau) values(u,'phu_trach',tl,jsonb_build_object('ma','phu_trach_moi')); end if;
  insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phong_id,chi_tiet) values(toi(),'tai_lieu.giao_phu_trach',tl,d.phong_id,jsonb_build_object('nguoi',u)); end $$;
create function gui_bao(tl uuid, n uuid, nd text) returns void language plpgsql security definer set search_path = public, pg_temp as $$   -- tl trống nghĩa là báo thiếu
declare d tai_lieu; begin
  if toi() is null or (tl is not null and not nguoi_xem_duoc(toi(),tl)) then raise exception 'KHONG_TIM_THAY'; end if;
  if trim(coalesce(nd,''))='' then raise exception 'THIEU_NOI_DUNG'; end if;
  if tl is null and not exists(select 1 from phong where id=n and xoa_luc is null and thay_phong(id)) then raise exception 'KHONG_TIM_THAY'; end if;
  select * into d from tai_lieu where id=tl;
  insert into bao_sai(tai_lieu_id,phong_id,nguoi_bao,noi_dung) values(tl,coalesce(d.phong_id,n),toi(),left(trim(nd),500));
  if tl is not null then insert into thong_bao(nguoi_id,loai,tai_lieu_id,noi_dung) values(d.phu_trach_id,'bao_sai',tl,left(trim(nd),500));
  else perform bao_truong_phong(n,'bao_thieu',left(trim(nd),500)); end if; end $$;
create function xu_ly_bao(b uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin update bao_sai x set da_xu_ly=true where id=b and (vai_tro_cua_toi(phong_id)='truong_phong' or exists(select 1 from tai_lieu d where d.id=x.tai_lieu_id
    and d.phu_trach_id=toi() and nguoi_xem_duoc(toi(),d.id))); if not found then raise exception 'KHONG_TIM_THAY'; end if; end $$;
create function bao_ho_so_sai(nd text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin if not exists(select 1 from ho_so_cua_toi() h where h.trang_thai='cho_xac_nhan') then raise exception 'KHONG_CO_QUYEN'; end if;
  insert into ho_so_sai(nguoi_id,noi_dung) values(auth.uid(),left(trim(nd),500)) on conflict(nguoi_id) do update set noi_dung=excluded.noi_dung, luc=now();
  insert into thong_bao(nguoi_id,loai,cau) select m.nguoi_id,'ho_so_sai',jsonb_build_object('ma','sai_thong_tin','nguoi',(select ten from nguoi_dung where id=auth.uid()),'noi_dung',left(trim(nd),500))
    from thanh_vien m join phong g on g.id=m.phong_id and g.la_nhan_su join nguoi_dung n on n.id=m.nguoi_id and n.trang_thai='dang_dung'; end $$;
create function sap_doc_truoc(n uuid, ds uuid[]) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare giu uuid[]; begin if not quan_ly_phong(n) then raise exception 'KHONG_CO_QUYEN'; end if;
  if exists(select 1 from unnest(ds) x where not nguoi_xem_duoc(toi(),x)) then raise exception 'KHONG_TIM_THAY'; end if;
  -- Tài liệu người sắp không được xem thì giữ lại ở cuối, để không bị mất mà không hay
  giu:=array(select t.tai_lieu_id from doc_truoc t where t.phong_id=n and not nguoi_xem_duoc(toi(),t.tai_lieu_id) order by t.thu_tu);
  delete from doc_truoc where phong_id=n; insert into doc_truoc select n,x,i from unnest(ds||giu) with ordinality a(x,i); end $$;
create function dat_gioi_thieu(n uuid, t text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin if not quan_ly_phong(n) then raise exception 'KHONG_CO_QUYEN'; end if; update phong set gioi_thieu=left(trim(t),300) where id=n; end $$;
create function ghi_luot_mo(tl uuid, pb uuid default null) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare d tai_lieu; ma text; v uuid; begin
  if not nguoi_xem_duoc(toi(),tl) or toi() is null then raise exception 'KHONG_TIM_THAY'; end if;
  select * into d from tai_lieu where id=tl; v:=coalesce(pb,d.ban_hieu_luc_id);
  if v<>d.ban_hieu_luc_id then                                              -- bản cũ: chỉ người sửa được, không tính là lượt xem
    if not sua_duoc(tl) or not exists(select 1 from phien_ban where id=v and tai_lieu_id=tl)
      then raise exception 'KHONG_TIM_THAY'; end if;
  else insert into luot_xem(nguoi_id,phien_ban_id,tai_lieu_id) values(toi(),v,tl) on conflict(nguoi_id,phien_ban_id) do update set luc=now(); end if;
  if d.pham_vi='bao_mat' then ma:=ma_moi();                                  -- chỉ tài liệu Bảo mật cao mới ghi nhật ký và có mã
    insert into nhat_ky(nguoi_id,viec,tai_lieu_id,phien_ban_id,phong_id,ma_truy_vet) values(toi(),'tai_lieu.mo',tl,v,d.phong_id,ma);
    update phien_xem set dong_luc=now() where nguoi_id=toi() and tai_lieu_id=tl and dong_luc is null and het_luc>now();
    insert into phien_xem(ma_truy_vet,nguoi_id,tai_lieu_id,phien_ban_id) values(ma,toi(),tl,v);
    if d.phu_trach_id<>toi() then                                            -- báo người phụ trách, mở lại nhiều lần thì chỉ giữ một thông báo chưa xem
      delete from thong_bao b using phien_xem x where b.ma_xem=x.ma_truy_vet and b.nguoi_id=d.phu_trach_id and b.tai_lieu_id=tl and x.nguoi_id=toi() and not b.da_xem;
      insert into thong_bao(nguoi_id,loai,tai_lieu_id,phien_ban_id,ma_xem) values(d.phu_trach_id,'dang_xem',tl,v,ma); end if; end if;
  return ma; end $$;
-- File Bảo mật cao chỉ được trả trong phiên xem còn hạn của chính người đó. Hết 15 phút thì phải mở lại, có mã mới
create function kiem_ma(m text, pb uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as
$$ select exists(select 1 from phien_xem where ma_truy_vet=m and phien_ban_id=pb and nguoi_id=toi() and dong_luc is null and het_luc>now() and nguoi_xem_duoc(toi(),tai_lieu_id)) $$;
create function dong_xem(m text) returns void language sql security definer set search_path = public, pg_temp as
$$ update phien_xem set dong_luc=now() where ma_truy_vet=m and nguoi_id=toi() and dong_luc is null and het_luc>now() $$;
create function dang_xem(tl uuid) returns table(ten text, so int, mo_luc timestamptz, het_luc timestamptz, ma_truy_vet text) language plpgsql stable security definer
  set search_path = public, pg_temp as $$
#variable_conflict use_column
begin
  if toi() is null or not nguoi_xem_duoc(toi(),tl) then raise exception 'KHONG_TIM_THAY'; end if;
  if not quyet_nguoi_xem(tl) then raise exception 'KHONG_CO_QUYEN'; end if;
  return query select n.ten,p.so,x.mo_luc,x.het_luc,x.ma_truy_vet from phien_xem x join nguoi_dung n on n.id=x.nguoi_id and n.trang_thai='dang_dung' join phien_ban p on p.id=x.phien_ban_id
    where x.tai_lieu_id=tl and x.dong_luc is null and x.het_luc>now() and nguoi_xem_duoc(x.nguoi_id,tl) order by x.mo_luc desc; end $$;

create function danh_dau_da_xem() returns void language sql security definer set search_path = public, pg_temp as
$$ update thong_bao set da_xem=true where nguoi_id=toi() and not da_xem $$;
-- Khối tài liệu viết ghi các phòng được xem. Chỉ trả lời cho người xem được tài liệu, không nêu tên từng người được chọn riêng
create function phong_duoc_xem(t uuid) returns text[] language sql stable security definer set search_path = public, pg_temp as $$
  select case when toi() is not null and nguoi_xem_duoc(toi(),t) then array(select g.ten from duoc_xem x join phong g on g.id=x.phong_id and g.xoa_luc is null where x.tai_lieu_id=t and thay_phong(g.id) order by g.ten) else '{}' end $$;
-- Danh sách tài liệu: bản đang dùng mới nhất ở trên, tìm theo tên tài liệu, người viết, từ khóa, lọc theo phòng và loại, chia trang. Chạy bằng quyền người gọi
-- ngay là ngày của bản đang dùng: so=1 thì ghi "Đăng", từ 2 trở đi ghi "Cập nhật". tong là số tài liệu khớp trên mọi trang
-- Tài liệu Chung của phòng riêng tư: người ngoài nhận phong_id, phong, mau trống, app chỉ ghi tên người viết
create function danh_sach_bai(cau text default '', loc_phong uuid default null, loc_loai text default null, trang int default 1, moi_trang int default 10)
returns table(id uuid, ten text, nguoi_viet text, phong_id uuid, phong text, mau text, loai text, pham_vi pham_vi, phong_xem text[], so int, ngay timestamptz, tong bigint)
language sql stable security invoker set search_path = public, pg_temp as $$
  with q as (select khong_dau(cau) q),
  d as (select t.id,t.ten,n.ten nv,g.id phong_id,g.ten ng,g.mau,l.ten lo,t.pham_vi,p.so,p.luc,count(*) over() tong
    from tai_lieu t cross join q join phien_ban p on p.id=t.ban_hieu_luc_id join nguoi_dung n on n.id=t.phu_trach_id left join phong g on g.id=t.phong_id join loai_tai_lieu l on l.ma=t.loai
    where (loc_phong is null or g.id=loc_phong) and (loc_loai is null or t.loai=loc_loai)
      and (q='' or position(q in t.ten_kd)>0 or position(q in t.tu_khoa_kd)>0 or position(q in t.mo_ta_kd)>0 or position(q in khong_dau(n.ten))>0)
    order by p.luc desc,t.id limit least(greatest(moi_trang,1),50) offset (greatest(trang,1)-1)*least(greatest(moi_trang,1),50))
  select d.id,d.ten,nv,d.phong_id,ng,d.mau,lo,d.pham_vi,case when d.pham_vi='chung' then '{}'::text[] else phong_duoc_xem(d.id) end,d.so,d.luc,d.tong from d order by d.luc desc,d.id $$;
-- Số tài liệu chưa đọc trên thẻ phòng: tài liệu trong Đọc trước chưa mở, và thông báo quan trọng chưa xác nhận. Mỗi tài liệu đếm một lần
create function dem_chua_doc() returns table(phong_id uuid, so bigint) language sql stable security definer set search_path = public, pg_temp as $$
  with no as (select b.tai_lieu_id t from thong_bao b join tai_lieu d on d.id=b.tai_lieu_id and d.ban_hieu_luc_id=b.phien_ban_id
      where b.nguoi_id=toi() and b.muc='can_xac_nhan' and not exists(select 1 from xac_nhan x where x.nguoi_id=toi() and x.phien_ban_id=b.phien_ban_id)),
  c as (select r.phong_id n,r.tai_lieu_id t from doc_truoc r join tai_lieu d on d.id=r.tai_lieu_id where not exists(select 1 from luot_xem l where l.nguoi_id=toi() and l.phien_ban_id=d.ban_hieu_luc_id) or d.id in (select t from no)
    union select d.phong_id,d.id from tai_lieu d where d.id in (select t from no))
  select m.phong_id,count(c.t) from thanh_vien m join phong g on g.id=m.phong_id and g.xoa_luc is null left join c on c.n=m.phong_id and nguoi_xem_duoc(toi(),c.t) where m.nguoi_id=toi() group by m.phong_id $$;
create function ghi_tu_khong_co(t text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin if toi() is null or length(khong_dau(t))<2 then return; end if;
  insert into tu_khong_co(tu,hien) values(left(khong_dau(t),100),left(trim(t),100)) on conflict(tu) do update set so_lan=tu_khong_co.so_lan+1, lan_cuoi=now(); end $$;

-- Ngày đăng lần đầu, hiện ở thông báo thay đổi. Người đọc không xem được bản cũ nên hỏi qua hàm này, chỉ trả về ngày
create function dang_luc(t uuid) returns timestamptz language sql stable security definer set search_path = public, pg_temp as $$ select min(p.luc) from phien_ban p where p.tai_lieu_id=t and toi() is not null and nguoi_xem_duoc(toi(),t) $$;
-- Supabase tự cấp quyền gọi hàm mới cho authenticated, nên phải thu lại hết rồi mới cấp từng hàm
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function dang_luc(uuid), dat_ngon_ngu(text), cau_chu(jsonb,text), them_phong(text,text,text,boolean), sua_phong(uuid,text,text,text,boolean), thay_phong(uuid), phong_con(uuid), xoa_phong(uuid,text), dong_y_xoa_phong(uuid), dung_xoa_phong(uuid), cho_toi_dong_y(), khoi_phuc_phong(uuid,text),
  dong_xem(text), dang_xem(uuid), toi(), vai_tro_cua_toi(uuid), la_quan_tri(), khong_dau(text), lech(text,text), tim(text,uuid,text),
  sua_duoc(uuid), quyet_nguoi_xem(uuid), la_nhan_su(), quan_ly_thanh_vien(), sua_duoc_nguoi(uuid), xem_duoc(uuid), khoi_phuc_thanh_vien(uuid),
  thay_ban(uuid,uuid,text,text,text,text,boolean,text), xac_nhan_da_doc(uuid), doi_pham_vi(uuid,pham_vi,uuid[],uuid[]), dat_vai_tro(uuid,uuid,vai_tro,boolean), duyet_truong_phong(uuid,boolean), dua_khoi_phong(uuid,uuid), duyet_nhan_su(), quan_ly_phong(uuid), sua_thong_tin(text,date,text,text,text), xoa_thanh_vien(uuid,text), dong_y_xoa_thanh_vien(uuid), dung_xoa_thanh_vien(uuid), truong_phong_cua(uuid,uuid),
  xoa_bai(uuid,text), xoa_bai_duoc(uuid), kho_luu_tru(), mo_kho(uuid), dang_lai(uuid), huy_dang_lai(uuid), xac_nhan_dang_lai(uuid,boolean), bai_cho_giao(),
  luu_sua_doi(uuid,uuid,text,text,uuid,pham_vi,text,text,text,text,text,text,uuid[],uuid[],text,int), bo_sua_doi(uuid), xuat_ban_sua_doi(uuid,text,text,text,boolean), phong_duoc_xem(uuid), danh_sach_bai(text,uuid,text,int,int), dem_chua_doc(),
  mo_phien(), dong_phien(), ho_so_cua_toi(), tao_ho_so(uuid,text,text,uuid[],vai_tro[]), cap_lai_mat_khau(uuid), dat_quan_tri(uuid,boolean),
  dang_tai_lieu(text,text,uuid,pham_vi,text,text,text,text,text,uuid[],uuid[],text,uuid), luu_ban_nhap(uuid,text,text,uuid,pham_vi,text,text,text,text,text,uuid[],uuid[]), xoa_ban_nhap(uuid), them_loai(text), sua_loai(text,text), xoa_loai(text), dem_loai(), lay_lai_ban(uuid,uuid,boolean), dat_nguoi_nhan(uuid,muc_bao,uuid[],uuid[]),
  tien_do(uuid,uuid), so_nguoi_xem(uuid), so_nguoi_bao(uuid), giao_phu_trach(uuid,uuid), gui_bao(uuid,uuid,text), xu_ly_bao(uuid), bao_ho_so_sai(text), sua_ten(uuid,text), xu_ly_ho_so_sai(uuid),
  sap_doc_truoc(uuid,uuid[]), dat_gioi_thieu(uuid,text), nhac(uuid), ghi_luot_mo(uuid,uuid), kiem_ma(text,uuid), danh_dau_da_xem(), dong_nghia(text),
  ghi_tu_khong_co(text) to authenticated;
grant all on all tables in schema public to service_role;
grant execute on function cho_dang_nhap(text), ghi_dang_nhap(text,boolean), kich_hoat(uuid), khong_dau(text) to service_role;
