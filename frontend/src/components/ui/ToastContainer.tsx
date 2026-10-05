import React from 'react';
import { useToastStore, ToastType } from '../../store/toastStore';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const icons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />,
  error: <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />,
  warning: <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />,
  info: <Info className="w-5 h-5 text-purple-500 shrink-0" />,
};

const toastStyles: Record<ToastType, string> = {
  success: 'bg-white/95 border-emerald-200 text-slate-800 shadow-emerald-500/10',
  error: 'bg-white/95 border-rose-200 text-slate-800 shadow-rose-500/10',
  warning: 'bg-white/95 border-amber-200 text-slate-800 shadow-amber-500/10',
  info: 'bg-white/95 border-purple-200 text-slate-800 shadow-purple-500/10',
};

const badgeStyles: Record<ToastType, string> = {
  success: 'bg-emerald-50 text-emerald-700',
  error: 'bg-rose-50 text-rose-700',
  warning: 'bg-amber-50 text-amber-700',
  info: 'bg-purple-50 text-purple-700',
};

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border shadow-lg backdrop-blur-md transition-all duration-300 animate-in slide-in-from-top-4 fade-in ${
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
            className="text-slate-400 hover:text-slate-600 p-1 -mr-1 -mt-1 rounded-lg transition-colors hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
