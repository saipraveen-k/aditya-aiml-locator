import React, { useState } from 'react';
import { Student } from '@/data/mockStudents';
import { 
  getSectionTimetable, 
  OFFICIAL_PERIOD_TIMINGS, 
  detectStudentCurrentPeriod,
  OfficialPeriodSlot 
} from '@/data/officialTimetables';
import { X, Calendar, Clock, MapPin, User, BookOpen, Sparkles, CheckCircle2, MessageCircle, MessageSquare } from 'lucide-react';
import { 
  getFacultyMobile, 
  formatWhatsAppUrl, 
  formatSmsUrl, 
  generateFacultyScheduleMessage 
} from '@/data/officialStaffList';

interface TimetableModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student;
  activePeriodId: string;
  initialDay?: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
}

const DAYS: Array<{ key: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'; label: string; full: string }> = [
  { key: 'Mon', label: 'Mon', full: 'Monday' },
  { key: 'Tue', label: 'Tue', full: 'Tuesday' },
  { key: 'Wed', label: 'Wed', full: 'Wednesday' },
  { key: 'Thu', label: 'Thu', full: 'Thursday' },
  { key: 'Fri', label: 'Fri', full: 'Friday' },
  { key: 'Sat', label: 'Sat', full: 'Saturday' },
];

