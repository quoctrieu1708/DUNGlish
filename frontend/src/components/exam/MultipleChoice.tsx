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

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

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
      <div
        className="p-5 rounded-[16px] bg-[rgba(139,92,246,0.12)] text-[16px] font-semibold text-[#2B1F4B] leading-[24px]"
        dangerouslySetInnerHTML={{ __html: content }}
      />
      <div className="space-y-3">
        {options.map((opt, idx) => {
          const isSelected = selectedId === opt.id;
          const isCorrectOption = opt.id === correctId;
          const showAsCorrect = showCorrect && isCorrectOption;
          const showAsIncorrect = showCorrect && isSelected && !isCorrectOption;
          const letter = OPTION_LETTERS[idx] || String(idx + 1);

          return (
            <button
              type="button"
              key={opt.id}
              onClick={() => !disabled && onSelect?.(opt.id)}
              disabled={disabled}
              className={cn(
                'w-full flex items-center gap-3.5 px-4 py-3.5 rounded-[16px] text-left transition-all cursor-pointer',
                !disabled && !isSelected && !showCorrect && 'bg-white/75 border-[1.5px] border-white/85 hover:bg-white/95 hover:border-[#8B5CF6]/40',
                isSelected && !showCorrect && 'bg-[rgba(139,92,246,0.22)] border-2 border-[#8B5CF6]',
                showAsCorrect && 'bg-[rgba(16,185,129,0.16)] border-2 border-[#10B981] text-[#059669]',
                showAsIncorrect && 'bg-[rgba(239,68,68,0.16)] border-2 border-[#EF4444] text-[#DC2626]',
                disabled && !showAsCorrect && !showAsIncorrect && 'opacity-75 cursor-not-allowed bg-white/60 border-[1.5px] border-white/85'
              )}
            >
              <span
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 transition-colors',
                  isSelected && !showCorrect
                    ? 'bg-[#8B5CF6] text-white'
                    : showAsCorrect
                    ? 'bg-[#10B981] text-white'
                    : showAsIncorrect
                    ? 'bg-[#EF4444] text-white'
                    : 'bg-[rgba(139,92,246,0.16)] text-[#5F34C7]'
                )}
              >
                {letter}
              </span>
              <span className="text-[14px] font-semibold text-[#2B1F4B] leading-[20px]">
                {opt.content}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
