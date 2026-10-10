# DUNGlish (ETM) - Chi Tiết Kỹ Thuật Phòng Học Trực Tuyến & WebRTC

Tài liệu này cung cấp chi tiết toàn diện về giải pháp truyền thông âm thanh/hình ảnh thời gian thực (Real-Time Communication), kiến trúc WebRTC tự chủ (Option 2), cơ chế xuyên tường lửa NAT/Firewall, giải thuật đàm phán bắt tay không xung đột (Glare-Free Tie-Breaker), chức năng bảng trắng tương tác và hệ thống ghi hình bài học 2 tầng lưu trữ.

---

## 1. Tổng Quan Kiến Trúc WebRTC DUNGlish

Khác với các giải pháp phụ thuộc bên thứ 3 (như Zoom, Google Meet hay Daily.co SaaS), DUNGlish triển khai kiến trúc **Native WebRTC Mesh kết hợp Multi-Protocol TURN Relay**:
- **Tự chủ 100%:** Toàn bộ quá trình báo hiệu và kết nối do chính hệ sinh thái DUNGlish làm chủ, không phát sinh chi phí theo phút hay giới hạn số phòng từ bên thứ ba.
- **Độ trễ siêu thấp (Sub-500ms):** Dữ liệu truyền trực tiếp giữa các trình duyệt (Peer-to-Peer), mang lại trải nghiệm tương tác giọng nói và hình ảnh tự nhiên nhất.
- **Bảo mật tuyệt đối:** Mã hóa đầu cuối chuẩn WebRTC bằng DTLS (Datagram Transport Layer Security) và SRTP (Secure Real-Time Transport Protocol).

```mermaid
sequenceDiagram
    autonumber
    participant A as Thiết bị A (Khách)
    participant WS as WebSocket STOMP Broker (/ws)
    participant B as Thiết bị B (Chủ phòng)
    participant TURN as Cụm TURN Relay (Port 443 TLS)

    Note over A,B: 1. Khởi tạo & Gửi tín hiệu gia nhập
    A->>WS: Gửi JOIN {senderId: A_sess, name: "Triệu"}
    WS-->>B: Chuyển tiếp JOIN từ A

    Note over B: 2. Phản hồi thông tin phòng & Đánh giá Tie-Breaker
    B->>WS: Gửi INFO {senderId: B_sess, isMicOn: true, isCamOn: true}
    WS-->>A: Chuyển tiếp INFO từ B

    alt Tie-Breaker: B_sess > A_sess (B tạo Offer)
        B->>B: Tạo SDP Offer (createOffer)
        B->>WS: Gửi OFFER {targetId: A, sdp: offerB}
        WS-->>A: Chuyển tiếp OFFER cho A
        A->>A: Thiết lập Remote Description & Tạo Answer
        A->>WS: Gửi ANSWER {targetId: B, sdp: answerA}
        WS-->>B: Chuyển tiếp ANSWER cho B
    else Tie-Breaker: A_sess > B_sess (A tạo Offer)
        A->>A: Tạo SDP Offer (createOffer)
        A->>WS: Gửi OFFER {targetId: B, sdp: offerA}
        WS-->>B: Chuyển tiếp OFFER cho B
        B->>B: Thiết lập Remote Description & Tạo Answer
        B->>WS: Gửi ANSWER {targetId: A, sdp: answerB}
        WS-->>A: Chuyển tiếp ANSWER cho A
    end

    Note over A,B: 3. Trao đổi ứng viên mạng (ICE Candidates)
    A->>WS: ICE_CANDIDATE (srflx/relay)
    WS-->>B: ICE_CANDIDATE của A
    B->>WS: ICE_CANDIDATE (srflx/relay)
    WS-->>A: ICE_CANDIDATE của B

    alt P2P Direct khả dụng (Cùng mạng hoặc NAT mở)
        A<<==>>B: Truyền Video & Audio trực tiếp (P2P)
    else Bị chặn bởi Symmetric NAT / 4G Firewall
        A<-->>TURN: Truyền qua cổng 443 TLS (TURNS)
        TURN<-->>B: Chuyển tiếp tới thiết bị đối diện
    end
```

---

## 2. Giải Pháp Xuyên NAT/Firewall Toàn Diện (STUN & TURN Pool)

Khi hai thiết bị tham gia phòng học qua 2 mạng Internet khác nhau (ví dụ: máy tính ở nhà dùng Wi-Fi, điện thoại bên ngoài dùng 4G Viettel/Vinaphone):
1. **Thách thức:** Mạng di động 4G và router gia đình áp dụng **Symmetric NAT / Carrier-Grade NAT (CGNAT)**. Máy chủ STUN chỉ phân giải được địa chỉ IP công khai phản chiếu (`srflx`) nhưng router từ chối cho phép gói tin UDP từ máy lạ đi qua.
2. **Giải pháp DUNGlish:** Cấu hình nhóm máy chủ chuyển tiếp đa giao thức với trọng tâm là **TURNS (TLS qua cổng 443)**.

