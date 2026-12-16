import React, { useState, useEffect } from 'react';
import { Student } from '@/types/institutional';
import { X, Mail, Phone, Send, CheckCircle2, Building2, MessageCircle, MessageSquare } from 'lucide-react';
import { formatWhatsAppUrl, formatSmsUrl } from '@/lib/messaging';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';

interface NotifyProctorModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student;
  currentPeriodLabel: string;
}

export const NotifyProctorModal: React.FC<NotifyProctorModalProps> = ({
  isOpen,
  onClose,
  student,
  currentPeriodLabel,
}) => {
  const { requestAuthorizedContact, logAuditAction } = useInstitutionalData();
  const { proctor } = student;
  const proctorMobile = proctor.phone || 'Protected';
  const isAbsent = student.defaultStatus === 'ABSENT' || student.discrepancy.hasDiscrepancy;

  const handleProctorChannel = async (channel: 'WHATSAPP' | 'SMS') => {
    let phone = '';
    if (proctor.empId) {
      const res = await requestAuthorizedContact('STAFF', proctor.empId, channel);
      phone = res?.mobile || '';
    }
    if (!phone) return;
    if (channel === 'WHATSAPP') {
      window.open(formatWhatsAppUrl(phone, message), '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = formatSmsUrl(phone, message);
    }
  };

  const defaultSubject = isAbsent
    ? `[URGENT HOD PING] Student ${student.name} (${student.rollNo}) Absent in Scheduled Class - Location Discrepancy`
    : `[HOD Academic Review] Student ${student.name} (${student.rollNo}) - Mentorship Advisory`;

  const defaultMessage = isAbsent
    ? `Dear ${proctor.name},\n\nThe Agentic AI Student Tracking system detected a presence discrepancy for ${student.name} (${student.rollNo}, ${student.year}, ${student.section}) during ${currentPeriodLabel}.\n\nScheduled Location: ${student.discrepancy.scheduledLocation}\nNetwork Triangulated Location: ${student.discrepancy.detectedLocation}\n\nPlease verify student authorization or connect with the student at the earliest.\n\nRegards,\nHOD, Department of AIML\nAditya University`
    : `Dear ${proctor.name},\n\nPlease review the academic standing and current period presence for ${student.name} (${student.rollNo}, ${student.section}). Current overall attendance is ${student.overallAttendance}%.\n\nRegards,\nHOD, Department of AIML\nAditya University`;

  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState(defaultMessage);
  const [priority, setPriority] = useState<'URGENT' | 'HIGH' | 'ROUTINE'>(isAbsent ? 'URGENT' : 'ROUTINE');
  const [channels, setChannels] = useState({
    erp: true,
    email: true,
    sms: isAbsent,
  });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');

  // Dynamically synchronize message, subject, channels, and priority when selected student or modal state changes
  useEffect(() => {
    if (isOpen) {
      setSubject(defaultSubject);
      setMessage(defaultMessage);
      setPriority(isAbsent ? 'URGENT' : 'ROUTINE');
      setChannels({
        erp: true,
        email: true,
        sms: isAbsent,
      });
      setStatus('idle');
    }
  }, [
    isOpen,
    student.rollNo,
    student.name,
    student.section,
    student.overallAttendance,
    student.defaultStatus,
    student.discrepancy?.hasDiscrepancy,
    student.discrepancy?.scheduledLocation,
    student.discrepancy?.detectedLocation,
    proctor.name,
    currentPeriodLabel,
    defaultSubject,
    defaultMessage,
    isAbsent
  ]);

  if (!isOpen) return null;

  const handleSend = () => {
    setStatus('sending');
    void logAuditAction(
      'PROCTOR_NOTIFICATION_DISPATCH',
      `${proctor.name} -> ${student.rollNo}`,
      `Priority: ${priority}; Subject: ${subject}`
    );
    setTimeout(() => {
      setStatus('sent');
      setTimeout(() => {
        setStatus('idle');
        onClose();
      }, 1500);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-xl bg-white dark:bg-aditya-navy-850 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden transition-colors">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-aditya-navy-900">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-aditya-gold/20 border border-aditya-gold/40 flex items-center justify-center">
              <Mail className="w-4 h-4 text-aditya-gold" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#003B73] dark:text-white">
                Dispatch Proctor Notification
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Official HOD Academic Communications Portal
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Proctor Profile Mini-Card */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-700/60">
            <img
              src={proctor.avatarUrl}
              alt={proctor.name}
              className="w-12 h-12 rounded-full object-cover border-2 border-aditya-gold/50 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">
                  {proctor.name}
                </h4>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-aditya-gold/15 text-aditya-gold-dark dark:text-aditya-gold-light border border-aditya-gold/30 font-bold">
                  Assigned Proctor
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 truncate font-medium">
                {proctor.designation} • {proctor.department}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1 font-semibold">
                  <Building2 className="w-3 h-3 text-aditya-gold" />
                  {proctor.cabin}
                </span>
                <span className="flex items-center gap-1 font-mono font-bold text-[#004B87] dark:text-aditya-gold">
                  <Phone className="w-3 h-3" />
                  {proctorMobile}
                </span>
              </div>
            </div>
          </div>

          {/* Target Student Quick Summary */}
          <div className="flex items-center justify-between px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-aditya-navy-950/60 border border-slate-200 dark:border-slate-800 text-xs">
            <span className="text-slate-600 dark:text-slate-400">
              Target Student: <strong className="text-slate-900 dark:text-white">{student.name}</strong> ({student.rollNo})
            </span>
            <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
              isAbsent ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300' : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
            }`}>
              {isAbsent ? 'STATUS: DISCREPANCY' : 'STATUS: PRESENT'}
            </span>
          </div>

          {/* Priority Selection */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5 font-mono">
              Alert Priority
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['URGENT', 'HIGH', 'ROUTINE'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition-all text-center ${
                    priority === p
                      ? p === 'URGENT'
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500 shadow-sm'
                        : p === 'HIGH'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500'
                        : 'bg-aditya-gold/20 text-aditya-gold-dark dark:text-aditya-gold-light border-aditya-gold'
                      : 'bg-white dark:bg-aditya-navy-900 border-slate-200 dark:border-slate-700/60 text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Subject Line */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5 font-mono">
              Subject Line
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-aditya-navy-950 border border-slate-300 dark:border-slate-700/80 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-aditya-gold font-medium"
            />
          </div>

          {/* Message Body */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5 font-mono">
              Dispatch Message
            </label>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-aditya-navy-950 border border-slate-300 dark:border-slate-700/80 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-aditya-gold font-sans leading-relaxed resize-none"
            />
          </div>

          {/* Channel Toggles */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5 font-mono">
              Dispatch Channels
            </label>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={channels.erp}
                  onChange={(e) => setChannels({ ...channels, erp: e.target.checked })}
                  className="rounded border-slate-300 dark:border-slate-700 text-[#004B87] focus:ring-0"
                />
                Faculty ERP Inbox
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={channels.email}
                  onChange={(e) => setChannels({ ...channels, email: e.target.checked })}
                  className="rounded border-slate-300 dark:border-slate-700 text-[#004B87] focus:ring-0"
                />
                Official Aditya Email ({proctor.email})
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={channels.sms}
                  onChange={(e) => setChannels({ ...channels, sms: e.target.checked })}
                  className="rounded border-slate-300 dark:border-slate-700 text-[#004B87] focus:ring-0"
                />
                Instant SMS Ping
              </label>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-aditya-navy-900">
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => handleProctorChannel('WHATSAPP')}
              className="px-3 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 transition-all shadow-xs"
              title="Open Direct WhatsApp Chat with Proctor"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={() => handleProctorChannel('SMS')}
              className="px-3 py-2 rounded-lg text-xs font-bold bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center gap-1.5 transition-all shadow-xs"
              title="Open Direct SMS to Proctor"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>SMS</span>
            </button>
          </div>

          <button
            onClick={handleSend}
            disabled={status !== 'idle'}
            className="w-full sm:w-auto px-5 py-2 rounded-lg bg-[#004B87] hover:bg-[#003B73] text-white font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            {status === 'idle' && (
              <>
                <Send className="w-3.5 h-3.5" />
                Dispatch via System
              </>
            )}
            {status === 'sending' && (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Transmitting Telemetry...
              </>
            )}
            {status === 'sent' && (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                Dispatched Successfully!
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
