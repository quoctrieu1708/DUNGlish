# DUNGlish (ETM) - Đặc Tả Kỹ Thuật REST API & WebSocket

Tài liệu này tổng hợp toàn bộ các điểm cuối (endpoints) của giao diện lập trình ứng dụng RESTful API và giao thức nhắn tin thời gian thực WebSocket STOMP trong hệ thống **DUNGlish**.

- **Base URL môi trường Production:** `https://dunglish.onrender.com/api`
- **Base URL môi trường Development:** `http://localhost:8080/api`
- **Tài liệu trực quan Swagger UI:** `https://dunglish.onrender.com/swagger-ui/index.html`

---

## 1. Tiêu Chuẩn Xác Thực & Phản Hồi

### 1.1 Header Xác Thực Bắt Buộc
Với mọi endpoint yêu cầu đăng nhập, client phải truyền Bearer Token qua header:
```http
Authorization: Bearer <jwt_access_token>
```

### 1.2 Cấu Trúc Phản Hồi Chuẩn (Standard Response Format)
Phản hồi thành công:
```json
{
  "success": true,
  "data": { ... },
  "message": "Thao tác thành công",
  "timestamp": "2026-10-10T15:30:00Z"
}
```

Phản hồi lỗi (Error Response):
```json
{
  "status": 400,
  "message": "Nội dung thông báo lỗi chi tiết",
  "errors": {
    "field": "Lỗi dữ liệu đầu vào"
  },
  "timestamp": "2026-10-10T15:30:00Z"
}
```

---

## 2. Nhóm API Xác Thực & Người Dùng (`/api/auth`, `/api/users`)

| Phương thức | Đường dẫn | Quyền truy cập | Mô tả |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Công khai | Đăng nhập tài khoản, trả về JWT Token và thông tin User |
| `POST` | `/api/auth/register` | Công khai | Đăng ký tài khoản học viên mới |
| `GET` | `/api/auth/me` | Authenticated | Lấy thông tin chi tiết của người dùng đang đăng nhập |
| `GET` | `/api/users` | `ADMIN`, `TEACHER` | Lấy danh sách người dùng (phân trang, lọc theo role, tìm kiếm) |
| `POST` | `/api/users` | `ADMIN` | Quản trị viên tạo tài khoản mới (Giáo viên / Học viên) |
| `PUT` | `/api/users/{id}` | `ADMIN` | Chỉnh sửa thông tin tài khoản |
| `PATCH` | `/api/users/{id}/toggle-status` | `ADMIN` | Khóa hoặc kích hoạt tài khoản |
| `PUT` | `/api/users/profile` | Authenticated | Người dùng tự cập nhật thông tin cá nhân (SĐT, Họ tên) |
| `POST` | `/api/users/avatar` | Authenticated | Tải lên ảnh đại diện cá nhân (Multipart Form) |

---

## 3. Nhóm API Quản Lý Lớp Học (`/api/classes`)

| Phương thức | Đường dẫn | Quyền truy cập | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/classes` | Authenticated | Lấy danh sách lớp học có phân trang và lọc theo trạng thái |
| `GET` | `/api/classes/my-classes` | `TEACHER`, `STUDENT` | Lấy danh sách các lớp học của chính giáo viên/học viên |
| `GET` | `/api/classes/{id}` | Authenticated | Chi tiết lớp học, thông tin giáo viên, số lượng học viên |
| `POST` | `/api/classes` | `ADMIN` | Tạo lớp học mới và chỉ định giáo viên giảng dạy |
| `PUT` | `/api/classes/{id}` | `ADMIN` | Cập nhật thông tin lớp học |
| `POST` | `/api/classes/{id}/enroll` | `ADMIN`, `TEACHER` | Thêm học viên vào danh sách lớp |
| `DELETE` | `/api/classes/{id}/students/{studentId}` | `ADMIN`, `TEACHER` | Xóa học viên khỏi lớp học |
| `GET` | `/api/classes/{id}/students` | Authenticated | Lấy danh sách học viên trong lớp |

---

## 4. Nhóm API Bài Học & Lịch Học (`/api/lessons`, `/api/schedules`)

| Phương thức | Đường dẫn | Quyền truy cập | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/classes/{classId}/lessons` | Authenticated | Lấy toàn bộ danh sách bài học theo thứ tự của lớp |
| `POST` | `/api/classes/{classId}/lessons` | `TEACHER`, `ADMIN` | Tạo bài học mới |
| `PUT` | `/api/lessons/{id}` | `TEACHER`, `ADMIN` | Chỉnh sửa nội dung bài học |
| `POST` | `/api/lessons/{id}/materials` | `TEACHER`, `ADMIN` | Tải lên tài liệu đính kèm bài học (PDF, DOCX, Slide) |
| `GET` | `/api/classes/{classId}/schedules` | Authenticated | Xem thời khóa biểu và lịch học trực tuyến của lớp |
| `POST` | `/api/schedules` | `TEACHER`, `ADMIN` | Tạo buổi học trực tuyến (tự động phát hiện trùng lịch) |
| `GET` | `/api/schedules/upcoming` | Authenticated | Lấy các buổi học sắp diễn ra của người dùng |
| `POST` | `/api/schedules/{id}/attendance` | `TEACHER`, `STUDENT` | Điểm danh tự động khi học viên vào phòng học |

