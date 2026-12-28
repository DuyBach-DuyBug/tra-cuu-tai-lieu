# Giao diện

## Các trang

Mọi vai trò có cùng năm tab: Trang chủ, Phòng, Thông báo, Việc của tôi, Tài khoản.

| Địa chỉ | Trang | Ai vào được |
|---|---|---|
| `/dang-nhap`, `/kich-hoat` | Đăng nhập, kích hoạt tài khoản | Chưa đăng nhập, chưa kích hoạt |
| `/`, `/tim`, `/tat-ca` | Trang chủ, kết quả tìm, tất cả tài liệu | Mọi người |
| `/phong`, `/phong/[id]` | Phòng của tôi, trang phòng | Người thấy được phòng |
| `/phong/[id]/loai/[ma]`, `/phong/[id]/thanh-vien` | Tài liệu theo loại, thành viên của phòng | Như trên |
| `/phong/[id]/sua` | Giới thiệu và Đọc trước | Trưởng phòng, quản trị viên |
| `/thong-bao` | Đề nghị chờ đồng ý và thông báo | Mọi người |
| `/tai-lieu/[id]` | Xem tài liệu | Người xem được |
| `/tai-lieu/[id]/sua`, `/lich-su`, `/theo-doi` | Sửa, phiên bản, theo dõi xác nhận | Người sửa được |
| `/tai-lieu/[id]/nguoi-xem`, `/nhat-ky` | Người xem, nhật ký mở hoặc tải | Người viết, trưởng phòng |
| `/tai-lieu/[id]/xoa` | Xóa tài liệu | Người xóa được |
| `/viec` | Việc của tôi | Mọi người, mục hiện theo vai trò |
| `/viec/dang`, `/viec/nhap`, `/viec/da-dang`, `/viec/da-xoa` | Đăng, Bản nháp, Đã xuất bản, Đã xóa | Mọi người |
| `/kho/[id]` | Chi tiết tài liệu đã xóa | Người viết |
| `/viec/thanh-vien`, `/moi`, `/[id]`, `/nhat-ky` | Thành viên, Nhật ký thay đổi quyền | Nhân sự, quản trị viên |
| `/viec/phong`, `/moi`, `/[id]` | Quản lý phòng | Nhân sự, quản trị viên |
| `/viec/bang-quan-tri` | Bảng quản trị: xem dữ liệu thành viên, phòng, tài liệu. Chỉ xem, chỉ tính tài liệu quản trị viên được xem | Quản trị viên |
| `/viec/loai` | Loại tài liệu | Quản trị viên |
| `/tai-khoan`, `/tai-khoan/sua` | Tài khoản, thông tin cá nhân | Mọi người |

## Thành phần dùng chung (`src/thanh-phan`)

| File | Dùng cho |
|---|---|
| `chung.tsx` | Đầu trang, dấu "?", nhãn phòng, khối tài liệu, câu lỗi, danh sách trống |
| `form-tai-lieu.tsx` | Một form cho cả Đăng và Sửa tài liệu |
| `nhac-roi-trang.ts` | Hỏi lại khi rời form còn thay đổi chưa lưu, kể cả bấm nút quay lại của trình duyệt |
| `hop-doi-xem.tsx` | Hộp hỏi lại khi xuất bản sẽ đổi người xem |
| `soan.tsx`, `chon-file.tsx` | Ô soạn, gửi file |
| `chon-xem.tsx` | Popup chọn phòng và người, dùng cho người xem và người nhận |
| `trinh-xem.tsx` | Trình xem PDF |
| `nut-viec.tsx`, `lam.tsx`, `hop-thoai.tsx` | Nút làm ngay, nút hỏi lại, câu báo xong, hộp thoại |
| `phan-trang.tsx`, `so-trang.tsx`, `loc-bang.tsx`, `loc-tai-lieu.tsx` | Danh sách, tìm, lọc, chia trang |
| `duong-ve.tsx`, `menu.tsx`, `lien-ket.tsx`, `thanh-cho.tsx` | Đường dẫn, tab, link, thanh chờ |

Dùng lại các thành phần này trước khi viết mới. Link trong app dùng `@/thanh-phan/lien-ket`, không dùng thẳng `next/link`, để thanh chờ hoạt động.

## Quy ước

- Màu, phông, nút, ô nhập, bảng khai báo ở `src/app/globals.css`. Phông Be Vietnam Pro.
- Từ 1152px là giao diện máy tính, dưới đó là giao diện điện thoại, gồm cả máy tính bảng. Tiền tố `md:` nghĩa là từ 1152px.
- Độ rộng: trang có bảng hoặc danh sách tối đa 1590px. Trang giấy giữ cỡ thật, A4 dọc 794px, A4 ngang 1123px. Form ngắn giữ hẹp.
- Máy tính có đường dẫn bấm được, bắt đầu từ tab. Điện thoại có mũi tên quay lại. Cả hai về đúng trang vừa mở, giữ trang số và bộ lọc.
- Nút xóa màu đỏ và đứng tách khỏi nút khác. Nút chính ở trang đứng trước, ở popup đứng bên phải. Mỗi vùng một nút chính.
- Mục bắt buộc có dấu * đỏ, trừ trang đăng nhập. Nút Đăng luôn bấm được, thiếu gì thì khoanh đỏ mục đó và đưa con trỏ tới.
- Trình xem không có nút phóng to và không ghi số trang. Chủ dự án đã yêu cầu bỏ.
- Phòng Chung luôn đứng đầu ở tab Phòng, popup người được xem và Quản lý phòng. Ô Thuộc phòng không có phòng Chung. Không có dòng Trưởng phòng, không có nút sửa. Bản vẽ được duyệt ngày 28/12/2026.
- Popup chọn phòng và người: nhóm Phòng và Người thu gọn được, mỗi phòng có màu của phòng.
- Khối tài liệu ghi: tên; người viết - thuộc phòng và ngày; phòng được xem, trừ mức Chung, và loại. Phiên bản 1 ghi "Đăng", từ phiên bản 2 ghi "Cập nhật".
- Chuẩn tiếp cận WCAG 2.2 AA: vùng chạm từ 44px, dùng được bằng bàn phím, tắt hiệu ứng khi máy đặt giảm chuyển động.
- iPhone: ô nhập có chữ từ 16px, có dải màu cố định ở đầu màn hình, menu dưới chừa chỗ cho vạch vuốt. Đừng bỏ các phần này, chúng sửa lỗi đã gặp trên máy thật.
- Ngày sinh là ba ô chọn Ngày, Tháng, Năm, để giống nhau trên mọi máy.

## Dịch

`t("Câu tiếng Việt")` tra trong `tieng-anh.ts`. Chỗ thay đổi viết `{ten}`. Một chữ có hai nghĩa thì thêm `|`, ví dụ `t("Phòng|một")`. Sau khi thêm câu, chạy `npm run kiem-chu`. Thêm `-- --liet-ke` để chỉ in các câu thiếu.
