import React, { useRef, useEffect, useState } from 'react';
import { MicOff, Hand, Pin, RefreshCw } from 'lucide-react';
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
  connectionState?: RTCIceConnectionState | string;
  onPin?: () => void;
  onReconnect?: () => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ 
  stream, name, isMuted, isVideoOff, isLocal, isHandRaised, isPinned, role, audioOutputId, connectionState, onPin, onReconnect 
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [hasVideoTrack, setHasVideoTrack] = useState<boolean>(() => {
    if (!stream) return false;
    const vTracks = stream.getVideoTracks();
    return vTracks.length > 0 && vTracks.some(t => t.readyState === 'live' && t.enabled);
  });
  const [isReconnecting, setIsReconnecting] = useState<boolean>(false);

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

  const handleVideoMetadataLoaded = () => {
    if (videoRef.current && (videoRef.current.videoWidth > 0 || videoRef.current.readyState >= 2)) {
      setHasVideoTrack(true);
    }
  };

  const isTeacher = role === 'TEACHER';
  const isConnectionFailed = !isLocal && connectionState === 'failed';
  const isConnecting = !isLocal && !hasVideoTrack && (
    connectionState === 'checking' || 
    connectionState === 'new' || 
    (!stream && connectionState !== 'connected' && connectionState !== 'failed')
  );
  // Show avatar ONLY when user turned off video, or no video track is available, or connection failed
  const showAvatar = isVideoOff || !hasVideoTrack || !stream || isConnectionFailed;

  return (
    <div 
      onClick={() => {
        videoRef.current?.play().catch(() => {});
        audioRef.current?.play().catch(() => {});
      }}
      className={cn(
        "relative bg-slate-900 rounded-2xl overflow-hidden aspect-video shadow-md h-full w-full group flex items-center justify-center border transition-all duration-300",
        isHandRaised ? "border-amber-400 ring-2 ring-amber-400/50 shadow-amber-500/10" : 
        isPinned ? "border-purple-500 ring-2 ring-purple-500/40 shadow-purple-500/10" : "border-slate-800 hover:border-purple-300"
      )}
    >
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
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 select-none p-4 bg-slate-900 text-center">
          <div className="relative">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-tr from-purple-600 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-xl sm:text-2xl shadow-lg ring-4 ring-purple-500/20">
              {name ? name.substring(0, 2).toUpperCase() : 'U'}
            </div>
            {isConnecting && (
              <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-amber-500"></span>
              </span>
            )}
          </div>

          {isConnectionFailed ? (
            <div className="flex flex-col items-center gap-2 max-w-[240px] px-2">
              <div className="flex items-center gap-1.5 text-rose-400 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                <span>Gián đoạn P2P (NAT/Firewall)</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-tight">
                Mạng chặn luồng trực tiếp. Nhấn để kích hoạt chuyển tiếp qua máy chủ Relay (TURN).
              </p>
              {onReconnect && (
                <button
                  type="button"
                  disabled={isReconnecting}
                  onClick={() => {
                    setIsReconnecting(true);
                    onReconnect();
                    setTimeout(() => setIsReconnecting(false), 3000);
                  }}
                  className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-95 text-white text-xs font-semibold rounded-lg shadow-md shadow-purple-600/20 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={cn("w-3.5 h-3.5", isReconnecting && "animate-spin")} />
                  <span>{isReconnecting ? 'Đang kích hoạt Relay...' : 'Kết nối lại qua Relay'}</span>
                </button>
              )}
            </div>
          ) : isConnecting ? (
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
              <p className="text-amber-300 text-xs font-medium">Đang kết nối qua Relay...</p>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-500"></span>
              <p className="text-slate-400 text-xs font-medium">Camera đang tắt</p>
            </div>
          )}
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
        onLoadedMetadata={handleVideoMetadataLoaded}
        onLoadedData={handleVideoMetadataLoaded}
        onPlaying={handleVideoMetadataLoaded}
        onResize={handleVideoMetadataLoaded}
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
        {/* Connection status indicator for remote peers */}
        {!isLocal && (
          <span
            className={cn(
              "w-2 h-2 rounded-full shrink-0",
              isConnectionFailed ? "bg-rose-500" :
              isConnecting ? "bg-amber-400 animate-pulse" :
              "bg-emerald-400"
            )}
            title={
              isConnectionFailed ? "Gián đoạn mạng (NAT)" :
              isConnecting ? "Đang thiết lập kết nối Relay" :
              "Kết nối ổn định"
            }
          />
        )}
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
