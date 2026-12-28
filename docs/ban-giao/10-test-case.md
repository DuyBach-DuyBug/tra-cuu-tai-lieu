# Test case, dữ liệu thử và hiệu năng

Đợt rà toàn bộ app ngày 28/12/2026. Cột Kết quả ghi "Đạt (tự động)" là phép thử trong `kiem-thu/` đã chạy và đạt trên máy. "Chưa thử" là cần người làm trên máy thật.

## Kết quả

| Phép kiểm tra | Kết quả |
|---|---|
| Quyền và quy tắc trong database | 482 đạt, 0 hỏng, chạy trên PGlite |
| Bấm thử app bằng Chromium | 435 đạt, 0 hỏng, chạy chia làm ba phần |
| Kiểu dữ liệu, bản tiếng Anh | Đạt |
| Nâng cấp database đang có dữ liệu của bản trước, rồi chạy mã cũ trên database mới | Đạt |
| Hai người bấm lưu cùng lúc một tài liệu, 50 lần | 50 lần đúng một người lưu được |
| Bản online khi chưa đăng nhập, giả lập iPhone SE, iPhone 15 dọc và ngang, iPad Mini, Galaxy S9+ | Trang đăng nhập không tràn ngang, không lỗi |
| Bản online sau khi đăng nhập, iPhone thật | Chưa thử |

## Lỗi đã sửa

