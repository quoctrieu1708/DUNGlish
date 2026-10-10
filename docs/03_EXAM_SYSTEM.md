# DUNGlish (ETM) - Hệ Thống Khảo Thí & Đánh Giá Năng Lực

Tài liệu này mô tả chi tiết kiến trúc, vòng đời bài thi, thông số 6 dạng câu hỏi chuyên sâu, thuật toán chấm điểm tự động và cơ chế đảm bảo tính trung thực trong thi cử của hệ thống **DUNGlish (ETM)**.

---

## 1. Vòng Đời Bài Thi (Exam Lifecycle)

Mỗi bài kiểm tra trong hệ thống trải qua 3 trạng thái chính (quản lý bởi enum `ExamStatus`):

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Giáo viên tạo đề thi
    DRAFT --> PUBLISHED: Giáo viên bấm "Xuất bản bài thi"
    DRAFT --> ARCHIVED: Hủy đề thi
    PUBLISHED --> ARCHIVED: Hết hạn nộp bài / Đóng bài thi
    ARCHIVED --> [*]

    state PUBLISHED {
        [*] --> InProgress: Học viên bấm "Làm bài"
        InProgress --> Submitted: Học viên nộp bài / Tự động nộp
        Submitted --> Grading: Hệ thống tự chấm trắc nghiệm
        Grading --> Completed: Giáo viên chấm xong tự luận
    }
