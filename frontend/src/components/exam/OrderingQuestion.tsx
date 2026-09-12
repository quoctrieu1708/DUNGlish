import React from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '../../utils/cn';

interface OrderItem {
  id: number;
  content: string;
}

interface OrderingQuestionProps {
  content: string;
  items: OrderItem[];
  value: number[]; // Array of ids in current order
  onChange?: (val: number[]) => void;
  disabled?: boolean;
  correctOrderIds?: number[];
  showCorrect?: boolean;
}

export const OrderingQuestion: React.FC<OrderingQuestionProps> = ({
  content,
  items,
  value,
  onChange,
  disabled,
  correctOrderIds,
  showCorrect,
}) => {
  const currentOrder = value.length ? value : items.map(i => i.id);

  const moveItem = (index: number, direction: 'up' | 'down') => {
    if (disabled || !onChange) return;
    const newOrder = [...currentOrder];
    if (direction === 'up' && index > 0) {
      [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
    } else if (direction === 'down' && index < newOrder.length - 1) {
      [newOrder[index + 1], newOrder[index]] = [newOrder[index], newOrder[index + 1]];
    }
    onChange(newOrder);
  };

  return (
    <div className="space-y-4">
      <div className="text-lg font-medium text-slate-800" dangerouslySetInnerHTML={{ __html: content }} />
      <div className="space-y-2">
        {currentOrder.map((id, idx) => {
          const item = items.find(i => i.id === id);
          if (!item) return null;
          
          const isCorrectPosition = showCorrect && correctOrderIds && correctOrderIds[idx] === id;

          return (
            <div 
              key={id}
              className={cn(
                "flex items-center gap-3 p-3 border rounded-xl bg-white",
                showCorrect && isCorrectPosition && "border-emerald-500 bg-emerald-50",
                showCorrect && !isCorrectPosition && "border-danger-500 bg-danger-50"
              )}
            >
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 text-sm">
                {idx + 1}
              </div>
              <div className="flex-1 font-medium text-slate-700">{item.content}</div>
              {!disabled && (
                <div className="flex flex-col gap-1">
                  <button onClick={() => moveItem(idx, 'up')} disabled={idx === 0} className="p-1 hover:bg-slate-100 rounded disabled:opacity-30">
                    <ArrowUp className="w-4 h-4 text-slate-500" />
                  </button>
                  <button onClick={() => moveItem(idx, 'down')} disabled={idx === currentOrder.length - 1} className="p-1 hover:bg-slate-100 rounded disabled:opacity-30">
                    <ArrowDown className="w-4 h-4 text-slate-500" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {showCorrect && correctOrderIds && (
        <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
          <p className="text-sm font-semibold text-emerald-800 mb-2">Thứ tự đúng:</p>
          <ol className="list-decimal list-inside text-sm text-emerald-700">
            {correctOrderIds.map(id => (
              <li key={`correct-${id}`}>{items.find(i => i.id === id)?.content}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
};
