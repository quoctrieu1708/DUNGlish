import React from 'react';
import { cn } from '../../utils/cn';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  header?: React.ReactNode;
  footer?: React.ReactNode;
  headerGradient?: string;
  hoverEffect?: boolean;
  noPadding?: boolean;
}

export const Card: React.FC<CardProps> = ({
  className,
  children,
  header,
  footer,
  headerGradient,
  hoverEffect,
  noPadding,
  ...props
}) => {
  const hasCustomPadding = noPadding || /(^|\s)p[xytrbl]?-/.test(className || '');

  return (
    <div
      className={cn(
        'backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] rounded-[24px] shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] border-[1.5px] border-[rgba(255,255,255,0.85)] overflow-hidden text-[#2B1F4B]',
        hoverEffect && 'transition-all hover:-translate-y-1 hover:shadow-[0px_14px_36px_0px_rgba(139,92,246,0.24)] duration-300',
        className
      )}
      {...props}
    >
      {header && (
        <div
          className={cn(
            'px-6 py-4 border-b border-[#D8C6FF]/60',
            headerGradient
          )}
        >
          {header}
        </div>
      )}
      {hasCustomPadding ? (
        children
      ) : (
        <div className="p-6">{children}</div>
      )}
      {footer && (
        <div className="px-6 py-4 border-t border-[#D8C6FF]/60 bg-[rgba(139,92,246,0.06)]">
          {footer}
        </div>
      )}
    </div>
  );
};
