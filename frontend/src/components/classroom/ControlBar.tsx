import React from 'react';
import { 
  Mic, MicOff, Video, VideoOff, MonitorUp, PhoneOff, 
  CircleDot, StopCircle, Hand, Palette, Info, Settings 
} from 'lucide-react';
import { Button } from '../ui/Button';

interface ControlBarProps {
  isMicOn: boolean;
  isCamOn: boolean;
  isScreenSharing: boolean;
  isRecording?: boolean;
  isTeacher?: boolean;
  isHandRaised?: boolean;
  isWhiteboardOpen?: boolean;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleScreenShare: () => void;
  onToggleRecord?: () => void;
  onToggleRaiseHand?: () => void;
  onToggleWhiteboard?: () => void;
  onOpenInfo?: () => void;
  onOpenSettings?: () => void;
  onLeave: () => void;
}

export const ControlBar: React.FC<ControlBarProps> = ({
  isMicOn, isCamOn, isScreenSharing, isRecording, isTeacher,
  isHandRaised, isWhiteboardOpen,
  onToggleMic, onToggleCam, onToggleScreenShare, onToggleRecord,
  onToggleRaiseHand, onToggleWhiteboard, onOpenInfo, onOpenSettings, onLeave
}) => {
  return (
    <div className="h-16 sm:h-20 bg-white/95 backdrop-blur-md border-t border-slate-200 flex items-center justify-between px-2 sm:px-6 shrink-0 z-20 shadow-lg gap-1.5 sm:gap-3">
      {/* Left side: Info button */}
      <div className="flex items-center shrink-0">
        {onOpenInfo && (
          <button
            onClick={onOpenInfo}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100/90 hover:bg-purple-50 text-slate-600 hover:text-purple-700 border border-slate-200/80 transition-colors shadow-xs flex items-center justify-center"
            title="Thông tin phòng họp"
          >
            <Info className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        )}
      </div>

      {/* Middle: Main Action Buttons (scrollable horizontally on ultra-narrow mobile) */}
      <div className="flex items-center gap-1 sm:gap-2.5 overflow-x-auto no-scrollbar py-1 max-w-[calc(100vw-130px)] sm:max-w-none">
        {/* Mic */}
        <Button 
          variant="ghost"
          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center p-0 shrink-0 transition-all ${
            isMicOn 
              ? 'bg-slate-100/90 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200/80 shadow-xs' 
              : 'bg-rose-500 text-white hover:bg-rose-600 shadow-md shadow-rose-500/20'
          }`}
          onClick={onToggleMic}
          title={isMicOn ? "Tắt micro (Ctrl+Space)" : "Bật micro (Ctrl+Space)"}
        >
          {isMicOn ? <Mic className="w-4 h-4 sm:w-5 sm:h-5" /> : <MicOff className="w-4 h-4 sm:w-5 sm:h-5" />}
        </Button>

        {/* Cam */}
        <Button 
          variant="ghost"
          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center p-0 shrink-0 transition-all ${
            isCamOn 
              ? 'bg-slate-100/90 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200/80 shadow-xs' 
              : 'bg-rose-500 text-white hover:bg-rose-600 shadow-md shadow-rose-500/20'
          }`}
          onClick={onToggleCam}
          title={isCamOn ? "Tắt camera (Ctrl+V)" : "Bật camera (Ctrl+V)"}
        >
          {isCamOn ? <Video className="w-4 h-4 sm:w-5 sm:h-5" /> : <VideoOff className="w-4 h-4 sm:w-5 sm:h-5" />}
        </Button>

        {/* Screen Share */}
        <Button 
          variant="ghost"
          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center p-0 shrink-0 transition-all ${
            isScreenSharing 
              ? 'bg-sky-500 text-white hover:bg-sky-600 shadow-md shadow-sky-500/20' 
              : 'bg-slate-100/90 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200/80 shadow-xs'
          }`}
          onClick={onToggleScreenShare}
          title={isScreenSharing ? "Dừng chia sẻ màn hình" : "Chia sẻ màn hình"}
        >
          <MonitorUp className="w-4 h-4 sm:w-5 sm:h-5" />
        </Button>

        {/* Raise Hand */}
        {onToggleRaiseHand && (
          <Button
            variant="ghost"
            className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center p-0 shrink-0 transition-all ${
              isHandRaised 
                ? 'bg-amber-500 text-white hover:bg-amber-600 ring-4 ring-amber-500/30 scale-105 shadow-md shadow-amber-500/20' 
                : 'bg-slate-100/90 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200/80 shadow-xs'
            }`}
            onClick={onToggleRaiseHand}
            title={isHandRaised ? "Hạ tay xuống" : "Giơ tay phát biểu"}
          >
            <Hand className="w-4 h-4 sm:w-5 sm:h-5" />
          </Button>
        )}

        {/* Whiteboard */}
        {onToggleWhiteboard && (
          <Button
            variant="ghost"
            className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center p-0 shrink-0 transition-all ${
              isWhiteboardOpen 
                ? 'bg-purple-600 text-white hover:bg-purple-700 shadow-md shadow-purple-600/20' 
                : 'bg-slate-100/90 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200/80 shadow-xs'
            }`}
            onClick={onToggleWhiteboard}
            title={isWhiteboardOpen ? "Đóng bảng trắng" : "Mở bảng trắng tương tác"}
          >
            <Palette className="w-4 h-4 sm:w-5 sm:h-5" />
          </Button>
        )}

        {/* Recording Button */}
        {onToggleRecord && (
          <Button 
            variant="ghost"
            className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center p-0 shrink-0 transition-all ${
              isRecording 
                ? 'bg-rose-600 text-white hover:bg-rose-700 shadow-md shadow-rose-600/30 animate-pulse' 
                : 'bg-slate-100/90 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200/80 shadow-xs'
            }`}
            onClick={onToggleRecord}
            title={isRecording ? "Dừng ghi hình" : "Ghi hình cuộc họp"}
          >
            {isRecording ? <StopCircle className="w-4 h-4 sm:w-5 sm:h-5 text-white" /> : <CircleDot className="w-4 h-4 sm:w-5 sm:h-5 text-rose-500" />}
          </Button>
        )}

        {/* Device Settings Button */}
        {onOpenSettings && (
          <Button 
            variant="ghost"
            className="w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center p-0 shrink-0 transition-all bg-slate-100/90 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200/80 shadow-xs"
            onClick={onOpenSettings}
            title="Cài đặt Micro, Loa & Camera"
          >
            <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-slate-700 hover:text-purple-600" />
          </Button>
        )}
      </div>

      {/* Right side: Leave Meeting */}
      <div className="shrink-0">
        <Button 
          className="h-9 sm:h-11 px-2.5 sm:px-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white border-none font-medium shadow-md shadow-rose-600/20 flex items-center gap-1.5 text-xs sm:text-sm"
          onClick={onLeave}
        >
          <PhoneOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline">Rời phòng</span>
          <span className="sm:hidden text-xs">Rời</span>
        </Button>
      </div>
    </div>
  );
};
