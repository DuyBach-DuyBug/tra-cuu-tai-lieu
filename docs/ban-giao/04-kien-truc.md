# Kiến trúc

```
Trình duyệt
  ├─ Trang (Server Component)  → canNguoi() → voiPhien → chính sách RLS → database
  ├─ Thao tác (Server Action)  → lam()/lamTruoc() → voiPhien → hàm SQL tự kiểm tra quyền
  ├─ GET  /api/tep/[pb]        → kiểm tra quyền → dựng PDF hoặc trả file gốc
  ├─ POST /api/tep             → nhận file từng phần 3 MB
  └─ POST /api/dong-xem        → đóng phiên xem Bảo mật cao khi rời trang
```

App chạy cùng một mã ở hai nơi. Có `POSTGRES_URL` hoặc `DATABASE_URL` thì dùng PostgreSQL qua `pg`. Không có thì dùng PGlite, một PostgreSQL chạy ngay trong tiến trình, lưu ở `.du-lieu/csdl-2`.

## Phiên đăng nhập

- App tự xử lý đăng nhập. Mật khẩu băm bằng scrypt ở `rieng.tai_khoan`.
- Cookie `phien` có dạng `mã người.mã phiên.chữ ký`, chỉ máy chủ đọc được, dài 30 ngày. Khóa ký sinh ngẫu nhiên khi tạo database, nằm ở `rieng.khoa`.
- `voiPhien` đặt `request.jwt.claims` và vai trò `authenticated` cho từng giao dịch. Nhờ đó hàm `toi()` và RLS biết ai đang gọi. Dùng được với Transaction pooler của Supabase vì mọi thứ đặt trong phạm vi giao dịch.
- `canNguoi()` đưa người chưa đăng nhập về `/dang-nhap`, người chưa kích hoạt về `/kich-hoat`. `canNguoiCho()` chỉ dành cho trang kích hoạt.

## File quan trọng trong `src/lib`

| File | Việc |
|---|---|
| `csdl.ts` | Kết nối, tạo database lần đầu, chạy cập nhật cấu trúc, `voiPhien`, `voiMayChu` |
| `phien.ts` | Cookie, người đang đăng nhập, số đếm cho menu |
| `lam.ts` | Khung chung của mọi thao tác ghi: kiểm tra phiên và làm việc trong cùng một giao dịch, đổi lỗi thành câu dễ hiểu, làm mới trang |
| `loi.ts` | Bảng mã lỗi sang câu tiếng Việt. SQL dùng `raise exception 'MA_LOI'`. Mã mới phải thêm vào đây |
| `kieu.ts` | Kiểu, nhãn, màu phòng, giới hạn 10 MB, 12 mục một trang |
| `truy-van.ts` | Câu đọc dùng chung |
| `thao-tac.ts` | Thao tác về tài liệu, thông báo, loại, trang phòng |
| `thao-tac-tai-khoan.ts` | Đăng nhập, kích hoạt, hồ sơ, thành viên, phòng, bàn giao |
| `kho-file.ts` | Lưu và đọc file |
| `doi-sang-pdf.ts`, `pdf-tu-chu.ts` | Word, Excel và chữ soạn trong app thành PDF |
| `chu-soan.ts` | Lọc HTML của ô soạn, chỉ giữ các thẻ cho phép |
| `chu-trong-file.ts` | Nhận loại file theo nội dung, lấy chữ để tìm kiếm |
| `ngon-ngu.ts`, `ngon-ngu-may-chu.ts`, `tieng-anh.ts` | Dịch giao diện. Trình duyệt chỉ tải `tieng-anh.ts` khi người dùng chọn tiếng Anh, nên mã chạy ở trình duyệt không nạp thẳng file này mà dùng `useT` |
| `duong-ve.ts` | Dấu đường để nút quay lại về đúng trang vừa mở |
| `du-lieu-mau.ts` | Dữ liệu giả của lần chạy đầu |

`src/proxy.ts` ghi địa chỉ đang mở vào header `x-duong-dan`, để sau khi đăng nhập thì quay lại đúng trang.

## Thêm một thao tác ghi

1. Viết hàm SQL kiểm tra quyền trong file `sql/cap-nhat` mới.
2. Viết Server Action gọi hàm đó qua `lam(async (hoi) => ...)`. Kiểm tra mã bằng `canMa(id)`.
3. Mã lỗi mới thì thêm câu vào `loi.ts` và bản tiếng Anh vào `tieng-anh.ts`.
4. Ở giao diện dùng `useLam`, `NutViec` hoặc `NutXacNhan` để có sẵn trạng thái chờ, khóa nút và báo lỗi.
5. Việc nặng như đọc hay chuyển file đặt ở bước `truoc` của `lamTruoc`, ngoài giao dịch ghi.

## File đính kèm

- Tên `mau-…` là file mẫu đi kèm mã. `soan-…` là tài liệu viết trong app, PDF được dựng khi có người mở. `<mã>.<đuôi>` là file người dùng gửi, nằm ở `rieng.tep`. `<mã>-<đuôi>-xem-1.pdf` là bản PDF để xem của file Word, Excel, dựng ở lần mở đầu rồi giữ lại. Đổi cách dựng PDF thì tăng số cuối ở `tenDungSan`.
- Gửi theo phần 3 MB vì Vercel nhận tối đa 4,5 MB mỗi lần. File gửi lên mà không dùng thì bị dọn sau 1 ngày, vào lần gửi file kế tiếp.
- `GET /api/tep/[pb]`: không tham số là bản PDF cho trình xem, `?tai` tải file gốc và ghi lượt tải nếu ở mức Giới hạn, `?ma=` bắt buộc với Bảo mật cao, `?kho` xem tài liệu của mình ở mục Đã xóa.
- Trình xem dùng pdf.js chép vào `public/pdf` bởi `scripts/chuan-bi.mjs`. Thư mục này không nằm trong git.

## Bộ nhớ tạm và tốc độ

- Trình duyệt giữ trang đã xem 60 giây, năm trang chính giữ 120 giây (`staleTimes` trong `next.config.ts`). Người dùng tự lưu, đăng, xóa thì bỏ hết. Vì vậy thay đổi của người khác có thể hiện chậm tối đa 2 phút.
- Nội dung tài liệu luôn trả `no-store` và kiểm tra quyền mỗi lần mở.
- Máy chủ và database phải ở cùng vùng. Khi máy chủ ở Singapore, mỗi câu hỏi database mất 71 ms. Chuyển về Tokyo còn 3 ms.
