import React from 'react';
import { cn } from '../../utils/cn';

interface FillInBlankProps {
  content: string;
  value: string;
  onChange?: (val: string) => void;
  disabled?: boolean;
  correctAnswer?: string;
  showCorrect?: boolean;
}

export const FillInBlank: React.FC<FillInBlankProps> = ({
  content,
  value,
  onChange,
  disabled,
  correctAnswer,
  showCorrect,
}) => {
  // Simple representation assuming one blank for now.
  const isCorrect = showCorrect && value.trim().toLowerCase() === correctAnswer?.trim().toLowerCase();
  
  return (
    <div className="space-y-4">
      <div className="text-lg font-medium text-slate-800" dangerouslySetInnerHTML={{ __html: content }} />
      <div className="flex flex-col gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          disabled={disabled}
          placeholder="Điền vào chỗ trống..."
          className={cn(
            "w-full sm:w-96 p-3 border rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition-colors",
            disabled ? "bg-slate-50 border-slate-200" : "bg-white border-slate-300",
            showCorrect && isCorrect && "border-emerald-500 bg-emerald-50 text-emerald-900",
            showCorrect && !isCorrect && "border-danger-500 bg-danger-50 text-danger-900"
          )}
        />
        {showCorrect && !isCorrect && correctAnswer && (
          <p className="text-sm text-emerald-600 font-medium mt-1">
            Đáp án đúng: {correctAnswer}
          </p>
        )}
      </div>
    </div>
  );
};
