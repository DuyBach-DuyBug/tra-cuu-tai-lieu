# Phân quyền

Quyền đặt trong database, giao diện chỉ ẩn nút cho gọn. Một trang viết sót kiểm tra vẫn không lấy được dữ liệu của người khác, miễn là trang đó dùng `voiPhien`.

## Ai làm được gì

Ai cũng ở phòng Chung, phòng này không có trưởng phòng. "Mọi phòng" trong bảng không gồm phòng Chung ở các việc sửa giới thiệu, Đọc trước, đặt trưởng phòng, thêm, sửa, xóa phòng: không ai làm được các việc đó với phòng Chung.

| Việc | Thành viên | Trưởng phòng | Thành viên nhân sự | Trưởng phòng nhân sự | Quản trị viên |
|---|---|---|---|---|---|
| Tìm, xem và tải tài liệu Chung | Có | Có | Có | Có | Có |
| Xem và tải tài liệu Giới hạn | Khi được chọn | Cả phòng mình | Khi được chọn | Cả phòng mình | Khi phòng mình được xem |
| Xem tài liệu Bảo mật cao | Khi được chọn | Cả phòng mình | Khi được chọn | Cả phòng mình | Khi phòng mình được xem |
| Tải tài liệu Bảo mật cao | Không | Không | Không | Không | Không |
| Viết và đăng tài liệu | Phòng công khai và phòng mình | Phòng công khai và phòng mình | Mọi phòng | Mọi phòng | Phòng Chung và phòng mình thuộc về |
| Lưu và xem bản nháp của mình | Có | Có | Có | Có | Có |
| Thêm loại tài liệu | Có | Có | Có | Có | Có |
| Đổi tên, xóa loại tài liệu | Không | Không | Không | Không | Có |
| Sửa tài liệu, xem và lấy lại bản cũ, theo dõi xác nhận | Tài liệu mình phụ trách | Cả phòng mình | Tài liệu mình phụ trách | Cả phòng mình | Tài liệu Chung |
| Đổi người được xem (tài liệu Bảo mật cao: không ai) | Tài liệu mình phụ trách | Cả phòng mình | Tài liệu mình phụ trách | Cả phòng mình | Không |
| Xem nhật ký mở, nhật ký tải và ai đang xem | Tài liệu mình phụ trách | Cả phòng mình | Tài liệu mình phụ trách | Cả phòng mình | Không |
| Xóa tài liệu | Tài liệu mình phụ trách | Cả phòng mình | Tài liệu mình phụ trách, và mọi tài liệu Chung | Cả phòng mình, và mọi tài liệu Chung | Mọi tài liệu Chung |
| Xem tài liệu trong mục Đã xóa | Tài liệu của mình | Tài liệu của mình | Tài liệu của mình | Tài liệu của mình | Tài liệu của mình |
| Đăng lại tài liệu đã xóa | Tự xóa: ngay. Người khác xóa: chờ người đó đồng ý | Tự xóa: ngay. Người khác xóa: chờ người đó đồng ý | Tự xóa: ngay. Người khác xóa: chờ người đó đồng ý | Tự xóa: ngay. Người khác xóa: chờ người đó đồng ý | Đồng ý với tài liệu mình đã xóa |
| Sửa câu giới thiệu phòng, sắp danh sách “Đọc trước” | Không | Có | Không | Có | Mọi phòng |
| Giao lại tài liệu của người đã xóa | Không | Có | Không | Có | Mọi phòng |
| Thêm, sửa thành viên | Không | Không | Phòng khác | Mọi người trừ quản trị viên | Mọi người |
| Xóa thành viên | Không | Không | Đề nghị, phòng khác | Đề nghị, phòng khác | Xóa ngay |
| Đồng ý xóa thành viên | Không | Người của phòng mình | Không | Người là trưởng phòng hoặc không có trưởng phòng | Như trưởng phòng nhân sự |
| Khôi phục thành viên đã xóa | Không | Không | Không | Không | Có |
| Đặt trưởng phòng | Không | Không | Đề nghị, chờ duyệt | Có | Có |
| Xem nhật ký thay đổi quyền | Không | Không | Có | Có | Có |
| Thêm, sửa và đề nghị xóa phòng | Không | Không | Có | Có | Có |
| Đồng ý xóa phòng | Không | Phòng mình | Không | Khi nhân sự đề nghị | Không cần ai đồng ý khi tự xóa |
| Khôi phục phòng đã xóa | Không | Không | Không | Không | Có |
| Đưa người ra khỏi phòng | Không | Phòng mình | Có | Có | Có |
| Thấy phòng riêng tư | Phòng mình thuộc về | Phòng mình thuộc về | Có | Có | Để quản lý |
| Bàn giao tài liệu khi có người rời phòng | Không | Không | Trừ tài liệu của trưởng phòng | Có | Có |