| Mã | Lỗi | Phép thử giữ lỗi không quay lại |
|---|---|---|
| L01 | Người này bỏ thay đổi rồi lưu lại, người kia còn form cũ ghi đè được mà không ai hay | `11.mjs`, TC-24 |
| L02 | Người này xuất bản tên mới, người kia lưu từ form mở trước thì tên cũ quay lại | `11.mjs`, TC-25 |
| L03 | Chỉ đổi người nhận thông báo rồi bấm xuất bản thì lựa chọn bị mất | TC-26 |
| L04 | Tài liệu Bảo mật cao không lấy lại được phiên bản cũ là Word, Excel | TC-28 |
| L05 | Link tới trang danh sách không còn (tài liệu cuối trang vừa bị xóa) báo "Chưa có tài liệu nào" | TC-14 |
| L06 | Đổi trưởng phòng ở Sửa phòng làm tài khoản dùng thử bị hạ vai trò | `11.mjs`, TC-45 |
| L07 | Đặt được vai trò và quyền quản trị cho người đã xóa | `11.mjs`, TC-46 |
| L08 | Khôi phục phòng đặt được tên "Chung", trùng tên mức xem | `11.mjs`, TC-48 |
| L09 | Tìm `%%` ra mọi tài liệu mình được xem | `11.mjs`, TC-13 |
| L10 | Excel: ngày hiện thành số như 46385, phần trăm hiện thành 0.055 | TC-33 |
| L11 | Excel: có ô chữ trống thì chữ các ô sau bị lệch, cột từ thứ 27 bị mất | TC-34 |
| L12 | Word và chữ soạn trong app: hàng bảng cao hơn một trang bị mất phần dưới | TC-35 |
| L13 | Hai đoạn trong một ô bảng dính chữ vào nhau, ảnh trong ô bảng không hiện | TC-35, TC-36 |
| L14 | Mũi tên, ô vuông, chữ Hy Lạp bị trống khi xem | TC-34 |
| L15 | Link có `%20` trong tài liệu soạn bấm vào ra địa chỉ sai | Thử bằng tay |
| L16 | Gửi file từ nguồn không rõ làm máy chủ báo lỗi 500 thay vì từ chối | TC-31 |
| L17 | Sửa phòng gặp lỗi về trưởng phòng mà con trỏ nhảy vào ô tên | Thử bằng tay |
| L18 | Danh sách, tìm kiếm, Việc của tôi, Thông báo chậm khi có nhiều tài liệu | Mục Hiệu năng |
| L19 | `npm run kieu` báo lỗi khi vừa tải mã về, chưa build | Chạy lệnh |
| L20 | Đang viết hoặc sửa tài liệu mà bấm menu, đường dẫn hay link khác thì mất chữ, app không hỏi | `npm run test:app -- "Không mất chữ đang viết"` |
| L21 | Kéo chuột bôi đen chữ trong hộp thoại rồi thả ở ngoài thì hộp đóng, mất chữ đang gõ | `npm run test:app -- "Không mất chữ đang viết"` |
| L22 | Mở thử thẻ Gửi file rồi quay lại, chưa sửa gì mà app coi là có thay đổi | `npm run test:app -- "Không mất chữ đang viết"` |
| L23 | Thông báo: trang cuối vừa đọc hết thì app ghi đã đọc hết, dù còn tin chưa đọc ở trang trước | `npm run test:app -- "Không mất chữ đang viết"` |
| L24 | Hộp Chèn link, Thêm loại, Đổi tên loại: con trỏ nằm ở nút đóng thay vì ô nhập | `npm run test:app -- "Không mất chữ đang viết"` |
| L25 | Quản trị viên không ở phòng nào vẫn thấy nút Đăng tài liệu ở Đã xuất bản, bấm vào là trang trống | `npm run test:app -- "Không mất chữ đang viết"` |
| L26 | Tên hoặc lý do rất dài không có dấu cách (ví dụ một link) đẩy trang ra ngoài màn hình | `npm run test:app -- "Vừa mọi cỡ màn hình"` |
| L27 | Chưa chọn phòng thì câu Luôn xem được bị cụt: "trưởng phòng ." | Thử bằng tay |
| L28 | Điện thoại: ô chọn tháng sinh bị cắt thành "Thá…". Tên tài liệu trong bảng khó bấm vì vùng chạm thấp | Thử bằng tay |
| L29 | Tiếng Anh: Document và Member viết số ít khi nói về nhiều mục, ô lọc phòng bị cắt chữ trên điện thoại | Thử bằng tay |
| L30 | Đặt mật khẩu mới mà máy khác đang vào bằng mật khẩu tạm vẫn dùng tiếp được | `npm run test:app -- "Nhân sự"` |
| L31 | Địa chỉ đăng nhập có giấu ký tự tab dẫn người dùng sang trang ngoài | `npm run test:app -- "Đăng nhập"` |
| L32 | Hai người cùng sửa người được xem: form mở từ trước ghi đè, người vừa bị bỏ lại xem được | `npm run test:app -- "Form đã mở từ trước"` |
| L33 | Hai người cùng sửa một thành viên: form mở từ trước làm mất phòng người kia vừa thêm | `npm run test:app -- "Form đã mở từ trước"` |
| L34 | Hai người cùng sửa một phòng: form mở từ trước mở lại phòng vừa chuyển riêng tư | `npm run test:app -- "Form đã mở từ trước"` |
| L35 | Mạng rớt lúc đăng, bấm lại thì ra hai tài liệu giống nhau | `npm run test:app -- "Form đã mở từ trước"` |
| L36 | Gửi nhiều mật khẩu sai cùng một lúc thì không bị khóa sau 5 lần | `npm run test:app -- "Đăng nhập"` |
| L37 | Mỗi lần mở tài liệu Word, Excel app lại dựng PDF từ đầu, tài liệu dài mở chậm và người khác phải chờ. Nay chỉ dựng ở lần mở đầu | Thử bằng tay |
| L38 | Trang tính, hàng, cột đang ẩn trong Excel hiện ra trong app và tìm được | `npm run test:app -- "Word và Excel sang PDF"` |
| L39 | File Excel cố ý làm hỏng làm máy chủ bận rất lâu | `npm run test:app -- "Word và Excel sang PDF"` |
| L40 | Mật khẩu toàn dấu cách vẫn được nhận | `npm run test:app -- "Nhân sự"` |
| L41 | Tên tài liệu, tên phòng chỉ gồm ký tự vô hình vẫn được nhận | Thử bằng tay |
| L42 | Địa chỉ tìm có ký tự lạ làm trang báo lỗi | `npm run test:app -- "Form đã mở từ trước"` |
| L43 | Word, Excel có mật khẩu: câu báo không nói lý do. Gọi đăng xuất sai cách thì lỗi máy chủ | Thử bằng tay |
| L44 | Tên người xếp sai bảng chữ cái tiếng Việt | Thử bằng tay |
| L45 | Điện thoại: chữ tab dưới xuống hai dòng, nút Sau rơi xuống dòng, ô lọc bị cắt. Máy tính: nhãn trong bảng gãy hai dòng ở 1440px | Thử bằng tay |
| L46 | Đường dẫn ở tài liệu đã xóa ghi Đã xóa hai lần. Tên tab trang Nhật ký tải ghi Nhật ký mở | Thử bằng tay |
| L47 | Bấm nút quay lại của trình duyệt lúc đang viết thì mất chữ, app không hỏi | `npm run test:app -- "Không mất chữ đang viết"` |
| L48 | Hai người mỗi người bỏ một phòng của cùng một thành viên thì người đó không còn phòng nào. Từ khi có phòng Chung thì người đó vẫn ở phòng Chung | `npm run test:app -- "Form đã mở từ trước"` |
| L49 | Nhiều máy đăng nhập đúng cùng lúc một tài khoản thì có máy bị báo nhập sai nhiều lần | `npm run test:app -- "Đăng nhập"` |
| L50 | Đăng bằng file, rớt mạng, bỏ bớt người xem rồi bấm lại: app trả về tài liệu cũ, người vừa bỏ vẫn xem được | Đọc mã |
| L51 | Mở app bằng địa chỉ mạng nội bộ (http) thì form Đăng và Sửa không mở được | Thử bằng tay |
| L52 | Nhiều người mở lần đầu cùng một tài liệu Word, Excel thì app dựng PDF nhiều lần. Nay chờ chung một lần | Thử bằng tay |
| L53 | Bảng quản trị tiếng Anh trên điện thoại: chữ Departments gãy giữa từ. Thẻ xóa phòng đếm thiếu người chưa kích hoạt | Thử bằng tay |
| L54 | Chữ ở ô Mô tả ngắn và từ khóa không hiện lại khi mở form Sửa hoặc bản nháp, lưu lần sau thì mất | `npm run test:app -- "Form đã mở từ trước"` |
| L55 | Đang ở hộp Chèn link hoặc ô tìm người nhận, người xem mà bấm Enter thì app đăng hoặc xuất bản luôn tài liệu. Thấy trên bản online | `npm run test:app -- "Ô soạn thảo"` |
| L56 | Ảnh nhỏ chèn vào tài liệu hiện trong ô soạn nhưng mất khi xem và tải. Thấy trên bản online. Word có ảnh nhỏ cũng vậy | `npm run test:app -- "Ô soạn thảo"` |
| L57 | Gõ chữ rồi bấm nút danh sách thì con trỏ nhảy về đầu dòng, chữ gõ tiếp bị chèn lên trước | `npm run test:app -- "Ô soạn thảo"` |
| L58 | Bấm Đậm rồi bấm Nghiêng trước khi gõ thì chỉ còn Nghiêng | `npm run test:app -- "Ô soạn thảo"` |
| L59 | Chép ảnh từ trang web rồi dán vào ô soạn thì không ra gì. Ảnh chụp màn hình dán vào không được thu nhỏ | `npm run test:app -- "Ô soạn thảo"` |
| L60 | Nội dung nhiều ảnh, quá 3,5 triệu ký tự: phần cuối có thể mất mà app vẫn báo đã lưu, dài hơn nữa thì báo nhầm là lỗi mạng | `npm run test:app -- "Ô soạn thảo"` |
| L61 | Ảnh đã căn giữa trong ô soạn lại nằm bên trái khi xem | Đọc mã |
| L62 | Đóng thẻ hoặc tải trang khác khi đang mở tài liệu Bảo mật cao thì nhật ký vẫn ghi Đang xem tới hết 15 phút. Thấy trên bản online | `npm run test:app -- "Bảo mật cao"` |
| L63 | Trưởng phòng nhân sự đề nghị xóa một trưởng phòng hoặc người chưa có trưởng phòng: app ghi chờ "trưởng phòng nhân sự" đồng ý, nhưng thật ra phải là quản trị viên. Thấy trên bản online | `npm run test:app -- "Bàn giao"` |
| L64 | Hộp đề nghị xóa phòng chưa có trưởng phòng hiện câu thiếu tên: "Phòng bị xóa khi  đồng ý". Thấy trên bản online | `npm run test:app -- "Bàn giao"` |
| L65 | Quản trị viên sửa tài liệu Chung thì ô Phòng và danh sách nhận thông báo không hiện tên phòng, chỉ ghi "Phòng hiện tại của tài liệu" và "Phòng bạn không thấy được". Thấy trên bản online | `npm run test:app -- "Quản trị viên"` |
| L66 | Chưa gõ chữ mà bấm Đậm, Nghiêng, Gạch chân thì nút không sáng dù kiểu chữ đã bật. Gõ xong bấm lại để tắt thì nút vẫn sáng. Thấy trên bản online | `npm run test:app -- "Ô soạn thảo"` |
| L67 | Gõ xong chọn ngay Tiêu đề lớn hoặc Tiêu đề nhỏ thì con trỏ có thể lùi vào giữa chữ | `npm run test:app -- "Ô soạn thảo"` |
| L68 | Căn giữa rồi bật danh sách: trong ô soạn danh sách ở giữa, lưu xong lại về bên trái | `npm run test:app -- "Ô soạn thảo"` |
| L69 | Màn nhỏ: bảng nhiều cột trong ô soạn bị bóp, chữ vỡ thành từng ký tự. Nay bảng giữ chữ nguyên và vuốt ngang được trong ô soạn | `npm run test:app -- "Vừa mọi cỡ màn hình"` |
| L70 | Màn nhỏ: tên phòng ở trang Tài khoản chỉ bấm được ở dải cao 20px | `npm run test:app -- "Vừa mọi cỡ màn hình"` |
| L71 | Màn nhỏ: tên tài liệu dài 3 dòng ở Đọc trước chạm viền | `npm run test:app -- "Vừa mọi cỡ màn hình"` |
| L72 | Màn nhỏ: họ tên dài ở trang kích hoạt làm nhãn "Họ tên" rớt dòng | Xem bằng mắt |
| L73 | Tắt Gửi thông báo rồi bấm Lưu thay đổi, mở lại thì công tắc bật lại | `npm run test:app -- "Nhớ tắt thông báo"` |
| L74 | Nhật ký mở, tải và nhật ký thay đổi quyền chỉ tìm trong 500 dòng mới nhất | `npm run test:app -- "Tìm trong nhật ký"`, thử tay với hơn 20.000 dòng |
| L75 | Phiên đăng nhập hết lúc đang viết thì chỉ báo lỗi, đăng nhập lại là mất chữ | `npm run test:app -- "Hết phiên khi đang viết"` |
| L76 | Mở tài liệu ở Đọc trước rồi quay lại, trang phòng và thẻ phòng vẫn ghi Chưa đọc cho tới khi tải lại trang | `npm run test:app -- "Đọc trước"` |

