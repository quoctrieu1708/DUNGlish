import React from 'react';
import { cn } from '../../utils/cn';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading,
      fullWidth,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-semibold rounded-[12px] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/40 disabled:opacity-50 disabled:pointer-events-none';

    const variants = {
      primary:
        'bg-[#8B5CF6] text-white hover:bg-[#7544E6] shadow-[0px_8px_16px_0px_rgba(139,92,246,0.42)] hover:shadow-[0px_10px_22px_0px_rgba(139,92,246,0.5)]',
      secondary:
        'bg-[rgba(139,92,246,0.14)] border border-[#D8C6FF] text-[#5F34C7] hover:bg-[rgba(139,92,246,0.22)]',
      danger:
        'bg-[#EF4444] text-white hover:bg-[#DC2626] shadow-[0px_8px_16px_0px_rgba(239,68,68,0.32)]',
      outline:
        'bg-[rgba(139,92,246,0.10)] border border-[#D8C6FF] text-[#5F34C7] hover:bg-[rgba(139,92,246,0.18)]',
      ghost:
        'text-[#7544E6] hover:bg-[rgba(139,92,246,0.12)]',
    };

    const sizes = {
      sm: 'h-9 px-4 text-xs sm:text-sm',
      md: 'h-11 px-[22px] text-sm',
      lg: 'h-12 px-7 text-base',
    };

    return (
      <button
        ref={ref}
        className={cn(
          baseStyles,
          variants[variant],
          sizes[size],
          fullWidth && 'w-full',
          className
        )}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        {!isLoading && leftIcon && <span className="mr-2 flex items-center">{leftIcon}</span>}
        {children}
        {!isLoading && rightIcon && <span className="ml-2 flex items-center">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
