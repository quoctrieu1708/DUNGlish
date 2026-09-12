import React from 'react';
import { cn } from '../../utils/cn';

// Minimal matching representation
interface Pair {
  id: number;
  leftItem: string;
  rightItem: string;
}

interface MatchingQuestionProps {
  content: string;
  pairs: Pair[];
  value: Record<number, number>; // leftId -> rightId
  onChange?: (val: Record<number, number>) => void;
  disabled?: boolean;
  showCorrect?: boolean;
}

export const MatchingQuestion: React.FC<MatchingQuestionProps> = ({
  content,
  pairs,
  value,
  onChange,
  disabled,
  showCorrect,
}) => {
  // For simplicity, we use dropdowns next to each left item
  const rightItems = pairs.map(p => ({ id: p.id, text: p.rightItem })).sort(() => Math.random() - 0.5);

  const handleChange = (leftId: number, rightIdStr: string) => {
    if (!onChange) return;
    const newVal = { ...value, [leftId]: Number(rightIdStr) };
    onChange(newVal);
  };

  return (
    <div className="space-y-6">
      <div className="text-lg font-medium text-slate-800" dangerouslySetInnerHTML={{ __html: content }} />
      <div className="space-y-3">
        {pairs.map((pair) => {
          const selectedRightId = value[pair.id];
          const isCorrect = showCorrect && selectedRightId === pair.id;

          return (
            <div key={pair.id} className="flex items-center gap-4 p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="flex-1 font-medium text-slate-700 p-2 bg-white rounded border border-slate-100 shadow-sm">
                {pair.leftItem}
              </div>
              <div className="w-8 flex items-center justify-center text-slate-400">→</div>
              <div className="flex-1">
                <select
                  value={selectedRightId || ''}
                  onChange={(e) => handleChange(pair.id, e.target.value)}
                  disabled={disabled}
                  className={cn(
                    "w-full p-2.5 border rounded outline-none focus:ring-2 focus:ring-primary-500",
                    disabled ? "bg-slate-100 border-slate-200" : "bg-white border-slate-300",
                    showCorrect && isCorrect && "border-emerald-500 text-emerald-700 bg-emerald-50",
                    showCorrect && !isCorrect && "border-danger-500 text-danger-700 bg-danger-50"
                  )}
                >
                  <option value="" disabled>-- Chọn --</option>
                  {/* Normally we'd shuffle and keep them consistent, but this is a simple mock */}
                  {pairs.map(p => (
                    <option key={p.id} value={p.id}>{p.rightItem}</option>
                  ))}
                </select>
                {showCorrect && !isCorrect && (
                  <p className="text-xs text-emerald-600 mt-1">Đúng: {pair.rightItem}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
