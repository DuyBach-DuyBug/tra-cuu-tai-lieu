# Việc còn mở

> **Đọc khi** chọn việc tiếp theo.

Không tự làm các việc dưới đây. Chủ dự án chọn việc nào thì làm việc đó. Ngày 27/12/2026 chủ dự án yêu cầu không thêm tính năng.

## Chờ chủ dự án quyết định

Mã A1 đến F11 là số trong danh sách "Những phần tự thêm ngoài bản vẽ", bản đầy đủ nằm trong gói riêng. A1, B3, C11 đã bỏ, E1 đã sửa. Các điểm còn lại giữ nguyên trong app cho tới khi có quyết định.

| Mã | Điểm | Đề xuất |
|---|---|---|
| A2 | Ô "Tìm phòng" ở Quản lý phòng | Bỏ |
| A3 | Ô "Tìm thành viên" ở Theo dõi xác nhận | Bỏ |
| A4 | Lưu từ khóa tìm không ra, chưa có trang xem | Tạm giữ |
| A7 | Nút "Đăng tài liệu" ở Đã xuất bản trên điện thoại | Bỏ |
| A11 | Nút ở phòng đang chờ xóa khác bản vẽ | Theo bản vẽ |
| C4, C9 | Đổi tên loại và thêm Đọc trước dùng popup, bản vẽ làm ngay trên trang | Theo bản vẽ |
| D12 | Trưởng phòng: Sửa phòng thì thay, Sửa thành viên thì thêm | Chủ dự án chọn |
| D15 | Phòng Nhân sự chọn được mọi phòng riêng tư làm phòng được xem | Chủ dự án chọn |
| E2 đến E18 | Chỗ trình bày khác bản vẽ. E17 đã được thay bằng yêu cầu mới về nút quay lại | Sửa app theo bản vẽ |
| A5, A6, A8 đến A10, A12 đến A14, B, C còn lại, D còn lại, F | Phần tự thêm nhưng app cần | Giữ, vẽ bổ sung |

Ngoài ra:

- Bản vẽ C26 đến C31 còn ghi nút quay lại là "Tài liệu" hoặc "Việc của tôi", app ghi "Đã xuất bản". Chưa rõ có sửa bản vẽ hay không.
- Dòng nhắc ở popup khi người nhận không có quyền xem: đã gác lại vì là tính năng mới.
- BRD, URD, SRS bản 2.1 và các điểm ở mục 7.1 của SRS chưa được duyệt.

## Đặc tả có mà app chưa có

- Trang xem các từ khóa tìm không ra.
- Theo dõi xác nhận của phiên bản cũ. Hiện chỉ xem được phiên bản đang dùng.
- Hướng dẫn sao lưu.
- Xuất bảng CSV.
- Màn hình để quản trị viên tự thêm mình vào phòng. Database đã cho phép.

## Cần kiểm tra bằng máy thật

- iPhone: đầu màn hình có còn mờ không, cài app, chụm hai ngón để phóng to tài liệu.
- Bản online: trang Nhật ký tải và mục Bàn giao tài liệu.

## Phải làm trước khi dùng dữ liệu thật

1. Sao lưu tự động và thử khôi phục một lần. Gói miễn phí của Supabase không có sao lưu.
2. Chuyển file ra kho riêng. Hiện file nằm trong database, giới hạn 500 MB.
3. Dọn file không còn ai dùng. Xóa bản nháp thì file đính kèm vẫn còn.
4. Xóa thông tin cá nhân của người đã nghỉ sau một thời hạn, theo ý kiến người phụ trách pháp lý.
5. Nhật ký chỉ cho ghi thêm, có thời hạn lưu.
6. Kiểm tra chứng chỉ khi nối database. Hiện đường truyền có mã hóa nhưng chưa đối chiếu nơi cấp.
7. Bỏ tài khoản dùng thử và dữ liệu mẫu.
8. Một người khác ngoài nhóm làm app kiểm tra bảo mật.
9. Dùng gói trả phí để database không tự tạm dừng.

## Cải thiện sau

- Tìm và liệt kê mất 0,7 đến 1,2 giây khi có 3.000 tài liệu. Cần viết lại cách lọc quyền.
- Tài liệu chuyển phòng thì báo lỗi và nhật ký cũ vẫn thuộc phòng cũ.
- `danh_sach_nhan` chưa chặn dòng trùng.
- Gõ `%%` hoặc `__` ở ô tìm thì ra mọi tài liệu mình được xem.
- Giới hạn đăng nhập sai theo địa chỉ mạng, ngoài theo tên đăng nhập.
- Dọn phiên đăng nhập và thông báo cũ.

## Giai đoạn sau

- AI trả lời câu hỏi và tìm theo ý nghĩa, chỉ khi có cho phép riêng.
- Chỉ mở tài liệu trong mạng của tổ chức. Cần chốt áp dụng cho mọi tài liệu hay chỉ Bảo mật cao, và cách mở cho người đi địa bàn.
