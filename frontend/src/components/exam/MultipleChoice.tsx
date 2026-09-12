import React from 'react';
import { cn } from '../../utils/cn';

interface Option {
  id: number;
  content: string;
}

interface MultipleChoiceProps {
  content: string;
  options: Option[];
  selectedId?: number;
  onSelect?: (id: number) => void;
  disabled?: boolean;
  correctId?: number;
  showCorrect?: boolean;
}

export const MultipleChoice: React.FC<MultipleChoiceProps> = ({
  content,
  options,
  selectedId,
  onSelect,
  disabled,
  correctId,
  showCorrect,
}) => {
  return (
    <div className="space-y-4">
      <div className="text-lg font-medium text-slate-800" dangerouslySetInnerHTML={{ __html: content }} />
      <div className="space-y-2">
        {options.map((opt) => {
          const isSelected = selectedId === opt.id;
          const isCorrectOption = opt.id === correctId;
          const showAsCorrect = showCorrect && isCorrectOption;
          const showAsIncorrect = showCorrect && isSelected && !isCorrectOption;

          return (
            <label
              key={opt.id}
              className={cn(
                "flex items-center p-4 border rounded-xl cursor-pointer transition-colors",
                !disabled && "hover:bg-slate-50",
                isSelected && !showCorrect && "border-primary-500 bg-primary-50",
                !isSelected && !showCorrect && "border-slate-200 bg-white",
                showAsCorrect && "border-emerald-500 bg-emerald-50 text-emerald-900",
                showAsIncorrect && "border-danger-500 bg-danger-50 text-danger-900",
                disabled && !showAsCorrect && !showAsIncorrect && "opacity-75 cursor-not-allowed bg-slate-50 border-slate-200"
              )}
            >
              <input
                type="radio"
                name={`mc-${content.slice(0, 10)}`}
                className="w-4 h-4 text-primary-600 border-slate-300 focus:ring-primary-500"
                checked={isSelected}
                onChange={() => !disabled && onSelect?.(opt.id)}
                disabled={disabled}
              />
              <span className="ml-3 text-slate-700 font-medium">{opt.content}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
};
