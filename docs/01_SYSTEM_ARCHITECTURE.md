# DUNGlish (ETM) - Kiến Trúc Hệ Thống & Hạ Tầng Kỹ Thuật

Tài liệu này mô tả chi tiết kiến trúc tổng thể, hạ tầng kỹ thuật, mô hình luồng dữ liệu và cơ chế bảo mật của nền tảng **DUNGlish (English Teaching Management Platform)**.

---

## 1. Sơ Đồ Kiến Trúc Tổng Thể (High-Level Architecture)

Hệ thống DUNGlish được xây dựng theo mô hình **Client - Server Decoupled** hiện đại:
- **Frontend SPA (Single Page Application):** Xây dựng bằng React 18, TypeScript, Tailwind CSS, Vite.
- **Backend REST & WebSocket API:** Xây dựng bằng Spring Boot 3.2, Java 17 LTS, Spring Security 6.
- **Data & Storage Layer:** Cơ sở dữ liệu quan hệ MySQL 8 kết hợp hệ thống lưu trữ tệp cục bộ (Local Storage Service) hỗ trợ HTTP 206 Partial Content.
- **Real-Time & Media Layer:** Kênh báo hiệu WebSocket STOMP qua SockJS và mạng truyền thông âm thanh/hình ảnh WebRTC P2P kết hợp cụm máy chủ TURN Relay đa giao thức.

```mermaid
graph TB
    subgraph Client ["Client Devices (Trình duyệt Web / Di động)"]
        BrowserA["Thiết bị A (Giáo viên)<br/>React SPA"]
        BrowserB["Thiết bị B (Học viên)<br/>React SPA"]
    end

    subgraph CDN_Host ["Frontend Hosting (Vercel)"]
        VercelEdge["Vercel CDN Edge<br/>dun-glish.vercel.app"]
    end

    subgraph Backend_Cloud ["Backend Cloud (Render - Singapore)"]
        subgraph Gateway_Security ["Tầng Bảo Mật & Lọc Yêu Cầu"]
            RateLimiter["RateLimitingFilter<br/>(Bucket4j Token Bucket)"]
            CorsFilter["CorsConfig<br/>(Allowed Origins, Methods)"]
            JwtFilter["JwtAuthenticationFilter<br/>(Stateless Bearer Token)"]
        end

        subgraph Controllers ["Tầng Bộ Điều Khiển (Controllers)"]
            RestControllers["REST Controllers<br/>(Auth, Class, Exam, Recording,...)"]
            WebSocketBroker["Spring WebSocket Broker<br/>(STOMP / SockJS @ /ws)"]
        end

        subgraph Service_Layer ["Tầng Nghiệp Vụ (Service Layer)"]
            UserService["UserService"]
            ClassService["ClassroomService"]
            ExamService["ExamService & AutoGrading"]
            StorageService["LocalStorageService (File Streaming)"]
        end

        subgraph Persistence ["Tầng Lưu Trữ & ORM"]
            JPARepos["Spring Data JPA Repositories"]
            HikariCP["HikariCP Connection Pool (Max: 10)"]
        end
    end

    subgraph Database_Cloud ["Database Cloud (TiDB / Aiven / MySQL 8)"]
        MySQL_DB[("MySQL Database<br/>(etm_db - InnoDB Engine)")]
    end

    subgraph Media_Relay ["Hạ Tầng WebRTC & Media Relay"]
        STUN_Pool["Google & Cloudflare STUN Pool<br/>(Port 19302, 3478)"]
        TURN_Relay["OpenRelay Pool<br/>(UDP/TCP/TLS Port 80, 443, 3478)"]
    end

    Client -->|HTTPS Static Assets| VercelEdge
    BrowserA -->|REST API / HTTPS| Gateway_Security
    BrowserB -->|REST API / HTTPS| Gateway_Security
    BrowserA <-->|WSS STOMP Signaling| WebSocketBroker
    BrowserB <-->|WSS STOMP Signaling| WebSocketBroker

    Gateway_Security --> Controllers
    RestControllers --> Service_Layer
    Service_Layer --> Persistence
    Persistence --> HikariCP --> MySQL_DB

    BrowserA <.-.->|STUN Binding Requests| STUN_Pool
    BrowserB <.-.->|STUN Binding Requests| STUN_Pool
    BrowserA <===>|WebRTC P2P Direct Media| BrowserB
    BrowserA <--->|TURN Media Relay Fallback| TURN_Relay
    BrowserB <--->|TURN Media Relay Fallback| TURN_Relay
```

---

## 2. Các Thành Phần Công Nghệ Chính

