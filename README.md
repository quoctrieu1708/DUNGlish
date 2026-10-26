<div align="center">

# 🎓 DUNGlish (ETM)
### Nền Tảng Quản Lý Giảng Dạy & Học Tập Tiếng Anh Trực Tuyến Toàn Diện
**English Teaching Management Platform**

[![Java](https://img.shields.io/badge/Java-17_LTS-orange.svg?logo=openjdk)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.2.3-brightgreen.svg?logo=springboot)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React-18.2-blue.svg?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2-blue.svg?logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4-purple.svg?logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.3-38B2AC.svg?logo=tailwind-css)](https://tailwindcss.com/)
[![WebRTC](https://img.shields.io/badge/WebRTC-P2P_%2B_TURNS_Relay-red.svg?logo=webrtc)](https://webrtc.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-blue.svg?logo=mysql)](https://www.mysql.com/)
[![Build Status](https://img.shields.io/badge/Build-Passing-brightgreen.svg)]()
[![License](https://img.shields.io/badge/License-MIT-green.svg)]()

<br/>

**[🌐 Trải Nghiệm Ứng Dụng (Vercel)](https://dun-glish.vercel.app)** &nbsp;•&nbsp; 
**[⚡ Máy Chủ API (Render)](https://dunglish.onrender.com)** &nbsp;•&nbsp; 
**[📖 Tài Liệu Swagger UI](https://dunglish.onrender.com/swagger-ui/index.html)** &nbsp;•&nbsp; 
**[📚 Bộ Tài Liệu Chi Tiết](./docs)**

</div>

---

## 📖 1. Giới Thiệu Dự Án

**DUNGlish** (English Teaching Management - ETM) là nền tảng công nghệ giáo dục (EdTech) hoàn chỉnh và hiện đại, được thiết kế chuyên biệt phục vụ công tác giảng dạy, luyện thi và quản lý đào tạo tiếng Anh (TOEIC, IELTS, TOEFL, THPT Quốc Gia). 

Hệ thống kết hợp sức mạnh của **Spring Boot 3.2** trên tầng máy chủ và **React 18 + Vite** trên tầng giao diện người dùng, mang đến giải pháp dạy học trực tuyến độ trễ siêu thấp qua **Native WebRTC**, khảo thí trực tuyến với **6 dạng câu hỏi**, tự động điểm danh, bảng trắng tương tác thời gian thực và quản lý video bài giảng thông minh.

---

## 🌟 2. Các Tính Năng Nổi Bật Theo Phân Quyền

### 👨‍💼 2.1 Quản Trị Viên (Admin)
- **Quản lý người dùng toàn diện:** Thêm mới, chỉnh sửa thông tin, khóa hoặc kích hoạt tài khoản; lọc theo vai trò (`STUDENT`, `TEACHER`, `ADMIN`), tìm kiếm thời gian thực.
- **Quản lý lớp học & phân công:** Khởi tạo khóa học, mã lớp học, chỉ định giáo viên phụ trách, ghi danh hoặc rút học viên khỏi lớp, lưu trữ lớp học kết thúc.
- **Thống kê & Báo cáo tổng thể:** Báo cáo số lượng học viên đang theo học, số lớp học đang hoạt động, tỷ lệ chuyên cần và số liệu thi cử trên toàn hệ thống.

### 👩‍🏫 2.2 Giáo Viên (Teacher)
- **Soạn bài học & Tải tài liệu:** Soạn giáo án theo trình tự bài học, tải lên tài liệu học tập đa định dạng (PDF, DOCX, Slide bài giảng PPTX) cho học viên tải về.
- **Lên lịch học trực tuyến:** Tạo lịch học cho lớp, tích hợp giải thuật phát hiện trùng lịch (schedule conflict detection) thông minh.
- **Phòng học DUNGlish Meet trực tiếp:**
  - Phòng học âm thanh & hình ảnh chuẩn HD qua **WebRTC P2P + TURNS Relay**.
  - Chia sẻ màn hình (Screen Sharing) mượt mà cho bài giảng.
  - **Bảng trắng tương tác (Collaborative Whiteboard):** Giáo viên và học viên vẽ chung thời gian thực trên HTML5 Canvas.
  - **Tự động điểm danh:** Tự động ghi nhận `PRESENT` hoặc `LATE` (nếu vào muộn quá 10 phút) ngay khi học viên bước vào phòng.
  - **Ghi hình buổi dạy (Recording):** Quay video bài giảng trực tiếp từ trình duyệt, tự động nén và tải lên máy chủ.
  - Quản lý trạng thái học viên: Giơ tay phát biểu, hạ tay cả lớp, khóa micro.
- **Ngân hàng đề thi 6 dạng câu hỏi:**
  1. *Trắc nghiệm (`MULTIPLE_CHOICE`)*
  2. *Điền vào chỗ trống (`FILL_BLANK`)* - chuẩn hóa khoảng trắng và hỗ trợ nhiều đáp án đồng nghĩa.
  3. *Ghép nối cặp từ / ý (`MATCHING`)*
  4. *Sắp xếp thứ tự (`ORDERING`)*
  5. *Tự luận (`ESSAY`)* - giao diện chấm bài thủ công kèm nhận xét chi tiết.
  6. *Nghe hiểu (`LISTENING`)* - tích hợp trình phát âm thanh audio player kèm câu hỏi trắc nghiệm/điền từ.
- **Chấm thi & Đánh giá năng lực:** Tự động chấm điểm 100% các câu trắc nghiệm/điền từ/ghép nối/sắp xếp; giao diện chấm bài luận kèm thang điểm chi tiết.

### 👨‍🎓 2.3 Học Viên (Student)
- **Không gian lớp học:** Xem danh sách các lớp học đã tham gia, tải tài liệu bài học, theo dõi thời khóa biểu học tập.
- **Tham gia lớp học trực tuyến:** Vào lớp theo lịch, tương tác âm thanh, hình ảnh, chat trực tiếp và vẽ bảng trắng tương tác cùng giáo viên.
- **Làm bài kiểm tra (Take Exam):** Đồng hồ đếm ngược đồng bộ từ máy chủ, tự động lưu bài làm nháp mỗi 15 giây vào `localStorage`, tự động nộp bài khi hết giờ.
- **Xem kết quả & Lời giải chi tiết:** Xem điểm số, tỷ lệ đạt/trượt, lời giải thích chi tiết từng câu và nhận xét của giáo viên đối với câu tự luận.
- **Xem lại bài giảng (Recordings):** Xem lại toàn bộ các buổi học đã được ghi hình với trình phát video hỗ trợ tua nhanh (**HTTP 206 Partial Content**) và xem offline từ bộ nhớ đệm thiết bị (**IndexedDB**).
- **Theo dõi tiến độ học tập (Progress Analytics):** Biểu đồ biến thiên điểm số qua các bài thi, tỷ lệ chuyên cần và số buổi hoàn thành.

---

## ⚡ 3. Đột Phá Kỹ Thuật (Key Technical Innovations)

### 3.1 Kiến Trúc WebRTC Tự Chủ (Option 2 - Native Mesh & TURNS Relay)
- **100% Tự chủ:** Loại bỏ hoàn toàn sự phụ thuộc vào các dịch vụ SaaS trả phí (Daily.co, Zoom).
- **TURNS qua cổng 443 TLS:** Cấu hình cụm máy chủ `turns:openrelay.metered.ca:443?transport=tcp` giúp luồng media vượt qua 100% tường lửa nghiêm ngặt và NAT đối xứng (Symmetric NAT / CGNAT trên mạng di động 4G Viettel, Vina, Mobi) mà không lo bị chặn cổng UDP.
- **Quy tắc Trọng tài Độc nhất (Glare-Free Tie-Breaker):** Khi hai thiết bị gặp nhau, chỉ thiết bị có `mySessionId > remoteSessionId` mới khởi tạo Offer. Triệt tiêu hoàn toàn hiện tượng xung đột đàm phán bắt tay WebRTC.
- **Nhịp tim đồng bộ 5 giây (Heartbeat Discovery):** Định kỳ gửi gói tin `INFO` để tự động nhận diện và kết nối lại ngay lập tức khi đối tác tải lại trang (F5) hoặc đổi mạng.

### 3.2 Kiến Trúc Ghi Hình 2 Tầng Linh Hoạt (2-Tier Resilient Storage)
- **Tầng 1 (IndexedDB Local Cache):** Video ghi hình sau khi kết thúc được lưu trữ an toàn trong IndexedDB của trình duyệt (`dunglish_recordings_cache`). Người dùng có thể phát lại tức thì không cần mạng hoặc chọn tệp `.webm` từ máy tính.
- **Tầng 2 (Cloud Streaming):** Video đồng thời được tải lên máy chủ Render và truyền phát mượt mà theo chuẩn **HTTP 206 Partial Content (Range Requests)**.

### 3.3 Tối Ưu Hóa Tài Nguyên Cho Máy Chủ 512MB RAM
- JVM Heap được giới hạn ở mức 380MB (`-Xmx380m -Xss512k`), ngăn chặn hiện tượng Out-Of-Memory (OOM) trên Render Free Tier.
- HikariCP Connection Pool được tinh chỉnh tối ưu (`max-pool-size = 10`, `minimum-idle = 2`).
- Chống nghẽn build Docker trên Render bằng cách định tuyến toàn bộ yêu cầu tải thư viện Maven qua **Google Cloud Maven Central Mirror** (`https://maven-central.storage-download.googleapis.com/maven2/`), loại bỏ triệt để lỗi `HTTP 429 Too Many Requests`.

---

## 📚 4. Bộ Tài Liệu Kỹ Thuật Chi Tiết (Project Documentation)

Toàn bộ tài liệu kiến trúc, thiết kế cơ sở dữ liệu, đặc tả API và hướng dẫn triển khai được tổ chức chi tiết trong thư mục [`docs/`](./docs):

| Tài liệu | Nội dung chính |
| :--- | :--- |
| **[01. Kiến Trúc Hệ Thống](./docs/01_SYSTEM_ARCHITECTURE.md)** | Mô hình Client-Server, Luồng bảo mật JWT, Rate Limiting (Bucket4j), CORS, Phân tầng kiến trúc. |
| **[02. Chi Tiết Kỹ Thuật WebRTC & Meet](./docs/02_WEBRTC_AND_MEET.md)** | Cấu hình STUN/TURN, Bắt tay Tie-breaker, Xuyên NAT 4G, Bảng trắng tương tác, Ghi hình bài học. |
| **[03. Hệ Thống Khảo Thí & Đánh Giá](./docs/03_EXAM_SYSTEM.md)** | Vòng đời đề thi, Chi tiết 6 dạng câu hỏi, Thuật toán chấm điểm tự động, Cơ chế chống gian lận. |
| **[04. Thiết Kế Cơ Sở Dữ Liệu](./docs/04_DATABASE_DESIGN.md)** | Sơ đồ quan hệ thực thể (ERD), Từ điển dữ liệu toàn bộ các bảng, Khóa ngoại, Chỉ mục tối ưu hóa. |
| **[05. Đặc Tả REST API & WebSocket](./docs/05_API_SPECIFICATION.md)** | Danh mục endpoints đầy đủ, Cấu trúc JSON Request/Response, Kênh WebSocket STOMP. |
| **[06. Hướng Dẫn Triển Khai Production](./docs/06_DEPLOYMENT_GUIDE.md)** | Triển khai Backend lên Render Docker, Frontend lên Vercel, MySQL Cloud TiDB, SPA Rewrite. |
| **[07. Sổ Tay Hướng Dẫn Sử Dụng](./docs/07_USER_GUIDE.md)** | Cẩm nang thao tác trực quan từng bước dành cho Admin, Giáo viên và Học viên. |
| **[08. Hệ Thống Thiết Kế (Stitch Design System)](./docs/08_DESIGN_SYSTEM.md)** | Ngôn ngữ thiết kế DUNGlish v2.5, bảng màu Royal Purple, typography, đặc tả 8 màn hình chuẩn. |

> 🎨 **Trải Nghiệm Bộ Màn Hình Thiết Kế Stitch Trực Quan:** Bạn có thể mở trực tiếp trang gallery tương tác đa thiết bị tại [`stitch-designs/index.html`](./stitch-designs/index.html) để xem và tương tác với 8 màn hình hoàn chỉnh (Login Portal, Student Dashboard, Meet Hub 2.0, WebRTC Classroom, Take Exam Hall, Teacher Dashboard, Admin Portal, Exam Creator).

---

## 🛠️ 5. Hướng Dẫn Cài Đặt & Chạy Môi Trường Cục Bộ (Local Setup)

### 5.1 Yêu Cầu Môi Trường
- **JDK:** Java 17 LTS (Eclipse Temurin hoặc Oracle JDK)
- **Maven:** 3.9+
- **Node.js:** v18+ hoặc v20+
- **Cơ sở dữ liệu:** MySQL 8.0+

### 5.2 Khởi Chạy Backend (Spring Boot)
1. Di chuyển vào thư mục backend:
   ```bash
   cd backend
   ```
2. Cấu hình thông số database trong `src/main/resources/application.properties` (hoặc truyền qua biến môi trường).
3. Khởi chạy ứng dụng:
   ```bash
   mvn spring-boot:run
   ```
   *Máy chủ Backend sẽ lắng nghe tại:* `http://localhost:8080`.
4. Chạy toàn bộ 86 bài kiểm thử tự động (Unit & Integration Tests):
   ```bash
   mvn test
   ```

### 5.3 Khởi Chạy Frontend (React + Vite)
1. Di chuyển vào thư mục frontend:
   ```bash
   cd frontend
   ```
2. Cài đặt các gói phụ thuộc:
   ```bash
   npm install
   ```
3. Khởi chạy máy chủ phát triển (Dev Server):
   ```bash
   npm run dev
   ```
   *Giao diện Frontend sẽ khởi động tại:* `http://localhost:5173`.
4. Kiểm tra TypeScript và đóng gói Production:
   ```bash
   npm run build
   ```

---

## 🔑 6. Tài Khoản Trải Nghiệm Mẫu (Seed Accounts)

Hệ thống đã nạp sẵn dữ liệu khởi tạo phục vụ kiểm thử:

| Vai trò | Tên đăng nhập | Mật khẩu | Quyền hạn & Chức năng kiểm thử chính |
| :--- | :--- | :--- | :--- |
| **Quản Trị Viên (Admin)** | `admin` | `password123` | Quản lý người dùng, phân công lớp học, thống kê hệ thống |
| **Giáo Viên (Teacher)** | `teacher1` | `password123` | Dạy học trực tuyến WebRTC, tạo đề thi 6 dạng câu hỏi, chấm bài tự luận |
| **Học Viên (Student)** | `student1` | `password123` | Vào lớp học trực tuyến, làm bài thi, xem video ghi hình bài giảng |

---

## 📂 7. Cấu Trúc Thư Mục Dự Án (Repository Structure)

```
DUNGlish/
├── backend/                             # Ứng dụng Backend Spring Boot 3.2
│   ├── Dockerfile                       # Docker multi-stage build cho Render
│   ├── pom.xml                          # Quản lý dependencies & Maven plugins
│   ├── settings.xml                     # Cấu hình Google Maven Central Mirror
│   └── src/
│       ├── main/java/com/etm/
│       │   ├── config/                  # SecurityConfig, WebSocketConfig, CorsConfig
│       │   ├── controller/              # REST Controllers & WebSocket Message Handlers
│       │   ├── dto/                     # Data Transfer Objects (Request/Response)
│       │   ├── exception/               # GlobalExceptionHandler
│       │   ├── model/                   # 18 JPA Entities (User, Classroom, Exam, Question,...)
│       │   ├── repository/              # Spring Data JPA Repositories
│       │   ├── security/                # JwtTokenProvider, JwtAuthenticationFilter, RateLimiter
│       │   └── service/                 # Business Logic Services & File Storage
│       └── test/                        # 86 Unit & Integration Tests (MockMvc, Mockito)
├── frontend/                            # Ứng dụng Frontend React 18 + Vite + TS
│   ├── package.json                     # Quản lý dependencies frontend
│   ├── vercel.json                      # Cấu hình SPA Rewrite phục vụ deploy Vercel
│   ├── vite.config.ts                   # Cấu hình Vite build & code splitting chunks
│   └── src/
│       ├── api/                         # Axios client & Interceptors
│       ├── components/                  # VideoPlayer, ControlBar, Whiteboard, Modals
│       ├── hooks/                       # useWebRTC, useWebSocket, useExamTimer
│       ├── pages/                       # AdminDashboard, TeacherDashboard, OnlineClassroom, MeetHub,...
│       ├── store/                       # Zustand Stores (AuthStore, ToastStore)
│       └── utils/                       # recordingStorage (IndexedDB caching), formatters
├── docs/                                # BỘ TÀI LIỆU DỰ ÁN CHI TIẾT
│   ├── 01_SYSTEM_ARCHITECTURE.md        # Kiến trúc tổng thể & hạ tầng bảo mật
│   ├── 02_WEBRTC_AND_MEET.md            # Chi tiết kỹ thuật WebRTC, TURNS, Whiteboard
│   ├── 03_EXAM_SYSTEM.md                # Hệ thống thi & chấm điểm 6 dạng câu hỏi
│   ├── 04_DATABASE_DESIGN.md            # Thiết kế CSDL chi tiết & ERD Diagram
│   ├── 05_API_SPECIFICATION.md          # Đặc tả RESTful API & WebSocket STOMP
│   ├── 06_DEPLOYMENT_GUIDE.md           # Hướng dẫn triển khai thực tế Render + Vercel
│   └── 07_USER_GUIDE.md                 # Cẩm nang hướng dẫn sử dụng chi tiết
├── storage/                             # Thư mục lưu trữ tệp tin (audio, materials, recordings)
├── DEPLOY_RENDER.md                     # Tài liệu triển khai Render nhanh
├── .gitignore                           # Git ignore rules
└── README.md                            # Tài liệu tổng quan dự án
```

---

## 📄 8. Bản Quyền & Tác Giả (License & Authors)

- **Dự án:** DUNGlish - English Teaching Management Platform (ETM).
- **Tác giả:** Quốc Triệu (`quoctrieu1708`).
- **Giấy phép:** Được phát hành dưới giấy phép mã nguồn mở **MIT License**.
