import React from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useTranslation } from 'react-i18next';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'md',
}) => {
  const { t } = useTranslation();

  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-2xl',
    '2xl': 'max-w-3xl',
    '3xl': 'max-w-4xl',
    '4xl': 'max-w-5xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden p-4">
      <div
        className="fixed inset-0 bg-[#2B1F4B]/35 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />
      <div
        className={cn(
          'relative w-full backdrop-blur-[16px] bg-[rgba(255,255,255,0.88)] border-[1.5px] border-[rgba(255,255,255,0.9)] rounded-[24px] shadow-[0px_16px_48px_0px_rgba(139,92,246,0.24)] flex flex-col max-h-[90vh] text-[#2B1F4B]',
          sizes[size],
          'animate-in fade-in zoom-in-95 duration-200'
        )}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#D8C6FF]/60">
          <h3 className="text-lg font-display font-bold text-[#2B1F4B]">{title}</h3>
          <button
            onClick={onClose}
            className="text-[#6A5E8E] hover:text-[#2B1F4B] transition-colors p-1.5 rounded-xl hover:bg-[rgba(139,92,246,0.14)]"
            title={t('common.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto scrollbar-custom flex-1">{children}</div>
        {footer && (
          <div className="px-6 py-4 border-t border-[#D8C6FF]/60 bg-[rgba(139,92,246,0.06)] rounded-b-[24px]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
