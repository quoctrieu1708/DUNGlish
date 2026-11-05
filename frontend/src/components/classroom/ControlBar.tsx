import React from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  Hand,
  Edit3,
  MessageSquare,
  Info,
  Settings,
} from 'lucide-react';

interface ControlBarProps {
  isMicOn: boolean;
  isCamOn: boolean;
  isScreenSharing: boolean;
  isRecording?: boolean;
  recordingDurationFormatted?: string;
  isTeacher?: boolean;
  isHandRaised?: boolean;
  isWhiteboardOpen?: boolean;
  isChatOpen?: boolean;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleScreenShare: () => void;
  onToggleRecord?: () => void;
  onToggleRaiseHand?: () => void;
  onToggleWhiteboard?: () => void;
  onToggleChat?: () => void;
  onOpenInfo?: () => void;
  onOpenSettings?: () => void;
  onLeave: () => void;
}

export const ControlBar: React.FC<ControlBarProps> = ({
  isMicOn,
  isCamOn,
  isScreenSharing,
  isRecording,
  recordingDurationFormatted = '00:45',
  isHandRaised,
  isWhiteboardOpen,
  isChatOpen,
  onToggleMic,
  onToggleCam,
  onToggleScreenShare,
  onToggleRecord,
  onToggleRaiseHand,
  onToggleWhiteboard,
  onToggleChat,
  onOpenInfo,
  onOpenSettings,
  onLeave,
}) => {
  return (
    <div className="w-full flex items-center justify-center shrink-0 z-20 pt-1 pb-1" data-node-id="10:327">
      <div
        className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] px-3 sm:px-4 py-2.5 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] flex items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-hide max-w-full"
        data-node-id="10:328"
      >
        {/* Mic (Figma 10:329) */}
        <button
          type="button"
          onClick={onToggleMic}
          title={isMicOn ? 'Tắt micro (Ctrl+Space)' : 'Bật micro (Ctrl+Space)'}
          className={`w-[44px] h-[44px] sm:w-[48px] sm:h-[48px] rounded-[24px] flex items-center justify-center shrink-0 transition-all ${
            isMicOn
              ? 'bg-[#8B5CF6] text-white shadow-[0px_8px_24px_0px_rgba(139,92,246,0.42)] hover:bg-[#7544E6]'
              : 'bg-[#EF4444] text-white shadow-[0px_8px_16px_0px_rgba(239,68,68,0.35)] hover:bg-[#DC2626]'
          }`}
        >
          {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </button>

        {/* Camera (Figma 10:335) */}
        <button
          type="button"
          onClick={onToggleCam}
          title={isCamOn ? 'Tắt camera (Ctrl+V)' : 'Bật camera (Ctrl+V)'}
          className={`w-[44px] h-[44px] sm:w-[48px] sm:h-[48px] rounded-[24px] flex items-center justify-center shrink-0 transition-all ${
            isCamOn
              ? 'bg-[#8B5CF6] text-white shadow-[0px_8px_24px_0px_rgba(139,92,246,0.42)] hover:bg-[#7544E6]'
              : 'bg-[#EF4444] text-white shadow-[0px_8px_16px_0px_rgba(239,68,68,0.35)] hover:bg-[#DC2626]'
          }`}
        >
          {isCamOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </button>

        {/* Screen Share (Figma 10:340) */}
        <button
          type="button"
          onClick={onToggleScreenShare}
          title={isScreenSharing ? 'Dừng chia sẻ màn hình' : 'Chia sẻ màn hình'}
          className={`w-[44px] h-[44px] sm:w-[48px] sm:h-[48px] rounded-[24px] flex items-center justify-center shrink-0 transition-all ${
            isScreenSharing
              ? 'bg-[#38BDF8] text-white shadow-[0px_8px_20px_0px_rgba(56,189,248,0.4)]'
              : 'bg-[rgba(139,92,246,0.14)] border border-[#D8C6FF] text-[#5F34C7] hover:bg-[rgba(139,92,246,0.22)]'
          }`}
        >
          <MonitorUp className="w-5 h-5" />
        </button>

        {/* Raise Hand (Figma 10:346) */}
        {onToggleRaiseHand && (
          <button
            type="button"
            onClick={onToggleRaiseHand}
            title={isHandRaised ? 'Hạ tay xuống' : 'Giơ tay phát biểu'}
            className={`w-[44px] h-[44px] sm:w-[48px] sm:h-[48px] rounded-[24px] flex items-center justify-center shrink-0 transition-all ${
              isHandRaised
                ? 'bg-[#F59E0B] text-white shadow-[0px_8px_20px_0px_rgba(245,158,11,0.4)]'
                : 'bg-[rgba(139,92,246,0.14)] border border-[#D8C6FF] text-[#5F34C7] hover:bg-[rgba(139,92,246,0.22)]'
            }`}
          >
            <Hand className="w-5 h-5" />
          </button>
        )}

        {/* Whiteboard (Figma 10:353) */}
        {onToggleWhiteboard && (
          <button
            type="button"
            onClick={onToggleWhiteboard}
            title={isWhiteboardOpen ? 'Đóng bảng trắng' : 'Mở bảng trắng tương tác'}
            className={`w-[44px] h-[44px] sm:w-[48px] sm:h-[48px] rounded-[24px] flex items-center justify-center shrink-0 transition-all ${
              isWhiteboardOpen
                ? 'bg-[#8B5CF6] text-white shadow-[0px_8px_24px_0px_rgba(139,92,246,0.42)]'
                : 'bg-[rgba(139,92,246,0.14)] border border-[#D8C6FF] text-[#5F34C7] hover:bg-[rgba(139,92,246,0.22)]'
            }`}
          >
            <Edit3 className="w-5 h-5" />
          </button>
        )}

        {/* REC Pill (Figma 10:357) */}
        {onToggleRecord && (
          <button
            type="button"
            onClick={onToggleRecord}
            title={isRecording ? 'Dừng ghi hình' : 'Ghi hình cuộc họp'}
            className={`h-[44px] sm:h-[48px] px-3.5 sm:px-4 rounded-[24px] flex items-center gap-2 shrink-0 transition-all ${
              isRecording
                ? 'bg-[rgba(239,68,68,0.14)] text-[#2B1F4B] hover:bg-[rgba(239,68,68,0.22)]'
                : 'bg-[rgba(139,92,246,0.14)] border border-[#D8C6FF] text-[#5F34C7] hover:bg-[rgba(139,92,246,0.22)]'
            }`}
          >
            <span
              className={`w-3 h-3 rounded-full shrink-0 ${
                isRecording ? 'bg-[#EF4444] animate-pulse' : 'bg-[#6A5E8E]'
              }`}
            />
            <span className="text-[13px] sm:text-[14px] font-semibold whitespace-nowrap">
              {isRecording ? `REC ${recordingDurationFormatted}` : 'Ghi hình'}
            </span>
          </button>
        )}

        {/* Chat Toggle Button (Figma 10:360) */}
        {onToggleChat && (
          <button
            type="button"
            onClick={onToggleChat}
            title="Trò chuyện trong phòng"
            className={`w-[44px] h-[44px] sm:w-[48px] sm:h-[48px] rounded-[24px] flex items-center justify-center shrink-0 transition-all ${
              isChatOpen
                ? 'bg-[#8B5CF6] text-white shadow-[0px_8px_24px_0px_rgba(139,92,246,0.42)]'
                : 'bg-[rgba(139,92,246,0.14)] border border-[#D8C6FF] text-[#5F34C7] hover:bg-[rgba(139,92,246,0.22)]'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
          </button>
        )}

        {/* Device Settings */}
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            title="Cài đặt Micro, Loa & Camera"
            className="w-[44px] h-[44px] sm:w-[48px] sm:h-[48px] rounded-[24px] bg-[rgba(139,92,246,0.14)] border border-[#D8C6FF] text-[#5F34C7] hover:bg-[rgba(139,92,246,0.22)] flex items-center justify-center shrink-0 transition-all"
          >
            <Settings className="w-5 h-5" />
          </button>
        )}

        {/* Room Info */}
        {onOpenInfo && (
          <button
            type="button"
            onClick={onOpenInfo}
            title="Thông tin phòng họp"
            className="hidden sm:flex w-[48px] h-[48px] rounded-[24px] bg-[rgba(139,92,246,0.14)] border border-[#D8C6FF] text-[#5F34C7] hover:bg-[rgba(139,92,246,0.22)] items-center justify-center shrink-0 transition-all"
          >
            <Info className="w-5 h-5" />
          </button>
        )}

        {/* Vertical Divider (Figma 10:364) */}
        <div className="w-px h-8 bg-[#D8C6FF] shrink-0" />

        {/* Leave Room Button (Figma 10:365) */}
        <button
          type="button"
          onClick={onLeave}
          className="bg-[#EF4444] hover:bg-[#DC2626] text-white font-semibold text-[14px] leading-[20px] px-4 sm:px-[22px] py-3 rounded-[12px] shrink-0 transition-all shadow-[0px_8px_16px_0px_rgba(239,68,68,0.3)] whitespace-nowrap"
        >
          Rời phòng
        </button>
      </div>
    </div>
  );
};