Quản trị viên vượt mọi quyền **quản lý**, nhưng không đọc nội dung tài liệu Giới hạn và Bảo mật cao, trừ khi là thành viên của phòng được xem. Khi phải giao lại tài liệu mình không được xem, quản trị viên không thấy tên tài liệu và không giao cho chính mình được.

Nhân sự không sửa được chính mình và quản trị viên. Người trong Phòng Nhân sự thì chỉ trưởng phòng nhân sự và quản trị viên sửa được.

## Hàm quyết định trong database

Các hàm này nằm ở `sql/02_luoc_do.sql`. Vài hàm đã được thay trong `sql/cap-nhat/`, nên luôn tìm bản cuối cùng bằng `grep -rn "function ten_ham" sql`.

| Hàm | Trả lời |
|---|---|
| `toi()` | Ai đang gọi. NULL khi phiên hết hạn, tài khoản chưa kích hoạt hoặc đã xóa. Mọi quyền bắt đầu từ đây |
| `nguoi_xem_duoc(u,t)`, `xem_duoc(t)` | Người này đọc được tài liệu này không |
| `tai_lieu_toi_xem_duoc()` | Mọi tài liệu tôi đọc được, dùng trong chính sách đọc cho nhanh. Đổi quy tắc xem thì sửa cả hàm này và `nguoi_xem_duoc` |
| `sua_duoc(t)` | Sửa, xem bản cũ, theo dõi xác nhận |
| `quyet_nguoi_xem(t)` | Đổi người xem, xem nhật ký mở. Không gồm quản trị viên |
| `xoa_bai_duoc(t)` | Xóa tài liệu |
| `xac_nhan_dang_lai_duoc(t)` | Đồng ý cho đăng lại |
| `thay_phong(n)` | Thấy phòng và tên phòng |
| `dang_duoc(u,n)` | Đăng vào phòng, chọn phòng làm phòng được xem |
| `quan_ly_phong(n)` | Trưởng phòng đó hoặc quản trị viên |
| `quan_ly_thanh_vien()` | Nhân sự hoặc quản trị viên |
| `sua_duoc_nguoi(u)` | Sửa được tài khoản này |
| `duyet_nhan_su()` | Trưởng phòng nhân sự hoặc quản trị viên |
| `truong_phong_cua(q,u)` | q có phải trưởng phòng của một phòng mà u thuộc về |
| `can_ban_giao(u)`, `ban_giao(u,n,nhan)` | Việc bàn giao khi rời phòng |

`la_quan_tri` là một cột của người dùng, không phải vai trò trong phòng. Vai trò trong phòng chỉ có `thanh_vien` và `truong_phong`. "Nhân sự" nghĩa là thuộc phòng có `la_nhan_su = true`.

## Không để lộ tài liệu kín

- Mọi lý do từ chối ở `GET /api/tep/[pb]` trả cùng một phản hồi 404.
- `canTaiLieu` trong `src/lib/truy-van.ts` gọi `notFound()` khi không có quyền.
- Tìm kiếm và danh sách chạy bằng quyền người gọi (`security invoker`), nên RLS lọc trước.
- Cảnh báo trùng tên, số đếm, tên phòng riêng tư, thông báo và mục chờ giao lại đều phải lọc như vậy.
- Trang bị ẩn theo vai trò cũng dùng `notFound()`, không báo "bạn không có quyền".

## Khi thêm hoặc sửa một quyền

1. Kiểm tra quy định ở `02-quy-dinh.md`. Quy định chưa có thì hỏi chủ dự án.
2. Sửa trong một file `sql/cap-nhat` mới.
3. Thêm phép thử cho cả người được phép và người không được phép, ở `kiem-thu/du-lieu/`.
4. Thử lại đủ các đường: tìm, link trực tiếp, trang phòng, thông báo, tải file.
