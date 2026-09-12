import React from 'react';
import { cn } from '../../utils/cn';

interface EssayQuestionProps {
  content: string;
  value: string;
  onChange?: (val: string) => void;
  disabled?: boolean;
}

export const EssayQuestion: React.FC<EssayQuestionProps> = ({
  content,
  value,
  onChange,
  disabled,
}) => {
  return (
    <div className="space-y-4">
      <div className="text-lg font-medium text-slate-800" dangerouslySetInnerHTML={{ __html: content }} />
      <div className="relative">
        <textarea
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          disabled={disabled}
          placeholder="Nhập câu trả lời của bạn..."
          className={cn(
            "w-full p-4 border rounded-xl h-48 resize-y focus:ring-2 focus:ring-primary-500 outline-none transition-colors",
            disabled ? "bg-slate-50 border-slate-200 text-slate-600" : "bg-white border-slate-300"
          )}
        />
        <div className="absolute bottom-3 right-3 text-xs text-slate-400">
          {value.length} ký tự
        </div>
      </div>
    </div>
  );
};
