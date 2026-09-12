import React from 'react';
import { AudioPlayer } from '../ui/AudioPlayer';

interface ListeningQuestionProps {
  content: string;
  audioUrl: string;
  children?: React.ReactNode;
}

export const ListeningQuestion: React.FC<ListeningQuestionProps> = ({
  content,
  audioUrl,
  children,
}) => {
  return (
    <div className="space-y-6">
      <div className="p-4 bg-sky-50 border border-sky-100 rounded-2xl">
        <div className="text-sky-900 font-medium mb-4" dangerouslySetInnerHTML={{ __html: content }} />
        <AudioPlayer src={audioUrl} className="bg-white/50 border-sky-200" />
      </div>
      
      <div className="pl-4 border-l-4 border-sky-200">
        {children}
      </div>
    </div>
  );
};
