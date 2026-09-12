import React, { useRef, useEffect } from 'react';

interface ScreenShareProps {
  stream: MediaStream;
}

export const ScreenShare: React.FC<ScreenShareProps> = ({ stream }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="w-full h-full bg-slate-900 rounded-2xl overflow-hidden shadow-lg flex items-center justify-center">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="max-w-full max-h-full object-contain"
      />
    </div>
  );
};
