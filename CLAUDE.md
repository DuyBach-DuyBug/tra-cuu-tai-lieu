# App tra cứu tài liệu nội bộ

App web cho một tổ chức phi lợi nhuận khoảng 200 người: tìm đúng bản tài liệu đang dùng, mỗi người chỉ thấy tài liệu mình được xem. Bản demo, toàn bộ là dữ liệu giả. Hạn nộp: trước thứ Ba 29/12/2026.

- Bản online: https://tra-cuu-tai-lieu.vercel.app. Mỗi lần đẩy lên `main`, Vercel tự đưa bản mới lên mạng.
- Công nghệ: Next.js (App Router), React, TypeScript, Tailwind 4, PostgreSQL (Supabase khi online, PGlite khi chạy trên máy). Không dùng Supabase Auth, Supabase Storage hay dịch vụ AI.

## Đọc gì trước

Mục lục đầy đủ: [docs/ban-giao/README.md](docs/ban-giao/README.md). Đọc theo việc đang làm:

| Khi làm | Đọc |
|---|---|
| Bất kỳ thay đổi nào về hành vi | [02-quy-dinh.md](docs/ban-giao/02-quy-dinh.md): quy định đã chốt |
| Quyền xem, quyền sửa, xóa, bàn giao | [03-phan-quyen.md](docs/ban-giao/03-phan-quyen.md) |
| Trang, nút, luồng gọi máy chủ | [04-kien-truc.md](docs/ban-giao/04-kien-truc.md), [06-giao-dien.md](docs/ban-giao/06-giao-dien.md) |
| Bảng, hàm SQL, dữ liệu mẫu | [05-database.md](docs/ban-giao/05-database.md) |
| Chạy, kiểm thử, đưa lên mạng, sự cố | [07-kiem-thu-va-van-hanh.md](docs/ban-giao/07-kiem-thu-va-van-hanh.md) |
| Test case, dữ liệu thử, hiệu năng | [10-test-case.md](docs/ban-giao/10-test-case.md) |
| Chọn việc tiếp theo | [08-viec-con-mo.md](docs/ban-giao/08-viec-con-mo.md) |

Nếu có thư mục `tai-lieu-rieng/` thì đọc `tai-lieu-rieng/BAT-DAU.md` ngay sau file này. Thư mục đó chứa đặc tả đầy đủ, bản vẽ từng màn và lời gốc của chủ dự án. Nó không nằm trên GitHub và không được đưa lên.

## Quy tắc làm việc của chủ dự án (bắt buộc)

1. **Không tự thêm bất cứ thứ gì** chưa có trong bản vẽ hoặc chưa được duyệt: nút, dòng chữ, ô tìm, quy tắc ngầm. Muốn thêm thì hỏi trước.
2. **Đổi giao diện thì vẽ trước.** Chủ dự án đồng ý bản vẽ rồi mới sửa app.
3. Yêu cầu gần nhất về phạm vi (27/12/2026): không thêm tính năng, chỉ rà lỗi và bổ sung tài liệu. Còn hiệu lực cho tới khi chủ dự án nói khác.
4. Chỉ cập nhật BRD, URD, SRS khi chủ dự án yêu cầu. Gom nhiều góp ý rồi sửa một lần để tiết kiệm token.
5. Góp ý chưa rõ thì hỏi trước khi sửa. Đọc hết các góp ý, kể cả góp ý chưa gửi riêng cho Claude.
6. Trả lời bằng tiếng Việt, ngắn, kết quả lên đầu, tránh từ kỹ thuật khi không cần. Xưng "tôi", gọi chủ dự án là "bạn". Trong tài liệu viết "chủ dự án". Không gọi là "anh" hay "chị".
7. Báo đúng điều đã kiểm tra. Chưa thử trên bản online hoặc iPhone thật thì nói rõ.

## Bảo mật (bắt buộc)

- Repo này **công khai**. Không ghi mật khẩu, `MAT_KHAU_MAU`, `POSTGRES_URL`, email hay thông tin cá nhân thật vào mã, commit, issue hoặc pull request.
- Chỉ dùng dữ liệu giả. Không gửi nội dung tài liệu cho dịch vụ AI hay dịch vụ ngoài khi chủ dự án chưa cho phép riêng.
- Người không được xem thì không được biết tài liệu tồn tại: không lộ tên, số đếm, gợi ý, thông báo hay câu lỗi khác với trường hợp link sai.

## Từ dùng trên giao diện

- Dùng "tài liệu", không dùng "bài". Dùng "phòng", không dùng "nhóm". Mức xem là **Chung, Giới hạn, Bảo mật cao**, không dùng "Nội bộ".
- Năm cách gọi: Thành viên, Trưởng phòng, Thành viên nhân sự, Trưởng phòng nhân sự, Quản trị viên.
- Mọi câu trên giao diện viết trong `t("...")` và có bản tiếng Anh ở `src/lib/tieng-anh.ts`.
- Mã đặt tên bằng tiếng Việt không dấu. Vài tên cũ còn giữ: `xoa_bai` là xóa tài liệu, `kho` là mục Đã xóa, `bao_sai` là báo lỗi.

## Quy tắc kỹ thuật

- **Database đang chạy:** chỉ thêm file mới `sql/cap-nhat/NNN_ten.sql` với số kế tiếp (hiện đã có 001 đến 005). Không sửa `sql/00_rieng.sql`, `sql/02_luoc_do.sql` hay file cập nhật đã đưa lên mạng.
- **Đọc** qua chính sách từng dòng (RLS). **Ghi** chỉ qua hàm `security definer` tự kiểm tra quyền. Hàm mới phải thu quyền gọi mặc định rồi cấp lại cho `authenticated`, mẫu ở `05-database.md`.
- Dùng `voiPhien` cho mọi việc của người dùng. `voiMayChu` bỏ qua RLS, chỉ dành cho đăng nhập, mật khẩu, kho file, dữ liệu mẫu.
- Thao tác ghi từ giao diện đi qua `lam` hoặc `lamTruoc` trong `src/lib/lam.ts`.
- Trang bên trong gọi `canNguoi()` trước tiên.
- Giữ `regions: ["hnd1"]` trong `vercel.json`, cùng nơi với database ở Tokyo.

## Lệnh

```bash
npm ci
npm run dev            # cần MAT_KHAU_MAU trong .env.local
npm run kieu           # kiểm tra kiểu
npm run kiem-chu       # câu tiếng Việt nào thiếu bản tiếng Anh
npm run test:du-lieu   # quyền và quy tắc trong database
npm run build && npm run test:app            # bấm thử app bằng trình duyệt
npm run test:app -- "Nhân sự"                # chỉ một nhóm phép thử
npm run tao-du-lieu -- --tai-lieu 3000       # dữ liệu giả số lượng lớn, chỉ trên máy
```

Trước khi đưa lên `main`: cả bốn phép kiểm tra đều đạt. Đổi quyền hay quy tắc thì thêm phép thử trong `kiem-thu/`. Đẩy lên `main` là thay đổi app người khác đang dùng, nên chỉ làm khi chủ dự án đã đồng ý với thay đổi đó.
