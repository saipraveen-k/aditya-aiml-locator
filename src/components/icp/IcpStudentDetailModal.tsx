'use client';

import React from 'react';
import { 
  X, 
  Plus, 
  ShieldCheck, 
  AlertTriangle, 
  GraduationCap, 
  Building, 
  Phone, 
  Mail, 
  User, 
  CheckCircle2, 
  Clock, 
  ExternalLink,
  MessageCircle,
  MessageSquare
} from 'lucide-react';
import { Student } from '@/data/mockStudents';
import { IcpTicket, ICP_CATEGORIES } from '@/data/icpTickets';
import { formatStudentWhatsAppUrl, formatStudentSmsUrl } from '@/data/officialStudentContacts';

interface IcpStudentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  tickets: IcpTicket[];
  onOpenRaiseTicket: () => void;
  onSelectTicket?: (ticket: IcpTicket) => void;
  onVerifyTicket?: (ticketId: string, remarks: string) => void;
}

export const IcpStudentDetailModal: React.FC<IcpStudentDetailModalProps> = ({
  isOpen,
  onClose,
  student,
  tickets,
  onOpenRaiseTicket,
  onSelectTicket,
  onVerifyTicket
}) => {
  if (!isOpen || !student) return null;

  const studentTickets = tickets.filter(t => t.studentRoll === student.rollNo);
  const openTickets = studentTickets.filter(t => t.status === 'OPEN');
  const solvedTickets = studentTickets.filter(t => t.status === 'SOLVED');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white dark:bg-aditya-navy-900 rounded-2xl shadow-2xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden my-auto max-h-[95vh] flex flex-col">
        
        {/* Header Ribbon */}
        <div className="bg-gradient-to-r from-[#004B87] via-[#003B73] to-aditya-navy-950 px-5 py-4 flex items-center justify-between text-white border-b border-blue-900/60 shrink-0">
          <div className="flex items-center gap-3">
            <img
              src={student.avatarUrl}
              alt={student.name}
              className="w-12 h-12 rounded-xl object-cover border-2 border-aditya-gold/70 shadow-sm"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-black text-white leading-tight">
                  {student.name}
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-aditya-gold/20 text-aditya-gold border border-aditya-gold/30 font-bold">
                  {student.rollNo}
                </span>
                {openTickets.length > 0 ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
                    {openTickets.length} Open Ticket{openTickets.length > 1 ? 's' : ''}
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    Clear • Good Standing
                  </span>
                )}
              </div>
              <p className="text-xs text-blue-100/80 mt-0.5">
                {student.year} • {student.section} • Class {student.classCode} • Room {student.assignedRoom}, Bhaskara Bhavan
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          
          {/* Top Quick Metrics & Proctor Card */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Metric 1: Attendance */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-mono font-bold text-slate-500 dark:text-slate-400 block">
                Overall Attendance
              </span>
              <div className="text-2xl font-black font-mono mt-1 text-slate-900 dark:text-white flex items-center justify-between">
                <span>{student.overallAttendance}%</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-sans font-bold ${
                  student.overallAttendance >= 75
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                }`}>
                  {student.overallAttendance >= 75 ? 'Regular' : 'Shortage'}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full mt-2 overflow-hidden">
                <div 
                  className={`h-full ${student.overallAttendance >= 75 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                  style={{ width: `${student.overallAttendance}%` }}
                />
              </div>
            </div>

            {/* Metric 2: Academic Standing */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-mono font-bold text-slate-500 dark:text-slate-400 block">
                Academic Standing
              </span>
              <div className="text-2xl font-black font-mono mt-1 text-[#004B87] dark:text-aditya-gold flex items-center justify-between">
                <span>{student.cgpa} CGPA</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-aditya-gold/15 text-aditya-gold-dark dark:text-aditya-gold font-sans font-bold border border-aditya-gold/30">
                  Sem VI
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 truncate font-mono">
                Ph: +91 {student.phone}
              </p>
            </div>

            {/* Metric 3: Assigned Faculty Proctor */}
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-blue-50/80 to-amber-50/50 dark:from-aditya-navy-950 dark:to-aditya-navy-900 border border-blue-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-mono font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-[#004B87] dark:text-aditya-gold" />
                <span>Assigned Proctor</span>
              </span>
              <p className="text-xs font-black text-slate-900 dark:text-white mt-1 leading-snug">
                {student.proctor.name}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Cabin: <strong>{student.proctor.cabin}</strong>
              </p>
              <p className="text-[10px] font-mono text-[#004B87] dark:text-aditya-gold font-bold mt-1">
                Proctor Mob: +91 {student.proctor.phone}
              </p>
            </div>
          </div>

          {/* Action Row: Raise Ticket Button & Quick Channels */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-aditya-gold/10 border border-aditya-gold/40">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>Intensive Care Proctoring Escalation</span>
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Notice an academic, lab record, or behavioural infraction? Raise an official ticket for {student.proctor.name}.
              </p>
            </div>

            <button
              onClick={onOpenRaiseTicket}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-aditya-gold via-amber-500 to-aditya-gold hover:opacity-95 active:scale-95 text-aditya-navy-950 font-black text-xs shadow-gold-sm flex items-center justify-center gap-1.5 transition-all shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>+ Raise a Ticket</span>
            </button>
          </div>

          {/* Tickets History List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Ticket Care History ({studentTickets.length})
              </h4>
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span className="text-rose-600 dark:text-rose-400 font-bold">{openTickets.length} Open</span>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">{solvedTickets.length} Solved</span>
              </div>
            </div>

            {studentTickets.length === 0 ? (
              <div className="p-6 text-center rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  No active infractions or disciplinary tickets on record
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Student is in good standing under Proctor {student.proctor.name}.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {studentTickets.map((ticket) => {
                  const isOpen = ticket.status === 'OPEN';
                  return (
                    <div
                      key={ticket.id}
                      className={`p-3.5 rounded-xl border transition-all ${
                        isOpen
                          ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-300 dark:border-rose-900/60 shadow-xs'
                          : 'bg-slate-50/80 dark:bg-aditya-navy-950/60 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-black text-slate-900 dark:text-white">
                            #{ticket.ticketNumber}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono ${
                            isOpen 
                              ? 'bg-rose-600 text-white animate-pulse' 
                              : ticket.status === 'VERIFIED' || ticket.facultyVerified
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-500 text-aditya-navy-950 font-black'
                          }`}>
                            {isOpen 
                              ? 'OPEN / ACTION REQUIRED' 
                              : ticket.status === 'VERIFIED' || ticket.facultyVerified
                              ? '✅ VERIFIED & CLOSED'
                              : '🔔 SOLVED • AWAITING SIGN-OFF'}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            ticket.urgency === 'URGENT'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                              : ticket.urgency === 'MEDIUM'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                          }`}>
                            {ticket.urgency}
                          </span>
                        </div>

                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                          {ticket.timestamp}
                        </span>
                      </div>

                      {/* Categories Badges */}
                      <div className="flex items-center gap-1.5 flex-wrap mt-2">
                        {ticket.categories.map((catKey) => {
                          const cat = ICP_CATEGORIES[catKey];
                          return (
                            <span
                              key={catKey}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border flex items-center gap-1 ${
                                cat ? `${cat.bgClass} ${cat.colorClass} ${cat.borderClass}` : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              <span>{cat?.emoji || '⚠️'}</span>
                              <span>{cat?.label || catKey}</span>
                            </span>
                          );
                        })}
                      </div>

                      {/* Description */}
                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-2 leading-relaxed">
                        {ticket.description}
                      </p>

                      <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Reported by: <strong className="text-slate-700 dark:text-slate-200">{ticket.facultyName}</strong></span>
                        <span>Recipient: <strong className="text-[#004B87] dark:text-aditya-gold">{ticket.proctorName}</strong></span>
                      </div>

                      {/* Resolution note if solved */}
                      {ticket.resolutionRemarks && (
                        <div className="mt-2.5 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs">
                          <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 font-bold mb-0.5">
                            <span className="text-[10px] font-mono">
                              ✓ Proctor Action by {ticket.resolvedBy || ticket.proctorName} ({ticket.resolvedAt || 'Resolved'}):
                            </span>
                          </div>
                          <p className="text-emerald-900 dark:text-emerald-200">
                            "{ticket.resolutionRemarks}"
                          </p>

                          {/* Faculty Verification Status & Direct Action */}
                          {ticket.status === 'SOLVED' && !ticket.facultyVerified && onVerifyTicket && (
                            <div className="mt-2 pt-2 border-t border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-2">
                              <span className="text-[11px] text-amber-800 dark:text-amber-300 font-bold">
                                Has the student completed the pending task to your satisfaction?
                              </span>
                              <button
                                type="button"
                                onClick={() => onVerifyTicket(ticket.id, 'Verified and approved by faculty in student care drawer.')}
                                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shrink-0 shadow-xs cursor-pointer"
                              >
                                ✓ Verify & Close Ticket
                              </button>
                            </div>
                          )}

                          {(ticket.status === 'VERIFIED' || ticket.facultyVerified) && (
                            <div className="mt-2 pt-1.5 border-t border-emerald-200 dark:border-emerald-800/60 text-[11px] text-emerald-800 dark:text-emerald-300 font-mono font-bold">
                              ✓ Formally Verified by Faculty: {ticket.facultyVerifiedBy || ticket.facultyName} ({ticket.facultyVerifiedAt || 'Verified'})
                              {ticket.facultyVerificationRemarks && (
                                <span className="block font-sans font-normal text-emerald-900 dark:text-emerald-200 mt-0.5">
                                  "{ticket.facultyVerificationRemarks}"
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
