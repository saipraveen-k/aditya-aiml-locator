import React, { useState, useMemo, useRef, useEffect } from 'react';
import { MOCK_STUDENTS, Student, UserAccount } from '@/data/mockStudents';
import { 
  Search, 
  Sparkles, 
  ArrowRight, 
  AlertTriangle,
  Zap,
  Users,
  MapPin,
  CheckCircle2,
  X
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
  const [query, setQuery] = useState('');
  const [isNaturalLanguage, setIsNaturalLanguage] = useState(false);
  const [selectedSection, setSelectedSection] = useState<'ALL' | 'T1(NS)' | 'T2(MAD)' | 'T3(CA1)' | 'T4(CA2)' | 'T5(T-HUB)' | 'T6(CA3)'>('ALL');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isProctor = currentUser.role === 'PROCTOR';

  // Section counts
  const sectionCounts = useMemo(() => {
    const counts = { 'ALL': MOCK_STUDENTS.length, 'T1(NS)': 0, 'T2(MAD)': 0, 'T3(CA1)': 0, 'T4(CA2)': 0, 'T5(T-HUB)': 0, 'T6(CA3)': 0 };
    for (const s of MOCK_STUDENTS) {
      if (counts[s.section as keyof typeof counts] !== undefined) {
        counts[s.section as keyof typeof counts]++;
      }
    }
    return counts;
  }, []);

  // Live autocomplete results
  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.trim().toLowerCase();

    return MOCK_STUDENTS.filter((s) => {
      if (selectedSection !== 'ALL' && s.section !== selectedSection) {
        return false;
      }
      return (
        s.rollNo.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.section.toLowerCase().includes(q)
      );
    }).slice(0, 8); // Top 8 matches
  }, [query, selectedSection]);

  // Close dropdown on outside click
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

  // Real representative quick chips from uploaded sheets
  const defaultChips = [
    { label: 'Pushpanjali (24B11AI005)', rollNo: '24B11AI005', track: 'T1(NS)', badge: 'Present', badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
    { label: 'Vasavi (24B11AI104)', rollNo: '24B11AI104', track: 'T1(NS)', badge: 'Detained <60%', badgeClass: 'bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/40 font-bold' },
    { label: 'Santoshkumar (24B11AI002)', rollNo: '24B11AI002', track: 'T2(MAD)', badge: 'Present', badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
    { label: 'Upendra (24B11AI008)', rollNo: '24B11AI008', track: 'T3(CA1)', badge: 'Present', badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
    { label: 'Sai Sri Pranav (24B11AI018)', rollNo: '24B11AI018', track: 'T4(CA2)', badge: 'Present', badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
    { label: 'Anurag Nayak (24B11AI014)', rollNo: '24B11AI014', track: 'T5(T-HUB)', badge: 'Present', badgeClass: 'bg-aditya-gold/20 text-aditya-gold-dark dark:text-aditya-gold-light border-aditya-gold/40' },
    { label: 'Sowjanya Priya (24B11AI001)', rollNo: '24B11AI001', track: 'T6(CA3)', badge: 'Present', badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
  ];

  const proctorWards = currentUser.assignedWardRollNos 
    ? MOCK_STUDENTS.filter(s => currentUser.assignedWardRollNos?.includes(s.rollNo))
    : [];

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-gradient-to-r dark:from-aditya-navy-850 dark:via-aditya-navy-800 dark:to-aditya-navy-850 border border-slate-200 dark:border-slate-700/80 shadow-md dark:shadow-2xl p-5 sm:p-6 backdrop-blur-md transition-colors" ref={dropdownRef}>
      {/* Top Bar with Mode Toggle & Section Badges */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-aditya-gold" />
          <h2 className="text-xs sm:text-sm font-bold text-[#003B73] dark:text-white uppercase tracking-wider font-sans">
            {isProctor ? `Proctor Locator Console • ${currentUser.name}` : 'AIML Student Locator & Presence Console'}
          </h2>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-aditya-gold/15 text-aditya-gold-dark dark:text-aditya-gold-light border border-aditya-gold/30 font-bold">
            {MOCK_STUDENTS.length} Real Records Active
          </span>
        </div>

        {/* Natural Language Toggle */}
        <button
          type="button"
          onClick={() => setIsNaturalLanguage(!isNaturalLanguage)}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
            isNaturalLanguage
              ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 font-bold shadow-sm'
              : 'bg-slate-100 dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          {isNaturalLanguage ? 'Natural Language Mode' : 'Enable Natural Language'}
        </button>
      </div>

      {/* Timetable Section Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 mb-3">
        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider font-mono mr-1">
          Sections:
        </span>
        {(['ALL', 'T1(NS)', 'T2(MAD)', 'T3(CA1)', 'T4(CA2)', 'T5(T-HUB)', 'T6(CA3)'] as const).map((sec) => {
          const isSelected = selectedSection === sec;
          return (
            <button
              key={sec}
              type="button"
              onClick={() => setSelectedSection(sec)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 shadow-sm font-extrabold'
                  : 'bg-slate-100 dark:bg-aditya-navy-900/80 text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700/60'
              }`}
            >
              <span>{sec === 'ALL' ? 'All Sections' : sec}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-white/20 text-white dark:text-aditya-navy-950' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                {sectionCounts[sec]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Search Input Form with Live Dropdown */}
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
                ? "Type query: e.g., 'Where is Hanif?' or 'Locate Pushpanjali' or 'Find 24B11AI005'..."
                : "Enter Real Student Roll No or Name: e.g. 24B11AI005, 24B11AI263, Pushpanjali, Hanif..."
            }
            className="w-full pl-12 pr-36 py-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/90 border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-[#004B87] dark:focus:border-aditya-gold focus:ring-2 focus:ring-[#004B87]/20 transition-all font-sans shadow-inner"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setIsDropdownOpen(false);
              }}
              className="absolute right-28 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="submit"
            className="absolute right-2 top-1.5 bottom-1.5 px-4 sm:px-5 rounded-lg bg-[#004B87] hover:bg-[#003B73] text-white font-extrabold text-xs tracking-wide uppercase flex items-center gap-1.5 shadow-sm transition-all"
          >
            <span>Locate</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Live Autocomplete Results Dropdown */}
        {isDropdownOpen && searchResults.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white dark:bg-[#16171b] border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden max-h-80 overflow-y-auto animate-fadeIn">
            <div className="px-3 py-2 bg-slate-50 dark:bg-aditya-navy-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Matching Students ({searchResults.length})</span>
              <span>Click to Instant Locate</span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {searchResults.map((student) => {
                const isSelected = activeRollNo === student.rollNo;
                const isDiscrepancy = student.defaultStatus === 'ABSENT' || student.discrepancy.hasDiscrepancy;

                return (
                  <button
                    key={student.rollNo}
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
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {student.name}
                          </span>
                          <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                            {student.rollNo}
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-aditya-gold/15 text-aditya-gold-dark dark:text-aditya-gold-light border border-aditya-gold/30 font-mono">
                            Class {student.classCode} • Room {student.assignedRoom}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          <MapPin className="w-3 h-3 text-aditya-gold shrink-0" />
                          <span className="truncate">{student.networkLocation}</span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${
                        isDiscrepancy
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                      }`}>
                        {isDiscrepancy ? 'Discrepancy' : 'Present'}
                      </span>
                      <span className="block text-[10px] font-mono text-slate-400 mt-0.5">
                        {student.overallAttendance}% Attd
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Error Toast / Alert */}
      {searchError && (
        <div className="mt-3 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2 animate-fadeIn font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{searchError}</span>
        </div>
      )}

      {/* Quick Select Chips */}
      <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700/60 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-mono mr-1 flex items-center gap-1">
          {isProctor ? (
            <>
              <Users className="w-3 h-3 text-aditya-gold" />
              Your Mentored Wards ({proctorWards.length}):
            </>
          ) : (
            'Quick Profiles (Real Roster):'
          )}
        </span>

        {isProctor && proctorWards.length > 0 ? (
          proctorWards.slice(0, 10).map((ward) => {
            const isSelected = activeRollNo === ward.rollNo;
            const isDiscrepancy = ward.defaultStatus === 'ABSENT' || ward.discrepancy.hasDiscrepancy;

            return (
              <button
                key={ward.rollNo}
                type="button"
                onClick={() => {
                  setQuery(ward.rollNo);
                  onSelectStudent(ward);
                }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-aditya-gold text-aditya-navy-950 font-bold shadow-gold-sm'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-950 dark:hover:bg-aditya-navy-750 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700'
                }`}
              >
                <span>{ward.name} ({ward.rollNo})</span>
                <span className="text-[9px] font-mono px-1 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {ward.section}
                </span>
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                  isDiscrepancy
                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                }`}>
                  {isDiscrepancy ? 'Discrepancy' : 'Present'}
                </span>
              </button>
            );
          })
        ) : (
          defaultChips.map((chip) => {
            const isSelected = activeRollNo === chip.rollNo;
            const student = MOCK_STUDENTS.find((s) => s.rollNo === chip.rollNo);

            return (
              <button
                key={chip.rollNo}
                type="button"
                onClick={() => {
                  setQuery(chip.rollNo);
                  if (student) onSelectStudent(student);
                }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 font-bold shadow-sm'
                    : 'bg-white hover:bg-slate-50 dark:bg-aditya-navy-950 dark:hover:bg-aditya-navy-750 text-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80 shadow-xs'
                }`}
              >
                <span>{chip.label}</span>
                <span className="text-[9px] font-mono px-1 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {chip.track}
                </span>
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${chip.badgeClass}`}>
                  {chip.badge}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

