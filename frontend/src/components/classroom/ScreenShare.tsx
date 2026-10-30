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
    <div className="relative w-full h-full bg-slate-950 rounded-2xl overflow-hidden shadow-lg border border-slate-800 flex items-center justify-center">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={true}
        className="w-full h-full object-contain"
      />
      <div className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur-md text-white text-xs font-semibold px-3 py-1.5 rounded-full border border-white/15 flex items-center gap-2 shadow-md">
        <Monitor className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
        <span>
          {isLocal
            ? 'Bạn đang trình chiếu màn hình'
            : `Đang trình chiếu: ${presenterName || 'Thành viên'}`}
        </span>
      </div>
    </div>
  );
};
