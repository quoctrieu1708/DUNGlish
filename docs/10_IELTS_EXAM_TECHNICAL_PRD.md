# TÀI LIỆU ĐẶC TẢ KỸ THUẬT & KIẾN TRÚC HỆ THỐNG (TECHNICAL PRD)
## Hệ Thống Khảo Thí & Luyện Thi IELTS Đa Kỹ Năng (Listening · Reading · Writing)
**Phiên bản:** 2.0 (Computer-Delivered IELTS Standard — IDP / British Council / Cambridge Format)  
**Vai trò biên soạn:** Principal Product Manager & Full-stack System Architect (EdTech)  
**Dự án áp dụng:** DUNGlish Learning & Assessment Platform

---

## MỤC LỤC
1. [Tổng Quan Kiến Trúc Đa Kỹ Năng (Listening · Reading · Writing)](#1-tổng-quan-kiến-trúc-đa-kỹ-năng-listening--reading--writing)
2. [Thiết Kế Chi Tiết Phân Hệ Teacher Portal (Visual CMS)](#2-thiết-kế-chi-tiết-phân-hệ-teacher-portal-visual-cms)
3. [Thiết Kế Chi Tiết Phân Hệ Student Portal (Exam & Practice Engine)](#3-thiết-kế-chi-tiết-phân-hệ-student-portal-exam--practice-engine)
4. [Deliverable 1: Database Schema (PostgreSQL + Prisma ORM)](#4-deliverable-1-database-schema-postgresql--prisma-orm)
5. [Deliverable 2: Data Model JSON Chuẩn (Full 4-Section IELTS Exam Payload)](#5-deliverable-2-data-model-json-chuẩn-full-4-section-ielts-exam-payload)
6. [Deliverable 3: Frontend Audio Sequencer Hook (`useAudioSequencer.ts`)](#6-deliverable-3-frontend-audio-sequencer-hook-useaudiosequencerts)
7. [Deliverable 4: Backend Grading Service (`ieltsGradingService.ts`)](#7-deliverable-4-backend-grading-service-ieltsgradingservicets)

---

## 1. Tổng Quan Kiến Trúc Đa Kỹ Năng (Listening · Reading · Writing)

### 1.1. Phân Nhóm Bài Thi (`ExamCategory` / `SkillType`)
Hệ thống tổ chức bài thi (`Exam`) thành **3 nhóm kỹ năng cốt lõi** (hoặc tổ hợp Full Mock Test 3 kỹ năng liên tiếp), dùng chung kiến trúc phân cấp **3 tầng (`Exam` → `ExamSection` → `QuestionGroup` → `Question`)**:

| Nhóm Kỹ Năng (`SkillType`) | Cấu trúc `ExamSection` chuẩn | Thời lượng chuẩn (Exam Mode) | Đặc tả kỹ thuật cốt lõi |
| :--- | :--- | :--- | :--- |
| **1. LISTENING** | **4 Sections** (`Section 1..4`), mỗi Section **10 câu** (`Q1–Q40`). | ~30 phút nghe (tự động phát nối tiếp + 30s nghỉ giữa mỗi Section) + **2 phút Review** cuối bài. | **Tách biệt 4 file audio độc lập** (`.mp3`/`.m4a`). Audio Sequencer khóa tua ở chế độ thi thật, tự động chuyển Section, gắn `clue_timestamp` trên Audioscript. |
| **2. READING** | **3 Passages** (`Passage 1..3`), tổng **40 câu** (`Q1–13`, `Q14–26`, `Q27–40`). | **60 phút** đếm ngược toàn bài (không có giờ nghỉ chuyển bài). | Giao diện **Split-Pane 50/50** (bên trái: bài đọc có công cụ Highlight/Note; bên phải: các cụm câu hỏi T/F/NG, Matching Headings, Gap-fill). |
| **3. WRITING** | **2 Tasks** (`Task 1`: ≥150 từ, hệ số 1; `Task 2`: ≥250 từ, hệ số 2). | **60 phút** đếm ngược toàn bài (gợi ý 20p Task 1 + 40p Task 2). | Giao diện **Split-Pane** (bên trái: đề bài + biểu đồ/bảng biểu; bên phải: trình soạn thảo đếm từ thời gian thực, chống copy-paste, chấm điểm theo 4 tiêu chí IELTS). |

---

### 1.2. Sơ Đồ Luồng Kiến Trúc (System Architecture Diagram)

```mermaid
flowchart TB
    subgraph TeacherPortal["TEACHER PORTAL (Visual CMS)"]
        T_Tabs["4 Section Tabs (Listening) / 3 Passages (Reading) / 2 Tasks (Writing)"]
        T_Audio["Section Audio Uploader + Mini Waveform Player"]
        T_Builders["Question Group Builders\n(Gap-fill [Q#] · MCQ · Map Pinning · Matching · TFNG)"]
        T_Clue["Interactive Transcript Clue Pinner\n(Highlight Text -> Bind Q# + Current Audio Timestamp)"]
    end

    subgraph Backend["BACKEND ENGINE (API & Storage)"]
        DB[("PostgreSQL Database\n(Exams · Sections · Groups · Questions · Clues)")]
        CDN[("Object Storage / CDN\nSection Audio (.mp3/.m4a) & Map Images")]
        Grading["IELTS Scoring Engine\n(Sanitizer · UK/US Dict · Optional Word Parser · Word Limit Validator · Band Converter)"]
    end

    subgraph StudentPortal["STUDENT PORTAL (Computer-Delivered IELTS UI)"]
        Seq["useAudioSequencer Hook\n(Exam Mode: Locked + 30s Break + 2m Review | Practice Mode: Unlocked)"]
        Nav["Bottom 40-Question Palette\n(Answered · Current · Flagged for Review)"]
        Report["Result Analytics & Interactive Audioscript\n(Click Clue [Q#] -> Seek Section Audio to Timestamp)"]
    end

    T_Tabs --> T_Audio & T_Builders & T_Clue
    T_Audio --> CDN
    T_Builders & T_Clue --> DB
    CDN --> Seq
    DB --> Seq & Nav
    Nav --> Grading
    Grading --> Report
```

---

## 2. Thiết Kế Chi Tiết Phân Hệ Teacher Portal (Visual CMS)

### 2.1. Thanh Điều Hướng Section theo Kỹ Năng
- **Listening:** 4 Tabs cố định: `[Section 1 (Q1–10)]` | `[Section 2 (Q11–20)]` | `[Section 3 (Q21–30)]` | `[Section 4 (Q31–40)]`.
- **Reading:** 3 Tabs: `[Passage 1 (Q1–13)]` | `[Passage 2 (Q14–26)]` | `[Passage 3 (Q27–40)]`.
- **Writing:** 2 Tabs: `[Task 1 (Chart/Graph/Letter - 150w)]` | `[Task 2 (Essay - 250w)]`.

### 2.2. Quản Lý Audio & Transcript Độc Lập Từng Section (Listening)
1. **Uploader & Mini Player:** Mỗi Section có vùng kéo-thả `.mp3` / `.m4a` riêng biệt. Ngay khi tải lên, hệ thống tự động đọc metadata `durationSeconds` qua HTML5 `AudioContext` và lưu vào `ExamSection.audioDurationSec`.
2. **Interactive Clue Pinning (Gắn manh mối Transcript):**
   - Giáo viên dán hoặc nhập nội dung Audioscript của Section vào trình soạn thảo.
   - Khi bôi đen một đoạn văn bản (selection range `startOffset..endOffset`), thanh công cụ nổi (Floating Toolbar) xuất hiện:
     - Dropdown chọn câu hỏi thuộc Section hiện tại (ví dụ: `Q1` → `Q10`).
     - Nút **"Lấy Timestamp hiện tại của Mini Player"** (`audioRef.current.currentTime`) hoặc nhập tay giây `mm:ss`.
   - Khi lưu, đoạn văn bản được bọc thẻ `<mark data-question-number="4" data-timestamp="68.5">` và lưu bản ghi `TranscriptClue` tương ứng.

### 2.3. Trình Dựng Cụm Câu Hỏi (Question Group Builders)
1. **Form / Note / Table / Summary Completion (`GAP_FILL_TEMPLATE`):**
   - Trình soạn thảo Rich-text & Table hỗ trợ nút **"+ Chèn ô trống [Q#]"**.
   - Mỗi ô trống được lưu dưới dạng placeholder token `{{Q_4}}` trong HTML/Markdown.
   - Nhấp vào badge `[Q4]` mở Popover cấu hình:
     - `wordLimitRule`: `ONE_WORD_ONLY` | `ONE_WORD_AND_OR_A_NUMBER` | `NO_MORE_THAN_TWO_WORDS` | `NO_MORE_THAN_TWO_WORDS_AND_OR_A_NUMBER` | `NO_MORE_THAN_THREE_WORDS`.
     - `maxWords`: `1 | 2 | 3`, `allowNumber`: `boolean`.
     - `acceptedAnswers`: Mảng chuỗi hỗ trợ cú pháp ngoặc đơn tùy chọn, ví dụ: `["(the) bank", "(a) local bank"]`.
2. **Multiple Choice (`MCQ_SINGLE` & `MCQ_MULTIPLE`):**
   - `MCQ_SINGLE`: 1 câu hỏi (`questionNumber: 11`), chọn 1 đáp án trong `A, B, C`.
   - `MCQ_MULTIPLE`: Cụm câu hỏi gộp (ví dụ `Questions 19–20: Choose TWO letters, A–E`). Hệ thống tự động cấp phát 2 số thứ tự câu hỏi (`19` và `20`) để mỗi ý đúng được tính **1 điểm thô (1 raw point)** trên tổng 40 câu.
3. **Map / Plan / Diagram Labelling (`MAP_LABELLING`):**
   - Giáo viên tải ảnh sơ đồ (`mapImageUrl`).
   - Click trực tiếp lên ảnh để thả ghim tọa độ phần trăm `(xPercent, yPercent)` (đảm bảo responsive tuyệt đối trên mọi kích thước màn hình) với nhãn `A, B, C, D, E, F, G, H`.
   - Danh sách câu hỏi bên dưới (`Q15: Library`, `Q16: Cafe`...) chỉ cần chọn nhãn đúng (`C`, `F`...).
4. **Matching (`MATCHING`):**
   - Khai báo `sharedOptions` (Bảng lựa chọn dùng chung `A–G`) và danh sách các mục câu hỏi cần ghép nối.

---

## 3. Thiết Kế Chi Tiết Phân Hệ Student Portal (Exam & Practice Engine)

### 3.1. Máy Trạng Thái Audio Sequencer (`useAudioSequencer`)
Trong **Exam Mode (Chế độ Thi thật)**, tiến trình phát âm thanh tuân thủ máy trạng thái hữu hạn (Finite State Machine):

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> PLAYING_SECTION: startExam() -> Phát Section 1
    PLAYING_SECTION --> SECTION_BREAK: Audio 'ended' (Section 1, 2, 3)
    SECTION_BREAK --> PLAYING_SECTION: Hết 30s nghỉ -> Tự động chuyển & phát Section kế tiếp
    PLAYING_SECTION --> FINAL_REVIEW: Audio 'ended' (Section 4)
    FINAL_REVIEW --> AUTO_SUBMITTING: Hết 120s kiểm tra bài (Review Time)
    AUTO_SUBMITTING --> COMPLETED: Gửi bài & chấm điểm tự động
```

- **Quy tắc chống tua & phát 1 lần duy nhất (`Single-Play Lock`):**
  - Trong `EXAM` mode, các hàm `pause()`, `seek()`, `changePlaybackRate()` đều bị vô hiệu hóa ở tầng Hook.
  - Khi `Section k` kết thúc, `sectionOrder = k` được đánh dấu vào tập `completedAudioSections`. Học viên có thể bấm sang tab `Section k` để **xem lại hoặc sửa đáp án chữ**, nhưng trình phát âm thanh vẫn tiếp tục phát `Section` hiện hành của phòng thi, tuyệt đối không phát lại audio cũ.

---

## 4. Deliverable 1: Database Schema (PostgreSQL + Prisma ORM)

Dưới đây là toàn bộ cấu trúc cơ sở dữ liệu PostgreSQL (Prisma Schema) hỗ trợ trọn vẹn 3 kỹ năng **Listening, Reading, Writing**, tách biệt audio theo từng Section, hỗ trợ cụm câu hỏi (Question Groups), ghim tọa độ bản đồ, gắn clue transcript và lưu vết chấm điểm chi tiết:

```prisma
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// ============================================================================
// 1. ENUMS (Định nghĩa phân nhóm kỹ năng, chế độ thi, loại câu hỏi & giới hạn từ)
// ============================================================================

enum ExamSkillType {
  LISTENING
  READING
  WRITING
  FULL_MOCK // Tổ hợp cả 3 kỹ năng Listening + Reading + Writing
}

enum ReadingModuleType {
  ACADEMIC
  GENERAL_TRAINING
}

enum ExamDeliveryMode {
  EXAM     // Thi thật: Khóa tua audio, tự chuyển section sau 30s, hết bài có 2p review rồi auto-submit
  PRACTICE // Luyện tập: Mở khóa play/pause/seek, chỉnh tốc độ 0.8x-1.25x, chọn làm từng section
}

enum QuestionGroupType {
  FORM_NOTE_TABLE_COMPLETION // Điền từ vào biểu mẫu, ghi chú, bảng biểu, tóm tắt
  SENTENCE_COMPLETION        // Hoàn thành câu ngắn
  SHORT_ANSWER               // Trả lời ngắn
  MCQ_SINGLE                 // Trắc nghiệm chọn 1 đáp án (A, B, C)
  MCQ_MULTIPLE               // Trắc nghiệm chọn nhiều đáp án (Choose TWO/THREE letters A-E)
  MAP_PLAN_LABELLING         // Nhãn bản đồ / sơ đồ có tọa độ pin trên ảnh
  MATCHING                   // Nối thông tin với bảng Options Box dùng chung
  TRUE_FALSE_NOT_GIVEN       // Reading: True / False / Not Given
  YES_NO_NOT_GIVEN           // Reading: Yes / No / Not Given
  MATCHING_HEADINGS          // Reading: Nối tiêu đề đoạn văn
  WRITING_PROMPT             // Writing: Đề bài Task 1 (150 từ) / Task 2 (250 từ)
}

enum WordLimitRule {
  NONE
  ONE_WORD_ONLY
  ONE_WORD_AND_OR_A_NUMBER
  NO_MORE_THAN_TWO_WORDS
  NO_MORE_THAN_TWO_WORDS_AND_OR_A_NUMBER
  NO_MORE_THAN_THREE_WORDS
  NO_MORE_THAN_THREE_WORDS_AND_OR_A_NUMBER
}

enum SubmissionStatus {
  IN_PROGRESS
  SUBMITTED
  GRADED
}

// ============================================================================
// 2. CORE EXAM & SECTION ENTITIES (Cấu trúc Đề thi -> Section -> Cụm câu hỏi)
// ============================================================================

model Exam {
  id                String            @id @default(uuid())
  code              String            @unique // VD: "CAM18-TEST1-L"
  title             String            // VD: "Cambridge IELTS 18 - Test 1 - Listening"
  description       String?
  skillType         ExamSkillType     @default(LISTENING)
  readingModule     ReadingModuleType @default(ACADEMIC)
  totalQuestions    Int               @default(40) // Listening/Reading: 40, Writing: 2
  durationMinutes   Int               @default(30) // Listening: ~32p, Reading: 60p, Writing: 60p
  breakDurationSec  Int               @default(30) // 30s nghỉ giữa mỗi Section Listening
  reviewDurationSec Int               @default(120) // 120s kiểm tra đáp án cuối bài Listening
  isPublished       Boolean           @default(false)
  createdById       String
  createdAt         DateTime          @default(now())
  updatedAt         DateTime          @updatedAt

  sections          ExamSection[]
  submissions       ExamSubmission[]

  @@index([skillType, isPublished])
}

model ExamSection {
  id               String          @id @default(uuid())
  examId           String
  exam             Exam            @relation(fields: [examId], references: [id], onDelete: Cascade)
  skillType        ExamSkillType   @default(LISTENING)
  sectionOrder     Int             // Listening: 1..4 | Reading: 1..3 | Writing: 1..2
  title            String          // VD: "Section 1: Questions 1–10"
  questionRangeMin Int             // VD: 1, 11, 21, 31
  questionRangeMax Int             // VD: 10, 20, 30, 40

  // --- Dành riêng cho LISTENING (Mỗi Section 1 file audio độc lập) ---
  audioUrl         String?         // URL file .mp3 / .m4a độc lập của Section này
  audioDurationSec Int?            // Thời lượng giây của file audio Section
  audioTranscript  String?         @db.Text // HTML/Markdown transcript của riêng Section này

  // --- Dành riêng cho READING / WRITING ---
  readingPassage   String?         @db.Text // Nội dung bài đọc (Reading) hoặc đề bài (Writing)
  writingTaskType  Int?            // 1 = Task 1 (>=150w, hệ số 1), 2 = Task 2 (>=250w, hệ số 2)
  minWordsRequired Int?            // 150 hoặc 250
  chartImageUrl    String?         // Ảnh biểu đồ cho Writing Task 1

  questionGroups   QuestionGroup[]
  transcriptClues  TranscriptClue[]

  @@unique([examId, sectionOrder])
  @@index([examId])
}

model QuestionGroup {
  id                String            @id @default(uuid())
  sectionId         String
  section           ExamSection       @relation(fields: [sectionId], references: [id], onDelete: Cascade)
  groupOrder        Int               // Thứ tự cụm câu hỏi trong Section
  groupType         QuestionGroupType
  title             String            // VD: "Questions 1–5"
  instructionText   String            @db.Text // VD: "Complete the notes below. Write ONE WORD AND/OR A NUMBER..."
  questionRangeMin  Int               // VD: 1
  questionRangeMax  Int               // VD: 5

  // Ràng buộc số từ áp dụng chung cho cụm Gap-fill
  wordLimitRule     WordLimitRule     @default(NONE)
  maxWords          Int?              // 1, 2, hoặc 3
  allowNumber       Boolean           @default(true)

  // Dữ liệu cấu trúc cho từng dạng bài đặc thù:
  // - Form/Note/Table Completion: HTML/Markdown chứa token {{Q_1}}, {{Q_2}}...
  templateHtml      String?           @db.Text
  // - Map/Plan Labelling: Ảnh bản đồ + danh sách tọa độ ghim [{ label: "A", xPercent: 34.5, yPercent: 62.1 }]
  mapImageUrl       String?
  mapPinsJson       Json?             // Array<{ label: string, xPercent: number, yPercent: number }>
  // - Matching / Multi-MCQ: Hộp lựa chọn dùng chung [{ key: "A", text: "..." }]
  sharedOptionsJson Json?

  questions         Question[]

  @@index([sectionId, groupOrder])
}

model Question {
  id                  String           @id @default(uuid())
  groupId             String
  group               QuestionGroup    @relation(fields: [groupId], references: [id], onDelete: Cascade)
  questionNumber      Int              // Số thứ tự câu hỏi chuẩn từ 1 đến 40
  promptText          String?          @db.Text // Nội dung câu hỏi (hoặc nhãn mục cần nối)
  points              Float            @default(1.0)

  // Lựa chọn cho câu MCQ đơn hoặc đa lựa chọn: [{ key: "A", text: "..." }]
  optionsJson         Json?

  // Mảng các đáp án chấp nhận (hỗ trợ cú pháp "(the) bank", từ đồng nghĩa, số/chữ):
  // VD: ["(the) bank", "bank"] hoặc với MCQ: ["B"] hoặc với Map: ["F"]
  acceptedAnswersJson Json             // Array<string>

  // Nếu thuộc cụm MCQ_MULTIPLE (VD: Q19-20 Choose TWO letters A-E):
  // multiSelectGroupKey = "Q19_20", multiSelectIndex = 0 (cho Q19) và 1 (cho Q20)
  multiSelectGroupKey String?
  explanation         String?          @db.Text

  clues               TranscriptClue[]
  submissionAnswers   SubmissionAnswer[]

  @@index([groupId, questionNumber])
}

// ============================================================================
// 3. INTERACTIVE TRANSCRIPT CLUE PINNING (Liên kết câu hỏi với Timestamp Audio)
// ============================================================================

model TranscriptClue {
  id               String      @id @default(uuid())
  sectionId        String
  section          ExamSection @relation(fields: [sectionId], references: [id], onDelete: Cascade)
  questionId       String
  question         Question    @relation(fields: [questionId], references: [id], onDelete: Cascade)
  questionNumber   Int         // 1..40 để hiển thị badge [Q#] nhanh
  clueText         String      @db.Text // Đoạn văn bản manh mối được bôi đen trong transcript
  timestampSec     Float       // Giây bắt đầu trong file audio của Section đó (VD: 42.5)
  endTimestampSec  Float?      // Giây kết thúc (tùy chọn)
  charStartOffset  Int?        // Vị trí ký tự bắt đầu trong transcript
  charEndOffset    Int?        // Vị trí ký tự kết thúc trong transcript

  @@index([sectionId, questionNumber])
}

// ============================================================================
// 4. STUDENT SUBMISSION & SCORING REPORT (Lưu bài làm, cờ xem lại & kết quả)
// ============================================================================

model ExamSubmission {
  id                 String           @id @default(uuid())
  examId             String
  exam               Exam             @relation(fields: [examId], references: [id], onDelete: Cascade)
  studentId          String
  mode               ExamDeliveryMode @default(EXAM)
  status             SubmissionStatus @default(IN_PROGRESS)
  selectedSections   Int[]            // VD: [1, 2, 3, 4] khi thi thật, hoặc [2] khi luyện tập Section 2

  startedAt          DateTime         @default(now())
  submittedAt        DateTime?
  timeSpentSeconds   Int              @default(0)

  // Kết quả chấm điểm tổng hợp
  rawScore           Int              @default(0)   // 0..40
  maxRawScore        Int              @default(40)
  bandScore          Float            @default(0.0) // 1.0..9.0 (bước nhảy 0.5)
  sectionBreakdown   Json?            // Điểm chi tiết theo từng Section
  typeBreakdown      Json?            // Điểm chi tiết theo từng QuestionGroupType
  writingFeedbackJson Json?           // Chấm điểm 4 tiêu chí Writing: TA/TR, CC, LR, GRA

  answers            SubmissionAnswer[]

  @@index([examId, studentId])
}

model SubmissionAnswer {
  id                String         @id @default(uuid())
  submissionId      String
  submission        ExamSubmission @relation(fields: [submissionId], references: [id], onDelete: Cascade)
  questionId        String
  question          Question       @relation(fields: [questionId], references: [id], onDelete: Cascade)
  questionNumber    Int            // 1..40

  studentAnswer     String         @default("") // Chuỗi học viên nhập hoặc đáp án chọn
  normalizedAnswer  String?        // Chuỗi sau khi chuẩn hóa bởi Scoring Engine
  isFlagged         Boolean        @default(false) // Học viên gắn cờ xem lại (Flag for review)
  isCorrect         Boolean        @default(false)
  failureReason     String?        // "WORD_LIMIT_EXCEEDED" | "INVALID_NUMBER" | "MISMATCH" | null
  awardedPoints     Float          @default(0.0)

  @@unique([submissionId, questionId])
  @@index([submissionId, questionNumber])
}
```

---

## 5. Deliverable 2: Data Model JSON Chuẩn (Full 4-Section IELTS Exam Payload)

Dưới đây là cấu trúc JSON chuẩn của một đề thi **IELTS Listening 4 Sections (Q1–Q40)** đầy đủ 4 file audio độc lập, các dạng câu hỏi (`FORM_NOTE_TABLE_COMPLETION`, `MAP_PLAN_LABELLING`, `MCQ_SINGLE`, `MCQ_MULTIPLE`, `MATCHING`), và hệ thống `transcriptClues` gắn trực tiếp vào timestamp của từng file audio:

```json
{
  "id": "exam-cam18-test1-listening",
  "code": "CAM18-T1-L",
  "title": "Cambridge IELTS 18 · Academic Test 1 · Listening",
  "skillType": "LISTENING",
  "totalQuestions": 40,
  "durationMinutes": 32,
  "breakDurationSec": 30,
  "reviewDurationSec": 120,
  "sections": [
    {
      "id": "sec-1",
      "sectionOrder": 1,
      "title": "Section 1 · Questions 1–10",
      "questionRangeMin": 1,
      "questionRangeMax": 10,
      "audioUrl": "https://cdn.dunglish.edu.vn/audio/cam18-t1/section-1.mp3",
      "audioDurationSec": 412,
      "audioTranscript": "<p><strong>Interviewer:</strong> Excuse me, I'm conducting a survey on transport in the city. Do you mind if I ask you a few questions?</p><p><strong>Sadie:</strong> No, that's fine.</p><p><strong>Interviewer:</strong> First, can I have your name and postcode?</p><p><strong>Sadie:</strong> It's Sadie Jones, and my postcode is <mark data-q='1' data-ts='38.5'>DW30 7YZ</mark>.</p><p><strong>Interviewer:</strong> Great. And how did you travel into the city centre today?</p><p><strong>Sadie:</strong> I came by bus today, on the <mark data-q='2' data-ts='74.2'>24th of April</mark>. I moved here from <mark data-q='3' data-ts='110.8'>Canada</mark> last month, and I live near the <mark data-q='4' data-ts='148.0'>bank</mark>, so I pay about <mark data-q='5' data-ts='185.4'>20%</mark> less with a monthly pass...</p>",
      "questionGroups": [
        {
          "id": "grp-s1-1",
          "groupOrder": 1,
          "groupType": "FORM_NOTE_TABLE_COMPLETION",
          "title": "Questions 1–10",
          "instructionText": "Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.",
          "questionRangeMin": 1,
          "questionRangeMax": 10,
          "wordLimitRule": "ONE_WORD_AND_OR_A_NUMBER",
          "maxWords": 1,
          "allowNumber": true,
          "templateHtml": "<div class='ielts-notes'><h4>Transport Survey</h4><ul><li><strong>Name:</strong> Sadie Jones</li><li><strong>Postcode:</strong> {{Q_1}}</li><li><strong>Date of bus journey:</strong> {{Q_2}} April</li><li><strong>Came to city from:</strong> {{Q_3}}</li><li><strong>Bus stop location:</strong> opposite {{Q_4}}</li><li><strong>Monthly pass discount:</strong> {{Q_5}}</li><li><strong>Evening service needs more:</strong> {{Q_6}}</li><li><strong>Favourite facility at central station:</strong> {{Q_7}}</li><li><strong>Cycles to work:</strong> {{Q_8}} times a week</li><li><strong>Main problem for cyclists:</strong> {{Q_9}} lane is too narrow</li><li><strong>Suggested improvement:</strong> build a new {{Q_10}}</li></ul></div>",
          "questions": [
            { "id": "q-1", "questionNumber": 1, "acceptedAnswersJson": ["DW30 7YZ", "DW307YZ"] },
            { "id": "q-2", "questionNumber": 2, "acceptedAnswersJson": ["24th", "24", "twenty-fourth"] },
            { "id": "q-3", "questionNumber": 3, "acceptedAnswersJson": ["Canada"] },
            { "id": "q-4", "questionNumber": 4, "acceptedAnswersJson": ["(the) bank"] },
            { "id": "q-5", "questionNumber": 5, "acceptedAnswersJson": ["20%", "20 percent", "twenty percent"] },
            { "id": "q-6", "questionNumber": 6, "acceptedAnswersJson": ["drivers"] },
            { "id": "q-7", "questionNumber": 7, "acceptedAnswersJson": ["(the) cafe", "(the) coffee shop"] },
            { "id": "q-8", "questionNumber": 8, "acceptedAnswersJson": ["3", "three"] },
            { "id": "q-9", "questionNumber": 9, "acceptedAnswersJson": ["cycle", "bicycle", "bike"] },
            { "id": "q-10", "questionNumber": 10, "acceptedAnswersJson": ["car park", "parking lot"] }
          ]
        }
      ],
      "transcriptClues": [
        { "questionNumber": 1, "timestampSec": 38.5, "clueText": "my postcode is DW30 7YZ" },
        { "questionNumber": 2, "timestampSec": 74.2, "clueText": "I came by bus today, on the 24th of April" },
        { "questionNumber": 3, "timestampSec": 110.8, "clueText": "I moved here from Canada last month" },
        { "questionNumber": 4, "timestampSec": 148.0, "clueText": "the bus stop right opposite the bank" },
        { "questionNumber": 5, "timestampSec": 185.4, "clueText": "I pay about 20% less with a monthly pass" }
      ]
    },
    {
      "id": "sec-2",
      "sectionOrder": 2,
      "title": "Section 2 · Questions 11–20",
      "questionRangeMin": 11,
      "questionRangeMax": 20,
      "audioUrl": "https://cdn.dunglish.edu.vn/audio/cam18-t1/section-2.mp3",
      "audioDurationSec": 438,
      "audioTranscript": "<p>Welcome to the town orientation tour. If you look at the map of the community park, <mark data-q='15' data-ts='142.0'>just across the footbridge on the north-west corner is the new Library</mark>...</p>",
      "questionGroups": [
        {
          "id": "grp-s2-1",
          "groupOrder": 1,
          "groupType": "MCQ_SINGLE",
          "title": "Questions 11–14",
          "instructionText": "Choose the correct letter, A, B or C.",
          "questionRangeMin": 11,
          "questionRangeMax": 14,
          "wordLimitRule": "NONE",
          "questions": [
            {
              "id": "q-11",
              "questionNumber": 11,
              "promptText": "Why was the community park project started?",
              "optionsJson": [
                { "key": "A", "text": "To provide more sports facilities for schools" },
                { "key": "B", "text": "To transform an unused industrial site" },
                { "key": "C", "text": "To attract more tourists to the town centre" }
              ],
              "acceptedAnswersJson": ["B"]
            },
            {
              "id": "q-12",
              "questionNumber": 12,
              "promptText": "What is the main source of funding for the park?",
              "optionsJson": [
                { "key": "A", "text": "Local council grants" },
                { "key": "B", "text": "Private business sponsorship" },
                { "key": "C", "text": "Ticket sales from summer concerts" }
              ],
              "acceptedAnswersJson": ["A"]
            },
            {
              "id": "q-13",
              "questionNumber": 13,
              "promptText": "When will the botanical greenhouse open to the public?",
              "optionsJson": [
                { "key": "A", "text": "In May" },
                { "key": "B", "text": "In July" },
                { "key": "C", "text": "In September" }
              ],
              "acceptedAnswersJson": ["C"]
            },
            {
              "id": "q-14",
              "questionNumber": 14,
              "promptText": "Volunteers are currently needed to help with",
              "optionsJson": [
                { "key": "A", "text": "planting trees along the river" },
                { "key": "B", "text": "guiding weekend visitors" },
                { "key": "C", "text": "designing the park newsletter" }
              ],
              "acceptedAnswersJson": ["A"]
            }
          ]
        },
        {
          "id": "grp-s2-2",
          "groupOrder": 2,
          "groupType": "MAP_PLAN_LABELLING",
          "title": "Questions 15–18",
          "instructionText": "Label the map below. Write the correct letter, A–G, next to Questions 15–18.",
          "questionRangeMin": 15,
          "questionRangeMax": 18,
          "wordLimitRule": "NONE",
          "mapImageUrl": "https://cdn.dunglish.edu.vn/maps/cam18-t1-park-map.png",
          "mapPinsJson": [
            { "label": "A", "xPercent": 22.4, "yPercent": 18.5 },
            { "label": "B", "xPercent": 64.0, "yPercent": 21.0 },
            { "label": "C", "xPercent": 31.8, "yPercent": 48.2 },
            { "label": "D", "xPercent": 72.5, "yPercent": 52.0 },
            { "label": "E", "xPercent": 19.0, "yPercent": 76.4 },
            { "label": "F", "xPercent": 54.2, "yPercent": 79.1 },
            { "label": "G", "xPercent": 83.0, "yPercent": 81.5 }
          ],
          "questions": [
            { "id": "q-15", "questionNumber": 15, "promptText": "Community Library", "acceptedAnswersJson": ["A"] },
            { "id": "q-16", "questionNumber": 16, "promptText": "Adventure Playground", "acceptedAnswersJson": ["D"] },
            { "id": "q-17", "questionNumber": 17, "promptText": "Organic Cafe", "acceptedAnswersJson": ["F"] },
            { "id": "q-18", "questionNumber": 18, "promptText": "Bicycle Hire Station", "acceptedAnswersJson": ["E"] }
          ]
        },
        {
          "id": "grp-s2-3",
          "groupOrder": 3,
          "groupType": "MCQ_MULTIPLE",
          "title": "Questions 19 and 20",
          "instructionText": "Choose TWO letters, A–E. Which TWO rules must visitors follow in the nature reserve?",
          "questionRangeMin": 19,
          "questionRangeMax": 20,
          "wordLimitRule": "NONE",
          "sharedOptionsJson": [
            { "key": "A", "text": "Keep dogs on a lead at all times" },
            { "key": "B", "text": "Book group visits in advance" },
            { "key": "C", "text": "Stay on the marked wooden paths" },
            { "key": "D", "text": "Do not use flash photography" },
            { "key": "E", "text": "Leave the reserve before sunset" }
          ],
          "questions": [
            {
              "id": "q-19",
              "questionNumber": 19,
              "multiSelectGroupKey": "Q19_20",
              "acceptedAnswersJson": ["A", "C"]
            },
            {
              "id": "q-20",
              "questionNumber": 20,
              "multiSelectGroupKey": "Q19_20",
              "acceptedAnswersJson": ["A", "C"]
            }
          ]
        }
      ],
      "transcriptClues": [
        { "questionNumber": 15, "timestampSec": 142.0, "clueText": "just across the footbridge on the north-west corner is the new Library" },
        { "questionNumber": 19, "timestampSec": 340.5, "clueText": "visitors must stay on the marked wooden paths and keep dogs on a lead" }
      ]
    },
    {
      "id": "sec-3",
      "sectionOrder": 3,
      "title": "Section 3 · Questions 21–30",
      "questionRangeMin": 21,
      "questionRangeMax": 30,
      "audioUrl": "https://cdn.dunglish.edu.vn/audio/cam18-t1/section-3.mp3",
      "audioDurationSec": 455,
      "audioTranscript": "<p><strong>Tutor:</strong> Let's review each case study in your presentation. What did you think of the Herdwick farm study, Maya?</p><p><strong>Maya:</strong> <mark data-q='21' data-ts='65.0'>We couldn't find enough recent statistics on it</mark>...</p>",
      "questionGroups": [
        {
          "id": "grp-s3-1",
          "groupOrder": 1,
          "groupType": "MATCHING",
          "title": "Questions 21–25",
          "instructionText": "What comment do the students make about each of the following case studies? Choose FIVE answers from the box and write the correct letter, A–G, next to Questions 21–25.",
          "questionRangeMin": 21,
          "questionRangeMax": 25,
          "wordLimitRule": "NONE",
          "sharedOptionsJson": [
            { "key": "A", "text": "It lacked sufficient recent data" },
            { "key": "B", "text": "The methodology was too complex" },
            { "key": "C", "text": "It focused on the wrong age group" },
            { "key": "D", "text": "The sample size was unusually large" },
            { "key": "E", "text": "It contradicted earlier findings" },
            { "key": "F", "text": "The equipment used was outdated" },
            { "key": "G", "text": "It provided the clearest conclusion" }
          ],
          "questions": [
            { "id": "q-21", "questionNumber": 21, "promptText": "Herdwick Farm Study", "acceptedAnswersJson": ["A"] },
            { "id": "q-22", "questionNumber": 22, "promptText": "Coastal Wind Project", "acceptedAnswersJson": ["E"] },
            { "id": "q-23", "questionNumber": 23, "promptText": "Urban Rooftop Trial", "acceptedAnswersJson": ["G"] },
            { "id": "q-24", "questionNumber": 24, "promptText": "Highland Forestry Survey", "acceptedAnswersJson": ["B"] },
            { "id": "q-25", "questionNumber": 25, "promptText": "Delta Solar Initiative", "acceptedAnswersJson": ["D"] }
          ]
        },
        {
          "id": "grp-s3-2",
          "groupOrder": 2,
          "groupType": "MCQ_SINGLE",
          "title": "Questions 26–30",
          "instructionText": "Choose the correct letter, A, B or C.",
          "questionRangeMin": 26,
          "questionRangeMax": 30,
          "wordLimitRule": "NONE",
          "questions": [
            { "id": "q-26", "questionNumber": 26, "promptText": "Why did the students decide to revise their introduction?", "optionsJson": [{ "key": "A", "text": "It was too long" }, { "key": "B", "text": "It lacked a clear hypothesis" }, { "key": "C", "text": "It repeated the abstract" }], "acceptedAnswersJson": ["B"] },
            { "id": "q-27", "questionNumber": 27, "promptText": "Which visual aid will they include in the seminar?", "optionsJson": [{ "key": "A", "text": "A 3D terrain model" }, { "key": "B", "text": "An interactive timeline" }, { "key": "C", "text": "A short drone video" }], "acceptedAnswersJson": ["B"] },
            { "id": "q-28", "questionNumber": 28, "promptText": "What does the tutor advise about the bibliography?", "optionsJson": [{ "key": "A", "text": "Remove non-peer-reviewed blogs" }, { "key": "B", "text": "Group sources by publication year" }, { "key": "C", "text": "Add more international journals" }], "acceptedAnswersJson": ["A"] },
            { "id": "q-29", "questionNumber": 29, "promptText": "Who will handle the question-and-answer session?", "optionsJson": [{ "key": "A", "text": "Maya alone" }, { "key": "B", "text": "Leo alone" }, { "key": "C", "text": "Both students together" }], "acceptedAnswersJson": ["C"] },
            { "id": "q-30", "questionNumber": 30, "promptText": "When is the final rehearsal scheduled?", "optionsJson": [{ "key": "A", "text": "Tuesday morning" }, { "key": "B", "text": "Wednesday afternoon" }, { "key": "C", "text": "Thursday morning" }], "acceptedAnswersJson": ["B"] }
          ]
        }
      ],
      "transcriptClues": [
        { "questionNumber": 21, "timestampSec": 65.0, "clueText": "We couldn't find enough recent statistics on it" }
      ]
    },
    {
      "id": "sec-4",
      "sectionOrder": 4,
      "title": "Section 4 · Questions 31–40",
      "questionRangeMin": 31,
      "questionRangeMax": 40,
      "audioUrl": "https://cdn.dunglish.edu.vn/audio/cam18-t1/section-4.mp3",
      "audioDurationSec": 468,
      "audioTranscript": "<p>Good morning everyone. Today's lecture examines the history of <mark data-q='31' data-ts='48.0'>vertical farming in ancient and modern cities</mark>, where early terraces prevented soil <mark data-q='31' data-ts='56.2'>erosion</mark>...</p>",
      "questionGroups": [
        {
          "id": "grp-s4-1",
          "groupOrder": 1,
          "groupType": "FORM_NOTE_TABLE_COMPLETION",
          "title": "Questions 31–40",
          "instructionText": "Complete the notes below. Write ONE WORD ONLY for each answer.",
          "questionRangeMin": 31,
          "questionRangeMax": 40,
          "wordLimitRule": "ONE_WORD_ONLY",
          "maxWords": 1,
          "allowNumber": false,
          "templateHtml": "<div class='ielts-notes'><h4>Vertical Farming: Past and Future</h4><ul><li>Ancient hillside terraces were built to prevent soil {{Q_31}}.</li><li>In the 1990s, glasshouses used {{Q_32}} sensors to control humidity.</li><li>Hydroponic systems reduce water consumption by avoiding {{Q_33}}.</li><li>LED lighting is tuned to specific {{Q_34}} for leaf growth.</li><li>Major economic barrier: high cost of {{Q_35}} in city centres.</li><li>Unused underground {{Q_36}} are now converted into salad farms.</li><li>Pollination indoors is often carried out by {{Q_37}} instead of bees.</li><li>Consumers value the absence of chemical {{Q_38}}.</li><li>Waste plant matter is recycled into {{Q_39}} for local parks.</li><li>Future designs integrate farms into residential {{Q_40}}.</li></ul></div>",
          "questions": [
            { "id": "q-31", "questionNumber": 31, "acceptedAnswersJson": ["erosion"] },
            { "id": "q-32", "questionNumber": 32, "acceptedAnswersJson": ["optical", "fibre", "fiber"] },
            { "id": "q-33", "questionNumber": 33, "acceptedAnswersJson": ["evaporation"] },
            { "id": "q-34", "questionNumber": 34, "acceptedAnswersJson": ["wavelengths"] },
            { "id": "q-35", "questionNumber": 35, "acceptedAnswersJson": ["electricity", "energy"] },
            { "id": "q-36", "questionNumber": 36, "acceptedAnswersJson": ["tunnels", "bunkers"] },
            { "id": "q-37", "questionNumber": 37, "acceptedAnswersJson": ["robots", "drones"] },
            { "id": "q-38", "questionNumber": 38, "acceptedAnswersJson": ["pesticides"] },
            { "id": "q-39", "questionNumber": 39, "acceptedAnswersJson": ["compost", "fertiliser", "fertilizer"] },
            { "id": "q-40", "questionNumber": 40, "acceptedAnswersJson": ["balconies", "towers"] }
          ]
        }
      ],
      "transcriptClues": [
        { "questionNumber": 31, "timestampSec": 56.2, "clueText": "early terraces prevented soil erosion" }
      ]
    }
  ]
}
```

---

## 6. Deliverable 3: Frontend Audio Sequencer Hook (`useAudioSequencer.ts`)

Dưới đây là toàn bộ mã nguồn React Custom Hook `useAudioSequencer.ts` xử lý trọn vẹn:
- **Exam Mode:** Tự động phát nối tiếp Section 1 → 4, khóa `pause / seek / playbackRate`, đếm ngược 30 giây nghỉ giữa các Section, kích hoạt 2 phút kiểm tra bài (`FINAL_REVIEW`) sau Section 4, tự động nộp bài (`onAutoSubmit`), và khóa không cho phát lại audio của các Section đã kết thúc (nhưng vẫn cho phép học viên chuyển tab xem/sửa câu trả lời chữ).
- **Practice Mode:** Mở khóa hoàn toàn `togglePlayPause`, `seekTo`, `setPlaybackRate(0.8 | 1.0 | 1.25)`, chọn làm bất kỳ Section nào và hỗ trợ hàm `seekToClue(sectionOrder, timestampSec)` cho màn hình đối soát Interactive Audioscript.

```typescript
// frontend/src/hooks/useAudioSequencer.ts
import { useState, useRef, useEffect, useCallback } from 'react';

export type ExamDeliveryMode = 'EXAM' | 'PRACTICE';

export type SequencerPhase =
  | 'IDLE'             // Chưa bắt đầu
  | 'PLAYING_SECTION'  // Đang phát file audio của Section hiện hành
  | 'SECTION_BREAK'    // Đang đếm ngược 30 giây nghỉ giữa 2 Section (Exam Mode)
  | 'FINAL_REVIEW'     // Đang đếm ngược 120 giây kiểm tra bài cuối cùng sau Section 4 (Exam Mode)
  | 'COMPLETED';       // Đã hoàn tất và nộp bài

export interface SectionAudioTrack {
  sectionOrder: number; // 1 | 2 | 3 | 4
  title: string;
  audioUrl: string;
  durationSec?: number;
}

export interface UseAudioSequencerOptions {
  mode: ExamDeliveryMode;
  sections: SectionAudioTrack[];
  breakDurationSec?: number;  // Mặc định: 30 giây
  reviewDurationSec?: number; // Mặc định: 120 giây (2 phút)
  onAutoSubmit: () => void | Promise<void>;
  onSectionChange?: (sectionOrder: number) => void;
}

export function useAudioSequencer({
  mode,
  sections,
  breakDurationSec = 30,
  reviewDurationSec = 120,
  onAutoSubmit,
  onSectionChange,
}: UseAudioSequencerOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Section đang phát âm thanh (trong Exam Mode: chỉ tiến từ 1 -> 4, không bao giờ lùi)
  const [activeAudioSectionOrder, setActiveAudioSectionOrder] = useState<number>(
    sections[0]?.sectionOrder ?? 1
  );
  // Section học viên đang mở trên giao diện để đọc/điền đáp án (có thể chuyển qua lại 1..4)
  const [viewingSectionOrder, setViewingSectionOrder] = useState<number>(
    sections[0]?.sectionOrder ?? 1
  );

  const [phase, setPhase] = useState<SequencerPhase>('IDLE');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRateState] = useState<0.8 | 1.0 | 1.25>(1.0);
  const [countdownSec, setCountdownSec] = useState<number>(0);
  const [completedAudioSections, setCompletedAudioSections] = useState<number[]>([]);

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  // Tìm track tương ứng với sectionOrder
  const getTrackByOrder = useCallback(
    (order: number) => sections.find((s) => s.sectionOrder === order),
    [sections]
  );

  // Khởi tạo và nạp file audio của một Section
  const loadAndPlaySectionAudio = useCallback(
    async (sectionOrder: number, autoPlay = true, startAtSec = 0) => {
      const track = getTrackByOrder(sectionOrder);
      if (!track || !audioRef.current) return;

      clearCountdown();
      setActiveAudioSectionOrder(sectionOrder);
      setViewingSectionOrder(sectionOrder);
      onSectionChange?.(sectionOrder);

      const audio = audioRef.current;
      if (audio.src !== track.audioUrl) {
        audio.src = track.audioUrl;
        audio.load();
      }
      audio.playbackRate = mode === 'EXAM' ? 1.0 : playbackRate;
      audio.currentTime = startAtSec;
      setCurrentTime(startAtSec);

      if (autoPlay) {
        setPhase('PLAYING_SECTION');
        try {
          await audio.play();
          setIsPlaying(true);
        } catch (err) {
          console.error('Autoplay blocked or failed:', err);
          setIsPlaying(false);
        }
      }
    },
    [clearCountdown, getTrackByOrder, mode, onSectionChange, playbackRate]
  );

  // Bắt đầu đếm ngược (dùng cho 30s nghỉ chuyển Section hoặc 120s Review cuối bài)
  const startCountdown = useCallback(
    (seconds: number, nextPhase: 'SECTION_BREAK' | 'FINAL_REVIEW', onComplete: () => void) => {
      clearCountdown();
      setPhase(nextPhase);
      setCountdownSec(seconds);

      countdownTimerRef.current = setInterval(() => {
        setCountdownSec((prev) => {
          if (prev <= 1) {
            clearCountdown();
            onComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    },
    [clearCountdown]
  );

  // Xử lý sự kiện khi 1 file audio Section phát xong ('ended')
  const handleAudioEnded = useCallback(() => {
    setIsPlaying(false);
    setCompletedAudioSections((prev) =>
      prev.includes(activeAudioSectionOrder) ? prev : [...prev, activeAudioSectionOrder]
    );

    if (mode === 'PRACTICE') {
      // Ở chế độ luyện tập: dừng tự nhiên, không ép chuyển Section hay auto-submit
      return;
    }

    // Ở chế độ THI THẬT (EXAM MODE):
    const currentIndex = sections.findIndex((s) => s.sectionOrder === activeAudioSectionOrder);
    const nextTrack = currentIndex >= 0 ? sections[currentIndex + 1] : undefined;

    if (nextTrack) {
      // Còn Section kế tiếp -> Đếm ngược 30 giây kiểm tra đáp án Section vừa nghe rồi tự động phát Section tiếp theo
      startCountdown(breakDurationSec, 'SECTION_BREAK', () => {
        loadAndPlaySectionAudio(nextTrack.sectionOrder, true, 0);
      });
    } else {
      // Đã hết Section 4 -> Kích hoạt 2 phút (120s) Review toàn bài trước khi tự động nộp
      startCountdown(reviewDurationSec, 'FINAL_REVIEW', () => {
        setPhase('COMPLETED');
        onAutoSubmit();
      });
    }
  }, [
    activeAudioSectionOrder,
    breakDurationSec,
    loadAndPlaySectionAudio,
    mode,
    onAutoSubmit,
    reviewDurationSec,
    sections,
    startCountdown,
  ]);

  // Gắn kết HTML5 Audio Element
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);

    return () => {
      clearCountdown();
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
    };
  }, [clearCountdown]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.addEventListener('ended', handleAudioEnded);
    return () => {
      audio.removeEventListener('ended', handleAudioEnded);
    };
  }, [handleAudioEnded]);

  // 1. Bắt đầu bài thi (Gọi khi học viên bấm "Start Test")
  const startSequencer = useCallback(() => {
    const firstOrder = sections[0]?.sectionOrder ?? 1;
    loadAndPlaySectionAudio(firstOrder, true, 0);
  }, [loadAndPlaySectionAudio, sections]);

  // 2. Chuyển tab Section để xem/sửa câu trả lời
  const switchViewingSection = useCallback(
    (targetSectionOrder: number) => {
      setViewingSectionOrder(targetSectionOrder);
      onSectionChange?.(targetSectionOrder);

      // Trong Practice Mode, chuyển tab Section sẽ nạp luôn audio của Section đó
      if (mode === 'PRACTICE') {
        loadAndPlaySectionAudio(targetSectionOrder, false, 0);
      }
      // Trong Exam Mode: Tuyệt đối KHÔNG đổi file audio đang phát và KHÔNG phát lại section cũ
    },
    [loadAndPlaySectionAudio, mode, onSectionChange]
  );

  // 3. Play / Pause (Khóa hoàn toàn trong Exam Mode)
  const togglePlayPause = useCallback(async () => {
    if (mode === 'EXAM') return; // Chặn pause trong phòng thi thật
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      await audio.play();
    } else {
      audio.pause();
    }
  }, [mode]);

  // 4. Tua thanh thời gian Seekbar (Khóa hoàn toàn trong Exam Mode)
  const seekTo = useCallback(
    (timeSec: number) => {
      if (mode === 'EXAM') return; // Chặn tua trong phòng thi thật
      const audio = audioRef.current;
      if (!audio) return;
      audio.currentTime = Math.max(0, Math.min(timeSec, audio.duration || timeSec));
      setCurrentTime(audio.currentTime);
    },
    [mode]
  );

  // 5. Đổi tốc độ phát 0.8x / 1.0x / 1.25x (Chỉ mở ở Practice Mode)
  const setPlaybackRate = useCallback(
    (rate: 0.8 | 1.0 | 1.25) => {
      if (mode === 'EXAM') return;
      setPlaybackRateState(rate);
      if (audioRef.current) {
        audioRef.current.playbackRate = rate;
      }
    },
    [mode]
  );

  // 6. Nhảy trực tiếp đến Clue Timestamp từ màn hình kết quả / Interactive Audioscript
  const seekToClue = useCallback(
    (sectionOrder: number, timestampSec: number) => {
      if (mode === 'EXAM' && phase !== 'COMPLETED') return;
      loadAndPlaySectionAudio(sectionOrder, true, timestampSec);
    },
    [loadAndPlaySectionAudio, mode, phase]
  );

  return {
    phase,
    isControlsLocked: mode === 'EXAM' && phase !== 'COMPLETED',
    activeAudioSectionOrder,
    viewingSectionOrder,
    completedAudioSections,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    countdownSec,
    startSequencer,
    switchViewingSection,
    togglePlayPause,
    seekTo,
    setPlaybackRate,
    seekToClue,
  };
}
```

---

## 7. Deliverable 4: Backend Grading Service (`ieltsGradingService.ts`)

Dưới đây là toàn bộ mã nguồn TypeScript của **IELTS Scoring Engine (`ieltsGradingService.ts`)** xử lý:
1. **Chuẩn hóa chuỗi (Sanitization):** Trim khoảng trắng, gộp khoảng trắng thừa, bỏ phân biệt hoa/thường, chuẩn hóa dấu nối (`twenty-four` ↔ `twenty four`) và dấu câu.
2. **Mở rộng từ tùy chọn trong ngoặc đơn (`expandOptionalParentheses`):** Biến `"(the) local (bank)"` thành tất cả tổ hợp hợp lệ: `"local"`, `"the local"`, `"local bank"`, `"the local bank"`.
3. **Đồng nhất số, chữ số và ký hiệu (`normalizeNumbersAndSymbols`):** `"20%"` = `"20 percent"` = `"twenty percent"`; `"24th"` = `"twenty-fourth"` = `"24"`.
4. **Đồng nhất chính tả Anh - Anh (UK) và Anh - Mỹ (US) (`normalizeUkToUsSpelling`):** `colour/color`, `centre/center`, `organisation/organization`, `travelling/traveling`, `fertiliser/fertilizer`, `licence/license`, `catalogue/catalog`, `theatre/theater`, `programme/program`, `kilo/kilogramme/kilogram`...
5. **Kiểm tra nghiêm ngặt giới hạn từ (`validateWordLimit`):** Hỗ trợ đầy đủ các quy tắc IELTS (`ONE_WORD_ONLY`, `ONE_WORD_AND_OR_A_NUMBER`, `NO_MORE_THAN_TWO_WORDS`, `NO_MORE_THAN_THREE_WORDS_AND_OR_A_NUMBER`). Nếu vượt quá số từ quy định thì lập tức chấm **SAI (`WORD_LIMIT_EXCEEDED`)** dù từ khóa đúng.
6. **Chấm câu hỏi Multi-Select (`MCQ_MULTIPLE` — Choose TWO/THREE letters)** và bảng quy đổi **Band Score 1.0 – 9.0** chuẩn IDP/BC cho Listening, Academic Reading, General Reading và công thức tính Band Writing (`(Task1 + Task2 * 2) / 3`).

```typescript
// backend/src/services/ieltsGradingService.ts

export type WordLimitRule =
  | 'NONE'
  | 'ONE_WORD_ONLY'
  | 'ONE_WORD_AND_OR_A_NUMBER'
  | 'NO_MORE_THAN_TWO_WORDS'
  | 'NO_MORE_THAN_TWO_WORDS_AND_OR_A_NUMBER'
  | 'NO_MORE_THAN_THREE_WORDS'
  | 'NO_MORE_THAN_THREE_WORDS_AND_OR_A_NUMBER';

export type QuestionGroupType =
  | 'FORM_NOTE_TABLE_COMPLETION'
  | 'SENTENCE_COMPLETION'
  | 'SHORT_ANSWER'
  | 'MCQ_SINGLE'
  | 'MCQ_MULTIPLE'
  | 'MAP_PLAN_LABELLING'
  | 'MATCHING'
  | 'TRUE_FALSE_NOT_GIVEN'
  | 'YES_NO_NOT_GIVEN'
  | 'MATCHING_HEADINGS';

export interface GradableQuestion {
  id: string;
  questionNumber: number; // 1..40
  sectionOrder: number;   // 1..4
  groupType: QuestionGroupType;
  wordLimitRule: WordLimitRule;
  acceptedAnswers: string[]; // VD: ["(the) bank", "20%"]
  multiSelectGroupKey?: string | null; // VD: "Q19_20"
  points?: number;
}

export interface StudentAnswerInput {
  questionId: string;
  questionNumber: number;
  studentAnswer: string;
  isFlagged?: boolean;
}

export interface GradedQuestionResult {
  questionId: string;
  questionNumber: number;
  sectionOrder: number;
  groupType: QuestionGroupType;
  studentAnswer: string;
  normalizedStudentAnswer: string;
  acceptedAnswers: string[];
  isCorrect: boolean;
  awardedPoints: number;
  failureReason: 'EMPTY' | 'WORD_LIMIT_EXCEEDED' | 'NUMBER_NOT_ALLOWED' | 'MISMATCH' | null;
}

export interface ExamGradingReport {
  rawScore: number;
  maxRawScore: number;
  bandScore: number;
  accuracyPercent: number;
  sectionBreakdown: Record<number, { correct: number; total: number; accuracyPercent: number }>;
  typeBreakdown: Record<string, { correct: number; total: number; accuracyPercent: number }>;
  results: GradedQuestionResult[];
}

// ============================================================================
// 1. TỪ ĐIỂN SỐ ĐẾM, SỐ THỨ TỰ & CHÍNH TẢ ANH-ANH / ANH-MỸ (UK <-> US)
// ============================================================================

const WORD_TO_NUMBER_MAP: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4',
  five: '5', six: '6', seven: '7', eight: '8', nine: '9',
  ten: '10', eleven: '11', twelve: '12', thirteen: '13', fourteen: '14',
  fifteen: '15', sixteen: '16', seventeen: '17', eighteen: '18', nineteen: '19',
  twenty: '20', thirty: '30', forty: '40', fifty: '50',
  sixty: '60', seventy: '70', eighty: '80', ninety: '90',
  first: '1st', second: '2nd', third: '3rd', fourth: '4th', fifth: '5th',
  sixth: '6th', seventh: '7th', eighth: '8th', ninth: '9th', tenth: '10th',
  eleventh: '11th', twelfth: '12th', twentieth: '20th', 'twenty-fourth': '24th',
  'twenty fourth': '24th',
};

const UK_TO_US_EXACT_MAP: Record<string, string> = {
  colour: 'color', colours: 'colors',
  flavour: 'flavor', flavours: 'flavors',
  humour: 'humor', labour: 'labor',
  neighbour: 'neighbor', neighbours: 'neighbors',
  harbour: 'harbor', behaviour: 'behavior',
  favourite: 'favorite', favourites: 'favorites',
  centre: 'center', centres: 'centers',
  theatre: 'theater', theatres: 'theaters',
  metre: 'meter', metres: 'meters',
  kilometre: 'kilometer', kilometres: 'kilometers',
  litre: 'liter', litres: 'liters',
  fibre: 'fiber', fibres: 'fibers',
  organisation: 'organization', organisations: 'organizations',
  organise: 'organize', organised: 'organized',
  realise: 'realize', realised: 'realized',
  recognise: 'recognize', recognised: 'recognized',
  fertiliser: 'fertilizer', fertilisers: 'fertilizers',
  analyse: 'analyze', paralysed: 'paralyzed',
  travelling: 'traveling', travelled: 'traveled', traveller: 'traveler', travellers: 'travelers',
  cancelling: 'canceling', cancelled: 'canceled',
  counsellor: 'counselor', counsellors: 'counselors',
  jewellery: 'jewelry', marvellous: 'marvelous',
  enroll: 'enrol', enrolment: 'enrollment',
  defence: 'defense', offence: 'offense', licence: 'license', practise: 'practice',
  catalogue: 'catalog', dialogue: 'dialog',
  programme: 'program', programmes: 'programs',
  kilogramme: 'kilogram', kilogrammes: 'kilograms',
  cheque: 'check', cheques: 'checks',
  grey: 'gray', tyre: 'tire', tyres: 'tires',
  plough: 'plow', draught: 'draft',
  aeroplane: 'airplane', aeroplanes: 'airplanes',
  aluminium: 'aluminum', спец: 'spec',
};

// ============================================================================
// 2. HÀM KIỂM TRA GIỚI HẠN TỪ & SỐ (WORD / NUMBER LIMIT VALIDATOR)
// ============================================================================

export function validateWordLimit(
  rawInput: string,
  rule: WordLimitRule
): { valid: boolean; reason: 'WORD_LIMIT_EXCEEDED' | 'NUMBER_NOT_ALLOWED' | null } {
  if (rule === 'NONE') return { valid: true, reason: null };

  const cleaned = rawInput
    .trim()
    .replace(/[.,;!?]+$/g, '')
    .replace(/\s+/g, ' ');

  if (!cleaned) return { valid: true, reason: null };

  // Trong quy tắc chấm IELTS: Từ có gạch nối (VD: "twenty-four", "up-to-date") được tính là 1 từ.
  // Ký hiệu đi liền số (VD: "20%", "$50", "5.30pm") được tính là 1 số (number token).
  const tokens = cleaned.split(' ').filter(Boolean);

  const isNumberToken = (token: string): boolean => {
    const normalized = token.toLowerCase().replace(/^[$£€¥]|[%°]$/g, '');
    if (/^\d+([.,:/-]\d+)*(st|nd|rd|th|am|pm)?$/i.test(normalized)) return true;
    if (WORD_TO_NUMBER_MAP[normalized] !== undefined) return true;
    return false;
  };

  let wordCount = 0;
  let numberCount = 0;

  for (const token of tokens) {
    // Trường hợp học viên viết "20 percent" -> quy về 1 cụm số phần trăm
    if (isNumberToken(token)) {
      numberCount += 1;
    } else {
      wordCount += 1;
    }
  }

  // Nếu học viên viết "20 percent" hoặc "twenty percent", coi "percent" đi kèm số là phần của number token
  if (
    tokens.length === 2 &&
    isNumberToken(tokens[0]) &&
    ['percent', 'per cent'].includes(tokens[1].toLowerCase())
  ) {
    wordCount = 0;
    numberCount = 1;
  }

  const ruleConfig: Record<
    Exclude<WordLimitRule, 'NONE'>,
    { maxWords: number; allowNumber: boolean }
  > = {
    ONE_WORD_ONLY: { maxWords: 1, allowNumber: false },
    ONE_WORD_AND_OR_A_NUMBER: { maxWords: 1, allowNumber: true },
    NO_MORE_THAN_TWO_WORDS: { maxWords: 2, allowNumber: false },
    NO_MORE_THAN_TWO_WORDS_AND_OR_A_NUMBER: { maxWords: 2, allowNumber: true },
    NO_MORE_THAN_THREE_WORDS: { maxWords: 3, allowNumber: false },
    NO_MORE_THAN_THREE_WORDS_AND_OR_A_NUMBER: { maxWords: 3, allowNumber: true },
  };

  const { maxWords, allowNumber } = ruleConfig[rule];

  if (!allowNumber && numberCount > 0) {
    return { valid: false, reason: 'NUMBER_NOT_ALLOWED' };
  }

  // Nếu chỉ điền 1 số (khi allowNumber = true) thì wordCount = 0 -> hợp lệ
  if (allowNumber && wordCount === 0 && numberCount === 1) {
    return { valid: true, reason: null };
  }

  if (wordCount > maxWords || (allowNumber && numberCount > 1)) {
    return { valid: false, reason: 'WORD_LIMIT_EXCEEDED' };
  }

  return { valid: true, reason: null };
}

// ============================================================================
// 3. HÀM CHUẨN HÓA CHUỖI, SỐ/CHỮ, ANH-ANH/ANH-MỸ & MỞ RỘNG TỪ TÙY CHỌN (...)
// ============================================================================

export function expandOptionalParentheses(pattern: string): string[] {
  // Đệ quy mở rộng mọi cặp ngoặc đơn: "(the) local (bank)" -> ["local", "the local", "local bank", "the local bank"]
  const match = pattern.match(/\(([^()]+)\)/);
  if (!match || match.index === undefined) {
    return [pattern.replace(/\s+/g, ' ').trim()];
  }

  const before = pattern.slice(0, match.index);
  const optionalContent = match[1];
  const after = pattern.slice(match.index + match[0].length);

  const withoutOptional = expandOptionalParentheses(`${before} ${after}`);
  const withOptional = expandOptionalParentheses(`${before} ${optionalContent} ${after}`);

  return Array.from(new Set([...withOptional, ...withoutOptional]));
}

export function normalizeCanonicalString(input: string): string {
  let s = input
    .toLowerCase()
    .trim()
    // Chuẩn hóa dấu nháy và dấu gạch ngang
    .replace(/['’`]/g, "'")
    .replace(/[–—-]/g, ' ')
    // Đổi ký hiệu % sang chữ " percent " để đồng nhất "20%" == "20 percent"
    .replace(/%/g, ' percent ')
    .replace(/\bper\s+cent\b/g, 'percent')
    // Bỏ dấu chấm/phẩy cuối câu (nhưng giữ dấu chấm thập phân giữa 2 số)
    .replace(/(?<!\d)[.,;!?]+|[.,;!?]+(?!\d)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Ghép các số ghép dạng "twenty four" / "twenty fourth" trước khi map từng từ
  s = s.replace(
    /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\s+(one|two|three|four|five|six|seven|eight|nine|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)\b/g,
    (_, tens, units) => {
      const tensMap: Record<string, number> = {
        twenty: 20, thirty: 30, forty: 40, fifty: 50,
        sixty: 60, seventy: 70, eighty: 80, ninety: 90,
      };
      const unitNumMap: Record<string, string> = {
        one: '1', two: '2', three: '3', four: '4', five: '5',
        six: '6', seven: '7', eight: '8', nine: '9',
        first: '1st', second: '2nd', third: '3rd', fourth: '4th',
        fifth: '5th', sixth: '6th', seventh: '7th', eighth: '8th', ninth: '9th',
      };
      const t = tensMap[tens];
      const u = unitNumMap[units];
      return `${t / 10}${u}`;
    }
  );

  // Chuyển đổi từng token qua từ điển Số chữ -> Số và UK -> US
  const tokens = s.split(' ').filter(Boolean).map((token) => {
    const numMapped = WORD_TO_NUMBER_MAP[token] ?? token;
    // Chuẩn hóa số thứ tự "24th" -> "24" để "24th" và "24" khớp nhau khi đề cho phép
    const ordinalStripped = numMapped.replace(/^(\d+)(st|nd|rd|th)$/, '$1');
    return UK_TO_US_EXACT_MAP[ordinalStripped] ?? ordinalStripped;
  });

  return tokens.join(' ');
}

// ============================================================================
// 4. BẢNG QUY ĐỔI BAND SCORE CHUẨN IELTS (0-40 -> BAND 1.0 - 9.0)
// ============================================================================

export function convertRawScoreToIeltsBand(
  rawScore: number,
  skill: 'LISTENING' | 'READING_ACADEMIC' | 'READING_GENERAL' = 'LISTENING'
): number {
  const score = Math.max(0, Math.min(40, Math.round(rawScore)));

  if (skill === 'LISTENING') {
    if (score >= 39) return 9.0;
    if (score >= 37) return 8.5;
    if (score >= 35) return 8.0;
    if (score >= 32) return 7.5;
    if (score >= 30) return 7.0;
    if (score >= 26) return 6.5;
    if (score >= 23) return 6.0;
    if (score >= 18) return 5.5;
    if (score >= 16) return 5.0;
    if (score >= 13) return 4.5;
    if (score >= 10) return 4.0;
    if (score >= 8) return 3.5;
    if (score >= 6) return 3.0;
    if (score >= 4) return 2.5;
    if (score >= 2) return 2.0;
    if (score >= 1) return 1.0;
    return 0.0;
  }

  if (skill === 'READING_ACADEMIC') {
    if (score >= 39) return 9.0;
    if (score >= 37) return 8.5;
    if (score >= 35) return 8.0;
    if (score >= 33) return 7.5;
    if (score >= 30) return 7.0;
    if (score >= 27) return 6.5;
    if (score >= 23) return 6.0;
    if (score >= 19) return 5.5;
    if (score >= 15) return 5.0;
    if (score >= 13) return 4.5;
    if (score >= 10) return 4.0;
    if (score >= 8) return 3.5;
    if (score >= 6) return 3.0;
    if (score >= 4) return 2.5;
    return score > 0 ? 2.0 : 0.0;
  }

  // READING_GENERAL
  if (score === 40) return 9.0;
  if (score === 39) return 8.5;
  if (score >= 37) return 8.0;
  if (score === 36) return 7.5;
  if (score >= 34) return 7.0;
  if (score >= 32) return 6.5;
  if (score >= 30) return 6.0;
  if (score >= 27) return 5.5;
  if (score >= 23) return 5.0;
  if (score >= 19) return 4.5;
  if (score >= 15) return 4.0;
  if (score >= 12) return 3.5;
  if (score >= 9) return 3.0;
  if (score >= 6) return 2.5;
  return score > 0 ? 2.0 : 0.0;
}

/**
 * Tính điểm Writing Band chuẩn IELTS: Task 2 có trọng số gấp đôi Task 1, làm tròn đến 0.5 gần nhất
 */
export function calculateWritingBandScore(task1Band: number, task2Band: number): number {
  const weighted = (task1Band + task2Band * 2) / 3;
  return Math.round(weighted * 2) / 2;
}

// ============================================================================
// 5. HÀM CHẤM ĐIỂM TỔNG HỢP TOÀN BÀI THI (MAIN GRADING ENGINE)
// ============================================================================

export function gradeIeltsSubmission(
  questions: GradableQuestion[],
  studentAnswers: StudentAnswerInput[],
  skill: 'LISTENING' | 'READING_ACADEMIC' | 'READING_GENERAL' = 'LISTENING'
): ExamGradingReport {
  const answerMap = new Map<string, StudentAnswerInput>();
  for (const ans of studentAnswers) {
    answerMap.set(ans.questionId, ans);
  }

  // Xử lý chống trùng lặp đáp án cho cụm câu hỏi MCQ_MULTIPLE (VD: Q19 & Q20 cùng thuộc "Q19_20")
  const usedMultiSelectAnswers = new Map<string, Set<string>>();

  const results: GradedQuestionResult[] = [];
  const sectionBreakdown: Record<number, { correct: number; total: number; accuracyPercent: number }> = {};
  const typeBreakdown: Record<string, { correct: number; total: number; accuracyPercent: number }> = {};

  let rawScore = 0;
  let maxRawScore = 0;

  const sortedQuestions = [...questions].sort((a, b) => a.questionNumber - b.questionNumber);

  for (const q of sortedQuestions) {
    const qPoints = q.points ?? 1;
    maxRawScore += qPoints;

    const rawStudentInput = answerMap.get(q.id)?.studentAnswer ?? '';
    const trimmedInput = rawStudentInput.trim();

    if (!sectionBreakdown[q.sectionOrder]) {
      sectionBreakdown[q.sectionOrder] = { correct: 0, total: 0, accuracyPercent: 0 };
    }
    sectionBreakdown[q.sectionOrder].total += 1;

    if (!typeBreakdown[q.groupType]) {
      typeBreakdown[q.groupType] = { correct: 0, total: 0, accuracyPercent: 0 };
    }
    typeBreakdown[q.groupType].total += 1;

    // 1. Kiểm tra bỏ trống
    if (!trimmedInput) {
      results.push({
        questionId: q.id,
        questionNumber: q.questionNumber,
        sectionOrder: q.sectionOrder,
        groupType: q.groupType,
        studentAnswer: rawStudentInput,
        normalizedStudentAnswer: '',
        acceptedAnswers: q.acceptedAnswers,
        isCorrect: false,
        awardedPoints: 0,
        failureReason: 'EMPTY',
      });
      continue;
    }

    // 2. Kiểm tra giới hạn số từ (Word Limit Validator) cho các dạng điền từ
    const limitCheck = validateWordLimit(trimmedInput, q.wordLimitRule);
    if (!limitCheck.valid) {
      results.push({
        questionId: q.id,
        questionNumber: q.questionNumber,
        sectionOrder: q.sectionOrder,
        groupType: q.groupType,
        studentAnswer: rawStudentInput,
        normalizedStudentAnswer: normalizeCanonicalString(trimmedInput),
        acceptedAnswers: q.acceptedAnswers,
        isCorrect: false,
        awardedPoints: 0,
        failureReason: limitCheck.reason,
      });
      continue;
    }

    // 3. Chuẩn hóa câu trả lời của học viên và tập hợp đáp án đúng
    const normalizedStudent = normalizeCanonicalString(trimmedInput);
    const expandedAcceptedSet = new Set<string>();

    for (const pattern of q.acceptedAnswers) {
      const variants = expandOptionalParentheses(pattern);
      for (const v of variants) {
        expandedAcceptedSet.add(normalizeCanonicalString(v));
      }
    }

    let isCorrect = expandedAcceptedSet.has(normalizedStudent);

    // Nếu là MCQ_MULTIPLE (VD: Q19-20), đảm bảo học viên không điền cùng 1 chữ cái 'A' cho cả Q19 và Q20
    if (isCorrect && q.multiSelectGroupKey) {
      const usedSet = usedMultiSelectAnswers.get(q.multiSelectGroupKey) ?? new Set<string>();
      if (usedSet.has(normalizedStudent)) {
        isCorrect = false;
      } else {
        usedSet.add(normalizedStudent);
        usedMultiSelectAnswers.set(q.multiSelectGroupKey, usedSet);
      }
    }

    if (isCorrect) {
      rawScore += qPoints;
      sectionBreakdown[q.sectionOrder].correct += 1;
      typeBreakdown[q.groupType].correct += 1;
    }

    results.push({
      questionId: q.id,
      questionNumber: q.questionNumber,
      sectionOrder: q.sectionOrder,
      groupType: q.groupType,
      studentAnswer: rawStudentInput,
      normalizedStudentAnswer: normalizedStudent,
      acceptedAnswers: q.acceptedAnswers,
      isCorrect,
      awardedPoints: isCorrect ? qPoints : 0,
      failureReason: isCorrect ? null : 'MISMATCH',
    });
  }

  // Tính phần trăm chính xác theo Section và theo Dạng câu hỏi
  for (const secKey of Object.keys(sectionBreakdown)) {
    const item = sectionBreakdown[Number(secKey)];
    item.accuracyPercent = item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0;
  }
  for (const typeKey of Object.keys(typeBreakdown)) {
    const item = typeBreakdown[typeKey];
    item.accuracyPercent = item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0;
  }

  const bandScore = convertRawScoreToIeltsBand(rawScore, skill);
  const accuracyPercent = maxRawScore > 0 ? Math.round((rawScore / maxRawScore) * 100) : 0;

  return {
    rawScore,
    maxRawScore,
    bandScore,
    accuracyPercent,
    sectionBreakdown,
    typeBreakdown,
    results,
  };
}
```
