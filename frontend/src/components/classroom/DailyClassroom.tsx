import React, { useEffect, useRef, useState } from 'react';
import DailyIframe, { DailyCall, DailyEventObjectFatalError } from '@daily-co/daily-js';
import { Loader2, AlertCircle, RefreshCw, ExternalLink, ShieldCheck, Sparkles } from 'lucide-react';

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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const callFrameRef = useRef<DailyCall | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingStatus, setLoadingStatus] = useState<string>('Đang khởi tạo kết nối Daily SFU Cloud...');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    if (!roomUrl || !containerRef.current) {
      return;
    }

    setLoading(true);
    setError(null);
    setLoadingStatus('Đang kết nối Daily SFU Cloud Server...');

    // Clean up previous instance if any
    if (callFrameRef.current) {
      try {
        callFrameRef.current.destroy();
      } catch (e) {
        console.warn('Error destroying existing callFrame:', e);
      }
      callFrameRef.current = null;
    }

    try {
      const frame = DailyIframe.createFrame(containerRef.current, {
        iframeStyle: {
          width: '100%',
          height: '100%',
          border: 'none',
          borderRadius: '16px',
          backgroundColor: '#0f172a'
        },
        showLeaveButton: true,
        showFullscreenButton: true,
        showUserNameChangeUI: true,
        theme: {
          colors: {
            accent: '#7c3aed',
            accentText: '#ffffff',
            background: '#0f172a',
            backgroundAccent: '#1e1b4b',
            baseText: '#f8fafc'
          }
        }
      });

      callFrameRef.current = frame;

      // Event Listeners
      frame.on('loading', () => {
        if (!isCancelled) setLoadingStatus('Đang tải phòng học trực tuyến...');
      });

      frame.on('loaded', () => {
        if (!isCancelled) setLoadingStatus('Đang tham gia lớp học...');
      });

      frame.on('joined-meeting', (evt) => {
        if (!isCancelled) {
          setLoading(false);
          const participants = frame.participants();
          const count = Object.keys(participants).length;
          onParticipantCountChange?.(count);
        }
      });

      frame.on('participant-joined', () => {
        if (!isCancelled) {
          const participants = frame.participants();
          const count = Object.keys(participants).length;
          onParticipantCountChange?.(count);
        }
      });

      frame.on('participant-left', () => {
        if (!isCancelled) {
          const participants = frame.participants();
          const count = Object.keys(participants).length;
          onParticipantCountChange?.(count);
        }
      });

      frame.on('left-meeting', () => {
        if (!isCancelled) {
          onLeave?.();
        }
      });

      frame.on('error', (evt: DailyEventObjectFatalError | any) => {
        console.error('[DailyClassroom] Fatal Error:', evt);
        if (!isCancelled) {
          setLoading(false);
          setError(
            evt?.errorMsg || 
            evt?.error?.message || 
            'Không thể kết nối đến máy chủ Daily SFU. Vui lòng kiểm tra lại URL phòng.'
          );
        }
      });

      // Join room
      frame.join({
        url: roomUrl,
        userName: userName || 'Người tham gia',
        userData: {
          role: userRole || 'STUDENT'
        }
      }).catch((err) => {
        console.error('[DailyClassroom] Join failed:', err);
        if (!isCancelled) {
          setLoading(false);
          setError(`Lỗi tham gia phòng: ${err?.message || err}`);
        }
      });

    } catch (err: any) {
      console.error('[DailyClassroom] Init error:', err);
      if (!isCancelled) {
        setLoading(false);
        setError(`Không thể khởi tạo phòng Daily: ${err?.message || err}`);
      }
    }

    return () => {
      isCancelled = true;
      if (callFrameRef.current) {
        try {
          callFrameRef.current.destroy();
        } catch (e) {
          console.warn('Error on cleanup callFrame:', e);
        }
        callFrameRef.current = null;
      }
    };
  }, [roomUrl, userName, userRole]);

  return (
    <div className={`relative w-full h-full min-h-[500px] flex flex-col bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl ${className}`}>
      
      {/* Top Banner Indicator */}
      <div className="flex items-center justify-between px-4 py-2 bg-slate-900/90 border-b border-slate-800 text-xs text-slate-300 backdrop-blur-sm z-10 shrink-0">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <div className="flex items-center gap-1.5 font-semibold text-purple-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Daily.co SFU Cloud</span>
          </div>
          <span className="text-slate-500">•</span>
          <span className="text-slate-400 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Đảm bảo kết nối 100% xuyên Firewall / NAT
          </span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={roomUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-slate-400 hover:text-purple-300 transition-colors px-2 py-0.5 rounded hover:bg-slate-800"
            title="Mở trong tab riêng biệt"
          >
            <span className="hidden sm:inline">Mở tab mới</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Main Video Stage / Daily Iframe Container */}
      <div className="relative flex-1 w-full h-full min-h-0 bg-slate-950">
        
        {/* Loading Overlay */}
        {loading && !error && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-xs text-white p-6 space-y-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin" />
              <Sparkles className="w-6 h-6 text-purple-400 absolute inset-0 m-auto" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-semibold text-white">{loadingStatus}</h3>
              <p className="text-xs text-slate-400 max-w-sm">
                Đang thiết lập kênh truyền thông hình ảnh & âm thanh độ trễ thấp thông qua mạng lưới máy chủ SFU toàn cầu.
              </p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950 p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <AlertCircle className="w-7 h-7" />
            </div>
            <div className="space-y-2 max-w-md">
              <h3 className="text-base font-bold text-white">Kết nối phòng Daily không thành công</h3>
              <p className="text-xs text-rose-300 bg-rose-950/40 p-3 rounded-xl border border-rose-900/50">
                {error}
              </p>
              <p className="text-xs text-slate-400">
                URL phòng: <span className="font-mono text-slate-300">{roomUrl}</span>
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-purple-600/20"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Thử lại</span>
              </button>
            </div>
          </div>
        )}

        {/* Container element where DailyIframe mounts */}
        <div ref={containerRef} className="w-full h-full min-h-0" />
      </div>
    </div>
  );
};
