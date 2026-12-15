'use client';

import React, { useState, useMemo } from 'react';
import { 
  X, 
  AlertTriangle, 
  MessageCircle, 
  MessageSquare, 
  Phone, 
  Send, 
  CheckCircle2, 
  ShieldAlert, 
  Users, 
  Search, 
  Clock, 
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { Student, MOCK_STUDENTS } from '@/data/mockStudents';
import { 
  getFacultyMobile, 
  formatWhatsAppUrl, 
  formatSmsUrl, 
  generateDetentionAlertMessage 
} from '@/data/officialStaffList';

interface DetentionAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetStudent?: Student | null;
}

export default function DetentionAlertModal({ isOpen, onClose, targetStudent }: DetentionAlertModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sentRecords, setSentRecords] = useState<Record<string, { whatsapp: boolean; sms: boolean }>>({});
  const [batchDispatched, setBatchDispatched] = useState(false);

  // All students with critical attendance < 60%
  const detainedStudents = useMemo(() => {
    return MOCK_STUDENTS.filter((s) => s.overallAttendance < 60);
  }, []);

  const displayedStudents = useMemo(() => {
    if (targetStudent && targetStudent.overallAttendance < 60) {
      // Put target student first
      const others = detainedStudents.filter((s) => s.rollNo !== targetStudent.rollNo);
      const combined = [targetStudent, ...others];
      if (!searchQuery.trim()) return combined;
      const q = searchQuery.toLowerCase();
      return combined.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.rollNo.toLowerCase().includes(q) ||
          s.section.toLowerCase().includes(q) ||
          s.proctor.name.toLowerCase().includes(q)
      );
    }

    if (!searchQuery.trim()) return detainedStudents;
    const q = searchQuery.toLowerCase();
    return detainedStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.section.toLowerCase().includes(q) ||
        s.proctor.name.toLowerCase().includes(q)
    );
  }, [detainedStudents, targetStudent, searchQuery]);

  const handleSendWhatsApp = (student: Student, proctorPhone: string, message: string) => {
    setSentRecords((prev) => ({
      ...prev,
      [student.rollNo]: {
        ...prev[student.rollNo],
        whatsapp: true,
      },
    }));
    const url = formatWhatsAppUrl(proctorPhone, message);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSendSms = (student: Student, proctorPhone: string, message: string) => {
    setSentRecords((prev) => ({
      ...prev,
      [student.rollNo]: {
        ...prev[student.rollNo],
        sms: true,
      },
    }));
    const url = formatSmsUrl(proctorPhone, message);
    window.location.href = url;
  };

  const handleBatchDispatchAll = () => {
    const updated: Record<string, { whatsapp: boolean; sms: boolean }> = {};
    detainedStudents.forEach((s) => {
      updated[s.rollNo] = { whatsapp: true, sms: true };
    });
    setSentRecords(updated);
    setBatchDispatched(true);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-rose-100 dark:border-rose-950/40 bg-gradient-to-r from-rose-50 via-white to-amber-50/40 dark:from-rose-950/30 dark:via-slate-900 dark:to-slate-900 flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-rose-600 text-white shadow-md shadow-rose-600/30">
              <ShieldAlert className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Proctor Critical Detention Dispatch Hub
                </h2>
                <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300 border border-rose-200 dark:border-rose-700">
                  {detainedStudents.length} Students &lt; 60% Attendance
                </span>
                <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                  Automated SMS & WhatsApp
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Official Aditya University HOD Office System • Automatically alerts assigned Proctors when wards enter the Detention List
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Batch Action Banner */}
        <div className="px-5 py-3 bg-rose-50/80 dark:bg-rose-950/20 border-b border-rose-100 dark:border-rose-900/30 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-800 dark:text-rose-300">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>
              Attendance below 60% incurs mandatory university detention. Proctors must receive instant notification.
            </span>
          </div>
          <button
            onClick={handleBatchDispatchAll}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm ${
              batchDispatched
                ? 'bg-emerald-600 text-white cursor-default'
                : 'bg-rose-600 hover:bg-rose-700 text-white'
            }`}
          >
            {batchDispatched ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>All {detainedStudents.length} Proctors Alerted</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Batch Alert All {detainedStudents.length} Proctors</span>
              </>
            )}
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search detained students by Name, Roll No (e.g. 24B11AI104), Section, or Proctor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 shadow-sm"
            />
          </div>
        </div>

        {/* Detained Students List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {displayedStudents.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-emerald-500 opacity-60" />
              <p className="font-semibold text-base text-slate-700 dark:text-slate-200">
                No detained students found matching "{searchQuery}"
              </p>
            </div>
          ) : (
            displayedStudents.map((student) => {
              const proctorPhone = getFacultyMobile(student.proctor.name);
              const message = generateDetentionAlertMessage(
                student.name,
                student.rollNo,
                student.section,
                student.classCode,
                student.assignedRoom,
                student.overallAttendance,
                student.proctor.name
              );
              const status = sentRecords[student.rollNo] || { whatsapp: false, sms: false };
              const isTarget = targetStudent?.rollNo === student.rollNo;

              return (
                <div
                  key={student.rollNo}
                  className={`p-4 rounded-xl border transition-all ${
                    isTarget
                      ? 'ring-2 ring-rose-500 bg-rose-50/40 dark:bg-rose-950/20 border-rose-300 dark:border-rose-700'
                      : 'bg-white dark:bg-slate-800/90 border-slate-200 dark:border-slate-700/80 shadow-sm'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    {/* Student Info */}
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600">
                          {student.rollNo}
                        </span>
                        <h3 className="font-bold text-base text-slate-900 dark:text-white">
                          {student.name}
                        </h3>
                        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-rose-600 text-white flex items-center gap-1 shadow-sm">
                          <AlertTriangle className="w-3 h-3" />
                          {student.overallAttendance.toFixed(1)}% Attd (&lt;60% Detained)
                        </span>
                      </div>

                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3 flex-wrap">
                        <span>Class: <strong className="text-slate-700 dark:text-slate-200">{student.classCode} ({student.section})</strong></span>
                        <span>•</span>
                        <span>Room: <strong className="text-slate-700 dark:text-slate-200">{student.assignedRoom}, Bhaskara Bhavan (BB)</strong></span>
                        <span>•</span>
                        <span>Conducted: {student.totalClassesConducted} hrs | Attended: {student.totalClassesAttended} hrs</span>
                        <span>•</span>
                        <span className="font-mono text-slate-600 dark:text-slate-300">
                          Student Ph: <strong>+91 {student.phone}</strong> • <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold bg-amber-100 dark:bg-amber-950/60 px-1.5 py-0.2 rounded border border-amber-300 dark:border-amber-800">🔒 Proctor Only</span>
                        </span>
                      </div>

                      {/* Proctor Details Box */}
                      <div className="mt-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-blue-900 text-white font-bold text-xs flex items-center justify-center">
                            {student.proctor.name.replace(/^(Dr\.|Prof\.)\s*/i, '').charAt(0)}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">
                              Proctor: {student.proctor.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {student.proctor.designation} • {student.proctor.cabin}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                          <Phone className="w-3.5 h-3.5 text-blue-600" />
                          <span>+91 {proctorPhone}</span>
                        </div>
                      </div>
                    </div>

                    {/* Notification Actions */}
                    <div className="lg:w-64 shrink-0 flex flex-col justify-center gap-2 pt-2 lg:pt-0 lg:border-l lg:border-slate-100 dark:lg:border-slate-700/60 lg:pl-4">
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Alert Proctor Now:
                      </p>

                      <button
                        onClick={() => handleSendWhatsApp(student, proctorPhone, message)}
                        className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm ${
                          status.whatsapp
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>{status.whatsapp ? 'WhatsApp Alert Sent' : 'Alert via WhatsApp'}</span>
                      </button>

                      <button
                        onClick={() => handleSendSms(student, proctorPhone, message)}
                        className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm ${
                          status.sms
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300'
                            : 'bg-blue-900 hover:bg-blue-800 text-white'
                        }`}
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>{status.sms ? 'SMS Alert Dispatched' : 'Alert via SMS'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium">
            Threshold: Mandatory ≥75% • Condonation 65–74% • Detained &lt;60%
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
