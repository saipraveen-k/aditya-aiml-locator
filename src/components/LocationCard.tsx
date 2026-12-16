'use client';

import React, { useState, useEffect } from 'react';
import { Student, UserAccount, WeekdayKey } from '@/types/institutional';
import { CampusMapPreview } from './CampusMapPreview';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import {
  detectSemesterStudentPeriod,
  INSTITUTIONAL_PERIODS,
  StudentRunningPeriodResult,
} from '@/lib/timetable/engine';
import {
  formatWhatsAppUrl,
  formatSmsUrl,
  formatStudentEmailUrl,
  generateFacultyScheduleMessage,
  generateWardMentorshipMessage,
} from '@/lib/messaging';
import {
  MapPin,
  Clock,
  User,
  Copy,
  Check,
  Building,
  ShieldCheck,
  ExternalLink,
  Sparkles,
  ArrowRight,
  Radio,
  Timer,
  CalendarDays,
  GraduationCap,
  BookOpen,
  MessageCircle,
  MessageSquare,
  Phone,
  Mail,
  Cloud,
} from 'lucide-react';

interface LocationCardProps {
  student: Student;
  onOpenNotifyModal: () => void;
  onOpenTimetableModal: () => void;
  onOpenDossierModal: () => void;
  currentUser?: UserAccount;
  onOpenProctorCommModal?: (student: Student) => void;
  onToggleRole?: () => void;
  selectedDay?: WeekdayKey;
  onSelectDay?: (day: WeekdayKey) => void;
  selectedPeriodId?: string;
  onSelectPeriodId?: (periodId: string) => void;
  isLiveAutoMode?: boolean;
  onToggleLiveAuto?: () => void;
}

const DAYS: Array<{ key: WeekdayKey; label: string; full: string }> = [
  { key: 'Mon', label: 'Mon', full: 'Monday' },
  { key: 'Tue', label: 'Tue', full: 'Tuesday' },
  { key: 'Wed', label: 'Wed', full: 'Wednesday' },
  { key: 'Thu', label: 'Thu', full: 'Thursday' },
  { key: 'Fri', label: 'Fri', full: 'Friday' },
  { key: 'Sat', label: 'Sat', full: 'Saturday' },
];

