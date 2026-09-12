import React, { useRef, useEffect } from 'react';
import { MicOff, VideoOff } from 'lucide-react';
import { cn } from '../../utils/cn';

interface VideoPlayerProps {
  stream: MediaStream | null;
  name: string;
  isMuted?: boolean;
  isVideoOff?: boolean;
  isLocal?: boolean;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ stream, name, isMuted, isVideoOff, isLocal }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative bg-slate-900 rounded-2xl overflow-hidden aspect-video shadow-md h-full w-full group flex items-center justify-center">
      {isVideoOff || !stream ? (
        <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center text-slate-300 font-bold text-2xl">
          {name.substring(0, 2).toUpperCase()}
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
      
      <div className="absolute bottom-3 left-3 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-lg text-white text-sm font-medium flex items-center gap-2">
        {name} {isLocal && '(Bạn)'}
        {isMuted && <MicOff className="w-3.5 h-3.5 text-danger-400" />}
      </div>
    </div>
  );
};