## Bảng test case

Đăng nhập bằng tài khoản dùng thử ghi ở cột Người. Tài liệu Bảo mật cao mẫu: "Ghi chú khảo sát hộ dân" (Mai), "Khung lương 2027" (Hà).

### Đăng nhập và tài khoản

| Mã | Người | Các bước | Phải thấy | Kết quả |
|---|---|---|---|---|
| TC-01 | Chưa đăng nhập | Mở link một tài liệu | Về trang đăng nhập, đăng nhập xong mở đúng tài liệu đó | Đạt (tự động) |
| TC-02 | Mai | Gõ sai mật khẩu | "Tên đăng nhập hoặc mật khẩu chưa đúng." | Đạt (tự động) |
| TC-03 | Mai | Đăng xuất rồi bấm quay lại hoặc mở trang chủ | Về trang đăng nhập | Đạt (tự động) |
| TC-04 | Mai | Sửa hồ sơ, chọn ngày sinh 31 tháng 2 | Báo ngày sinh chưa đúng, không lưu | Đạt (tự động) |
| TC-05 | Mai | Đổi sang tiếng Anh, đăng nhập ở máy khác | Vẫn là tiếng Anh, tên tài liệu giữ nguyên tiếng Việt | Đạt (tự động) |

### Tìm và xem

