# Database

Sơ đồ: [so-do-database.png](so-do-database.png). Tổng 31 bảng: 26 bảng ở `public`, 5 bảng ở `rieng` (chỉ máy chủ đọc được).

## Các bảng

| Nhóm | Bảng |
|---|---|
| Người | `nguoi_dung`, `thong_tin_ca_nhan`, `phien_dang_nhap`, `dang_nhap_sai`, `ho_so_sai` (báo thông tin chưa đúng) |
| Phòng | `phong`, `thanh_vien`, `doc_truoc` |
| Tài liệu | `tai_lieu`, `phien_ban`, `loai_tai_lieu`, `ban_nhap`, `sua_doi` (thay đổi đã lưu, chưa xuất bản) |
| Ai xem, ai nhận | `duoc_xem`, `danh_sach_nhan` |
| Đọc và thông báo | `thong_bao`, `xac_nhan`, `luot_xem`, `phien_xem` (phiên 15 phút), `bao_sai` |
| Đề nghị | `de_nghi_xoa_phong`, `de_nghi_xoa_thanh_vien`, `de_nghi_truong_phong` |
| Khác | `nhat_ky`, `tu_khong_co`, `tu_dong_nghia` |
| `rieng` | `tai_khoan` (mật khẩu băm), `tep`, `tep_phan`, `khoa`, `cap_nhat` (các bản cập nhật đã chạy) |

Điều cần nhớ:

- `tai_lieu.ban_hieu_luc_id` luôn trỏ tới đúng một phiên bản của chính tài liệu đó.
- `tai_lieu.phu_trach_id` là người viết. `cho_giao_lai_tu` có giá trị khi đang chờ giao cho người mới.
- `trang_thai` là `xuat_ban` hoặc `chua_xuat_ban` (đã xóa). Phòng đã xóa có `xoa_luc`.
- Phòng có `la_chung` là phòng Chung, chỉ có một. Câu đếm hay liệt kê phòng của một người thường phải thêm `and not g.la_chung`. Lỗi `PHONG_CHUNG_CO_DINH` và `PHONG_CHUNG_MUC_CHUNG` do trigger ném ra.
- `thong_bao.cau` lưu mã câu và tên, hiện bằng `cau_chu(cau, ngon_ngu)` theo ngôn ngữ người đọc. Thêm loại tin mới thì sửa cả hàm này.
- `nhat_ky.viec` có tiền tố `tai_lieu.`, `quyen.` hoặc `loai.`. Tiền tố quyết định ai đọc được.

## Thứ tự tạo database lần đầu

`csdl.ts` chạy trong một giao dịch có khóa: `01_gia_lap_supabase.sql` (chỉ khi chưa có schema `auth`), `00_rieng.sql`, `02_luoc_do.sql`, các file `cap-nhat`, tạo khóa ký phiên, rồi nạp dữ liệu mẫu.

| Bản cập nhật | Nội dung |
|---|---|
| `001_chi_muc_va_nhat_ky_tai.sql` | Chỉ mục, `ghi_luot_tai` |
| `002_ban_giao.sql` | Bàn giao khi rời phòng, thay `tam_giao`, `xoa_thanh_vien` và các hàm duyệt |
| `003_thong_bao_da_doc.sql` | `doc_tin`, `doc_tin_cua`, thay `xoa_bai`, `xac_nhan_dang_lai` |
| `004_sua_loi_ra_soat.sql` | Cột `tai_lieu.lan_sua`, `sua_boi`, hàm `kiem_lan_sua` để hai người không ghi đè nhau. Sửa đổi vai trò, khôi phục phòng, tìm kiếm |
| `005_hieu_nang.sql` | `tai_lieu_toi_xem_duoc`: lập danh sách tài liệu xem được một lần cho mỗi câu hỏi, thay chính sách đọc của `tai_lieu` |
| `006_phong_chung.sql` | Cột `phong.la_chung`, phòng Chung và một dòng `thanh_vien` cho mọi người. Trigger thêm người mới vào phòng Chung và chặn mọi thay đổi với phòng này. Thay `tao_ho_so`, `ho_so_cua_toi` |
| `007_nho_tat_thong_bao.sql` | Cột `sua_doi.im_lang`, hàm `dat_im_lang`: nhớ việc tắt Gửi thông báo |
| `008_khoa_bao_mat_cao.sql` | Trigger `giu_bao_mat`, `khop_bao_mat`, thay `doi_pham_vi`, `dat_duoc_xem`: khóa mức xem, người xem và phòng của tài liệu Bảo mật cao |
| `009_tim_du_tu.sql` | Thay `tim`: ra kết quả cả khi các từ người tìm gõ không đứng liền nhau |
| `010_noi_hien_tai_lieu.sql` | `tai_lieu_theo_phong`: tài liệu hiện ở phòng nào. Thay `danh_sach_bai`, `tim`, `dem_chua_doc` để lọc theo hàm này. Bỏ trigger cấm chọn phòng Chung ở `duoc_xem` |
| `011_tai_lieu_mau_cho_phong.sql` | Thêm 19 tài liệu mẫu nội bộ cho năm phòng mẫu. Chỉ thêm. Database mới tạo thì `csdl.ts` chạy lại file này sau `napDuLieuMau` |
| `012_doc_nhanh_hon.sql` | Chỉ làm nhanh hơn, không đổi ai xem được gì: `phong_toi_thay` lập danh sách phòng thấy được một lần cho mỗi câu hỏi và thay chính sách đọc của `phong`, `thanh_vien`. Thay cách viết `toi`, `dem_chua_doc`, `tim`, kết quả giữ nguyên |

