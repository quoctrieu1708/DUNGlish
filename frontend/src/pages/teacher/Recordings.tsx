import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Video, Trash2, Play, AlertCircle, Film, X } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { recordingApi, Recording } from '../../api/recordingApi';
import { classApi } from '../../api/classApi';
import { Classroom } from '../../types';
import { toast } from '../../store/toastStore';
import { confirmDialog } from '../../store/confirmStore';
import { EmptyState } from '../../components/ui/EmptyState';
import { CardGridSkeleton } from '../../components/ui/Skeleton';

const TeacherRecordings = () => {
  const { t } = useTranslation();
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | 'all'>('all');
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [playingRecording, setPlayingRecording] = useState<Recording | null>(null);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (selectedClassId === 'all') {
      loadAllRecordings();
    } else if (selectedClassId) {
      loadRecordings(selectedClassId);
    }
  }, [selectedClassId]);

  const loadClasses = async () => {
    try {
      setIsLoading(true);
      const res = await classApi.getMyClasses();
      const classList = res || [];
      setClasses(classList);
      loadAllRecordings();
    } catch (err) {
      console.error('Failed to load classes', err);
      loadAllRecordings();
    }
  };

  const loadAllRecordings = async () => {
    try {
      setIsLoading(true);
      const res = await recordingApi.getAllRecordings({ size: 50 });
      setRecordings(res.content || []);
    } catch (err) {
      console.error('Failed to load all recordings', err);
      setRecordings([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadRecordings = async (classId: number) => {
    try {
      setIsLoading(true);
      const res = await recordingApi.getRecordingsByClass(classId, { size: 50 });
      setRecordings(res.content || []);
    } catch (err) {
      console.error('Failed to load recordings', err);
      setRecordings([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    const confirmed = await confirmDialog({
      title: 'Xóa bản ghi hình',
      message: 'Bạn có chắc chắn muốn xóa bản ghi này? Hành động này không thể hoàn tác.',
      confirmText: 'Xác nhận xóa',
      type: 'danger'
    });
    if (!confirmed) return;

    try {
      await recordingApi.deleteRecording(id);
      toast.success('Đã xóa bản ghi hình');
      if (selectedClassId === 'all') {
        loadAllRecordings();
      } else if (selectedClassId) {
        loadRecordings(selectedClassId);
      }
    } catch (err: any) {
      toast.error('Xóa bản ghi thất bại: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Quản lý bản ghi hình</h1>
          <p className="text-sm text-slate-500">Xem lại và quản lý các video bài giảng và phòng meet đã ghi hình</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-600">Lớp học:</span>
          <select
            className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-primary-500 outline-none"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
          >
            <option value="all">Tất cả lớp học & Phòng Meet</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <CardGridSkeleton count={3} />
      ) : recordings.length === 0 ? (
        <EmptyState
          icon={Film}
          title="Chưa có bản ghi hình nào"
          description="Khi bạn ghi hình trong lớp học trực tuyến, video bài giảng sẽ xuất hiện tại đây."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recordings.map(rec => (
            <Card key={rec.id} className="p-0 overflow-hidden hover:shadow-lg transition-shadow border border-slate-200">
              <div 
                className="aspect-video bg-slate-900 relative group flex items-center justify-center cursor-pointer"
                onClick={() => setPlayingRecording(rec)}
              >
                <Video className="w-12 h-12 text-slate-700" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-primary-600 text-white flex items-center justify-center shadow-lg transform transition group-hover:scale-110">
                    <Play className="w-6 h-6 ml-1" />
                  </div>
                </div>
                {rec.durationSeconds && (
                  <div className="absolute bottom-2 right-2 bg-black/70 px-2 py-1 rounded text-xs text-white">
                    {Math.floor(rec.durationSeconds / 60)} phút
                  </div>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-slate-800 mb-1 truncate" title={rec.title}>{rec.title}</h3>
                <p className="text-sm text-slate-500 mb-4">{new Date(rec.createdAt).toLocaleDateString('vi-VN')}</p>
                <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                  <span className="text-xs text-slate-400">
                    {rec.fileSize ? `${(rec.fileSize / 1024 / 1024).toFixed(1)} MB` : ''}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-primary-600 hover:bg-primary-50 p-2 h-auto"
                      onClick={() => setPlayingRecording(rec)}
                    >
                      <Play className="w-4 h-4 mr-1" /> Xem
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-rose-500 hover:bg-rose-50 p-2 h-auto"
                      onClick={() => handleDelete(rec.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Video Player Modal */}
      {playingRecording && (
        <Modal
          isOpen={true}
          onClose={() => setPlayingRecording(null)}
          title={playingRecording.title}
          size="lg"
        >
          <div className="space-y-4">
            <div className="bg-black rounded-xl overflow-hidden aspect-video flex items-center justify-center shadow-inner">
              <video
                controls
                autoPlay
                preload="metadata"
                playsInline
                className="w-full h-full"
                src={recordingApi.getRecordingStreamUrl(playingRecording.id)}
              >
                Trình duyệt của bạn không hỗ trợ phát video.
              </video>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
              <span>Ngày tạo: {new Date(playingRecording.createdAt).toLocaleString('vi-VN')} {playingRecording.fileSize ? `• ${(playingRecording.fileSize / 1024 / 1024).toFixed(1)} MB` : ''}</span>
              <a
                href={recordingApi.getRecordingStreamUrl(playingRecording.id)}
                download={`recording-${playingRecording.id}.webm`}
                target="_blank"
                rel="noreferrer"
                className="text-purple-600 hover:text-purple-700 font-semibold underline shrink-0"
              >
                Tải video xuống
              </a>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default TeacherRecordings;