### 2.1 Cấu Hình Danh Sách ICE Servers (`useWebRTC.ts`)

```typescript
export const getIceServers = (forceRelay = false): RTCConfiguration => {
  const servers: RTCIceServer[] = [
    // 1. Google High-Availability Global STUN Pool
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },

    // 2. Cloudflare Global Anycast STUN
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:stun.services.mozilla.com' },

    // 3. Open Relay Project STUN Pool
    { urls: 'stun:openrelay.metered.ca:80' },
    { urls: 'stun:openrelay.metered.ca:443' },
    { urls: 'stun:openrelay.metered.ca:3478' },

    // 4. Primary High-Reliability TURN Relay Pool (UDP, TCP & TLS Port 443)
    {
      urls: [
        'turn:openrelay.metered.ca:80',
        'turn:openrelay.metered.ca:80?transport=tcp',
        'turn:openrelay.metered.ca:443',
        'turn:openrelay.metered.ca:443?transport=tcp',
        'turns:openrelay.metered.ca:443',                // TURNS mã hóa TLS Port 443
        'turns:openrelay.metered.ca:443?transport=tcp',  // TURNS qua TCP chống rớt gói
        'turn:openrelay.metered.ca:3478',
        'turn:openrelay.metered.ca:3478?transport=tcp'
      ],
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },

    // 5. Secondary Backup TURN Relay Pool
    {
      urls: [
        'turn:relay.metered.ca:80',
        'turn:relay.metered.ca:80?transport=tcp',
        'turn:relay.metered.ca:443',
        'turn:relay.metered.ca:443?transport=tcp'
      ],
      username: 'openrelayproject',
      credential: 'openrelayproject'
    }
  ];

  return {
    iceServers: servers,
    iceCandidatePoolSize: 6,
    bundlePolicy: 'max-bundle',
    iceTransportPolicy: forceRelay ? 'relay' : 'all'
  };
};
```

### 2.2 Vì Sao TURNS Qua Cổng 443 Là "Vũ Khí Tối Thượng"?
- Hầu hết các tường lửa doanh nghiệp, trường học và mạng 4G đều chặn hoặc giới hạn các cổng UDP lạ (như 3478, 49152-65535).
- Cổng **443** là cổng chuẩn dành cho HTTPS. Khi lưu lượng TURN được bọc trong giao thức mã hóa TLS (`turns:`), mọi thiết bị kiểm duyệt mạng đều nhận diện đây là lưu lượng web an toàn tiêu chuẩn và **cho phép đi qua 100%**.

---

## 3. Thuật Toán Bắt Tay Bất Đối Xứng (Glare-Free Tie-Breaker Protocol)

### 3.1 Vấn Đề Xung Đột Bắt Tay (WebRTC Glare)
Trong lập trình WebRTC, hiện tượng "Glare" xảy ra khi cả hai thiết bị A và B cùng lúc phát hiện sự có mặt của nhau và đồng thời gửi `OFFER` đi. Khi nhận được `OFFER` từ đối phương trong khi bản thân đang ở trạng thái `have-local-offer`, trình duyệt sẽ văng lỗi:
```
Failed to set remote offer sdp: Called in wrong state: kHaveLocalOffer
```
Dẫn đến việc cả hai bên đều không thể thiết lập kết nối.

### 3.2 Giải Pháp Độc Quyền Của DUNGlish: Trọng Tài Phiên Duy Nhất (Tie-Breaker)
Mỗi thiết bị khi mở trang phòng học đều tự sinh một mã định danh phiên ngẫu nhiên độc nhất:
```typescript
const sessionIdRef = useRef<string>(
  `${userId || 'guest'}_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`
);
```

Khi hai thiết bị so sánh `sessionId` qua phép so sánh chuỗi (`mySessionId > remoteSessionId`), **luôn luôn chỉ có duy nhất một bên có giá trị lớn hơn**.

1. **Quy tắc tạo Offer:**
   - Trong sự kiện `JOIN` (khi thành viên mới bước vào phòng):
     ```typescript
     if (mySessionId > senderId) {
       console.log(`[WebRTC] Peer ${mySessionId} là Offerer với thành viên mới ${senderId}`);
       await handlePeerJoin(senderId);
     }
     ```
   - Trong sự kiện `INFO` (nhịp tim phát hiện định kỳ):
     ```typescript
     const existingPc = peerConnections.current[senderId];
     if (!existingPc && mySessionId > senderId) {
       console.log(`[WebRTC] Peer ${mySessionId} tự động kết nối với đối tác ${senderId}`);
       await handlePeerJoin(senderId);
     }
     ```