| Mã | Người | Các bước | Phải thấy | Kết quả |
|---|---|---|---|---|
| TC-10 | Mai | Tìm "xin tien truoc" | Ra tài liệu tạm ứng | Đạt (tự động) |
| TC-10b | Mai | Tìm "quy trình xin tạm ứng" | Ra "Quy trình tạm ứng chi phí đi thực địa" | Đạt (tự động) |
| TC-11 | Mai | Tìm "khung luong" | Không thấy "Khung lương 2027" | Đạt (tự động) |
| TC-12 | Mai | Mở link tài liệu không được xem, rồi mở link sai | Hai trang giống hệt nhau | Đạt (tự động) |
| TC-13 | Mai | Tìm `%%` | "Chưa tìm thấy tài liệu phù hợp" | Đạt (tự động) |
| TC-14 | Mai | Mở `/tat-ca?trang=9999` | Hiện trang cuối có tài liệu, số trang đúng | Đạt (tự động) |
| TC-15 | Mai | Báo lỗi một tài liệu | Người phụ trách thấy ở Việc của tôi | Đạt (tự động) |

### Đăng, sửa, xuất bản

| Mã | Người | Các bước | Phải thấy | Kết quả |
|---|---|---|---|---|
| TC-20 | Mai | Đăng khi bỏ trống từng ô bắt buộc | Lỗi hiện ngay dưới đúng ô | Đạt (tự động) |
| TC-21 | Mai | Lưu bản nháp có file, mở lại | Còn đủ tên và file, người khác không thấy | Đạt (tự động) |
| TC-22 | Mai | Lưu thay đổi mà chưa xuất bản | Người khác vẫn thấy bản cũ | Đạt (tự động) |
| TC-23 | Mai | Xuất bản nội dung mới, chọn Lan nhận thông báo quan trọng | Có phiên bản mới, Lan nhận tin và phải xác nhận | Đạt (tự động) |
| TC-24 | Mai, Nam | Nam mở form sửa. Mai lưu, bỏ, rồi lưu lại. Nam bấm lưu | Nam nhận câu "Có người khác vừa lưu thay đổi" | Đạt (tự động) |
| TC-25 | Lan, Quản trị viên | Lan mở form sửa. Quản trị viên đổi tên và xuất bản. Lan bấm xuất bản | Lan nhận câu báo, tên mới còn nguyên | Đạt (tự động) |
| TC-26 | Lan | Chỉ thêm Phòng Tài chính vào Thông báo, bấm xuất bản, mở lại form | Phòng Tài chính vẫn được chọn | Đạt (tự động) |
| TC-27 | Mai | Xuất bản làm đổi người xem | App hỏi lại, ghi rõ trước và sau | Đạt (tự động) |
| TC-28 | Lan | Đăng file Word, chuyển sang Bảo mật cao, vào Lịch sử lấy lại bản 1 | Có phiên bản 3, xem được trong app | Đạt (tự động) |

