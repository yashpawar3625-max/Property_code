import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;

  return (
    <div className="no-print fixed bottom-20 lg:bottom-5 left-0 right-0 sm:left-auto sm:right-5 z-50 flex flex-col gap-2 max-w-sm w-full mx-auto sm:mx-0 px-4 sm:px-0 pointer-events-none">
      {toasts.map((t) => {
        const isError = t.type === 'error';
        const isInfo = t.type === 'info';
        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg text-sm font-medium transition-all ${
              isError
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : isInfo
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-emerald-200 text-slate-900'
            }`}
          >
            {isError ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            ) : isInfo ? (
              <Info className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            )}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-slate-600 shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
