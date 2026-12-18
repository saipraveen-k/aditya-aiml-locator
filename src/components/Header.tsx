'use client';

import React, { useState, useEffect, useRef } from 'react';
import { AdityaLogo } from './AdityaLogo';
import { NaacBadge } from './NaacBadge';
import { ThemeToggle } from './ThemeToggle';
import { UserAccount, WeekdayKey } from '@/types/institutional';
import { getKolkataNowSnapshot, INSTITUTIONAL_PERIODS } from '@/lib/timetable/engine';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import {
  Clock,
  Users,
  LogOut,
  ShieldCheck,
  GraduationCap,
  AlertCircle,
  MessageCircle,
  MapPin,
  HeartPulse,
  LayoutGrid,
  ChevronDown,
  ArrowLeftRight,
  UserCheck,
  BarChart3,
  Database,
  Search,
} from 'lucide-react';

export type WorkspaceId = 'LOCATOR' | 'STAFF' | 'ICP' | 'ATTENDANCE' | 'DIRECTORY';

interface HeaderProps {
  currentPeriodId: string;
  onPeriodChange: (periodId: string) => void;
  currentDay: WeekdayKey;
  onDayChange: (day: WeekdayKey) => void;
  isLiveAuto: boolean;
  onToggleLiveAuto: () => void;
  onOpenClassSnapshot: () => void;
  currentUser: UserAccount;
  onLogout: () => void;
  onOpenStaffDirectory: () => void;
  onOpenDetentionModal: () => void;
  detainedCount: number;
  onOpenProctorComm: () => void;
  onToggleRole: () => void;
  activeWorkspace: WorkspaceId;
  onWorkspaceChange: (workspace: WorkspaceId) => void;
  openIcpTicketsCount: number;
  onGlobalQuickSearch?: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPeriodId,
  onPeriodChange,
  currentDay,
  onDayChange,
  isLiveAuto,
  onToggleLiveAuto,
  onOpenClassSnapshot,
  currentUser,
  onLogout,
  onOpenStaffDirectory,
  onOpenDetentionModal,
  detainedCount,
  onOpenProctorComm,
  onToggleRole,
  activeWorkspace,
  onWorkspaceChange,
  openIcpTicketsCount,
  onGlobalQuickSearch,
}) => {
  const { students, staffList } = useInstitutionalData();
  const [istSnapshot, setIstSnapshot] = useState(() => getKolkataNowSnapshot());
  const [isHubsMenuOpen, setIsHubsMenuOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const hubsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateTime = () => setIstSnapshot(getKolkataNowSnapshot());
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (hubsMenuRef.current && !hubsMenuRef.current.contains(event.target as Node)) {
        setIsHubsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isAdmin = currentUser.role === 'ADMIN';

  const navItems: Array<{ id: WorkspaceId; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'LOCATOR', label: 'Student Locator', icon: MapPin },
    { id: 'STAFF', label: 'Staff Locator', icon: UserCheck },
    { id: 'ICP', label: 'ICP', icon: HeartPulse, badge: openIcpTicketsCount },
    { id: 'ATTENDANCE', label: 'Attendance', icon: BarChart3 },
    { id: 'DIRECTORY', label: 'Directory', icon: Database },
  ];

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!globalQuery.trim() || !onGlobalQuickSearch) return;
    onGlobalQuickSearch(globalQuery.trim());
    setGlobalQuery('');
  };

  const renderQuickSearch = (visibility: string) =>
    onGlobalQuickSearch ? (
      <form onSubmit={handleGlobalSearchSubmit} className={`${visibility} items-center relative`}>
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
        <input
          type="text"
          aria-label="Quick student or staff search"
          value={globalQuery}
          onChange={(e) => setGlobalQuery(e.target.value)}
          placeholder="Quick roll/staff search..."
          className="pl-8 pr-3 py-1.5 w-44 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-aditya-gold"
        />
      </form>
    ) : null;

  return (
    <header className="sticky top-0 z-50 w-full overflow-x-clip bg-white dark:bg-[#101114] border-b border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-xl transition-colors">
      <div className="w-full h-1 bg-gradient-to-r from-[#004B87] via-[#004B87] to-aditya-gold" />

      <div className="w-full max-w-[1840px] mx-auto px-2 sm:px-4 lg:px-6 py-2">
        <div className="flex items-center justify-between gap-2">
          {/* LEFT: Brand + 5-Workspace Navigation */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="flex items-center gap-2 select-none shrink-0">
              <AdityaLogo size={34} />
              <div className="hidden min-[1760px]:block shrink-0">
                <NaacBadge />
              </div>
              <div className="hidden sm:block border-l border-slate-200 dark:border-slate-800 pl-2 shrink-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-black tracking-wide text-[#003B73] dark:text-transparent dark:bg-clip-text dark:bg-gradient-to-r dark:from-aditya-gold-light dark:via-aditya-gold-bright dark:to-aditya-gold uppercase font-sans whitespace-nowrap">
                    ADITYA UNIVERSITY
                  </span>
                  <span className="text-[10px] font-black px-1.5 rounded bg-aditya-gold/20 text-aditya-gold-dark dark:text-aditya-gold-light border border-aditya-gold/40 font-mono">
                    AIML
                  </span>
                </div>
                <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 hidden xl:block whitespace-nowrap">
                  {istSnapshot.dateFormatted} • {istSnapshot.timeFormatted} IST
                </span>
              </div>
            </div>

            {/* Unified Command Center Navigation */}
            <nav className="hidden min-[1600px]:flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 shadow-inner shrink-0">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeWorkspace === item.id;
                const isIcp = item.id === 'ICP';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onWorkspaceChange(item.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                      active
                        ? isIcp
                          ? 'bg-rose-600 text-white shadow-xs font-black'
                          : 'bg-white dark:bg-aditya-navy-800 text-[#004B87] dark:text-aditya-gold shadow-xs font-black'
                        : isIcp
                        ? 'text-rose-600 dark:text-rose-400 hover:text-rose-700'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`px-1.5 rounded-full text-[10px] font-mono font-bold ${
                          active ? 'bg-rose-800 text-white' : 'bg-rose-600 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* RIGHT: Global Search + Period Pill + Hubs + Theme + User */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {renderQuickSearch('hidden min-[1760px]:flex')}

            {/* Academic Day & Period Selector */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs shadow-xs shrink-0 whitespace-nowrap">
              <button
                type="button"
                onClick={onToggleLiveAuto}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                  isLiveAuto
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                }`}
                title="Toggle Live IST vs Manual Period Simulation"
              >
                {isLiveAuto ? 'LIVE' : 'SIM'}
              </button>

              <select
                value={currentDay}
                onChange={(e) => onDayChange(e.target.value as WeekdayKey)}
                className="bg-transparent text-slate-800 dark:text-slate-200 font-bold text-xs focus:outline-none cursor-pointer"
                title="Select Weekday"
              >
                {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as WeekdayKey[]).map((d) => (
                  <option key={d} value={d} className="bg-white dark:bg-aditya-navy-900">
                    {d}
                  </option>
                ))}
              </select>

              <span className="text-slate-300 dark:text-slate-700">•</span>

              <select
                value={currentPeriodId}
                onChange={(e) => onPeriodChange(e.target.value)}
                className="bg-transparent text-[#004B87] dark:text-aditya-gold font-bold text-xs focus:outline-none cursor-pointer"
                title="Select Period Slot"
              >
                {INSTITUTIONAL_PERIODS.map((p) => (
                  <option key={p.id} value={p.id} className="bg-white dark:bg-aditya-navy-900">
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Hubs Dropdown */}
            <div className="relative shrink-0" ref={hubsMenuRef}>
              <button
                type="button"
                onClick={() => setIsHubsMenuOpen(!isHubsMenuOpen)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-xs shrink-0 whitespace-nowrap ${
                  isHubsMenuOpen
                    ? 'bg-[#004B87] text-white border-[#004B87]'
                    : 'bg-white dark:bg-aditya-navy-950 hover:bg-slate-50 dark:hover:bg-aditya-navy-850 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800'
                }`}
              >
                <LayoutGrid className={`w-3.5 h-3.5 ${isHubsMenuOpen ? 'text-aditya-gold-bright' : 'text-aditya-gold'}`} />
                <span className="hidden md:inline">Hubs</span>
                {detainedCount > 0 && (
                  <span className="px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                    {detainedCount}
                  </span>
                )}
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isHubsMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isHubsMenuOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white dark:bg-[#16171b] border border-slate-200 dark:border-slate-700 shadow-2xl z-[100] p-2">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                    <p className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider font-mono">
                      Departmental Hubs & Tools
                    </p>
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsHubsMenuOpen(false);
                        onOpenProctorComm();
                      }}
                      className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-left"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Proctor ↔ Student Comms ({students.length} Records)
                        </div>
                        <div className="text-[11px] text-slate-500">Audited WhatsApp, SMS & Email outreach</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsHubsMenuOpen(false);
                        onOpenDetentionModal();
                      }}
                      className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/60 text-left"
                    >
                      <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Critical Detention Hub ({detainedCount} Cases)
                        </div>
                        <div className="text-[11px] text-slate-500">Students below 60% attendance</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsHubsMenuOpen(false);
                        onOpenClassSnapshot();
                      }}
                      className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#22242b] text-left"
                    >
                      <Users className="w-4 h-4 text-aditya-gold mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {isAdmin ? `AIML Student Roster (${students.length})` : 'My Assigned Wards'}
                        </div>
                        <div className="text-[11px] text-slate-500">IV & VI semester section snapshot</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsHubsMenuOpen(false);
                        onOpenStaffDirectory();
                      }}
                      className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-950/60 text-left"
                    >
                      <GraduationCap className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Staff Directory Modal ({staffList.length} Members)
                        </div>
                        <div className="text-[11px] text-slate-500">Quick directory & audited contact</div>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle showLabel={false} />

            <div className="flex items-center gap-1.5 pl-1.5 border-l border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2 p-1 sm:pr-2 rounded-xl bg-slate-100 dark:bg-aditya-navy-800/90 border border-slate-200 dark:border-slate-700/80">
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  className="w-7 h-7 rounded-lg object-cover border border-aditya-gold/70 shrink-0"
                />
                <div className="hidden xl:block text-left min-w-0">
                  <span className="text-xs font-bold text-slate-900 dark:text-white block leading-tight truncate max-w-[140px]">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] font-mono text-aditya-gold-dark dark:text-aditya-gold flex items-center gap-1 font-bold">
                    {isAdmin ? <ShieldCheck className="w-2.5 h-2.5" /> : <GraduationCap className="w-2.5 h-2.5" />}
                    {isAdmin ? 'HOD Admin' : 'Proctor'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onToggleRole}
                  className="p-1 rounded-lg bg-white dark:bg-aditya-navy-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  title={isAdmin ? 'Switch to Proctor View' : 'Switch to HOD View'}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-aditya-gold" />
                </button>

                <button
                  type="button"
                  onClick={onLogout}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase transition-all"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable 5-Workspace Sub-Bar: the single-row header only fits on wide desktops */}
        <div className="flex min-[1600px]:hidden items-center justify-between gap-2 pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeWorkspace === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onWorkspaceChange(item.id)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold whitespace-nowrap ${
                    active
                      ? item.id === 'ICP'
                        ? 'bg-rose-600 text-white'
                        : 'bg-white dark:bg-aditya-navy-800 text-[#004B87] dark:text-aditya-gold shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-1.5 rounded-full text-[10px] font-mono font-bold bg-rose-600 text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {renderQuickSearch('hidden sm:flex')}

          <div className="flex sm:hidden items-center gap-1 px-2 py-1 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs font-mono shrink-0">
            <Clock className="w-3 h-3 text-aditya-gold" />
            <select
              value={currentPeriodId}
              onChange={(e) => onPeriodChange(e.target.value)}
              className="bg-transparent text-[#004B87] dark:text-aditya-gold font-bold text-[11px] focus:outline-none"
            >
              {INSTITUTIONAL_PERIODS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
};
