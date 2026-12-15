'use client';

import React, { useEffect } from 'react';
import { CheckCircle2, Send, X, Bell } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'DISPATCH' | 'RESOLVE' | 'INFO';
  title: string;
  message: string;
  timestamp?: string;
  ticketNumber?: string;
}

interface IcpToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const IcpToast: React.FC<IcpToastProps> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (!toast) return;
    // Auto-dismiss after 8 seconds so the user has ample time to read
    const timer = setTimeout(() => {
      onDismiss();
    }, 8000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isDispatch = toast.type === 'DISPATCH';
  const isResolve = toast.type === 'RESOLVE';

  return (
    <aside 
      aria-label="ICP Notification"
      className="fixed top-20 sm:top-24 right-4 sm:right-6 z-[100] max-w-lg w-[calc(100%-2rem)] sm:w-full animate-in slide-in-from-top-4 fade-in duration-300 pointer-events-auto"
    >
      <div className={`rounded-2xl p-4 sm:p-5 shadow-2xl border-2 transition-all relative ${
        isDispatch
          ? 'bg-white dark:bg-[#16171b] border-aditya-gold text-slate-900 dark:text-white ring-2 ring-aditya-gold/20'
          : isResolve
          ? 'bg-white dark:bg-[#16171b] border-emerald-500 text-slate-900 dark:text-white ring-2 ring-emerald-500/20'
          : 'bg-white dark:bg-[#16171b] border-blue-500 text-slate-900 dark:text-white ring-2 ring-blue-500/20'
      }`}>
        <div className="flex items-start gap-3.5">
          {/* Distinct Leading Icon */}
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
            isDispatch
              ? 'bg-aditya-gold text-aditya-navy-950 font-bold'
              : isResolve
              ? 'bg-emerald-600 text-white'
              : 'bg-blue-600 text-white'
          }`}>
            {isDispatch ? (
              <Send className="w-5 h-5 text-aditya-navy-950" />
            ) : isResolve ? (
              <CheckCircle2 className="w-5 h-5 text-white" />
            ) : (
              <Bell className="w-5 h-5 text-white" />
            )}
          </div>

          {/* Text Content */}
          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={`text-[10px] sm:text-[11px] font-mono font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider ${
                isDispatch
                  ? 'bg-aditya-gold text-aditya-navy-950'
                  : isResolve
                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 border border-emerald-400'
                  : 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200 border border-blue-400'
              }`}>
                {isDispatch ? 'ICP Ticket Dispatched' : isResolve ? 'Ticket Solved & Archived' : 'ICP Notification'}
              </span>

              {toast.ticketNumber && (
                <span className="text-xs font-mono font-extrabold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                  #{toast.ticketNumber}
                </span>
              )}
            </div>

            <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
              {toast.title}
            </h4>

            <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 mt-1.5 leading-relaxed break-words">
              {toast.message}
            </p>
          </div>

          {/* Prominent Dismiss (X) Button */}
          <button
            type="button"
            onClick={onDismiss}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors shrink-0 shadow-xs cursor-pointer"
            title="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Ambient progress line */}
        <div className="mt-3.5 w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div className={`h-full animate-progress ${
            isDispatch ? 'bg-gradient-to-r from-aditya-gold via-amber-500 to-aditya-gold' : 'bg-gradient-to-r from-emerald-500 to-teal-400'
          }`} />
        </div>
      </div>
    </aside>
  );
};
