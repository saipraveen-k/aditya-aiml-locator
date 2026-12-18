'use client';

import React from 'react';
import { UserAccount, Student } from '@/types/institutional';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import { WorkspaceId } from './Header';
import {
  ShieldCheck,
  GraduationCap,
  Users,
  AlertCircle,
  MapPin,
  LogOut,
  ArrowLeftRight,
  MessageCircle,
  HeartPulse,
  Building,
  UserCheck,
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
  onSwitchWorkspace: (workspace: WorkspaceId) => void;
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
  const { students, staffList, proctors, dataQualityReport } = useInstitutionalData();
  const isAdmin = currentUser.role === 'ADMIN';

  const assignedWards = React.useMemo(() => {
    if (isAdmin || !currentUser.assignedWardRollNos) return [];
    const set = new Set(currentUser.assignedWardRollNos);
    return students.filter((s) => set.has(s.rollNo));
  }, [isAdmin, currentUser.assignedWardRollNos, students]);

  const wardMetrics = React.useMemo(() => {
    if (assignedWards.length === 0) return { good: 0, warning: 0, critical: 0, total: 0 };
    const good = assignedWards.filter((s) => s.overallAttendance >= 75).length;
    const warning = assignedWards.filter((s) => s.overallAttendance >= 60 && s.overallAttendance < 75).length;
    const critical = assignedWards.filter((s) => s.overallAttendance < 60).length;
    return { good, warning, critical, total: assignedWards.length };
  }, [assignedWards]);

  const deptMetrics = React.useMemo(() => {
    const total = students.length;
    const ivCount = students.filter((s) => s.semester === 'IV').length;
    const viCount = students.filter((s) => s.semester === 'VI').length;
    const good = students.filter((s) => s.overallAttendance >= 75).length;
    const warning = students.filter((s) => s.overallAttendance >= 60 && s.overallAttendance < 75).length;
    const critical = students.filter((s) => s.overallAttendance < 60).length;
    return { total, ivCount, viCount, good, warning, critical };
  }, [students]);

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 shadow-md p-4 sm:p-5 transition-colors">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0">
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.name}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border-2 border-aditya-gold shadow-sm"
            />
            <div
              className={`absolute -bottom-1 -right-1 p-1 rounded-full text-white shadow-xs ${
                isAdmin ? 'bg-[#004B87]' : 'bg-emerald-600'
              }`}
            >
              {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <GraduationCap className="w-3.5 h-3.5" />}
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full font-mono ${
                  isAdmin
                    ? 'bg-[#004B87]/10 text-[#004B87] dark:bg-blue-950/80 dark:text-blue-300 border border-[#004B87]/30'
                    : 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-500/30'
                }`}
              >
                {isAdmin ? 'HOD Admin Executive Console' : 'Faculty Proctor Mentorship Console'}
              </span>
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 font-bold">
                ID: {currentUser.empId || currentUser.id}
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
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono break-all">
                {currentUser.email}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch md:self-auto justify-end shrink-0">
          {onToggleRole && (
            <button
              type="button"
              onClick={onToggleRole}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-900 dark:hover:bg-aditya-navy-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all shadow-xs"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-aditya-gold" />
              <span>{isAdmin ? 'Switch to Proctor' : 'Switch to HOD'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider transition-all shadow-sm"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {isAdmin ? (
        <div className="mt-4 space-y-3.5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider font-mono">
                Departmental Institutional Intelligence Overview
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                2nd Year / IV Sem ({deptMetrics.ivCount}) & 3rd Year / VI Sem ({deptMetrics.viCount}) • {proctors.length} Proctors • {staffList.length} Staff • {dataQualityReport?.summary.errorsCount || 0} Data Conflict(s) Flagged
              </p>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={onOpenClassSnapshot}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-900 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-200 dark:border-slate-700"
              >
                <Users className="w-3.5 h-3.5 text-[#004B87] dark:text-aditya-gold" />
                <span>AIML Roster ({deptMetrics.total})</span>
              </button>

              <button
                type="button"
                onClick={() => onSwitchWorkspace('STAFF')}
                className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 text-xs font-bold flex items-center gap-1.5 border border-sky-200 dark:border-sky-800"
              >
                <UserCheck className="w-3.5 h-3.5 text-sky-600" />
                <span>Staff Locator ({staffList.length})</span>
              </button>

              <button
                type="button"
                onClick={onOpenStaffDirectory}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-900 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-200 dark:border-slate-700"
              >
                <GraduationCap className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>{proctors.length} Proctors</span>
              </button>

              <button
                type="button"
                onClick={onOpenDetentionModal}
                className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5 border border-rose-200 dark:border-rose-800/80"
              >
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>{deptMetrics.critical} Detentions</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800">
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
                IV: {deptMetrics.ivCount} • VI: {deptMetrics.viCount}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono block">
                Faculty & Staff
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg sm:text-xl font-black text-[#004B87] dark:text-aditya-gold font-mono">
                  {staffList.length}
                </span>
                <span className="text-[10px] text-slate-400">Members</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono block mt-0.5">
                {proctors.length} Active Proctors
              </span>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider font-mono block">
                Good Standing
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg sm:text-xl font-black text-emerald-700 dark:text-emerald-300 font-mono">
                  {deptMetrics.good}
                </span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400">≥75%</span>
              </div>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block mt-0.5">
                {deptMetrics.total ? ((deptMetrics.good / deptMetrics.total) * 100).toFixed(1) : '0.0'}% Compliance
              </span>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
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

            <div className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider font-mono block">
                Critical Detention
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg sm:text-xl font-black text-rose-700 dark:text-rose-300 font-mono">
                  {deptMetrics.critical}
                </span>
                <span className="text-[10px] text-rose-600 dark:text-rose-400">&lt;60%</span>
              </div>
              <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold block mt-0.5">
                Action Required
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3.5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider font-mono">
                  My Officially Assigned Wards ({assignedWards.length} Students)
                </h3>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Click any ward to inspect schedule, attendance & audited mentor outreach
              </p>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => onSwitchWorkspace('STAFF')}
                className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Staff Availability</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = assignedWards.find((s) => s.rollNo === selectedStudentRollNo) || assignedWards[0];
                  if (target) onOpenProctorCommModal(target);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Comms Hub</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchWorkspace('ICP')}
                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <HeartPulse className="w-3.5 h-3.5" />
                <span>ICP Desk ({openIcpTicketsCount})</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-500 uppercase font-mono block">Total Wards</span>
              <span className="text-lg font-black text-slate-900 dark:text-white font-mono">{wardMetrics.total}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase font-mono block">Good (≥75%)</span>
              <span className="text-lg font-black text-emerald-700 dark:text-emerald-300 font-mono">{wardMetrics.good}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase font-mono block">Shortage (&lt;75%)</span>
              <span className="text-lg font-black text-amber-700 dark:text-amber-300 font-mono">{wardMetrics.warning}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60">
              <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase font-mono block">Critical (&lt;60%)</span>
              <span className="text-lg font-black text-rose-700 dark:text-rose-300 font-mono">{wardMetrics.critical}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {assignedWards.map((ward) => {
              const isSelected = ward.rollNo === selectedStudentRollNo;
              return (
                <button
                  key={`${ward.semester}-${ward.rollNo}`}
                  type="button"
                  onClick={() => onSelectStudent(ward)}
                  className={`flex-shrink-0 w-60 p-2.5 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'bg-amber-50/80 dark:bg-aditya-navy-850 border-aditya-gold shadow-gold-sm ring-1 ring-aditya-gold'
                      : 'bg-slate-50 hover:bg-slate-100 dark:bg-aditya-navy-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <span className="text-[11px] font-mono font-black text-slate-900 dark:text-white truncate">
                      {ward.rollNo} • Sem {ward.semester}
                    </span>
                    <span className="text-[9px] font-bold px-1.5 rounded-full font-mono bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {ward.overallAttendance}%
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{ward.name}</p>
                  <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-1 font-mono truncate">
                    <MapPin className="w-3 h-3 text-aditya-gold shrink-0" />
                    <span>{ward.section} • Rm {ward.assignedRoom || 'TBA'}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
