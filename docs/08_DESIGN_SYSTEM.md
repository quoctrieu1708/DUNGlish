# HỆ THỐNG THIẾT KẾ UI/UX (DESIGN SYSTEM)
## DUNGlish · Glass Violet v1.0 (60-30-10 Rule)

> **Figma Source of Truth:**
> - **Moodboard & Tokens (`4:2`):** [DungLish — Moodboard 60-30-10](https://www.figma.com/design/6V4vYDVrloKt0WMmDolYfI/DungLish?node-id=4-2)
> - **Component Library (`3:2` / `6:2`):** [DungLish — Component Library](https://www.figma.com/design/6V4vYDVrloKt0WMmDolYfI/DungLish?node-id=3-2)
> - **Screens (`3:3`):** [DungLish — 29 Desktop, 6 Mobile & 8 Modals](https://www.figma.com/design/6V4vYDVrloKt0WMmDolYfI/DungLish?node-id=3-3)

---

## 1. Triết Lý Thiết Kế: Glass Violet · 60-30-10

Hệ thống giao diện **DUNGlish Glass Violet v1.0** kết hợp phong cách **Translucent Lavender Glassmorphism** (`backdrop-blur: 12px` đến `20px`) với tỷ lệ phân bổ màu sắc **60-30-10** chuẩn mực:

| Tỷ lệ | Vai trò | Token & Mã màu | Ứng dụng thực tế |
| :--- | :--- | :--- | :--- |
| **60% Base** | Nền & Bề mặt kính (Lavender Mist + White Glass) | `#F4EFFF` (`--base-60-mist`), `rgba(255,255,255,0.78)` (`--glass-fill-strong`), viền `rgba(255,255,255,0.85)` (`1.5px`) | Nền trang `bg-gradient-to-b from-white to-[#F4EFFF]`, các khối nổi (ambient blobs), Card kính mờ, Sidebar nổi, Header & Bảng dữ liệu. |
| **30% Primary** | Tím Violet Chủ Đạo (Interactive & Hierarchy) | `#8B5CF6` (`500`), `#7544E6` (`600`), `#5F34C7` (`700`), `#2B1F4B` (`Ink Primary`) | Nút bấm chính, mục điều hướng đang chọn, tiêu đề phân cấp, nhãn trạng thái chính, khung viền câu hỏi đang chọn. |
| **10% Accent** | Xanh Sky & Semantic (Highlights & Live Badges) | `#38BDF8` (`Sky 400`), `#1FA6E8` (`Sky 500`), `#10B981` (`Success`), `#F59E0B` (`Warning`), `#EF4444` (`Danger`) | Gradient chuyển sắc `135deg (#8B5CF6 → #38BDF8)`, huy hiệu `LIVE`, thanh tiến độ hoàn thành, cảnh báo vi phạm phòng thi. |

---

## 2. Hệ Thống Token Màu Sắc (Color Tokens)

### 2.1. Bảng màu Violet Chủ Đạo (`primary`) & Sky Accent (`accent`)
- **Primary Scale (`primary-50` → `primary-700`):**
  - `50`: `#F3EEFF`
  - `100`: `#E9DFFF`
  - `200`: `#D8C6FF`
  - `300`: `#BFA3FF`
  - `400`: `#A47FFB`
  - `500`: `#8B5CF6` *(Main Brand Violet)*
  - `600`: `#7544E6` *(Hover / Active)*
  - `700`: `#5F34C7` *(Deep Violet Text)*
- **Accent Sky Scale (`accent`):**
  - `100`: `#D9F2FE`
  - `400`: `#38BDF8`
  - `500`: `#1FA6E8`
- **Typography Ink (`ink`):**
  - `ink.primary`: `#2B1F4B` (Tiêu đề & nội dung chính)
  - `ink.secondary`: `#6A5E8E` ( Phụ đề & mô tả)
  - `ink.muted`: `#9A90B8` (Placeholder & nhãn phụ)

### 2.2. Hiệu Ứng Kính Mờ (Glassmorphism Elevation)
```css
--base-60-mist: #F4EFFF;
--glass-fill: rgba(255, 255, 255, 0.58);
--glass-fill-strong: rgba(255, 255, 255, 0.78);
--glass-stroke: rgba(255, 255, 255, 0.85);
--glass-shadow: 0px 10px 32px 0px rgba(139, 92, 246, 0.16);
--glow-primary: 0px 8px 20px 0px rgba(139, 92, 246, 0.35);
```

---

## 3. Typography (Inter Display & Sans)

Toàn bộ ứng dụng sử dụng phông chữ **Inter** (hỗ trợ đầy đủ dấu tiếng Việt) và **JetBrains Mono** cho bộ đếm giờ thi / mã phòng họp:

| Cấp độ | Kích thước / Line-height | Độ đậm | Màu sắc mặc định |
| :--- | :--- | :--- | :--- |
| **Display / Hero** | `36px / 44px` (`-0.8px`) | `800 (ExtraBold)` | `#2B1F4B` |
| **H1 · Tiêu đề trang** | `26px / 34px` (`-0.5px`) | `800 (ExtraBold)` | `#2B1F4B` |
| **H2 · Tiêu đề khu vực** | `20px / 28px` (`-0.3px`) | `700 (Bold)` | `#2B1F4B` |
| **H3 · Tiêu đề thẻ** | `16px / 24px` | `700 (Bold)` | `#2B1F4B` |
| **Body · Nội dung chuẩn** | `14px / 20px` | `500–600` | `#2B1F4B` / `#6A5E8E` |
| **Caption / Badge** | `11px–12px / 16px` | `600–700` | `#5F34C7` / `#9A90B8` |

---

## 4. Thư Viện Component Cốt Lõi (`frontend/src/components/ui/`)

1. **[`Button.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Button.tsx):**
   - `primary`: Gradient `135deg (#8B5CF6 → #6D3DF2)` + bóng `0 8px 20px rgba(139,92,246,0.35)`.
   - `secondary`: Nền `rgba(139,92,246,0.14)`, viền `rgba(139,92,246,0.38)`, chữ `#5F34C7`.
   - `ghost`: Trong suốt, chữ `#6A5E8E`, hover `rgba(139,92,246,0.1)`.
   - `danger`: Gradient `135deg (#EF4444 → #DC2626)`.
   - `accent`: Gradient `135deg (#38BDF8 → #8B5CF6)`.
2. **[`Badge.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Badge.tsx):**
   - Hỗ trợ các biến thể `primary` (Violet), `accent` (Sky), `success` (Emerald), `warning` (Amber), `danger` (Rose) dạng viên thuốc (`rounded-full`).
3. **[`Card.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Card.tsx):**
   - Khung kính mờ `rounded-[22px] bg-[rgba(255,255,255,0.78)] backdrop-blur-[12px] border-[1.5px] border-[rgba(255,255,255,0.85)] shadow-[0_10px_32px_rgba(139,92,246,0.16)]`.
4. **[`Input.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Input.tsx), [`Modal.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Modal.tsx), [`Tabs.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Tabs.tsx), [`Table.tsx`](file:///d:/ProjectLearn/frontend/src/components/ui/Table.tsx):**
   - Đồng bộ bo góc `14px–24px`, viền kính trắng và hiệu ứng focus tím `#8B5CF6`.

---

## 5. Ánh Xạ Màn Hình Figma Sang Codebase

- **Bố cục tổng thể (`AppLayout`, `Sidebar`, `Header`):**
  - [`AppLayout.tsx`](file:///d:/ProjectLearn/frontend/src/components/layout/AppLayout.tsx), [`Sidebar.tsx`](file:///d:/ProjectLearn/frontend/src/components/layout/Sidebar.tsx), [`Header.tsx`](file:///d:/ProjectLearn/frontend/src/components/layout/Header.tsx)
- **Xác thực (`01 · Login` — Node `9:132`):**
  - [`LoginPage.tsx`](file:///d:/ProjectLearn/frontend/src/pages/auth/LoginPage.tsx)
- **Bảng điều khiển (`02 · Student`, `09 · Teacher`, `05 · Admin` — Nodes `8:2`, `18:581`, `13:233`):**
  - [`StudentDashboard.tsx`](file:///d:/ProjectLearn/frontend/src/pages/student/StudentDashboard.tsx), [`TeacherDashboard.tsx`](file:///d:/ProjectLearn/frontend/src/pages/teacher/TeacherDashboard.tsx), [`AdminDashboard.tsx`](file:///d:/ProjectLearn/frontend/src/pages/admin/AdminDashboard.tsx)
- **Phòng học trực tuyến & Meet Hub (`03 · Online Classroom` Node `10:156`, `25 · Meet Hub` Node `35:2342`):**
  - [`OnlineClassroom.tsx`](file:///d:/ProjectLearn/frontend/src/pages/classroom/OnlineClassroom.tsx), [`MeetHub.tsx`](file:///d:/ProjectLearn/frontend/src/pages/meet/MeetHub.tsx), [`VideoPlayer.tsx`](file:///d:/ProjectLearn/frontend/src/components/classroom/VideoPlayer.tsx), [`ControlBar.tsx`](file:///d:/ProjectLearn/frontend/src/components/classroom/ControlBar.tsx), [`ChatPanel.tsx`](file:///d:/ProjectLearn/frontend/src/components/classroom/ChatPanel.tsx)
- **Phòng thi trực tuyến (`04 · Take Exam` — Node `11:228`):**
  - [`TakeExam.tsx`](file:///d:/ProjectLearn/frontend/src/pages/student/TakeExam.tsx), [`MultipleChoice.tsx`](file:///d:/ProjectLearn/frontend/src/components/exam/MultipleChoice.tsx), [`ExamTimer.tsx`](file:///d:/ProjectLearn/frontend/src/components/exam/ExamTimer.tsx)
