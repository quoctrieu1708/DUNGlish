import React from 'react';
import { User, Mic, MicOff, Video, VideoOff, Hand, Link, Check, Users } from 'lucide-react';
import { Button } from '../ui/Button';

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
  copied?: boolean;
}

export const ParticipantList: React.FC<ParticipantListProps> = ({ 
  participants, isCurrentUserTeacher, onLowerAllHands, onCopyInviteLink, copied 
}) => {
  const raisedCount = participants.filter(p => p.isHandRaised).length;

  return (
    <div className="flex flex-col h-full bg-slate-900 border-l border-slate-800 w-80 shrink-0 text-white shadow-xl z-20">
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-sky-400" />
          <h3 className="font-semibold text-slate-100">Người tham gia ({participants.length})</h3>
        </div>
        {raisedCount > 0 && isCurrentUserTeacher && onLowerAllHands && (
          <button
            onClick={onLowerAllHands}
            className="text-xs text-amber-400 hover:text-amber-300 font-medium underline"
          >
            Hạ tay ({raisedCount})
          </button>
        )}
      </div>

      {/* Quick Invite Link button */}
      {onCopyInviteLink && (
        <div className="p-3 bg-slate-800/60 border-b border-slate-800">
          <button
            onClick={onCopyInviteLink}
            className="w-full py-2 px-3 bg-primary-600/20 hover:bg-primary-600/30 text-primary-300 border border-primary-500/30 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Link className="w-4 h-4" />}
            <span>{copied ? 'Đã sao chép link mời!' : 'Sao chép liên kết mời'}</span>
          </button>
        </div>
      )}
      
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {participants.map((p) => (
          <div 
            key={p.id} 
            className={`flex items-center justify-between p-2.5 rounded-xl transition-colors ${p.isHandRaised ? 'bg-amber-500/10 border border-amber-500/20' : 'hover:bg-slate-800/60'}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${p.isTeacher ? 'bg-teal-600' : 'bg-sky-600'}`}>
                {p.name ? p.name.substring(0, 2).toUpperCase() : 'U'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-200 truncate flex items-center gap-1.5">
                  <span className="truncate">{p.name}</span>
                  {p.isHandRaised && (
                    <span title="Đang giơ tay phát biểu" className="text-amber-400 shrink-0">✋</span>
                  )}
                </p>
                <p className="text-xs text-slate-400">
                  {p.isTeacher ? 'Giáo viên' : 'Học viên'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-slate-400 shrink-0 ml-2">
              {p.isMicOn ? (
                <Mic className="w-4 h-4 text-emerald-400" />
              ) : (
                <MicOff className="w-4 h-4 text-danger-400" />
              )}
              {p.isCamOn ? (
                <Video className="w-4 h-4 text-emerald-400" />
              ) : (
                <VideoOff className="w-4 h-4 text-danger-400" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
