# DUNGlish (ETM) - Hướng Dẫn Triển Khai Thực Tế Lên Môi Trường Đám Mây (Production Deployment Guide)

Tài liệu này hướng dẫn chi tiết từng bước đưa toàn bộ hệ thống **DUNGlish** lên môi trường Internet công khai (Public) hoàn toàn miễn phí hoặc chi phí tối ưu, bao gồm **Backend trên Render.com**, **Frontend trên Vercel.com**, và **Database Cloud trên TiDB / Aiven / Clever Cloud**.

---

## 1. Kiến Trúc Hạ Tầng Môi Trường Production

```
                                  [ INTERNET ]
                                        │
                    ┌───────────────────┴───────────────────┐
                    │                                       │
                    ▼                                       ▼
       ┌─────────────────────────┐             ┌─────────────────────────┐
       │   Frontend SPA (Vercel) │             │  Backend API (Render)   │
       │   dun-glish.vercel.app  │────────────▶│ dunglish.onrender.com   │
       │   React 18 + Vite       │   HTTPS/WSS │ Spring Boot 3.2 (Docker)│
       └─────────────────────────┘             └────────────┬────────────┘
                                                            │ JDBC SSL
                                                            ▼
                                               ┌─────────────────────────┐
                                               │ Database Cloud (TiDB)   │
                                               │ MySQL 8 Serverless      │
                                               │ 5GB Free Storage        │
                                               └─────────────────────────┘
```

---

## 2. BƯỚC 1: Chuẩn Bị Cơ Sở Dữ Liệu MySQL Cloud Miễn Phí

Nền tảng Render gói miễn phí sử dụng container tạm thời (ephemeral storage), do đó dữ liệu MySQL cần được lưu trữ trên một nhà cung cấp Database Cloud chuyên dụng:

