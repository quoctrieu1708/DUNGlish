import React from 'react';
import { User, Mic, MicOff, Video, VideoOff } from 'lucide-react';

interface Participant {
  id: string;
  name: string;
  isTeacher: boolean;
  isMicOn: boolean;
  isCamOn: boolean;
}

interface ParticipantListProps {
  participants: Participant[];
}

export const ParticipantList: React.FC<ParticipantListProps> = ({ participants }) => {
  return (
    <div className="flex flex-col h-full bg-white border-l border-slate-200 w-80 shrink-0">
      <div className="p-4 border-b border-slate-100">
        <h3 className="font-semibold text-slate-800">Người tham gia ({participants.length})</h3>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2">
        {participants.map((p) => (
          <div key={p.id} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg">
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${p.isTeacher ? 'bg-teal-500' : 'bg-sky-500'}`}>
                {p.name.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium text-slate-800">{p.name}</p>
                <p className="text-xs text-slate-500">{p.isTeacher ? 'Giáo viên' : 'Học sinh'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              {p.isMicOn ? <Mic className="w-4 h-4 text-slate-600" /> : <MicOff className="w-4 h-4 text-danger-500" />}
              {p.isCamOn ? <Video className="w-4 h-4 text-slate-600" /> : <VideoOff className="w-4 h-4 text-danger-500" />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
