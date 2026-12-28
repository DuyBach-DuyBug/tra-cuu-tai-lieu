# Kiểm thử và vận hành

## Kiểm thử

| Lệnh | Kiểm tra | Kết quả ngày 28/12/2026, sau khi tối ưu mã |
|---|---|---|
| `npm run kieu` | Kiểu dữ liệu | Đạt |
| `npm run kiem-chu` | Bản tiếng Anh | 822 câu, không thiếu, không thừa |
| `npm run test:du-lieu` | Quyền và quy tắc trong database | 482 đạt, 0 hỏng |
| `npm run test:app` | Bấm thử app bằng trình duyệt | 435 đạt, 0 hỏng, chạy chia làm ba phần |

- `test:app` cần `npm run build` trước và cần Chrome. Máy không có Chrome thì đặt `CHROMIUM` là đường dẫn tới trình duyệt. Đổi cổng bằng `CONG` (mặc định 3177).
- `test:app` tự tạo dữ liệu trong thư mục tạm với mật khẩu ngẫu nhiên. **Không đặt `POSTGRES_URL` của database thật khi chạy**, vì bộ thử sẽ ghi và xóa dữ liệu ở đó.
- Chạy một nhóm: `npm run test:app -- "Nhân sự"`. Các nhóm: Đăng nhập, Tìm và xem, Đăng tài liệu viết trong app, Bản nháp và gửi file, Bảo mật cao, Sửa, xuất bản, xác nhận, Cảnh báo đổi người xem, nhật ký tải, Xóa và đăng lại, Trưởng phòng, Nhân sự, Bảng quản trị, Quản trị viên, Bàn giao, Phòng Chung, File lớn, Hai người cùng sửa, Form đã mở từ trước, Trang không còn và yêu cầu lạ, Word và Excel sang PDF, Cài app, Hiệu ứng khi chờ, Tải nhanh, Thông báo và phân trang, Nút quay lại, Không mất chữ đang viết, Hết phiên khi đang viết, Nhớ tắt thông báo, Tìm trong nhật ký, Quản lý tài liệu, Khóa Bảo mật cao, Vừa mọi cỡ màn hình, Tiếng Anh và điện thoại. Tên phải khớp hoàn toàn, kể cả dấu phẩy.
- Chạy một file database: `node kiem-thu/du-lieu/9.mjs`. File 1 đến 7 thử lược đồ và quy tắc chính, 8 thử nhật ký tải, 9 thử bàn giao, 10 thử thông báo, 11 thử các lỗi tìm được ngày 28/12/2026, 12 thử phòng Chung, 13 thử nâng cấp lên bản 008, 14 thử nơi tài liệu hiện ra, 15 thử tài liệu mẫu, 16 so kết quả trước và sau bản 012.
- Bảng test case, thử trên máy thật, dữ liệu thử số lượng lớn (`npm run tao-du-lieu`) và số đo hiệu năng: [10-test-case.md](10-test-case.md).

**Chưa kiểm tra:** thao tác đầy đủ trên iPhone thật.

## Chạy trên máy

Tạo `.env.local` có dòng `MAT_KHAU_MAU=` và mật khẩu tự đặt, rồi `npm ci`, `npm run build`, `npm start`. Windows bấm đúp `Chay-app.bat`. File `.bat` chỉ tự build khi chưa có bản build, nên sau khi sửa mã phải chạy `npm run build` hoặc xóa thư mục `.next`.

## Đưa lên mạng

- Đẩy lên `main` thì Vercel tự build và đưa lên bản thật. Nhánh khác tạo bản xem thử dùng chung database thật.
- Nên làm trên nhánh riêng, mở pull request, chờ chủ dự án đồng ý rồi mới gộp.
- Máy chủ ở Tokyo (`hnd1`), database Supabase ở Tokyo (`ap-northeast-1`), nối qua Transaction pooler.
- Biến môi trường nằm ở Vercel, mục Settings, Environment Variables: `MAT_KHAU_MAU`, `POSTGRES_URL`. Đổi giá trị xong phải Redeploy.
- Đổi `MAT_KHAU_MAU` thì bảy tài khoản dùng thử nhận mật khẩu mới và bị đăng xuất.

Sau khi đưa lên, mở app, xem trạng thái triển khai trên Vercel và nhật ký máy chủ. Có file `sql/cap-nhat` mới thì kiểm tra nhật ký không có dòng "Chưa cập nhật được cấu trúc database".

## Quay lại bản trước

Chọn bản triển khai cũ trên Vercel rồi bấm Instant Rollback, hoặc `git revert` và đẩy lên. Việc này không đưa cấu trúc database về bản cũ. Vì vậy mỗi file cập nhật phải giữ cho mã bản trước vẫn chạy được.

## Khi có sự cố

| Dấu hiệu | Nguyên nhân thường gặp | Cách làm |
|---|---|---|
| Trang đăng nhập báo app chưa cài xong | Thiếu `POSTGRES_URL` hoặc `MAT_KHAU_MAU`, hoặc chưa Redeploy | Kiểm tra biến, chọn đúng Production, Redeploy |
| Tài khoản dùng thử báo sai mật khẩu | `MAT_KHAU_MAU` khác điều người dùng nhớ, hoặc chưa Redeploy | Đặt lại rồi Redeploy |
| App không mở được sau nhiều ngày | Gói miễn phí của Supabase tạm dừng sau khoảng 1 tuần không dùng | Vào Supabase bấm khôi phục dự án |
| Mỗi trang chậm hẳn | Máy chủ và database khác vùng | Xem `x-vercel-id` trong Network, phần giữa phải là `hnd1` |
| Không gửi được file | Hết 500 MB của gói miễn phí | Xem dung lượng trên Supabase |
| Lỗi "Chưa làm được. Bạn thử lại sau ít phút." | Lỗi lạ, chi tiết chỉ ghi ở máy chủ | Xem nhật ký trên Vercel |

## Trước khi dùng dữ liệu thật

Bản hiện tại là demo. Danh sách bắt buộc ở [08-viec-con-mo.md](08-viec-con-mo.md#phải-làm-trước-khi-dùng-dữ-liệu-thật).
