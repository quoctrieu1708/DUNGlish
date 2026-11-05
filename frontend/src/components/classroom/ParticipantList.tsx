import React from 'react';
import { Mic, MicOff, Video, VideoOff, Link, Check } from 'lucide-react';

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
  participants,
  isCurrentUserTeacher,
  onLowerAllHands,
  onCopyInviteLink,
  copied,
}) => {
  const raisedCount = participants.filter((p) => p.isHandRaised).length;

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full text-[#2B1F4B] gap-3">
      {raisedCount > 0 && isCurrentUserTeacher && onLowerAllHands && (
        <button
          onClick={onLowerAllHands}
          className="w-full py-2 px-3 bg-[rgba(245,158,11,0.18)] text-[#2B1F4B] rounded-[12px] text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          <span>✋ Hạ tất cả tay ({raisedCount})</span>
        </button>
      )}

      {onCopyInviteLink && (
        <button
          onClick={onCopyInviteLink}
          className="w-full py-2.5 px-3 bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.22)] border border-[#D8C6FF] text-[#5F34C7] rounded-[12px] text-xs font-semibold flex items-center justify-center gap-2 transition-all"
        >
          {copied ? (
            <Check className="w-4 h-4 text-[#10B981]" />
          ) : (
            <Link className="w-4 h-4 text-[#7544E6]" />
          )}
          <span>{copied ? 'Đã sao chép link mời!' : 'Sao chép liên kết mời'}</span>
        </button>
      )}

      <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-custom">
        {participants.map((p) => (
          <div
            key={p.id}
            className={`flex items-center justify-between p-3 rounded-[16px] border border-[rgba(255,255,255,0.85)] transition-colors ${
              p.isHandRaised
                ? 'bg-[rgba(245,158,11,0.18)]'
                : 'bg-[rgba(255,255,255,0.58)] hover:bg-[rgba(139,92,246,0.10)]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] flex items-center justify-center text-white text-xs font-bold shrink-0">
                {p.name ? p.name.substring(0, 2).toUpperCase() : 'U'}
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-[#2B1F4B] truncate flex items-center gap-1.5">
                  <span className="truncate">{p.name}</span>
                  {p.isHandRaised && (
                    <span title="Đang giơ tay phát biểu" className="text-[#F59E0B] shrink-0">
                      ✋
                    </span>
                  )}
                </p>
                <p className="text-[12px] text-[#6A5E8E]">
                  {p.isTeacher ? 'Giáo viên' : 'Học viên'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 ml-2">
              {p.isMicOn ? (
                <Mic className="w-4 h-4 text-[#10B981]" />
              ) : (
                <MicOff className="w-4 h-4 text-[#EF4444]" />
              )}
              {p.isCamOn ? (
                <Video className="w-4 h-4 text-[#10B981]" />
              ) : (
                <VideoOff className="w-4 h-4 text-[#EF4444]" />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
