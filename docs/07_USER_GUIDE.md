# DUNGlish (ETM) - Sổ Tay Hướng Dẫn Sử Dụng (User Manual)

Tài liệu này cung cấp hướng dẫn thao tác chi tiết từng bước cho cả 3 vai trò: **Quản Trị Viên (Admin)**, **Giáo Viên (Teacher)** và **Học Viên (Student)** trên nền tảng **DUNGlish**.

---

## 1. Dành Cho Quản Trị Viên (Admin)

### 1.1 Quản Lý Người Dùng (`/admin/users`)
1. **Thêm tài khoản mới:**
   - Nhấn nút **"Thêm người dùng"** ở góc trên bên phải.
   - Điền đầy đủ thông tin: Tên đăng nhập, Mật khẩu ban đầu, Họ tên, Email, Số điện thoại và Vai trò (`TEACHER` hoặc `STUDENT`).
   - Nhấn **"Lưu"** để tạo tài khoản.
2. **Khóa / Kích hoạt tài khoản:**
   - Trong bảng danh sách, nhấp vào công tắc trạng thái tại cột **"Trạng thái"** của tài khoản tương ứng.
   - Tài khoản bị khóa sẽ lập tức mất quyền đăng nhập và bị vô hiệu hóa mọi phiên làm việc hiện tại.
3. **Bộ lọc & Tìm kiếm:**
   - Sử dụng ô tìm kiếm để tìm nhanh theo Họ tên, Email hoặc Username.
   - Chọn tab vai trò (Tất cả / Học viên / Giáo viên) để lọc nhanh danh sách.

### 1.2 Quản Lý Lớp Học (`/admin/classes`)
1. **Tạo lớp học mới:**
   - Nhấn nút **"Tạo lớp học mới"**.
   - Nhập Tên lớp học (ví dụ: *IELTS Cấp Tốc 6.5+*), Mã lớp học (ví dụ: *IELTS-65*), Mô tả và Ngày bắt đầu/kết thúc.
   - Chọn **Giáo viên giảng dạy** từ danh sách giáo viên có trong hệ thống.
   - Nhấn **"Tạo lớp"**.
2. **Ghi danh học viên vào lớp:**
   - Nhấn vào chi tiết lớp học $\rightarrow$ Chuyển sang tab **"Học viên"**.
   - Nhấn **"Thêm học viên"** $\rightarrow$ Chọn học viên trong danh sách thả xuống $\rightarrow$ Xác nhận thêm.

### 1.3 Thống Kê Hệ Thống (`/admin/statistics`)
- Xem biểu đồ tổng quan về tổng số học viên đang theo học, số lớp học đang hoạt động, tỷ lệ hoàn thành bài kiểm tra và thống kê chuyên cần toàn hệ thống.

---

## 2. Dành Cho Giáo Viên (Teacher)

### 2.1 Quản Lý Lớp Học & Soạn Bài Giảng (`/teacher/classes`)
1. **Tạo bài học mới:**
   - Truy cập vào lớp học của bạn $\rightarrow$ Chọn mục **"Quản lý bài học"**.
   - Nhấn **"Thêm bài học"** $\rightarrow$ Điền tiêu đề bài học, tóm tắt lý thuyết ngữ pháp/từ vựng.
2. **Đính kèm tài liệu học tập:**
   - Trong bài học, nhấn nút **"Tải lên tài liệu"**.
   - Chọn tệp từ máy tính (hỗ trợ PDF, DOCX, slide bài giảng PPTX) để học viên có thể tải về tự học.

### 2.2 Lên Lịch Học Trực Tuyến & Phòng Học Meet (`/meet`)
1. **Bắt đầu họp ngay (Instant Meeting):**
   - Truy cập mục **DUNGlish Meet 2.0** trên thanh điều hướng.
   - Nhấn **"Bắt đầu họp ngay"** $\rightarrow$ Hệ thống tự sinh mã phòng ngẫu nhiên và đưa bạn vào phòng học trực tuyến.
   - Nhấn nút **"Chép link mời"** ở góc trên bên phải để gửi đường dẫn cho học viên tham gia.
2. **Lên lịch học cho lớp:**
   - Nhấn **"Lên lịch lớp"** $\rightarrow$ Chọn lớp học tương ứng $\rightarrow$ Chọn Ngày giờ bắt đầu và kết thúc.
   - Hệ thống tự động kiểm tra xung đột thời gian (trùng lịch) và hiển thị thông báo nhắc nhở cho học viên của lớp.
3. **Thao tác trong phòng học:**
   - **Bật/Tắt Micro & Camera:** Sử dụng 2 nút đầu tiên trên thanh điều khiển dưới cùng hoặc phím tắt `Ctrl + Space` (Micro), `Ctrl + V` (Camera).
   - **Chia sẻ màn hình:** Nhấn nút **Màn hình** để trình chiếu slide bài giảng hoặc tài liệu PDF cho học viên.
   - **Bảng trắng tương tác:** Nhấn nút **Bảng vẽ** để mở bảng trắng chung. Giáo viên và học viên có thể cùng vẽ, viết ghi chú và giải thích bài tập thời gian thực.
   - **Tự động ghi hình (Record):** Nhấn nút **Ghi hình** màu đỏ để quay lại toàn bộ buổi dạy. Khi kết thúc, video tự động lưu vào mục Bản ghi bài học.
   - **Hạ tay phát biểu:** Giáo viên có thể bấm "Hạ tất cả tay" trong danh sách người tham gia sau khi đã mời học viên trả lời.

