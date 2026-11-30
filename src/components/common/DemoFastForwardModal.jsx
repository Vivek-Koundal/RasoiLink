import React, { useState } from 'react';
import { FastForward, Clock, RotateCcw, X, Zap } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function DemoFastForwardModal() {
  const { virtualTimeOffset, fastForwardHours, resetFastForward, getEffectiveNow } = useApp();
  const [isOpen, setIsOpen] = useState(false);

  const effectiveDate = new Date(getEffectiveNow());
  const formattedTime = effectiveDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const offsetHours = (virtualTimeOffset / (1000 * 60 * 60)).toFixed(1);

  return (
    <div className="fixed bottom-5 right-5 z-50">
      
      {/* Collapsed Compact Floating Pill (Default) */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-full shadow-lg border backdrop-blur-md transition-all duration-200 transform hover:scale-105 ${
            virtualTimeOffset > 0
              ? 'bg-amber-600 text-white border-amber-400 shadow-amber-600/30'
              : 'bg-slate-900/90 text-slate-200 border-slate-700/80 hover:bg-slate-900 shadow-slate-900/40'
          }`}
          title="Open Hackathon Demo Time Machine"
        >
          <Clock className={`w-3.5 h-3.5 ${virtualTimeOffset > 0 ? 'text-white' : 'text-amber-400'}`} />
          <span className="text-xs font-bold tracking-tight">Demo Clock</span>
          {virtualTimeOffset > 0 ? (
            <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.2 rounded bg-white text-amber-700">
              +{offsetHours}h
            </span>
          ) : (
            <span className="text-[11px] font-mono text-slate-400">
              {formattedTime.slice(0, 5)}
            </span>
          )}
        </button>
      )}

      {/* Expanded Popover */}
      {isOpen && (
        <div className="bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700/80 p-4 w-72 backdrop-blur-md animate-fadeIn">
          
          {/* Header */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded-lg bg-amber-500/20 text-amber-400">
                <FastForward className="w-4 h-4" />
              </span>
              <div>
                <h4 className="text-xs font-bold text-slate-100">Hackathon Time Machine</h4>
                <p className="text-[10px] font-mono text-slate-400">Simulated: {formattedTime}</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-[11px] text-slate-300 leading-relaxed mb-3">
            Fast-forward simulated time to test timer triggers live:
          </p>

          <div className="grid grid-cols-2 gap-2 mb-2.5">
            <button
              onClick={() => fastForwardHours(1)}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-sm transition-colors"
            >
              <FastForward className="w-3.5 h-3.5" />
              +1 Hr (1h Handshake)
            </button>

            <button
              onClick={() => fastForwardHours(48)}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-colors"
            >
              <FastForward className="w-3.5 h-3.5" />
              +48 Hr (Proof Expire)
            </button>
          </div>

          {virtualTimeOffset > 0 && (
            <button
              onClick={resetFastForward}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium transition-colors"
            >
              <RotateCcw className="w-3 h-3 text-slate-400" />
              Reset to Live Clock
            </button>
          )}

        </div>
      )}

    </div>
  );
}
