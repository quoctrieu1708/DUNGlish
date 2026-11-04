# Bộ Tài Liệu Đặc Tả Thiết Kế Lại Giao Diện (UI/UX Redesign Kit & Screen Specification)

> **Dự án:** DUNGlish — Nền tảng Học Tiếng Anh Trực Tuyến, Phòng Họp WebRTC & Luyện Thi Quốc Tế  
> **Phiên bản tài liệu:** v3.0  
> **Cập nhật:** 2026-11-04  
> **Mục đích:** Cung cấp đầy đủ cấu trúc thông tin (Information Architecture), danh mục toàn bộ **23 màn hình & 8 modal**, các trường dữ liệu bắt buộc, trạng thái tương tác, Design Tokens và bộ Prompt mẫu để thiết kế lại giao diện trên **Figma, Google Stitch, Canva hoặc Tailwind/React**.

---

## Mục Lục
1. [Kiến Trúc Thông Tin & Sơ Đồ Luồng Màn Hình (Sitemap & User Flows)](#1-kiến-trúc-thông-tin--sơ-đồ-luồng-màn-hình-sitemap--user-flows)
2. [Hệ Thống Bố Cục Khung (Master Layouts & Navigation)](#2-hệ-thống-bố-cục-khung-master-layouts--navigation)
3. [Đặc Tả Chi Tiết 23 Màn Hình Theo Phân Quyền (Screen-by-Screen Specs)](#3-đặc-tả-chi-tiết-23-màn-hình-theo-phân-quyền-screen-by-screen-specs)
   - [3.1. Phân hệ Xác thực & Dùng chung (4 màn hình)](#31-phân-hệ-xác-thực--dùng-chung-4-màn-hình)
   - [3.2. Phân hệ Quản trị viên - ADMIN (4 màn hình)](#32-phân-hệ-quản-trị-viên---admin-4-màn-hình)
   - [3.3. Phân hệ Giảng viên - TEACHER (9 màn hình)](#33-phân-hệ-giảng-viên---teacher-9-màn-hình)
   - [3.4. Phân hệ Học viên - STUDENT (6 màn hình)](#34-phân-hệ-học-viên---student-6-màn-hình)
4. [Danh Mục 8 Hộp Thoại & Modal Tương Tác (Modals & Overlays)](#4-danh-mục-8-hộp-thoại--modal-tương-tác-modals--overlays)
5. [Thư Viện Thành Phần Cốt Lõi (UI Component Inventory)](#5-thư-viện-thành-phần-cốt-lõi-ui-component-inventory)
6. [Quy Chuẩn Responsive Đa Thiết Bị (Mobile / Tablet / Desktop)](#6-quy-chuẩn-responsive-đa-thiết-bị-mobile--tablet--desktop)
7. [Bộ Prompt Mẫu Thiết Kế UI Bằng AI (Figma / Google Stitch / v0)](#7-bộ-prompt-mẫu-thiết-kế-ui-bằng-ai-figma--google-stitch--v0)

---

## 1. Kiến Trúc Thông Tin & Sơ Đồ Luồng Màn Hình (Sitemap & User Flows)

Hệ thống chia làm **3 vai trò (Roles)** chính và **2 không gian hiển thị (Layouts)**:
- **AppLayout (Có Sidebar + Topbar):** Dùng cho các trang quản lý, bảng điều khiển, lớp học, bài thi, kho bản ghi.
- **Fullscreen Layout (Toàn màn hình không Sidebar):** Dùng cho `/login` và `/classroom/:roomId` (Phòng học trực tuyến WebRTC).

```mermaid
flowchart TD
    Login["/login - Đăng nhập & Tạo tài khoản"] --> Auth{Phân quyền Role}

    Auth -->|ADMIN| AdminDash["/admin/dashboard - Tổng quan Quản trị"]
    AdminDash --> AdminUsers["/admin/users - Quản lý Người dùng"]
    AdminDash --> AdminClasses["/admin/classes - Quản lý Lớp học"]
    AdminDash --> AdminStats["/admin/statistics - Thống kê Hệ thống"]

    Auth -->|TEACHER| TeacherDash["/teacher/dashboard - Tổng quan Giảng viên"]
    TeacherDash --> TeacherClasses["/teacher/classes - Lớp học của tôi"]
    TeacherClasses --> TeacherClassDetail["/teacher/classes/:id - Chi tiết Lớp học"]
    TeacherClassDetail --> LessonMgr["/teacher/classes/:classId/lessons - Quản lý Bài giảng"]
    TeacherClassDetail --> ExamCreator["/teacher/classes/:classId/exams/create - Tạo Đề thi"]
    TeacherDash --> TeacherExams["/teacher/exams - Ngân hàng Đề thi"]
    TeacherExams --> ExamGrading["/teacher/exams/:examId/grading - Chấm bài & Nhận xét"]
    TeacherDash --> TeacherRec["/teacher/recordings - Kho Video Bản ghi"]
    TeacherDash --> MeetHist["/teacher/meet-history - Lịch sử Phòng họp & Điểm danh"]
    TeacherDash --> StudentProg["/teacher/progress - Tiến độ Học viên"]

    Auth -->|STUDENT| StudentDash["/student/dashboard - Tổng quan Học viên"]
    StudentDash --> StudentClasses["/student/classes - Lớp học đang theo"]
    StudentClasses --> StudentClassDetail["/student/classes/:id - Chi tiết Lớp & Tài liệu"]
    StudentDash --> StudentExams["/student/exams - Danh sách Bài thi"]
    StudentExams --> TakeExam["/student/exams/:examId/take - Phòng thi Trực tuyến"]
    TakeExam --> ExamResults["/student/submissions/:submissionId - Kết quả Bài thi"]
    StudentDash --> StudentRec["/student/recordings - Video Bài giảng Đã ghi"]
    StudentDash --> MyProg["/student/progress - Tiến độ Cá nhân"]

    AdminDash & TeacherDash & StudentDash --> MeetHub["/meet - Trung tâm Phòng họp Meet 2.0"]
    MeetHub --> OnlineClassroom["/classroom/:roomId - Phòng học Trực tuyến WebRTC"]
    AdminDash & TeacherDash & StudentDash --> Profile["/profile - Hồ sơ Cá nhân"]
```

---

## 2. Hệ Thống Bố Cục Khung (Master Layouts & Navigation)

Khi thiết kế lại giao diện, bạn chỉ cần thiết kế **3 mẫu khung chính (Master Templates)**:

### 2.1. Khung Quản Lý Chung (`AppLayout.tsx`)
- **Thanh điều hướng bên trái (Sidebar - Desktop `w-64`, Mobile dạng Drawer trượt):**
  - Logo thương hiệu **DUNGlish** + Slogan ngắn ở trên cùng.
  - Danh sách Menu phân theo Role:
    - **ADMIN:** Bảng điều khiển, Quản lý người dùng, Quản lý lớp học, Phòng học trực tuyến (`/meet`), Thống kê hệ thống.
    - **TEACHER:** Bảng điều khiển, Lớp học của tôi, Phòng họp trực tuyến (`/meet`), Lịch sử buổi học, Quản lý bài kiểm tra, Bản ghi bài học, Tiến độ học viên.
    - **STUDENT:** Bảng điều khiển, Lớp học của tôi, Phòng học trực tuyến (`/meet`), Bài kiểm tra, Bản ghi bài học, Tiến độ của tôi.
  - Thẻ thông tin tóm tắt người dùng (Avatar, Họ tên, Badge vai trò, nút Hồ sơ cá nhân & Đăng xuất) ở chân Sidebar.
- **Thanh tiêu đề trên cùng (Top Header `h-16`):**
  - Nút mở menu (Hamburger trên Mobile), Tiêu đề trang hiện tại / Breadcrumb, Ô tìm kiếm nhanh, Nút vào nhanh Phòng họp, Avatar & Menu tài khoản.
- **Vùng nội dung chính (Main Content Canvas):**
  - Khoảng cách đệm `p-4 sm:p-6 lg:p-8`, chiều rộng tối đa `max-w-7xl mx-auto`.

### 2.2. Khung Phòng Học Trực Tuyến Toàn Màn Hình (`OnlineClassroom.tsx`)
- Chiếm trọn khung nhìn `fixed inset-0 overflow-hidden` (không cuộn trang ngoài):
  - **Top Bar (`h-14`):** Huy hiệu `TRỰC TIẾP`, Huy hiệu `REC` (khi đang ghi hình), Tên lớp & Mã phòng, Đồng hồ đếm thời lượng `00:00`, Nút chuyển chế độ kết nối (`WebRTC P2P & Relay` / `Ép Relay Port 443`), Nút Chép link mời, Bảng trắng, Danh sách người tham gia (kèm badge số lượng), Khung Chat (kèm badge tin nhắn chưa đọc).
  - **Main Stage (`flex-1`):** Hiển thị linh hoạt 1 trong 4 chế độ:
    1. *Lưới Video (VideoGrid)*: Tự động chia cột theo số người tham gia (1, 2, 4, 6, 9+ ô).
    2. *Trình chiếu màn hình (ScreenShare Mode)*: Khung màn hình chia sẻ lớn ở trên + dải filmstrip ngang (`h-32 sm:h-36`) chứa đầy đủ khung hình camera của người trình chiếu và các thành viên ở dưới.
    3. *Bảng trắng tương tác (Whiteboard Mode)*: Bảng vẽ Canvas ở trên + dải filmstrip camera ở dưới.
    4. *Ghim người nói (Spotlight / Pinned Mode)*: Khung video người được ghim lớn ở trên + dải filmstrip các thành viên khác ở dưới.
  - **Right Slide-over Sidebar (`w-80` trên Desktop, Bottom Sheet/Full overlay trên Mobile):** Chuyển đổi giữa **Trò chuyện (ChatBox)** và **Thành viên (ParticipantList)**.
  - **Bottom Control Bar (`ControlBar.tsx`):** Nổi ở đáy màn hình, gồm: Bật/Tắt Mic, Bật/Tắt Camera, Chia sẻ màn hình, Giơ tay (kèm badge đếm), Bảng trắng, Ghi hình `REC` (Giáo viên/Admin), Cài đặt thiết bị (Chọn Mic/Cam/Loa/Chế độ lọc ồn), Thông tin phòng, Nút **Kết thúc / Rời phòng**.

### 2.3. Khung Phòng Thi Tập Trung (`TakeExam.tsx`)
- Bố cục 2 cột tập trung cao độ (Distraction-free):
  - **Header dính trên cùng (Sticky Exam Header):** Tên kỳ thi, Cảnh báo chống gian lận (số lần chuyển tab/thoát toàn màn hình), Đồng hồ đếm ngược thời gian làm bài (đổi màu đỏ khi còn < 5 phút), Nút **Nộp bài**.
  - **Cột chính bên trái (70%):** Hiển thị câu hỏi hiện tại (hỗ trợ 6 loại câu hỏi), nút Đặt cờ xem lại (Flag), nút Câu trước / Câu tiếp.
  - **Cột phải (30% trên Desktop, Drawer trượt từ đáy trên Mobile):** Bảng điều hướng câu hỏi (Question Palette) với mã màu trạng thái: *Chưa làm (Trắng/Xám)*, *Đã trả lời (Xanh/Tím)*, *Đang xem (Viền đậm)*, *Đánh dấu cờ (Vàng Amber)*.

---

## 3. Đặc Tả Chi Tiết 23 Màn Hình Theo Phân Quyền (Screen-by-Screen Specs)

### 3.1. Phân Hệ Xác Thực & Dùng Chung (4 Màn Hình)

| STT | Tên Màn Hình | Route URL | File Nguồn | Các Thành Phần & Dữ Liệu Bắt Buộc Trên Giao Diện |
| :-- | :--- | :--- | :--- | :--- |
| **01** | **Cổng Đăng Nhập & Đăng Ký** | `/login` | [`src/pages/auth/LoginPage.tsx`](file:///d:/ProjectLearn/frontend/src/pages/auth/LoginPage.tsx) | • Chuyển đổi 2 chế độ: **Đăng nhập** và **Đăng ký tài khoản mới**.<br>• Form Đăng nhập: `username`, `password`, nút ẩn/hiện mật khẩu.<br>• Form Đăng ký: `fullName`, `username`, `email`, `password`, chọn vai trò (`STUDENT` / `TEACHER`).<br>• Nút **Đăng nhập bằng Google (Google OAuth)**.<br>• Khối **Tài khoản dùng thử nhanh (Demo Quick Login)**: 3 nút điền tự động cho *Admin*, *Giáo viên*, *Học viên*.<br>• Cột/Banner giới thiệu tính năng nổi bật của nền tảng. |
| **02** | **Trung Tâm Phòng Họp (Meet Hub 2.0)** | `/meet` | [`src/pages/meet/MeetHub.tsx`](file:///d:/ProjectLearn/frontend/src/pages/meet/MeetHub.tsx) | • **Khối Tạo / Tham gia nhanh:** Nút *Tạo phòng họp tức thì*, Ô nhập *Mã phòng hoặc dán Link mời* + nút *Tham gia ngay*.<br>• **Tab 1 - Lịch học trực tuyến:** Danh sách các buổi học sắp diễn ra theo lớp (`lessonTitle`, `classroomName`, `startTime`, `endTime`, nút *Vào lớp*).<br>• **Tab 2 - Kho Video Bản ghi (2 tầng):** Kết hợp bản ghi trên Máy chủ đám mây và bản ghi lưu cục bộ trên trình duyệt (IndexedDB). Cho phép *Xem trực tiếp*, *Tải về*, *Mở tệp video từ máy*, *Xóa*.<br>• **Tab 3 - Lịch sử buổi học:** Tóm tắt các phiên họp đã diễn ra, thời lượng, số học viên tham dự. |
| **03** | **Phòng Học Trực Tuyến WebRTC** | `/classroom/:roomId` | [`src/pages/classroom/OnlineClassroom.tsx`](file:///d:/ProjectLearn/frontend/src/pages/classroom/OnlineClassroom.tsx) | • **Header:** Trạng thái `TRỰC TIẾP`, `REC`, Tên phòng, Mã phòng, Đồng hồ thời lượng, Nút chuyển `WebRTC P2P & Relay` / `Ép Relay (Port 443)`, Chép link mời, Bảng trắng, Thành viên, Chat.<br>• **Main Stage:** Lưới Video (`VideoGrid`), Khung trình chiếu (`ScreenShare` + thanh camera thành viên bên dưới), Bảng trắng (`Whiteboard` với bút vẽ, tẩy, 6 màu, 4 nét, tải ảnh), Chế độ ghim (`Spotlight`).<br>• **Overlay Tiến trình lưu bản ghi:** Thanh phần trăm `0% -> 100%`, dung lượng `MB đã tải / Tổng MB` khi kết thúc buổi học. |
| **04** | **Hồ Sơ Cá Nhân** | `/profile` | [`src/pages/profile/ProfilePage.tsx`](file:///d:/ProjectLearn/frontend/src/pages/profile/ProfilePage.tsx) | • Thẻ thông tin cá nhân: Avatar chữ cái đầu/hình ảnh, Họ và tên (`fullName`), Tên đăng nhập (`username`), Email, Vai trò (`role`), Ngày tham gia.<br>• Form cập nhật thông tin cá nhân & Đổi mật khẩu.<br>• Thống kê nhanh theo vai trò. |

---

### 3.2. Phân Hệ Quản Trị Viên — ADMIN (4 Màn Hình)

| STT | Tên Màn Hình | Route URL | File Nguồn | Các Thành Phần & Dữ Liệu Bắt Buộc Trên Giao Diện |
| :-- | :--- | :--- | :--- | :--- |
| **05** | **Bảng Điều Khiển Admin** | `/admin/dashboard` | [`src/pages/admin/AdminDashboard.tsx`](file:///d:/ProjectLearn/frontend/src/pages/admin/AdminDashboard.tsx) | • **4 Thẻ KPI (Bento Metrics):** Tổng số người dùng, Tổng số lớp học đang mở, Tổng số bài thi, Tổng số buổi học trực tuyến.<br>• Biểu đồ phân bố người dùng theo vai trò (`ADMIN`, `TEACHER`, `STUDENT`).<br>• Danh sách người dùng mới đăng ký gần đây & Lối tắt quản trị nhanh. |
| **06** | **Quản Lý Người Dùng** | `/admin/users` | [`src/pages/admin/ManageUsers.tsx`](file:///d:/ProjectLearn/frontend/src/pages/admin/ManageUsers.tsx) | • Thanh công cụ: Ô tìm kiếm theo tên/email/username, Bộ lọc theo vai trò (`ALL`, `ADMIN`, `TEACHER`, `STUDENT`), Nút *Thêm người dùng mới*.<br>• Bảng dữ liệu (`Table` + `Pagination`): ID, Họ tên, Username, Email, Badge Vai trò, Trạng thái hoạt động (`isActive`), Hành động (*Sửa vai trò*, *Khóa/Mở khóa*, *Xóa*). |
| **07** | **Quản Lý Lớp Học Toàn Hệ Thống** | `/admin/classes` | [`src/pages/admin/ManageClasses.tsx`](file:///d:/ProjectLearn/frontend/src/pages/admin/ManageClasses.tsx) | • Thanh tìm kiếm lớp học, Nút *Tạo lớp học mới* và phân công Giáo viên phụ trách.<br>• Lưới hoặc Bảng lớp học: Tên lớp (`name`), Mô tả (`description`), Giáo viên giảng dạy (`teacherName`), Sĩ số học viên (`studentCount`), Ngày tạo, Nút *Chỉnh sửa / Xóa / Quản lý học viên*. |
| **08** | **Thống Kê Hệ Thống** | `/admin/statistics` | [`src/pages/admin/SystemStats.tsx`](file:///d:/ProjectLearn/frontend/src/pages/admin/SystemStats.tsx) | • Biểu đồ tăng trưởng người dùng và hoạt động giảng dạy theo thời gian.<br>• Thống kê tỷ lệ hoàn thành bài thi, điểm trung bình toàn hệ thống, dung lượng lưu trữ bản ghi. |

---

### 3.3. Phân Hệ Giảng Viên — TEACHER (9 Màn Hình)

| STT | Tên Màn Hình | Route URL | File Nguồn | Các Thành Phần & Dữ Liệu Bắt Buộc Trên Giao Diện |
| :-- | :--- | :--- | :--- | :--- |
| **09** | **Bảng Điều Khiển Giảng Viên** | `/teacher/dashboard` | [`src/pages/teacher/TeacherDashboard.tsx`](file:///d:/ProjectLearn/frontend/src/pages/teacher/TeacherDashboard.tsx) | • **4 Thẻ KPI:** Tổng lớp phụ trách, Tổng học viên, Tổng đề thi đã tạo, Lịch dạy hôm nay.<br>• Khối **Lịch dạy trực tuyến sắp tới** kèm nút *Mở phòng học WebRTC ngay*.<br>• Khối **Danh sách lớp học của tôi** & Lối tắt *Tạo đề thi*, *Chấm bài*, *Lịch sử buổi học*. |
| **10** | **Lớp Học Của Tôi (Giáo Viên)** | `/teacher/classes` | [`src/pages/teacher/MyClasses.tsx`](file:///d:/ProjectLearn/frontend/src/pages/teacher/MyClasses.tsx) | • Danh sách thẻ lớp học (`Card` Grid): Tên lớp, Mã lớp, Số lượng học viên, Số bài giảng, Số bài kiểm tra.<br>• Nút *Tạo lớp mới*, *Vào phòng học trực tuyến*, *Xem chi tiết lớp*. |
| **11** | **Chi Tiết Lớp Học (Giáo Viên)** | `/teacher/classes/:id` | [`src/pages/teacher/ClassDetail.tsx`](file:///d:/ProjectLearn/frontend/src/pages/teacher/ClassDetail.tsx) | • **Banner lớp học:** Tên lớp, mô tả, nút *Bắt đầu dạy trực tuyến (Meet)*, nút *Thêm học viên vào lớp*.<br>• **Hệ thống Tabs:**<br>  1. *Bài giảng (`Lessons`)*: Danh sách bài học, tài liệu PDF/Audio/Video.<br>  2. *Lịch học (`Schedules`)*: Tạo lịch học định kỳ, link phòng WebRTC.<br>  3. *Bài kiểm tra (`Exams`)*: Danh sách đề thi của lớp, nút *Tạo đề thi mới*, *Chấm điểm*.<br>  4. *Học viên (`Students`)*: Danh sách học viên trong lớp, thêm/xóa học viên, xem điểm danh. |
| **12** | **Quản Lý Bài Giảng** | `/teacher/classes/:classId/lessons` | [`src/pages/teacher/LessonManager.tsx`](file:///d:/ProjectLearn/frontend/src/pages/teacher/LessonManager.tsx) | • Form thêm/sửa bài giảng: Tiêu đề (`title`), Nội dung bài học (`content` hỗ trợ văn bản/HTML), Thứ tự bài (`orderIndex`), Tải lên tệp đính kèm (Tài liệu, Audio, Video).<br>• Danh sách bài giảng sắp xếp theo thứ tự kèm thao tác Sửa / Xóa. |
| **13** | **Trình Biên Soạn Đề Thi (Exam Creator)** | `/teacher/classes/:classId/exams/create` | [`src/pages/teacher/ExamCreator.tsx`](file:///d:/ProjectLearn/frontend/src/pages/teacher/ExamCreator.tsx) | • **Cấu hình thông tin đề thi:** Tiêu đề (`title`), Mô tả, Thời gian làm bài (`durationMinutes`), Thời gian mở đề (`startTime`) & đóng đề (`endTime`), Bật chống gian lận.<br>• **Trình tạo câu hỏi hỗ trợ 6 dạng bài:**<br>  1. `MULTIPLE_CHOICE` (Trắc nghiệm 4 đáp án A/B/C/D).<br>  2. `FILL_IN_BLANK` (Điền từ vào chỗ trống).<br>  3. `MATCHING` (Nối cặp cột A - cột B).<br>  4. `ORDERING` (Sắp xếp thứ tự câu/đoạn).<br>  5. `LISTENING` (Nghe file Audio + trả lời câu hỏi).<br>  6. `ESSAY` (Viết bài luận tự luận).<br>• Thiết lập điểm số (`points`) cho từng câu và tổng điểm tự động. |
| **14** | **Quản Lý Tất Cả Bài Kiểm Tra** | `/teacher/exams` | [`src/pages/teacher/TeacherExams.tsx`](file:///d:/ProjectLearn/frontend/src/pages/teacher/TeacherExams.tsx) | • Bộ lọc theo lớp học & Ô tìm kiếm tên đề thi.<br>• Danh sách đề thi: Tên đề, Lớp áp dụng, Thời lượng, Số câu hỏi, Số lượt nộp bài, Trạng thái (*Đang mở*, *Sắp diễn ra*, *Đã kết thúc*), Nút *Vào chấm bài*. |
| **15** | **Chấm Bài & Nhận Xét (Exam Grading)** | `/teacher/exams/:examId/grading` | [`src/pages/teacher/ExamGrading.tsx`](file:///d:/ProjectLearn/frontend/src/pages/teacher/ExamGrading.tsx) | • Danh sách bài nộp của học viên (`Submissions`): Tên học viên, Thời gian nộp, Số lần vi phạm chuyển tab (`tabSwitchCount`), Điểm tự động (Trắc nghiệm), Trạng thái chấm (`GRADED` / `PENDING`).<br>• Khung xem chi tiết từng câu trả lời của học viên, ô nhập điểm tự luận (`ESSAY`) và nhận xét của giáo viên (`feedback`). |
| **16** | **Kho Bản Ghi Bài Giảng (Giáo Viên)** | `/teacher/recordings` | [`src/pages/teacher/Recordings.tsx`](file:///d:/ProjectLearn/frontend/src/pages/teacher/Recordings.tsx) | • Danh sách video ghi hình các buổi học: Tiêu đề, Lớp học, Thời lượng, Dung lượng MB, Ngày ghi, Nguồn lưu trữ (`Máy chủ đám mây` / `Bộ nhớ trình duyệt IndexedDB`).<br>• Hành động: *Phát video trực tiếp* (`RecordingPlayerModal`), *Tải video lên từ máy tính*, *Tải xuống*, *Xóa*. |
| **17** | **Lịch Sử Phòng Họp & Điểm Danh Tự Động** | `/teacher/meet-history` | [`src/pages/teacher/MeetHistory.tsx`](file:///d:/ProjectLearn/frontend/src/pages/teacher/MeetHistory.tsx) | • Bộ lọc theo lớp học & tìm kiếm buổi họp.<br>• Danh sách các phiên dạy trực tuyến (`MeetSession`): Tiêu đề, Mã phòng, Thời gian bắt đầu/kết thúc, Thời lượng, Sĩ số tham gia.<br>• **Modal Chi tiết phiên họp (4 Tabs):**<br>  1. *Điểm danh tự động*: Bảng danh sách học viên, Giờ vào, Giờ rời, Số phút có mặt, Trạng thái (`Đúng giờ` / `Đi muộn`).<br>  2. *Lịch sử đoạn chat*: Toàn bộ tin nhắn trong buổi học.<br>  3. *Ghi chú của giáo viên*: Nhận xét & bài tập về nhà.<br>  4. *Xem lại video*: Trình phát lại bản ghi buổi học. |
| **18** | **Theo Dõi Tiến Độ Học Viên** | `/teacher/progress` | [`src/pages/teacher/StudentProgress.tsx`](file:///d:/ProjectLearn/frontend/src/pages/teacher/StudentProgress.tsx) | • Bảng tổng hợp chuyên cần (tỷ lệ tham gia buổi học trực tuyến) và kết quả học tập (điểm trung bình các bài kiểm tra) của từng học viên theo lớp. |

---

### 3.4. Phân Hệ Học Viên — STUDENT (6 Màn Hình)

| STT | Tên Màn Hình | Route URL | File Nguồn | Các Thành Phần & Dữ Liệu Bắt Buộc Trên Giao Diện |
| :-- | :--- | :--- | :--- | :--- |
| **19** | **Bảng Điều Khiển Học Viên** | `/student/dashboard` | [`src/pages/student/StudentDashboard.tsx`](file:///d:/ProjectLearn/frontend/src/pages/student/StudentDashboard.tsx) | • **Banner chào mừng & Chuỗi ngày học (Streak 🔥).**<br>• **4 Thẻ KPI:** Lớp đang tham gia, Bài kiểm tra đã hoàn thành, Điểm trung bình, Số giờ học trực tuyến.<br>• **Lịch học trực tuyến hôm nay:** Nút *Vào phòng học ngay* với hiệu ứng nhấp nháy khi lớp đang diễn ra.<br>• **Bài kiểm tra sắp tới** & **Video bài giảng mới nhất**. |
| **20** | **Lớp Học Của Tôi (Học Viên)** | `/student/classes` | [`src/pages/student/MyClasses.tsx`](file:///d:/ProjectLearn/frontend/src/pages/student/MyClasses.tsx) | • Lưới thẻ các lớp học học viên đang theo học: Tên lớp, Giáo viên giảng dạy, Tiến độ bài học, Nút *Vào lớp học trực tuyến* và *Xem tài liệu & bài tập*. |
| **21** | **Chi Tiết Lớp Học (Học Viên)** | `/student/classes/:id` | [`src/pages/student/ClassDetail.tsx`](file:///d:/ProjectLearn/frontend/src/pages/student/ClassDetail.tsx) | • Thông tin lớp & Giáo viên phụ trách, nút *Tham gia phòng học trực tuyến*.<br>• **3 Tabs:** *Bài giảng & Tài liệu*, *Lịch học trực tuyến*, *Bài kiểm tra của lớp*. |
| **22** | **Danh Sách Bài Kiểm Tra (Học Viên)** | `/student/exams` | [`src/pages/student/StudentExams.tsx`](file:///d:/ProjectLearn/frontend/src/pages/student/StudentExams.tsx) | • Danh sách tất cả bài kiểm tra từ các lớp học: Tên bài thi, Lớp, Thời gian làm bài, Hạn nộp, Trạng thái (*Chưa làm*, *Đang mở*, *Đã nộp - Xem điểm*), Nút *Làm bài ngay*. |
| **23** | **Phòng Thi Trực Tuyến & Xem Kết Quả** | `/student/exams/:examId/take` & `/student/submissions/:submissionId` | [`src/pages/student/TakeExam.tsx`](file:///d:/ProjectLearn/frontend/src/pages/student/TakeExam.tsx) & [`src/pages/student/ExamResults.tsx`](file:///d:/ProjectLearn/frontend/src/pages/student/ExamResults.tsx) | • **Màn hình Làm bài (`TakeExam`):** Đồng hồ đếm ngược, Cảnh báo chống gian lận (Fullscreen/Tab switch), Khu vực trả lời 6 dạng câu hỏi, Bảng chọn câu hỏi nhanh (Question Palette) trên Desktop & Bottom Drawer trên Mobile.<br>• **Màn hình Kết quả (`ExamResults`):** Tổng điểm đạt được, Thời gian hoàn thành, Số câu đúng/sai, Xem lại đáp án chi tiết từng câu và Nhận xét của giáo viên. |
| **24** | **Kho Video Bài Giảng & Tiến Độ Cá Nhân** | `/student/recordings` & `/student/progress` | [`src/pages/student/Recordings.tsx`](file:///d:/ProjectLearn/frontend/src/pages/student/Recordings.tsx) & [`src/pages/student/MyProgress.tsx`](file:///d:/ProjectLearn/frontend/src/pages/student/MyProgress.tsx) | • **Kho Video (`Recordings`):** Xem lại các buổi học đã được ghi hình của lớp.<br>• **Tiến độ cá nhân (`MyProgress`):** Biểu đồ điểm số qua các kỳ thi, lịch sử chuyên cần tham gia phòng học trực tuyến. |

---

## 4. Danh Mục 8 Hộp Thoại & Modal Tương Tác (Modals & Overlays)

Khi thiết kế bộ UI Kit trên Figma/Stitch, cần thiết kế kèm 8 Modal sau để đồng bộ trải nghiệm:

1. **Modal Phát Video Bản Ghi (`RecordingPlayerModal.tsx`):**
   - Khung phát video `16:9` bo góc `rounded-2xl`, huy hiệu nguồn phát (`Bộ nhớ thiết bị IndexedDB` / `Máy chủ đám mây` / `Tệp từ máy tính`).
   - Thanh thông tin: Thời lượng, dung lượng, ngày ghi, nút *Tải xuống*, nút *Chọn tệp video từ máy*, nút *Tải lại lên đám mây*.
2. **Modal Cài Đặt Thiết Bị Phòng Học (`DeviceSettingsModal.tsx`):**
   - Chọn Camera đầu vào (kèm khung xem trước video trực tiếp).
   - Chọn Microphone đầu vào + Thanh đo âm lượng thời gian thực (Audio Level Meter).
   - Chọn Chế độ xử lý âm thanh: *Tách giọng nói AI (Voice Isolation)*, *Tiêu chuẩn (Standard)*, *Âm thanh gốc (Wide Spectrum)*.
   - Chọn Loa đầu ra (Audio Output).
3. **Modal Tiến Trình Lưu Bản Ghi Cuộc Họp (`OnlineClassroom.tsx` Overlay):**
   - Vòng tròn tiến trình SVG động + Con số phần trăm lớn (`0% -> 100%`).
   - Thanh tiến trình ngang (Progress bar) + Dung lượng đã tải (`X.X MB / Y.Y MB`) + Trạng thái từng bước (*Đang nén tệp* -> *Lưu bộ nhớ trình duyệt* -> *Tải lên máy chủ* -> *Hoàn tất*).
4. **Modal Lưu Biên Bản & Kết Thúc Buổi Học (`OnlineClassroom.tsx`):**
   - Dành cho Giáo viên khi bấm Kết thúc buổi học: Tóm tắt thời lượng, số học viên tham gia tối đa, ô nhập *Ghi chú / Bài tập về nhà*, nút *Lưu biên bản & Rời phòng*.
5. **Modal Thông Tin Phòng Học & Chia Sẻ Link (`OnlineClassroom.tsx`):**
   - Hiển thị Mã phòng, Đường dẫn mời tham gia đầy đủ, nút *Sao chép liên kết*.
6. **Modal Chi Tiết Lịch Sử Buổi Học (`MeetHistory.tsx`):**
   - Gồm 4 thẻ thông tin tóm tắt + 4 Tabs: *Điểm danh tự động*, *Lịch sử đoạn chat*, *Ghi chú của giáo viên*, *Xem lại video*.
7. **Modal Xác Nhận Hành Động (`ConfirmModal.tsx`):**
   - Hộp thoại xác nhận xóa dữ liệu / rời phòng thi với 3 mức độ: `danger` (Đỏ), `warning` (Vàng), `info` (Tím/Chàm).
8. **Hệ Thống Thông Báo Nổi (`ToastContainer.tsx`):**
   - 4 trạng thái Toast góc trên phải: `success` (Xanh Ngọc), `error` (Đỏ Rose), `warning` (Vàng Amber), `info` (Tím/Xanh).

---

## 5. Thư Viện Thành Phần Cốt Lõi (UI Component Inventory)

Các file component hiện tại nằm trong `frontend/src/components/`. Bạn có thể thiết kế lại từng component này theo chuẩn **Atomic Design** mà không làm thay đổi logic nghiệp vụ:

| Nhóm | Tên Component | File Nguồn | Các Biến Thể (Variants & Props) |
| :--- | :--- | :--- | :--- |
| **UI Cơ Bản** | `Button` | [`src/components/ui/Button.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Button.tsx) | Variants: `primary`, `secondary`, `outline`, `ghost`, `danger`. Sizes: `sm`, `md`, `lg`. Trạng thái `isLoading`, `disabled`. |
| **UI Cơ Bản** | `Card` | [`src/components/ui/Card.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Card.tsx) | `Card`, `CardHeader`, `CardTitle`, `CardContent`, `CardFooter`. Hỗ trợ hover nâng nhẹ & viền tinh tế. |
| **UI Cơ Bản** | `Input` | [`src/components/ui/Input.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Input.tsx) | Nhãn `label`, icon trái/phải, thông báo lỗi `error`, trạng thái focus ring. |
| **UI Cơ Bản** | `Badge` | [`src/components/ui/Badge.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Badge.tsx) | Variants: `default`, `success`, `warning`, `danger`, `info`, `purple`. |
| **UI Cơ Bản** | `Modal` | [`src/components/ui/Modal.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Modal.tsx) | Sizes: `sm`, `md`, `lg`, `xl`, `2xl`, `3xl`. Nền mờ `backdrop-blur-sm`. |
| **UI Cơ Bản** | `Table` & `Pagination` | [`src/components/ui/Table.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Table.tsx) | Bảng dữ liệu cuộn ngang tự động trên mobile, phân trang có chọn trang nhanh. |
| **UI Cơ Bản** | `Tabs` & `EmptyState` | [`src/components/ui/Tabs.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Tabs.tsx) | Thanh chuyển tab mượt mà; khung trạng thái trống kèm hình minh họa & nút CTA. |
| **Phòng Học** | `VideoPlayer` | [`src/components/classroom/VideoPlayer.tsx`](file:///d:/ProjectLearn/frontend/src/components/classroom/VideoPlayer.tsx) | Khung video thành viên, Avatar thay thế khi tắt camera, Badge tên + vai trò, Icon tắt mic, Icon giơ tay ✋, Chấm trạng thái kết nối mạng (`connected`/`checking`), Nút Ghim (`Pin`) & Nút Kết nối lại (`Reconnect`). |
| **Phòng Học** | `ControlBar` | [`src/components/classroom/ControlBar.tsx`](file:///d:/ProjectLearn/frontend/src/components/classroom/ControlBar.tsx) | Thanh công cụ nổi ở đáy phòng học, tự động thu gọn thành menu "Thêm (`MoreHorizontal`)" trên màn hình điện thoại. |
| **Phòng Học** | `Whiteboard` | [`src/components/classroom/Whiteboard.tsx`](file:///d:/ProjectLearn/frontend/src/components/classroom/Whiteboard.tsx) | Bảng vẽ thời gian thực, thanh chọn Bút/Tẩy, 6 màu sắc, 4 cỡ nét, Xóa bảng, Tải ảnh PNG. |
| **Phòng Học** | `ScreenShare` | [`src/components/classroom/ScreenShare.tsx`](file:///d:/ProjectLearn/frontend/src/components/classroom/ScreenShare.tsx) | Khung hiển thị màn hình trình chiếu + Huy hiệu tên người đang trình chiếu. |
| **Phòng Học** | `ChatBox` & `ParticipantList` | [`src/components/classroom/ChatBox.tsx`](file:///d:/ProjectLearn/frontend/src/components/classroom/ChatBox.tsx) | Khung chat thời gian thực & Danh sách thành viên kèm trạng thái Mic/Cam/Giơ tay. |

---

## 6. Quy Chuẩn Responsive Đa Thiết Bị (Mobile / Tablet / Desktop)

Để giao diện mới hoạt động hoàn hảo trên cả máy tính và điện thoại, bản thiết kế cần tuân thủ 3 mốc khung nhìn (Breakpoints):

### 6.1. Mobile (`360px - 639px` — Điện thoại dọc)
- **Navigation:** Ẩn Sidebar cố định, chuyển thành Drawer trượt từ bên trái hoặc Bottom Navigation Bar 4-5 mục chính.
- **Bento KPI Cards:** Xếp lưới 2 cột (`grid-cols-2 gap-3`) hoặc 1 cột (`grid-cols-1`).
- **Phòng học `OnlineClassroom`:**
  - Header rút gọn: Hiển thị trạng thái `Trực tiếp`, `REC`, Tên phòng rút gọn, nút chuyển `P2P / Relay 443`, nút Thành viên & Chat.
  - Lưới Video: Xếp dọc 1 cột (khi 2 người) hoặc lưới 2 cột紧凑 (khi > 2 người).
  - Thanh điều khiển đáy (`ControlBar`): Hiển thị 5 nút chính (Mic, Cam, Giơ tay, Chat/Thêm, Rời phòng); các tính năng phụ (Chia sẻ màn hình, Bảng trắng, Ghi hình, Cài đặt thiết bị) gom vào Popover **Tùy chọn khác (`...`)**.
  - Khung Chat & Danh sách thành viên: Mở dạng **Full-screen Sheet** hoặc **Bottom Sheet** chiếm `85vh`.
- **Phòng thi `TakeExam`:**
  - Ẩn cột Question Palette bên phải; thay bằng nút nổi ở đáy màn hình **"Danh sách câu hỏi (Đã làm X/Y)"** bấm vào mở ngăn kéo trượt từ dưới lên.

### 6.2. Tablet (`768px - 1023px` — Máy tính bảng)
- Lưới thẻ lớp học & bài kiểm tra: `grid-cols-2 gap-4`.
- Bảng dữ liệu: Cho phép cuộn ngang mượt (`overflow-x-auto`).

### 6.3. Desktop (`1280px+` — Màn hình rộng)
- Sidebar cố định bên trái (`w-64`), vùng nội dung rộng rãi `max-w-7xl`.
- Phòng học WebRTC hiển thị đồng thời Main Stage bên trái và Sidebar Chat/Thành viên (`w-80`) bên phải.

---

## 7. Bộ Prompt Mẫu Thiết Kế UI Bằng AI (Figma / Google Stitch / v0)

Bạn có thể sao chép trực tiếp các Prompt dưới đây vào **Google Stitch, Figma AI, v0.dev hoặc gửi cho Designer** để tạo bản thiết kế mới theo phong cách mong muốn:

### 7.1. Prompt Thiết Kế Tổng Thể Hệ Thống (Design System Prompt)
```text
Design a modern, clean, high-converting EdTech & Live Classroom web application named "DUNGlish" (Vietnamese UI).
- Style: Modern SaaS, Bento Grid layout, subtle glassmorphism, crisp borders, high contrast readability.
- Typography: 'Plus Jakarta Sans' for headings, 'Be Vietnam Pro' for Vietnamese body text.
- Color Palette: Customize with a cohesive primary brand color, semantic emerald green (#10B981) for online/success states, amber (#F59E0B) for learning streaks & exam flags, and rose red (#EF4444) for live recording (REC) & leave actions.
- Corner Radius: 12px for buttons/inputs, 16px-24px for cards and video tiles.
```

### 7.2. Prompt Thiết Kế Màn Hình Phòng Học Trực Tuyến (`OnlineClassroom`)
```text
Design a responsive Live WebRTC Classroom screen ("Phòng học trực tuyến DUNGlish") for both Desktop (1440x900) and Mobile (390x844):
1. Top Header Bar: Live pulsing badge ("TRỰC TIẾP"), Recording indicator ("REC"), Class title & Room code badge, Meeting timer (00:45:12), Connection Mode badge ("WebRTC P2P & Relay" / "Relay Port 443"), Copy invite link button, Whiteboard toggle, Participants button with counter badge, and Chat button with unread badge.
2. Main Stage (support 2 layouts):
   - Layout A (Video Grid): Responsive grid of participant video cards with 16:9 aspect ratio, active speaker glowing border, participant name, role badge (Giáo viên / Học viên), mic status icon, connection quality dot, and raised hand indicator.
   - Layout B (Screen Share / Whiteboard Mode): Large central presentation stage at the top (showing shared screen or interactive canvas whiteboard with pen/eraser/color tools) + a horizontal bottom filmstrip (height 136px) showing the presenter's camera video tile alongside other participants' camera tiles.
3. Right Sidebar (Collapsible): Tabs for Real-time Chat messages and Participant list.
4. Floating Bottom Control Dock: Mic toggle, Camera toggle, Screen share, Raise hand, Whiteboard, Record (REC), Device settings (Mic/Cam/Audio Isolation mode), and End/Leave Meeting button.
```

### 7.3. Prompt Thiết Kế Bảng Điều Khiển Học Viên & Giáo Viên (`Dashboard`)
```text
Design a Bento-style Dashboard for an English Learning Platform ("DUNGlish" - Vietnamese interface):
- Left Sidebar Navigation: Brand logo, navigation links (Bảng điều khiển, Lớp học của tôi, Phòng học trực tuyến, Bài kiểm tra, Kho video bản ghi, Tiến độ học tập), and user profile card at the bottom.
- Top Banner: Personalized greeting, learning streak counter ("Chuỗi 15 ngày học liên tiếp 🔥"), and a prominent "Vào phòng học trực tuyến ngay" CTA button.
- 4 KPI Metric Cards: Active classes, Completed exams, Average score, Total live learning hours.
- Main Content Grid (2 columns):
  - Left column: Upcoming Live Classes schedule with "Vào lớp" button + Active Courses progress cards.
  - Right column: Upcoming Exams list + Recent Recorded Video lessons with instant play buttons.
```

### 7.4. Prompt Thiết Kế Phòng Thi Trực Tuyến (`TakeExam`)
```text
Design a distraction-free Online English Exam interface ("Phòng thi trực tuyến DUNGlish"):
- Sticky Top Bar: Exam title, Anti-cheat status badge ("Chế độ toàn màn hình - Vi phạm: 0/3"), Countdown timer ("42:18"), and "Nộp bài thi" primary button.
- Left Main Area (70% width): Question card supporting 6 question types (Multiple Choice radio cards, Fill-in-the-blank inline inputs, Matching pairs, Sentence ordering drag-and-drop, Listening audio waveform player, and Essay writing editor with live word counter), plus "Đặt cờ xem lại" button and Previous/Next navigation.
- Right Sidebar (30% width on Desktop, Bottom Drawer on Mobile): Question Palette grid (numbered buttons 1 to 30) color-coded by status: Answered, Current, Flagged for review, and Unanswered.
```

---

## 8. Tài Liệu Liên Quan Trong Dự Án

Để kết hợp thiết kế giao diện với cấu trúc dữ liệu và API của hệ thống, vui lòng tham khảo thêm các tài liệu sẵn có trong thư mục [`docs/`](file:///d:/ProjectLearn/docs):
- **[01_SYSTEM_ARCHITECTURE.md](file:///d:/ProjectLearn/docs/01_SYSTEM_ARCHITECTURE.md):** Kiến trúc tổng thể Frontend (React + TypeScript + TailwindCSS) & Backend (Spring Boot).
- **[02_WEBRTC_AND_MEET.md](file:///d:/ProjectLearn/docs/02_WEBRTC_AND_MEET.md):** Luồng hoạt động của Phòng học trực tuyến WebRTC, Chia sẻ màn hình, Bảng trắng & Lưu bản ghi.
- **[03_EXAM_SYSTEM.md](file:///d:/ProjectLearn/docs/03_EXAM_SYSTEM.md):** Đặc tả 6 dạng câu hỏi thi, chấm điểm tự động & chống gian lận.
- **[05_API_SPECIFICATION.md](file:///d:/ProjectLearn/docs/05_API_SPECIFICATION.md):** Danh sách các API Endpoints và cấu trúc JSON trả về cho từng màn hình.
- **[08_DESIGN_SYSTEM.md](file:///d:/ProjectLearn/docs/08_DESIGN_SYSTEM.md):** Quy chuẩn màu sắc, font chữ và danh mục 8 bản thiết kế HTML mẫu trong [`stitch-designs/index.html`](file:///d:/ProjectLearn/stitch-designs/index.html).
