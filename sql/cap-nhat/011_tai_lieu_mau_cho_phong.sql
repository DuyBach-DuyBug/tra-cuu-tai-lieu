-- Tài liệu mẫu nội bộ cho từng phòng, mức Giới hạn, để trang phòng không trống khi tài liệu mức Chung chỉ hiện ở phòng Chung. Toàn bộ là dữ liệu giả.
-- Chỉ thêm, không sửa hay xóa gì đang có. Chỉ chạy khi có phòng mẫu và người trong phòng đó, nên database không dùng dữ liệu mẫu thì không có thay đổi.
-- Database mới tạo chưa có người lúc chạy file này. napDuLieuMau chạy lại đúng file này sau khi đã có người và phòng.
do $mau$ declare r record; ma text:='-0000-4000-8000-'; tl uuid; pb uuid; ai uuid; g uuid; begin
  for r in select * from (values
    (1,1,'{1}'::int[],'Danh sách người đầu mối ở điểm trường','huong_dan','mai','2026-12-11 08:30+07'::timestamptz,'liên hệ, đầu mối',
     '<table><tr><th>Điểm trường</th><th>Người đầu mối</th><th>Giờ gọi được</th></tr><tr><td>Điểm trường A</td><td>Người mẫu 1</td><td>11:00 đến 13:00</td></tr><tr><td>Điểm trường B</td><td>Người mẫu 2</td><td>Sau 16:30</td></tr><tr><td>Điểm trường C</td><td>Người mẫu 3</td><td>11:00 đến 13:00</td></tr></table><p>Gọi trước ít nhất hai ngày khi muốn đến.</p><p>Dữ liệu giả dùng để thử app.</p>'),
    (2,1,'{1}'::int[],'Biên bản họp nhóm tháng 12','bieu_mau','nam','2026-12-07 08:30+07'::timestamptz,'biên bản, họp',
     '<h3>Đã thống nhất</h3><ul><li>Lắp xong bồn nước ở Điểm trường B trước ngày 15/01/2027.</li><li>Mai gửi ảnh thực địa mỗi thứ Sáu.</li></ul><h3>Việc cần làm</h3><table><tr><th>Việc</th><th>Người làm</th><th>Hạn</th></tr><tr><td>Đặt lõi lọc dự phòng</td><td>Đỗ Anh Tú</td><td>05/01/2027</td></tr><tr><td>Hẹn lịch với Điểm trường C</td><td>Vũ Thị Hạnh</td><td>08/01/2027</td></tr></table><p>Dữ liệu giả dùng để thử app.</p>'),
    (3,1,'{1,3}'::int[],'Danh sách vật tư cần mua quý 1','bieu_mau','tu.do','2026-12-04 08:30+07'::timestamptz,'vật tư, mua sắm',
     '<table><tr><th>Vật tư</th><th>Số lượng</th><th>Dùng ở</th></tr><tr><td>Lõi lọc</td><td>12 cái</td><td>Cả ba điểm trường</td></tr><tr><td>Ống nhựa</td><td>60 mét</td><td>Điểm trường B</td></tr><tr><td>Chai lấy mẫu</td><td>30 cái</td><td>Lấy mẫu tháng 1</td></tr></table><p>Phòng Hành chính cùng xem để đặt mua.</p><p>Dữ liệu giả dùng để thử app.</p>'),
    (4,2,'{2}'::int[],'Kế hoạch mở thư viện năm 2027','huong_dan','nam','2026-12-13 08:30+07'::timestamptz,'kế hoạch, thư viện',
     '<h3>Mốc chính</h3><table><tr><th>Thời gian</th><th>Việc</th></tr><tr><td>Tháng 1</td><td>Sửa phòng đọc, lắp kệ</td></tr><tr><td>Tháng 2</td><td>Nhận và phân loại sách</td></tr><tr><td>Tháng 3</td><td>Mở cửa thử hai buổi mỗi tuần</td></tr></table><p>Dữ liệu giả dùng để thử app.</p>'),
    (5,2,'{2}'::int[],'Lịch trực thư viện tháng 1','huong_dan','mai','2026-12-10 08:30+07'::timestamptz,'lịch trực',
     '<table><tr><th>Tuần</th><th>Người trực</th></tr><tr><td>Tuần 1</td><td>Mai</td></tr><tr><td>Tuần 2</td><td>Ngô Minh Châu</td></tr><tr><td>Tuần 3</td><td>Mai</td></tr><tr><td>Tuần 4</td><td>Nam</td></tr></table><p>Ai bận thì đổi trước một ngày.</p><p>Dữ liệu giả dùng để thử app.</p>'),
    (6,2,'{2}'::int[],'Danh sách sách cần bổ sung','bieu_mau','mai','2026-12-03 08:30+07'::timestamptz,'mua sách, bổ sung',
     '<table><tr><th>Nhóm sách</th><th>Đang có</th><th>Cần thêm</th></tr><tr><td>Truyện thiếu nhi</td><td>120</td><td>80</td></tr><tr><td>Khoa học thường thức</td><td>45</td><td>40</td></tr><tr><td>Sách cho giáo viên</td><td>20</td><td>15</td></tr></table><p>Dữ liệu giả dùng để thử app.</p>'),
    (7,2,'{2}'::int[],'Biên bản nhận sách tặng','bieu_mau','nam','2026-11-24 08:30+07'::timestamptz,'sách tặng, biên bản',
     '<h3>Đợt nhận tháng 11</h3><ul><li>Nhận 64 cuốn, trong đó 5 cuốn rách bìa.</li><li>Sách rách để riêng ở kệ dưới cùng.</li></ul><p>Người giao: ....................</p><p>Người nhận: ....................</p><p>Dữ liệu giả dùng để thử app.</p>'),
    (8,3,'{3}'::int[],'Phân công việc Phòng Hành chính tháng 1','huong_dan','lan','2026-12-14 08:30+07'::timestamptz,'phân công, lịch làm việc',
     '<table><tr><th>Việc</th><th>Người phụ trách</th></tr><tr><td>Phòng họp và lễ tân</td><td>Lan</td></tr><tr><td>Máy tính và thiết bị</td><td>Phạm Văn Cường</td></tr><tr><td>Xe chung</td><td>Đặng Ngọc Ánh</td></tr><tr><td>Thư từ</td><td>Võ Thành Công</td></tr></table><p>Dữ liệu giả dùng để thử app.</p>'),
    (9,3,'{3}'::int[],'Danh sách nhà cung cấp văn phòng phẩm','bieu_mau','cuong.pham','2026-12-09 08:30+07'::timestamptz,'mua sắm, văn phòng phẩm',
     '<table><tr><th>Nhà cung cấp</th><th>Mặt hàng</th><th>Giao trong</th></tr><tr><td>Cửa hàng mẫu A</td><td>Giấy, bút, bìa hồ sơ</td><td>1 ngày</td></tr><tr><td>Cửa hàng mẫu B</td><td>Mực in</td><td>2 ngày</td></tr><tr><td>Cửa hàng mẫu C</td><td>Bàn ghế</td><td>7 ngày</td></tr></table><p>Dữ liệu giả dùng để thử app.</p>'),
    (10,3,'{3}'::int[],'Lịch bảo dưỡng xe năm 2027','huong_dan','lan','2026-12-06 08:30+07'::timestamptz,'xe, bảo dưỡng',
     '<table><tr><th>Xe</th><th>Lần 1</th><th>Lần 2</th></tr><tr><td>Xe mẫu 1</td><td>Tháng 3</td><td>Tháng 9</td></tr><tr><td>Xe mẫu 2</td><td>Tháng 4</td><td>Tháng 10</td></tr></table><p>Ghi số km vào sổ trước khi đưa xe đi.</p><p>Dữ liệu giả dùng để thử app.</p>'),
    (11,3,'{3}'::int[],'Sổ theo dõi chìa khóa và thẻ ra vào','bieu_mau','cuong.pham','2026-11-27 08:30+07'::timestamptz,'chìa khóa, thẻ',
     '<table><tr><th>Phòng</th><th>Số chìa</th><th>Người giữ</th></tr><tr><td>Phòng họp lớn</td><td>2</td><td>Lan</td></tr><tr><td>Kho hồ sơ</td><td>1</td><td>Phạm Văn Cường</td></tr><tr><td>Phòng máy chủ</td><td>1</td><td>Phạm Văn Cường</td></tr></table><p>Dữ liệu giả dùng để thử app.</p>'),
    (12,3,'{3}'::int[],'Các bước đón khách đến làm việc','quy_trinh','lan','2026-11-19 08:30+07'::timestamptz,'lễ tân, khách',
     '<ol><li>Xác nhận giờ đến và số người trước một ngày.</li><li>Giữ phòng họp, chuẩn bị nước.</li><li>Ghi tên khách ở lễ tân, đưa thẻ khách.</li><li>Thu lại thẻ khi khách về.</li></ol><p>Dữ liệu giả dùng để thử app.</p>'),
    (13,4,'{4}'::int[],'Kế hoạch tuyển người quý 1 năm 2027','huong_dan','ha','2026-12-12 08:30+07'::timestamptz,'tuyển dụng',
     '<table><tr><th>Vị trí</th><th>Số người</th><th>Cần trước</th></tr><tr><td>Điều phối thực địa</td><td>1</td><td>01/02/2027</td></tr><tr><td>Kế toán dự án</td><td>1</td><td>15/02/2027</td></tr></table><p>Hà lọc hồ sơ, Oanh hẹn lịch phỏng vấn.</p><p>Dữ liệu giả dùng để thử app.</p>'),
    (14,4,'{4}'::int[],'Câu hỏi phỏng vấn dùng chung','bieu_mau','oanh','2026-12-05 08:30+07'::timestamptz,'phỏng vấn, tuyển dụng',
     '<ul><li>Bạn đã từng làm việc ở địa bàn xa chưa?</li><li>Kể một lần bạn xử lý việc gấp.</li><li>Bạn sắp xếp việc trong tuần thế nào?</li></ul><p>Ghi nhận xét ngay sau buổi phỏng vấn.</p><p>Dữ liệu giả dùng để thử app.</p>'),
    (15,4,'{4}'::int[],'Việc cần làm khi có người mới vào','quy_trinh','oanh','2026-11-30 08:30+07'::timestamptz,'người mới, nhận việc',
     '<ol><li>Tạo tài khoản app và gửi mật khẩu tạm.</li><li>Nhờ Phòng Hành chính chuẩn bị máy tính và thẻ.</li><li>Gửi danh sách Đọc trước của phòng.</li><li>Hẹn nói chuyện sau hai tuần đầu.</li></ol><p>Dữ liệu giả dùng để thử app.</p>'),
    (16,4,'{4,5}'::int[],'Lịch chốt công hằng tháng','huong_dan','ha','2026-11-22 08:30+07'::timestamptz,'chấm công',
     '<table><tr><th>Việc</th><th>Hạn</th></tr><tr><td>Trưởng phòng gửi bảng công</td><td>Ngày 25</td></tr><tr><td>Phòng Nhân sự kiểm tra</td><td>Ngày 27</td></tr><tr><td>Chuyển cho Phòng Tài chính</td><td>Ngày 28</td></tr></table><p>Dữ liệu giả dùng để thử app.</p>'),
    (17,5,'{5}'::int[],'Lịch khóa sổ tháng 12','huong_dan','duc','2026-12-08 08:30+07'::timestamptz,'khóa sổ, kế toán',
     '<table><tr><th>Việc</th><th>Hạn</th><th>Người làm</th></tr><tr><td>Nhận chứng từ cuối cùng</td><td>29/12/2026</td><td>Hứa Minh Phúc</td></tr><tr><td>Đối chiếu ngân hàng</td><td>30/12/2026</td><td>Ngô Thanh Vân</td></tr><tr><td>Khóa sổ</td><td>31/12/2026</td><td>Đức</td></tr></table><p>Dữ liệu giả dùng để thử app.</p>'),
    (18,5,'{5}'::int[],'Các bước kiểm tra chứng từ','quy_trinh','van.ngo','2026-11-28 08:30+07'::timestamptz,'chứng từ, hóa đơn',
     '<ol><li>Đối chiếu số tiền trên hóa đơn và bảng kê.</li><li>Kiểm tra ngày, tên đơn vị và chữ ký.</li><li>Thiếu giấy tờ thì trả lại trong hai ngày làm việc.</li><li>Đủ thì đóng dấu và lưu theo tháng.</li></ol><p>Dữ liệu giả dùng để thử app.</p>'),
    (19,5,'{5}'::int[],'Phân công theo dõi ngân sách dự án','huong_dan','duc','2026-11-16 08:30+07'::timestamptz,'ngân sách, phân công',
     '<table><tr><th>Dự án</th><th>Người theo dõi</th></tr><tr><td>Dự án Nước sạch</td><td>Ngô Thanh Vân</td></tr><tr><td>Dự án Thư viện xã</td><td>Tống Diễm Quỳnh</td></tr></table><p>Gửi tình hình cho Đức vào thứ Hai đầu tháng.</p><p>Dữ liệu giả dùng để thử app.</p>')) v(n,p,xem,ten,loai,dn,luc,tk,nd) loop
    tl:=('00000005'||ma||lpad(r.n::text,12,'0'))::uuid; pb:=('00000006'||ma||lpad(r.n::text,12,'0'))::uuid; g:=('00000001'||ma||lpad(r.p::text,12,'0'))::uuid;
    -- Người viết đã nghỉ hay rời phòng thì trưởng phòng, rồi tới người khác trong phòng
    select u.id into ai from thanh_vien m join phong x on x.id=m.phong_id and x.xoa_luc is null join nguoi_dung u on u.id=m.nguoi_id and u.trang_thai='dang_dung'
      where m.phong_id=g order by u.ten_dang_nhap=r.dn desc,m.vai_tro='truong_phong' desc,u.ten limit 1;
    continue when ai is null or not exists(select 1 from loai_tai_lieu l where l.ma=r.loai) or exists(select 1 from tai_lieu where id=tl);
    insert into tai_lieu(id,ten,loai,tu_khoa,phong_id,pham_vi,phu_trach_id,ban_hieu_luc_id) values(tl,r.ten,r.loai,r.tk,g,'gioi_han',ai,pb);
    insert into phien_ban(id,tai_lieu_id,so,duong_dan_file,loai_file,noi_dung_soan,chu_trong_file,doi_gi,nguoi_dang,luc)
      values(pb,tl,1,'soan-'||pb||'.pdf','pdf',r.nd,trim(regexp_replace(r.nd,'(<[^>]*>)+',' ','g')),'Bản đầu tiên',ai,r.luc);
    insert into duoc_xem(tai_lieu_id,phong_id) select tl,y.id from unnest(r.xem) k join phong y on y.id=('00000001'||ma||lpad(k::text,12,'0'))::uuid and y.xoa_luc is null;
  end loop; end $mau$;
