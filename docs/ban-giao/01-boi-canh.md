# Bối cảnh

> **Đọc khi** cần hiểu vì sao có app, làm cho ai và phạm vi đến đâu.

## Vấn đề

Một tổ chức phi lợi nhuận khoảng 200 người, nhiều phòng ban và dự án, có người ngồi văn phòng và người đi địa bàn. Đa số không rành công nghệ. Mỗi nơi lưu tài liệu một kiểu, nên khó tìm, dùng nhầm bản cũ, và tài liệu kín dễ lộ. Đề bài yêu cầu làm một app demo người khác mở và dùng được, kèm phần giải thích.

| Nhân vật | Điều cần giải quyết | App trả lời bằng |
|---|---|---|
| Mai, người mới, chủ yếu dùng điện thoại | Thấy ba bản quy trình tạm ứng, không biết bản nào đúng | Mỗi tài liệu có đúng một bản đang dùng. Tìm được cả khi gõ không dấu, sai nhẹ, hoặc "xin tiền trước" |
| Nam, quản lý dự án | Người mới không biết đọc gì trước | Danh sách "Đọc trước" ở trang phòng |
| Hà, nhân sự | Chính sách đổi rồi mà mọi người vẫn dùng bản cũ | Thông báo quan trọng, theo dõi ai chưa xác nhận, nhắc lại |
| Đức, quản lý phòng ban | Người ngoài không được thấy cả tên tài liệu kín | Ba mức xem, quyền đặt trong database |
| Lan, hành chính | Cập nhật tài liệu phải đơn giản | Viết trong app hoặc gửi file, lưu trước rồi xuất bản sau |

Người chấm hỏi năm câu: vấn đề chính và cách giải quyết; phần chưa làm và lý do; làm sao vài tháng sau vẫn dùng; kỹ thuật, dữ liệu, phân quyền, chi phí, bàn giao; dùng AI ở đâu và kiểm tra thế nào.

## Mục tiêu nghiệm thu

- Tìm đúng 9 trên 10 tài liệu trong 60 giây trên điện thoại.
- Link cố định luôn mở bản mới sau khi sửa.
- Tài khoản không được chọn xem không thấy tên tài liệu Giới hạn, Bảo mật cao ở bất kỳ đâu.
- Người không rành công nghệ sửa và xuất bản một tài liệu trong 2 phút.

Đây là mức cần đạt trong đặc tả. Chưa có kết quả đo với người dùng thật.

## Không làm trong bản này

| Phần | Lý do |
|---|---|
| AI trả lời câu hỏi, tìm theo ý nghĩa | Giai đoạn 2, và chỉ khi có cho phép riêng để AI đọc tài liệu |
| Chỉ mở tài liệu trong mạng LAN hoặc Wi-Fi của tổ chức | Giai đoạn sau. App web không nhìn thấy mạng LAN, phải so địa chỉ IP công khai, nên văn phòng cần IP cố định hoặc VPN |
| App riêng trên App Store, Google Play | App web cài được vào màn hình chính là đủ cho bản demo |
| Thông báo qua email, Zalo | Cần tài khoản gửi. Người tạo tài khoản tự gửi mật khẩu tạm |
| Chặn chụp màn hình | Web không chặn được. Dùng dấu chìm mang tên người xem |
| Dùng khi mất mạng | Bản lưu trên máy có thể thành bản cũ |
| Duyệt nhiều cấp, soạn thảo như Word, nhiều người cùng sửa một lúc | Thêm bước làm người viết nản |
| Chuyển kho tài liệu cũ tự động | Cần người chọn đâu là bản đúng |

## Kịch bản trình bày

1. `lan`: sửa "Quy trình tạm ứng chi phí đi thực địa", ghi đã đổi gì, xuất bản.
2. `mai` trên điện thoại: gõ "xin tiền truoc", mở đúng bản vừa sửa. Tìm "Định mức chi năm 2026" thì không thấy.
3. `duc`: tìm cùng tên đó thì mở được, có dấu chìm. Xem Nhật ký mở.
4. `ha`: xem ai chưa xác nhận "Quy định an toàn khi đi thực địa", bấm nhắc.
5. `oanh`: thêm một thành viên, rồi đề nghị xóa. `nam`: đồng ý. `quantri`: khôi phục.
6. `oanh`: đề nghị xóa Dự án Nước sạch. `nam`: từ chối.
