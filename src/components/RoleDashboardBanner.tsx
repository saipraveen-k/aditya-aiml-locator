'use client';

import React from 'react';
import { UserAccount, Student, MOCK_STUDENTS } from '@/data/mockStudents';
import { 
  ShieldCheck, 
  GraduationCap, 
  Users, 
  AlertCircle, 
  MapPin, 
  LogOut, 
  ArrowLeftRight, 
  Phone, 
  MessageCircle, 
  Mail, 
  HeartPulse, 
  Building, 
  CheckCircle2, 
  AlertTriangle,
  Radio,
  Sparkles,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

interface RoleDashboardBannerProps {
  currentUser: UserAccount;
  onLogout: () => void;
  onToggleRole?: () => void;
  onSelectStudent: (student: Student) => void;
  selectedStudentRollNo: string;
  onOpenClassSnapshot: () => void;
  onOpenStaffDirectory: () => void;
  onOpenDetentionModal: () => void;
  onOpenProctorCommModal: (student: Student) => void;
  onSwitchWorkspace: (workspace: 'LOCATOR' | 'ICP') => void;
  openIcpTicketsCount: number;
}

export const RoleDashboardBanner: React.FC<RoleDashboardBannerProps> = ({
  currentUser,
  onLogout,
  onToggleRole,
  onSelectStudent,
  selectedStudentRollNo,
  onOpenClassSnapshot,
  onOpenStaffDirectory,
  onOpenDetentionModal,
  onOpenProctorCommModal,
  onSwitchWorkspace,
  openIcpTicketsCount,
}) => {
  const isAdmin = currentUser.role === 'ADMIN';

  // Extract proctor's assigned wards from mock students
  const assignedWards = React.useMemo(() => {
    if (isAdmin || !currentUser.assignedWardRollNos) return [];
    return MOCK_STUDENTS.filter(s => currentUser.assignedWardRollNos?.includes(s.rollNo));
  }, [isAdmin, currentUser.assignedWardRollNos]);

  // Attendance metrics for proctor's wards
  const wardMetrics = React.useMemo(() => {
    if (assignedWards.length === 0) return { good: 0, warning: 0, critical: 0, total: 0 };
    const good = assignedWards.filter(s => s.overallAttendance >= 75).length;
    const warning = assignedWards.filter(s => s.overallAttendance >= 60 && s.overallAttendance < 75).length;
    const critical = assignedWards.filter(s => s.overallAttendance < 60).length;
    return { good, warning, critical, total: assignedWards.length };
  }, [assignedWards]);

  // Overall Department metrics for HOD Admin
  const deptMetrics = React.useMemo(() => {
    const total = MOCK_STUDENTS.length;
    const good = MOCK_STUDENTS.filter(s => s.overallAttendance >= 75).length;
    const warning = MOCK_STUDENTS.filter(s => s.overallAttendance >= 60 && s.overallAttendance < 75).length;
    const critical = MOCK_STUDENTS.filter(s => s.overallAttendance < 60).length;
    const discrepancies = MOCK_STUDENTS.filter(s => s.discrepancy.hasDiscrepancy).length;
    return { total, good, warning, critical, discrepancies };
  }, []);

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 shadow-md p-4 sm:p-5 transition-colors">
      {/* Top Bar: Role Identity & Status with Action Buttons */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
        
        {/* Left: Avatar + Identity + Privileges */}
        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0">
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.name}
              className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl object-cover border-2 border-aditya-gold shadow-sm"
            />
            <div className={`absolute -bottom-1 -right-1 p-1 rounded-full text-white shadow-xs ${isAdmin ? 'bg-[#004B87]' : 'bg-emerald-600'}`}>
              {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <GraduationCap className="w-3.5 h-3.5" />}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full font-mono ${
                isAdmin 
                  ? 'bg-[#004B87]/10 text-[#004B87] dark:bg-blue-950/80 dark:text-blue-300 border border-[#004B87]/30' 
                  : 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-500/30'
              }`}>
                {isAdmin ? '🏛️ HOD Admin Executive Section' : '🎓 Faculty Proctor Mentorship Section'}
              </span>

              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 font-bold">
                ID: {currentUser.id}
              </span>
            </div>

            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight mt-0.5">
              {currentUser.name}
            </h2>

            <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 flex-wrap mt-0.5">
              <span>{currentUser.title}</span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="flex items-center gap-1 font-mono text-[11px] text-aditya-gold-dark dark:text-aditya-gold font-bold">
                <Building className="w-3 h-3" />
                {currentUser.cabin}
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                {currentUser.email}
              </span>
            </p>
          </div>
        </div>

        {/* Right: Role Switch & Explicit Logout Buttons */}
        <div className="flex items-center gap-2 self-stretch md:self-auto justify-end shrink-0">
          {onToggleRole && (
            <button
              type="button"
              onClick={onToggleRole}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-900 dark:hover:bg-aditya-navy-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all shadow-xs"
              title={isAdmin ? "Switch to Faculty Proctor View" : "Switch to HOD Admin View"}
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-aditya-gold" />
              <span>{isAdmin ? 'Switch to Proctor' : 'Switch to HOD'}</span>
            </button>
          )}

          {/* Prominent High-Contrast Red Logout Button */}
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider transition-all shadow-sm hover:shadow-md cursor-pointer active:scale-95"
            title="Sign Out and return to Login Screen"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Role-Specific Metric Cards & Governance Details */}
      {isAdmin ? (
        /* =================== HOD ADMIN SECTION =================== */
        <div className="mt-4 space-y-3.5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider font-mono">
                Departmental Roster & Campus Presence Overview
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Oversight across all 6 sections (T1–T6), 19 faculty proctor allocations & live captive Wi-Fi streams
              </p>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={onOpenClassSnapshot}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-900 dark:hover:bg-aditya-navy-800 text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors flex items-center gap-1.5 border border-slate-200 dark:border-slate-700"
              >
                <Users className="w-3.5 h-3.5 text-[#004B87] dark:text-aditya-gold" />
                <span>AIML Roster (538)</span>
              </button>

              <button
                type="button"
                onClick={onOpenStaffDirectory}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-900 dark:hover:bg-aditya-navy-800 text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors flex items-center gap-1.5 border border-slate-200 dark:border-slate-700"
              >
                <GraduationCap className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>19 Proctors / 90 Staff</span>
              </button>

              <button
                type="button"
                onClick={onOpenDetentionModal}
                className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors flex items-center gap-1.5 border border-rose-200 dark:border-rose-800/80"
              >
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>{deptMetrics.critical} Critical Detentions</span>
              </button>
            </div>
          </div>

          {/* Departmental Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-left">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono block">
                Total Enrolled
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white font-mono">
                  {deptMetrics.total}
                </span>
                <span className="text-[10px] text-slate-400">Students</span>
              </div>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block mt-0.5">
                6 Sections (T1–T6)
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-left">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono block">
                Faculty Mentors
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg sm:text-xl font-black text-[#004B87] dark:text-aditya-gold font-mono">
                  19
                </span>
                <span className="text-[10px] text-slate-400">Proctors</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono block mt-0.5">
                ~28-30 Wards / Mentor
              </span>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-left">
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider font-mono block">
                Good Standing
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg sm:text-xl font-black text-emerald-700 dark:text-emerald-300 font-mono">
                  {deptMetrics.good}
                </span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400">≥75% Attd</span>
              </div>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block mt-0.5">
                {((deptMetrics.good / deptMetrics.total) * 100).toFixed(1)}% Compliance
              </span>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-left">
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider font-mono block">
                Shortage Watch
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg sm:text-xl font-black text-amber-700 dark:text-amber-300 font-mono">
                  {deptMetrics.warning}
                </span>
                <span className="text-[10px] text-amber-600 dark:text-amber-400">60–74%</span>
              </div>
              <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold block mt-0.5">
                Condonation Zone
              </span>
            </div>

            <div className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-left col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider font-mono block">
                Critical Detention
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg sm:text-xl font-black text-rose-700 dark:text-rose-300 font-mono">
                  {deptMetrics.critical}
                </span>
                <span className="text-[10px] text-rose-600 dark:text-rose-400">&lt;60% Attd</span>
              </div>
              <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold block mt-0.5">
                Parent Summon Required
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* =================== FACULTY PROCTOR SECTION =================== */
        <div className="mt-4 space-y-3.5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider font-mono">
                  My Officially Assigned Wards ({assignedWards.length} Students)
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-aditya-gold/20 text-aditya-gold-dark dark:text-aditya-gold font-bold">
                  Official Counselling Report
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Click any ward to instantly focus their spatial location, attendance dossier & dispatch direct parent notices
              </p>
            </div>

            {/* Quick Action Buttons for Proctor */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const target = assignedWards.find(s => s.rollNo === selectedStudentRollNo) || assignedWards[0];
                  if (target) onOpenProctorCommModal(target);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp / Call Wards</span>
              </button>

              <button
                type="button"
                onClick={() => onSwitchWorkspace('ICP')}
                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
              >
                <HeartPulse className="w-3.5 h-3.5" />
                <span>My ICP Dashboard ({openIcpTicketsCount})</span>
              </button>
            </div>
          </div>

          {/* Proctor Ward Metric Chips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-left">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono block">
                Total Assigned Wards
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg font-black text-slate-900 dark:text-white font-mono">
                  {wardMetrics.total}
                </span>
                <span className="text-[10px] text-slate-400">Wards</span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-left">
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider font-mono block">
                Good Standing (≥75%)
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg font-black text-emerald-700 dark:text-emerald-300 font-mono">
                  {wardMetrics.good}
                </span>
                <span className="text-[10px] text-emerald-600">Students</span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-left">
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider font-mono block">
                Attendance Shortage (&lt;75%)
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg font-black text-amber-700 dark:text-amber-300 font-mono">
                  {wardMetrics.warning}
                </span>
                <span className="text-[10px] text-amber-600">Condonation</span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-left">
              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider font-mono block">
                Critical Detention (&lt;60%)
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg font-black text-rose-700 dark:text-rose-300 font-mono">
                  {wardMetrics.critical}
                </span>
                <span className="text-[10px] text-rose-600 font-bold">Action Needed</span>
              </div>
            </div>
          </div>

          {/* Interactive Assigned Wards Horizontal Carousel Strip */}
          <div className="pt-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-aditya-gold" />
                Select a Ward to Locate & Inspect:
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                Showing all {assignedWards.length} Wards
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
              {assignedWards.map((ward) => {
                const isSelected = ward.rollNo === selectedStudentRollNo;
                const isDiscrepancy = ward.defaultStatus === 'ABSENT' || ward.discrepancy.hasDiscrepancy;
                const isCritical = ward.overallAttendance < 60;
                const isShortage = ward.overallAttendance >= 60 && ward.overallAttendance < 75;

                return (
                  <button
                    key={ward.rollNo}
                    type="button"
                    onClick={() => onSelectStudent(ward)}
                    className={`flex-shrink-0 w-64 p-2.5 rounded-xl border text-left transition-all relative ${
                      isSelected
                        ? 'bg-amber-50/80 dark:bg-aditya-navy-850 border-aditya-gold shadow-gold-sm ring-1 ring-aditya-gold'
                        : 'bg-slate-50 hover:bg-slate-100 dark:bg-aditya-navy-950 dark:hover:bg-aditya-navy-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-1.5">
                      <span className="text-[11px] font-mono font-black text-slate-900 dark:text-white truncate">
                        {ward.rollNo}
                      </span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full font-mono ${
                        isCritical
                          ? 'bg-rose-600 text-white'
                          : isShortage
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                      }`}>
                        {ward.overallAttendance}% Attd
                      </span>
                    </div>

                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      {ward.name}
                    </p>

                    <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-mono truncate">
                      <MapPin className="w-3 h-3 text-aditya-gold shrink-0" />
                      <span className="truncate">Rm {ward.assignedRoom} • {ward.networkLocation.split('(')[0]}</span>
                    </div>

                    {isDiscrepancy && (
                      <span className="inline-block mt-1 text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40">
                        Discrepancy
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