## Đổi database đang chạy

1. Thêm `sql/cap-nhat/013_ten_viec.sql`. Tên phải khớp `NNN_chu_so_gach_duoi.sql`, nếu không app bỏ qua file.
2. Viết sao cho dữ liệu đang có vẫn đúng. App cũ còn chạy trong lúc triển khai, nên tránh xóa cột hoặc đổi tên cột trong cùng một lần.
3. Thay hàm bằng `create or replace` với đúng kiểu tham số và kiểu trả về. `create or replace` giữ quyền gọi cũ.
4. Hàm mới theo mẫu dưới.
5. Chạy `npm run test:du-lieu`. Bộ thử nạp cùng các file SQL này.
6. Thử nâng cấp trên một bản có dữ liệu cũ, không chỉ trên database mới tạo.

```sql
create function ten_ham(x uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if toi() is null or not sua_duoc(x) then raise exception 'KHONG_CO_QUYEN'; end if;
  -- việc cần làm
end $$;
revoke execute on function ten_ham(uuid) from public, anon, authenticated;
grant execute on function ten_ham(uuid) to authenticated;
```

Bảng mới cần bật RLS, thu quyền của `anon` và `authenticated`, cấp `select` cho `authenticated`, cấp quyền cho `service_role`, rồi viết chính sách đọc.

Trên Vercel, chỉ bản Production mới chạy cập nhật. Bản xem thử (Preview) dùng chung database với bản thật nên không tự nâng cấp, và mọi thao tác thử ở đó đều ghi vào dữ liệu thật. Cập nhật hỏng thì cả lần đó bị hủy, app chạy tiếp với cấu trúc cũ và ghi lỗi "Chưa cập nhật được cấu trúc database" vào nhật ký máy chủ.

## Tìm kiếm

Hàm `tim()` chấm điểm rồi xếp:

| Khớp | Điểm |
|---|---|
| Đúng cả tên / có trong tên | 100 / 90 |
| Tên, sai một ký tự | 80 |
| Từ khóa | 70 |
| Từ đồng nghĩa, trong tên / trong từ khóa | 69 / 60 |
| Từ khóa, sai một ký tự | 55 |
| Đủ mọi từ trong tên, từ khóa hoặc mô tả, không cần liền nhau | 50 |
| Mô tả | 40 |
| Nội dung file | 20 |

Chỉ chấp nhận sai chính tả và tìm trong nội dung khi gõ từ 5 ký tự.

## Dữ liệu mẫu

41 người, 6 phòng: Dự án Nước sạch, Dự án Thư viện xã (riêng tư), Dự án Trồng rừng, Phòng Hành chính, Phòng Nhân sự, Phòng Tài chính. Bảng tài khoản dùng thử ở [README.md của repo](../../README.md#tài-khoản-dùng-thử).

Đổi `du-lieu-mau.ts` chỉ có tác dụng với database mới tạo. Trên máy, xóa thư mục `.du-lieu` rồi chạy lại. Database online không tự nạp lại.