### Lựa chọn 1: TiDB Cloud Serverless (Khuyên dùng - 5GB Miễn Phí Vĩnh Viễn)
1. Đăng ký tài khoản tại: [https://tidbcloud.com](https://tidbcloud.com).
2. Tạo mới một **Serverless Cluster** (chọn Region `ap-southeast-1` Singapore để có độ trễ thấp nhất về Việt Nam).
3. Nhấn **Connect** $\rightarrow$ chọn **General** để lấy thông tin kết nối JDBC:
   - **Host:** `gateway01.ap-southeast-1.prod.aws.tidbcloud.com` (ví dụ)
   - **Port:** `4000`
   - **User:** `xxxxxx.root`
   - **Password:** `<mật_khẩu_của_bạn>`
   - **Database Name:** `etm_db` (hoặc `test`)
   - **JDBC URL Chuẩn:**
     ```
     jdbc:mysql://<Host>:<Port>/<Database>?useSSL=true&verifyServerCertificate=true&serverTimezone=UTC&allowPublicKeyRetrieval=true
     ```

---

## 3. BƯỚC 2: Triển Khai Backend Lên Render.com (Docker Web Service)

### 3.1 Cấu Hình Dockerfile Tối Ưu Cho Render Free Tier
Dự án đã có sẵn file [`backend/Dockerfile`](file:///d:/ProjectLearn/backend/Dockerfile) và [`backend/settings.xml`](file:///d:/ProjectLearn/backend/settings.xml).
- **Tránh lỗi 429 Too Many Requests:** Tự động điều hướng tải thư viện Maven qua **Google Cloud Maven Central Mirror** (`https://maven-central.storage-download.googleapis.com/maven2/`).
- **Giới hạn RAM:** Cấu hình `-Xmx380m -Xss512k` đảm bảo an toàn trong định mức 512MB RAM miễn phí của Render.

### 3.2 Các Bước Thực Hiện Trên Render Dashboard
1. Truy cập [https://dashboard.render.com](https://dashboard.render.com).
2. Nhấn nút **New +** $\rightarrow$ Chọn **Web Service**.
3. Kết nối với GitHub Repository của dự án: `quoctrieu1708/DUNGlish` (Branch: `main`).
4. Điền các thông số cơ bản:
   - **Name:** `dunglish` (hoặc tên tùy chọn)
   - **Region:** `Singapore` (Độ trễ thấp nhất)
   - **Runtime:** `Docker`
   - **Dockerfile Path:** `./backend/Dockerfile`
   - **Docker Context:** `./backend`
   - **Instance Type:** `Free`
5. Trong mục **Environment Variables**, thêm đầy đủ các biến sau:

| Tên biến (Key) | Giá trị (Value) | Ghi chú |
| :--- | :--- | :--- |
| `PORT` | `8080` | Cổng HTTP mà Spring Boot lắng nghe |
| `SPRING_DATASOURCE_URL` | `jdbc:mysql://...` | Đường dẫn JDBC URL từ Bước 1 |
| `SPRING_DATASOURCE_USERNAME` | `<db_username>` | Tên tài khoản Database |
| `SPRING_DATASOURCE_PASSWORD` | `<db_password>` | Mật khẩu Database |
| `APP_JWT_SECRET` | `DayLaMotChuoiBaoMatRatDaiToiThieu256BitChoHeThongDUNGlish1234567890` | Khóa bí mật ký JWT Token (ít nhất 256-bit) |
| `APP_STORAGE_PATH` | `/app/storage` | Thư mục lưu trữ tệp trên container |
| `SPRING_SQL_INIT_MODE` | `never` | Tránh chạy lại script SQL trùng lặp |

6. Nhấn **Create Web Service**. Render sẽ tự động build image Docker và khởi động dịch vụ tại địa chỉ: `https://<ten-dich-vu>.onrender.com`.

---

## 4. BƯỚC 3: Triển Khai Frontend Lên Vercel.com

### 4.1 Cấu Hình SPA Rewrite (`vercel.json`)
Dự án đã có sẵn file [`frontend/vercel.json`](file:///d:/ProjectLearn/frontend/vercel.json):
```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```
*Tác dụng:* Đảm bảo khi người dùng tải lại trang (F5) tại bất kỳ đường dẫn nào (`/classroom/:roomId`, `/meet`, `/teacher/dashboard`), Vercel luôn trả về file `index.html` để React Router tự điều hướng mà không bị lỗi **404 Not Found**.

### 4.2 Các Bước Thực Hiện Trên Vercel
1. Truy cập [https://vercel.com](https://vercel.com) và đăng nhập bằng tài khoản GitHub.
2. Nhấn **Add New...** $\rightarrow$ Chọn **Project**.
3. Chọn repository `quoctrieu1708/DUNGlish`.
4. Cấu hình cài đặt dự án:
   - **Framework Preset:** `Vite`
   - **Root Directory:** Nhấn **Edit** $\rightarrow$ chọn thư mục `frontend`.
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Trong mục **Environment Variables**, cấu hình:
   - `VITE_API_URL`: Điền URL Backend Render đã tạo ở Bước 2, ví dụ: `https://dunglish.onrender.com/api`
6. Nhấn **Deploy**. Vercel sẽ tự động cài đặt gói, biên dịch TypeScript và cấp phát tên miền `https://dun-glish.vercel.app`.

---

## 5. BƯỚC 4: Kiểm Tra Toàn Diện Hệ Thống (Health Check & Verification)

Sau khi hoàn tất triển khai:
1. **Kiểm tra Swagger UI:** Truy cập `https://dunglish.onrender.com/swagger-ui/index.html` để kiểm tra tài liệu API trực quan.
2. **Kiểm tra Đăng nhập:** Đăng nhập vào trang `https://dun-glish.vercel.app/login` bằng các tài khoản mẫu:
   - Quản trị viên: `admin` / `password123`
   - Giáo viên: `teacher1` / `password123`
   - Học viên: `student1` / `password123`
3. **Kiểm tra Phòng học WebRTC:**
   - Mở 2 thiết bị khác mạng (1 máy dùng Wi-Fi, 1 máy dùng 4G) truy cập vào cùng đường dẫn: `https://dun-glish.vercel.app/classroom/dunglish-testroom`.
   - Cấp quyền Camera & Micro.
   - Xác nhận hai thiết bị nhận diện nhau, hiển thị luồng hình ảnh/âm thanh và bảng trắng tương tác mượt mà.