---

## 5. Nhóm API Khảo Thí & Chấm Thi (`/api/exams`, `/api/submissions`)

| Phương thức | Đường dẫn | Quyền truy cập | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/classes/{classId}/exams` | Authenticated | Danh sách các bài kiểm tra của lớp |
| `GET` | `/api/exams/{id}` | Authenticated | Chi tiết bài thi và danh sách câu hỏi |
| `POST` | `/api/exams` | `TEACHER`, `ADMIN` | Tạo bài thi mới (hỗ trợ 6 dạng câu hỏi) |
| `PUT` | `/api/exams/{id}` | `TEACHER`, `ADMIN` | Cập nhật đề thi |
| `PATCH` | `/api/exams/{id}/publish` | `TEACHER`, `ADMIN` | Xuất bản đề thi cho học viên làm bài |
| `POST` | `/api/exams/{id}/start` | `STUDENT` | Học viên bắt đầu làm bài thi (kích hoạt đồng hồ đếm ngược) |
| `POST` | `/api/exams/{id}/submit` | `STUDENT` | Nộp bài thi (kích hoạt tự động chấm điểm trắc nghiệm/điền/ghép) |
| `GET` | `/api/submissions/{id}` | Authenticated | Xem kết quả chi tiết bài thi, điểm số và giải thích |
| `GET` | `/api/exams/{id}/submissions` | `TEACHER`, `ADMIN` | Lấy danh sách toàn bộ bài nộp của cả lớp để chấm điểm |
| `POST` | `/api/submissions/{id}/grade` | `TEACHER`, `ADMIN` | Giáo viên lưu điểm và lời nhận xét cho câu tự luận |

---

## 6. Nhóm API Ghi Hình & Truyền Phát Video (`/api/recordings`)

| Phương thức | Đường dẫn | Quyền truy cập | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/recordings` | Authenticated | Lấy danh sách video bài giảng đã ghi hình (phân trang) |
| `POST` | `/api/recordings/upload` | `TEACHER`, `ADMIN` | Tải lên tệp video ghi hình bài giảng từ trình duyệt |
| `GET` | `/api/recordings/stream/{id}` | Công khai | Truyền phát video trực tiếp hỗ trợ **HTTP 206 Partial Content (Range)** |
| `GET` | `/api/recordings/download/{id}` | Công khai | Tải tệp video về máy tính cá nhân |
| `DELETE` | `/api/recordings/{id}` | `TEACHER`, `ADMIN` | Xóa bản ghi bài giảng |

---

## 7. Nhóm API Nhật Ký Cuộc Họp (`/api/meet/sessions`)

| Phương thức | Đường dẫn | Quyền truy cập | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/meet/sessions/my-history` | Authenticated | Xem lịch sử các buổi Meet đã tổ chức của giáo viên |
| `POST` | `/api/meet/sessions` | `TEACHER`, `ADMIN` | Lưu nhật ký buổi họp (thời lượng, số người tham gia, ghi chú) |
| `DELETE` | `/api/meet/sessions/{id}` | `TEACHER`, `ADMIN` | Xóa nhật ký buổi họp |

---

## 8. Đặc Tả Giao Thức WebSocket STOMP (`/ws`)

### 8.1 Kết Nối Ban Đầu (Handshake)
- **URL kết nối:** `wss://dunglish.onrender.com/ws` (hoặc `ws://localhost:8080/ws`)
- **Transport:** Hỗ trợ Native WebSocket và dự phòng qua SockJS.
- **Heartbeat:** `10000, 10000` (Ping/Pong định kỳ mỗi 10 giây).

### 8.2 Các Kênh Đăng Ký (Subscriptions) & Gửi Tín Hiệu (Send Destinations)

#### A. Kênh Báo Hiệu WebRTC (Signaling Channel)
- **Client Subscribe:** `/topic/room/{roomId}`
- **Client Send:** `/app/room/{roomId}/signal`
- **Cấu trúc tải trọng (Payload):**
  ```json
  {
    "type": "JOIN | INFO | OFFER | ANSWER | ICE_CANDIDATE | RESET_PEER | LEAVE | STATUS_CHANGE | WHITEBOARD",
    "senderId": "user1_k78q9_abc12",
    "userId": "1",
    "targetId": "user2_m92x1_def34",
    "senderName": "Thầy Quốc Triệu",
    "senderRole": "TEACHER",
    "isMicOn": true,
    "isCamOn": true,
    "isHandRaised": false,
    "sdp": { "type": "offer", "sdp": "v=0..." },
    "candidate": { "candidate": "candidate:...", "sdpMid": "0", "sdpMLineIndex": 0 }
  }
  ```

#### B. Kênh Trò Chuyện Văn Bản Trong Lớp (Classroom Chat)
- **Client Subscribe:** `/topic/class/{classId}/chat`
- **Client Send:** `/app/class/{classId}/chat.sendMessage`
- **Cấu trúc tải trọng:**
  ```json
  {
    "senderId": 1,
    "senderName": "Nguyễn Văn A",
    "content": "Thưa thầy cho em hỏi bài tập 2...",
    "type": "CHAT"
  }
  ```
