'use client';

import React, { useState } from 'react';
import {
  X,
  User,
  Building2,
  Clock,
  BookOpen,
  Calendar,
  MapPin,
  Phone,
  MessageCircle,
  MessageSquare,
  ShieldCheck,
  AlertTriangle,
  Radio,
  Briefcase,
  Layers,
  Lock,
  Eye,
} from 'lucide-react';
import { StaffAvailability, WeekdayKey } from '@/types/institutional';
import { DAYS_LIST, INSTITUTIONAL_PERIODS } from '@/lib/timetable/engine';
import { STATUS_META } from '@/lib/availability/staffAvailability';
import { CampusMapPreview } from '@/components/CampusMapPreview';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import { formatSmsUrl, formatWhatsAppUrl } from '@/lib/messaging';

interface StaffProfileModalProps {
  availability: StaffAvailability | null;
  onClose: () => void;
}

export const StaffProfileModal: React.FC<StaffProfileModalProps> = ({ availability, onClose }) => {
  const { requestAuthorizedContact, currentUser } = useInstitutionalData();
  const [viewMode, setViewMode] = useState<'WEEK' | 'DAY'>('WEEK');
  const [selectedDay, setSelectedDay] = useState<WeekdayKey>(availability?.day || 'Mon');
  const [revealedMobile, setRevealedMobile] = useState<string | null>(null);
  const [isFetchingContact, setIsFetchingContact] = useState(false);

  if (!availability) return null;

  const { staff, status, currentAssignments, nextAssignment, nextSlotLabel, primaryAssignment } = availability;
  const meta = STATUS_META[status];
  const isInClass = status === 'IN_CLASS' && primaryAssignment;

  const handleRevealOrContact = async (channel: 'VIEW' | 'WHATSAPP' | 'SMS') => {
    setIsFetchingContact(true);
    const res = await requestAuthorizedContact('STAFF', staff.empId, channel);
    setIsFetchingContact(false);
    if (!res?.mobile) return;
    setRevealedMobile(res.mobile);
    const msg = `Respected ${staff.name}, greetings from the Department of AIML (${currentUser?.name || 'Portal'}), Aditya University.`;
    if (channel === 'WHATSAPP') {
      window.open(formatWhatsAppUrl(res.mobile, msg), '_blank', 'noopener,noreferrer');
    } else if (channel === 'SMS') {
      window.location.href = formatSmsUrl(res.mobile, msg);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-6xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1 w-full bg-gradient-to-r from-[#004B87] via-aditya-gold to-[#004B87]" />

        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-aditya-navy-900/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#004B87] text-white font-black text-lg flex items-center justify-center shrink-0 border-2 border-aditya-gold/70 shadow-sm">
              {staff.name.replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.|Ms\.)\s*/i, '').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black text-[#003B73] dark:text-white truncate">
                  {staff.name}
                </h2>
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-aditya-gold-light">
                  {staff.isSyntheticId ? 'ID Unassigned in Source' : `Emp ID: ${staff.empId}`}
                </span>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}>
                  {meta.label}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {staff.designation} • {staff.department}
                {staff.duties ? ` • ${staff.duties}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="self-end sm:self-auto p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close Staff Profile"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Top Grid: Status + Location Intelligence + Contact + Workload */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 7 cols: Current Period & Campus Location Intelligence */}
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-xl bg-slate-50 dark:bg-aditya-navy-950/70 border border-slate-200 dark:border-slate-800 p-4">
                <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-aditya-gold" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 font-mono">
                      Period-Wise Tracking • {availability.dayName} • {availability.periodLabel} ({availability.timeRange})
                    </span>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${meta.badgeClass}`}>
                    {availability.isLiveRealTime ? 'LIVE IST' : 'SIMULATED / CURRENT SLOT'}
                  </span>
                </div>

                {status === 'IN_CLASS' && currentAssignments.length > 0 ? (
                  <div className="space-y-2.5">
                    {currentAssignments.map((asgn, idx) => (
                      <div
                        key={`${asgn.rawText}-${idx}`}
                        className="p-3 rounded-xl bg-white dark:bg-aditya-navy-900 border border-emerald-300 dark:border-emerald-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-black text-[#003B73] dark:text-white">
                              {asgn.subjectName} ({asgn.subjectCode})
                            </span>
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                              {asgn.type.replace('_', ' ')}
                            </span>
                            {asgn.isMultiPeriod && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                                {asgn.blockSpan}-Period Block
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                            {asgn.semester ? `Sem ${asgn.semester}` : 'Scheduled'} • {asgn.section || 'Section Unspecified'} • Source: {asgn.rawText}
                          </p>
                        </div>
                        <div className="text-left sm:text-right shrink-0">
                          <span className="text-xs font-bold text-aditya-gold-dark dark:text-aditya-gold block">
                            {asgn.room ? `Room ${asgn.room}` : 'Room Unspecified'}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {asgn.building || 'Campus Block'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                      {status === 'SCHEDULE_UNKNOWN' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                      ) : (
                        <Clock className="w-4 h-4 text-sky-500" />
                      )}
                      <span>{meta.label}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{availability.statusReason}</p>
                    <div className="mt-2.5 flex items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-aditya-navy-950 px-2.5 py-1.5 rounded-lg">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        Physical Location: <strong className="text-slate-800 dark:text-slate-200">{availability.locationDisplay}</strong> (No live Wi-Fi/RTLS sensor connected)
                      </span>
                    </div>
                  </div>
                )}

                {/* Next Class & Free Periods Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3">
                  <div className="p-3 rounded-xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] font-mono font-bold uppercase text-slate-500 block">
                      Next Scheduled Class Today
                    </span>
                    {nextAssignment ? (
                      <div className="mt-1">
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">
                          {nextAssignment.subjectName} ({nextAssignment.subjectCode})
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                          {nextSlotLabel} • {nextAssignment.room ? `Room ${nextAssignment.room}` : nextAssignment.section}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">
                        {staff.hasVerifiedTimetable ? 'No more classes scheduled today' : 'Schedule Unknown'}
                      </span>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] font-mono font-bold uppercase text-slate-500 block">
                      Free-Hour & Workload Summary
                    </span>
                    <div className="text-xs text-slate-800 dark:text-slate-200 mt-1 space-y-0.5">
                      <div>
                        Remaining Free Today:{' '}
                        <strong className="font-mono">
                          {staff.hasVerifiedTimetable ? availability.remainingFreePeriodsToday : 'Unknown'}
                        </strong>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Weekly Teaching: {staff.weeklyStats.teachingPeriods}p • Lab Support: {staff.weeklyStats.labSupportPeriods}p • Prog: {staff.weeklyStats.programmerPeriods}p
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Campus Spatial Map Integration */}
              <CampusMapPreview
                currentBuilding={isInClass ? primaryAssignment.building || 'Bhaskara Bhavan' : 'Unknown'}
                roomNo={isInClass ? primaryAssignment.room || 'Scheduled' : 'LOCATION UNKNOWN'}
                floor={isInClass ? primaryAssignment.floor || '' : ''}
                isAbsentOrDiscrepancy={false}
                isScheduledAssignmentOnly={true}
                isLocationUnknown={!isInClass}
              />
            </div>

            {/* Right 5 cols: Profile Details, Subjects, Sections, Authorized Contacts */}
            <div className="lg:col-span-5 space-y-4">
              {/* Authorized Contact Card */}
              <div className="rounded-xl bg-white dark:bg-aditya-navy-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 font-mono flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-aditya-gold" />
                    Authorized Contact & Outreach
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Audited Access
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase font-mono text-slate-500 block">Mobile Number</span>
                    <span className="text-sm font-mono font-bold text-slate-900 dark:text-white">
                      {staff.hasContact ? revealedMobile || staff.mobile : 'Not recorded in workbook'}
                    </span>
                  </div>
                  {staff.hasContact && !revealedMobile && (
                    <button
                      type="button"
                      disabled={isFetchingContact}
                      onClick={() => handleRevealOrContact('VIEW')}
                      className="px-2.5 py-1.5 rounded-lg bg-[#004B87] text-white text-xs font-bold flex items-center gap-1 hover:bg-[#003B73] transition-colors disabled:opacity-50"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{isFetchingContact ? 'Verifying...' : 'Reveal'}</span>
                    </button>
                  )}
                </div>

                {staff.hasContact && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleRevealOrContact('WHATSAPP')}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRevealOrContact('SMS')}
                      className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>SMS Dispatch</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Teaching Scope */}
              <div className="rounded-xl bg-white dark:bg-aditya-navy-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 font-mono flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-aditya-gold" />
                  Teaching Scope & Responsibilities
                </h4>

                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Assigned Semesters</span>
                  <div className="flex flex-wrap gap-1.5">
                    {staff.assignedSemesters.length > 0 ? (
                      staff.assignedSemesters.map((sem) => (
                        <span
                          key={sem}
                          className="px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-xs font-bold font-mono"
                        >
                          Sem {sem}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">None mapped in timetable</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Teaching Subjects</span>
                  <div className="flex flex-wrap gap-1.5">
                    {staff.teachingSubjects.length > 0 ? (
                      staff.teachingSubjects.map((sub) => (
                        <span
                          key={sub}
                          className="px-2 py-0.5 rounded-md bg-aditya-gold/15 text-aditya-gold-dark dark:text-aditya-gold-light border border-aditya-gold/30 text-xs font-bold font-mono"
                        >
                          {sub}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">No subjects recorded</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Assigned Sections & Classrooms</span>
                  <div className="flex flex-wrap gap-1.5">
                    {staff.assignedSections.map((sec) => (
                      <span
                        key={sec}
                        className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-mono"
                      >
                        {sec}
                      </span>
                    ))}
                    {staff.assignedClassrooms.map((rm) => (
                      <span
                        key={rm}
                        className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-mono"
                      >
                        Room {rm}
                      </span>
                    ))}
                  </div>
                </div>

                {staff.programmerResponsibilities.length > 0 && (
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                      Programmer / Lab Responsibilities
                    </span>
                    <ul className="text-xs text-slate-700 dark:text-slate-300 list-disc pl-4 space-y-0.5">
                      {staff.programmerResponsibilities.slice(0, 6).map((pr, idx) => (
                        <li key={idx}>{pr}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                  <div>Workload (Workbook): <strong>{staff.reportedLoad || 'N/A'}</strong></div>
                  <div className="truncate">Sources: {staff.sources.join(', ')}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Weekly Timetable Section (Monday - Saturday) */}
          <div className="rounded-2xl bg-slate-50 dark:bg-aditya-navy-950/60 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-black text-[#003B73] dark:text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-aditya-gold" />
                  <span>Monday – Saturday Institutional Timetable</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {staff.hasVerifiedTimetable
                    ? `Verified schedule (${staff.timetableSource}) • 07-12-2026 timings`
                    : 'No individual timetable found for this staff member in AIML_INDIVIDUALS.xlsx'}
                </p>
              </div>

              <div className="flex items-center gap-1.5 bg-white dark:bg-aditya-navy-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700 self-start">
                <button
                  type="button"
                  onClick={() => setViewMode('WEEK')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    viewMode === 'WEEK'
                      ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Week View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('DAY')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    viewMode === 'DAY'
                      ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Day View
                </button>
              </div>
            </div>

            {!staff.hasVerifiedTimetable ? (
              <div className="p-6 text-center rounded-xl bg-white dark:bg-aditya-navy-900 border border-dashed border-slate-300 dark:border-slate-700">
                <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Schedule Unknown</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  This staff member has no timetable grid in AIML_INDIVIDUALS.xlsx. Free hours are not inferred.
                </p>
              </div>
            ) : viewMode === 'WEEK' ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-200/70 dark:bg-aditya-navy-900">
                      <th className="p-2.5 text-left font-mono font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800">
                        Day
                      </th>
                      {INSTITUTIONAL_PERIODS.map((p) => (
                        <th
                          key={p.id}
                          className={`p-2 text-center font-mono border border-slate-200 dark:border-slate-800 ${
                            availability.slotId === p.id ? 'bg-aditya-gold/20 text-aditya-gold-dark dark:text-aditya-gold' : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="font-bold">{p.label}</div>
                          <div className="text-[10px] opacity-75">{p.start}-{p.end}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DAYS_LIST.map((d) => (
                      <tr key={d.key} className="bg-white dark:bg-aditya-navy-950/80">
                        <td
                          className={`p-2.5 font-bold border border-slate-200 dark:border-slate-800 ${
                            availability.day === d.key ? 'bg-aditya-gold/15 text-[#004B87] dark:text-aditya-gold' : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {d.key}
                        </td>
                        {INSTITUTIONAL_PERIODS.map((p) => {
                          const entries = staff.weeklySchedule?.[d.key]?.[p.id] || [];
                          const isBreak = entries.some((e) => e.type === 'BREAK') || (p.id === 'S4' && entries.length === 0);
                          const workEntries = entries.filter((e) => e.type !== 'BREAK');
                          const isCurrentCell = availability.day === d.key && availability.slotId === p.id;

                          return (
                            <td
                              key={p.id}
                              className={`p-2 border border-slate-200 dark:border-slate-800 align-top ${
                                isCurrentCell ? 'ring-2 ring-inset ring-aditya-gold bg-aditya-gold/5' : ''
                              }`}
                            >
                              {workEntries.length > 0 ? (
                                <div className="space-y-1">
                                  {workEntries.map((e, i) => (
                                    <div
                                      key={i}
                                      className={`p-1.5 rounded-lg text-[11px] ${
                                        e.type === 'LAB_SUPPORT'
                                          ? 'bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200'
                                          : e.type === 'PROGRAMMER_LAB'
                                          ? 'bg-indigo-500/15 border border-indigo-500/30 text-indigo-900 dark:text-indigo-200'
                                          : 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                                      }`}
                                    >
                                      <div className="font-bold">{e.subjectCode}</div>
                                      <div className="text-[10px] opacity-85 truncate max-w-[110px]">
                                        {e.semester ? `${e.semester} ` : ''}{e.section}
                                      </div>
                                      {e.room && <div className="text-[10px] font-mono">Rm {e.room}</div>}
                                    </div>
                                  ))}
                                </div>
                              ) : isBreak ? (
                                <span className="inline-block px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] font-mono font-bold">
                                  LUNCH
                                </span>
                              ) : (
                                <span className="inline-block px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-700 dark:text-sky-400 text-[10px] font-mono">
                                  FREE HOUR
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Day-wise View */
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {DAYS_LIST.map((d) => (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => setSelectedDay(d.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                        selectedDay === d.key
                          ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950'
                          : 'bg-white dark:bg-aditya-navy-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {d.full}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {INSTITUTIONAL_PERIODS.map((p) => {
                    const entries = staff.weeklySchedule?.[selectedDay]?.[p.id] || [];
                    const workEntries = entries.filter((e) => e.type !== 'BREAK');
                    const isBreak = entries.some((e) => e.type === 'BREAK') || (p.id === 'S4' && entries.length === 0);

                    return (
                      <div
                        key={p.id}
                        className="p-3.5 rounded-xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="font-bold text-slate-800 dark:text-slate-200">{p.label}</span>
                          <span className="text-slate-500">{p.timeRange}</span>
                        </div>
                        {workEntries.length > 0 ? (
                          workEntries.map((e, idx) => (
                            <div key={idx} className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                                {e.subjectName} ({e.subjectCode})
                              </div>
                              <div className="text-[11px] text-slate-600 dark:text-slate-400">
                                {e.semester ? `Sem ${e.semester} • ` : ''}{e.section} • {e.type.replace('_', ' ')}
                              </div>
                              {e.room && (
                                <div className="text-[11px] font-mono text-aditya-gold-dark dark:text-aditya-gold mt-0.5">
                                  Room {e.room} ({e.building})
                                </div>
                              )}
                            </div>
                          ))
                        ) : isBreak ? (
                          <div className="text-xs font-bold text-amber-600 dark:text-amber-400">Lunch Break</div>
                        ) : (
                          <div className="text-xs font-semibold text-sky-600 dark:text-sky-400">Free Hour</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
