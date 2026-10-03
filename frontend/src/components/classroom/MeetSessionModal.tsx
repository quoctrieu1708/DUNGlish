import React, { useState } from 'react';
import { BookOpen, Users, Clock, FileText, CheckCircle2, X, Save, LogOut } from 'lucide-react';
import { Button } from '../ui/Button';

interface MeetSessionModalProps {
  isOpen: boolean;
  meetingTitle: string;
  classroomName?: string;
  durationSeconds: number;
  participantCount: number;
  onSaveAndLeave: (notes: string) => Promise<void> | void;
  onLeaveOnly: () => void;
  onClose: () => void;
  isSaving?: boolean;
}

export const MeetSessionModal: React.FC<MeetSessionModalProps> = ({
  isOpen,
  meetingTitle,
  classroomName,
  durationSeconds,
  participantCount,
  onSaveAndLeave,
  onLeaveOnly,
  onClose,
  isSaving = false
}) => {
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const formatDuration = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
      return `${hrs} giờ ${mins} phút ${secs} giây`;
    }
    return `${mins} phút ${secs} giây`;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveAndLeave(notes);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in font-sans">
      <div className="bg-white border border-rose-100 rounded-3xl w-full max-w-lg p-6 text-slate-800 shadow-2xl relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-rose-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center border border-rose-100">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Tổng kết & Lưu lịch sử buổi Meet</h3>
              <p className="text-xs text-slate-400">Dành riêng cho Giáo viên lưu thông tin bài giảng</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSaving}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Meeting Overview Stats */}
        <div className="my-5 p-4 bg-rose-50/40 rounded-2xl border border-rose-100 grid grid-cols-2 gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-rose-500 shrink-0" />
            <div className="min-w-0">
              <p className="text-slate-400 text-[11px]">Chủ đề</p>
              <p className="font-semibold text-slate-800 truncate">{meetingTitle}</p>
              {classroomName && <p className="text-[10px] text-rose-600 truncate">{classroomName}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-sky-500 shrink-0" />
            <div>
              <p className="text-slate-400 text-[11px]">Thời lượng dạy</p>
              <p className="font-semibold text-slate-800">{formatDuration(durationSeconds)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-emerald-500 shrink-0" />
            <div>
              <p className="text-slate-400 text-[11px]">Học viên tham gia</p>
              <p className="font-semibold text-slate-800">{participantCount} thành viên</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-amber-500 shrink-0" />
            <div>
              <p className="text-slate-400 text-[11px]">Điểm danh & Chat</p>
              <p className="font-semibold text-emerald-600">Tự động ghi lại</p>
            </div>
          </div>
        </div>

        {/* Teacher Notes Input Form */}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Ghi chú & Tóm tắt buổi học (Nhận xét, Bài tập về nhà)
            </label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="VD: Cả lớp đã nắm tốt kiến thức thì hiện tại hoàn thành. Bài tập về nhà: làm bài 1 đến 5 trang 42..."
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-400/20 leading-relaxed"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              * Lịch sử điểm danh chi tiết và tin nhắn trao đổi trong phòng sẽ được tự động đính kèm vào lịch sử buổi học.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-rose-100">
            <button
              type="button"
              onClick={onLeaveOnly}
              disabled={isSaving}
              className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Chỉ rời phòng (Không lưu ghi chú)</span>
            </button>

            <div className="w-full sm:w-auto flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={isSaving}
                className="w-full sm:w-auto text-xs rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                Tiếp tục ở lại
              </Button>

              <Button
                type="submit"
                size="sm"
                disabled={isSaving}
                className="w-full sm:w-auto bg-rose-500 hover:bg-rose-600 text-white font-semibold text-xs gap-1.5 rounded-xl shadow-md shadow-rose-500/20"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Đang lưu...' : 'Lưu lịch sử & Rời phòng'}</span>
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
