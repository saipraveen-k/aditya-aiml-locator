'use client';

import React, { useMemo, useState } from 'react';
import {
  Users,
  Search,
  Clock,
  BookOpen,
  Coffee,
  CalendarCheck,
  AlertCircle,
  PowerOff,
  HelpCircle,
  Sparkles,
  ChevronRight,
  X,
} from 'lucide-react';
import { semesterYearLabel } from '@/lib/academicYears';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import { StaffAvailability, StaffStatus, WeekdayKey } from '@/types/institutional';
import {
  calculateStaffAvailability,
  computeFreeHourIntelligence,
  STATUS_META,
} from '@/lib/availability/staffAvailability';
import { searchStaffMembers } from '@/lib/search/institutionalSearch';
import { INSTITUTIONAL_PERIODS } from '@/lib/timetable/engine';
import { StaffProfileModal } from './StaffProfileModal';

interface StaffLocatorWorkspaceProps {
  selectedDay: WeekdayKey;
  selectedSlotId: string;
  isLiveAutoMode: boolean;
  clockTick?: number;
  initialQuery?: string;
  onSelectDay: (day: WeekdayKey) => void;
  onSelectSlotId: (slotId: string) => void;
  onToggleLiveAuto: () => void;
}

type StatusFilter = 'ALL' | StaffStatus;

