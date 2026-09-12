# DUNGlish - Nền Tảng Quản Lý Giảng Dạy Tiếng Anh Trực Tuyến

**DUNGlish** (English Teaching Management Platform) là hệ thống web hiện đại hỗ trợ toàn diện quá trình dạy và học tiếng Anh trực tuyến, bao gồm quản lý người dùng, quản lý lớp học, phòng học trực tuyến WebRTC, hệ thống thi và chấm điểm 6 dạng câu hỏi, quản lý bài giảng ghi hình và thống kê tiến độ học tập.

---

## 🚀 Công Nghệ Sử Dụng

### Backend
- **Ngôn ngữ & Framework:** Java 17, Spring Boot 3.2.3
- **Bảo mật:** Spring Security 6, Stateless JWT Authentication, RBAC (Role-Based Access Control)
- **Cơ sở dữ liệu & ORM:** MySQL 8, Spring Data JPA, Hibernate, Flyway / JPA Schema Generation
- **Giao tiếp thời gian thực:** Spring WebSocket (STOMP), SockJS, WebRTC Signaling
- **Lưu trữ & Truyền phát:** LocalStorageService, Media Streaming hỗ trợ HTTP Range 206 (Partial Content)
- **Kiểm thử:** JUnit 5, Mockito, Spring Boot Test, H2 In-Memory Database (86 unit/integration tests)

### Frontend
- **Framework & Build tool:** React 18, TypeScript, Vite
- **Styling:** Tailwind CSS, PostCSS, Lucide React Icons
- **Kết nối API & Real-time:** Axios (HTTP interceptor), `@stomp/stompjs`, `sockjs-client`
- **WebRTC & Media:** WebRTC PeerConnection, MediaRecorder API

---

## 🌟 Tính Năng Chính Theo 3 Phân Quyền

### 1. Quản Trị Viên (Admin)
- **Quản lý người dùng:** Thêm mới, chỉnh sửa, khóa/kích hoạt tài khoản, lọc theo vai trò (STUDENT/TEACHER/ADMIN), tìm kiếm.
- **Quản lý lớp học:** Tạo lớp mới, chỉ định giáo viên giảng dạy, ghi danh hoặc xóa học viên khỏi lớp, lưu trữ (archive) lớp học.
- **Thống kê hệ thống:** Báo cáo tổng quan số lượng học viên, giáo viên, lớp học hoạt động và dữ liệu thống kê.

### 2. Giáo Viên (Teacher)
- **Quản lý bài học & lịch học:** Soạn bài học, tải lên tài liệu học tập (PDF, DOCX, slide...), lên lịch buổi học trực tuyến và phát hiện trùng lịch (conflict detection).
- **Phòng học trực tuyến (Online Classroom):**
  - Dạy học trực tiếp qua WebRTC (Video, Audio, Chia sẻ màn hình).
  - Khung chat thời gian thực và quản lý danh sách học viên có mặt.
  - Tự động điểm danh học viên (PRESENT / LATE khi vào muộn quá 10 phút).
  - Ghi hình buổi dạy trực tiếp từ trình duyệt (`MediaRecorder API`) và tự động tải lên server.
- **Soạn đề thi & Ngân hàng câu hỏi (6 dạng câu hỏi):**
  - Trắc nghiệm (`MULTIPLE_CHOICE`)
  - Điền vào chỗ trống (`FILL_BLANK`)
  - Ghép nối cặp từ / ý (`MATCHING`)
  - Sắp xếp thứ tự (`ORDERING`)
  - Tự luận (`ESSAY`)
  - Nghe hiểu phát âm / đoạn hội thoại (`LISTENING` với audio player)
- **Chấm thi & Đánh giá:** Tự động chấm điểm các câu trắc nghiệm/điền/ghép/sắp xếp; giao diện chấm thủ công và cho điểm/nhận xét chi tiết từng câu tự luận.
- **Quản lý video bài giảng:** Xem lại danh sách bài giảng đã ghi hình, xóa hoặc quản lý theo lớp.

