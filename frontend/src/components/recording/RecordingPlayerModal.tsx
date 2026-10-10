import React, { useState, useEffect, useRef } from 'react';
import { Play, Download, AlertTriangle, RefreshCw, ExternalLink, Film, Clock, HardDrive, CheckCircle2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Recording, recordingApi } from '../../api/recordingApi';

interface RecordingPlayerModalProps {
  recording: Recording | null;
  isOpen: boolean;
  onClose: () => void;
}

export const RecordingPlayerModal: React.FC<RecordingPlayerModalProps> = ({
  recording,
  isOpen,
  onClose,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Reset states when recording changes or modal opens
  useEffect(() => {
    if (isOpen && recording) {
      setIsLoading(true);
      setHasError(false);
      setRetryKey(0);
    } else {
      if (videoRef.current) {
        videoRef.current.pause();
      }
    }
  }, [recording?.id, isOpen]);

  if (!recording) return null;

  const rawStreamUrl = recordingApi.getRecordingStreamUrl(recording.id, recording.streamUrl);
  const streamUrl = retryKey > 0 ? `${rawStreamUrl}${rawStreamUrl.includes('?') ? '&' : '?'}t=${retryKey}` : rawStreamUrl;
  const downloadUrl = recordingApi.getRecordingDownloadUrl(recording.id);

  const handleRetry = () => {
    setHasError(false);
    setIsLoading(true);
    setRetryKey(Date.now());
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return null;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins} phút ${secs > 0 ? `${secs}s` : ''}`;
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return null;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={recording.title || 'Bản ghi buổi học'}
      size="3xl"
    >
      <div className="space-y-4">
        {/* Video Player Container */}
        <div className="relative aspect-video bg-slate-950 rounded-2xl overflow-hidden shadow-2xl flex items-center justify-center border border-slate-800">
          {!hasError ? (
            <>
              {/* Native Video Element */}
              <video
                key={streamUrl}
                ref={videoRef}
                src={streamUrl}
                controls
                autoPlay
                preload="auto"
                playsInline
                crossOrigin="anonymous"
                className="w-full h-full object-contain"
                onLoadedData={() => setIsLoading(false)}
                onCanPlay={() => setIsLoading(false)}
                onPlaying={() => setIsLoading(false)}
                onError={() => {
                  setIsLoading(false);
                  setHasError(true);
                }}
              >
                <source src={streamUrl} type="video/webm" />
                <source src={streamUrl} type="video/mp4" />
                Trình duyệt của bạn không hỗ trợ phát video WebM/MP4.
              </video>

              {/* Loading Overlay */}
              {isLoading && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-white pointer-events-none transition-opacity">
                  <div className="w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mb-3" />
                  <p className="text-sm font-medium text-slate-300">Đang tải luồng phát video...</p>
                  <p className="text-xs text-slate-500 mt-1">Đang kết nối tới máy chủ lưu trữ</p>
                </div>
              )}
            </>
          ) : (
            /* Error Fallback Card */
            <div className="p-6 md:p-8 text-center max-w-lg flex flex-col items-center justify-center text-white">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h4 className="text-lg font-bold text-white mb-2">
                Không thể phát video trực tiếp trên trình duyệt
              </h4>
              <p className="text-sm text-slate-400 leading-relaxed mb-6">
                Tệp bản ghi có thể đang được đồng bộ, lưu trữ tạm thời trên máy chủ đám mây, hoặc định dạng mã hóa cần tải trực tiếp về thiết bị để xem.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <a
                  href={downloadUrl}
                  download={`recording-${recording.id}.webm`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium text-sm hover:from-purple-500 hover:to-indigo-500 shadow-lg shadow-purple-600/20 transition-all transform hover:-translate-y-0.5"
                >
                  <Download className="w-4 h-4" />
                  Tải video về máy để xem
                </a>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRetry}
                  className="border-slate-700 text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Thử phát lại
                </Button>
                <a
                  href={rawStreamUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-slate-400 hover:text-purple-400 underline flex items-center gap-1 mt-2 w-full justify-center"
                >
                  <ExternalLink className="w-3 h-3" />
                  Mở trực tiếp liên kết nguồn
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Video Metadata & Controls */}
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200/80 dark:border-slate-700/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h5 className="font-semibold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-2">
                <Film className="w-4 h-4 text-purple-600" />
                {recording.title}
              </h5>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                {recording.classroomName && (
                  <span>Lớp: <strong className="text-slate-700 dark:text-slate-200">{recording.classroomName}</strong></span>
                )}
                {recording.lessonTitle && (
                  <span>Bài: <strong className="text-slate-700 dark:text-slate-200">{recording.lessonTitle}</strong></span>
                )}
                <span>Ngày ghi: {new Date(recording.recordedAt || recording.createdAt).toLocaleString('vi-VN')}</span>
                {recording.durationSeconds && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    {formatDuration(recording.durationSeconds)}
                  </span>
                )}
                {recording.fileSize && (
                  <span className="flex items-center gap-1">
                    <HardDrive className="w-3 h-3 text-slate-400" />
                    {formatFileSize(recording.fileSize)}
                  </span>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200 dark:border-slate-700">
              <a
                href={downloadUrl}
                download={`recording-${recording.id}.webm`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:border-purple-400 text-slate-700 dark:text-slate-200 hover:text-purple-600 text-xs font-medium transition-colors shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                Tải về máy
              </a>
              <a
                href={rawStreamUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:border-purple-400 text-slate-700 dark:text-slate-200 hover:text-purple-600 text-xs font-medium transition-colors shadow-sm"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Mở tab mới
              </a>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