### File và Bảo mật cao

| Mã | Người | Các bước | Phải thấy | Kết quả |
|---|---|---|---|---|
| TC-30 | Mai | Gửi file sai loại, file giả đuôi PDF | Bị từ chối, có câu giải thích | Đạt (tự động) |
| TC-31 | Trang ngoài | Gửi yêu cầu tải file lên từ trang khác | Máy chủ trả 403 | Đạt (tự động) |
| TC-32 | Lan | Gửi PDF 7 MB | Đăng, xem và tải về đủ dung lượng | Đạt (tự động) |
| TC-33 | Lan | Gửi Excel có cột ngày và phần trăm | Hiện 29/12/2026 và 5.5% | Đạt (tự động) |
| TC-34 | Lan | Gửi Excel có ô trống, mũi tên và cột thứ 29 | Không lệch ô, không mất cột, thấy mũi tên | Đạt (tự động) |
| TC-35 | Lan | Gửi Word có một ô bảng dài 150 dòng | Đọc đủ 150 dòng, sang trang sau | Đạt (tự động) |
| TC-36 | Mai | Viết trong app một bảng có ảnh trong ô | Ảnh hiện trong ô khi xem | Đạt (xem file PDF tạo ra) |
| TC-37 | Mai, Nam | Nam mở tài liệu Bảo mật cao của Mai | Mai nhận tin có người đang xem, nhật ký có tên Nam | Đạt (tự động) |
| TC-38 | Nam | Dùng lại đường dẫn nội dung Bảo mật cao của Mai | Không mở được | Đạt (tự động) |

