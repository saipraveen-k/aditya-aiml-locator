'use client';

import React, { useMemo, useState } from 'react';
import { Student } from '@/types/institutional';
import { semesterYearLabel } from '@/lib/academicYears';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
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
  const { students: allStudents, currentUser } = useInstitutionalData();
  const isProctor = currentUser?.role === 'PROCTOR';
  const students = useMemo(() => {
    if (!isProctor) return allStudents;
    const wards = new Set(currentUser?.assignedWardRollNos || []);
    return allStudents.filter((s) => wards.has(s.rollNo));
  }, [allStudents, isProctor, currentUser]);
  const [filter, setFilter] = useState<'ALL' | 'PRESENT' | 'DISCREPANCY' | 'DETAINED'>('ALL');
  const [semesterFilter, setSemesterFilter] = useState<'ALL' | 'IV' | 'VI'>('ALL');
  const [sectionFilter, setSectionFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const availableSections = useMemo(() => {
    const base = semesterFilter === 'ALL' ? students : students.filter((s) => s.semester === semesterFilter);
    return Array.from(new Set(base.map((s) => s.section))).sort();
  }, [students, semesterFilter]);

  const filteredStudents = useMemo(() => {
    return students
      .filter((s) => {
        if (semesterFilter !== 'ALL' && s.semester !== semesterFilter) return false;
        const isDiscrepancy = s.defaultStatus === 'ABSENT' || s.discrepancy.hasDiscrepancy;
        const isDetained = s.overallAttendance < 60;
        if (filter === 'PRESENT' && isDiscrepancy) return false;
        if (filter === 'DISCREPANCY' && !isDiscrepancy) return false;
        if (filter === 'DETAINED' && !isDetained) return false;
        if (sectionFilter !== 'ALL' && s.section !== sectionFilter) return false;

        if (search) {
          const q = search.toLowerCase();
          return (
            s.name.toLowerCase().includes(q) ||
            s.rollNo.toLowerCase().includes(q) ||
            s.section.toLowerCase().includes(q) ||
            s.proctor.name.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .slice(0, 120);
  }, [students, semesterFilter, filter, sectionFilter, search]);

  if (!isOpen) return null;

  const presentCount = students.filter((s) => s.defaultStatus === 'PRESENT' && !s.discrepancy.hasDiscrepancy).length;
  const discrepancyCount = students.filter((s) => s.defaultStatus === 'ABSENT' || s.discrepancy.hasDiscrepancy).length;
  const detainedCount = students.filter((s) => s.overallAttendance < 60).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-5xl bg-white dark:bg-aditya-navy-850 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-aditya-navy-900">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-aditya-gold/20 border border-aditya-gold/40 flex items-center justify-center">
              <Users className="w-4 h-4 text-aditya-gold" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#003B73] dark:text-white">
                {isProctor ? 'My Assigned Wards' : 'Department Roster Snapshot'} • {activePeriodLabel}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {students.length.toLocaleString()} {isProctor ? 'Assigned Wards' : 'Institutional Records (IV & VI Sem)'} • Simulated Telemetry Feed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 bg-slate-50/70 dark:bg-aditya-navy-900/60 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  filter === 'ALL'
                    ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 font-bold'
                    : 'bg-white dark:bg-aditya-navy-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                All ({students.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('PRESENT')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                  filter === 'PRESENT'
                    ? 'bg-emerald-600 text-white font-bold'
                    : 'bg-white dark:bg-aditya-navy-800 text-emerald-700 dark:text-emerald-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Present (Sim) ({presentCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter('DISCREPANCY')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                  filter === 'DISCREPANCY'
                    ? 'bg-amber-600 text-white font-bold'
                    : 'bg-white dark:bg-aditya-navy-800 text-amber-700 dark:text-amber-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" /> Discrepancy ({discrepancyCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter('DETAINED')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  filter === 'DETAINED'
                    ? 'bg-rose-600 text-white font-bold'
                    : 'bg-white dark:bg-aditya-navy-800 text-rose-700 dark:text-rose-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                Detained &lt;60% ({detainedCount})
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={semesterFilter}
                onChange={(e) => {
                  setSemesterFilter(e.target.value as 'ALL' | 'IV' | 'VI');
                  setSectionFilter('ALL');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="ALL">All Semesters</option>
                <option value="IV">{semesterYearLabel('IV')}</option>
                <option value="VI">{semesterYearLabel('VI')}</option>
              </select>

              <select
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-700 text-xs font-bold max-w-[160px]"
              >
                <option value="ALL">All Sections</option>
                {availableSections.map((sec) => (
                  <option key={sec} value={sec}>{sec}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter roster by roll no, student name, section, or proctor..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {filteredStudents.map((s) => (
            <div
              key={`${s.semester}-${s.rollNo}`}
              className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-aditya-navy-900/60"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold text-[#004B87] dark:text-aditya-gold">{s.rollNo}</span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{s.name}</span>
                  <span className="text-[10px] font-mono px-1.5 rounded bg-slate-100 dark:bg-slate-800">
                    Sem {s.semester} • {s.section}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Room {s.assignedRoom || 'TBA'} • Proctor: {s.proctor.name} • Attd: {s.overallAttendance}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectStudent(s);
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-[#004B87] hover:bg-[#003B73] text-white text-xs font-bold flex items-center gap-1 shrink-0"
              >
                <span>Locate</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
