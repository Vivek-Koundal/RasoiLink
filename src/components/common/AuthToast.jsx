import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function AuthToast() {
  const { authAlert, clearAuthAlert } = useApp();

  if (!authAlert) return null;

  const isWarning = authAlert.type === 'warning' || authAlert.type === 'error';
  const isSuccess = authAlert.type === 'success';

  let bgClass = "bg-slate-900 text-white border-slate-700";
  let icon = <Info className="w-4 h-4 text-blue-400 shrink-0" />;

  if (isWarning) {
    bgClass = "bg-rose-950/95 text-rose-100 border-rose-500/80 shadow-rose-900/40";
    icon = <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />;
  } else if (isSuccess) {
    bgClass = "bg-emerald-950/95 text-emerald-100 border-emerald-500/80 shadow-emerald-900/40";
    icon = <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />;
  }

  return (
    <div className="fixed top-20 right-4 sm:right-8 z-50 animate-bounce-short">
      <div className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-xl backdrop-blur-md max-w-md ${bgClass}`}>
        {icon}
        <p className="text-xs font-semibold leading-snug flex-1">
          {authAlert.message}
        </p>
        <button
          onClick={clearAuthAlert}
          className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