export const LocationCard: React.FC<LocationCardProps> = ({
  student,
  onOpenNotifyModal,
  onOpenTimetableModal,
  onOpenDossierModal,
  currentUser,
  onOpenProctorCommModal,
  onToggleRole,
  selectedDay = 'Mon',
  onSelectDay,
  selectedPeriodId = 'S1',
  onSelectPeriodId,
  isLiveAutoMode = true,
  onToggleLiveAuto,
}) => {
  const { sections, staffList, requestAuthorizedContact } = useInstitutionalData();
  const [copiedRoll, setCopiedRoll] = useState(false);
  const [localDay, setLocalDay] = useState<WeekdayKey>(selectedDay);
  const [localPeriodId, setLocalPeriodId] = useState<string>(selectedPeriodId);
  const [localLiveAuto, setLocalLiveAuto] = useState<boolean>(isLiveAutoMode);
  const [facultyNotified, setFacultyNotified] = useState<{ whatsapp: boolean; sms: boolean }>({
    whatsapp: false,
    sms: false,
  });

  useEffect(() => {
    if (selectedDay) setLocalDay(selectedDay);
  }, [selectedDay]);

  useEffect(() => {
    if (selectedPeriodId) setLocalPeriodId(selectedPeriodId);
  }, [selectedPeriodId]);

  useEffect(() => {
    if (typeof isLiveAutoMode === 'boolean') setLocalLiveAuto(isLiveAutoMode);
  }, [isLiveAutoMode]);

  const periodData: StudentRunningPeriodResult = detectSemesterStudentPeriod(
    sections,
    student.semester,
    student.ttCode,
    student.classCode,
    student.assignedRoom,
    {
      simulatedDay: localLiveAuto ? undefined : localDay,
      simulatedSlotId: localLiveAuto ? undefined : localPeriodId,
    }
  );

  useEffect(() => {
    setFacultyNotified({ whatsapp: false, sms: false });
  }, [periodData.facultyInCharge, periodData.periodLabel, periodData.dayName]);

  const handleDayChange = (d: WeekdayKey) => {
    setLocalDay(d);
    setLocalLiveAuto(false);
    onSelectDay?.(d);
    if (onToggleLiveAuto && localLiveAuto) onToggleLiveAuto();
  };

  const handlePeriodChange = (pId: string) => {
    setLocalPeriodId(pId);
    setLocalLiveAuto(false);
    onSelectPeriodId?.(pId);
    if (onToggleLiveAuto && localLiveAuto) onToggleLiveAuto();
  };

  const handleResetLive = () => {
    setLocalLiveAuto(true);
    if (onToggleLiveAuto && !localLiveAuto) onToggleLiveAuto();
  };

  const handleCopyRoll = () => {
    navigator.clipboard.writeText(student.rollNo);
    setCopiedRoll(true);
    setTimeout(() => setCopiedRoll(false), 2000);
  };

  const matchedFaculty = staffList.find(
    (s) =>
      (periodData.facultyId && s.empId === periodData.facultyId) ||
      s.name.toLowerCase() === periodData.facultyInCharge.toLowerCase()
  );

  const handleStudentOutreach = async (channel: 'WHATSAPP' | 'SMS' | 'EMAIL') => {
    const contact = await requestAuthorizedContact('STUDENT', student.rollNo, channel);
    if (!contact) return;
    const msg = generateWardMentorshipMessage(
      student.name,
      student.rollNo,
      currentUser?.name || student.proctor.name,
      student.overallAttendance < 60
        ? 'ATTENDANCE_DETENTION'
        : student.discrepancy.hasDiscrepancy
        ? 'DISCREPANCY'
        : 'GENERAL_ADVISORY',
      {
        attendance: student.overallAttendance,
        room: student.assignedRoom,
        detectedLoc: student.discrepancy.detectedLocation,
      }
    );
    if (channel === 'WHATSAPP' && contact.phone) {
      window.open(formatWhatsAppUrl(contact.phone, msg), '_blank', 'noopener,noreferrer');
    } else if (channel === 'SMS' && contact.phone) {
      window.location.href = formatSmsUrl(contact.phone, msg);
    } else if (channel === 'EMAIL' && contact.email) {
      window.location.href = formatStudentEmailUrl(
        contact.email,
        `Official Proctorial Advisory - ${student.rollNo} (${student.name})`,
        msg
      );
    }
  };

  const handleFacultyOutreach = async (channel: 'WHATSAPP' | 'SMS') => {
    if (!matchedFaculty?.empId) return;
    const contact = await requestAuthorizedContact('STAFF', matchedFaculty.empId, channel);
    if (!contact?.mobile) return;
    const msg = generateFacultyScheduleMessage(
      periodData.facultyInCharge,
      periodData.periodLabel,
      periodData.timeRange,
      periodData.subjectName,
      periodData.subjectCode,
      periodData.roomNo,
      periodData.floor,
      student.section,
      student.classCode,
      periodData.building
    );
    setFacultyNotified((prev) => ({ ...prev, [channel.toLowerCase()]: true }));
    if (channel === 'WHATSAPP') {
      window.open(formatWhatsAppUrl(contact.mobile, msg), '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = formatSmsUrl(contact.mobile, msg);
    }
  };

  const isAbsentOrDiscrepancy = student.defaultStatus === 'ABSENT' || student.discrepancy.hasDiscrepancy;
  const isProctorUser = currentUser?.role === 'PROCTOR';
  const isAssignedWard = isProctorUser && currentUser?.assignedWardRollNos?.includes(student.rollNo);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-2xl p-5 sm:p-6 relative overflow-hidden transition-colors">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#004B87] via-aditya-gold to-[#004B87]" />

        {/* Student Profile Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <img
                src={student.avatarUrl}
                alt={student.name}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-aditya-gold/70 shadow-sm"
              />
              <span
                className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white dark:border-aditya-navy-900 ${
                  isAbsentOrDiscrepancy ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500 animate-pulse'
                }`}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-[#003B73] dark:text-white tracking-tight font-sans">
                  {student.name}
                </h2>
                <button
                  type="button"
                  onClick={handleCopyRoll}
                  className="flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-aditya-navy-950 text-slate-800 dark:text-aditya-gold-light border border-slate-300 dark:border-slate-700 hover:border-aditya-gold"
                >
                  <span>{student.rollNo}</span>
                  {copiedRoll ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3 text-slate-400" />}
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 mt-1 flex-wrap">
                <span className="font-extrabold text-[#004B87] dark:text-aditya-gold-light">
                  {student.year} (Sem {student.semester}) • {student.section}
                </span>
                {student.assignedRoom && (
                  <span className="px-2 py-0.5 rounded-md bg-aditya-gold/15 text-aditya-gold-dark dark:text-aditya-gold-light font-bold font-mono text-[11px] border border-aditya-gold/40">
                    {student.classCode ? `Class ${student.classCode} • ` : ''}Room {student.assignedRoom} ({student.building})
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 mt-1.5 flex-wrap">
                <span>
                  Academic Proctor: <strong className="text-[#003B73] dark:text-slate-200">{student.proctor.name}</strong>
                </span>
                {student.cloudProgramProctor && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30 text-[10px] font-bold">
                    <Cloud className="w-3 h-3" />
                    {student.cloudProgramProctor.program} Proctor: {student.cloudProgramProctor.name}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="self-stretch sm:self-auto flex items-center justify-between sm:flex-col sm:items-end p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 shrink-0">
            <span className="text-[10px] font-mono uppercase font-extrabold tracking-widest text-slate-500 sm:mb-1">
              Simulated Demo Status
            </span>
            {isAbsentOrDiscrepancy ? (
              <span className="text-xs font-black px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/50 text-amber-700 dark:text-amber-400 font-mono">
                DISCREPANCY
              </span>
            ) : (
              <span className="text-xs font-black px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/50 text-emerald-700 dark:text-emerald-400 font-mono">
                IN CLASS (SIM)
              </span>
            )}
          </div>
        </div>

        {/* Audited Communication Gateway */}
        <div className="pt-4">
          {isProctorUser && isAssignedWard ? (
            <div className="rounded-xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/30 dark:via-teal-950/20 dark:to-emerald-950/30 border border-emerald-300 dark:border-emerald-800/60 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-emerald-200 dark:border-emerald-800/40">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-black uppercase tracking-wider text-emerald-900 dark:text-emerald-300 font-mono">
                    Proctorial Communication Gateway (Assigned Ward)
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2 py-0.5 rounded bg-white dark:bg-aditya-navy-900 border border-emerald-300 dark:border-emerald-800 font-bold">
                    <Phone className="w-3 h-3 inline mr-1 text-emerald-600" />
                    {student.phone || 'Protected'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => handleStudentOutreach('WHATSAPP')}
                  className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Ward</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStudentOutreach('SMS')}
                  className="py-2 px-3 rounded-lg bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>SMS Ward</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStudentOutreach('EMAIL')}
                  className="py-2 px-3 rounded-lg bg-[#004B87] hover:bg-[#003B73] text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Ward</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProctorCommModal?.(student)}
                  className="py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-aditya-navy-950 font-black text-xs flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Mentorship Hub</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-slate-50 dark:bg-aditya-navy-950/80 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 font-mono">
                    {isProctorUser ? 'Non-Ward Student (Contact Masked)' : 'Proctorial Chain-of-Command (HOD Oversight)'}
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Assigned Academic Proctor: <strong>{student.proctor.name}</strong>
                  </p>
                </div>
                {onToggleRole && (
                  <button
                    type="button"
                    onClick={onToggleRole}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px]"
                  >
                    Switch Role View
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {!isProctorUser && (
                  <button
                    type="button"
                    onClick={() => onOpenProctorCommModal?.(student)}
                    className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Open Audited Comms Hub</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenNotifyModal}
                  className="py-2 px-3 rounded-lg bg-[#004B87] hover:bg-[#003B73] text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <User className="w-4 h-4" />
                  <span>Notify Proctor ({student.proctor.name})</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Running Period HUD */}
        <div className="pt-4 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 flex-wrap">
              <Radio className="w-3.5 h-3.5 text-aditya-gold animate-pulse" />
              <span className="text-xs font-black uppercase tracking-wider text-[#004B87] dark:text-aditya-gold font-mono">
                {localLiveAuto ? 'Active Period (IST)' : 'Simulated Period'}
              </span>
              <span className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5 text-aditya-gold" />
                {periodData.dayName}
              </span>
              <span className="text-xs font-mono font-black text-[#003B73] dark:text-aditya-gold-light">
                {periodData.timeRange}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetLive}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold flex items-center gap-1.5 ${
                  localLiveAuto
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                }`}
              >
                <Timer className="w-3 h-3" />
                <span>{localLiveAuto ? 'Live IST Synced' : 'Sync Live IST'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenTimetableModal}
                className="px-3 py-1.5 rounded-lg bg-[#004B87] hover:bg-[#003B73] text-white font-bold text-[11px] uppercase flex items-center gap-1.5"
              >
                <span>Full Timetable</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Subject & Faculty Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="rounded-xl bg-white dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase font-black text-slate-500 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-aditya-gold" />
                    Scheduled Subject (Sem {student.semester})
                  </span>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[#004B87] dark:text-aditya-gold-light">
                    {periodData.subjectCode}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-[#003B73] dark:text-white">
                  {periodData.subjectName}
                </h3>
                <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-aditya-gold/15 border border-aditya-gold/30 text-aditya-gold-dark dark:text-aditya-gold-light font-bold text-xs">
                    <MapPin className="w-3.5 h-3.5 text-aditya-gold" />
                    Room {periodData.roomNo} {periodData.floor ? `• ${periodData.floor}` : ''}
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {periodData.building}
                  </span>
                </div>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 flex justify-between">
                <span>Section: {student.section}</span>
                <span>{student.classCode ? `Class ${student.classCode}` : 'Timetable Track'}</span>
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase font-black text-slate-500 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-aditya-gold" />
                    Faculty In-Charge
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-mono">
                    {periodData.isBreak ? 'BREAK' : periodData.isFree ? 'FREE' : 'SCHEDULED'}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <User className="w-4 h-4 text-aditya-gold shrink-0" />
                  <span>{periodData.facultyInCharge}</span>
                </h3>
                {matchedFaculty && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
                    Emp ID: {matchedFaculty.empId} • {matchedFaculty.hasContact ? matchedFaculty.mobile : 'No mobile listed'}
                  </p>
                )}

                {!periodData.isBreak && matchedFaculty?.hasContact && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleFacultyOutreach('WHATSAPP')}
                      className="py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{facultyNotified.whatsapp ? 'Sent' : 'WhatsApp'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFacultyOutreach('SMS')}
                      className="py-1.5 px-2 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{facultyNotified.sms ? 'Sent' : 'SMS'}</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] flex justify-between items-center">
                <span className="text-slate-500">Official 07-12-2026 Schedule</span>
                <button
                  type="button"
                  onClick={onOpenNotifyModal}
                  className="text-xs font-bold text-[#004B87] dark:text-aditya-gold hover:underline font-mono"
                >
                  Contact Proctor →
                </button>
              </div>
            </div>
          </div>

          {periodData.nextSlot && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono uppercase font-black px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 mr-2">
                  Next Period
                </span>
                <span className="font-bold">
                  {periodData.nextSlot.periodLabel} ({periodData.nextSlot.timeRange}): {periodData.nextSlot.subjectName}
                </span>
              </div>
              <div className="text-slate-500">
                Faculty: <strong className="text-slate-800 dark:text-aditya-gold">{periodData.nextSlot.facultyInCharge}</strong> • Room {periodData.nextSlot.roomNo}
              </div>
            </div>
          )}

          {/* Simulator Controls */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/70 border border-slate-200 dark:border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono font-black uppercase text-slate-500">
              <span>Day & Period Simulator (W.E.F 07-12-2026):</span>
              <span className="text-aditya-gold-dark dark:text-aditya-gold">Sem {student.semester}</span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {DAYS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => handleDayChange(d.key)}
                  className={`py-1.5 rounded-lg text-xs font-bold ${
                    localDay === d.key
                      ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950'
                      : 'bg-white dark:bg-aditya-navy-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {INSTITUTIONAL_PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePeriodChange(p.id)}
                  className={`py-1.5 rounded-lg text-[11px] font-mono font-bold ${
                    localPeriodId === p.id
                      ? 'bg-aditya-gold text-aditya-navy-950 font-black'
                      : 'bg-white dark:bg-aditya-navy-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {p.id}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Campus Map */}
        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
          <CampusMapPreview
            currentBuilding={periodData.building}
            roomNo={periodData.roomNo}
            floor={periodData.floor}
            isAbsentOrDiscrepancy={isAbsentOrDiscrepancy}
            detectedBuilding={student.discrepancy.detectedLocation}
            detectedRoom={student.discrepancy.detectedLocation}
          />
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-500 text-[11px]">
            <Sparkles className="w-3.5 h-3.5 text-aditya-gold" />
            <span>W.E.F: <strong>07-12-2026</strong> • Official AIML Institutional Workbooks</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenDossierModal}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-800 text-slate-800 dark:text-slate-200 font-bold border border-slate-300 dark:border-slate-700 text-xs"
            >
              Academic Dossier
            </button>
            <button
              type="button"
              onClick={onOpenNotifyModal}
              className="px-4 py-1.5 rounded-xl bg-[#004B87] hover:bg-[#003B73] text-white font-black text-xs flex items-center gap-1.5"
            >
              <span>Notify Proctor</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
