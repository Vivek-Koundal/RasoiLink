import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function TimerBadge({ targetDate, label = "Time Left", onExpire = null, variant = "pill" }) {
  const { getEffectiveNow } = useApp();
  const [timeLeft, setTimeLeft] = useState({ totalMs: 0, hours: 0, minutes: 0, seconds: 0, isExpired: false });

  useEffect(() => {
    const calculate = () => {
      const targetMs = new Date(targetDate).getTime();
      const currentMs = getEffectiveNow();
      const diff = targetMs - currentMs;

      if (diff <= 0) {
        setTimeLeft({ totalMs: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true });
        if (onExpire) onExpire();
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft({ totalMs: diff, hours, minutes, seconds, isExpired: false });
      }
    };

    calculate();
    const timer = setInterval(calculate, 1000);
    return () => clearInterval(timer);
  }, [targetDate, getEffectiveNow]);

  if (timeLeft.isExpired) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
        <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
        {label}: Expired
      </span>
    );
  }

  // Color coding by urgency
  const isUrgent = timeLeft.totalMs < 60 * 60 * 1000; // < 1 hour
  const isWarning = timeLeft.totalMs < 2 * 60 * 60 * 1000; // < 2 hours

  let bgClass = "bg-emerald-50 text-emerald-800 border-emerald-200";
  let pulseClass = "";

  if (isUrgent) {
    bgClass = "bg-rose-50 text-rose-800 border-rose-200";
    pulseClass = "animate-pulse";
  } else if (isWarning) {
    bgClass = "bg-amber-50 text-amber-800 border-amber-200";
  }

  const pad = (n) => String(n).padStart(2, '0');

  if (variant === "compact") {
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-medium border ${bgClass}`}>
        <Clock className="w-3 h-3" />
        {timeLeft.hours > 0 ? `${timeLeft.hours}h ` : ''}{pad(timeLeft.minutes)}m {pad(timeLeft.seconds)}s
      </span>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border shadow-xs ${bgClass} ${pulseClass}`}>
      <Clock className={`w-3.5 h-3.5 ${isUrgent ? 'text-rose-600' : 'text-slate-600'}`} />
      <span className="font-semibold text-slate-700">{label}:</span>
      <span className="font-mono font-bold tracking-tight">
        {timeLeft.hours > 0 && <span>{timeLeft.hours}h </span>}
        <span>{pad(timeLeft.minutes)}m </span>
        <span>{pad(timeLeft.seconds)}s</span>
      </span>
    </div>
  );
}