### 2.1 Backend (Java / Spring Boot)
| Thành phần | Phiên bản | Vai trò & Mục đích |
| :--- | :--- | :--- |
| **Java** | 17 LTS (Eclipse Temurin) | Nền tảng ngôn ngữ mạnh mẽ, tối ưu hóa bộ nhớ và hỗ trợ Container Support. |
| **Spring Boot** | 3.2.3 | Khung ứng dụng chính, quản lý DI/IoC, Auto-configuration. |
| **Spring Security** | 6.2 | Quản lý xác thực không trạng thái (Stateless), phân quyền dựa trên Role (RBAC). |
| **JSON Web Token (JWT)** | `jjwt 0.12.5` | Mã hóa và ký số Token xác thực người dùng qua thuật toán HMAC-SHA256/384. |
| **Spring Data JPA & Hibernate** | 6.4.4 Final | ORM ánh xạ thực thể cơ sở dữ liệu, quản lý quan hệ và giao dịch (`@Transactional`). |
| **HikariCP** | 5.0.1 | Bộ quản lý Connection Pool hiệu năng cao, tối ưu cho môi trường tài nguyên 512MB RAM. |
| **Spring WebSocket & STOMP** | 3.2.3 | Kênh giao tiếp hai chiều thời gian thực (Signaling WebRTC, Live Chat, Whiteboard). |
| **Bucket4j** | 8.10.1 | Cơ chế giới hạn tần suất yêu cầu (Rate Limiting) thuật toán Token Bucket. |
| **Springdoc OpenAPI** | 2.3.0 | Tự động sinh tài liệu Swagger/OpenAPI 3.0 tại `/swagger-ui/index.html`. |
| **Caffeine Cache** | 3.1.8 | Bộ đệm bộ nhớ trong hiệu năng cao giúp giảm tải truy vấn Database. |

### 2.2 Frontend (React / TypeScript)
| Thành phần | Phiên bản | Vai trò & Mục đích |
| :--- | :--- | :--- |
| **React** | 18.2 | Thư viện xây dựng giao diện người dùng dựa trên Component. |
| **TypeScript** | 5.2 | Đảm bảo tính an toàn kiểu dữ liệu (Type Safety) trên toàn bộ codebase. |
| **Vite** | 5.4 | Công cụ build siêu tốc, hỗ trợ Hot Module Replacement (HMR) và Rollup chunking. |
| **Tailwind CSS** | 3.3 | Framework CSS tiện ích, tùy biến giao diện linh hoạt, chuẩn màu thương hiệu DUNGlish. |
| **Zustand** | 4.4 | Quản lý trạng thái ứng dụng toàn cục (Auth state, Toast notifications). |
| **Lucide React** | 0.292 | Bộ icon SVG hiện đại, tối ưu dung lượng tải trang. |
| **@stomp/stompjs & SockJS** | 7.3 & 1.6 | Thư viện kết nối WebSocket qua giao thức STOMP hỗ trợ fallback HTTP streaming. |
| **HTML5 MediaRecorder** | Native API | Ghi hình luồng Canvas + Video + Audio bài giảng trực tiếp từ trình duyệt. |
| **IndexedDB** | Native API | Lưu trữ đệm video bài giảng tại bộ nhớ thiết bị, chống mất mát khi server restart. |

---

## 3. Kiến Trúc Bảo Mật (Security Architecture)

Hệ thống triển khai mô hình bảo mật đa tầng nghiêm ngặt:

```
[Request] 
   │
   ▼
[RateLimitingFilter] ──(Vượt quá 100 req/min)──▶ [429 Too Many Requests]
   │ (Hợp lệ)
   ▼
[CorsFilter] ──────────(Sai Origin)─────────────▶ [403 Forbidden]
   │ (Được phép)
   ▼
[JwtAuthenticationFilter] ──(Token hết hạn/sai)─▶ [401 Unauthorized]
   │ (Token hợp lệ)
   ▼
[SecurityFilterChain RBAC] ─(Sai Role)─────────▶ [403 Access Denied]
   │ (Đủ quyền)
   ▼
[Controller Handler]
```

### 3.1 Xác thực Không Trạng Thái (Stateless JWT)
- **Cơ chế:** Khi người dùng gửi yêu cầu đăng nhập thành công qua `/api/auth/login`, hệ thống trả về một chuỗi JWT Token có thời hạn 24 giờ.
- **Tiêu chuẩn lưu trữ:** Token được truyền qua HTTP Header `Authorization: Bearer <token>`.
- **Giải mã & Kiểm tra:** Mọi yêu cầu HTTP (trừ các endpoint công khai) đều đi qua `JwtAuthenticationFilter`. Bộ lọc giải mã chữ ký bằng `app.jwt.secret`, trích xuất thông tin người dùng (`username`, `role`), nạp vào `SecurityContextHolder`.