### 2.3 Soạn Đề Thi 6 Dạng Câu Hỏi (`/teacher/classes/:classId/exams/create`)
1. **Cấu hình đề thi:** Nhập Tiêu đề bài thi, Thời gian làm bài (phút), Tỷ lệ điểm đạt (%) và Hạn chót nộp bài.
2. **Thêm câu hỏi:** Nhấn **"Thêm câu hỏi"** và chọn 1 trong 6 dạng:
   - *Trắc nghiệm:* Nhập nội dung câu hỏi, thêm các đáp án A/B/C/D và đánh dấu tích vào đáp án đúng.
   - *Điền từ:* Nhập câu có chứa chỗ trống, nhập từ/cụm từ đúng (hỗ trợ phân tách bằng `|` cho nhiều đáp án đồng nghĩa).
   - *Ghép nối:* Thêm các cặp từ vế trái (từ vựng) và vế phải (nghĩa tương ứng).
   - *Sắp xếp:* Nhập các phần tử và chọn thứ tự chính xác từ 1 đến N.
   - *Tự luận:* Nhập đề bài viết đoạn văn hoặc bài luận.
   - *Nghe hiểu:* Tải lên tệp âm thanh nghe MP3 kèm câu hỏi và đáp án liên quan.
3. **Xuất bản đề thi:** Sau khi hoàn tất, nhấn **"Xuất bản đề thi"** để mở quyền làm bài cho học viên.

### 2.4 Chấm Điểm Bài Thi Tự Luận (`/teacher/exams/:examId/grading`)
1. Truy cập vào danh sách bài nộp của học viên trong lớp.
2. Với các câu trắc nghiệm/điền từ/ghép nối, hệ thống đã tự động chấm điểm chính xác 100%.
3. Với các câu tự luận: Đọc nội dung làm bài của học viên, nhập số điểm và viết nhận xét/sửa lỗi ngữ pháp chi tiết.
4. Nhấn **"Hoàn tất chấm bài"** để hệ thống tính tổng điểm và gửi kết quả về cho học viên.

---

## 3. Dành Cho Học Viên (Student)

### 3.1 Tham Gia Lớp Học & Học Trực Tuyến
1. **Xem lớp học của tôi (`/student/classes`):**
   - Xem danh sách các lớp học bạn đã được ghi danh.
   - Nhấn vào chi tiết lớp để tải tài liệu bài học hoặc xem lịch học sắp tới.
2. **Vào phòng học trực tuyến:**
   - Khi đến giờ học, nhấn vào nút **"Vào lớp học"** trên Thời khóa biểu hoặc truy cập đường link giáo viên đã gửi.
   - Cấp quyền Camera & Micro cho trình duyệt.
   - Tương tác với giáo viên: Sử dụng nút **Giơ tay phát biểu**, khung **Chat lớp học** hoặc vẽ trực tiếp lên **Bảng trắng tương tác** khi được thầy cô mời làm bài.
   - Hệ thống tự động ghi nhận điểm danh khi bạn có mặt trong phòng học.

### 3.2 Làm Bài Kiểm Tra (`/student/exams`)
1. **Bắt đầu làm bài:** Chọn bài kiểm tra có trạng thái *Đang diễn ra* $\rightarrow$ Nhấn **"Làm bài thi"**.
2. **Trong quá trình làm bài:**
   - Chú ý đồng hồ đếm ngược ở góc trên màn hình.
   - Hệ thống tự động lưu nháp câu trả lời mỗi 15 giây, an toàn tuyệt đối ngay cả khi rớt mạng.
   - Không chuyển tab trình duyệt quá nhiều lần để tránh bị cảnh báo vi phạm quy chế thi.
3. **Nộp bài thi:**
   - Sau khi hoàn thành tất cả các câu, nhấn **"Nộp bài"**.
   - Nếu hết giờ làm bài, hệ thống sẽ tự động thu bài và gửi lên máy chủ ngay lập tức.
4. **Xem kết quả & Lời giải:**
   - Xem ngay điểm số phần trắc nghiệm, số câu đúng/sai.
   - Xem lời giải thích chi tiết cho từng câu và nhận xét của giáo viên đối với bài tự luận.

### 3.3 Xem Lại Video Bài Giảng (`/student/recordings`)
- Học viên có thể xem lại toàn bộ các buổi học đã được ghi hình để ôn tập kiến thức.
- Trình phát video thông minh hỗ trợ tua nhanh, điều chỉnh tốc độ phát và xem lại ngay từ bộ nhớ đệm máy tính mà không tốn dung lượng mạng.

### 3.4 Theo Dõi Tiến Độ Cá Nhân (`/student/progress`)
- Biểu đồ thống kê biến thiên điểm số qua các bài kiểm tra từ đầu khóa đến hiện tại.
- Thống kê tỷ lệ chuyên cần (số buổi học có mặt, số buổi vào muộn) và tỷ lệ hoàn thành bài tập giúp bạn không ngừng nâng cao kết quả học tập.
