# App tra cứu tài liệu nội bộ

App web giúp mọi người trong tổ chức tìm đúng bản tài liệu đang dùng, và chỉ thấy tài liệu mình được xem. Chạy trên trình duyệt của máy tính và điện thoại, có tiếng Việt và tiếng Anh.

Toàn bộ dữ liệu trong app là dữ liệu giả. App không gọi dịch vụ AI nào và không gửi tài liệu ra ngoài.

## Đưa lên mạng với Vercel và Supabase

1. Đăng nhập [Vercel](https://vercel.com/new) bằng GitHub, chọn repo này. Ở mục Environment Variables, thêm `MAT_KHAU_MAU` là mật khẩu bạn tự đặt cho các tài khoản dùng thử, rồi bấm **Deploy**.
2. Mở [Supabase trên Vercel Marketplace](https://vercel.com/marketplace/supabase), bấm **Install**, chọn gói miễn phí và vùng Tokyo (ap-northeast-1), rồi nối với dự án vừa tạo. Vercel tự thêm địa chỉ database vào dự án. Vùng này phải cùng nơi với `regions` trong `vercel.json`, đặt khác nơi thì mỗi trang chậm gấp ba.
3. Vào **Deployments** của dự án, mở menu ba chấm ở bản mới nhất, bấm **Redeploy** để app nhận địa chỉ database.
4. Mở link của app rồi đăng nhập. Lần đăng nhập đầu tiên hơi lâu vì app tạo bảng và dữ liệu mẫu.

| Biến | Bắt buộc | Ý nghĩa |
|---|---|---|
| `MAT_KHAU_MAU` | Có | Mật khẩu chung của các tài khoản dùng thử. Đổi giá trị rồi khởi động lại (trên Vercel là Redeploy) thì các tài khoản này nhận mật khẩu mới |
| `POSTGRES_URL` hoặc `DATABASE_URL` | Có khi chạy trên mạng | Địa chỉ PostgreSQL từ bản 15. Supabase tự điền. Không có thì app dùng database ngay trong máy |

Không ghi các giá trị này vào mã hay lên GitHub.

## Chạy trên Windows

1. Cài Node.js bản LTS từ <https://nodejs.org>.
2. Trong thư mục này, tạo file `.env.local` có một dòng `MAT_KHAU_MAU=` và mật khẩu bạn tự đặt.
3. Bấm đúp `Chay-app.bat`. Lần đầu cần có mạng để tải thư viện. Trình duyệt mở <http://localhost:3000>, đóng cửa sổ đen là tắt app.

Trên macOS hoặc Linux: `npm ci`, `npm run build`, rồi `npm start`. Dữ liệu nằm trong thư mục `.du-lieu`, xóa thư mục đó thì lần chạy sau app tạo lại dữ liệu mẫu.

Muốn xem trên điện thoại cùng Wi-Fi, chạy `npm run start:mang-noi-bo` rồi mở địa chỉ mạng nội bộ của máy tính. Cách này không mã hóa đường truyền, chỉ dùng với dữ liệu giả.

## Tài khoản dùng thử

Tất cả dùng chung mật khẩu đặt ở `MAT_KHAU_MAU`.

| Tên đăng nhập | Vai trò | Nên thử |
|---|---|---|
| `mai` | Thành viên, Dự án Nước sạch và Dự án Thư viện xã | Tìm, đọc trước, xác nhận đã đọc, đăng và sửa tài liệu |
| `nam` | Trưởng phòng, Dự án Nước sạch và Dự án Thư viện xã | Đồng ý hoặc từ chối đề nghị, xóa tài liệu của phòng, chọn người phụ trách mới |
| `oanh` | Thành viên, Phòng Nhân sự | Thêm người, thêm phòng, gửi đề nghị xóa |
| `ha` | Trưởng phòng, Phòng Nhân sự | Duyệt trưởng phòng, nhật ký thay đổi quyền, theo dõi xác nhận |
| `duc` | Trưởng phòng, Phòng Tài chính | Tài liệu Bảo mật cao, dấu chìm, nhật ký mở |
| `lan` | Thành viên, Phòng Hành chính | Đăng tài liệu, lịch sử phiên bản, đổi người xem |
| `quantri` | Quản trị viên | Xóa và khôi phục người, phòng, quản lý loại tài liệu, khôi phục dữ liệu mẫu |

Muốn làm lại từ đầu: vào `quantri`, Việc của tôi, Thành viên, bấm Khôi phục dữ liệu mẫu ở cuối trang.

## Bảo mật nằm ở đâu

- Quyền xem đặt ngay trong database (`sql/02_luoc_do.sql`), không chỉ ở giao diện. Tài liệu không được xem thì tìm không ra, và mở thẳng bằng link cũng không khác gì link sai.
- Mật khẩu chỉ lưu dạng băm. Phiên đăng nhập dài 30 ngày và bị hủy ngay khi đổi mật khẩu hoặc xóa tài khoản.
- Tài liệu Bảo mật cao không tải được, có dấu chìm mang tên người xem, mỗi lần mở có mã riêng và dài 15 phút. App không chặn được việc chụp màn hình, dấu chìm giúp biết ảnh từ ai.
- Quản trị viên không đọc được tài liệu Giới hạn và Bảo mật cao của các phòng.

## Mã nằm ở đâu

| Thư mục | Nội dung |
|---|---|
| `src/app` | Các trang |
| `src/thanh-phan` | Các phần giao diện dùng chung |
| `src/lib` | Đăng nhập, database, file, bản dịch tiếng Anh |
| `sql` | Bảng, quyền và quy tắc trong database. Muốn đổi database đang chạy thì thêm file đánh số vào `sql/cap-nhat`, app tự chạy các file còn thiếu khi khởi động |
| `du-lieu-mau`, `phong-chu` | File mẫu và phông chữ cho bản PDF |
| `kiem-thu` | Kiểm thử tự động |

## Kiểm thử

- `npm run kieu`: kiểm tra kiểu dữ liệu.
- `npm run kiem-chu`: mọi câu tiếng Việt trên giao diện đều có bản tiếng Anh.
- `npm run test:du-lieu`: 363 phép thử về quyền và quy tắc trong database.
- `npm run test:app`: bấm thử app thật bằng trình duyệt, chạy sau `npm run build`. Đặt `CHROMIUM` nếu máy không có Chrome.
