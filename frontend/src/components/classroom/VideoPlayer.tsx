import React, { useRef, useEffect } from 'react';
import { MicOff, Hand, Pin, Maximize2, Shield } from 'lucide-react';
import { cn } from '../../utils/cn';

interface VideoPlayerProps {
  stream: MediaStream | null;
  name: string;
  isMuted?: boolean;
  isVideoOff?: boolean;
  isLocal?: boolean;
  isHandRaised?: boolean;
  isPinned?: boolean;
  role?: string;
  onPin?: () => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ 
  stream, name, isMuted, isVideoOff, isLocal, isHandRaised, isPinned, role, onPin 
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const isTeacher = role === 'TEACHER';

  return (
    <div className={cn(
      "relative bg-slate-900 rounded-2xl overflow-hidden aspect-video shadow-lg h-full w-full group flex items-center justify-center border transition-all duration-300",
      isHandRaised ? "border-amber-500 ring-2 ring-amber-500/50" : 
      isPinned ? "border-primary-500 ring-2 ring-primary-500/40" : "border-slate-800 hover:border-slate-700"
    )}>
      {/* Top Controls Overlay on Hover */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between z-10 opacity-0 group-hover:opacity-100 transition-opacity">
        {onPin ? (
          <button
            onClick={onPin}
            className={cn(
              "p-1.5 rounded-lg text-xs font-medium backdrop-blur-md transition-colors flex items-center gap-1 shadow-sm",
              isPinned ? "bg-primary-600 text-white" : "bg-slate-950/70 text-slate-300 hover:bg-slate-800 hover:text-white"
            )}
            title={isPinned ? "Bỏ ghim tiêu điểm" : "Ghim video này làm tiêu điểm"}
          >
            <Pin className={cn("w-3.5 h-3.5", isPinned && "rotate-45")} />
            <span className="text-[10px] hidden sm:inline">{isPinned ? 'Đã ghim' : 'Ghim'}</span>
          </button>
        ) : <div />}

        {/* Hand Raised Banner */}
        {isHandRaised && (
          <div className="bg-amber-500 text-slate-950 font-bold px-2.5 py-1 rounded-full text-xs flex items-center gap-1.5 shadow-lg animate-bounce ml-auto">
            <Hand className="w-3.5 h-3.5" />
            <span>Giơ tay</span>
          </div>
        )}
      </div>

      {/* Persistent Hand Indicator when not hovered */}
      {isHandRaised && (
        <div className="group-hover:hidden absolute top-2.5 right-2.5 bg-amber-500 text-slate-950 font-bold px-2 py-0.5 rounded-full text-[11px] flex items-center gap-1 shadow-lg animate-bounce z-10">
          <Hand className="w-3 h-3" />
          <span>Giơ tay</span>
        </div>
      )}

      {/* Video Content */}
      {isVideoOff || !stream ? (
        <div className="flex flex-col items-center justify-center gap-3 select-none">
          <div className="w-20 h-20 bg-gradient-to-tr from-slate-800 to-slate-700 rounded-full flex items-center justify-center text-white font-bold text-2xl shadow-inner ring-4 ring-slate-800/80">
            {name ? name.substring(0, 2).toUpperCase() : 'U'}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-500"></span>
            <p className="text-slate-400 text-xs font-medium">Camera đang tắt</p>
          </div>
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={cn("w-full h-full object-cover", isLocal && "scale-x-[-1]")}
        />
      )}
      
      {/* Participant Label & Role */}
      <div className="absolute bottom-2.5 left-2.5 bg-slate-950/75 backdrop-blur-md px-2.5 py-1.5 rounded-xl text-white text-xs font-medium flex items-center gap-2 border border-slate-800/80 shadow-md max-w-[85%] truncate">
        <span className="truncate">{name} {isLocal && '(Bạn)'}</span>
        {isTeacher ? (
          <span className="bg-teal-500/20 text-teal-300 border border-teal-500/40 px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0">
            GV
          </span>
        ) : (
          <span className="bg-slate-800 text-slate-300 px-1 py-0.5 rounded text-[9px] shrink-0">
            HV
          </span>
        )}
        {isMuted && <MicOff className="w-3.5 h-3.5 text-danger-400 shrink-0" />}
      </div>
    </div>
  );
};