### Phòng, thành viên, vai trò

| Mã | Người | Các bước | Phải thấy | Kết quả |
|---|---|---|---|---|
| TC-40 | Nam | Xóa tài liệu của Mai | Phải ghi lý do, Mai nhận tin | Đạt (tự động) |
| TC-41 | Mai, Nam | Mai xin đăng lại, Nam đồng ý | Tài liệu hiện lại đủ phiên bản | Đạt (tự động) |
| TC-42 | Oanh | Thêm thành viên làm trưởng phòng | Chờ trưởng phòng nhân sự duyệt | Đạt (tự động) |
| TC-43 | Oanh | Đề nghị xóa thành viên | Người đó vẫn dùng app tới khi trưởng phòng đồng ý | Đạt (tự động) |
| TC-44 | Hà | Đưa người còn phụ trách tài liệu ra khỏi phòng không có trưởng phòng khác | Phải bàn giao trước | Đạt (tự động) |
| TC-45 | Hà | Sửa phòng của Đức, chọn trưởng phòng khác | Báo tài khoản dùng chung không đổi được, Đức vẫn là trưởng phòng | Đạt (tự động, database) |
| TC-46 | Quản trị viên | Đặt vai trò hoặc quyền quản trị cho người đã xóa | Bị từ chối | Đạt (tự động, database) |
| TC-47 | Quản trị viên | Xóa loại tài liệu đang dùng | Không có nút Xóa | Đạt (tự động) |
| TC-48 | Quản trị viên | Khôi phục phòng, đặt tên "Chung" | Báo không đặt được tên này | Đạt (tự động, database) |
| TC-49 | Mai, Quản trị viên | Mở tab Phòng | Phòng Chung đứng đầu, không có trưởng phòng, không có nút sửa | Đạt (tự động) |
| TC-50 | Mai, Lan | Mai đăng tài liệu mức Chung, thuộc Dự án Nước sạch. Lan mở phòng Chung | Lan thấy tài liệu, ghi "Mai - thuộc phòng Dự án Nước sạch". Trang Dự án Nước sạch không có tài liệu này | Đạt (tự động) |
| TC-51 | Quản trị viên | Đăng tài liệu (không có ô Thuộc phòng), sửa tài liệu người khác đăng ở đó | Làm được. Thành viên khác không sửa được | Đạt (tự động) |
| TC-52 | Quản trị viên, Hà | Đổi tên, xóa, đặt trưởng phòng, đưa người ra khỏi phòng Chung | Không có nút, và database từ chối | Đạt (tự động, database) |
| TC-53 | Hà | Thêm thành viên mà không chọn phòng | Tạo được, người đó ở phòng Chung | Đạt (tự động) |
| TC-54 | Mai | Ô soạn đang trống, bấm Đậm, Nghiêng, Gạch chân rồi bấm lại | Nút sáng khi bật, tắt khi bấm lại | Đạt (tự động) |
| TC-55 | Mọi vai | Mở mọi trang, mọi hộp thoại ở màn 393 × 852 có chạm, bản tiếng Việt và tiếng Anh | Không tràn ngang, không cắt chữ, thanh dưới không che nội dung cuối, có bàn phím vẫn tới được nút | Đạt (giả lập, 28/12/2026) |
| TC-56 | Mai | Đăng tài liệu, chọn Bảo mật cao | Hiện lưu ý, bấm đăng thì hỏi xác nhận và nêu người được xem | Đạt (tự động) |
| TC-57 | Mai, Nam | Mở Người xem và Sửa của tài liệu Bảo mật cao đã đăng | Mức xem, người xem, phòng chỉ để xem. Database từ chối mọi cách đổi | Đạt (tự động) |
| TC-58 | Mai | Đang viết thì phiên hết, bấm lưu, đăng nhập lại | Báo có tài liệu viết dở, mở tiếp đủ chữ, chưa đăng | Đạt (tự động) |
| TC-59 | Nam | Mở tài liệu của phòng mình trên điện thoại và máy tính | Quản lý tài liệu có đủ Sửa, Lịch sử phiên bản, Người xem, Theo dõi xác nhận, Đổi người phụ trách, Xóa | Đạt (tự động) |
| TC-60 | Mai, Lan | Mai đăng mức Giới hạn, chọn phòng Chung ở popup người xem | Lan thấy ở phòng Chung, không thấy ở Dự án Nước sạch | Đạt (tự động) |
| TC-61 | Người ngoài | Lọc theo mã của một phòng riêng tư | Không ra tài liệu nào, không lộ tên phòng | Đạt (tự động, database) |

