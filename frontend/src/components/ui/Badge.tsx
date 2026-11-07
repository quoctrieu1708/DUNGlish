import React from 'react';
import { cn } from '../../utils/cn';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
  size?: 'sm' | 'md';
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size = 'md',
  dot = true,
  children,
  ...props
}) => {
  const variants = {
    default: 'bg-[rgba(139,92,246,0.14)] text-[#2B1F4B]',
    primary: 'bg-[rgba(139,92,246,0.14)] text-[#2B1F4B]',
    accent: 'bg-[rgba(56,189,248,0.18)] text-[#1FA6E8]',
    success: 'bg-[rgba(16,185,129,0.16)] text-[#2B1F4B]',
    warning: 'bg-[rgba(245,158,11,0.18)] text-[#2B1F4B]',
    danger: 'bg-[rgba(239,68,68,0.14)] text-[#2B1F4B]',
    info: 'bg-[rgba(56,189,248,0.18)] text-[#2B1F4B]',
  };

  const dotColors = {
    default: 'bg-[#8B5CF6]',
    primary: 'bg-[#8B5CF6]',
    accent: 'bg-[#38BDF8]',
    success: 'bg-[#10B981]',
    warning: 'bg-[#F59E0B]',
    danger: 'bg-[#EF4444]',
    info: 'bg-[#38BDF8]',
  };

  const sizes = {
    sm: 'pl-2.5 pr-3 py-1 text-xs',
    md: 'pl-2.5 pr-3 py-1 text-xs',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-semibold rounded-full whitespace-nowrap',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {dot && (
        <span className={cn('w-[7px] h-[7px] rounded-full shrink-0', dotColors[variant])} />
      )}
      {children}
    </span>
  );
};
