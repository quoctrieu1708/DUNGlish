import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, Download, AlertTriangle, RefreshCw, ExternalLink, 
  Film, Clock, HardDrive, CheckCircle2, Upload, Trash2, 
  FolderOpen, Database, Cloud 
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Recording, recordingApi } from '../../api/recordingApi';
import { getLocalRecording, saveLocalRecording, deleteLocalRecording } from '../../utils/recordingStorage';
import axiosInstance from '../../api/axiosConfig';
import { useAuthStore } from '../../store/authStore';
import { useConfirmStore } from '../../store/confirmStore';
import { toast } from '../../store/toastStore';

interface RecordingPlayerModalProps {
  recording: Recording | null;
  isOpen: boolean;
  onClose: () => void;
  onDeleted?: (id: number) => void;
  onUploaded?: () => void;
}

export const RecordingPlayerModal: React.FC<RecordingPlayerModalProps> = ({
  recording,
  isOpen,
  onClose,
  onDeleted,
  onUploaded,
}) => {
  const { user } = useAuthStore();
  const confirm = useConfirmStore((s) => s.confirm);
  const isTeacherOrAdmin = user?.role === 'TEACHER' || user?.role === 'ADMIN';

  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [videoSrc, setVideoSrc] = useState<string>('');
  const [sourceType, setSourceType] = useState<'server' | 'indexeddb' | 'local_file'>('server');
  const [selectedLocalFile, setSelectedLocalFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  // Clean up object URLs
  const cleanupObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  // Setup video source on modal open or recording change
  useEffect(() => {
    if (!isOpen || !recording) {
      cleanupObjectUrl();
      if (videoRef.current) {
        videoRef.current.pause();
      }
      setSelectedLocalFile(null);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setHasError(false);
    setSelectedLocalFile(null);

    // 1. Check local IndexedDB first (by recording.id or room-${roomId})
    const resolveVideoSource = async () => {
      try {
        let cachedBlob = await getLocalRecording(recording.id);
        if ((!cachedBlob || cachedBlob.size === 0) && recording.roomId) {
          cachedBlob = await getLocalRecording(`room-${recording.roomId}`);
        }
        if (!isMounted) return;

        if (cachedBlob && cachedBlob.size > 0) {
          cleanupObjectUrl();
          const objUrl = URL.createObjectURL(cachedBlob);
          objectUrlRef.current = objUrl;
          setVideoSrc(objUrl);
          setSourceType('indexeddb');
          setIsLoading(false);
          return;
        }
      } catch (e) {
        // ignore IndexedDB error
      }

      // 2. Fetch blob from server API (handles auth & avoids range/CORS issues)
      try {
        const res = await axiosInstance.get(`/recordings/stream/${recording.id}`, {
          responseType: 'blob',
          timeout: 60000
        });
        if (!isMounted) return;
        if (res.data && res.data.size > 0) {
          const contentType = String(res.headers?.['content-type'] || 'video/webm');
          const videoBlob = new Blob([res.data], { type: contentType });
          cleanupObjectUrl();
          const objUrl = URL.createObjectURL(videoBlob);
          objectUrlRef.current = objUrl;
          setVideoSrc(objUrl);
          setSourceType('server');
          setIsLoading(false);
          saveLocalRecording(recording.id, videoBlob, recording.title).catch(() => {});
          return;
        }
      } catch (err) {
        // Fallback to direct stream URL if blob fetch fails
      }

      if (!isMounted) return;
      cleanupObjectUrl();
      const serverUrl = recordingApi.getRecordingStreamUrl(recording.id, recording.streamUrl);
      setVideoSrc(serverUrl);
      setSourceType('server');
    };

    resolveVideoSource();

    return () => {
      isMounted = false;
      cleanupObjectUrl();
    };
  }, [recording?.id, recording?.roomId, isOpen]);

  if (!recording) return null;

  const rawStreamUrl = recordingApi.getRecordingStreamUrl(recording.id, recording.streamUrl);
  const downloadUrl = recordingApi.getRecordingDownloadUrl(recording.id);

  // Video error handler
  const handleVideoError = async () => {
    // If server failed, try IndexedDB by id or roomId as last resort
    if (sourceType === 'server') {
      try {
        let cachedBlob = await getLocalRecording(recording.id);
        if ((!cachedBlob || cachedBlob.size === 0) && recording.roomId) {
          cachedBlob = await getLocalRecording(`room-${recording.roomId}`);
        }
        if (cachedBlob && cachedBlob.size > 0) {
          cleanupObjectUrl();
          const objUrl = URL.createObjectURL(cachedBlob);
          objectUrlRef.current = objUrl;
          setVideoSrc(objUrl);
          setSourceType('indexeddb');
          setHasError(false);
          setIsLoading(false);
          return;
        }
      } catch (e) {
        // ignore
      }
    }

    setIsLoading(false);
    setHasError(true);
  };

  // Retry server stream
  const handleRetry = () => {
    setHasError(false);
    setIsLoading(true);
    setSourceType('server');
    cleanupObjectUrl();
    const serverUrl = `${rawStreamUrl}${rawStreamUrl.includes('?') ? '&' : '?'}t=${Date.now()}`;
    setVideoSrc(serverUrl);
  };

  // Pick local video file from user device
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    cleanupObjectUrl();
    const fileUrl = URL.createObjectURL(file);
    objectUrlRef.current = fileUrl;
    setSelectedLocalFile(file);
    setVideoSrc(fileUrl);
    setSourceType('local_file');
    setHasError(false);
    setIsLoading(false);

    // Cache locally for next time
    await saveLocalRecording(recording.id, file, recording.title);
    toast.success(`Đã mở tệp: ${file.name}`);
  };

  // Re-upload selected local file to server
  const handleReupload = async () => {
    if (!selectedLocalFile || !recording) return;

    setIsUploading(true);
    try {
      await recordingApi.uploadRecording({
        scheduleId: recording.scheduleId,
        classroomId: recording.classroomId,
        file: selectedLocalFile,
        title: recording.title,
        durationSeconds: recording.durationSeconds
      });
      toast.success('Đã tải lại video lên máy chủ đám mây thành công!');
      if (onUploaded) onUploaded();
    } catch (err: any) {
      console.error(err);
      toast.error('Lỗi tải video lên máy chủ: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsUploading(false);
    }
  };

  // Delete recording
  const handleDeleteRecording = async () => {
    if (!recording) return;

    const ok = await confirm({
      title: 'Xóa bản ghi bài học',
      message: 'Bạn có chắc chắn muốn xóa bản ghi này? Hành động này sẽ gỡ bỏ bản ghi khỏi hệ thống.',
      confirmText: 'Xóa bản ghi',
      type: 'danger'
    });
    if (!ok) return;

    setIsDeleting(true);
    try {
      await recordingApi.deleteRecording(recording.id);
      await deleteLocalRecording(recording.id);
      toast.success('Đã xóa bản ghi thành công');
      if (onDeleted) onDeleted(recording.id);
      onClose();
    } catch (err: any) {
      console.error(err);
      toast.error('Không thể xóa bản ghi: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsDeleting(false);
    }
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
        {/* Hidden File Input for Local Picker */}
        <input
          ref={fileInputRef}
          type="file"
          accept="video/webm,video/mp4,video/*"
          className="hidden"
          onChange={handleFileSelect}
        />

        {/* Video Player Container */}
        <div className="relative aspect-video bg-slate-950 rounded-2xl overflow-hidden shadow-2xl flex items-center justify-center border border-slate-800">
          {!hasError && videoSrc ? (
            <>
              {/* Native Video Element */}
              <video
                key={videoSrc}
                ref={videoRef}
                src={videoSrc}
                controls
                autoPlay
                preload="auto"
                playsInline
                className="w-full h-full object-contain"
                onLoadedData={() => setIsLoading(false)}
                onCanPlay={() => setIsLoading(false)}
                onPlaying={() => setIsLoading(false)}
                onError={handleVideoError}
              />

              {/* Source Badge */}
              <div className="absolute top-3 left-3 z-10 pointer-events-none">
                {sourceType === 'indexeddb' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-950/80 text-indigo-300 border border-indigo-500/30 backdrop-blur-md shadow-lg">
                    <Database className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Bộ nhớ thiết bị (IndexedDB)</span>
                  </span>
                )}
                {sourceType === 'local_file' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 backdrop-blur-md shadow-lg">
                    <FolderOpen className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Tệp video từ máy tính</span>
                  </span>
                )}
                {sourceType === 'server' && !isLoading && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-950/80 text-purple-300 border border-purple-500/30 backdrop-blur-md shadow-lg">
                    <Cloud className="w-3.5 h-3.5 text-purple-400" />
                    <span>Máy chủ đám mây</span>
                  </span>
                )}
              </div>

              {/* Loading Overlay */}
              {isLoading && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-white pointer-events-none transition-opacity">
                  <div className="w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mb-3" />
                  <p className="text-sm font-medium text-slate-300">Đang tải luồng phát video...</p>
                  <p className="text-xs text-slate-500 mt-1">Đang kết nối tới bộ lưu trữ</p>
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
                Không thể phát video từ máy chủ đám mây
              </h4>
              <p className="text-sm text-slate-400 leading-relaxed mb-6">
                Máy chủ đám mây có thể đã khởi động lại (bộ nhớ tạm Render) hoặc tệp đang đồng bộ. Quý thầy cô và học viên có thể chọn trực tiếp tệp video đã lưu trên máy để xem ngay lập tức.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {/* Pick local file button */}
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium text-sm shadow-lg shadow-purple-600/20 gap-2"
                >
                  <FolderOpen className="w-4 h-4" />
                  Chọn tệp từ máy tính để xem ngay
                </Button>

                {/* Try download button */}
                <a
                  href={downloadUrl}
                  download={`recording-${recording.id}.webm`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm font-medium transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Tải về máy
                </a>

                {/* Retry button */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRetry}
                  className="border-slate-700 text-slate-300 hover:bg-slate-800 flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Thử kết nối lại
                </Button>

                {/* Teacher / Admin Delete Action */}
                {isTeacherOrAdmin && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isDeleting}
                    onClick={handleDeleteRecording}
                    className="border-rose-900/50 text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{isDeleting ? 'Đang xóa...' : 'Xóa bản ghi này'}</span>
                  </Button>
                )}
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
            <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200 dark:border-slate-700">
              {/* If user picked local file, allow re-upload to server */}
              {selectedLocalFile && isTeacherOrAdmin && (
                <Button
                  size="sm"
                  disabled={isUploading}
                  onClick={handleReupload}
                  className="bg-purple-600 hover:bg-purple-700 text-white gap-1.5 text-xs shadow-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'Đang tải lên...' : 'Tải lên máy chủ'}</span>
                </Button>
              )}

              {/* Choose local file */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:border-purple-400 text-slate-700 dark:text-slate-200 hover:text-purple-600 text-xs font-medium transition-colors shadow-sm cursor-pointer"
                title="Mở tệp video đã lưu trên máy tính"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Mở tệp máy
              </button>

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

              {isTeacherOrAdmin && (
                <button
                  type="button"
                  onClick={handleDeleteRecording}
                  disabled={isDeleting}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 hover:bg-rose-100 text-rose-600 dark:text-rose-400 text-xs font-medium transition-colors shadow-sm cursor-pointer"
                  title="Xóa bản ghi khỏi hệ thống"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