## Thử trên máy thật

Mỗi máy làm đủ các dòng sau trên https://tra-cuu-tai-lieu.vercel.app, ghi Đạt hoặc Hỏng. App online dùng chung một database, nên dùng tên tài liệu bắt đầu bằng "Thử" và xóa sau khi xong.

| Mã | Máy | Các bước | Phải thấy | Kết quả |
|---|---|---|---|---|
| M-01 | iPhone, Safari | Đăng nhập, bấm vào ô tìm và gõ | Trang không tự phóng to, bàn phím không che ô | Chưa thử |
| M-02 | iPhone, Safari | Cuộn trang chủ và một tài liệu | Đầu màn hình không mờ, không chồng chữ | Chưa thử |
| M-03 | iPhone, Safari | Chia sẻ, Thêm vào MH chính, mở từ biểu tượng | Mở như một app, không có thanh địa chỉ, vẫn đăng nhập | Chưa thử |
| M-04 | iPhone, Safari | Mở tài liệu nhiều trang, chụm hai ngón | Phóng to được, chữ nét, cuộn được | Chưa thử |
| M-05 | iPhone, Safari | Đăng tài liệu, chọn file từ ứng dụng Tệp | Gửi xong, xem được | Chưa thử |
| M-06 | iPhone, Safari | Mở tài liệu Bảo mật cao, giữ ngón tay trên chữ | Không bôi đen được, có dấu chìm mang tên mình | Chưa thử |
| M-07 | iPhone, Safari | Đang gửi file thì tắt mạng, bật lại | Có câu báo lỗi, gửi lại được | Chưa thử |
| M-08 | Android, Chrome | Làm lại M-01, M-04, M-05, M-06 và Cài app | Như trên | Chưa thử |
| M-09 | iPad | Xoay ngang và dọc ở trang chủ và trang sửa | Không tràn ngang, không mất nút | Chưa thử |
| M-10 | Máy tính, Edge và Safari | Đăng, sửa, xuất bản một tài liệu | Như trên Chrome | Chưa thử |

## Dữ liệu thử

### Tạo tự động

```bash
npm run build && npm start      # đăng nhập một lần rồi tắt app
npm run tao-du-lieu -- --nguoi 200 --tai-lieu 3000
npm start
```

- Tạo 12 phòng, 200 người và 3.000 tài liệu giả. Thêm `--phong` để đổi số phòng. Người được tạo tên `thu.0001` đến `thu.0200`, dùng chung mật khẩu của tài khoản dùng thử. Mười hai người đầu là trưởng phòng.
- Lệnh chỉ chạy với database trên máy. Gặp địa chỉ database trên mạng thì dừng, không ghi gì.
- Muốn xóa dữ liệu này: tắt app rồi xóa thư mục `.du-lieu`.

### Nhập bằng tay

