import React, { useRef, useEffect } from 'react';
import { MicOff, Hand, Pin } from 'lucide-react';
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
      "relative bg-rose-50/40 rounded-2xl overflow-hidden aspect-video shadow-md h-full w-full group flex items-center justify-center border transition-all duration-300",
      isHandRaised ? "border-amber-400 ring-2 ring-amber-400/50 shadow-amber-500/10" : 
      isPinned ? "border-rose-400 ring-2 ring-rose-400/40 shadow-rose-500/10" : "border-rose-100/90 hover:border-rose-200"
    )}>
      {/* Top Controls Overlay on Hover */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between z-10 opacity-0 group-hover:opacity-100 transition-opacity">
        {onPin ? (
          <button
            onClick={onPin}
            className={cn(
              "p-1.5 rounded-lg text-xs font-semibold backdrop-blur-md transition-all flex items-center gap-1 shadow-sm",
              isPinned 
                ? "bg-rose-500 text-white shadow-rose-500/20" 
                : "bg-white/90 text-slate-700 hover:bg-white hover:text-rose-600 border border-rose-100"
            )}
            title={isPinned ? "Bỏ ghim tiêu điểm" : "Ghim video này làm tiêu điểm"}
          >
            <Pin className={cn("w-3.5 h-3.5", isPinned && "rotate-45")} />
            <span className="text-[10px] hidden sm:inline">{isPinned ? 'Đã ghim' : 'Ghim'}</span>
          </button>
        ) : <div />}

        {/* Hand Raised Banner */}
        {isHandRaised && (
          <div className="bg-amber-500 text-white font-bold px-2.5 py-1 rounded-full text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20 animate-bounce ml-auto">
            <Hand className="w-3.5 h-3.5" />
            <span>Giơ tay</span>
          </div>
        )}
      </div>

      {/* Persistent Hand Indicator when not hovered */}
      {isHandRaised && (
        <div className="group-hover:hidden absolute top-2.5 right-2.5 bg-amber-500 text-white font-bold px-2 py-0.5 rounded-full text-[11px] flex items-center gap-1 shadow-md shadow-amber-500/20 animate-bounce z-10">
          <Hand className="w-3 h-3" />
          <span>Giơ tay</span>
        </div>
      )}

      {/* Video Content */}
      {isVideoOff || !stream ? (
        <div className="flex flex-col items-center justify-center gap-2.5 select-none p-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-tr from-rose-200 via-pink-100 to-rose-100 rounded-full flex items-center justify-center text-rose-700 font-bold text-xl sm:text-2xl shadow-sm ring-4 ring-rose-100/80">
            {name ? name.substring(0, 2).toUpperCase() : 'U'}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-400"></span>
            <p className="text-slate-500 text-xs font-medium">Camera đang tắt</p>
          </div>
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={cn("w-full h-full object-cover bg-black", isLocal && "scale-x-[-1]")}
        />
      )}
      
      {/* Participant Label & Role */}
      <div className="absolute bottom-2.5 left-2.5 bg-white/90 backdrop-blur-md px-2.5 py-1.5 rounded-xl text-slate-800 text-xs font-semibold flex items-center gap-2 border border-rose-100 shadow-md max-w-[85%] truncate">
        <span className="truncate">{name} {isLocal && '(Bạn)'}</span>
        {isTeacher ? (
          <span className="bg-rose-100 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0">
            GV
          </span>
        ) : (
          <span className="bg-slate-100 text-slate-600 px-1 py-0.5 rounded text-[9px] shrink-0 font-medium">
            HV
          </span>
        )}
        {isMuted && <MicOff className="w-3.5 h-3.5 text-danger-500 shrink-0" />}
      </div>
    </div>
  );
};
