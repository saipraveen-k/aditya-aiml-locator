'use client';

import React, { useState, useEffect, useRef } from 'react';
import { AdityaLogo } from './AdityaLogo';
import { NaacBadge } from './NaacBadge';
import { PERIODS_CONFIG, UserAccount } from '@/data/mockStudents';
import { ThemeToggle } from './ThemeToggle';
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
  ArrowLeftRight
} from 'lucide-react';

interface HeaderProps {
  currentPeriodId: string;
  onPeriodChange: (periodId: string) => void;
  currentDay?: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  onDayChange?: (day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat') => void;
  isLiveAuto?: boolean;
  onToggleLiveAuto?: () => void;
  onOpenClassSnapshot: () => void;
  currentUser: UserAccount;
  onLogout: () => void;
  onOpenStaffDirectory?: () => void;
  onOpenDetentionModal?: () => void;
  detainedCount?: number;
  onOpenProctorComm?: () => void;
  onToggleRole?: () => void;
  activeWorkspace?: 'LOCATOR' | 'ICP';
  onWorkspaceChange?: (workspace: 'LOCATOR' | 'ICP') => void;
  openIcpTicketsCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  currentPeriodId,
  onPeriodChange,
  currentDay = 'Mon',
  onDayChange,
  onOpenClassSnapshot,
  currentUser,
  onLogout,
  onOpenStaffDirectory,
  onOpenDetentionModal,
  detainedCount = 0,
  onOpenProctorComm,
  onToggleRole,
  activeWorkspace = 'LOCATOR',
  onWorkspaceChange,
  openIcpTicketsCount = 0,
}) => {
  const [timeString, setTimeString] = useState('');
  const [isHubsMenuOpen, setIsHubsMenuOpen] = useState(false);
  const hubsMenuRef = useRef<HTMLDivElement>(null);

  // Update clock in compact, legible format (e.g., 10:48 AM)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      );
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Close dropdown on click outside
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

  return (
    <header className="sticky top-0 z-50 w-full overflow-x-clip bg-white dark:bg-[#101114] border-b border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-xl transition-colors">
      {/* Official Aditya Dual Accent Ribbon (Royal Blue & Sun Gold) */}
      <div className="w-full h-1 bg-gradient-to-r from-[#004B87] via-[#004B87] to-aditya-gold" />

      <div className="w-full max-w-[1600px] mx-auto px-2 sm:px-4 lg:px-6 py-2">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          
          {/* LEFT: Branding + Workspace Tabs */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Aditya Logo & Sub-Brand */}
            <div className="flex items-center gap-2 sm:gap-2.5 select-none shrink-0">
              <AdityaLogo size={36} />
              
              {/* Show NAAC badge on 2xl+ screens where there's plenty of space */}
              <div className="hidden 2xl:block shrink-0">
                <NaacBadge />
              </div>

              <div className="border-l border-slate-200 dark:border-slate-800 pl-2 sm:pl-2.5 shrink-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm sm:text-base font-black tracking-wide text-[#003B73] dark:text-transparent dark:bg-clip-text dark:bg-gradient-to-r dark:from-aditya-gold-light dark:via-aditya-gold-bright dark:to-aditya-gold uppercase font-sans whitespace-nowrap">
                    ADITYA UNIVERSITY
                  </span>
                  <span className="text-[10px] font-black px-1.5 py-0.2 rounded bg-aditya-gold/20 text-aditya-gold-dark dark:text-aditya-gold-light border border-aditya-gold/40 font-mono shrink-0">
                    AIML
                  </span>
                </div>
                <h1 className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide hidden 2xl:block whitespace-nowrap">
                  Agentic Student Presence Portal
                </h1>
              </div>
            </div>

            {/* Segmented Workspace Navigation (Student Locator vs ICP Console) */}
            {onWorkspaceChange && (
              <div className="hidden md:flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 shadow-inner ml-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onWorkspaceChange('LOCATOR')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                    activeWorkspace === 'LOCATOR'
                      ? 'bg-white dark:bg-aditya-navy-800 text-[#004B87] dark:text-aditya-gold shadow-xs font-black'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title="Switch to Student Locator & Spatial Presence HUD"
                >
                  <MapPin className="w-3.5 h-3.5 text-aditya-gold" />
                  <span>Student Locator</span>
                </button>

                <button
                  type="button"
                  onClick={() => onWorkspaceChange('ICP')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all relative whitespace-nowrap ${
                    activeWorkspace === 'ICP'
                      ? 'bg-rose-600 text-white shadow-xs font-black'
                      : 'text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300'
                  }`}
                  title="Switch to Intensive Care Proctoring (ICP) Console"
                >
                  <HeartPulse className={`w-3.5 h-3.5 ${activeWorkspace === 'ICP' ? 'text-white' : 'text-rose-500 animate-pulse'}`} />
                  <span>ICP Console</span>
                  {openIcpTicketsCount > 0 && (
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                      activeWorkspace === 'ICP' ? 'bg-rose-800 text-white' : 'bg-rose-600 text-white animate-pulse'
                    }`}>
                      {openIcpTicketsCount}
                    </span>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* RIGHT: Compact Controls & Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            
            {/* Streamlined Academic Period Pill */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs shadow-xs shrink-0 whitespace-nowrap">
              {/* Day Selector */}
              {onDayChange && (
                <select
                  value={currentDay}
                  onChange={(e) => onDayChange(e.target.value as any)}
                  className="bg-transparent text-slate-800 dark:text-slate-200 font-bold text-xs focus:outline-none cursor-pointer pr-1 shrink-0"
                  title="Select Weekday"
                >
                  <option value="Mon" className="bg-white dark:bg-aditya-navy-900 text-slate-900 dark:text-white">Mon</option>
                  <option value="Tue" className="bg-white dark:bg-aditya-navy-900 text-slate-900 dark:text-white">Tue</option>
                  <option value="Wed" className="bg-white dark:bg-aditya-navy-900 text-slate-900 dark:text-white">Wed</option>
                  <option value="Thu" className="bg-white dark:bg-aditya-navy-900 text-slate-900 dark:text-white">Thu</option>
                  <option value="Fri" className="bg-white dark:bg-aditya-navy-900 text-slate-900 dark:text-white">Fri</option>
                  <option value="Sat" className="bg-white dark:bg-aditya-navy-900 text-slate-900 dark:text-white">Sat</option>
                </select>
              )}

              <span className="text-slate-300 dark:text-slate-700 shrink-0">•</span>

              {/* Period Selector */}
              <select
                value={currentPeriodId}
                onChange={(e) => onPeriodChange(e.target.value)}
                className="bg-transparent text-[#004B87] dark:text-aditya-gold font-bold text-xs focus:outline-none cursor-pointer shrink-0"
                title="Select Academic Period"
              >
                {PERIODS_CONFIG.map((p) => (
                  <option key={p.id} value={p.id} className="bg-white dark:bg-aditya-navy-900 text-slate-900 dark:text-white">
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Consolidated Academic Hubs Menu Dropdown */}
            <div className="relative shrink-0" ref={hubsMenuRef}>
              <button
                type="button"
                onClick={() => setIsHubsMenuOpen(!isHubsMenuOpen)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-xs shrink-0 whitespace-nowrap ${
                  isHubsMenuOpen
                    ? 'bg-[#004B87] text-white border-[#004B87] shadow-sm'
                    : 'bg-white dark:bg-aditya-navy-950 hover:bg-slate-50 dark:hover:bg-aditya-navy-850 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800'
                }`}
                title="Open Academic Hubs: Comms, Detention Alerts, Roster & Staff Directory"
              >
                <LayoutGrid className={`w-3.5 h-3.5 ${isHubsMenuOpen ? 'text-aditya-gold-bright' : 'text-aditya-gold'}`} />
                <span>Hubs</span>
                
                {detainedCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                    {detainedCount}
                  </span>
                )}
                
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isHubsMenuOpen ? 'rotate-180 text-white' : 'text-slate-400'
                }`} />
              </button>

              {/* Solid Theme-Friendly Dropdown Drawer (Zero Transparency) */}
              {isHubsMenuOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white dark:bg-[#16171b] border border-slate-200 dark:border-slate-700 shadow-2xl z-[100] p-2 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                    <p className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider font-mono">
                      Departmental Hubs & Tools
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Unified launcher for student communication & alerts
                    </p>
                  </div>

                  <div className="space-y-1">
                    {/* 1. Proctor ↔ Student Comms Hub */}
                    {onOpenProctorComm && (
                      <button
                        onClick={() => {
                          setIsHubsMenuOpen(false);
                          onOpenProctorComm();
                        }}
                        className="w-full flex items-start gap-3 p-2.5 rounded-xl bg-white dark:bg-[#16171b] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-left transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-200 dark:border-emerald-800/60 group-hover:scale-105 transition-transform">
                          <MessageCircle className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                              Proctor ↔ Student Comms
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-bold">
                              538 Wards
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            Direct WhatsApp, SMS & Email dispatch to wards
                          </p>
                        </div>
                      </button>
                    )}

                    {/* 2. Critical Detention Alert Hub (<60%) */}
                    {onOpenDetentionModal && (
                      <button
                        onClick={() => {
                          setIsHubsMenuOpen(false);
                          onOpenDetentionModal();
                        }}
                        className="w-full flex items-start gap-3 p-2.5 rounded-xl bg-white dark:bg-[#16171b] hover:bg-rose-50 dark:hover:bg-rose-950/60 text-left transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200 dark:border-rose-800/60 group-hover:scale-105 transition-transform">
                          <AlertCircle className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400">
                              Critical Detention Hub
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 font-bold">
                              {detainedCount} Cases (&lt;60%)
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            Action list of students below 60% overall attendance
                          </p>
                        </div>
                      </button>
                    )}

                    {/* 3. AIML Batch Student Roster */}
                    <button
                      onClick={() => {
                        setIsHubsMenuOpen(false);
                        onOpenClassSnapshot();
                      }}
                      className="w-full flex items-start gap-3 p-2.5 rounded-xl bg-white dark:bg-[#16171b] hover:bg-slate-100 dark:hover:bg-[#22242b] text-left transition-colors group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-aditya-gold-dark dark:text-aditya-gold flex items-center justify-center shrink-0 border border-amber-200 dark:border-aditya-gold/30 group-hover:scale-105 transition-transform">
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-[#004B87] dark:group-hover:text-aditya-gold">
                            {isAdmin ? 'AIML Student Roster' : 'My Assigned Wards'}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-aditya-navy-800 text-slate-600 dark:text-slate-300 font-bold">
                            Live Batch
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          Live section presence, search & batch status snapshot
                        </p>
                      </div>
                    </button>

                    {/* 4. Staff & Faculty Directory */}
                    {onOpenStaffDirectory && (
                      <button
                        onClick={() => {
                          setIsHubsMenuOpen(false);
                          onOpenStaffDirectory();
                        }}
                        className="w-full flex items-start gap-3 p-2.5 rounded-xl bg-white dark:bg-[#16171b] hover:bg-blue-50 dark:hover:bg-blue-950/60 text-left transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-200 dark:border-blue-800/60 group-hover:scale-105 transition-transform">
                          <GraduationCap className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                              Staff & Faculty Directory
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 font-bold">
                              90 Members
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            Official AIML faculty, cabins & mobile numbers
                          </p>
                        </div>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Compact Theme Toggle Button (Icon Only) */}
            <div className="shrink-0">
              <ThemeToggle showLabel={false} />
            </div>

            {/* Active User Profile & Login/Auth Section */}
            <div className="flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2.5 border-l border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2 p-1 sm:pr-2.5 rounded-xl bg-slate-100 dark:bg-aditya-navy-800/90 border border-slate-200 dark:border-slate-700/80 shadow-xs shrink-0">
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover border border-aditya-gold/70 shrink-0"
                />
                
                <div className="hidden sm:block text-left min-w-0">
                  <span className="text-xs font-bold text-slate-900 dark:text-white block leading-tight truncate max-w-[170px] xl:max-w-[220px]">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] font-mono text-aditya-gold-dark dark:text-aditya-gold flex items-center gap-1 font-bold">
                    {isAdmin ? <ShieldCheck className="w-2.5 h-2.5" /> : <GraduationCap className="w-2.5 h-2.5" />}
                    {isAdmin ? 'HOD Admin' : 'Proctor'}
                  </span>
                </div>

                {/* Role Toggle Button (HOD <-> Proctor) */}
                {onToggleRole && (
                  <button
                    onClick={onToggleRole}
                    className="p-1 rounded-lg bg-white dark:bg-aditya-navy-900 hover:bg-slate-50 dark:hover:bg-aditya-navy-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors shrink-0"
                    title={isAdmin ? "Switch to Proctor View" : "Switch to HOD View"}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 text-aditya-gold" />
                  </button>
                )}

                {/* Logout Button */}
                <button
                  onClick={onLogout}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider transition-all shadow-xs shrink-0 cursor-pointer active:scale-95"
                  title="Sign Out and return to Login Screen"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Responsive Mobile Sub-Bar (only visible on mobile screens < md) */}
        <div className="flex md:hidden items-center justify-between gap-2 pt-2 mt-2 border-t border-slate-100 dark:border-slate-800">
          {onWorkspaceChange && (
            <div className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => onWorkspaceChange('LOCATOR')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  activeWorkspace === 'LOCATOR'
                    ? 'bg-white dark:bg-aditya-navy-800 text-[#004B87] dark:text-aditya-gold shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Locator
              </button>
              <button
                type="button"
                onClick={() => onWorkspaceChange('ICP')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all relative ${
                  activeWorkspace === 'ICP'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                ICP ({openIcpTicketsCount})
              </button>
            </div>
          )}

          {/* Mobile Period Selector & Logout */}
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs font-mono">
              <Clock className="w-3 h-3 text-aditya-gold" />
              <select
                value={currentPeriodId}
                onChange={(e) => onPeriodChange(e.target.value)}
                className="bg-transparent text-[#004B87] dark:text-aditya-gold font-bold text-[11px] focus:outline-none"
              >
                {PERIODS_CONFIG.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-1 px-2 py-1 rounded-xl bg-rose-600 text-white text-xs font-bold shrink-0"
              title="Sign Out"
            >
              <LogOut className="w-3 h-3" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
