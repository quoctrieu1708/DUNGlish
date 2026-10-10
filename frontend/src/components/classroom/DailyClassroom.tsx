import React, { useState } from 'react';
import { ExternalLink, ShieldCheck, Sparkles, Copy, Check } from 'lucide-react';

interface DailyClassroomProps {
  roomUrl: string;
  userName: string;
  userRole?: string;
  onLeave?: () => void;
  onParticipantCountChange?: (count: number) => void;
  className?: string;
}

export const DailyClassroom: React.FC<DailyClassroomProps> = ({
  roomUrl,
  userName,
  userRole,
  onLeave,
  onParticipantCountChange,
  className = ''
}) => {
  const [copied, setCopied] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(roomUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className={`relative w-full h-full min-h-[500px] flex flex-col bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl ${className}`}>
      
      {/* Top Banner Indicator */}
      <div className="flex items-center justify-between px-3 sm:px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs text-slate-300 z-10 shrink-0">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <div className="flex items-center gap-1.5 font-bold text-purple-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Daily.co SFU Cloud</span>
          </div>
          <span className="text-slate-600 hidden sm:inline">•</span>
          <span className="text-slate-400 hidden sm:flex items-center gap-1 text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Đảm bảo kết nối 100% xuyên Firewall / NAT / 4G
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 text-slate-400 hover:text-slate-200 transition-colors px-2 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-[11px]"
            title="Sao chép link phòng Daily"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span className="hidden md:inline">{copied ? 'Đã sao chép' : 'Sao chép link Daily'}</span>
          </button>

          <a
            href={roomUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-purple-300 hover:text-white bg-purple-600/80 hover:bg-purple-600 transition-all px-2.5 py-1 rounded-lg text-[11px] font-semibold shadow-xs"
            title="Mở trong tab riêng (Khuyên dùng cho điện thoại/tablet)"
          >
            <span>Mở tab mới</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Main Video Stage / Daily Prebuilt Iframe */}
      <div className="relative flex-1 w-full h-full min-h-0 bg-slate-950">
        
        {/* Loading Spinner only until iframe first paints */}
        {!iframeLoaded && (
          <div className="absolute inset-0 z-0 flex flex-col items-center justify-center bg-slate-950 text-white p-6 space-y-3 pointer-events-none">
            <div className="w-12 h-12 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin" />
            <p className="text-xs text-slate-400">Đang tải phòng học Daily SFU Cloud...</p>
          </div>
        )}

        {/* Native Embedded Daily Prebuilt Frame */}
        <iframe
          src={roomUrl}
          title="Daily Meet Classroom"
          allow="camera; microphone; display-capture; fullscreen; autoplay; clipboard-write"
          allowFullScreen
          onLoad={() => setIframeLoaded(true)}
          className="relative z-10 w-full h-full border-none bg-slate-950 rounded-b-2xl"
        />
      </div>
    </div>
  );
};