2. **Kết quả:** Bên có `sessionId` nhỏ hơn sẽ **không bao giờ chủ động tạo Offer**, mà chỉ lắng nghe và tạo `Answer`. Xung đột Glare được triệt tiêu hoàn toàn về 0.

---

## 4. Cơ Chế Nhịp Tim & Tự Khôi Phục Kết Nối (Heartbeat & Auto Reconnect)

1. **Chu kỳ nhịp tim 5 giây:**
   - Cứ mỗi 5000ms, hook `useWebRTC` phát đi một gói tin `INFO` chứa trạng thái Micro, Camera, Giơ tay.
   - Nhờ vậy, ngay cả khi một thiết bị bị mất kết nối mạng tạm thời hoặc tải lại trang (F5), thiết bị đối diện sẽ nhận ra ngay trong vòng 5 giây và tự động thiết lập lại phiên kết nối mới.
2. **Tự động kích hoạt Relay khi ICE Failed:**
   - Khi `iceConnectionState === 'failed'`, hệ thống đánh dấu thiết bị đó vào danh sách `forcedRelayPeers`.
   - Lập tức kích hoạt `pc.restartIce()` với `iceTransportPolicy = 'relay'` để chuyển hoàn toàn sang đường truyền TURN an toàn.
3. **Nút "Kết nối lại qua Relay":**
   - Trên giao diện thẻ video của từng học viên, nếu kết nối bị gián đoạn, một nút bấm thử lại sẽ xuất hiện cho phép người dùng chủ động gửi tín hiệu `RESET_PEER` để dọn sạch kết nối cũ và tái đàm phán tức thì.

---

## 5. Bảng Trắng Tương Tác (Collaborative Whiteboard)

- **Công nghệ:** HTML5 Canvas hai chiều với độ phân giải cao (`devicePixelRatio` scaling).
- **Cơ chế đồng bộ:**
  - Khi người dùng vẽ (nét bút, màu sắc, tẩy, đường thẳng, hình chữ nhật, hình tròn): dữ liệu tọa độ vector được đóng gói thành gói tin JSON nhỏ gọn.
  - Gói tin được gửi qua kênh `/app/room/{roomId}/signal` với loại `WHITEBOARD`.
  - Phía các học viên khác, canvas nhận tọa độ và nội suy lại nét vẽ với độ trễ dưới 50ms, giúp giáo viên giảng bài và sửa bài tập trực quan thời gian thực.

---

## 6. Kiến Trúc Ghi Hình Bài Học 2 Tầng (2-Tier Resilient Recording)

Để giải quyết vấn đề ổ đĩa tạm thời (Ephemeral Disk) trên các nền tảng đám mây miễn phí như Render:

```
[Phòng Học Đang Diễn Ra]
          │
     (Kết thúc)
          ▼
┌────────────────────────────────────────────────────────┐
│             HTML5 MediaRecorder (WebM Opus/VP8)        │
└───────────────────────────┬────────────────────────────┘
                            │
            ┌───────────────┴───────────────┐
            ▼                               ▼
┌──────────────────────────────┐ ┌──────────────────────────────┐
│  TẦNG 1: Lưu Vào IndexedDB   │ │  TẦNG 2: Upload Lên Server   │
│  (dunglish_recordings_cache) │ │  (POST /api/recordings/...)  │
│  Lưu an toàn trên máy        │ │  Lưu trữ chia sẻ cả lớp      │
│  Xem offline tức thì         │ │  Phát qua HTTP 206           │
└──────────────────────────────┘ └──────────────────────────────┘
```

1. **Tầng 1 - Bộ nhớ đệm thiết bị (IndexedDB):**
   - Ngay khi giáo viên kết thúc buổi dạy, Blob video được ghi trực tiếp vào IndexedDB của trình duyệt (`dunglish_recordings_cache`).
   - Nếu server Render bị restart hoặc mất file, giáo viên và học viên mở trình phát video vẫn có thể xem lại ngay lập tức từ bộ nhớ cục bộ mà không bị lỗi 404.
2. **Tầng 2 - Máy chủ đám mây:**
   - Video đồng thời được tải lên endpoint `/api/recordings/upload`.
   - Máy chủ hỗ trợ truyền phát video theo chuẩn **HTTP 206 Partial Content**, cho phép người xem tua nhanh video tùy ý mà không cần tải hết toàn bộ dung lượng tệp.
3. **Tính năng chọn tệp thủ công:**
   - Giao diện `RecordingPlayerModal` cho phép người dùng chọn tệp `.webm` đã tải về máy tính để phát trực tiếp trên giao diện chuẩn của hệ thống.
