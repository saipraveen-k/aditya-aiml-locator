import React, { useState } from 'react';
import { DiscrepancyInfo, Student } from '@/data/mockStudents';
import { AlertTriangle, MapPin, BellRing, Check, Send, Sparkles } from 'lucide-react';

interface DiscrepancyCardProps {
  student: Student;
  onOpenNotifyModal: () => void;
}

export const DiscrepancyCard: React.FC<DiscrepancyCardProps> = ({
  student,
  onOpenNotifyModal,
}) => {
  const [devicePinged, setDevicePinged] = useState(false);
  const [verifiedInLibrary, setVerifiedInLibrary] = useState(false);

  const { discrepancy } = student;

  const handlePingDevice = () => {
    setDevicePinged(true);
  };

  return (
    <div className="rounded-2xl bg-amber-50/95 dark:bg-gradient-to-r dark:from-amber-950/40 dark:via-aditya-navy-850 dark:to-aditya-navy-900 border-2 border-amber-400 dark:border-amber-500/60 shadow-lg dark:shadow-[0_0_24px_rgba(245,158,11,0.2)] p-4 sm:p-5 relative overflow-hidden transition-colors">
      {/* Background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1 font-mono">
                <Sparkles className="w-3.5 h-3.5 text-aditya-gold" />
                Live Discrepancy Insight
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40 font-mono">
                HIGH CONFIDENCE
              </span>
            </div>
            <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-0.5">
              {discrepancy.title}
            </h4>
          </div>
        </div>
      </div>

      {/* Concise human summary */}
      <p className="text-xs text-slate-800 dark:text-amber-100/90 leading-relaxed bg-white/80 dark:bg-aditya-navy-950/80 p-3.5 rounded-xl border border-amber-200 dark:border-amber-500/30 font-sans mb-3.5 shadow-sm">
        {discrepancy.description}
      </p>

      {/* Two Essential Location Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3.5">
        <div className="bg-white dark:bg-aditya-navy-950/90 border border-slate-200 dark:border-slate-700/80 rounded-xl p-3 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 block mb-1">
            ❌ Scheduled Lecture Hall
          </span>
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            {discrepancy.scheduledLocation}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            ERP Roll Call: <strong className="text-rose-600 dark:text-rose-300">Marked Absent</strong>
          </div>
        </div>

        <div className="bg-white dark:bg-aditya-navy-950/90 border border-amber-300 dark:border-amber-500/40 rounded-xl p-3 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block mb-1 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-emerald-500" />
            Detected Real-Time Location
          </span>
          <div className="text-xs font-bold text-aditya-gold-dark dark:text-aditya-gold-light">
            {discrepancy.detectedLocation}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Wi-Fi Session: <strong className="text-emerald-600 dark:text-emerald-300">Active 14m ago</strong>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-200 dark:border-amber-500/20">
        <button
          onClick={onOpenNotifyModal}
          className="flex-1 min-w-[150px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-aditya-gold text-aditya-navy-950 font-black text-xs hover:brightness-110 transition-all flex items-center justify-center gap-1.5 shadow-sm"
        >
          <BellRing className="w-3.5 h-3.5 text-aditya-navy-950" />
          Notify Proctor ({student.proctor.name.replace(/^(Dr\.|Prof\.)\s*/i, '').split(' ')[0]})
        </button>

        <button
          onClick={handlePingDevice}
          disabled={devicePinged}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 ${
            devicePinged
              ? 'bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/50'
              : 'bg-white hover:bg-slate-100 dark:bg-aditya-navy-950 dark:hover:bg-aditya-navy-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
          }`}
        >
          {devicePinged ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              Advisory Sent to Portal
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5 text-slate-500" />
              Ping Student Device
            </>
          )}
        </button>

        <button
          onClick={() => setVerifiedInLibrary(!verifiedInLibrary)}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
            verifiedInLibrary
              ? 'bg-blue-600/20 text-blue-700 dark:text-blue-300 border-blue-500/50'
              : 'bg-white hover:bg-slate-100 dark:bg-aditya-navy-950 dark:hover:bg-aditya-navy-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
          }`}
        >
          {verifiedInLibrary ? '✓ Marked In Library' : 'Mark Permitted Study'}
        </button>
      </div>
    </div>
  );
};