export const StaffLocatorWorkspace: React.FC<StaffLocatorWorkspaceProps> = ({
  selectedDay,
  selectedSlotId,
  isLiveAutoMode,
  clockTick = 0,
  initialQuery = '',
  onSelectDay,
  onSelectSlotId,
  onToggleLiveAuto,
}) => {
  const { staffList } = useInstitutionalData();
  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [semesterFilter, setSemesterFilter] = useState<string>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [activeTab, setActiveTab] = useState<'AVAILABILITY' | 'FREE_HOUR_INTEL'>('AVAILABILITY');
  const [selectedStaffForProfile, setSelectedStaffForProfile] = useState<StaffAvailability | null>(null);

  // Compute live / simulated availability for EVERY staff member from actual timetables
  const allAvailabilities = useMemo(() => {
    const opts = isLiveAutoMode
      ? undefined
      : { simulatedDay: selectedDay, simulatedSlotId: selectedSlotId };
    return staffList.map((staff) => calculateStaffAvailability(staff, opts));
    // clockTick re-evaluates the live IST clock
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staffList, isLiveAutoMode, selectedDay, selectedSlotId, clockTick]);

  // Dashboard summary counts strictly from calculated availabilities
  const counts = useMemo(() => {
    const map: Record<StaffStatus, number> = {
      IN_CLASS: 0,
      FREE_HOUR: 0,
      BREAK: 0,
      IN_MEETING: 0,
      ON_DUTY: 0,
      SCHEDULE_UNKNOWN: 0,
      OFF_DUTY: 0,
    };
    for (const a of allAvailabilities) {
      map[a.status]++;
    }
    return map;
  }, [allAvailabilities]);

  const freeHourIntel = useMemo(() => computeFreeHourIntelligence(allAvailabilities), [allAvailabilities]);

  const departments = useMemo(() => {
    return Array.from(new Set(staffList.map((s) => s.department))).sort();
  }, [staffList]);

  // Smart search + status filter
  const filteredAvailabilities = useMemo(() => {
    const matchedStaff = new Set(
      searchStaffMembers(staffList, query, {
        department: departmentFilter,
        category: categoryFilter,
        semester: semesterFilter,
      }).map((s) => s.empId)
    );

    return allAvailabilities.filter((a) => {
      if (!matchedStaff.has(a.staff.empId)) return false;
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      return true;
    });
  }, [allAvailabilities, staffList, query, departmentFilter, categoryFilter, semesterFilter, statusFilter]);

  const currentPeriodHeader = allAvailabilities[0]?.status === 'OFF_DUTY'
    ? 'Outside working hours (09:30 AM - 04:30 PM IST, Mon-Sat)'
    : allAvailabilities[0]
    ? `${allAvailabilities[0].dayName} • ${allAvailabilities[0].periodLabel} (${allAvailabilities[0].timeRange})`
    : 'Loading...';

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header & Period Simulation Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 shadow-md p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-mono font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#004B87]/10 text-[#004B87] dark:bg-aditya-gold/15 dark:text-aditya-gold border border-[#004B87]/30 dark:border-aditya-gold/30">
              Staff Locator & Availability Intelligence
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">
              {isLiveAutoMode ? 'LIVE IST CLOCK' : 'SIMULATED PERIOD'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#003B73] dark:text-white mt-1">
            Departmental Faculty & Programmer Period Tracking
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Active Slot: <strong className="text-slate-900 dark:text-slate-200">{currentPeriodHeader}</strong> • Schedules indicate assigned classes (not physical RTLS verification)
          </p>
        </div>

        {/* Period & Day Simulator Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedDay}
            onChange={(e) => onSelectDay(e.target.value as WeekdayKey)}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white"
            aria-label="Simulate Weekday"
          >
            {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as WeekdayKey[]).map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select
            value={selectedSlotId}
            onChange={(e) => onSelectSlotId(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#004B87] dark:text-aditya-gold"
            aria-label="Simulate Period"
          >
            {INSTITUTIONAL_PERIODS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} ({p.start}-{p.end})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleLiveAuto}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
              isLiveAutoMode
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                : 'bg-white dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-aditya-gold'
            }`}
          >
            {isLiveAutoMode ? 'Live IST Active' : 'Switch to Live IST'}
          </button>
        </div>
      </div>

      {/* 3.1 Staff Intelligence Dashboard Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { key: 'ALL' as const, label: 'Total Staff', count: staffList.length, icon: Users, color: 'text-[#004B87] dark:text-aditya-gold', bg: 'bg-slate-50 dark:bg-aditya-navy-900 border-slate-200 dark:border-slate-800' },
          { key: 'IN_CLASS' as const, label: 'Currently Teaching', count: counts.IN_CLASS, icon: BookOpen, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60' },
          { key: 'FREE_HOUR' as const, label: 'Free Hour', count: counts.FREE_HOUR, icon: Clock, color: 'text-sky-600 dark:text-sky-400', bg: 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800/60' },
          { key: 'BREAK' as const, label: 'On Break', count: counts.BREAK, icon: Coffee, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60' },
          { key: 'ON_DUTY' as const, label: 'Official Duty / Mtg', count: counts.ON_DUTY + counts.IN_MEETING, icon: CalendarCheck, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50/70 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800/60' },
          { key: 'SCHEDULE_UNKNOWN' as const, label: 'Schedule Unknown', count: counts.SCHEDULE_UNKNOWN, icon: HelpCircle, color: 'text-slate-600 dark:text-slate-400', bg: 'bg-slate-100/80 dark:bg-slate-900 border-slate-300 dark:border-slate-700' },
          { key: 'OFF_DUTY' as const, label: 'Off Duty', count: counts.OFF_DUTY, icon: PowerOff, color: 'text-zinc-600 dark:text-zinc-400', bg: 'bg-zinc-100/80 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700' },
        ].map((card) => {
          const Icon = card.icon;
          const active = statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                setStatusFilter(card.key);
                setActiveTab('AVAILABILITY');
              }}
              className={`p-3.5 rounded-xl border text-left transition-all hover:shadow-md ${card.bg} ${
                active ? 'ring-2 ring-aditya-gold shadow-md' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  {card.label}
                </span>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div className={`text-2xl font-black font-mono mt-1 ${card.color}`}>{card.count}</div>
            </button>
          );
        })}
      </div>

      {/* Sub-navigation Tabs: Availability Roster vs Free-Hour Intelligence */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('AVAILABILITY')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'AVAILABILITY'
              ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 shadow-sm'
              : 'bg-white dark:bg-aditya-navy-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          Current Availability Dashboard ({filteredAvailabilities.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('FREE_HOUR_INTEL')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'FREE_HOUR_INTEL'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-white dark:bg-aditya-navy-900 text-sky-700 dark:text-sky-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Free-Hour Intelligence ({freeHourIntel.currentlyFreeHourCount} Free Now)</span>
        </button>
      </div>

      {activeTab === 'FREE_HOUR_INTEL' ? (
        /* 3.7 Dedicated Free-Hour Intelligence Module */
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/70 flex items-start gap-3 text-xs text-sky-900 dark:text-sky-200">
            <AlertCircle className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <div>
              <strong>Free-Hour Truthfulness Guarantee:</strong> A free hour indicates no class is scheduled in a verified faculty/programmer timetable for this working slot. Staff with missing timetables ({freeHourIntel.unknownScheduleStaff}) are classified as <strong>Schedule Unknown</strong>, lunch breaks are excluded, and physical presence on campus is marked <strong>LOCATION UNKNOWN</strong> unless confirmed by an authorized presence system.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-mono font-bold uppercase text-slate-500">Current Free-Hour Staff</span>
              <div className="text-3xl font-black font-mono text-sky-600 dark:text-sky-400 mt-1">
                {freeHourIntel.currentlyFreeHourCount}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Out of {freeHourIntel.verifiedScheduleStaff} staff with verified timetables
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-mono font-bold uppercase text-slate-500">Continuous Free Periods (2+ hrs)</span>
              <div className="text-3xl font-black font-mono text-indigo-600 dark:text-indigo-400 mt-1">
                {freeHourIntel.continuousFreeStaff.length}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Staff with 2 or more consecutive free periods from current slot
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-mono font-bold uppercase text-slate-500">Free Now, Upcoming Class Today</span>
              <div className="text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                {freeHourIntel.withUpcomingClassStaff.length}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Currently in free hour with a subsequent scheduled class today
              </p>
            </div>
          </div>

          {/* Distribution by Designation & Department */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-slate-700 dark:text-slate-300 mb-3">
                Free-Hour Distribution by Designation Category
              </h4>
              <div className="space-y-2.5">
                {freeHourIntel.byCategory.map((row) => {
                  const pct = row.totalCount > 0 ? Math.round((row.freeCount / row.totalCount) * 100) : 0;
                  return (
                    <div key={row.category}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{row.category.replace(/_/g, ' ')}</span>
                        <span className="font-mono text-slate-600 dark:text-slate-400">
                          {row.freeCount} / {row.totalCount} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-sky-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-slate-700 dark:text-slate-300 mb-3">
                Free-Hour Distribution by Department
              </h4>
              <div className="space-y-2.5">
                {freeHourIntel.byDepartment.map((row) => {
                  const pct = row.totalCount > 0 ? Math.round((row.freeCount / row.totalCount) * 100) : 0;
                  return (
                    <div key={row.department}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate pr-2">{row.department}</span>
                        <span className="font-mono text-slate-600 dark:text-slate-400 shrink-0">
                          {row.freeCount} / {row.totalCount} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-aditya-gold rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Continuous Free & Workload Table */}
          <div className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-aditya-navy-900">
              <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-slate-700 dark:text-slate-200">
                Staff Workload & Free-Hour Breakdown ({allAvailabilities.filter((a) => a.status === 'FREE_HOUR').length} Free in Current Slot)
              </h4>
            </div>
            <div className="overflow-x-auto max-h-[420px]">
              <table className="w-full text-xs text-left">
                <thead className="sticky top-0 bg-slate-100 dark:bg-aditya-navy-950 text-slate-600 dark:text-slate-300 font-mono">
                  <tr>
                    <th className="p-3">Staff Member</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Continuous Free</th>
                    <th className="p-3">Daily Free</th>
                    <th className="p-3">Weekly Free</th>
                    <th className="p-3">Weekly Workload</th>
                    <th className="p-3">Next Scheduled Class</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allAvailabilities
                    .filter((a) => a.staff.hasVerifiedTimetable)
                    .sort((a, b) => b.continuousFreeBlockLength - a.continuousFreeBlockLength)
                    .map((a) => (
                      <tr
                        key={a.staff.empId}
                        onClick={() => setSelectedStaffForProfile(a)}
                        className="hover:bg-slate-50 dark:hover:bg-aditya-navy-900/70 cursor-pointer transition-colors"
                      >
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-white">{a.staff.name}</div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {a.staff.isSyntheticId ? 'External/Unassigned ID' : a.staff.empId} • {a.staff.designation}
                          </div>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_META[a.status].badgeClass}`}>
                            {a.statusLabel}
                          </span>
                        </td>
                        <td className="p-3 font-mono font-bold">{a.continuousFreeBlockLength}p</td>
                        <td className="p-3 font-mono">{a.dailyFreePeriods}p</td>
                        <td className="p-3 font-mono">{a.weeklyFreePeriods}p</td>
                        <td className="p-3 font-mono">{a.staff.weeklyStats.totalAssignedPeriods}p / wk</td>
                        <td className="p-3">
                          {a.nextAssignment ? (
                            <span>
                              <strong>{a.nextAssignment.subjectCode}</strong> ({a.nextSlotLabel})
                            </span>
                          ) : (
                            <span className="text-slate-400">None today</span>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* 3.2 & 3.5 Smart Search + Current Availability Dashboard */
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-sm">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-aditya-gold absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search staff by name, Emp ID (e.g. 5394), designation, subject (DL, JP), semester (IV/VI), section (TT-5), or room (306)..."
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-aditya-gold"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  value={semesterFilter}
                  onChange={(e) => setSemesterFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">All Semesters</option>
                  <option value="IV">{semesterYearLabel('IV')}</option>
                  <option value="VI">{semesterYearLabel('VI')}</option>
                </select>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="ALL">All Categories</option>
                  <option value="LEADERSHIP">Leadership</option>
                  <option value="PROFESSOR">Professors</option>
                  <option value="ASSOCIATE_PROFESSOR">Associate Professors</option>
                  <option value="ASSISTANT_PROFESSOR">Assistant Professors</option>
                  <option value="TEACHING_ASST">Teaching Assistants</option>
                  <option value="PROGRAMMER">Programmers</option>
                </select>

                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 max-w-[200px]"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Availability Status Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(
                [
                  { id: 'ALL', label: `All Staff (${staffList.length})` },
                  { id: 'IN_CLASS', label: `Currently Teaching (${counts.IN_CLASS})` },
                  { id: 'FREE_HOUR', label: `Free Hour (${counts.FREE_HOUR})` },
                  { id: 'BREAK', label: `On Break (${counts.BREAK})` },
                  { id: 'IN_MEETING', label: `In Meeting (${counts.IN_MEETING})` },
                  { id: 'ON_DUTY', label: `On Duty (${counts.ON_DUTY})` },
                  { id: 'SCHEDULE_UNKNOWN', label: `Schedule Unknown (${counts.SCHEDULE_UNKNOWN})` },
                  { id: 'OFF_DUTY', label: `Off Duty (${counts.OFF_DUTY})` },
                ] as Array<{ id: StatusFilter; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    statusFilter === f.id
                      ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 shadow-sm'
                      : 'bg-slate-100 dark:bg-aditya-navy-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-aditya-navy-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Staff Cards Grid */}
          {filteredAvailabilities.length === 0 ? (
            <div className="p-10 text-center rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No matching staff found</p>
              <p className="text-xs text-slate-500 mt-1">Adjust your search query or status filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredAvailabilities.map((a) => {
                const meta = STATUS_META[a.status];
                return (
                  <div
                    key={a.staff.empId}
                    onClick={() => setSelectedStaffForProfile(a)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedStaffForProfile(a);
                      }
                    }}
                    className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 hover:border-aditya-gold/80 p-4 shadow-xs hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-black text-[#003B73] dark:text-white truncate">
                            {a.staff.name}
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {a.staff.isSyntheticId ? 'External/Unassigned ID' : `ID: ${a.staff.empId}`} • {a.staff.designation}
                          </p>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 flex items-center gap-1 ${meta.badgeClass}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                          {meta.label}
                        </span>
                      </div>

                      {/* Current Assignment(s) or Status */}
                      <div className="mt-3 p-2.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/80 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                        {a.status === 'IN_CLASS' && a.currentAssignments.length > 0 ? (
                          a.currentAssignments.map((asgn, i) => (
                            <div key={i} className="text-xs">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-bold text-slate-900 dark:text-white truncate">
                                  {asgn.subjectName} ({asgn.subjectCode})
                                </span>
                                {asgn.room && (
                                  <span className="font-mono text-[10px] font-bold text-aditya-gold-dark dark:text-aditya-gold shrink-0">
                                    Rm {asgn.room}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {asgn.semester ? `Sem ${asgn.semester} • ` : ''}{asgn.section || asgn.type.replace('_', ' ')}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-xs text-slate-600 dark:text-slate-400">
                            <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                              {a.locationDisplay}
                            </span>
                            <span className="text-[11px]">{a.statusReason}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Next Scheduled Period & Profile Link */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                      <div className="min-w-0 truncate text-slate-500 dark:text-slate-400">
                        {a.nextAssignment ? (
                          <span>
                            Next: <strong className="text-slate-800 dark:text-slate-200">{a.nextAssignment.subjectCode}</strong> ({a.nextSlotLabel?.split('(')[0].trim()})
                          </span>
                        ) : (
                          <span>{a.staff.hasVerifiedTimetable ? 'No more classes today' : 'Timetable unmapped'}</span>
                        )}
                      </div>
                      <span className="text-[#004B87] dark:text-aditya-gold font-bold flex items-center gap-0.5 shrink-0">
                        Profile <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Staff Profile & Weekly Timetable Modal */}
      <StaffProfileModal
        key={selectedStaffForProfile?.staff.empId || 'closed'}
        availability={selectedStaffForProfile}
        onClose={() => setSelectedStaffForProfile(null)}
      />
    </div>
  );
};
