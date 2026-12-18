'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  AlertCircle,
  ArrowUpRight,
  Info,
  Database,
  Plus,
} from 'lucide-react';
import { semesterYearLabel } from '@/lib/academicYears';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import { Student } from '@/types/institutional';

interface VerifiedAttendanceItem {
  recordKey: string;
  studentRollNo: string;
  subjectCode: string;
  date: string;
  period: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'OD';
  markedBy: string;
  markedByName?: string;
  source: string;
  semester: 'IV' | 'VI';
}

interface AttendanceIntelligenceWorkspaceProps {
  onSelectStudentInLocator: (student: Student) => void;
  onOpenDetentionModal: () => void;
}

export const AttendanceIntelligenceWorkspace: React.FC<AttendanceIntelligenceWorkspaceProps> = ({
  onSelectStudentInLocator,
  onOpenDetentionModal,
}) => {
  const { students, currentUser, dbConfigured } = useInstitutionalData();
  const [semesterFilter, setSemesterFilter] = useState<'ALL' | 'IV' | 'VI'>('ALL');
  const [standingFilter, setStandingFilter] = useState<'ALL' | 'GOOD' | 'WARNING' | 'CRITICAL'>('ALL');
  const [verifiedRecords, setVerifiedRecords] = useState<VerifiedAttendanceItem[]>([]);
  const [verifiedSummary, setVerifiedSummary] = useState<{
    hasVerifiedData: boolean;
    totalRecords: number;
    presentCount: number;
    absentCount: number;
  } | null>(null);
  const [rollInput, setRollInput] = useState('');
  const [subjectInput, setSubjectInput] = useState('AIML-CORE');
  const [periodInput, setPeriodInput] = useState<'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7' | 'S8'>('S1');
  const [statusInput, setStatusInput] = useState<'PRESENT' | 'ABSENT' | 'LATE' | 'OD'>('PRESENT');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const loadVerifiedAttendance = React.useCallback(async () => {
    try {
      const res = await fetch('/api/attendance?limit=25', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setVerifiedRecords(data.items || []);
      setVerifiedSummary(data.summary || null);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadVerifiedAttendance();
  }, [loadVerifiedAttendance]);

  const handleRecordVerified = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMessage(null);
    const targetStudent = students.find(
      (s) => s.rollNo.toUpperCase() === rollInput.trim().toUpperCase()
    );
    if (!targetStudent) {
      setSaveMessage('Enter a valid student roll number from IV or VI semester.');
      return;
    }
    const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          records: [
            {
              studentRollNo: targetStudent.rollNo,
              subjectCode: subjectInput || 'AIML-CORE',
              date: todayIst,
              period: periodInput,
              status: statusInput,
              source: 'FACULTY_MANUAL',
              academicYear: targetStudent.academicYear || '2026-27',
              semester: targetStudent.semester,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveMessage(data.error || 'Could not save verified attendance.');
        return;
      }
      setSaveMessage(`Verified attendance recorded for ${targetStudent.rollNo}.`);
      setRollInput('');
      void loadVerifiedAttendance();
    } catch {
      setSaveMessage('Network error communicating with attendance API.');
    }
  };

  const isProctor = currentUser?.role === 'PROCTOR';
  const wardSet = useMemo(() => new Set(currentUser?.assignedWardRollNos || []), [currentUser]);

  const scopedStudents = useMemo(() => {
    let base = isProctor ? students.filter((s) => wardSet.has(s.rollNo)) : students;
    if (semesterFilter !== 'ALL') {
      base = base.filter((s) => s.semester === semesterFilter);
    }
    return base;
  }, [students, isProctor, wardSet, semesterFilter]);

  const stats = useMemo(() => {
    const total = scopedStudents.length;
    const good = scopedStudents.filter((s) => s.overallAttendance >= 75).length;
    const condonation = scopedStudents.filter((s) => s.overallAttendance >= 65 && s.overallAttendance < 75).length;
    const shortage = scopedStudents.filter((s) => s.overallAttendance >= 60 && s.overallAttendance < 65).length;
    const critical = scopedStudents.filter((s) => s.overallAttendance < 60).length;
    const avg =
      total > 0
        ? (scopedStudents.reduce((acc, s) => acc + s.overallAttendance, 0) / total).toFixed(1)
        : '0.0';
    return { total, good, condonation, shortage, critical, avg };
  }, [scopedStudents]);

  const sectionBreakdown = useMemo(() => {
    const map = new Map<string, { semester: string; section: string; total: number; good: number; critical: number; sum: number }>();
    for (const s of scopedStudents) {
      const key = `${s.semester}-${s.section}`;
      const cur = map.get(key) || { semester: s.semester, section: s.section, total: 0, good: 0, critical: 0, sum: 0 };
      cur.total++;
      if (s.overallAttendance >= 75) cur.good++;
      if (s.overallAttendance < 60) cur.critical++;
      cur.sum += s.overallAttendance;
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => a.semester.localeCompare(b.semester) || a.section.localeCompare(b.section));
  }, [scopedStudents]);

  const filteredTableStudents = useMemo(() => {
    return scopedStudents
      .filter((s) => {
        if (standingFilter === 'GOOD') return s.overallAttendance >= 75;
        if (standingFilter === 'WARNING') return s.overallAttendance >= 60 && s.overallAttendance < 75;
        if (standingFilter === 'CRITICAL') return s.overallAttendance < 60;
        return true;
      })
      .slice(0, 60);
  }, [scopedStudents, standingFilter]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-aditya-gold/15 text-aditya-gold-dark dark:text-aditya-gold border border-aditya-gold/30">
              Attendance Intelligence
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {isProctor ? `Proctor Ward Scope (${stats.total})` : `Department-Wide (${stats.total} Students)`}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#003B73] dark:text-white mt-1">
            Semester IV & VI Attendance Compliance Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-aditya-gold shrink-0" />
            <span>
              Student rosters, sections & proctor mappings are live from institutional Excel workbooks; attendance percentages are simulated demonstration metrics until ERP live sync is connected.
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {(['ALL', 'IV', 'VI'] as const).map((sem) => (
            <button
              key={sem}
              type="button"
              onClick={() => setSemesterFilter(sem)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                semesterFilter === sem
                  ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 shadow-sm'
                  : 'bg-slate-100 dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              {sem === 'ALL' ? 'All Years' : semesterYearLabel(sem)}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenDetentionModal}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Detention Hub ({stats.critical})</span>
          </button>
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] font-mono font-bold uppercase text-slate-500">Cohort Size</span>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-white mt-1">{stats.total}</div>
          <span className="text-[11px] text-slate-500">Avg: {stats.avg}%</span>
        </div>
        <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
          <span className="text-[10px] font-mono font-bold uppercase text-emerald-700 dark:text-emerald-400">Good Standing (≥75%)</span>
          <div className="text-2xl font-black font-mono text-emerald-700 dark:text-emerald-300 mt-1">{stats.good}</div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
            {stats.total ? ((stats.good / stats.total) * 100).toFixed(1) : '0.0'}%
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
          <span className="text-[10px] font-mono font-bold uppercase text-amber-700 dark:text-amber-400">Condonation (65-74.9%)</span>
          <div className="text-2xl font-black font-mono text-amber-700 dark:text-amber-300 mt-1">{stats.condonation}</div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400">Medical / Fee Risk</span>
        </div>
        <div className="p-4 rounded-2xl bg-orange-50/70 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800/60">
          <span className="text-[10px] font-mono font-bold uppercase text-orange-700 dark:text-orange-400">Shortage (60-64.9%)</span>
          <div className="text-2xl font-black font-mono text-orange-700 dark:text-orange-300 mt-1">{stats.shortage}</div>
          <span className="text-[11px] text-orange-600 dark:text-orange-400">Near Detention</span>
        </div>
        <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60">
          <span className="text-[10px] font-mono font-bold uppercase text-rose-700 dark:text-rose-400">Critical (&lt;60%)</span>
          <div className="text-2xl font-black font-mono text-rose-700 dark:text-rose-300 mt-1">{stats.critical}</div>
          <span className="text-[11px] text-rose-600 dark:text-rose-400">Immediate Action</span>
        </div>
      </div>

      {/* Section-wise Breakdown */}
      <div className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-xs font-bold uppercase tracking-wider font-mono text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-aditya-gold" />
          <span>Section-Wise Compliance Matrix (2nd & 3rd Years)</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sectionBreakdown.map((sec) => {
            const avgSec = sec.total > 0 ? Math.round(sec.sum / sec.total) : 0;
            const goodPct = sec.total > 0 ? Math.round((sec.good / sec.total) * 100) : 0;
            return (
              <div
                key={`${sec.semester}-${sec.section}`}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/70 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#003B73] dark:text-white">
                    Sem {sec.semester} • {sec.section}
                  </span>
                  <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-400">
                    {sec.total} Students
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${goodPct}%` }} />
                </div>
                <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                  <span>Avg: {avgSec}%</span>
                  <span>≥75%: {sec.good}</span>
                  <span className="text-rose-600 dark:text-rose-400">&lt;60%: {sec.critical}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Verified MongoDB Attendance Collection Panel */}
      <div className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider font-mono text-[#004B87] dark:text-aditya-gold flex items-center gap-2">
              <Database className="w-4 h-4" />
              <span>Verified Institutional Attendance Records (MongoDB)</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Separate from simulated demo percentages above. Only real ERP-synced or faculty-submitted period logs appear here.
            </p>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            {dbConfigured
              ? `${verifiedSummary?.totalRecords || 0} Verified DB Logs`
              : 'MongoDB Not Configured (Read-Only Demo)'}
          </span>
        </div>

        {dbConfigured && (
          <form onSubmit={handleRecordVerified} className="grid grid-cols-1 sm:grid-cols-5 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/60 border border-slate-200 dark:border-slate-800">
            <input
              type="text"
              value={rollInput}
              onChange={(e) => setRollInput(e.target.value)}
              placeholder="Roll No (e.g. 24B11AI001)"
              className="px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
            />
            <input
              type="text"
              value={subjectInput}
              onChange={(e) => setSubjectInput(e.target.value)}
              placeholder="Subject Code"
              className="px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
            />
            <select
              value={periodInput}
              onChange={(e) => setPeriodInput(e.target.value as 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7' | 'S8')}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
            >
              {(['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'] as const).map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <select
              value={statusInput}
              onChange={(e) => setStatusInput(e.target.value as 'PRESENT' | 'ABSENT' | 'LATE' | 'OD')}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
            >
              <option value="PRESENT">PRESENT</option>
              <option value="ABSENT">ABSENT</option>
              <option value="LATE">LATE</option>
              <option value="OD">OD</option>
            </select>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record Verified</span>
            </button>
          </form>
        )}

        {saveMessage && (
          <p className="text-xs font-mono text-[#004B87] dark:text-aditya-gold">{saveMessage}</p>
        )}

        {verifiedRecords.length > 0 ? (
          <div className="overflow-x-auto max-h-[220px] border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 dark:bg-aditya-navy-950 font-mono text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="p-2.5">Date</th>
                  <th className="p-2.5">Period</th>
                  <th className="p-2.5">Roll No</th>
                  <th className="p-2.5">Subject</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5">Source / Marked By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {verifiedRecords.map((rec) => (
                  <tr key={rec.recordKey}>
                    <td className="p-2.5 font-mono">{rec.date}</td>
                    <td className="p-2.5 font-mono">{rec.period}</td>
                    <td className="p-2.5 font-mono font-bold">{rec.studentRollNo}</td>
                    <td className="p-2.5 font-mono">{rec.subjectCode}</td>
                    <td className="p-2.5 font-bold">{rec.status}</td>
                    <td className="p-2.5 text-slate-500">{rec.source} • {rec.markedByName || rec.markedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/40 text-xs text-slate-500 font-mono">
            No verified attendance entries recorded yet. Demo KPIs above remain clearly separated as simulated metrics.
          </div>
        )}
      </div>

      {/* Filterable Student Attendance Drill-Down */}
      <div className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-aditya-navy-900">
          <h3 className="text-xs font-bold uppercase tracking-wider font-mono text-slate-700 dark:text-slate-200">
            Student Standing Drill-Down (Showing up to 60)
          </h3>
          <div className="flex gap-1.5">
            {(['ALL', 'GOOD', 'WARNING', 'CRITICAL'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStandingFilter(f)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  standingFilter === f
                    ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950'
                    : 'bg-white dark:bg-aditya-navy-950 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto max-h-[380px]">
          <table className="w-full text-xs text-left">
            <thead className="sticky top-0 bg-slate-100 dark:bg-aditya-navy-950 text-slate-600 dark:text-slate-300 font-mono">
              <tr>
                <th className="p-3">Roll No</th>
                <th className="p-3">Student Name</th>
                <th className="p-3">Sem / Section</th>
                <th className="p-3">Proctor</th>
                <th className="p-3">Attendance</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTableStudents.map((s) => (
                <tr key={`${s.semester}-${s.rollNo}`} className="hover:bg-slate-50 dark:hover:bg-aditya-navy-900/70">
                  <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">{s.rollNo}</td>
                  <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{s.name}</td>
                  <td className="p-3 font-mono">Sem {s.semester} • {s.section}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-400">{s.proctor.name}</td>
                  <td className="p-3 font-mono font-bold">
                    <span
                      className={
                        s.overallAttendance >= 75
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : s.overallAttendance >= 60
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {s.overallAttendance}%
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectStudentInLocator(s)}
                      className="px-2.5 py-1 rounded-lg bg-[#004B87] text-white font-bold text-[11px] inline-flex items-center gap-1 hover:bg-[#003B73]"
                    >
                      <span>Locate</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
