# DUNGlish (ETM) - Thiết Kế Cơ Sở Dữ Liệu (Database Schema)

Tài liệu này cung cấp sơ đồ quan hệ thực thể (ERD), từ điển dữ liệu chi tiết cho tất cả các bảng, các chỉ mục (indexes), quy tắc ràng buộc toàn vẹn và tối ưu hóa truy vấn cho cơ sở dữ liệu **etm_db** trên hệ quản trị **MySQL 8**.

---

## 1. Sơ Đồ Quan Hệ Thực Thể (Entity-Relationship Diagram)

```mermaid
erDiagram
    USERS ||--o{ CLASSROOMS : "teaches (as teacher)"
    USERS ||--o{ CLASS_ENROLLMENTS : "enrolls (as student)"
    CLASSROOMS ||--o{ CLASS_ENROLLMENTS : "has students"
    CLASSROOMS ||--o{ LESSONS : "contains"
    LESSONS ||--o{ LESSON_MATERIALS : "has materials"
    LESSONS ||--o{ LESSON_SCHEDULES : "scheduled in"
    LESSON_SCHEDULES ||--o{ ATTENDANCES : "records"
    USERS ||--o{ ATTENDANCES : "attended by"

    CLASSROOMS ||--o{ EXAMS : "assigned to"
    EXAMS ||--o{ QUESTIONS : "contains"
    QUESTIONS ||--o{ QUESTION_OPTIONS : "has options"
    QUESTIONS ||--o{ MATCHING_PAIRS : "has pairs"
    QUESTIONS ||--o{ ORDERING_ITEMS : "has items"

    EXAMS ||--o{ SUBMISSIONS : "submitted for"
    USERS ||--o{ SUBMISSIONS : "submitted by"
    SUBMISSIONS ||--o{ ANSWERS : "contains"
    QUESTIONS ||--o{ ANSWERS : "answers for"

    CLASSROOMS ||--o{ RECORDINGS : "recorded in"
    USERS ||--o{ RECORDINGS : "uploaded by"
    CLASSROOMS ||--o{ MEET_SESSIONS : "logged in"
    USERS ||--o{ MEET_SESSIONS : "conducted by"

    CLASSROOMS ||--o{ CHAT_MESSAGES : "chat room"
    USERS ||--o{ CHAT_MESSAGES : "sent by"
    USERS ||--o{ NOTIFICATIONS : "received by"
```

---

## 2. Từ Điển Dữ Liệu Chi Tiết (Data Dictionary)

### 2.1 Bảng `users` (Quản lý người dùng & phân quyền)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Diễn giải |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | `PK, AUTO_INCREMENT` | Định danh người dùng |
| `username` | `VARCHAR(50)` | `NOT NULL, UNIQUE` | Tên đăng nhập duy nhất |
| `password` | `VARCHAR(255)` | `NOT NULL` | Mật khẩu đã băm (BCrypt Hash) |
| `email` | `VARCHAR(100)` | `NOT NULL, UNIQUE` | Địa chỉ email người dùng |
| `full_name` | `VARCHAR(100)` | `NOT NULL` | Họ và tên đầy đủ |
| `phone_number` | `VARCHAR(20)` | `NULL` | Số điện thoại liên hệ |
| `avatar_url` | `VARCHAR(255)` | `NULL` | Đường dẫn ảnh đại diện |
| `role` | `VARCHAR(20)` | `NOT NULL` | Vai trò: `ADMIN`, `TEACHER`, `STUDENT` |
| `enabled` | `BOOLEAN` | `NOT NULL, DEFAULT TRUE` | Trạng thái hoạt động của tài khoản |
| `created_at` | `DATETIME` | `NOT NULL` | Thời điểm tạo tài khoản |
| `updated_at` | `DATETIME` | `NULL` | Thời điểm cập nhật lần cuối |

### 2.2 Bảng `classrooms` (Lớp học)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Diễn giải |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | `PK, AUTO_INCREMENT` | Định danh lớp học |
| `name` | `VARCHAR(100)` | `NOT NULL` | Tên lớp học (ví dụ: TOEIC 650+ Khóa 12) |
| `code` | `VARCHAR(20)` | `NOT NULL, UNIQUE` | Mã lớp học duy nhất (ví dụ: `TOEIC-K12`) |
| `description` | `TEXT` | `NULL` | Mô tả chi tiết nội dung và lộ trình |
| `teacher_id` | `BIGINT` | `FK -> users(id)` | Giáo viên phụ trách giảng dạy |
| `status` | `VARCHAR(20)` | `NOT NULL` | Trạng thái: `ACTIVE`, `UPCOMING`, `ARCHIVED` |
| `start_date` | `DATE` | `NULL` | Ngày bắt đầu khóa học |
| `end_date` | `DATE` | `NULL` | Ngày dự kiến kết thúc |
| `created_at` | `DATETIME` | `NOT NULL` | Thời điểm tạo lớp |

### 2.3 Bảng `class_enrollments` (Ghi danh học viên)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Diễn giải |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | `PK, AUTO_INCREMENT` | Khóa chính bản ghi ghi danh |
| `class_id` | `BIGINT` | `FK -> classrooms(id)` | Lớp học được ghi danh |
| `student_id` | `BIGINT` | `FK -> users(id)` | Học viên tham gia lớp |
| `status` | `VARCHAR(20)` | `NOT NULL` | Trạng thái: `ENROLLED`, `DROPPED`, `COMPLETED` |
| `enrolled_at` | `DATETIME` | `NOT NULL` | Thời điểm ghi danh vào lớp |

