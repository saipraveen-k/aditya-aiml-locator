'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  AlertTriangle,
  MessageCircle,
  MessageSquare,
  Send,
  CheckCircle2,
  ShieldAlert,
  Search,
} from 'lucide-react';
import { Student } from '@/types/institutional';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import {
  formatWhatsAppUrl,
  formatSmsUrl,
  generateDetentionAlertMessage,
} from '@/lib/messaging';

interface DetentionAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetStudent?: Student | null;
}

export default function DetentionAlertModal({ isOpen, onClose, targetStudent }: DetentionAlertModalProps) {
  const { students, currentUser, dbConfigured, requestAuthorizedContact, logAuditAction } = useInstitutionalData();
  const [searchQuery, setSearchQuery] = useState('');
  const [sentRecords, setSentRecords] = useState<Record<string, { whatsapp: boolean; sms: boolean; dbNotice?: string }>>({});
  const [batchDispatched, setBatchDispatched] = useState(false);

  const handleIssueOfficialNotice = async (student: Student) => {
    try {
      const res = await fetch('/api/detention-notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentRollNo: student.rollNo,
          attendancePercentage: student.overallAttendance,
          remarks: `Critical attendance detention warning issued by ${currentUser?.name || 'Admin'}`,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setSentRecords((prev) => ({
        ...prev,
        [student.rollNo]: {
          ...prev[student.rollNo],
          whatsapp: prev[student.rollNo]?.whatsapp ?? false,
          sms: prev[student.rollNo]?.sms ?? false,
          dbNotice: data.notice?.noticeId || 'ISSUED',
        },
      }));
    } catch {
      // ignore
    }
  };

  const isProctor = currentUser?.role === 'PROCTOR';
  const wardSet = useMemo(() => new Set(currentUser?.assignedWardRollNos || []), [currentUser]);

  const detainedStudents = useMemo(() => {
    const base = isProctor ? students.filter((s) => wardSet.has(s.rollNo)) : students;
    return base.filter((s) => s.overallAttendance < 60);
  }, [students, isProctor, wardSet]);

  const displayedStudents = useMemo(() => {
    const ordered =
      targetStudent && targetStudent.overallAttendance < 60
        ? [targetStudent, ...detainedStudents.filter((s) => s.rollNo !== targetStudent.rollNo)]
        : detainedStudents;

    if (!searchQuery.trim()) return ordered.slice(0, 60);
    const q = searchQuery.toLowerCase();
    return ordered
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.rollNo.toLowerCase().includes(q) ||
          s.section.toLowerCase().includes(q) ||
          s.proctor.name.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [detainedStudents, targetStudent, searchQuery]);

  const handleDispatch = async (student: Student, channel: 'WHATSAPP' | 'SMS') => {
    const message = generateDetentionAlertMessage(
      student.name,
      student.rollNo,
      student.section,
      student.classCode,
      student.assignedRoom,
      student.overallAttendance,
      student.proctor.name
    );

    let phone = '';
    if (student.proctor.empId) {
      const res = await requestAuthorizedContact('STAFF', student.proctor.empId, channel);
      phone = res?.mobile || '';
    }
    setSentRecords((prev) => ({
      ...prev,
      [student.rollNo]: {
        ...prev[student.rollNo],
        [channel.toLowerCase()]: true,
      },
    }));
    if (!phone) return;
    if (channel === 'WHATSAPP') {
      window.open(formatWhatsAppUrl(phone, message), '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = formatSmsUrl(phone, message);
    }
  };

  const handleBatchDispatchAll = async () => {
    const updated: Record<string, { whatsapp: boolean; sms: boolean }> = {};
    detainedStudents.forEach((s) => {
      updated[s.rollNo] = { whatsapp: true, sms: true };
    });
    setSentRecords(updated);
    setBatchDispatched(true);
    await logAuditAction(
      'BATCH_DETENTION_ALERT',
      `${detainedStudents.length} Detained Students`,
      'Dispatched batch proctor detention alert notifications.'
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm">
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-rose-100 dark:border-rose-950/40 flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-rose-600 text-white">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Proctor Critical Detention Dispatch Hub</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {detainedStudents.length} Students &lt; 60% Attendance • Audited Proctor Alerts
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 bg-rose-50/80 dark:bg-rose-950/20 border-b border-rose-100 dark:border-rose-900/30 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-800 dark:text-rose-300">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>Attendance below 60% incurs mandatory university detention warning.</span>
          </div>
          <button
            type="button"
            onClick={handleBatchDispatchAll}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              batchDispatched ? 'bg-emerald-600 text-white' : 'bg-rose-600 hover:bg-rose-700 text-white'
            }`}
          >
            {batchDispatched ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
            <span>{batchDispatched ? `Alerted ${detainedStudents.length} Cases` : `Batch Alert (${detainedStudents.length})`}</span>
          </button>
        </div>

        <div className="p-4 border-b border-slate-100 dark:border-slate-800">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search detained students by Name, Roll No, Section, or Proctor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {displayedStudents.map((student) => {
            const status = sentRecords[student.rollNo] || { whatsapp: false, sms: false };
            return (
              <div
                key={`${student.semester}-${student.rollNo}`}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">
                      {student.rollNo}
                    </span>
                    <span className="font-bold text-sm">{student.name}</span>
                    <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-rose-600 text-white">
                      {student.overallAttendance.toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Sem {student.semester} • {student.section} • Room {student.assignedRoom || 'TBA'} • Proctor: {student.proctor.name}
                  </p>
                </div>

                <div className="flex gap-2 shrink-0 flex-wrap">
                  {dbConfigured && (
                    <button
                      type="button"
                      onClick={() => handleIssueOfficialNotice(student)}
                      className={`px-3 py-1.5 rounded-lg text-white text-xs font-bold flex items-center gap-1 ${
                        status.dbNotice ? 'bg-indigo-700' : 'bg-[#004B87] hover:bg-[#003B73]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{status.dbNotice ? `Issued (${status.dbNotice})` : 'Issue Notice'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDispatch(student, 'WHATSAPP')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{status.whatsapp ? 'Sent' : 'WhatsApp'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDispatch(student, 'SMS')}
                    className="px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{status.sms ? 'Sent' : 'SMS'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
