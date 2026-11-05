import React, { useRef, useEffect } from 'react';
import { Monitor } from 'lucide-react';

interface ScreenShareProps {
  stream: MediaStream;
  presenterName?: string;
  isLocal?: boolean;
}

export const ScreenShare: React.FC<ScreenShareProps> = ({ stream, presenterName, isLocal }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (videoEl && stream) {
      if (videoEl.srcObject !== stream) {
        videoEl.srcObject = stream;
      }
      videoEl.play().catch(() => {});
    }
  }, [stream]);

  return (
    <div className="relative w-full h-full backdrop-blur-[12px] bg-[#2B1F4B]/95 rounded-[24px] overflow-hidden shadow-[0px_10px_32px_0px_rgba(139,92,246,0.22)] border-[2px] border-[#8B5CF6] flex items-center justify-center">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={true}
        className="w-full h-full object-contain"
      />
      <div className="absolute top-3 left-3 bg-[rgba(255,255,255,0.85)] backdrop-blur-md text-[#2B1F4B] text-xs font-semibold px-3.5 py-1.5 rounded-full border border-white flex items-center gap-2 shadow-sm">
        <Monitor className="w-3.5 h-3.5 text-[#8B5CF6] animate-pulse" />
        <span>
          {isLocal
            ? 'Bạn đang trình chiếu màn hình'
            : `Đang trình chiếu: ${presenterName || 'Thành viên'}`}
        </span>
      </div>
    </div>
  );
};