```

- **`DRAFT` (Bản nháp):** Giáo viên đang biên soạn nội dung, câu hỏi, điểm số và thời gian làm bài. Học viên chưa nhìn thấy bài thi này.
- **`PUBLISHED` (Đã xuất bản):** Bài thi mở cho học viên trong lớp tham gia làm bài. Đồng hồ đếm ngược được kích hoạt khi học viên bắt đầu.
- **`ARCHIVED` (Lưu trữ / Đóng đề):** Bài thi kết thúc thời hạn làm bài. Học viên không thể làm mới, chỉ có thể xem lại kết quả đã nộp.

---

## 2. Chi Tiết 6 Dạng Câu Hỏi Chuyên Sâu (Question Types)

DUNGlish được thiết kế đặc thù cho việc giảng dạy và luyện thi tiếng Anh chuẩn quốc tế (TOEIC, IELTS, TOEFL, THPT Quốc Gia), hỗ trợ **6 dạng câu hỏi đa dạng**:

| STT | Dạng câu hỏi | Enum | Tự động chấm | Mô tả & Cách thức hoạt động |
| :-: | :--- | :--- | :-: | :--- |
| **1** | **Trắc nghiệm** | `MULTIPLE_CHOICE` | **100% Có** | Chọn 1 hoặc nhiều đáp án đúng trong danh sách các lựa chọn (A, B, C, D). |
| **2** | **Điền vào chỗ trống** | `FILL_BLANK` | **100% Có** | Học viên điền từ hoặc cụm từ còn thiếu vào đoạn văn. Hệ thống chuẩn hóa chuỗi và hỗ trợ nhiều đáp án tương đương. |
| **3** | **Ghép nối cặp từ / ý** | `MATCHING` | **100% Có** | Nối vế trái (từ vựng/khái niệm) với vế phải (định nghĩa/hình ảnh/nghĩa tiếng Việt tương ứng). |
| **4** | **Sắp xếp thứ tự** | `ORDERING` | **100% Có** | Kéo thả hoặc chọn thứ tự đúng của các từ/câu để tạo thành một câu hoặc đoạn văn hoàn chỉnh. |
| **5** | **Tự luận** | `ESSAY` | **Thủ công** | Viết đoạn văn, bài luận (Writing Task 1/2) hoặc giải thích ngữ pháp. Giáo viên chấm điểm và để lại lời nhận xét chi tiết. |
| **6** | **Nghe hiểu (Listening)** | `LISTENING` | **100% Có** | Tích hợp trình phát âm thanh (Audio Player) với tệp nghe MP3/WAV kèm câu hỏi trắc nghiệm hoặc điền từ liên quan. |

---

## 3. Cấu Trúc Dữ Liệu & Thuật Toán Chấm Điểm Tự Động

### 3.1 Dạng 1: Trắc Nghiệm (`MULTIPLE_CHOICE`)
- **Cấu trúc dữ liệu:** Danh sách các `QuestionOption`. Mỗi option có thuộc tính `isCorrect: boolean`.
- **Thuật toán chấm:**
  - Nếu câu hỏi chỉ có 1 đáp án đúng: So sánh mã `optionId` của học viên chọn với đáp án đúng. Trùng khớp $\rightarrow$ đạt tối đa số điểm câu đó.
  - Nếu câu hỏi nhiều đáp án đúng:
    $$\text{Score} = \text{MaxScore} \times \frac{\text{Số lựa chọn đúng đã chọn} - \text{Số lựa chọn sai đã chọn}}{\text{Tổng số đáp án đúng của câu}}$$
    *(Điểm số không nhỏ hơn 0).*

### 3.2 Dạng 2: Điền Vào Chỗ Trống (`FILL_BLANK`)
- **Chuẩn hóa chuỗi (Normalization):** Để tránh việc học viên mất điểm oan vì khoảng trắng thừa hoặc chữ hoa/chữ thường:
  ```java
  public boolean checkFillBlank(String studentAnswer, String correctAnswer) {
      if (studentAnswer == null || correctAnswer == null) return false;
      String cleanStudent = studentAnswer.trim().toLowerCase().replaceAll("\\s+", " ");
      String cleanCorrect = correctAnswer.trim().toLowerCase().replaceAll("\\s+", " ");
      
      // Hỗ trợ nhiều đáp án phân tách bằng dấu gạch đứng (|), ví dụ: "color|colour"
      String[] validAnswers = cleanCorrect.split("\\|");
      for (String valid : validAnswers) {
          if (cleanStudent.equals(valid.trim())) {
              return true;
          }
      }
      return false;
  }
  ```

### 3.3 Dạng 3: Ghép Nối Cặp Từ / Ý (`MATCHING`)
- **Cấu trúc:** Mỗi câu hỏi có danh sách `MatchingPair` với `leftItem` và `rightItem`.
- **Thuật toán:**
  - Học viên gửi về một map cặp `{ leftItemId: rightItemId }`.
  - Tỷ lệ điểm tính theo số lượng cặp nối đúng:
    $$\text{Score} = \text{MaxScore} \times \frac{\text{Số cặp ghép nối chính xác}}{\text{Tổng số cặp ghép}}$$

### 3.4 Dạng 4: Sắp Xếp Thứ Tự (`ORDERING`)
- **Cấu trúc:** Danh sách `OrderingItem` với `correctPosition: int` (từ 1 đến N).
- **Thuật toán:**
  - So sánh vị trí học viên đã sắp xếp với `correctPosition`.
  - Tính điểm theo mức độ chính xác của toàn bộ chuỗi hoặc tỷ lệ các phần tử đặt đúng vị trí tuyệt đối.

### 3.5 Dạng 5: Tự Luận (`ESSAY`)
- **Quy trình:**
  - Khi học viên nộp bài, câu hỏi tự luận nhận điểm tạm tính là `0` và bài thi được gắn trạng thái `SUBMITTED` (chờ giáo viên chấm).
  - Giáo viên truy cập trang **Chấm bài thi** (`/teacher/exams/:examId/grading`), đọc nội dung bài làm của học viên, nhập điểm số và viết nhận xét chi tiết.
  - Khi giáo viên chấm xong tất cả câu tự luận, trạng thái chuyển sang `GRADED` và hệ thống tự động gửi thông báo điểm số về cho học viên.

### 3.6 Dạng 6: Nghe Hiểu (`LISTENING`)
- **Cấu trúc:** Câu hỏi gắn liền với một tệp âm thanh được lưu trữ trên server (`audioUrl`).
- **Giới hạn số lần nghe:** Giáo viên có thể tùy chọn giới hạn số lần nghe (ví dụ: tối đa 2 lần hoặc 3 lần) nhằm mô phỏng bài thi thực tế.

---

## 4. Cơ Chế Chống Gian Lận & Đảm Bảo Tính Trung Thực

1. **Đồng Hồ Đếm Ngược Phía Máy Chủ (Server-Synced Timer):**
   - Thời gian làm bài được tính dựa trên thời điểm bắt đầu (`startTime`) lưu trong cơ sở dữ liệu chứ không phụ thuộc vào đồng hồ của thiết bị học viên.
   - Khi hết giờ làm bài, máy chủ tự động khóa quyền nộp bài và thu bài tự động.
2. **Tự Động Lưu Bài Làm (Auto-Save Draft):**
   - Hook `useExamTimer` tự động lưu câu trả lời của học viên vào `localStorage` mỗi 15 giây.
   - Nếu xảy ra sự cố mất điện, rớt mạng hoặc vô tình đóng trình duyệt, học viên chỉ cần mở lại trang là toàn bộ câu trả lời trước đó được khôi phục nguyên vẹn.
3. **Tự Động Nộp Bài Khi Hết Giờ (Auto-Submit):**
   - Khi đồng hồ đếm ngược về `00:00`, giao diện vô hiệu hóa mọi thao tác chỉnh sửa và tự động kích hoạt hàm nộp bài lên máy chủ, ngăn chặn việc học viên câu giờ sau khi hết thời gian thi.
4. **Cảnh Báo Chuyển Tab (Tab Switch Detection):**
   - Bắt sự kiện `visibilitychange` của trình duyệt. Nếu học viên chuyển sang tab khác để tra cứu tài liệu, hệ thống hiển thị cảnh báo vi phạm quy chế thi và ghi nhận số lần chuyển tab vào bản ghi bài nộp của học viên.
