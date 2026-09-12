import React from 'react';
import { Mic, MicOff, Video, VideoOff, MonitorUp, PhoneOff, CircleDot, StopCircle } from 'lucide-react';
import { Button } from '../ui/Button';

interface ControlBarProps {
  isMicOn: boolean;
  isCamOn: boolean;
  isScreenSharing: boolean;
  isRecording?: boolean;
  isTeacher?: boolean;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleScreenShare: () => void;
  onToggleRecord?: () => void;
  onLeave: () => void;
}

export const ControlBar: React.FC<ControlBarProps> = ({
  isMicOn, isCamOn, isScreenSharing, isRecording, isTeacher,
  onToggleMic, onToggleCam, onToggleScreenShare, onToggleRecord, onLeave
}) => {
  return (
    <div className="h-20 bg-slate-900 border-t border-slate-800 flex items-center justify-center gap-4 px-6 shrink-0">
      <Button 
        variant="ghost"
        className={`w-12 h-12 rounded-full flex items-center justify-center p-0 ${isMicOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-danger-500 text-white hover:bg-danger-600'}`}
        onClick={onToggleMic}
      >
        {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
      </Button>

      <Button 
        variant="ghost"
        className={`w-12 h-12 rounded-full flex items-center justify-center p-0 ${isCamOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-danger-500 text-white hover:bg-danger-600'}`}
        onClick={onToggleCam}
      >
        {isCamOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
      </Button>

      <Button 
        variant="ghost"
        className={`w-12 h-12 rounded-full flex items-center justify-center p-0 ${isScreenSharing ? 'bg-primary-500 text-white hover:bg-primary-600' : 'bg-slate-800 text-white hover:bg-slate-700'}`}
        onClick={onToggleScreenShare}
      >
        <MonitorUp className="w-5 h-5" />
      </Button>

      {isTeacher && (
        <Button 
          variant="ghost"
          className={`w-12 h-12 rounded-full flex items-center justify-center p-0 ${isRecording ? 'bg-danger-500 text-white hover:bg-danger-600 animate-pulse' : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'}`}
          onClick={onToggleRecord}
        >
          {isRecording ? <StopCircle className="w-5 h-5" /> : <CircleDot className="w-5 h-5" />}
        </Button>
      )}

      <div className="w-px h-8 bg-slate-800 mx-2"></div>

      <Button 
        className="h-12 px-6 rounded-full bg-danger-500 hover:bg-danger-600 text-white border-none font-medium"
        onClick={onLeave}
      >
        <PhoneOff className="w-5 h-5 mr-2" />
        Rời phòng
      </Button>
    </div>
  );
};
