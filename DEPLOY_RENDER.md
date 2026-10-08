# Hướng Dẫn Triển Khai Hệ Thống DUNGlish Lên Render.com (Miễn Phí 100%)

Tài liệu này hướng dẫn bạn đưa toàn bộ hệ thống **DUNGlish (ETM)** lên môi trường công khai (Public) trên nền tảng **Render.com** hoàn toàn miễn phí.

---

## Kiến Trúc Triển Khai Trên Render

```
                  ┌────────────────────────────────────────┐
                  │          Người Dùng (Internet)         │
                  └───────────────────┬────────────────────┘
                                      │
               ┌──────────────────────┴──────────────────────┐
               │                                             │
               ▼                                             ▼
┌──────────────────────────────┐              ┌──────────────────────────────┐
│       Frontend (Vite)        │              │    Backend (Spring Boot)     │
│     Render Static Site       │─────────────▶│      Render Web Service      │
│  (Miễn phí vĩnh viễn 100%)   │   REST/WS    │   (Docker 512MB RAM Free)    │
│  dunglish.onrender.com       │              │ dunglish-api.onrender.com    │
└──────────────────────────────┘              └──────────────┬───────────────┘
                                                             │
                                                             ▼
                                              ┌──────────────────────────────┐
                                              │      Database Cloud Free     │
                                              │ (TiDB / Aiven / Render DB)   │
                                              │    MySQL / PostgreSQL        │
                                              └──────────────────────────────┘
```

---

## BƯỚC 1: Chuẩn Bị Database Cloud Miễn Phí

Render Web Service gói Free không đi kèm lưu trữ MySQL vĩnh viễn, do đó bạn nên sử dụng một trong các dịch vụ MySQL Cloud miễn phí tốt nhất hiện nay:

### Lựa chọn 1: TiDB Cloud Serverless (Khuyên dùng - 5GB Miễn phí vĩnh viễn)
1. Đăng ký tài khoản tại [https://tidbcloud.com](https://tidbcloud.com).
2. Tạo cụm **Serverless Cluster** (chọn Region Singapore hoặc gần nhất, chi phí 0$).
3. Nhấn **Connect** $\rightarrow$ Chọn **General** $\rightarrow$ Lấy thông tin kết nối:
   - **Host:** `gateway01.ap-southeast-1.prod.aws.tidbcloud.com` (ví dụ)
   - **Port:** `4000`
   - **User:** `xxxx.root`
   - **Password:** `<mật-khẩu-bạn-tạo>`
   - **Database:** `test` (hoặc tạo database `etm_db`)
   - **JDBC URL:** 
     ```
     jdbc:mysql://<Host>:<Port>/<Database>?useSSL=true&verifyServerCertificate=true&serverTimezone=UTC
     ```

### Lựa chọn 2: Aiven for MySQL (Free Tier vĩnh viễn)
1. Đăng ký tại [https://aiven.io](https://aiven.io).
2. Tạo 1 dịch vụ **Free MySQL** (5GB storage, 1GB RAM).
3. Copy **Service URI** và chuyển đổi thành định dạng JDBC: `jdbc:mysql://<host>:<port>/defaultdb?sslmode=require`.

---

## BƯỚC 2: Triển Khai Lên Render (Chọn 1 Trong 2 Cách)

---

### CÁCH A: Dùng Render Blueprint (Khuyên dùng - Tự động 1 Click)

Dự án đã có sẵn file [`render.yaml`](./render.yaml).

1. Truy cập [https://dashboard.render.com](https://dashboard.render.com).
2. Nhấn nút **New +** ở góc trên bên phải $\rightarrow$ Chọn **Blueprint**.
3. Chọn GitHub repository: `quoctrieu1708/DUNGlish` (Branch: `main`).
4. Render sẽ tự động đọc file `render.yaml` và phát hiện 2 dịch vụ:
   - `dunglish-backend` (Web Service - Docker)
   - `dunglish-frontend` (Static Site)
5. Điền các biến môi trường Database:
   - `SPRING_DATASOURCE_URL`: Dán JDBC URL ở Bước 1.
   - `SPRING_DATASOURCE_USERNAME`: Tên user DB.
   - `SPRING_DATASOURCE_PASSWORD`: Mật khẩu DB.
6. Nhấn **Apply**. Render sẽ tự động build và triển khai cả 2 dịch vụ!

---

### CÁCH B: Tạo Thủ Công Từng Dịch Vụ Trên Render Dashboard

#### 1. Tạo Backend (Web Service)
1. Trên Render Dashboard, nhấn **New +** $\rightarrow$ **Web Service**.
2. Chọn repo `quoctrieu1708/DUNGlish`.
3. Điền thông tin cấu hình:
   - **Name:** `dunglish-backend` (hoặc tên bạn chọn)
   - **Region:** `Singapore` (để độ trễ thấp nhất về Việt Nam)
   - **Runtime:** `Docker`
   - **Dockerfile Path:** `./backend/Dockerfile`
   - **Docker Context:** `./backend`
   - **Instance Type:** `Free`
4. Phần **Environment Variables**, thêm các biến sau:
   | Key | Value |
   | :--- | :--- |
   | `PORT` | `8080` |
   | `SPRING_DATASOURCE_URL` | `jdbc:mysql://<host>:<port>/<db>?useSSL=true...` |
   | `SPRING_DATASOURCE_USERNAME` | `<db_user>` |
   | `SPRING_DATASOURCE_PASSWORD` | `<db_password>` |
   | `APP_JWT_SECRET` | `DayLaMotChuoiBaoMatRatDaiToiThieu256BitChoHeThongDUNGlish1234567890` |
   | `APP_STORAGE_PATH` | `/app/storage` |
   | `SPRING_SQL_INIT_MODE` | `never` |
5. Nhấn **Create Web Service**. Chờ Render build Docker image trong khoảng 2–4 phút.
6. Khi deploy xong, copy URL backend được cấp (Ví dụ: `https://dunglish-backend.onrender.com`).

---

#### 2. Tạo Frontend (Static Site - Miễn Phí Vĩnh Viễn)
1. Trên Render Dashboard, nhấn **New +** $\rightarrow$ **Static Site**.
2. Chọn repo `quoctrieu1708/DUNGlish`.
3. Điền thông tin cấu hình:
   - **Name:** `dunglish-frontend`
   - **Region:** `Singapore`
   - **Branch:** `main`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
4. Phần **Environment Variables**, thêm:
   | Key | Value |
   | :--- | :--- |
   | `VITE_API_URL` | `https://dunglish-backend.onrender.com/api` (URL backend ở trên) |
   | `VITE_WS_URL` | `https://dunglish-backend.onrender.com/ws` |
5. Nhấn **Create Static Site**. Quá trình build Vite sẽ hoàn tất trong ~1 phút!
6. **CẤU HÌNH BẮT BUỘC ĐỂ TRÁNH LỖI "NOT FOUND" (404) TRÊN RENDER:**
   - Trên menu bên trái của Static Site, chọn **Redirects/Rewrites**.
   - Nhấn **Add Rule**:
     - **Type:** `Rewrite`
     - **Source:** `/*`
     - **Destination:** `/index.html`
   - Nhấn **Save Changes**.
   > *Quy tắc này giúp Render biết đây là ứng dụng React Single Page Application (SPA), mọi đường dẫn (như `/login`, `/admin/classes`,...) sẽ đều được phục vụ bởi `/index.html` và không bao giờ bị lỗi 404 Not Found khi F5 hoặc đăng xuất!*

---

## BƯỚC 3: Đăng Nhập & Kiểm Tra Hệ Thống

Sau khi cả 2 service chuyển sang trạng thái **Live**, bạn truy cập vào link Frontend (ví dụ: `https://dunglish-frontend.onrender.com`):

### Tài Khoản Dùng Thử Mặc Định:
| Vai trò | Tên đăng nhập | Mật khẩu | Chức năng kiểm tra |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (Admin)** | `admin` | `admin123` | Quản lý người dùng, lớp học, thống kê |
| **Giáo viên (Teacher)** | `teacher1` | `teacher123` | Tạo bài học, phòng Meet, đề thi, xem lịch sử |
| **Học viên (Student)** | `student1` | `student123` | Vào lớp học, tham gia Meet, làm bài thi |

> [!NOTE]
> **Đặc tính của Render Free Tier:**
> Khi không có lượt truy cập trong 15 phút, Backend Web Service sẽ tạm "ngủ" (Spin down). Khi có yêu cầu truy cập đầu tiên, server sẽ mất khoảng 45–60 giây để khởi động lại (Cold Start). Sau khi thức dậy, mọi thao tác sẽ phản hồi nhanh chóng bình thường!