export const TimetableModal: React.FC<TimetableModalProps> = ({
  isOpen,
  onClose,
  student,
  activePeriodId,
  initialDay = 'Mon',
}) => {
  const [activeDay, setActiveDay] = useState<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'>(initialDay);

  if (!isOpen) return null;

  const sectionTimetable = getSectionTimetable(student.section, student.assignedRoom);
  const daySchedule = sectionTimetable[activeDay] || sectionTimetable.Mon;

  // Detect current running period for live highlighting
  const liveInfo = detectStudentCurrentPeriod(student.section, student.assignedRoom);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-5xl bg-white dark:bg-aditya-navy-850 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] transition-colors">
        
        {/* Top Decorative Dual Accent Ribbon */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#004B87] via-aditya-gold to-[#004B87]" />

        {/* Modal Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-aditya-navy-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-aditya-gold/20 border border-aditya-gold/40 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-aditya-gold" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black text-[#003B73] dark:text-white">
                  Official Class Timetable • {student.section}
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-aditya-gold/20 text-aditya-gold-dark dark:text-aditya-gold-light border border-aditya-gold/40 font-bold">
                  Class {student.classCode} • Room {student.assignedRoom} • Bhaskara Bhavan (BB)
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Student: <strong className="text-slate-900 dark:text-slate-200">{student.name}</strong> ({student.rollNo}) • {student.branch}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <span className="text-[10px] font-mono px-2.5 py-1 rounded bg-slate-200 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300 font-bold border border-slate-300 dark:border-slate-700">
              A.Y: 2026-27 (V Sem)
            </span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Day Selector Navigation Pills */}
        <div className="px-5 sm:px-6 py-2.5 bg-slate-100 dark:bg-aditya-navy-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1 hidden sm:inline">
              Select Day:
            </span>
            {DAYS.map((d) => {
              const isSelected = activeDay === d.key;
              const isToday = liveInfo.dayKey === d.key;

              return (
                <button
                  key={d.key}
                  onClick={() => setActiveDay(d.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 shadow-sm font-black'
                      : 'bg-white dark:bg-aditya-navy-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-aditya-navy-800 border border-slate-200 dark:border-slate-700/60'
                  }`}
                >
                  <span>{d.full}</span>
                  {isToday && (
                    <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-amber-400' : 'bg-emerald-500 animate-pulse'}`} />
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-1 text-[11px] font-mono text-[#004B87] dark:text-aditya-gold font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Official University Syllabus Schedule</span>
          </div>
        </div>

        {/* Timetable Period Cards Grid */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {OFFICIAL_PERIOD_TIMINGS.map((period) => {
              const slot: OfficialPeriodSlot | undefined = daySchedule[period.id];
              const isCurrent = liveInfo.dayKey === activeDay && liveInfo.periodId === period.id;

              if (!slot) return null;

              return (
                <div
                  key={period.id}
                  className={`rounded-xl p-4 border transition-all flex flex-col justify-between relative overflow-hidden ${
                    isCurrent
                      ? 'bg-slate-50 dark:bg-aditya-navy-900 border-aditya-gold shadow-md ring-2 ring-aditya-gold/70'
                      : slot.isBreak
                      ? 'bg-amber-500/5 dark:bg-aditya-navy-950/60 border-amber-500/30'
                      : 'bg-white dark:bg-aditya-navy-900/60 border-slate-200 dark:border-slate-700/70 hover:border-slate-300 dark:hover:border-slate-600 shadow-xs'
                  }`}
                >
                  {isCurrent && (
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-400 via-aditya-gold to-emerald-400" />
                  )}

                  <div>
                    {/* Period Header */}
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-full ${
                        isCurrent
                          ? 'bg-aditya-gold text-aditya-navy-950'
                          : slot.isBreak
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}>
                        {period.label}
                      </span>
                      {isCurrent && (
                        <span className="text-[9px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-mono">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                          Live Now
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 font-mono mb-2">
                      <Clock className="w-3 h-3 text-aditya-gold" />
                      <span className="font-bold">{period.timeRange}</span>
                    </div>

                    {/* Subject */}
                    <div className="mb-3">
                      <h4 className="text-sm font-black text-slate-900 dark:text-white leading-snug line-clamp-2 min-h-[38px]">
                        {slot.subjectName}
                      </h4>
                      <span className="text-[10px] font-mono font-bold text-[#004B87] dark:text-aditya-gold block mt-0.5">
                        Code: {slot.subjectCode}
                      </span>
                    </div>
                  </div>

                  {/* Room & Faculty in Charge */}
                  <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 text-[11px] space-y-1.5">
                    <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-300">
                      <User className="w-3.5 h-3.5 text-aditya-gold shrink-0" />
                      <span className="font-bold text-xs truncate">{slot.facultyName}</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                      <span className="flex items-center gap-1 font-semibold">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        Room {slot.roomNo}
                      </span>
                      <span className="font-semibold">{slot.facultyCabin}</span>
                    </div>

                    {!slot.isBreak && slot.facultyName && slot.facultyName !== 'Department of AIML' && (
                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 dark:border-slate-800/80 text-[10px]">
                        <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                          +91 {getFacultyMobile(slot.facultyName)}
                        </span>
                        <div className="flex items-center gap-1">
                          <a
                            href={formatWhatsAppUrl(
                              getFacultyMobile(slot.facultyName),
                              generateFacultyScheduleMessage(
                                slot.facultyName,
                                period.label,
                                period.timeRange,
                                slot.subjectName,
                                slot.subjectCode,
                                slot.roomNo,
                                student.floor,
                                student.section,
                                student.classCode,
                                student.building
                              )
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-0.5 text-[9px] shadow-xs"
                            title="Notify Faculty via WhatsApp"
                          >
                            <MessageCircle className="w-2.5 h-2.5" />
                            <span>WhatsApp</span>
                          </a>
                          <a
                            href={formatSmsUrl(
                              getFacultyMobile(slot.facultyName),
                              generateFacultyScheduleMessage(
                                slot.facultyName,
                                period.label,
                                period.timeRange,
                                slot.subjectName,
                                slot.subjectCode,
                                slot.roomNo,
                                student.floor,
                                student.section,
                                student.classCode,
                                student.building
                              )
                            )}
                            className="px-1.5 py-0.5 rounded bg-blue-900 hover:bg-blue-800 text-white font-bold flex items-center gap-0.5 text-[9px] shadow-xs"
                            title="Notify Faculty via SMS"
                          >
                            <MessageSquare className="w-2.5 h-2.5" />
                            <span>SMS</span>
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-aditya-navy-900 text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 text-[11px]">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Synced 1:1 with University Time Table In-Charge & HOD Records (Bhaskara Bhavan & Cotton Bhavan)</span>
          </div>

          <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-[#004B87] hover:bg-[#003B73] text-white font-bold text-xs shadow-sm transition-all uppercase tracking-wide"
            >
              Close Timetable
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
