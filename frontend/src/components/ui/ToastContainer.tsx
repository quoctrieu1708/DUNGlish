import React from 'react';
import { useToastStore, ToastType } from '../../store/toastStore';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const icons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />,
  error: <AlertCircle className="w-5 h-5 text-[#EF4444] shrink-0" />,
  warning: <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0" />,
  info: <Info className="w-5 h-5 text-[#8B5CF6] shrink-0" />,
};

const toastStyles: Record<ToastType, string> = {
  success: 'bg-[rgba(255,255,255,0.88)] border-[#10B981]/40 text-[#2B1F4B] shadow-[0px_10px_32px_0px_rgba(16,185,129,0.18)]',
  error: 'bg-[rgba(255,255,255,0.88)] border-[#EF4444]/40 text-[#2B1F4B] shadow-[0px_10px_32px_0px_rgba(239,68,68,0.18)]',
  warning: 'bg-[rgba(255,255,255,0.88)] border-[#F59E0B]/40 text-[#2B1F4B] shadow-[0px_10px_32px_0px_rgba(245,158,11,0.18)]',
  info: 'bg-[rgba(255,255,255,0.88)] border-[#D8C6FF] text-[#2B1F4B] shadow-[0px_10px_32px_0px_rgba(139,92,246,0.20)]',
};

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-3 p-4 rounded-[20px] border-[1.5px] backdrop-blur-xl transition-all duration-300 animate-in slide-in-from-top-4 fade-in ${
            toastStyles[toast.type]
          }`}
          role="alert"
        >
          <div className="mt-0.5">{icons[toast.type]}</div>
          <div className="flex-1 text-sm font-medium leading-relaxed pr-1">
            {toast.message}
          </div>
          <button
            onClick={() => removeToast(toast.id)}
            className="text-[#6A5E8E] hover:text-[#2B1F4B] p-1 -mr-1 -mt-1 rounded-lg transition-colors hover:bg-[rgba(139,92,246,0.14)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
