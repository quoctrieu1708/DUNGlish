# DUNGlish Design System (v2.5) — Quy Chuẩn Thiết Kế Giao Diện & Trải Nghiệm Người Dùng

> **Phiên bản:** v2.5.0  
> **Dự án:** DUNGlish (EdTech & Interactive WebRTC Classroom Platform)  
> **Nguồn gốc khởi tạo:** Google Stitch AI Design System (`assets/1935968075406745920` / Project `12362914795631293859`)  
> **Cập nhật:** 2026-10-26  

---

## 1. Triết Lý & Định Vị Thương Hiệu (Brand Philosophy)

**DUNGlish** là nền tảng học tiếng Anh trực tuyến thế hệ mới, kết hợp phòng học họp trực tuyến độ trễ thấp WebRTC Mesh & TURNS TLS 443 Relay với hệ thống luyện thi tiếng Anh chuẩn quốc tế (IELTS Academic, TOEIC, Giao tiếp công sở).

### Giá trị cốt lõi trong thiết kế:
1. **Truyền cảm hứng & Tập trung cao độ (Inspiring & Focused):** Giao diện kích thích tinh thần tự học qua chuỗi ngày học (Streak 🔥), bảng vinh danh và tiến độ trực quan, đồng thời triệt tiêu xao nhãng khi làm bài thi hoặc họp trực tuyến.
2. **Sắc thái công nghệ & Chuyên nghiệp (Royal Tech & Professionalism):** Tông màu Tím Hoàng gia (*Royal Purple #7e22ce*) và Chàm (*Indigo #4f46e5*) đại diện cho tri thức, uy tín đào tạo và công nghệ thời gian thực.
3. **Thân thiện tuyệt đối với tiếng Việt (Native Vietnamese Readability):** Kết hợp hoàn hảo phông chữ hiện đại **Plus Jakarta Sans** cho tiêu đề và **Be Vietnam Pro** với dấu thanh tiếng Việt sắc sảo, không bị lỗi font hay vỡ dòng.

---

## 2. Bảng Màu Chuẩn Hóa (Color Tokens)

```
                 HỆ THỐNG MÀU CHỦ ĐẠO DUNGLISH
┌─────────────────────────────────────────────────────────────┐
│  PRIMARY: Royal Purple & Indigo Gradient                    │
│  [#7e22ce] ───────────────> [#4f46e5]                       │
│  Nút CTA, Active States, Viền phát sáng Diễn giả            │
├─────────────────────────────────────────────────────────────┤
│  SECONDARY: Amber & Gold                                    │
│  [#f59e0b] - Streak 🔥, Huy hiệu thưởng, Cờ xem lại bài thi │
├─────────────────────────────────────────────────────────────┤
│  TERTIARY / SUCCESS: Emerald Green                          │
│  [#10b981] - Đã nộp bài, Kết nối WebRTC tốt, Điểm đậu       │
├─────────────────────────────────────────────────────────────┤
│  DANGER / WARNING: Rose Red                                 │
│  [#ef4444] - Rời phòng, Báo cáo lỗi, 🔴 Ghi hình REC       │
└─────────────────────────────────────────────────────────────┘
```

### 2.1. Bảng mã màu chi tiết (Hex & CSS Tokens)

| Token Name | Hex Code | Tailwind Class | Ứng Dụng |
| :--- | :--- | :--- | :--- |
| `primary-50` | `#faf5ff` | `bg-primary-50` | Nền chip, hover nhẹ |
| `primary-100` | `#f3e8ff` | `bg-primary-100` | Khối highlight nhẹ |
| `primary-500` | `#a855f7` | `bg-primary-500` | Icon phụ, switch toggle |
| `primary-600` | `#9333ea` | `bg-primary-600` | Nút phụ, gradient stop |
| **`primary-700` (Core)** | **`#7e22ce`** | `bg-primary-700` | **Màu thương hiệu chính, CTA button** |
| `primary-800` | `#6b21a8` | `bg-primary-800` | Hover state nút chính |
| `primary-900` | `#581c87` | `bg-primary-900` | Header dark text |
| **`secondary-500`** | **`#f59e0b`** | `bg-amber-500` | **Streak lửa, Star rating, Cờ bài thi** |
| **`success-500`** | **`#10b981`** | `bg-emerald-500` | **Chấm WebRTC Online, Câu đã làm** |
| **`danger-500`** | **`#ef4444`** | `bg-rose-500` | **Nút Rời phòng, REC nhấp nháy** |

### 2.2. Màu Nền & Bề Mặt (Surfaces)
- **Light Theme (Chung):**
  - Background Canvas: `#f5f7f9` / `#f8fafc` (`bg-slate-50`)
  - Card & Container Lowest: `#ffffff` (`bg-white` với border `border-slate-200/60`)
  - Card Surface Low: `#f1f5f9` (`bg-slate-100`)
- **Dark Theme (Phòng học WebRTC OnlineClassroom):**
  - Dark Canvas: `#0b0f19` / `#0f172a` (`bg-slate-950`)
  - Video Frame Surface: `#1e293b` (`bg-slate-800`)
  - Floating Control Dock: `#0f172a/90` (`backdrop-blur-xl border border-slate-700/60`)

---

## 3. Hệ Thống Kiểu Chữ (Typography Scale)

DUNGlish sử dụng cặp font song hành tối ưu:
1. **Headline & Display Font:** `Plus Jakarta Sans` (Hình học hiện đại, sắc sảo).
2. **Body & UI Font:** `Be Vietnam Pro` (Chuẩn hóa ngữ âm tiếng Việt, tối ưu tương phản trên màn hình võng mạc).

```css
/* Typography Configuration */
--font-headline: 'Plus Jakarta Sans', sans-serif;
--font-body: 'Be Vietnam Pro', sans-serif;
```

| Cấp Bậc | Kích Thước | Line Height | Weight | Phù Hợp Cho |
| :--- | :--- | :--- | :--- | :--- |
| **Display 2XL** | `48px (3rem)` | `1.15` | ExtraBold (800) | Hero Banner, Trang bìa Meet 2.0 |
| **Headline XL** | `36px (2.25rem)` | `1.2` | Bold (700) | Tiêu đề chính trang Dashboard |
| **Headline LG** | `24px (1.5rem)` | `1.3` | Bold (700) | Tiêu đề thẻ Section, Thống kê |
| **Headline MD** | `18px (1.125rem)` | `1.4` | SemiBold (600) | Tên lớp học, Tên câu hỏi thi |
| **Body Base** | `14px (0.875rem)` | `1.5` | Regular (400) / Medium (500) | Đoạn văn, câu trả lời, mô tả |
| **Body SM** | `12px (0.75rem)` | `1.4` | Regular (400) / SemiBold (600) | Nhãn input, phụ đề, thời gian |
| **Caption XS** | `11px (0.6875rem)` | `1.3` | Medium (500) | Badge, chip trạng thái, watermark |

---

## 4. Hình Khối & Bo Góc (Shapes & Roundness)

DUNGlish áp dụng tiêu chuẩn bo góc mượt mà (Apple/Modern SaaS standard):

- **`ROUND_FOUR` (`rounded-md` - 6px):** Tag siêu nhỏ, icon badge phụ.
- **`ROUND_EIGHT` (`rounded-lg` - 8px):** Nút chức năng nhỏ, ô chọn ngôn ngữ, ô số câu hỏi.
- **`ROUND_TWELVE` (`rounded-xl` - 12px):** Ô input form, nút CTA chính, thẻ bài học con.
- **`ROUND_SIXTEEN` (`rounded-2xl` - 16px):** Thẻ Bento Card, Thẻ khóa học, Cửa sổ video WebRTC.
- **`ROUND_TWENTYFOUR` (`rounded-3xl` - 24px):** Thanh điều khiển nổi Bottom Dock, Modal xem lại video.
- **`ROUND_FULL` (`rounded-full` - 9999px):** Avatar người dùng, Chấm trạng thái kết nối, Chip vai trò.

---

## 5. Quy Chuẩn Các Thành Phần Giao Diện Cốt Lõi (Core Components)

### 5.1. Nút Bấm (Button System)
- **Primary Button:** Gradient từ `#7e22ce` sang `#4f46e5`, chữ trắng, bo góc 12px, bóng đổ tím `shadow-lg shadow-purple-600/25`, hover tăng độ sáng và nâng nhẹ.
- **Secondary / Outline Button:** Nền trong suốt hoặc slate-100, viền `border border-slate-300`, chữ slate-700, hover chuyển sang tím nhạt.
- **Danger Button:** Màu đỏ `#ef4444`, bo góc 12px-full, dành cho tác vụ rời phòng họp, hủy lớp hoặc xóa bài.
- **Quick Demo Chips:** Nút viên thuốc kích thước nhỏ cho phép click điền nhanh thông tin tài khoản mẫu (Học viên, Giáo viên, Quản trị viên).

### 5.2. Thẻ Thống Kê (Bento Metric Cards)
- Bo góc `rounded-2xl`, nền trắng, viền mờ `border-slate-100`, bóng đổ `shadow-sm hover:shadow-md`.
- Gồm: Icon tròn nổi bật góc trái, Con số KPI lớn (Font Display 24-28px Bold), Dòng mô tả tăng trưởng kèm huy hiệu % so với tháng trước.

### 5.3. Ô Hiển Thị Video Phòng Họp (WebRTC Participant Tile)
- Tỷ lệ khung hình `16:9` hoặc `4:3`.
- Active Speaker: Viền hào quang tím sáng (`ring-2 ring-purple-500 shadow-lg shadow-purple-500/20`).
- Dải thanh thông tin dưới chân: Tên người tham gia, biểu tượng micro (xanh khi nói, đỏ gạch chéo khi tắt), huy hiệu mạng (xanh 5 vạch, vàng khi chuyển tiếp Relay).
- Nút giơ tay ✋: Biểu tượng bàn tay màu vàng Amber nhấp nháy góc phải trên.

### 5.4. Hệ Thống 6 Dạng Câu Hỏi Thi Cử (6 Question Types)
1. **Trắc nghiệm (Multiple Choice):** Thẻ radio card tách biệt, có viền tương tác hover, đáp án đã chọn sáng màu tím nhạt kèm dấu check.
2. **Điền từ vào chỗ trống (Fill-in-the-Blank):** Input inline nằm trực tiếp trong dòng đoạn văn, viền gạch chân hoặc ô bo tròn 6px, tự động căn chỉnh độ rộng.
3. **Nối cặp tương ứng (Matching Pairs):** 2 cột thuật ngữ và định nghĩa, kết nối trực quan bằng dropdown ghép số hoặc thẻ tag màu đồng nhất.
4. **Sắp xếp thứ tự (Sentence Ordering):** Thẻ bài tập dạng danh sách có tay cầm kéo thả (drag handle) và số thứ tự tự động cập nhật [1], [2], [3], [4].
5. **Nghe hiểu Audio (Listening Comprehension):** Trình phát Audio player hiện đại hiển thị sóng âm waveform SVG, thanh trượt thời gian và huy hiệu giới hạn số lần nghe cho phép (`Đã nghe 1/2 lần`).
6. **Viết luận tự luận (Writing Essay Task 2):** Trình soạn thảo văn bản thanh lịch với bộ đếm từ trực tiếp `Số từ: 184 / Tối thiểu 250 từ` và chỉ báo tự động lưu nháp đám mây.

---

## 6. Danh Mục 8 Màn Hình Chuẩn Đã Tạo Trong Stitch

| ID Màn Hình | Tên Màn Hình & Tệp | Mục Đích Sử Dụng | File HTML Trong Dự Án |
| :--- | :--- | :--- | :--- |
| `5d2f1115` | **Login Portal** | Đăng nhập tài khoản, chuyển nhanh 3 vai trò demo, Google SSO | [`stitch-designs/screens/01_login_portal.html`](file:///d:/ProjectLearn/stitch-designs/screens/01_login_portal.html) |
| `5b17f4b3` | **Student Dashboard** | Bảng điều khiển học viên, Streak 15 ngày, khóa học, Meet schedule | [`stitch-designs/screens/02_student_dashboard.html`](file:///d:/ProjectLearn/stitch-designs/screens/02_student_dashboard.html) |
| `d761fa79` | **Meet Hub 2.0** | Trung tâm phòng họp WebRTC, tạo phòng nhanh, kho bản ghi 2 tầng | [`stitch-designs/screens/03_meet_hub.html`](file:///d:/ProjectLearn/stitch-designs/screens/03_meet_hub.html) |
| `8cdb22bb` | **Online Classroom** | Phòng học trực tuyến WebRTC, lưới camera, bảng trắng Canvas, chat | [`stitch-designs/screens/04_online_classroom.html`](file:///d:/ProjectLearn/stitch-designs/screens/04_online_classroom.html) |
| `361521c0` | **Take Exam Hall** | Phòng thi chống gian lận, 6 dạng bài tập, đồng hồ đếm ngược, palette | [`stitch-designs/screens/05_take_exam.html`](file:///d:/ProjectLearn/stitch-designs/screens/05_take_exam.html) |
| `fc816b45` | **Teacher Dashboard** | Bảng điều khiển giảng viên, quản lý 4 lớp, hàng chờ chấm 14 bài nộp | [`stitch-designs/screens/06_teacher_dashboard.html`](file:///d:/ProjectLearn/stitch-designs/screens/06_teacher_dashboard.html) |
| `4bc7c64b` | **Admin Portal** | Bảng quản trị hệ thống, 1,420 user, giám sát hạ tầng Render/TiDB | [`stitch-designs/screens/07_admin_dashboard.html`](file:///d:/ProjectLearn/stitch-designs/screens/07_admin_dashboard.html) |
| `1df1be04` | **Exam Creator** | Trình biên soạn đề thi 6 dạng bài tập tương tác, cấu hình điểm số | [`stitch-designs/screens/08_exam_creator.html`](file:///d:/ProjectLearn/stitch-designs/screens/08_exam_creator.html) |

---

## 7. Trình Xem Trực Quan Tổng Hợp (Interactive Design Gallery)

Tất cả các màn hình trên đã được đóng gói thành một trang Web Showcase tương tác tại:  
👉 **[`stitch-designs/index.html`](file:///d:/ProjectLearn/stitch-designs/index.html)**

Tính năng của Showcase Gallery:
- Chuyển đổi qua lại giữa 8 màn hình với thanh điều hướng trực quan.
- Chế độ xem đa thiết bị: **Desktop (100%)**, **Tablet (768px)**, **Mobile (390px)**.
- Nút mở tab riêng biệt cho từng màn hình để kiểm tra micro-interactions và hiệu ứng hover/click.
