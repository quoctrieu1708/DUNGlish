import React from 'react';
import { Card } from './Card';
import { Button } from './Button';
import { LucideIcon, Sparkles } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
  actionIcon?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Sparkles,
  title,
  description,
  actionText,
  onAction,
  actionIcon,
  className
}) => {
  return (
    <Card className={`flex flex-col items-center justify-center p-12 text-center bg-white border border-dashed border-purple-200/80 rounded-2xl ${className || ''}`}>
      <div className="w-16 h-16 bg-purple-50 rounded-2xl flex items-center justify-center mb-4 text-purple-600 border border-purple-100/60 shadow-xs">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-semibold text-slate-800 mb-1.5">{title}</h3>
      {description && (
        <p className="text-slate-500 text-sm max-w-md mb-6 leading-relaxed">
          {description}
        </p>
      )}
      {actionText && onAction && (
        <Button
          onClick={onAction}
          leftIcon={actionIcon}
          className="bg-purple-600 hover:bg-purple-700 text-white shadow-sm hover:shadow transition-all"
        >
          {actionText}
        </Button>
      )}
    </Card>
  );
};
