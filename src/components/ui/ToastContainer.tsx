import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 max-w-sm no-print">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-elevated border text-sm font-medium transition-all ${
            t.type === 'error'
              ? 'bg-red-600 text-white border-red-500'
              : t.type === 'info'
              ? 'bg-[#1A120F] text-white border-white/10'
              : 'bg-white text-[#1A120F] border-black/10'
          }`}
        >
          {t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : t.type === 'info' ? (
            <Info className="w-4 h-4 text-[#6DB6F4] shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="opacity-60 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
