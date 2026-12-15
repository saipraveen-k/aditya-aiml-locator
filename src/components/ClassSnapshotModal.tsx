import React, { useState } from 'react';
import { MOCK_STUDENTS, Student } from '@/data/mockStudents';
import { X, Users, CheckCircle2, AlertTriangle, Search, ArrowUpRight } from 'lucide-react';

interface ClassSnapshotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectStudent: (student: Student) => void;
  activePeriodLabel: string;
}

export const ClassSnapshotModal: React.FC<ClassSnapshotModalProps> = ({
  isOpen,
  onClose,
  onSelectStudent,
  activePeriodLabel,
}) => {
  const [filter, setFilter] = useState<'ALL' | 'PRESENT' | 'DISCREPANCY' | 'DETAINED'>('ALL');
  const [sectionFilter, setSectionFilter] = useState<'ALL' | 'T1(NS)' | 'T2(MAD)' | 'T3(CA1)' | 'T4(CA2)' | 'T5(T-HUB)' | 'T6(CA3)'>('ALL');
  const [search, setSearch] = useState('');

  if (!isOpen) return null;

  const filteredStudents = MOCK_STUDENTS.filter((s) => {
    const isDiscrepancy = s.defaultStatus === 'ABSENT' || s.discrepancy.hasDiscrepancy;
    const isDetained = s.overallAttendance < 60;
    if (filter === 'PRESENT' && isDiscrepancy) return false;
    if (filter === 'DISCREPANCY' && !isDiscrepancy) return false;
    if (filter === 'DETAINED' && !isDetained) return false;

    if (sectionFilter !== 'ALL' && s.section !== sectionFilter) {
      return false;
    }

    if (search) {
      const q = search.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.section.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const presentCount = MOCK_STUDENTS.filter((s) => s.defaultStatus === 'PRESENT' && !s.discrepancy.hasDiscrepancy).length;
  const discrepancyCount = MOCK_STUDENTS.filter((s) => s.defaultStatus === 'ABSENT' || s.discrepancy.hasDiscrepancy).length;
  const detainedCount = MOCK_STUDENTS.filter((s) => s.overallAttendance < 60).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-white dark:bg-aditya-navy-850 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-colors">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-aditya-navy-900">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-aditya-gold/20 border border-aditya-gold/40 flex items-center justify-center">
              <Users className="w-4 h-4 text-aditya-gold" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#003B73] dark:text-white">
                HOD Department Presence Roster • {activePeriodLabel}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Live Class-Wide Student Telemetry Feed • {MOCK_STUDENTS.length} Real Records Loaded • Dept of AIML
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Controls & Search */}
        <div className="p-4 bg-slate-50/70 dark:bg-aditya-navy-900/60 border-b border-slate-200 dark:border-slate-800 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filter === 'ALL'
                    ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 shadow-sm font-bold'
                    : 'bg-white dark:bg-aditya-navy-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                All ({MOCK_STUDENTS.length})
              </button>
              <button
                onClick={() => setFilter('PRESENT')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  filter === 'PRESENT'
                    ? 'bg-emerald-600 text-white shadow-sm font-bold'
                    : 'bg-white dark:bg-aditya-navy-800 text-emerald-700 dark:text-emerald-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Verified Present ({presentCount})
              </button>
              <button
                onClick={() => setFilter('DISCREPANCY')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  filter === 'DISCREPANCY'
                    ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                    : 'bg-white dark:bg-aditya-navy-800 text-amber-600 dark:text-amber-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Discrepancies ({discrepancyCount})
              </button>
              <button
                onClick={() => setFilter('DETAINED')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  filter === 'DETAINED'
                    ? 'bg-rose-600 text-white shadow-sm font-bold'
                    : 'bg-white dark:bg-aditya-navy-800 text-rose-700 dark:text-rose-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Detained &lt;60% ({detainedCount})
              </button>
            </div>

            <div className="relative min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search real students..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-aditya-navy-950 border border-slate-300 dark:border-slate-700/80 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-aditya-gold"
              />
            </div>
          </div>

          {/* Section Sub-Filter */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800/80">
            <span className="text-[10px] uppercase tracking-wider font-mono text-slate-500 dark:text-slate-400 mr-1 font-bold">
              Filter Section:
            </span>
            {(['ALL', 'T1(NS)', 'T2(MAD)', 'T3(CA1)', 'T4(CA2)', 'T5(T-HUB)', 'T6(CA3)'] as const).map((sec) => (
              <button
                key={sec}
                onClick={() => setSectionFilter(sec)}
                className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
                  sectionFilter === sec
                    ? 'bg-aditya-gold text-aditya-navy-950 shadow-sm'
                    : 'bg-white dark:bg-aditya-navy-800/90 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700/50'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
        </div>

        {/* Student Table / Cards */}
        <div className="p-4 overflow-y-auto space-y-2">
          {filteredStudents.map((s) => {
            const isDiscrepancy = s.defaultStatus === 'ABSENT' || s.discrepancy.hasDiscrepancy;

            return (
              <div
                key={s.rollNo}
                onClick={() => {
                  onSelectStudent(s);
                  onClose();
                }}
                className={`p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer group ${
                  isDiscrepancy
                    ? 'bg-amber-500/10 border-amber-500/40 hover:bg-amber-500/20'
                    : 'bg-white dark:bg-aditya-navy-900/60 border-slate-200 dark:border-slate-700/60 hover:bg-slate-50 dark:hover:bg-aditya-navy-800 hover:border-aditya-gold/50 shadow-xs'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={s.avatarUrl}
                    alt={s.name}
                    className="w-10 h-10 rounded-full object-cover border border-aditya-gold/40 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs font-black text-slate-900 dark:text-white group-hover:text-[#004B87] dark:group-hover:text-aditya-gold-bright transition-colors truncate">
                        {s.name}
                      </h4>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700">
                        {s.rollNo}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 font-semibold">
                        {s.section}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-aditya-gold/15 text-aditya-gold-dark dark:text-aditya-gold-light border border-aditya-gold/30 font-bold">
                        Class {s.classCode} • Room {s.assignedRoom}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      <span>Proctor: <strong className="text-slate-700 dark:text-slate-300">{s.proctor.name}</strong></span>
                      <span>•</span>
                      <span>Room: <strong className="text-slate-700 dark:text-slate-200">{s.assignedRoom}</strong> ({s.building})</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <span className={`text-xs font-mono font-bold block ${
                      s.overallAttendance < 60
                        ? 'text-rose-600 dark:text-rose-400 font-black'
                        : s.overallAttendance >= 75
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}>
                      {s.overallAttendance}% Attd
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                      s.overallAttendance < 60
                        ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/40'
                        : isDiscrepancy
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                    }`}>
                      {s.overallAttendance < 60 ? 'DETAINED (<60%)' : isDiscrepancy ? 'DISCREPANCY' : 'PRESENT'}
                    </span>
                  </div>

                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-aditya-gold transition-colors" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-aditya-navy-900 text-xs text-slate-500 dark:text-slate-400">
          <span>Click any student to view detailed live dossier and telemetry logs.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#004B87] dark:bg-aditya-navy-800 text-white dark:text-slate-300 hover:bg-[#003B73] dark:hover:text-white text-xs font-bold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
