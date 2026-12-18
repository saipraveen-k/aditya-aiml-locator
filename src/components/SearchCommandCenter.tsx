'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Student, UserAccount } from '@/types/institutional';
import { semesterYearLabel } from '@/lib/academicYears';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import { searchStudents } from '@/lib/search/institutionalSearch';
import {
  Search,
  Sparkles,
  ArrowRight,
  AlertTriangle,
  Zap,
  Users,
  MapPin,
  X,
} from 'lucide-react';

interface SearchCommandCenterProps {
  onSearch: (query: string) => void;
  onSelectStudent: (student: Student) => void;
  activeRollNo: string;
  searchError: string | null;
  currentUser: UserAccount;
}

export const SearchCommandCenter: React.FC<SearchCommandCenterProps> = ({
  onSearch,
  onSelectStudent,
  activeRollNo,
  searchError,
  currentUser,
}) => {
  const { students } = useInstitutionalData();
  const [query, setQuery] = useState('');
  const [isNaturalLanguage, setIsNaturalLanguage] = useState(false);
  const [selectedSemester, setSelectedSemester] = useState<'ALL' | 'IV' | 'VI'>('ALL');
  const [selectedSection, setSelectedSection] = useState<string>('ALL');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isProctor = currentUser.role === 'PROCTOR';

  const semesterScoped = useMemo(() => {
    if (selectedSemester === 'ALL') return students;
    return students.filter((s) => s.semester === selectedSemester);
  }, [students, selectedSemester]);

  const sectionCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of semesterScoped) {
      const sec = s.section || 'Unassigned';
      map.set(sec, (map.get(sec) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [semesterScoped]);

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    return searchStudents(students, query, {
      semester: selectedSemester,
      section: selectedSection,
      limit: 10,
    });
  }, [students, query, selectedSemester, selectedSection]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setIsDropdownOpen(false);
    onSearch(query.trim());
  };

  const handleSelectAutocomplete = (student: Student) => {
    setQuery(student.rollNo);
    setIsDropdownOpen(false);
    onSelectStudent(student);
  };

  const quickProfiles = useMemo(() => {
    if (isProctor && currentUser.assignedWardRollNos?.length) {
      const wardSet = new Set(currentUser.assignedWardRollNos);
      return students.filter((s) => wardSet.has(s.rollNo)).slice(0, 8);
    }
    // Representative mix across VI Sem & IV Sem (including Microsoft & Google Cloud)
    const sampleRolls = ['24B11AI005', '24B11AI008', '25B11AI012', '25B11AI031', '25B11AI003', '24B11AI104'];
    const hits = sampleRolls
      .map((r) => students.find((s) => s.rollNo === r))
      .filter((s): s is Student => Boolean(s));
    return hits.length > 0 ? hits : students.slice(0, 6);
  }, [students, isProctor, currentUser.assignedWardRollNos]);

  return (
    <div
      className="w-full rounded-2xl bg-white dark:bg-gradient-to-r dark:from-aditya-navy-850 dark:via-aditya-navy-800 dark:to-aditya-navy-850 border border-slate-200 dark:border-slate-700/80 shadow-md dark:shadow-2xl p-5 sm:p-6 backdrop-blur-md transition-colors"
      ref={dropdownRef}
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-2 flex-wrap">
          <Zap className="w-4 h-4 text-aditya-gold" />
          <h2 className="text-xs sm:text-sm font-bold text-[#003B73] dark:text-white uppercase tracking-wider font-sans">
            {isProctor ? `Proctor Locator Console • ${currentUser.name}` : 'AIML Student Locator & Presence Console'}
          </h2>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-aditya-gold/15 text-aditya-gold-dark dark:text-aditya-gold-light border border-aditya-gold/30 font-bold">
            {students.length.toLocaleString()} Institutional Records (2nd Year IV Sem & 3rd Year VI Sem)
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsNaturalLanguage(!isNaturalLanguage)}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
            isNaturalLanguage
              ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 font-bold shadow-sm'
              : 'bg-slate-100 dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          {isNaturalLanguage ? 'Natural Language Mode' : 'Enable Natural Language'}
        </button>
      </div>

      {/* Semester + Section Filters */}
      <div className="flex flex-wrap items-center gap-1.5 mb-3">
        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider font-mono mr-1">
          Semester:
        </span>
        {(['ALL', 'IV', 'VI'] as const).map((sem) => (
          <button
            key={sem}
            type="button"
            onClick={() => {
              setSelectedSemester(sem);
              setSelectedSection('ALL');
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
              selectedSemester === sem
                ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 shadow-sm'
                : 'bg-slate-100 dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {sem === 'ALL' ? `All (${students.length})` : `${semesterYearLabel(sem)} (${students.filter((s) => s.semester === sem).length})`}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 mb-3 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedSection('ALL')}
          className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
            selectedSection === 'ALL'
              ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 shadow-sm'
              : 'bg-slate-100 dark:bg-aditya-navy-900/80 text-slate-700 dark:text-slate-400 border border-slate-200 dark:border-slate-700/60'
          }`}
        >
          All Sections ({semesterScoped.length})
        </button>
        {sectionCounts.map(([sec, count]) => (
          <button
            key={sec}
            type="button"
            onClick={() => setSelectedSection(sec)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1 ${
              selectedSection === sec
                ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 shadow-sm'
                : 'bg-slate-100 dark:bg-aditya-navy-900/80 text-slate-700 dark:text-slate-400 border border-slate-200 dark:border-slate-700/60'
            }`}
          >
            <span>{sec}</span>
            <span className="text-[10px] opacity-80">({count})</span>
          </button>
        ))}
      </div>

      {/* Main Search Input */}
      <div className="relative w-full">
        <form onSubmit={handleSubmit} className="relative flex items-center">
          <div className="absolute left-4 pointer-events-none text-slate-400">
            <Search className="w-5 h-5 text-aditya-gold" />
          </div>

          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsDropdownOpen(true);
            }}
            onFocus={() => setIsDropdownOpen(true)}
            placeholder={
              isNaturalLanguage
                ? "Type query: e.g., 'Where is 24B11AI005?' or 'Locate 25B11AI012'..."
                : 'Search by Roll No (e.g. 24B11AI005, 25B11AI012), Name, Section, or Proctor...'
            }
            className="w-full pl-12 pr-36 py-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/90 border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-[#004B87] dark:focus:border-aditya-gold"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setIsDropdownOpen(false);
              }}
              className="absolute right-28 p-1 rounded-full text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="submit"
            className="absolute right-2 top-1.5 bottom-1.5 px-4 sm:px-5 rounded-lg bg-[#004B87] hover:bg-[#003B73] text-white font-extrabold text-xs tracking-wide uppercase flex items-center gap-1.5 shadow-sm"
          >
            <span>Locate</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        {isDropdownOpen && searchResults.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white dark:bg-[#16171b] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden max-h-80 overflow-y-auto">
            <div className="px-3 py-2 bg-slate-50 dark:bg-aditya-navy-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
              <span>Matching Students ({searchResults.length})</span>
              <span>Click to Locate</span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {searchResults.map((student) => {
                const isSelected = activeRollNo === student.rollNo;
                return (
                  <button
                    key={`${student.semester}-${student.rollNo}`}
                    type="button"
                    onClick={() => handleSelectAutocomplete(student)}
                    className={`w-full p-3 flex items-center justify-between gap-3 text-left transition-colors hover:bg-slate-100 dark:hover:bg-aditya-navy-800/90 ${
                      isSelected ? 'bg-aditya-gold/10 border-l-4 border-aditya-gold' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={student.avatarUrl}
                        alt={student.name}
                        className="w-9 h-9 rounded-full object-cover border border-aditya-gold/40 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {student.name}
                          </span>
                          <span className="text-[11px] font-mono px-1.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                            {student.rollNo}
                          </span>
                          <span className="text-[10px] font-bold px-1.5 rounded bg-aditya-gold/15 text-aditya-gold-dark dark:text-aditya-gold-light border border-aditya-gold/30 font-mono">
                            Sem {student.semester} • {student.section}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          <MapPin className="w-3 h-3 text-aditya-gold shrink-0" />
                          <span className="truncate">
                            {student.assignedRoom ? `Room ${student.assignedRoom}` : 'Room Unassigned'} • Proctor: {student.proctor.name}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-500 shrink-0">
                      {student.overallAttendance}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {searchError && (
        <div className="mt-3 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2 font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{searchError}</span>
        </div>
      )}

      {/* Quick Select Chips */}
      <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700/60 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-mono mr-1 flex items-center gap-1">
          <Users className="w-3 h-3 text-aditya-gold" />
          {isProctor ? 'Your Wards:' : 'Quick Institutional Profiles (IV & VI Sem):'}
        </span>

        {quickProfiles.map((student) => {
          const isSelected = activeRollNo === student.rollNo;
          return (
            <button
              key={`${student.semester}-${student.rollNo}`}
              type="button"
              onClick={() => {
                setQuery(student.rollNo);
                onSelectStudent(student);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                isSelected
                  ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 font-bold shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
              }`}
            >
              <span>{student.name.split(' ')[0]} ({student.rollNo})</span>
              <span className="text-[9px] font-mono px-1 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                Sem {student.semester}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
