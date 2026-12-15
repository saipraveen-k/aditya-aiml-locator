import React, { useState, useEffect } from 'react';
import { Student, TimetableSlot, UserAccount } from '@/data/mockStudents';
import { CampusMapPreview } from './CampusMapPreview';
import { 
  detectStudentCurrentPeriod, 
  RunningPeriodResult, 
  OFFICIAL_PERIOD_TIMINGS 
} from '@/data/officialTimetables';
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
  Send,
  Lock,
  Mail,
  ShieldAlert
} from 'lucide-react';
import { 
  getFacultyMobile, 
  formatWhatsAppUrl, 
  formatSmsUrl, 
  generateFacultyScheduleMessage 
} from '@/data/officialStaffList';
import { 
  formatStudentWhatsAppUrl, 
  formatStudentSmsUrl, 
  formatStudentEmailUrl,
  generateWardMentorshipMessage,
  getStudentContact
} from '@/data/officialStudentContacts';

interface LocationCardProps {
  student: Student;
  currentSlot: TimetableSlot;
  currentPeriodLabel: string;
  onOpenNotifyModal: () => void;
  onOpenTimetableModal: () => void;
  onOpenDossierModal: () => void;
  currentUser?: UserAccount;
  onOpenProctorCommModal?: (student: Student) => void;
  onToggleRole?: () => void;
  selectedDay?: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  onSelectDay?: (day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat') => void;
  selectedPeriodId?: string;
  onSelectPeriodId?: (periodId: string) => void;
  isLiveAutoMode?: boolean;
  onToggleLiveAuto?: () => void;
}

const DAYS: Array<{ key: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'; label: string; full: string }> = [
  { key: 'Mon', label: 'Mon', full: 'Monday' },
  { key: 'Tue', label: 'Tue', full: 'Tuesday' },
  { key: 'Wed', label: 'Wed', full: 'Wednesday' },
  { key: 'Thu', label: 'Thu', full: 'Thursday' },
  { key: 'Fri', label: 'Fri', full: 'Friday' },
  { key: 'Sat', label: 'Sat', full: 'Saturday' },
];

export const LocationCard: React.FC<LocationCardProps> = ({
  student,
  currentSlot,
  currentPeriodLabel,
  onOpenNotifyModal,
  onOpenTimetableModal,
  onOpenDossierModal,
  currentUser,
  onOpenProctorCommModal,
  onToggleRole,
  selectedDay = 'Mon',
  onSelectDay,
  selectedPeriodId = 'P2',
  onSelectPeriodId,
  isLiveAutoMode = true,
  onToggleLiveAuto,
}) => {
  const [copiedRoll, setCopiedRoll] = useState(false);
  const [localDay, setLocalDay] = useState<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'>(selectedDay);
  const [localPeriodId, setLocalPeriodId] = useState<string>(selectedPeriodId);
  const [localLiveAuto, setLocalLiveAuto] = useState<boolean>(isLiveAutoMode);

  // Sync with props if provided
  useEffect(() => {
    if (selectedDay) setLocalDay(selectedDay);
  }, [selectedDay]);

  useEffect(() => {
    if (selectedPeriodId) setLocalPeriodId(selectedPeriodId);
  }, [selectedPeriodId]);

  useEffect(() => {
    if (typeof isLiveAutoMode === 'boolean') setLocalLiveAuto(isLiveAutoMode);
  }, [isLiveAutoMode]);

  const handleDayChange = (d: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat') => {
    setLocalDay(d);
    setLocalLiveAuto(false);
    if (onSelectDay) onSelectDay(d);
    if (onToggleLiveAuto && localLiveAuto) onToggleLiveAuto();
  };

  const handlePeriodChange = (pId: string) => {
    setLocalPeriodId(pId);
    setLocalLiveAuto(false);
    if (onSelectPeriodId) onSelectPeriodId(pId);
    if (onToggleLiveAuto && localLiveAuto) onToggleLiveAuto();
  };

  const handleResetLive = () => {
    setLocalLiveAuto(true);
    if (onToggleLiveAuto && !localLiveAuto) onToggleLiveAuto();
  };

  // Run the Official Timetable Detection Engine
  const periodData: RunningPeriodResult = detectStudentCurrentPeriod(
    student.section,
    student.assignedRoom,
    {
      simulatedDay: localLiveAuto ? undefined : localDay,
      simulatedPeriodId: localLiveAuto ? undefined : localPeriodId
    }
  );

  const isAbsentOrDiscrepancy = student.defaultStatus === 'ABSENT' || student.discrepancy.hasDiscrepancy;

  const handleCopyRoll = () => {
    navigator.clipboard.writeText(student.rollNo);
    setCopiedRoll(true);
    setTimeout(() => setCopiedRoll(false), 2000);
  };

  const [facultyNotified, setFacultyNotified] = useState<{ whatsapp: boolean; sms: boolean }>({ whatsapp: false, sms: false });

  useEffect(() => {
    setFacultyNotified({ whatsapp: false, sms: false });
  }, [periodData.facultyInCharge, periodData.periodLabel, periodData.dayName]);

  const facultyMobile = getFacultyMobile(periodData.facultyInCharge);
  const facultyScheduleMsg = generateFacultyScheduleMessage(
    periodData.facultyInCharge,
    periodData.periodLabel,
    periodData.timeRange,
    periodData.subjectName,
    periodData.subjectCode,
    periodData.roomNo,
    periodData.floor,
    student.section,
    student.classCode,
    'Bhaskara Bhavan - BB'
  );

  const handleNotifyFacultyWhatsApp = () => {
    setFacultyNotified(prev => ({ ...prev, whatsapp: true }));
    window.open(formatWhatsAppUrl(facultyMobile, facultyScheduleMsg), '_blank', 'noopener,noreferrer');
  };

  const handleNotifyFacultySms = () => {
    setFacultyNotified(prev => ({ ...prev, sms: true }));
    window.location.href = formatSmsUrl(facultyMobile, facultyScheduleMsg);
  };

  // Official Verified Student Contact & Mentorship Governance
  const verifiedContact = getStudentContact(student.rollNo);
  const activeStudentPhone = verifiedContact?.phone || student.phone;
  const activeStudentEmail = verifiedContact?.email || student.email;
  const isProctorUser = currentUser?.role === 'PROCTOR';
  const isAssignedMentor = isProctorUser && (
    currentUser?.assignedWardRollNos?.includes(student.rollNo) ||
    currentUser?.name === student.proctor.name
  );
  const isHodUser = currentUser?.role === 'ADMIN';

  return (
    <div className="space-y-4">
      {/* Primary Presence & Location Surface */}
      <div className="rounded-2xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-2xl p-5 sm:p-6 relative overflow-hidden transition-colors">
        
        {/* Subtle decorative golden accent on top border */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#004B87] via-aditya-gold to-[#004B87]" />

        {/* Student Profile Identity Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <img
                src={student.avatarUrl}
                alt={student.name}
                className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl object-cover border-2 border-aditya-gold/70 shadow-sm"
              />
              <span className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white dark:border-aditya-navy-900 ${
                isAbsentOrDiscrepancy ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500 animate-pulse'
              }`} />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-[#003B73] dark:text-white tracking-tight font-sans">
                  {student.name}
                </h2>
                <button
                  onClick={handleCopyRoll}
                  className="flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-aditya-navy-950 text-slate-800 dark:text-aditya-gold-light border border-slate-300 dark:border-slate-700 hover:border-aditya-gold transition-colors"
                  title="Copy Roll Number"
                >
                  <span>{student.rollNo}</span>
                  {copiedRoll ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3 text-slate-400" />}
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 mt-1 flex-wrap">
                <span className="font-extrabold text-[#004B87] dark:text-aditya-gold-light">
                  {student.year} • {student.section}
                </span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span className="px-2 py-0.5 rounded-md bg-aditya-gold/15 text-aditya-gold-dark dark:text-aditya-gold-light font-bold font-mono text-[11px] border border-aditya-gold/40 flex items-center gap-1">
                  <span>Class {student.classCode}</span>
                  <span>•</span>
                  <span>Room {student.assignedRoom}</span>
                  <span>•</span>
                  <span>Bhaskara Bhavan (BB)</span>
                </span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span className="text-slate-700 dark:text-slate-300 font-semibold truncate">
                  {student.branch}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400 mt-1.5 flex-wrap">
                <span>CGPA: <strong className="text-slate-900 dark:text-white font-mono font-bold text-sm">{student.cgpa}</strong></span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span>Proctor Mentor: <strong className="text-[#003B73] dark:text-slate-200 font-bold">{student.proctor.name}</strong></span>
              </div>
            </div>
          </div>

          {/* Real-time Presence Status Indicator */}
          <div className="self-stretch sm:self-auto flex items-center justify-between sm:flex-col sm:items-end p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 shrink-0">
            <span className="text-[10px] font-mono uppercase font-extrabold tracking-widest text-slate-500 dark:text-slate-400 sm:mb-1.5">
              Live Presence Status
            </span>

            {isAbsentOrDiscrepancy ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/50 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                <span className="text-xs font-black tracking-wider text-amber-700 dark:text-amber-400 uppercase font-mono">
                  DISCREPANCY
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/50 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-xs font-black tracking-wider text-emerald-700 dark:text-emerald-400 uppercase font-mono">
                  VERIFIED IN CLASS
                </span>
              </div>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* STUDENT COMMUNICATION & GOVERNANCE GATEWAY (PROCTOR EXCLUSIVE ACCESS)    */}
        {/* ========================================================================= */}
        <div className="pt-4">
          {isProctorUser ? (
            <div className="rounded-xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/30 dark:via-teal-950/20 dark:to-emerald-950/30 border border-emerald-300 dark:border-emerald-800/60 p-4 space-y-3 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-emerald-200 dark:border-emerald-800/40">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-emerald-900 dark:text-emerald-300 flex items-center gap-2 font-mono">
                      <span>Proctorial Communication Gateway</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-600 text-white font-bold font-sans">
                        Direct Access Enabled
                      </span>
                    </span>
                    <p className="text-[11px] text-emerald-800/80 dark:text-emerald-400 font-medium">
                      Authorized Faculty Mentor Channel • Direct Student Outreach
                    </p>
                  </div>
                </div>

                {/* Verified Student Contact Pill */}
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-aditya-navy-900 border border-emerald-300 dark:border-emerald-800 font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 shadow-xs">
                    <Phone className="w-3 h-3 text-emerald-600" />
                    +91 {activeStudentPhone}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-aditya-navy-900 border border-emerald-300 dark:border-emerald-800 font-bold text-emerald-800 dark:text-emerald-300 hidden sm:flex items-center gap-1.5 shadow-xs max-w-[220px] truncate" title={activeStudentEmail}>
                    <Mail className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span className="truncate">{activeStudentEmail}</span>
                  </span>
                </div>
              </div>

              {/* Action Buttons for Proctor */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const msg = generateWardMentorshipMessage(
                      student.name, 
                      student.rollNo, 
                      currentUser?.name || student.proctor.name, 
                      student.overallAttendance < 60 ? 'ATTENDANCE_DETENTION' : student.discrepancy.hasDiscrepancy ? 'DISCREPANCY' : 'GENERAL_ADVISORY', 
                      { attendance: student.overallAttendance, room: student.assignedRoom, detectedLoc: student.discrepancy.detectedLocation }
                    );
                    window.open(formatStudentWhatsAppUrl(activeStudentPhone, msg), '_blank');
                  }}
                  className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all"
                  title="Send official direct WhatsApp message to student"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Ward</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const msg = generateWardMentorshipMessage(
                      student.name, 
                      student.rollNo, 
                      currentUser?.name || student.proctor.name, 
                      student.overallAttendance < 60 ? 'ATTENDANCE_DETENTION' : student.discrepancy.hasDiscrepancy ? 'DISCREPANCY' : 'GENERAL_ADVISORY', 
                      { attendance: student.overallAttendance, room: student.assignedRoom, detectedLoc: student.discrepancy.detectedLocation }
                    );
                    window.location.href = formatStudentSmsUrl(activeStudentPhone, msg);
                  }}
                  className="py-2 px-3 rounded-lg bg-blue-900 hover:bg-blue-800 active:scale-95 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all"
                  title="Send official direct SMS message to student"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>SMS Ward</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const subj = `Official Proctorial Advisory - ${student.rollNo} (${student.name})`;
                    const msg = generateWardMentorshipMessage(student.name, student.rollNo, currentUser?.name || student.proctor.name, 'GENERAL_ADVISORY');
                    window.location.href = formatStudentEmailUrl(activeStudentEmail, subj, msg);
                  }}
                  className="py-2 px-3 rounded-lg bg-[#004B87] hover:bg-[#003B73] active:scale-95 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all"
                  title="Send official direct Email to student"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Ward</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenProctorCommModal && onOpenProctorCommModal(student)}
                  className="py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-aditya-navy-950 font-black text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all"
                  title="Open complete mentorship communication center"
                >
                  <Sparkles className="w-3.5 h-3.5 text-aditya-navy-950" />
                  <span>Mentorship Hub</span>
                </button>
              </div>
            </div>
          ) : (
            /* HOD Administrative View - Strict Institutional Governance with Active Proctor Channel Access */
            <div className="rounded-xl bg-slate-50 dark:bg-aditya-navy-950/80 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shadow-xs">
                    <ShieldCheck className="w-4 h-4 text-amber-600" />
                  </div>
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2 font-mono">
                      <span>Proctorial Mentorship Channel</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-bold font-sans">
                        HOD Oversight
                      </span>
                    </span>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Direct Student Communication is restricted to Faculty Proctor: <strong>{student.proctor.name}</strong>
                    </p>
                  </div>
                </div>

                {/* Verified Student Contact Pill in HOD View */}
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-aditya-navy-900 border border-slate-300 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 shadow-xs" title="Official Verified Student Mobile">
                    <Phone className="w-3 h-3 text-emerald-600" />
                    +91 {activeStudentPhone}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-aditya-navy-900 border border-slate-300 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200 hidden sm:flex items-center gap-1.5 shadow-xs max-w-[200px] truncate" title={activeStudentEmail}>
                    <Mail className="w-3 h-3 text-blue-600 shrink-0" />
                    <span className="truncate">{activeStudentEmail}</span>
                  </span>
                </div>
              </div>

              {/* Compliance Explanation Banner */}
              <div className="p-2.5 rounded-lg bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 text-[11px] text-blue-950 dark:text-blue-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 leading-relaxed">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Mentorship Chain-of-Command:</strong> Direct student messaging (SMS / WhatsApp / Email) is restricted to the assigned Faculty Proctor. HOD cannot message students directly; all official notices are dispatched under <strong>Faculty Proctor {student.proctor.name} ({student.proctor.cabin}, Bhaskara Bhavan)</strong>.
                  </span>
                </div>
                {onToggleRole && (
                  <button
                    type="button"
                    onClick={onToggleRole}
                    className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] transition-all shadow-xs"
                    title="Switch to Faculty Proctor Role to test direct dispatch"
                  >
                    ⇄ Switch to Proctor View
                  </button>
                )}
              </div>

              {/* Action Buttons for HOD: Instruct Proctor OR Launch Official Proctor-to-Ward Communication Hub */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenProctorCommModal && onOpenProctorCommModal(student)}
                  className="py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
                  title="Open Proctor ↔ Student Direct Communication Hub (Dispatches under Faculty Proctor Authority)"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-200" />
                  <span>Open Proctor ↔ Student Comms Hub</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenNotifyModal}
                  className="py-2.5 px-4 rounded-lg bg-[#004B87] hover:bg-[#003B73] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
                  title="Instruct Proctor to issue formal advisory to student"
                >
                  <User className="w-4 h-4" />
                  <span>Instruct Proctor ({student.proctor.name})</span>
                </button>
              </div>

              {/* Direct Channel Status Pills (Explains why HOD cannot directly text, and routes to Proctor Hub) */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <button
                  type="button"
                  onClick={() => onOpenProctorCommModal && onOpenProctorCommModal(student)}
                  className="py-1.5 px-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-bold flex items-center justify-center gap-1 hover:bg-emerald-100 transition-colors"
                  title={`Click to dispatch WhatsApp via Proctor ${student.proctor.name}`}
                >
                  <MessageCircle className="w-3 h-3 text-emerald-600" />
                  <span className="truncate">WhatsApp via Proctor</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProctorCommModal && onOpenProctorCommModal(student)}
                  className="py-1.5 px-2 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 font-bold flex items-center justify-center gap-1 hover:bg-blue-100 transition-colors"
                  title={`Click to dispatch SMS via Proctor ${student.proctor.name}`}
                >
                  <MessageSquare className="w-3 h-3 text-blue-600" />
                  <span className="truncate">SMS via Proctor</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProctorCommModal && onOpenProctorCommModal(student)}
                  className="py-1.5 px-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300 font-bold flex items-center justify-center gap-1 hover:bg-indigo-100 transition-colors"
                  title={`Click to dispatch Email via Proctor ${student.proctor.name}`}
                >
                  <Mail className="w-3 h-3 text-indigo-600" />
                  <span className="truncate">Email via Proctor</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* EXECUTIVE RUNNING PERIOD & FACULTY IN-CHARGE SPOTLIGHT HUD                */}
        {/* ========================================================================= */}
        <div className="pt-4 space-y-3.5">
          
          {/* HUD Top Control Bar: Live Clock & Full Timetable Trigger */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#004B87] dark:text-aditya-gold font-mono">
                <Radio className="w-3.5 h-3.5 text-aditya-gold animate-pulse" />
                {localLiveAuto ? 'Active Running Period (Live)' : 'HOD Simulation Mode'}
              </span>

              <span className="text-slate-300 dark:text-slate-700">•</span>

              <span className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5 text-aditya-gold" />
                {periodData.dayName}
              </span>

              <span className="text-slate-300 dark:text-slate-700">•</span>

              <span className="text-xs font-mono font-black text-[#003B73] dark:text-aditya-gold-light">
                {periodData.timeRange}
              </span>
            </div>

            {/* Live Auto Mode Toggle & Full Timetable Modal Trigger */}
            <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
              <button
                type="button"
                onClick={handleResetLive}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold transition-all flex items-center gap-1.5 ${
                  localLiveAuto
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-300 hover:text-[#004B87] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700'
                }`}
                title="Synchronize with Real Campus Clock"
              >
                <Timer className="w-3 h-3" />
                <span>{localLiveAuto ? '● Live Clock Synced' : 'Sync to Live Clock'}</span>
              </button>

              <button
                onClick={onOpenTimetableModal}
                className="px-3 py-1.5 rounded-lg bg-[#004B87] hover:bg-[#003B73] text-white font-bold text-[11px] uppercase tracking-wide flex items-center gap-1.5 shadow-sm transition-all"
                title="View Full 6-Day Timetable"
              >
                <span>Full Timetable</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Section 1: Running Period Hero Banner & Progress */}
          <div className="rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 p-4 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono uppercase font-black tracking-wider text-slate-500 dark:text-slate-400">
                    Active Time Slot
                  </span>
                  <span className="text-xs font-mono font-black px-2 py-0.5 rounded bg-aditya-gold/20 text-aditya-gold-dark dark:text-aditya-gold-light border border-aditya-gold/40">
                    {periodData.periodLabel}
                  </span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-aditya-gold" />
                    {periodData.isBreak ? 'Lunch / Dining Recess' : 'Official Academic Lecture'}
                  </span>
                </div>

                <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight font-sans">
                  {periodData.timeRange}
                </div>
              </div>

              {/* Session Progress Bar & Remaining Minutes */}
              <div className="w-full sm:w-64 pt-2 sm:pt-0">
                <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                  <span className="text-slate-600 dark:text-slate-400 font-semibold">Session Progress</span>
                  <span className="font-extrabold text-[#004B87] dark:text-aditya-gold">{periodData.minutesRemaining} mins remaining</span>
                </div>
                <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-aditya-gold via-amber-500 to-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${periodData.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Two Spacious Balanced Columns (Subject & Faculty In-Charge) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            
            {/* Box A: Active Subject & Classroom */}
            <div className="rounded-xl bg-white dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between transition-colors shadow-xs">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase font-black tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#004B87] dark:text-aditya-gold" />
                    Subject & Specialization
                  </span>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[#004B87] dark:text-aditya-gold-light border border-slate-200 dark:border-slate-700">
                    {periodData.subjectCode}
                  </span>
                </div>

                {/* Full Subject Name without any ellipsis or truncation */}
                <h3 className="text-base sm:text-lg font-black text-[#003B73] dark:text-white tracking-tight leading-snug break-words">
                  {periodData.subjectName}
                </h3>

                <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-aditya-gold/15 border border-aditya-gold/30 text-aditya-gold-dark dark:text-aditya-gold-light font-bold text-xs">
                    <MapPin className="w-3.5 h-3.5 text-aditya-gold shrink-0" />
                    <span>Room {periodData.roomNo}</span>
                    <span>•</span>
                    <span>{periodData.floor}</span>
                  </div>

                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {periodData.building}
                  </span>
                </div>
              </div>

              <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-600 dark:text-slate-400 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium">
                  <Building className="w-3.5 h-3.5 text-slate-400" />
                  <span>Bhaskara Bhavan - BB</span>
                </span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                  Class {student.classCode}
                </span>
              </div>
            </div>

            {/* Box B: Faculty In-Charge */}
            <div className="rounded-xl bg-white dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between transition-colors shadow-xs">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase font-black tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-[#004B87] dark:text-aditya-gold" />
                    Faculty In-Charge
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 font-mono">
                    Teaching Now
                  </span>
                </div>

                {/* Full Faculty Name without any ellipsis or truncation */}
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight leading-snug break-words flex items-center gap-2">
                  <User className="w-4 h-4 text-aditya-gold shrink-0" />
                  <span>{periodData.facultyInCharge}</span>
                </h3>

                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 mt-1 font-semibold flex-wrap">
                  <span className="flex items-center gap-1 font-mono font-bold text-[#004B87] dark:text-aditya-gold">
                    <Phone className="w-3 h-3" />
                    +91 {facultyMobile}
                  </span>
                  <span>•</span>
                  <span>Cabin: <strong className="text-slate-900 dark:text-slate-200 font-bold">{periodData.facultyCabin}</strong></span>
                </div>

                {/* Faculty Timetable Notification Quick Action Buttons */}
                {!periodData.isBreak && periodData.facultyInCharge !== 'Department of AIML' && (
                  <div className="mt-3 p-2.5 rounded-lg bg-blue-50/70 dark:bg-slate-900/60 border border-blue-100 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-1.5 text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                      <span>Notify Class Venue (Room {periodData.roomNo}):</span>
                      {facultyNotified.whatsapp || facultyNotified.sms ? (
                        <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <Check className="w-3 h-3" /> Dispatched
                        </span>
                      ) : null}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleNotifyFacultyWhatsApp}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs ${
                          facultyNotified.whatsapp
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                        title="Send Official Schedule & Classroom via WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{facultyNotified.whatsapp ? 'WhatsApp Sent' : 'WhatsApp'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleNotifyFacultySms}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs ${
                          facultyNotified.sms
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300'
                            : 'bg-blue-900 hover:bg-blue-800 text-white'
                        }`}
                        title="Send Official Schedule & Classroom via SMS"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{facultyNotified.sms ? 'SMS Dispatched' : 'SMS'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-600 dark:text-slate-400 flex items-center justify-between">
                <span>Aditya AIML Faculty Roster</span>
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

          {/* Section 3: Next Upcoming Period Radar */}
          {periodData.nextSlot && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs flex flex-col md:flex-row md:items-center justify-between gap-2.5 transition-colors">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-[10px] font-mono uppercase font-black px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[#004B87] dark:text-slate-200 shrink-0">
                  Next Period Up
                </span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {periodData.nextSlot.periodLabel} ({periodData.nextSlot.timeRange}):
                </span>
                <strong className="text-[#003B73] dark:text-white text-sm">
                  {periodData.nextSlot.subjectName}
                </strong>
              </div>

              <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400 text-xs shrink-0 flex-wrap">
                <span>Faculty: <strong className="text-slate-900 dark:text-aditya-gold font-bold">{periodData.nextSlot.facultyInCharge}</strong></span>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <span className="font-semibold">{periodData.nextSlot.roomNo} ({periodData.nextSlot.building || periodData.building})</span>
              </div>
            </div>
          )}

          {/* Section 4: HOD Interactive Timetable Simulator (Full Width, Never Wraps Oddly) */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/70 border border-slate-200 dark:border-slate-800/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-mono font-black tracking-wider text-slate-500 dark:text-slate-400">
                HOD Timetable Simulator — Select Any Day or Period:
              </span>
              <span className="text-[10px] font-mono text-aditya-gold-dark dark:text-aditya-gold font-bold">
                Live Preview
              </span>
            </div>

            {/* Day Selector Row - 6 Equal Columns */}
            <div className="grid grid-cols-6 gap-1.5">
              {DAYS.map((d) => {
                const isDaySelected = localDay === d.key;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => handleDayChange(d.key)}
                    className={`py-1.5 px-1 rounded-lg text-xs font-bold transition-all text-center ${
                      isDaySelected
                        ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 shadow-sm font-black'
                        : 'bg-white dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>

            {/* Period Selector Row - 8 Equal Columns */}
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {OFFICIAL_PERIOD_TIMINGS.map((p) => {
                const isSlotSelected = localPeriodId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePeriodChange(p.id)}
                    className={`py-1.5 px-1 rounded-lg text-[11px] font-mono font-bold transition-all text-center ${
                      isSlotSelected
                        ? 'bg-aditya-gold text-aditya-navy-950 shadow-gold-sm font-black'
                        : 'bg-white dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-800'
                    }`}
                    title={`${p.label} (${p.timeRange})`}
                  >
                    {p.id}
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        {/* Interactive Campus Spatial Mini-Map */}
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

        {/* Action Buttons Bar */}
        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-[11px]">
            <Sparkles className="w-3.5 h-3.5 text-aditya-gold" />
            <span>Time Table W.E.F: <strong>12-08-2026</strong> • Official AIML Dept Records</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenDossierModal}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-800 dark:hover:bg-aditya-navy-750 text-slate-800 dark:text-slate-200 font-bold border border-slate-300 dark:border-slate-700 text-xs transition-colors"
            >
              Academic Dossier
            </button>
            <button
              onClick={onOpenNotifyModal}
              className="px-4 py-1.5 rounded-xl bg-[#004B87] hover:bg-[#003B73] text-white font-black text-xs shadow-sm transition-all flex items-center gap-1.5 uppercase tracking-wide"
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
