import React from 'react';
import { User, Mic, MicOff, Video, VideoOff, Hand, Link, Check, Users, X } from 'lucide-react';

export interface Participant {
  id: string;
  name: string;
  isTeacher: boolean;
  isMicOn: boolean;
  isCamOn: boolean;
  isHandRaised?: boolean;
}

interface ParticipantListProps {
  participants: Participant[];
  isCurrentUserTeacher?: boolean;
  onLowerAllHands?: () => void;
  onCopyInviteLink?: () => void;
  onClose?: () => void;
  copied?: boolean;
}

export const ParticipantList: React.FC<ParticipantListProps> = ({ 
  participants, isCurrentUserTeacher, onLowerAllHands, onCopyInviteLink, onClose, copied 
}) => {
  const raisedCount = participants.filter(p => p.isHandRaised).length;

  return (
    <div className="flex flex-col h-full bg-white border-l border-rose-100 w-80 sm:w-88 shrink-0 text-slate-800 shadow-xl z-20">
      <div className="p-3.5 sm:p-4 border-b border-rose-100 flex items-center justify-between bg-white/95 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-rose-50 text-rose-500 rounded-xl border border-rose-100">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-800">Người tham gia ({participants.length})</h3>
            <p className="text-[11px] text-slate-400">Danh sách thành viên trong phòng</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {raisedCount > 0 && isCurrentUserTeacher && onLowerAllHands && (
            <button
              onClick={onLowerAllHands}
              className="text-xs text-amber-600 hover:text-amber-700 font-semibold px-2 py-1 bg-amber-50 rounded-lg border border-amber-200"
            >
              Hạ tay ({raisedCount})
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
              title="Đóng danh sách"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Invite Link button */}
      {onCopyInviteLink && (
        <div className="p-3 bg-rose-50/40 border-b border-rose-100">
          <button
            onClick={onCopyInviteLink}
            className="w-full py-2 px-3 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-2xs"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Link className="w-4 h-4 text-rose-500" />}
            <span>{copied ? 'Đã sao chép link mời!' : 'Sao chép liên kết mời'}</span>
          </button>
        </div>
      )}
      
      <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin scrollbar-thumb-slate-200">
        {participants.map((p) => (
          <div 
            key={p.id} 
            className={`flex items-center justify-between p-2.5 rounded-xl transition-colors ${
              p.isHandRaised ? 'bg-amber-50/70 border border-amber-200/80' : 'hover:bg-rose-50/50'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 shadow-xs ${
                p.isTeacher ? 'bg-rose-500 text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {p.name ? p.name.substring(0, 2).toUpperCase() : 'U'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate flex items-center gap-1.5">
                  <span className="truncate">{p.name}</span>
                  {p.isHandRaised && (
                    <span title="Đang giơ tay phát biểu" className="text-amber-500 shrink-0">✋</span>
                  )}
                </p>
                <p className="text-[11px] text-slate-400 font-medium">
                  {p.isTeacher ? 'Giáo viên' : 'Học viên'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-slate-400 shrink-0 ml-2">
              {p.isMicOn ? (
                <Mic className="w-4 h-4 text-emerald-600" />
              ) : (
                <MicOff className="w-4 h-4 text-danger-500" />
              )}
              {p.isCamOn ? (
                <Video className="w-4 h-4 text-emerald-600" />
              ) : (
                <VideoOff className="w-4 h-4 text-danger-500" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