### 3. Học Viên (Student)
- **Không gian lớp học:** Xem danh sách lớp đã tham gia, tài liệu bài học, lịch học sắp tới.
- **Tham gia lớp học trực tuyến:** Vào phòng học theo lịch, tự động điểm danh, tương tác micro/camera/chat với giáo viên.
- **Làm bài kiểm tra (Take Exam):** Đồng hồ đếm ngược thời gian thực, lưu câu trả lời nháp, cảnh báo sắp hết giờ và tự động nộp bài khi hết giờ.
- **Xem kết quả thi (Exam Results):** Xem điểm số, tỷ lệ phần trăm, kết quả chi tiết từng câu cùng lời giải thích và nhận xét của giáo viên.
- **Xem lại bài giảng (Recordings):** Xem lại các buổi học đã được ghi hình với trình phát video hỗ trợ tua nhanh (HTTP 206).
- **Theo dõi tiến độ học tập (Progress Analytics):** Biểu đồ biến thiên điểm số qua các bài kiểm tra, tỷ lệ chuyên cần và số bài học đã hoàn thành.

---

## 🛠️ Hướng Dẫn Cài Đặt & Chạy Hệ Thống

### Yêu Cầu Môi Trường
- **JDK:** Java 17 LTS (ví dụ: Eclipse Temurin 17 hoặc Oracle JDK 17)
- **Maven:** 3.9+
- **Node.js:** v18+ hoặc v20+
- **Cơ sở dữ liệu:** MySQL Server (hoặc cấu hình H2 cho môi trường dev/test)

### 1. Khởi Chạy Backend
```bash
cd backend
mvn spring-boot:run
```
Backend sẽ khởi động tại: `http://localhost:8080`

Chạy toàn bộ 86 bài kiểm thử tự động:
```bash
mvn test
```

### 2. Khởi Chạy Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend sẽ khởi động tại: `http://localhost:5173`

Kiểm tra TypeScript và Build:
```bash
npm run build
```

---

## 🔑 Tài Khoản Trải Nghiệm Mẫu

Hệ thống đã có sẵn dữ liệu mẫu (seed data):

| Vai trò | Tên đăng nhập | Mật khẩu | Chức năng nổi bật |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `password123` | Quản lý người dùng, quản trị lớp học, thống kê hệ thống |
| **Teacher** | `teacher1` | `password123` | Dạy học trực tuyến, tạo đề thi 6 dạng câu hỏi, chấm bài, ghi hình |
| **Student** | `student1` | `password123` | Vào lớp học trực tuyến, làm bài thi, xem video ghi hình, theo dõi tiến độ |

---

## 📂 Cấu Trúc Thư Mục Dự Án

```
DUNGlish/
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/etm/
│       │   ├── config/          # Cấu hình Security, WebSocket, Storage
│       │   ├── controller/      # REST API Controllers & WebSocket Handlers
│       │   ├── dto/             # Request/Response DTOs
│       │   ├── exception/       # Global Exception Handler
│       │   ├── model/           # JPA Entities (User, Classroom, Exam, Question,...)
│       │   ├── repository/      # Spring Data JPA Repositories
│       │   ├── security/        # JWT Token Provider & Auth Filters
│       │   └── service/         # Business Logic Services & Storage Implementations
│       └── test/                # 86 Unit & Integration Tests (MockMvc, Mockito)
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── api/                 # Axios API Clients
│       ├── components/          # Reusable UI & Classroom Components
│       ├── context/             # AuthContext, NotificationContext
│       ├── hooks/               # useWebRTC, useExamTimer, useMediaRecorder
│       ├── pages/               # Trang Admin, Teacher, Student, Classroom
│       └── types/               # TypeScript Definitions
├── storage/                     # Thư mục lưu trữ tệp tin (audio, materials, recordings)
├── .gitignore
└── README.md
```

---

## 📄 Bản Quyền
Dự án được xây dựng và phát triển cho mục đích giáo dục và quản lý giảng dạy tiếng Anh.
