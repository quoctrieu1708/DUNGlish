import React, { useRef, useEffect, useState } from 'react';
import { Mic, MicOff, Hand, Pin, RefreshCw } from 'lucide-react';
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
  stream,
  name,
  isMuted,
  isVideoOff,
  isLocal,
  isHandRaised,
  isPinned,
  role,
  audioOutputId,
  connectionState,
  onPin,
  onReconnect,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [hasVideoTrack, setHasVideoTrack] = useState<boolean>(() => {
    if (!stream) return false;
    const vTracks = stream.getVideoTracks();
    return vTracks.length > 0 && vTracks.some((t) => t.readyState === 'live' && t.enabled);
  });
  const [isReconnecting, setIsReconnecting] = useState<boolean>(false);

  useEffect(() => {
    if (!stream) {
      setHasVideoTrack(false);
      return;
    }

    const checkTracks = () => {
      const vTracks = stream.getVideoTracks();
      const hasActive =
        vTracks.length > 0 && vTracks.some((t) => t.readyState === 'live' && t.enabled);
      setHasVideoTrack(hasActive);
    };

    checkTracks();
    stream.addEventListener('addtrack', checkTracks);
    stream.addEventListener('removetrack', checkTracks);

    const vTracks = stream.getVideoTracks();
    vTracks.forEach((t) => {
      t.addEventListener('mute', checkTracks);
      t.addEventListener('unmute', checkTracks);
      t.addEventListener('ended', checkTracks);
    });

    return () => {
      stream.removeEventListener('addtrack', checkTracks);
      stream.removeEventListener('removetrack', checkTracks);
      vTracks.forEach((t) => {
        t.removeEventListener('mute', checkTracks);
        t.removeEventListener('unmute', checkTracks);
        t.removeEventListener('ended', checkTracks);
      });
    };
  }, [stream]);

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

      if ((videoRef.current as any).setSinkId && audioOutputId) {
        (videoRef.current as any).setSinkId(audioOutputId).catch(console.warn);
      }
    }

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
    if (
      videoRef.current &&
      (videoRef.current.videoWidth > 0 || videoRef.current.readyState >= 2)
    ) {
      setHasVideoTrack(true);
    }
  };

  const isTeacher = role === 'TEACHER';
  const isConnectionFailed = !isLocal && connectionState === 'failed';
  const isConnecting =
    !isLocal &&
    !hasVideoTrack &&
    (connectionState === 'checking' ||
      connectionState === 'new' ||
      (!stream && connectionState !== 'connected' && connectionState !== 'failed'));
  const showAvatar = isVideoOff || !hasVideoTrack || !stream || isConnectionFailed;

  const getInitials = (fullName?: string) => {
    if (!fullName) return 'U';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return fullName.substring(0, 2).toUpperCase();
  };

  const gradientBg =
    isTeacher || isPinned
      ? 'bg-gradient-to-r from-[#8B5CF6] via-[#A47FFB] to-[#38BDF8]'
      : isLocal
      ? 'bg-gradient-to-r from-[#BFA3FF] to-[#7DD3FC]'
      : 'bg-gradient-to-r from-[#C4B5FD] to-[#93C5FD]';

  return (
    <div
      onClick={() => {
        videoRef.current?.play().catch(() => {});
        audioRef.current?.play().catch(() => {});
      }}
      className={cn(
        'relative rounded-[24px] overflow-hidden h-full w-full group flex items-center justify-center transition-all duration-300',
        gradientBg,
        isHandRaised
          ? 'border-[2.5px] border-[#F59E0B] shadow-[0px_8px_24px_0px_rgba(245,158,11,0.32)]'
          : isPinned
          ? 'border-[3px] border-[#8B5CF6] shadow-[0px_8px_24px_0px_rgba(139,92,246,0.42)]'
          : 'border-[1.5px] border-[rgba(255,255,255,0.85)] shadow-[0px_8px_24px_0px_rgba(139,92,246,0.16)]'
      )}
    >
      {/* Top Bar Inside Video Tile (Figma 10:193) */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-20 pointer-events-none">
        {/* Top-Left Connection / HD Pill */}
        <div className="bg-[rgba(255,255,255,0.75)] backdrop-blur-md px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-2xs pointer-events-auto">
          <span
            className={cn(
              'w-[7px] h-[7px] rounded-full shrink-0',
              isConnectionFailed
                ? 'bg-[#EF4444]'
                : isConnecting
                ? 'bg-[#F59E0B] animate-pulse'
                : 'bg-[#10B981]'
            )}
          />
          <span className="text-[12px] leading-[18px] text-[#2B1F4B] font-normal">
            {isConnectionFailed
              ? 'Gián đoạn'
              : isConnecting
              ? 'Đang kết nối'
              : isPinned || isTeacher
              ? 'Kết nối tốt'
              : 'HD'}
          </span>
        </div>

        {/* Top-Right Pin & Hand Raised Pills */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {isHandRaised && (
            <div
              className="bg-[#F59E0B] text-white px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow-sm animate-bounce"
              title="Đang giơ tay phát biểu"
            >
              <Hand className="w-3.5 h-3.5" />
            </div>
          )}

          {onPin && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPin();
              }}
              className={cn(
                'px-2.5 py-1 rounded-full text-[12px] leading-[18px] backdrop-blur-md transition-all flex items-center gap-1',
                isPinned
                  ? 'bg-[rgba(255,255,255,0.85)] text-[#5F34C7] font-medium shadow-2xs'
                  : 'bg-[rgba(255,255,255,0.7)] text-[#5F34C7] opacity-0 group-hover:opacity-100 hover:bg-white'
              )}
              title={isPinned ? 'Bỏ ghim tiêu điểm' : 'Ghim video này'}
            >
              <Pin className={cn('w-3 h-3', isPinned && 'rotate-45')} />
              <span>{isPinned ? 'Đã ghim' : 'Ghim'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Avatar Placeholder (Figma 10:199 / 10:219) */}
      {showAvatar && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 select-none p-4 text-center">
          <div
            className={cn(
              'bg-[rgba(255,255,255,0.3)] border-2 border-[rgba(255,255,255,0.7)] rounded-full flex items-center justify-center text-white font-display font-extrabold shadow-sm',
              isPinned ? 'w-24 h-24 sm:w-32 sm:h-32 text-2xl sm:text-[32px]' : 'w-12 h-12 sm:w-16 sm:h-16 text-base sm:text-xl'
            )}
          >
            {getInitials(name)}
          </div>

          {isConnectionFailed && (
            <div className="flex flex-col items-center gap-1.5 max-w-[240px] bg-white/85 backdrop-blur-md px-3 py-2 rounded-[16px] shadow-sm">
              <p className="text-[11px] text-[#2B1F4B] font-medium leading-tight">
                Mạng chặn P2P. Nhấn để kết nối lại qua Relay (Port 443).
              </p>
              {onReconnect && (
                <button
                  type="button"
                  disabled={isReconnecting}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsReconnecting(true);
                    onReconnect();
                    setTimeout(() => setIsReconnecting(false), 3000);
                  }}
                  className="px-3 py-1 bg-[#8B5CF6] hover:bg-[#7544E6] text-white text-xs font-semibold rounded-[10px] flex items-center gap-1.5 transition-all disabled:opacity-60"
                >
                  <RefreshCw className={cn('w-3 h-3', isReconnecting && 'animate-spin')} />
                  <span>{isReconnecting ? 'Đang kết nối...' : 'Kết nối Relay'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Video Element: ALWAYS in DOM */}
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
          'w-full h-full object-cover',
          isLocal && 'scale-x-[-1]',
          showAvatar ? 'opacity-0 absolute pointer-events-none' : 'opacity-100 relative z-0'
        )}
      />

      {!isLocal && stream && <audio ref={audioRef} autoPlay playsInline className="hidden" />}

      {/* Bottom Name Chip (Figma 10:202 / 10:222) */}
      <div className="absolute bottom-3 left-3 z-20 backdrop-blur-[8px] bg-[rgba(255,255,255,0.78)] border border-[rgba(255,255,255,0.9)] px-3 py-1.5 rounded-full text-[#2B1F4B] text-xs sm:text-[14px] font-semibold flex items-center gap-2 shadow-2xs max-w-[88%] truncate">
        {isMuted ? (
          <MicOff className="w-4 h-4 text-[#EF4444] shrink-0" />
        ) : (
          <Mic className="w-4 h-4 text-[#7544E6] shrink-0" />
        )}
        <span className="truncate">{isLocal ? 'Bạn' : name}</span>
        {isTeacher && (
          <span className="bg-[rgba(139,92,246,0.14)] text-[#2B1F4B] pl-2 pr-2.5 py-0.5 rounded-full text-[11px] font-normal flex items-center gap-1 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6]" />
            Giáo viên
          </span>
        )}
      </div>
    </div>
  );
};
