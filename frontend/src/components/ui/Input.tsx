import React from 'react';
import { cn } from '../../utils/cn';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
  variant?: 'default' | 'filled';
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, icon, variant = 'default', id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-[#2B1F4B] mb-2 leading-[22px]"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#6A5E8E]">
              {icon}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={cn(
              'block w-full rounded-[12px] transition-all text-sm h-12 pr-4 text-[#2B1F4B] placeholder-[#9A90B8] focus:outline-none',
              icon ? 'pl-10' : 'pl-4',
              variant === 'default'
                ? 'bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[#D8C6FF] focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20'
                : 'bg-[rgba(139,92,246,0.10)] border-[1.5px] border-transparent focus:bg-white focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20',
              error && 'border-[#EF4444] focus:ring-[#EF4444]/20 focus:border-[#EF4444]',
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="mt-1.5 text-xs font-medium text-[#EF4444]">{error}</p>}
        {helperText && !error && <p className="mt-1.5 text-xs text-[#6A5E8E]">{helperText}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
