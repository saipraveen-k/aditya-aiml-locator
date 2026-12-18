'use client';

import React, { useMemo, useState } from 'react';
import { GraduationCap, MapPin, Search, UserCheck } from 'lucide-react';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import { AcademicSemester, Student } from '@/types/institutional';
import { YEAR_GROUPS } from '@/lib/academicYears';

const PAGE_SIZE = 50;

function sectionSortKey(section: string): [number, string] {
  const m = section.match(/^T(\d+)/i);
  return [m ? Number(m[1]) : 999, section];
}

interface YearPanelProps {
  semester: AcademicSemester;
  label: string;
  degreeYear: string;
  students: Student[];
  onSelectStudent?: (student: Student) => void;
}

const YearPanel: React.FC<YearPanelProps> = ({ semester, label, degreeYear, students, onSelectStudent }) => {
  const [query, setQuery] = useState('');
  const [section, setSection] = useState('ALL');
  const [page, setPage] = useState(1);

  const sections = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of students) counts.set(s.section || 'Unassigned', (counts.get(s.section || 'Unassigned') || 0) + 1);
    return Array.from(counts.entries()).sort((a, b) => {
      const [na, sa] = sectionSortKey(a[0]);
      const [nb, sb] = sectionSortKey(b[0]);
      return na - nb || sa.localeCompare(sb);
    });
  }, [students]);

  const filtered = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return students.filter((s) => {
      if (section !== 'ALL' && (s.section || 'Unassigned') !== section) return false;
      if (tokens.length === 0) return true;
      const hay = `${s.rollNo} ${s.name} ${s.section} ${s.assignedRoom} ${s.proctor?.name || ''}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
  }, [students, query, section]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <section
      aria-label={`${label} students`}
      className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 shadow-md overflow-hidden"
    >
      <div
        className={`px-5 py-4 border-b border-slate-200 dark:border-slate-800 ${
          semester === 'IV' ? 'bg-sky-50 dark:bg-sky-950/30' : 'bg-amber-50 dark:bg-amber-950/20'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 ${
                semester === 'IV' ? 'bg-[#004B87]' : 'bg-aditya-gold-dark'
              }`}
            >
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">{label}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {degreeYear} AIML • {students.length.toLocaleString()} students • {sections.length} sections
              </p>
            </div>
          </div>
          <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">{students.length.toLocaleString()}</span>
        </div>

        <div className="flex flex-wrap gap-1.5 mt-3" role="group" aria-label={`${label} sections`}>
          <button
            type="button"
            onClick={() => {
              setSection('ALL');
              setPage(1);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
              section === 'ALL'
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                : 'bg-white dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            All ({students.length})
          </button>
          {sections.map(([name, count]) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                setSection(name);
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                section === name
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                  : 'bg-white dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {name} ({count})
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-aditya-gold absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label={`Search ${label} students`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={`Search ${degreeYear} by roll number, name, section, room or proctor...`}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-aditya-gold"
          />
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-aditya-navy-950 text-slate-500 dark:text-slate-400 text-[10px] uppercase tracking-wider font-mono">
              <tr>
                <th className="text-left px-3 py-2 w-10">#</th>
                <th className="text-left px-3 py-2">Roll No</th>
                <th className="text-left px-3 py-2">Name</th>
                <th className="text-left px-3 py-2">Section</th>
                <th className="text-left px-3 py-2">Room</th>
                <th className="text-left px-3 py-2">Proctor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pageItems.map((s, idx) => (
                <tr
                  key={s.rollNo}
                  onClick={onSelectStudent ? () => onSelectStudent(s) : undefined}
                  className={`text-slate-800 dark:text-slate-200 ${
                    onSelectStudent ? 'cursor-pointer hover:bg-aditya-gold/10' : ''
                  }`}
                  title={onSelectStudent ? `Locate ${s.name}` : undefined}
                >
                  <td className="px-3 py-2 font-mono text-slate-400">{(currentPage - 1) * PAGE_SIZE + idx + 1}</td>
                  <td className="px-3 py-2 font-mono font-bold whitespace-nowrap">{s.rollNo}</td>
                  <td className="px-3 py-2 font-semibold">{s.name}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{s.section || 'Unassigned'}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {s.assignedRoom ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-aditya-gold" />
                        {s.assignedRoom}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                      {s.proctor?.name || 'Unassigned'}
                    </span>
                  </td>
                </tr>
              ))}
              {pageItems.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-slate-500 dark:text-slate-400">
                    No {degreeYear} students match this search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            Showing {filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
            {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length.toLocaleString()}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-bold disabled:opacity-40"
            >
              Previous
            </button>
            <span className="font-mono">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(currentPage + 1)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-bold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export const StudentYearRoster: React.FC<{ onSelectStudent?: (student: Student) => void }> = ({ onSelectStudent }) => {
  const { students } = useInstitutionalData();
  const [view, setView] = useState<'BOTH' | AcademicSemester>('BOTH');

  const bySemester = useMemo(() => {
    const groups: Record<string, Student[]> = { IV: [], VI: [] };
    for (const s of students) (groups[s.semester] ||= []).push(s);
    for (const list of Object.values(groups)) list.sort((a, b) => a.rollNo.localeCompare(b.rollNo));
    return groups;
  }, [students]);

  const visible = YEAR_GROUPS.filter((g) => view === 'BOTH' || view === g.semester);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Year filter">
        {[
          { key: 'BOTH' as const, label: `Both Years (${students.length.toLocaleString()})` },
          ...YEAR_GROUPS.map((g) => ({ key: g.semester, label: `${g.label} (${(bySemester[g.semester] || []).length})` })),
        ].map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setView(opt.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
              view === opt.key
                ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950'
                : 'bg-slate-100 dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className={`grid gap-4 ${visible.length > 1 ? '2xl:grid-cols-2' : ''}`}>
        {visible.map((g) => (
          <YearPanel
            key={g.semester}
            semester={g.semester}
            label={g.label}
            degreeYear={g.degreeYear}
            students={bySemester[g.semester] || []}
            onSelectStudent={onSelectStudent}
          />
        ))}
      </div>
    </div>
  );
};
