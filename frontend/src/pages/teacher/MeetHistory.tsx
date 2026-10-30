import React, { useState, useEffect, useRef } from 'react';
import { 
  Calendar, Clock, Users, MessageSquare, Video, FileText, 
  CheckCircle2, AlertCircle, Play, ChevronRight, Search, 
  Filter, Edit3, Save, X, BookOpen, ExternalLink, ShieldCheck,
  FolderOpen, Download
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { meetSessionApi, MeetSession } from '../../api/meetSessionApi';
import { recordingApi } from '../../api/recordingApi';
import { getLocalRecording, saveLocalRecording } from '../../utils/recordingStorage';
import axiosInstance from '../../api/axiosConfig';
import { classApi } from '../../api/classApi';
import { Classroom } from '../../types';
import { toast } from '../../store/toastStore';

export const MeetHistory: React.FC = () => {
  const [sessions, setSessions] = useState<MeetSession[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Detail Modal State
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [sessionDetail, setSessionDetail] = useState<MeetSession | null>(null);
  const [detailTab, setDetailTab] = useState<'attendance' | 'chat' | 'notes' | 'recording'>('attendance');
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [editedNotes, setEditedNotes] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [notesSuccess, setNotesSuccess] = useState(false);
  const [resolvedVideoUrl, setResolvedVideoUrl] = useState<string>('');
  const [videoLoadError, setVideoLoadError] = useState(false);
  const localVideoInputRef = useRef<HTMLInputElement | null>(null);
  const videoObjectUrlRef = useRef<string | null>(null);

  const cleanupVideoObjectUrl = () => {
    if (videoObjectUrlRef.current) {
      URL.revokeObjectURL(videoObjectUrlRef.current);
      videoObjectUrlRef.current = null;
    }
  };

  useEffect(() => {
    loadClasses();
    loadSessions();
  }, []);

  const loadClasses = async () => {
    try {
      const classList = await classApi.getMyClasses();
      setClasses(classList || []);
    } catch (err) {
      console.warn('Failed to load teacher classes', err);
    }
  };

  const loadSessions = async (classId?: number | 'all') => {
    setIsLoading(true);
    try {
      let data: MeetSession[] = [];
      const filterId = classId !== undefined ? classId : selectedClassId;
      if (filterId === 'all') {
        data = await meetSessionApi.getTeacherSessions();
      } else {
        data = await meetSessionApi.getClassSessions(filterId);
      }
      setSessions(data || []);
    } catch (err) {
      console.error('Failed to load meet sessions', err);
      setSessions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClassFilterChange = (val: string) => {
    const classId = val === 'all' ? 'all' : Number(val);
    setSelectedClassId(classId);
    loadSessions(classId);
  };

  const resolveSessionVideo = async (detail: MeetSession) => {
    cleanupVideoObjectUrl();
    setVideoLoadError(false);
    setResolvedVideoUrl('');

    // 1. Check IndexedDB by recordingId or room-${roomId}
    try {
      let cachedBlob = detail.recordingId ? await getLocalRecording(detail.recordingId) : null;
      if ((!cachedBlob || cachedBlob.size === 0) && detail.roomId) {
        cachedBlob = await getLocalRecording(`room-${detail.roomId}`);
      }
      if (cachedBlob && cachedBlob.size > 0) {
        const objUrl = URL.createObjectURL(cachedBlob);
        videoObjectUrlRef.current = objUrl;
        setResolvedVideoUrl(objUrl);
        return;
      }
    } catch {}

    // 2. Fetch blob from server API if recordingId is available
    if (detail.recordingId) {
      try {
        const res = await axiosInstance.get(`/recordings/stream/${detail.recordingId}`, {
          responseType: 'blob',
          timeout: 60000
        });
        if (res.data && res.data.size > 0) {
          const contentType = String(res.headers?.['content-type'] || 'video/webm');
          const blob = new Blob([res.data], { type: contentType });
          const objUrl = URL.createObjectURL(blob);
          videoObjectUrlRef.current = objUrl;
          setResolvedVideoUrl(objUrl);
          saveLocalRecording(detail.recordingId, blob, detail.title).catch(() => {});
          return;
        }
      } catch {}

      const streamUrl = recordingApi.getRecordingStreamUrl(detail.recordingId, detail.recordingStreamUrl);
      setResolvedVideoUrl(streamUrl);
    }
  };

  const handleOpenDetail = async (sessionId: number) => {
    setSelectedSessionId(sessionId);
    setIsLoadingDetail(true);
    setDetailTab('attendance');
    setNotesSuccess(false);
    try {
      const detail = await meetSessionApi.getSessionDetail(sessionId);
      setSessionDetail(detail);
      setEditedNotes(detail.notes || '');
      resolveSessionVideo(detail);
    } catch (err) {
      console.error('Failed to load session detail', err);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleLocalVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !sessionDetail) return;
    cleanupVideoObjectUrl();
    const objUrl = URL.createObjectURL(file);
    videoObjectUrlRef.current = objUrl;
    setResolvedVideoUrl(objUrl);
    setVideoLoadError(false);
    if (sessionDetail.roomId) {
      saveLocalRecording(`room-${sessionDetail.roomId}`, file, sessionDetail.title).catch(() => {});
    }
    if (sessionDetail.recordingId) {
      saveLocalRecording(sessionDetail.recordingId, file, sessionDetail.title).catch(() => {});
    }
    toast.success(`Đã mở video: ${file.name}`);
  };

  const handleSaveNotes = async () => {
    if (!selectedSessionId) return;
    setIsSavingNotes(true);
    setNotesSuccess(false);
    try {
      const updated = await meetSessionApi.updateNotes(selectedSessionId, editedNotes);
      setSessionDetail(prev => prev ? { ...prev, notes: updated.notes } : null);
      // update in session list as well
      setSessions(prev => prev.map(s => s.id === selectedSessionId ? { ...s, notes: updated.notes } : s));
      setNotesSuccess(true);
      toast.success('Đã lưu ghi chú buổi học thành công!');
      setTimeout(() => setNotesSuccess(false), 3000);
    } catch (err: any) {
      toast.error('Không thể lưu ghi chú: ' + (err.message || err));
    } finally {
      setIsSavingNotes(false);
    }
  };

  const formatDuration = (totalSec?: number) => {
    if (!totalSec) return '0 phút';
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins} phút`;
  };

  const formatDateTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleString('vi-VN', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return isoString;
    }
  };

  const filteredSessions = sessions.filter(s => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      (s.title && s.title.toLowerCase().includes(term)) ||
      (s.classroomName && s.classroomName.toLowerCase().includes(term)) ||
      (s.roomId && s.roomId.toLowerCase().includes(term)) ||
      (s.notes && s.notes.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Banner & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <Calendar className="w-7 h-7 text-rose-500" />
            <span>Lịch sử các buổi Meet & Điểm danh</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Xem lại danh sách điểm danh tự động, lịch sử đoạn chat và ghi chú bài giảng của từng buổi Meet bạn đã dạy
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              className="text-xs sm:text-sm font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer"
              value={selectedClassId}
              onChange={(e) => handleClassFilterChange(e.target.value)}
            >
              <option value="all">Tất cả lớp học bạn phụ trách</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Tìm kiếm theo tên bài học, lớp học, mã phòng hoặc ghi chú..."
          className="w-full bg-white border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 shadow-sm"
        />
      </div>

      {/* Sessions Grid */}
      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
        </div>
      ) : filteredSessions.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed border-2 bg-slate-50/50">
          <div className="w-16 h-16 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
            <Calendar className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-1">Chưa có lịch sử buổi Meet nào</h3>
          <p className="text-sm text-slate-500 max-w-md">
            Khi bạn tổ chức buổi dạy trực tuyến trong phòng Meet, toàn bộ thông tin buổi học, điểm danh và đoạn chat sẽ được lưu tại đây.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSessions.map((session) => (
            <Card 
              key={session.id} 
              className="p-5 flex flex-col justify-between hover:shadow-lg transition-all border border-slate-200/90 rounded-2xl group h-full"
            >
              <div className="space-y-3 min-w-0">
                {/* Badges row */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 min-w-0">
                  <Badge variant="default" className="text-xs bg-purple-50 text-purple-700 border-purple-200 font-semibold truncate max-w-[150px]">
                    {session.classroomName || 'Phòng Meet trực tuyến'}
                  </Badge>
                  <span className="text-[11px] font-medium text-slate-500 shrink-0">
                    {formatDateTime(session.startedAt)}
                  </span>
                </div>

                {/* Title */}
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-sm line-clamp-2 group-hover:text-purple-600 transition-colors">
                    {session.title}
                  </h3>
                  {session.lessonTitle && (
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">Bài giảng: {session.lessonTitle}</p>
                  )}
                </div>

                {/* Stat pills */}
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5 bg-slate-50 p-2 rounded-xl border border-slate-100 min-w-0">
                    <Clock className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                    <span className="truncate">{formatDuration(session.durationSeconds)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-50 p-2 rounded-xl border border-slate-100 min-w-0">
                    <Users className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="truncate">{session.participantCount || 0} học viên</span>
                  </div>
                </div>

                {/* Notes excerpt if any */}
                {session.notes && (
                  <div className="bg-amber-50/70 border border-amber-100 rounded-xl p-2.5 text-xs text-amber-900 line-clamp-2">
                    <span className="font-semibold text-amber-800">Ghi chú: </span>
                    {session.notes}
                  </div>
                )}
              </div>

              {/* Card Footer action button */}
              <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-400 truncate max-w-[120px]">
                  Phòng: {session.roomId}
                </span>

                <Button
                  size="sm"
                  onClick={() => handleOpenDetail(session.id)}
                  className="rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-medium text-xs gap-1.5 shadow-sm shrink-0"
                >
                  <span>Xem chi tiết</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* DETAIL MODAL */}
      {selectedSessionId && (
        <Modal
          isOpen={true}
          onClose={() => { setSelectedSessionId(null); setSessionDetail(null); }}
          title={sessionDetail?.title || "Chi tiết buổi Meet"}
          size="xl"
        >
          {isLoadingDetail || !sessionDetail ? (
            <div className="py-16 flex flex-col items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500 mb-3"></div>
              <p className="text-xs text-slate-500">Đang tải chi tiết điểm danh và lịch sử chat...</p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Session Overview Stats Banner */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <p className="text-slate-400 text-[11px]">Lớp học</p>
                  <p className="font-bold text-slate-800 truncate">{sessionDetail.classroomName || 'Phòng tự do'}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[11px]">Bắt đầu</p>
                  <p className="font-bold text-slate-800">{formatDateTime(sessionDetail.startedAt)}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[11px]">Thời lượng</p>
                  <p className="font-bold text-slate-800">{formatDuration(sessionDetail.durationSeconds)}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[11px]">Học viên</p>
                  <p className="font-bold text-purple-600">{sessionDetail.attendances?.length || sessionDetail.participantCount || 0} người</p>
                </div>
              </div>

              {/* Navigation Tabs inside Modal */}
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto scrollbar-hide whitespace-nowrap">
                <button
                  onClick={() => setDetailTab('attendance')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                    detailTab === 'attendance'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Điểm danh tự động ({sessionDetail.attendances?.length || 0})</span>
                </button>

                <button
                  onClick={() => setDetailTab('chat')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                    detailTab === 'chat'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Lịch sử đoạn chat ({sessionDetail.chatMessages?.length || 0})</span>
                </button>

                <button
                  onClick={() => setDetailTab('notes')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                    detailTab === 'notes'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Ghi chú của bạn</span>
                </button>

                <button
                  onClick={() => setDetailTab('recording')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                    detailTab === 'recording'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Xem lại video</span>
                </button>
              </div>

              {/* TAB 1: ATTENDANCE LIST */}
              {detailTab === 'attendance' && (
                <div className="space-y-3">
                  {!sessionDetail.attendances || sessionDetail.attendances.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-500 text-xs">
                      Không có bản ghi điểm danh nào cho buổi học này.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold">
                          <tr>
                            <th className="p-3">Học viên</th>
                            <th className="p-3">Giờ vào</th>
                            <th className="p-3">Giờ rời</th>
                            <th className="p-3">Thời gian có mặt</th>
                            <th className="p-3 text-right">Trạng thái</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {sessionDetail.attendances.map((att) => (
                            <tr key={att.id} className="hover:bg-slate-50/60 transition-colors">
                              <td className="p-3 font-semibold text-slate-800">
                                {att.studentName}
                              </td>
                              <td className="p-3 text-slate-600 font-mono">
                                {att.joinedAt ? new Date(att.joinedAt).toLocaleTimeString('vi-VN') : '—'}
                              </td>
                              <td className="p-3 text-slate-600 font-mono">
                                {att.leftAt ? new Date(att.leftAt).toLocaleTimeString('vi-VN') : 'Đến hết buổi'}
                              </td>
                              <td className="p-3 text-slate-700 font-medium">
                                {att.durationMinutes ? `${att.durationMinutes} phút` : 'Đầy đủ'}
                              </td>
                              <td className="p-3 text-right">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  att.status === 'PRESENT'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : att.status === 'LATE'
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-rose-100 text-rose-700'
                                }`}>
                                  {att.status === 'PRESENT' ? 'Đúng giờ' : att.status === 'LATE' ? 'Đi muộn' : 'Vắng'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: CHAT TRANSCRIPT */}
              {detailTab === 'chat' && (
                <div className="space-y-3">
                  {!sessionDetail.chatMessages || sessionDetail.chatMessages.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-500 text-xs">
                      Không có tin nhắn nào được gửi trong buổi học này.
                    </div>
                  ) : (
                    <div className="max-h-96 overflow-y-auto space-y-3 p-4 bg-slate-50/70 rounded-2xl border border-slate-200">
                      {sessionDetail.chatMessages.map((msg) => (
                        <div key={msg.id} className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-xs space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-800">{msg.senderName}</span>
                            <span className="text-slate-400 font-mono">
                              {new Date(msg.sentAt).toLocaleTimeString('vi-VN')}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: TEACHER NOTES */}
              {detailTab === 'notes' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                      Ghi chú, nhận xét và bài tập về nhà của buổi học
                    </label>
                    <textarea
                      rows={5}
                      value={editedNotes}
                      onChange={(e) => setEditedNotes(e.target.value)}
                      placeholder="Nhập ghi chú cho buổi học này..."
                      className="w-full bg-white border border-slate-300 rounded-2xl p-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    {notesSuccess ? (
                      <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Đã lưu ghi chú thành công!</span>
                      </span>
                    ) : <span />}

                    <Button
                      onClick={handleSaveNotes}
                      disabled={isSavingNotes}
                      className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold text-xs gap-1.5 rounded-xl shadow-sm"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{isSavingNotes ? 'Đang lưu...' : 'Lưu ghi chú'}</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* TAB 4: VIDEO PLAYBACK */}
              {detailTab === 'recording' && (
                <div className="space-y-3">
                  <input
                    ref={localVideoInputRef}
                    type="file"
                    accept="video/webm,video/mp4,video/*"
                    className="hidden"
                    onChange={handleLocalVideoFileChange}
                  />
                  {resolvedVideoUrl && !videoLoadError ? (
                    <div className="space-y-2">
                      <div className="aspect-video bg-black rounded-2xl overflow-hidden shadow-md">
                        <video
                          key={resolvedVideoUrl}
                          controls
                          autoPlay
                          playsInline
                          preload="auto"
                          className="w-full h-full object-contain"
                          src={resolvedVideoUrl}
                          onError={() => setVideoLoadError(true)}
                        />
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <Button
                          variant="outline"
                          onClick={() => localVideoInputRef.current?.click()}
                          className="text-xs gap-1.5 rounded-xl"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>Chọn tệp video từ máy</span>
                        </Button>
                        {sessionDetail.recordingId && (
                          <a
                            href={recordingApi.getRecordingDownloadUrl(sessionDetail.recordingId)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Tải video về máy</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-3">
                      <Video className="w-10 h-10 text-slate-400 mx-auto" />
                      <p className="text-xs text-slate-600 font-medium">
                        {videoLoadError
                          ? 'Không thể tải luồng phát trực tiếp từ máy chủ đám mây (tệp có thể đã bị dọn dẹp khi máy chủ khởi động lại).'
                          : 'Chưa tìm thấy bản ghi trực tuyến cho phiên học này.'}
                      </p>
                      <Button
                        onClick={() => localVideoInputRef.current?.click()}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 rounded-xl mx-auto"
                      >
                        <FolderOpen className="w-4 h-4" />
                        <span>Mở tệp bản ghi từ máy tính để xem</span>
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

export default MeetHistory;