| Bước | Người | Nhập | Để thử |
|---|---|---|---|
| 1 | Quản trị viên | Thêm phòng "Phòng Thử", Riêng tư | Người ngoài không thấy tên phòng |
| 2 | Hà | Thêm thành viên "Người Thử Một", tên đăng nhập `thu.mot`, phòng "Phòng Thử", Trưởng phòng | Mật khẩu tạm, kích hoạt, đổi mật khẩu |
| 3 | Hà | Thêm "Người Thử Hai", `thu.hai`, cùng phòng, Thành viên | Hai vai trò khác nhau |
| 4 | `thu.hai` | Đăng ba tài liệu: "Thử Chung", "Thử Giới hạn", "Thử Bảo mật cao" | Ai xem được từng mức |
| 5 | `thu.hai` | Tên dài 200 ký tự, mô tả có dấu `%`, `_`, `<b>`, biểu tượng cảm xúc | Không vỡ trang, không mất chữ |
| 6 | `thu.hai` | Lần lượt gửi các file trong bộ file thử | File đúng thì nhận, file sai thì có câu báo |
| 7 | Mai | Mở link "Thử Giới hạn" | Giống hệt link sai |

Bộ file thử gồm PDF, Word, Excel hợp lệ, PDF 9 MB, PDF quá 10 MB, file giả đuôi, file hỏng và file sai loại.

## Hiệu năng

Đo trên máy thử với PostgreSQL 16, hơn 200 người và khoảng 3.000 tài liệu, thời gian máy chủ trả xong trang (giá trị giữa của 3 lần). Bản online thêm thời gian đường truyền.

| Trang | Trước | Sau |
|---|---|---|
| Trang chủ | 0,49 giây | 0,07 giây |
| Tất cả tài liệu | 0,84 giây | 0,10 giây |
| Tất cả tài liệu, trang quá lớn | 1,71 giây | 0,14 giây |
| Tìm "tạm ứng" | 1,46 giây | 0,21 giây |
| Trang một phòng | 0,44 giây | 0,08 giây |
| Thông báo | 1,62 giây | 0,09 giây |
| Việc của tôi | 1,06 giây | 0,04 giây |

- 20 người bấm liên tục cùng lúc, 300 lượt trên máy thử: một nửa dưới 0,51 giây, 95% dưới 0,68 giây, không lượt nào lỗi.
- Mức nên giữ: mỗi trang dưới 0,3 giây ở máy thử với 3.000 tài liệu. Đổi chính sách đọc hoặc câu tìm thì đo lại.

### Sau khi tối ưu mã ngày 28/12/2026

Cùng máy thử, 241 người và 3.060 tài liệu, giá trị giữa của 7 đến 9 lần, tính bằng mili giây. Trước và sau cho cùng nội dung trang ở cả 27 trang đã so.

| Trang | Trước | Sau |
|---|---|---|
| Trang chủ | 89 | 77 |
| Tất cả tài liệu | 168 | 83 |
| Tìm "tạm ứng" | 365 | 179 |
| Danh sách phòng | 213 | 63 |
| Phòng Chung | 179 | 105 |
| Đăng tài liệu | 127 | 44 |
| Thông báo | 119 | 93 |
| Thành viên, quản trị viên mở | 758 | 76 |
| Thành viên, người của Phòng Nhân sự mở | 684 | 149 |
| Bảng quản trị | 606 | 60 |

- Mã trình duyệt phải tải ở trang chủ: từ 204 KB xuống 186 KB sau khi nén. Người dùng tiếng Anh tải thêm phần từ điển.

## Giới hạn còn lại

- Excel dài hơn 5.000 hàng hoặc rộng hơn 200 cột thì app chỉ hiện phần đầu và chưa có câu báo. Tài liệu Chung và Giới hạn vẫn tải được file gốc.
- Biểu tượng cảm xúc và chữ Trung, Nhật, Hàn hiện thành ô vuông trong bản xem. Muốn hiện đủ phải thêm phông chữ nặng hơn.
- Tài liệu đang chờ xuất bản dùng một loại thì trang Loại tài liệu ghi 0 và có nút Xóa, bấm vào thì app báo loại đang có tài liệu.
- Trang tính, hàng, cột ẩn của Excel không hiện và không tìm được trong app, nhưng vẫn còn trong file gốc tải về.
- Tài liệu Word, Excel dài vẫn chậm ở lần mở đầu tiên. Từ lần sau app dùng lại bản đã dựng.
