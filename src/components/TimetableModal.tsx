'use client';

import React, { useState } from 'react';
import { Student, WeekdayKey } from '@/types/institutional';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import {
  DAYS_LIST,
  detectSemesterStudentPeriod,
  INSTITUTIONAL_PERIODS,
} from '@/lib/timetable/engine';
import { formatSmsUrl, formatWhatsAppUrl, generateFacultyScheduleMessage } from '@/lib/messaging';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  User,
  Sparkles,
  CheckCircle2,
  MessageCircle,
  MessageSquare,
} from 'lucide-react';

interface TimetableModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student;
  activePeriodId: string;
  initialDay?: WeekdayKey;
}

export const TimetableModal: React.FC<TimetableModalProps> = ({
  isOpen,
  onClose,
  student,
  initialDay = 'Mon',
}) => {
  const { sections, staffList, requestAuthorizedContact } = useInstitutionalData();
  const [activeDay, setActiveDay] = useState<WeekdayKey>(initialDay);

  if (!isOpen) return null;

  const sectionObj = sections.find(
    (s) => s.semester === student.semester && (s.ttCode === student.ttCode || s.sectionKey === `${student.semester}-${student.ttCode}`)
  );

  const liveInfo = detectSemesterStudentPeriod(
    sections,
    student.semester,
    student.ttCode,
    student.classCode,
    student.assignedRoom
  );

  const handleFacultyDispatch = async (
    facultyName: string,
    periodLabel: string,
    timeRange: string,
    subjectName: string,
    subjectCode: string,
    roomNo: string,
    floor: string,
    building: string,
    channel: 'WHATSAPP' | 'SMS'
  ) => {
    const match = staffList.find((s) => s.name.toLowerCase() === facultyName.toLowerCase());
    if (!match?.empId) return;
    const contact = await requestAuthorizedContact('STAFF', match.empId, channel);
    if (!contact?.mobile) return;
    const msg = generateFacultyScheduleMessage(
      facultyName,
      periodLabel,
      timeRange,
      subjectName,
      subjectCode,
      roomNo,
      floor,
      student.section,
      student.classCode,
      building
    );
    if (channel === 'WHATSAPP') {
      window.open(formatWhatsAppUrl(contact.mobile, msg), '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = formatSmsUrl(contact.mobile, msg);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-5xl bg-white dark:bg-aditya-navy-850 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] transition-colors">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#004B87] via-aditya-gold to-[#004B87]" />

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-aditya-navy-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-aditya-gold/20 border border-aditya-gold/40 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-aditya-gold" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black text-[#003B73] dark:text-white">
                  Official Timetable • Sem {student.semester} • {student.section}
                </h3>
                {student.assignedRoom && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-aditya-gold/20 text-aditya-gold-dark dark:text-aditya-gold-light border border-aditya-gold/40 font-bold">
                    {student.classCode ? `Class ${student.classCode} • ` : ''}Room {student.assignedRoom} ({student.building})
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Student: <strong className="text-slate-900 dark:text-slate-200">{student.name}</strong> ({student.rollNo}) • {student.branch}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <span className="text-[10px] font-mono px-2.5 py-1 rounded bg-slate-200 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300 font-bold border border-slate-300 dark:border-slate-700">
              A.Y: {student.academicYear} (Sem {student.semester})
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Day Selector */}
        <div className="px-5 sm:px-6 py-2.5 bg-slate-100 dark:bg-aditya-navy-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 shrink-0">
            {DAYS_LIST.map((d) => {
              const isSelected = activeDay === d.key;
              const isToday = liveInfo.dayKey === d.key;
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setActiveDay(d.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 shadow-sm font-black'
                      : 'bg-white dark:bg-aditya-navy-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700/60'
                  }`}
                >
                  <span>{d.full}</span>
                  {isToday && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-amber-400' : 'bg-emerald-500 animate-pulse'}`} />}
                </button>
              );
            })}
          </div>
          <div className="hidden md:flex items-center gap-1 text-[11px] font-mono text-[#004B87] dark:text-aditya-gold font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>W.E.F 07-12-2026</span>
          </div>
        </div>

        {/* Grid */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-3">
          {!sectionObj ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Timetable data is not assigned for {student.section} (Semester {student.semester}).
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {INSTITUTIONAL_PERIODS.map((period) => {
                const slot = sectionObj.days?.[activeDay]?.[period.id];
                const slotResolved = detectSemesterStudentPeriod(
                  sections,
                  student.semester,
                  student.ttCode,
                  student.classCode,
                  student.assignedRoom,
                  { simulatedDay: activeDay, simulatedSlotId: period.id }
                );
                const isCurrent = liveInfo.dayKey === activeDay && liveInfo.slotId === period.id;

                return (
                  <div
                    key={period.id}
                    className={`rounded-xl p-4 border transition-all flex flex-col justify-between relative overflow-hidden ${
                      isCurrent
                        ? 'bg-slate-50 dark:bg-aditya-navy-900 border-aditya-gold shadow-md ring-2 ring-aditya-gold/70'
                        : slot?.isBreak
                        ? 'bg-amber-500/5 dark:bg-aditya-navy-950/60 border-amber-500/30'
                        : 'bg-white dark:bg-aditya-navy-900/60 border-slate-200 dark:border-slate-700/70 shadow-xs'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-full ${
                            isCurrent
                              ? 'bg-aditya-gold text-aditya-navy-950'
                              : slot?.isBreak
                              ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {period.label}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Active
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1 mb-1.5">
                        <Clock className="w-3 h-3 text-aditya-gold" />
                        <span>{period.timeRange}</span>
                      </div>

                      <h4 className="text-sm font-black text-[#003B73] dark:text-white leading-snug">
                        {slotResolved.subjectName}
                      </h4>
                      <span className="text-[11px] font-mono font-bold text-aditya-gold-dark dark:text-aditya-gold-light block mt-0.5">
                        {slotResolved.subjectCode}
                      </span>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3 h-3 text-aditya-gold shrink-0" />
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {slotResolved.facultyInCharge}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>Room {slotResolved.roomNo}</span>
                      </div>

                      {!slotResolved.isBreak && !slotResolved.isFree && (
                        <div className="flex gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleFacultyDispatch(
                                slotResolved.facultyInCharge,
                                slotResolved.periodLabel,
                                slotResolved.timeRange,
                                slotResolved.subjectName,
                                slotResolved.subjectCode,
                                slotResolved.roomNo,
                                slotResolved.floor,
                                slotResolved.building,
                                'WHATSAPP'
                              )
                            }
                            className="flex-1 py-1 rounded bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 font-bold text-[10px] flex items-center justify-center gap-1 hover:bg-emerald-600/25"
                          >
                            <MessageCircle className="w-3 h-3" /> WA
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleFacultyDispatch(
                                slotResolved.facultyInCharge,
                                slotResolved.periodLabel,
                                slotResolved.timeRange,
                                slotResolved.subjectName,
                                slotResolved.subjectCode,
                                slotResolved.roomNo,
                                slotResolved.floor,
                                slotResolved.building,
                                'SMS'
                              )
                            }
                            className="flex-1 py-1 rounded bg-blue-600/15 text-blue-700 dark:text-blue-300 font-bold text-[10px] flex items-center justify-center gap-1 hover:bg-blue-600/25"
                          >
                            <MessageSquare className="w-3 h-3" /> SMS
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
