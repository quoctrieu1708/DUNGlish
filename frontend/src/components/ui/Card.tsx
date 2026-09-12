import React from 'react';
import { cn } from '../../utils/cn';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  header?: React.ReactNode;
  footer?: React.ReactNode;
  headerGradient?: string;
  hoverEffect?: boolean;
}

export const Card: React.FC<CardProps> = ({
  className,
  children,
  header,
  footer,
  headerGradient,
  hoverEffect,
  ...props
}) => {
  return (
    <div 
      className={cn(
        "bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden",
        hoverEffect && "transition-transform hover:-translate-y-1 hover:shadow-lg duration-300",
        className
      )}
      {...props}
    >
      {header && (
        <div className={cn(
          "px-6 py-4 border-b border-slate-100",
          headerGradient
        )}>
          {header}
        </div>
      )}
      <div className="p-6">
        {children}
      </div>
      {footer && (
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50">
          {footer}
        </div>
      )}
    </div>
  );
};