### 2.4 Bảng `lessons` & `lesson_materials` (Bài học & Tài liệu)
- **`lessons`:**
  - `id` (PK), `class_id` (FK), `title` (`VARCHAR(200)`), `description` (`TEXT`), `order_index` (`INT`), `status` (`DRAFT`, `PUBLISHED`).
- **`lesson_materials`:**
  - `id` (PK), `lesson_id` (FK), `title` (`VARCHAR(200)`), `file_url` (`VARCHAR(255)`), `file_type` (`PDF`, `DOCX`, `IMAGE`, `VIDEO`), `file_size` (`BIGINT`).

### 2.5 Bảng `lesson_schedules` & `attendances` (Lịch học & Điểm danh)
- **`lesson_schedules`:**
  - `id` (PK), `lesson_id` (FK), `class_id` (FK), `title` (`VARCHAR(200)`), `start_time` (`DATETIME`), `end_time` (`DATETIME`), `room_code` (`VARCHAR(50)`), `status` (`SCHEDULED`, `COMPLETED`, `CANCELLED`).
- **`attendances`:**
  - `id` (PK), `schedule_id` (FK), `student_id` (FK), `status` (`PRESENT`, `LATE`, `ABSENT`), `joined_at` (`DATETIME`), `note` (`VARCHAR(255)`).

### 2.6 Bảng `exams`, `questions`, `submissions` (Hệ thống khảo thí)
- **`exams`:**
  - `id` (PK), `class_id` (FK), `teacher_id` (FK), `title` (`VARCHAR(200)`), `description` (`TEXT`), `duration_minutes` (`INT`), `total_points` (`DOUBLE`), `pass_percentage` (`DOUBLE`), `status` (`DRAFT`, `PUBLISHED`, `ARCHIVED`), `deadline` (`DATETIME`).
- **`questions`:**
  - `id` (PK), `exam_id` (FK), `content` (`TEXT`), `question_type` (`MULTIPLE_CHOICE`, `FILL_BLANK`, `MATCHING`, `ORDERING`, `ESSAY`, `LISTENING`), `points` (`DOUBLE`), `audio_url` (`VARCHAR(255)`), `order_index` (`INT`), `explanation` (`TEXT`).
- **`question_options`:**
  - `id` (PK), `question_id` (FK), `content` (`TEXT`), `is_correct` (`BOOLEAN`), `order_index` (`INT`).
- **`matching_pairs`:**
  - `id` (PK), `question_id` (FK), `left_item` (`TEXT`), `right_item` (`TEXT`).
- **`ordering_items`:**
  - `id` (PK), `question_id` (FK), `content` (`TEXT`), `correct_position` (`INT`).
- **`submissions`:**
  - `id` (PK), `exam_id` (FK), `student_id` (FK), `start_time` (`DATETIME`), `submit_time` (`DATETIME`), `total_score` (`DOUBLE`), `status` (`IN_PROGRESS`, `SUBMITTED`, `GRADED`).
- **`answers`:**
  - `id` (PK), `submission_id` (FK), `question_id` (FK), `student_answer` (`LONGTEXT`), `is_correct` (`BOOLEAN`), `score` (`DOUBLE`), `teacher_comment` (`TEXT`).

### 2.7 Bảng `recordings` & `meet_sessions` (Lưu trữ bài giảng & Lịch sử Meet)
- **`recordings`:**
  - `id` (PK), `class_id` (FK, Nullable), `uploaded_by` (FK -> users), `title` (`VARCHAR(200)`), `file_url` (`VARCHAR(255)`), `file_size` (`BIGINT`), `duration_seconds` (`INT`), `status` (`READY`, `PROCESSING`, `ERROR`), `created_at` (`DATETIME`).
- **`meet_sessions`:**
  - `id` (PK), `room_id` (`VARCHAR(100)`), `host_id` (FK -> users), `class_id` (FK, Nullable), `title` (`VARCHAR(200)`), `start_time` (`DATETIME`), `end_time` (`DATETIME`), `duration_seconds` (`INT`), `participant_count` (`INT`), `summary_notes` (`TEXT`).

---

## 3. Chỉ Mục & Tối Ưu Hóa Truy Vấn (Indexes & Performance)

Nhằm đảm bảo tốc độ phản hồi API dưới 50ms ngay cả khi dữ liệu tăng cao:

1. **Chỉ mục tìm kiếm danh mục (Composite Indexes):**
   - `idx_class_teacher`: `(teacher_id, status)` trên bảng `classrooms`.
   - `idx_enrollment_student_class`: `(student_id, class_id)` trên `class_enrollments` để kiểm tra quyền truy cập lớp siêu tốc.
   - `idx_schedule_time`: `(start_time, end_time, class_id)` trên `lesson_schedules` phục vụ thuật toán phát hiện trùng lịch học.
2. **Chỉ mục kết quả thi:**
   - `idx_submission_exam_student`: `(exam_id, student_id)` trên `submissions` để tìm nhanh bài làm của từng học viên.
3. **Chỉ mục thời gian thực:**
   - `idx_chat_class_created`: `(class_id, created_at)` trên `chat_messages` để nạp lịch sử tin nhắn phân trang tức thì.
