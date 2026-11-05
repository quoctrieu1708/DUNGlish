import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';
import { cn } from '../../utils/cn';

interface ExamTimerProps {
  durationMinutes: number;
  startTime: Date;
  onTimeUp: () => void;
}

export const ExamTimer: React.FC<ExamTimerProps> = ({ durationMinutes, startTime, onTimeUp }) => {
  const [timeLeft, setTimeLeft] = useState<number>(durationMinutes * 60);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const end = new Date(startTime.getTime() + durationMinutes * 60000);
      const diff = Math.floor((end.getTime() - now.getTime()) / 1000);
      return diff > 0 ? diff : 0;
    };

    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      const current = calculateTimeLeft();
      setTimeLeft(current);
      if (current <= 0) {
        clearInterval(timer);
        onTimeUp();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [durationMinutes, startTime, onTimeUp]);

  const hours = Math.floor(timeLeft / 3600);
  const minutes = Math.floor((timeLeft % 3600) / 60);
  const seconds = timeLeft % 60;

  const percentage = (timeLeft / (durationMinutes * 60)) * 100;
  const isDanger = percentage < 15 || timeLeft < 300;
  const isWarning = percentage >= 15 && percentage < 35;

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 px-4 py-2 rounded-full text-[16px] font-extrabold tracking-tight transition-colors',
        isDanger
          ? 'bg-[rgba(239,68,68,0.16)] text-[#DC2626] animate-pulse'
          : isWarning
          ? 'bg-[rgba(245,158,11,0.18)] text-[#D97706]'
          : 'bg-[rgba(139,92,246,0.14)] text-[#5F34C7]'
      )}
    >
      <Clock className="w-4 h-4 shrink-0" />
      <span>
        {hours.toString().padStart(2, '0')} : {minutes.toString().padStart(2, '0')} : {seconds.toString().padStart(2, '0')}
      </span>
    </div>
  );
};
