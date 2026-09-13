import React from 'react';
import { 
  Mic, MicOff, Video, VideoOff, MonitorUp, PhoneOff, 
  CircleDot, StopCircle, Hand, Palette, Info 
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
  onLeave: () => void;
}

export const ControlBar: React.FC<ControlBarProps> = ({
  isMicOn, isCamOn, isScreenSharing, isRecording, isTeacher,
  isHandRaised, isWhiteboardOpen,
  onToggleMic, onToggleCam, onToggleScreenShare, onToggleRecord,
  onToggleRaiseHand, onToggleWhiteboard, onOpenInfo, onLeave
}) => {
  return (
    <div className="h-20 bg-slate-900 border-t border-slate-800 flex items-center justify-between px-6 shrink-0 z-20">
      {/* Left side: Info */}
      <div className="flex items-center gap-2">
        {onOpenInfo && (
          <button
            onClick={onOpenInfo}
            className="p-2.5 rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            title="Thông tin phòng họp"
          >
            <Info className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Middle: Main Action Buttons */}
      <div className="flex items-center gap-3">
        {/* Mic */}
        <Button 
          variant="ghost"
          className={`w-12 h-12 rounded-full flex items-center justify-center p-0 ${isMicOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-danger-500 text-white hover:bg-danger-600'}`}
          onClick={onToggleMic}
          title={isMicOn ? "Tắt micro" : "Bật micro"}
        >
          {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </Button>

        {/* Cam */}
        <Button 
          variant="ghost"
          className={`w-12 h-12 rounded-full flex items-center justify-center p-0 ${isCamOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-danger-500 text-white hover:bg-danger-600'}`}
          onClick={onToggleCam}
          title={isCamOn ? "Tắt camera" : "Bật camera"}
        >
          {isCamOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </Button>

        {/* Screen Share */}
        <Button 
          variant="ghost"
          className={`w-12 h-12 rounded-full flex items-center justify-center p-0 ${isScreenSharing ? 'bg-sky-500 text-white hover:bg-sky-600' : 'bg-slate-800 text-white hover:bg-slate-700'}`}
          onClick={onToggleScreenShare}
          title={isScreenSharing ? "Dừng chia sẻ màn hình" : "Chia sẻ màn hình"}
        >
          <MonitorUp className="w-5 h-5" />
        </Button>

        {/* Raise Hand */}
        {onToggleRaiseHand && (
          <Button
            variant="ghost"
            className={`w-12 h-12 rounded-full flex items-center justify-center p-0 transition-transform ${isHandRaised ? 'bg-amber-500 text-white hover:bg-amber-600 ring-4 ring-amber-500/30 scale-105' : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'}`}
            onClick={onToggleRaiseHand}
            title={isHandRaised ? "Hạ tay xuống" : "Giơ tay phát biểu"}
          >
            <Hand className="w-5 h-5" />
          </Button>
        )}

        {/* Whiteboard */}
        {onToggleWhiteboard && (
          <Button
            variant="ghost"
            className={`w-12 h-12 rounded-full flex items-center justify-center p-0 ${isWhiteboardOpen ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'}`}
            onClick={onToggleWhiteboard}
            title={isWhiteboardOpen ? "Đóng bảng trắng" : "Mở bảng trắng tương tác"}
          >
            <Palette className="w-5 h-5" />
          </Button>
        )}

        {/* Recording Button */}
        {onToggleRecord && (
          <Button 
            variant="ghost"
            className={`w-12 h-12 rounded-full flex items-center justify-center p-0 transition-all ${isRecording ? 'bg-rose-600 text-white hover:bg-rose-700 shadow-lg shadow-rose-600/30 animate-pulse' : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'}`}
            onClick={onToggleRecord}
            title={isRecording ? "Dừng ghi hình" : "Ghi hình cuộc họp"}
          >
            {isRecording ? <StopCircle className="w-5 h-5 text-white" /> : <CircleDot className="w-5 h-5 text-rose-400" />}
          </Button>
        )}
      </div>

      {/* Right side: Leave Meeting */}
      <div>
        <Button 
          className="h-11 px-6 rounded-full bg-danger-500 hover:bg-danger-600 text-white border-none font-medium shadow-md flex items-center gap-2"
          onClick={onLeave}
        >
          <PhoneOff className="w-4 h-4" />
          <span>Rời phòng</span>
        </Button>
      </div>
    </div>
  );
};
