# Bộ bàn giao cho Claude Code

> **Đọc khi** mới tiếp quản dự án. Đọc `CLAUDE.md` ở gốc repo trước, rồi tới file này.

## Tình trạng

| Mục | Hiện tại |
|---|---|
| App | Đang chạy ở <https://tra-cuu-tai-lieu.vercel.app>, mã app tại commit `61f56fd` (28/12/2026) |
| Tài liệu | Đối chiếu với mã nguồn ngày 28/12/2026 |
| Kiểm thử | Cả bốn phép kiểm tra tự động đều đạt, xem [07-kiem-thu-va-van-hanh.md](07-kiem-thu-va-van-hanh.md) |
| Phạm vi | Không thêm tính năng, chỉ rà lỗi và bổ sung tài liệu |
| Đang chờ | Chủ dự án quyết định các điểm ở [08-viec-con-mo.md](08-viec-con-mo.md) |

## Mục lục

| File | Trả lời câu hỏi |
|---|---|
| [01-boi-canh.md](01-boi-canh.md) | Vì sao có app, làm cho ai, làm đến đâu |
| [02-quy-dinh.md](02-quy-dinh.md) | Các quy định đã chốt, theo từng phần của app |
| [03-phan-quyen.md](03-phan-quyen.md) | Ai làm được gì, hàm nào trong database quyết định |
| [04-kien-truc.md](04-kien-truc.md) | Một yêu cầu đi qua đâu, file nào lo việc gì |
| [05-database.md](05-database.md) | Bảng, hàm, cách đổi database đang chạy, dữ liệu mẫu |
| [06-giao-dien.md](06-giao-dien.md) | Danh sách trang, thành phần dùng chung, quy ước giao diện |
| [07-kiem-thu-va-van-hanh.md](07-kiem-thu-va-van-hanh.md) | Kiểm thử, đưa lên mạng, xử lý sự cố |
| [08-viec-con-mo.md](08-viec-con-mo.md) | Việc còn mở và điểm chờ quyết định |
| [09-lich-su.md](09-lich-su.md) | Dự án đã đổi thế nào, nguồn nào cũ không nên dùng |
| [10-test-case.md](10-test-case.md) | Test case, lỗi đã sửa, dữ liệu thử, thử máy thật, hiệu năng |
| [so-do-database.png](so-do-database.png) | Sơ đồ 31 bảng |

## Khi tài liệu và mã khác nhau

Mã cho biết app đang làm gì. [02-quy-dinh.md](02-quy-dinh.md) cho biết app phải làm gì. Gặp chỗ lệch thì báo chủ dự án trước khi sửa.

## Gói riêng

Đặc tả BRD, URD, SRS, 148 bản vẽ màn hình, góp ý và lời gốc của chủ dự án nằm trong gói riêng, vì repo này công khai. Chủ dự án giải nén gói thành thư mục `tai-lieu-rieng/` ở gốc repo, `.gitignore` đã chặn thư mục này. Không chép nội dung của nó lên GitHub. Cần mà chưa thấy thư mục thì hỏi chủ dự án.

## Giữ bộ này đúng

Đổi app thì sửa file liên quan trong cùng pull request. Mỗi điều chỉ ghi ở một file, chỗ khác dẫn link tới. Mỗi file mở đầu bằng tiêu đề và dòng "Đọc khi".
