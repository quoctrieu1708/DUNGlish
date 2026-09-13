import React, { useRef, useEffect } from 'react';
import { MicOff, VideoOff, Hand } from 'lucide-react';
import { cn } from '../../utils/cn';

interface VideoPlayerProps {
  stream: MediaStream | null;
  name: string;
  isMuted?: boolean;
  isVideoOff?: boolean;
  isLocal?: boolean;
  isHandRaised?: boolean;
  role?: string;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ 
  stream, name, isMuted, isVideoOff, isLocal, isHandRaised, role 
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
      isHandRaised ? "border-amber-500 ring-2 ring-amber-500/50" : "border-slate-800"
    )}>
      {/* Hand Raised Banner / Indicator */}
      {isHandRaised && (
        <div className="absolute top-3 right-3 bg-amber-500 text-slate-950 font-bold px-2.5 py-1 rounded-full text-xs flex items-center gap-1.5 shadow-lg animate-bounce z-10">
          <Hand className="w-3.5 h-3.5" />
          <span>Giơ tay</span>
        </div>
      )}

      {/* Video Content */}
      {isVideoOff || !stream ? (
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-20 h-20 bg-gradient-to-tr from-slate-800 to-slate-700 rounded-full flex items-center justify-center text-white font-bold text-2xl shadow-inner ring-2 ring-slate-700">
            {name ? name.substring(0, 2).toUpperCase() : 'U'}
          </div>
          <p className="text-slate-400 text-xs font-medium">Camera đang tắt</p>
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
      
      {/* Participant Label */}
      <div className="absolute bottom-3 left-3 bg-slate-950/70 backdrop-blur-md px-3 py-1.5 rounded-lg text-white text-xs sm:text-sm font-medium flex items-center gap-2 border border-slate-800 shadow-sm max-w-[85%] truncate">
        <span className="truncate">{name} {isLocal && '(Bạn)'}</span>
        {isTeacher && (
          <span className="bg-teal-500/20 text-teal-300 border border-teal-500/30 px-1.5 py-0.5 rounded text-[10px] font-bold">
            GV
          </span>
        )}
        {isMuted && <MicOff className="w-3.5 h-3.5 text-danger-400 shrink-0" />}
      </div>
    </div>
  );
};
