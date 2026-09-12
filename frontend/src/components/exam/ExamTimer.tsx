import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useTranslation } from 'react-i18next';

interface ExamTimerProps {
  durationMinutes: number;
  startTime: Date;
  onTimeUp: () => void;
}

export const ExamTimer: React.FC<ExamTimerProps> = ({ durationMinutes, startTime, onTimeUp }) => {
  const { t } = useTranslation();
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

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  
  const percentage = (timeLeft / (durationMinutes * 60)) * 100;
  const isDanger = percentage < 20 || timeLeft < 300; // < 5 mins
  const isWarning = percentage >= 20 && percentage < 50;

  return (
    <div className={cn(
      "flex items-center gap-2 px-4 py-2 rounded-full font-mono text-lg font-bold transition-colors",
      isDanger ? "bg-danger-100 text-danger-700 animate-pulse" : 
      isWarning ? "bg-amber-100 text-amber-700" : 
      "bg-emerald-100 text-emerald-700"
    )}>
      <Clock className="w-5 h-5" />
      {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
    </div>
  );
};