### 3.2 Phân Quyền Dựa Trên Vai Trò (Role-Based Access Control - RBAC)
Hệ thống định nghĩa 3 vai trò phân cấp rõ ràng trong enum `Role`:
1. `ROLE_ADMIN`: Toàn quyền quản trị tài khoản, lớp học, cấu hình hệ thống và thống kê tổng quan.
2. `ROLE_TEACHER`: Quản lý lớp được phân công, soạn bài giảng, tạo và chấm bài thi, điều khiển phòng học trực tuyến, xem lịch sử buổi dạy.
3. `ROLE_STUDENT`: Tham gia lớp học đã ghi danh, tham gia phòng học trực tuyến, làm bài thi, xem kết quả và video bài giảng.

Quy tắc bảo mật được áp dụng ở cả cấp độ URL (`SecurityConfig.java`) và cấp độ phương thức (`@PreAuthorize("hasRole('TEACHER')")`).

### 3.3 Giới Hạn Tần Suất Yêu Cầu (Rate Limiting)
- Được triển khai thông qua `RateLimitingFilter.java` sử dụng thư viện **Bucket4j**.
- Mỗi địa chỉ IP được cấp phát một Token Bucket: tối đa 100 yêu cầu trong cửa sổ 1 phút.
- Ngăn chặn triệt để các cuộc tấn công Brute-force mật khẩu và DoS tài nguyên máy chủ.

### 3.4 Chính Sách Chia Sẻ Tài Nguyên (CORS Configuration)
- Cho phép các Origin đã được chứng thực: `https://dun-glish.vercel.app`, `http://localhost:5173`, `http://localhost:3000`.
- Cho phép đầy đủ các phương thức HTTP: `GET`, `POST`, `PUT`, `DELETE`, `PATCH`, `OPTIONS`.
- Hỗ trợ Credentials và các Header tiêu chuẩn: `Authorization`, `Content-Type`, `Range`, `Accept`.

---

## 4. Kiến Trúc Truyền Thông Thời Gian Thực (Real-Time Communication)

DUNGlish kết hợp 2 công nghệ truyền thông thời gian thực độc lập nhằm phân tách rõ ràng trách nhiệm:

### 4.1 WebSocket STOMP (Signaling & Text Data Plane)
- **Endpoint kết nối:** `/ws` (kèm fallback SockJS).
- **Giao thức:** STOMP (Simple Text Oriented Messaging Protocol) qua WebSocket.
- **Các kênh trao đổi (Topics & Destinations):**
  - `/topic/room/{roomId}`: Kênh truyền thông tin báo hiệu WebRTC của phòng họp (JOIN, INFO, OFFER, ANSWER, ICE_CANDIDATE, LEAVE).
  - `/topic/class/{classId}/chat`: Kênh trò chuyện bằng văn bản trực tiếp trong lớp học.
  - `/topic/class/{classId}/whiteboard`: Kênh đồng bộ tọa độ vẽ bảng trắng tương tác.
  - `/user/queue/notifications`: Kênh nhận thông báo cá nhân theo thời gian thực.
- **Tối ưu hóa bộ đệm (`WebSocketConfig.java`):**
  - `MessageSizeLimit`: 512 KB (đảm bảo các gói tin SDP kích thước lớn qua Internet không bị cắt xén).
  - `SendBufferSizeLimit`: 1 MB.
  - `SendTimeLimit`: 20 giây.

### 4.2 WebRTC P2P + Relay (Audio/Video/Screen Plane)
- Luồng âm thanh và hình ảnh chất lượng cao truyền **trực tiếp ngang hàng (Peer-to-Peer)** giữa các trình duyệt mà không cần thông qua CPU của máy chủ Backend.
- Khi gặp tường lửa nghiêm ngặt hoặc mạng di động 4G áp dụng Symmetric NAT, dữ liệu tự động chuyển tiếp qua cụm **TURN Relay** mã hóa qua cổng 443 TLS (giao thức TURNS), đảm bảo kết nối thông suốt 100%.

---

## 5. Tối Ưu Hóa Tài Nguyên Cho Môi Trường Cloud Free (512MB RAM)

Để hệ thống hoạt động ổn định và không bị dừng đột ngột (OOM - Out of Memory) trên các máy chủ đám mây miễn phí (Render Free Tier):

1. **Giới hạn Java JVM Heap:**
   - Cấu hình trong `Dockerfile`: `-XX:+UseContainerSupport -Xmx380m -Xss512k`.
   - Giới hạn Heap tối đa ở mức 380MB, dành 132MB còn lại cho Metaspace, Thread Stacks và bộ nhớ hệ điều hành Alpine Linux.
2. **Tối ưu HikariCP Pool:**
   - Giới hạn số lượng kết nối đồng thời: `maximum-pool-size = 10`, `minimum-idle = 2`.
   - Giảm thiểu chiếm dụng tài nguyên bộ nhớ từ các kết nối cơ sở dữ liệu nhàn rỗi.
3. **HTTP 206 Partial Content Media Streaming:**
   - Các tệp video bài giảng lớn không được nạp toàn bộ vào RAM mà được truyền phát từng đoạn (chunk) theo tiêu đề `Range` của HTTP request.
