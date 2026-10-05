import React, { useRef, useEffect, useState } from 'react';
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
  audioOutputId?: string;
  onPin?: () => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ 
  stream, name, isMuted, isVideoOff, isLocal, isHandRaised, isPinned, role, audioOutputId, onPin 
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [hasVideoTrack, setHasVideoTrack] = useState<boolean>(() => {
    if (!stream) return false;
    const vTracks = stream.getVideoTracks();
    return vTracks.length > 0 && vTracks.some(t => t.readyState === 'live' && t.enabled);
  });

  // Check if stream actually contains an active video track
  useEffect(() => {
    if (!stream) {
      setHasVideoTrack(false);
      return;
    }

    const checkTracks = () => {
      const vTracks = stream.getVideoTracks();
      const hasActive = vTracks.length > 0 && vTracks.some(t => t.readyState === 'live' && t.enabled);
      setHasVideoTrack(hasActive);
    };

    checkTracks();
    stream.addEventListener('addtrack', checkTracks);
    stream.addEventListener('removetrack', checkTracks);

    const vTracks = stream.getVideoTracks();
    vTracks.forEach(t => {
      t.addEventListener('mute', checkTracks);
      t.addEventListener('unmute', checkTracks);
      t.addEventListener('ended', checkTracks);
    });

    return () => {
      stream.removeEventListener('addtrack', checkTracks);
      stream.removeEventListener('removetrack', checkTracks);
      vTracks.forEach(t => {
        t.removeEventListener('mute', checkTracks);
        t.removeEventListener('unmute', checkTracks);
        t.removeEventListener('ended', checkTracks);
      });
    };
  }, [stream]);

  // Attach stream to video element only when different to prevent decoder reset / black flashing
  useEffect(() => {
    if (videoRef.current) {
      if (stream) {
        if (videoRef.current.srcObject !== stream) {
          videoRef.current.srcObject = stream;
        }
        videoRef.current.play().catch((err) => {
          console.warn('[VideoPlayer] Autoplay blocked, will retry on click:', err);
        });
      } else {
        videoRef.current.srcObject = null;
      }

      // Audio output device routing (setSinkId)
      if ((videoRef.current as any).setSinkId && audioOutputId) {
        (videoRef.current as any).setSinkId(audioOutputId).catch(console.warn);
      }
    }

    // Backup dedicated audio element for remote stream
    if (!isLocal && audioRef.current) {
      if (stream) {
        if (audioRef.current.srcObject !== stream) {
          audioRef.current.srcObject = stream;
        }
        audioRef.current.play().catch(() => {});
        if ((audioRef.current as any).setSinkId && audioOutputId) {
          (audioRef.current as any).setSinkId(audioOutputId).catch(console.warn);
        }
      } else {
        audioRef.current.srcObject = null;
      }
    }
  }, [stream, isLocal, audioOutputId]);

  const isTeacher = role === 'TEACHER';
  const showAvatar = isVideoOff || !hasVideoTrack || !stream;

  return (
    <div className={cn(
      "relative bg-slate-900 rounded-2xl overflow-hidden aspect-video shadow-md h-full w-full group flex items-center justify-center border transition-all duration-300",
      isHandRaised ? "border-amber-400 ring-2 ring-amber-400/50 shadow-amber-500/10" : 
      isPinned ? "border-purple-500 ring-2 ring-purple-500/40 shadow-purple-500/10" : "border-slate-800 hover:border-purple-300"
    )}>
      {/* Top Controls Overlay on Hover */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between z-20 opacity-0 group-hover:opacity-100 transition-opacity">
        {onPin ? (
          <button
            onClick={onPin}
            className={cn(
              "p-1.5 rounded-lg text-xs font-semibold backdrop-blur-md transition-all flex items-center gap-1 shadow-sm",
              isPinned 
                ? "bg-purple-600 text-white shadow-purple-600/20" 
                : "bg-white/90 text-slate-700 hover:bg-white hover:text-purple-600 border border-slate-200"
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
        <div className="group-hover:hidden absolute top-2.5 right-2.5 bg-amber-500 text-white font-bold px-2 py-0.5 rounded-full text-[11px] flex items-center gap-1 shadow-md shadow-amber-500/20 animate-bounce z-20">
          <Hand className="w-3 h-3" />
          <span>Giơ tay</span>
        </div>
      )}

      {/* Avatar Placeholder: ALWAYS rendered behind or when video is off */}
      {showAvatar && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 select-none p-4 bg-slate-900">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-tr from-purple-600 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-xl sm:text-2xl shadow-lg ring-4 ring-purple-500/20">
            {name ? name.substring(0, 2).toUpperCase() : 'U'}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-500"></span>
            <p className="text-slate-400 text-xs font-medium">Camera đang tắt</p>
          </div>
        </div>
      )}

      {/* 
        Video Element: ALWAYS in DOM to keep media pipelines active and audio playing!
        Never unmount this element.
      */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        className={cn(
          "w-full h-full object-cover bg-black",
          isLocal && "scale-x-[-1]",
          showAvatar ? "opacity-0 absolute pointer-events-none" : "opacity-100 relative z-0"
        )}
      />

      {/* Backup unmuted audio element for remote stream to guarantee audio delivery */}
      {!isLocal && stream && (
        <audio
          ref={audioRef}
          autoPlay
          playsInline
          className="hidden"
        />
      )}
      
      {/* Participant Label & Role */}
      <div className="absolute bottom-2.5 left-2.5 z-20 bg-black/60 backdrop-blur-md px-2.5 py-1.5 rounded-xl text-white text-xs font-semibold flex items-center gap-2 border border-white/10 shadow-md max-w-[85%] truncate">
        <span className="truncate">{name} {isLocal && '(Bạn)'}</span>
        {isTeacher ? (
          <span className="bg-purple-600 text-white px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0">
            GV
          </span>
        ) : (
          <span className="bg-white/20 text-slate-200 px-1 py-0.5 rounded text-[9px] shrink-0 font-medium">
            HV
          </span>
        )}
        {isMuted && <MicOff className="w-3.5 h-3.5 text-danger-400 shrink-0" />}
      </div>
    </div>
  );
};
