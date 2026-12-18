'use client';

import React, { useState, useMemo } from 'react';
import {
  Users,
  ShieldAlert,
  Search,
  AlertCircle,
  CheckCircle2,
  Plus,
  Check,
  Clock,
  User,
  Building,
  ChevronRight,
  MessageCircle,
  Flame,
  ClipboardCheck,
  Undo2,
  FileCheck,
} from 'lucide-react';
import { Student, UserAccount } from '@/types/institutional';
import { semesterYearLabel } from '@/lib/academicYears';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import {
  IcpTicket,
  ICP_CATEGORIES,
} from '@/data/icpTickets';
import { IcpStudentDetailModal } from './IcpStudentDetailModal';
import { IcpRaiseTicketModal } from './IcpRaiseTicketModal';

interface IcpWorkspaceProps {
  currentUser: UserAccount;
  tickets: IcpTicket[];
  onAddTicket: (ticket: Omit<IcpTicket, 'id' | 'ticketNumber' | 'timestamp' | 'createdDate' | 'status'>) => void;
  onResolveTicket: (ticketId: string, resolutionRemarks: string) => void;
  onVerifyTicket?: (ticketId: string, facultyVerificationRemarks: string) => void;
  onReopenTicket?: (ticketId: string, reopenReason: string) => void;
}

export const IcpWorkspace: React.FC<IcpWorkspaceProps> = ({
  currentUser,
  tickets,
  onAddTicket,
  onResolveTicket,
  onVerifyTicket,
  onReopenTicket,
}) => {
  const { students, openContactChannel, showNotice } = useInstitutionalData();
  const isProctor = currentUser.role === 'PROCTOR';

  // Dual Workspace Tab Switcher
  const [activeTab, setActiveTab] = useState<'FACULTY' | 'PROCTOR'>(isProctor ? 'PROCTOR' : 'FACULTY');

  // Faculty View sub-mode: Browse students vs Faculty Verification Desk
  const [facultySubView, setFacultySubView] = useState<'DIRECTORY' | 'VERIFICATION'>('DIRECTORY');

  // Search & Filter state for Faculty View
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'ALL' | 'HAS_TICKETS' | 'ATTENDANCE_SHORTAGE' | 'SEM_IV' | 'SEM_VI'>('ALL');

  // Verification filter for Faculty Verification Desk
  const [verificationFilter, setVerificationFilter] = useState<'ALL' | 'AWAITING' | 'OPEN' | 'VERIFIED'>('AWAITING');

  // Proctor Dashboard filters
  const [selectedProctorFilter, setSelectedProctorFilter] = useState<string>(isProctor ? currentUser.name : 'ALL');
  const [proctorStatusFilter, setProctorStatusFilter] = useState<'ALL' | 'OPEN' | 'SOLVED'>('OPEN');

  // Sync tab & proctor filter when currentUser changes
  React.useEffect(() => {
    if (currentUser.role === 'PROCTOR') {
      setActiveTab('PROCTOR');
      setSelectedProctorFilter(currentUser.name);
    } else {
      setActiveTab('FACULTY');
      setSelectedProctorFilter('ALL');
    }
  }, [currentUser]);

  // Modals state
  const [selectedStudentForDrawer, setSelectedStudentForDrawer] = useState<Student | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedStudentForTicket, setSelectedStudentForTicket] = useState<Student | null>(null);
  const [isRaiseModalOpen, setIsRaiseModalOpen] = useState(false);

  // In-card resolution remarks draft state per ticket (for Proctor)
  const [resolutionDrafts, setResolutionDrafts] = useState<Record<string, string>>({});

  // Faculty verification remarks draft state per ticket (for Faculty)
  const [verificationDrafts, setVerificationDrafts] = useState<Record<string, string>>({});
  const [reopenDrafts, setReopenDrafts] = useState<Record<string, string>>({});
  const [activeReopenBox, setActiveReopenBox] = useState<Record<string, boolean>>({});

  // Summary Metrics
  const openTickets = useMemo(() => tickets.filter(t => t.status === 'OPEN'), [tickets]);
  const awaitingVerificationTickets = useMemo(() => tickets.filter(t => t.status === 'SOLVED' && !t.facultyVerified), [tickets]);
  const verifiedTickets = useMemo(() => tickets.filter(t => t.status === 'VERIFIED' || (t.status === 'SOLVED' && t.facultyVerified)), [tickets]);
  const solvedTickets = useMemo(() => tickets.filter(t => t.status === 'SOLVED' || t.status === 'VERIFIED'), [tickets]);

  // Unique Proctors list extracted from institutional students
  const proctorList = useMemo(() => {
    const map = new Map<string, string>();
    students.forEach(s => {
      if (s.proctor?.name) {
        map.set(s.proctor.name, s.proctor.cabin);
      }
    });
    return Array.from(map.entries()).map(([name, cabin]) => ({ name, cabin }));
  }, [students]);

  // Filtered Students for Faculty Directory View
  const filteredStudents = useMemo(() => {
    let list = students;

    // Quick filter
    if (filterMode === 'HAS_TICKETS') {
      const rollsWithOpenTickets = new Set(openTickets.map(t => t.studentRoll));
      list = list.filter(s => rollsWithOpenTickets.has(s.rollNo));
    } else if (filterMode === 'ATTENDANCE_SHORTAGE') {
      list = list.filter(s => s.overallAttendance < 75);
    } else if (filterMode === 'SEM_IV') {
      list = list.filter(s => s.semester === 'IV');
    } else if (filterMode === 'SEM_VI') {
      list = list.filter(s => s.semester === 'VI');
    }

    // Search query
    if (!searchQuery.trim()) return list.slice(0, 120);
    const q = searchQuery.toLowerCase().trim();
    return list.filter(s =>
      s.name.toLowerCase().includes(q) ||
      s.rollNo.toLowerCase().includes(q) ||
      s.section.toLowerCase().includes(q) ||
      s.proctor.name.toLowerCase().includes(q) ||
      s.assignedRoom.toLowerCase().includes(q)
    ).slice(0, 120);
  }, [students, searchQuery, filterMode, openTickets]);

  // Filtered Tickets for Faculty Verification Desk
  const facultyDeskTickets = useMemo(() => {
    let list = tickets;
    if (verificationFilter === 'AWAITING') {
      list = list.filter(t => t.status === 'SOLVED' && !t.facultyVerified);
    } else if (verificationFilter === 'OPEN') {
      list = list.filter(t => t.status === 'OPEN');
    } else if (verificationFilter === 'VERIFIED') {
      list = list.filter(t => t.status === 'VERIFIED' || (t.status === 'SOLVED' && t.facultyVerified));
    }

    return [...list].sort((a, b) => {
      // Prioritize awaiting verification first
      const aAwaiting = a.status === 'SOLVED' && !a.facultyVerified;
      const bAwaiting = b.status === 'SOLVED' && !b.facultyVerified;
      if (aAwaiting && !bAwaiting) return -1;
      if (!aAwaiting && bAwaiting) return 1;
      return new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime();
    });
  }, [tickets, verificationFilter]);

  // Filtered Tickets for Proctor Dashboard View
  const filteredTickets = useMemo(() => {
    let list = tickets;

    // Filter by Proctor
    if (selectedProctorFilter !== 'ALL') {
      const isOwnQueue = isProctor && selectedProctorFilter === currentUser.name;
      const wards = new Set(isOwnQueue ? currentUser.assignedWardRollNos || [] : []);
      list = list.filter(t =>
        t.proctorName.toLowerCase() === selectedProctorFilter.toLowerCase() ||
        (isOwnQueue && (t.proctorEmpId === currentUser.empId || wards.has(t.studentRoll)))
      );
    }

    // Filter by Status
    if (proctorStatusFilter === 'OPEN') {
      list = list.filter(t => t.status === 'OPEN');
    } else if (proctorStatusFilter === 'SOLVED') {
      list = list.filter(t => t.status === 'SOLVED' || t.status === 'VERIFIED');
    }

    // Sort by urgent first, then newest
    return [...list].sort((a, b) => {
      if (a.status === 'OPEN' && b.status !== 'OPEN') return -1;
      if (a.status !== 'OPEN' && b.status === 'OPEN') return 1;
      if (a.urgency === 'URGENT' && b.urgency !== 'URGENT') return -1;
      if (a.urgency !== 'URGENT' && b.urgency === 'URGENT') return 1;
      return new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime();
    });
  }, [tickets, selectedProctorFilter, proctorStatusFilter, isProctor, currentUser]);

  // Count open tickets for a student
  const getStudentOpenTickets = (rollNo: string) => {
    return openTickets.filter(t => t.studentRoll === rollNo);
  };

  const handleWhatsAppProctor = (ticket: IcpTicket) => {
    void openContactChannel({
      entityType: 'STAFF',
      entityId: ticket.proctorEmpId || students.find(s => s.rollNo === ticket.studentRoll)?.proctor.empId,
      channel: 'WHATSAPP',
      message: `Hello ${ticket.proctorName}, inquiring about escalation ticket ${ticket.ticketNumber} for ${ticket.studentName}.`
    });
  };

  // Mirrors the server rule: only the HOD or the faculty member who raised a ticket may verify or reopen it
  const canVerifyTicket = (ticket: IcpTicket) =>
    !isProctor || (ticket.createdByUserId ? ticket.createdByUserId === currentUser.id : ticket.facultyName === currentUser.name);

  const handleOpenStudentDrawer = (student: Student) => {
    setSelectedStudentForDrawer(student);
    setIsDrawerOpen(true);
  };

  const handleOpenRaiseTicketForStudent = (student: Student) => {
    setSelectedStudentForTicket(student);
    setIsRaiseModalOpen(true);
  };

  const handleResolveTicketClick = (ticketId: string) => {
    // Remarks go into the permanent ticket history, so they must come from the proctor, never a default
    const remarks = resolutionDrafts[ticketId]?.trim();
    if (!remarks) {
      showNotice('Remarks Required', 'Describe the action taken before marking this ticket solved.');
      return;
    }
    onResolveTicket(ticketId, remarks);
    // Clear draft
    setResolutionDrafts(prev => {
      const next = { ...prev };
      delete next[ticketId];
      return next;
    });
  };

  const handleVerifyTicketClick = (ticketId: string) => {
    if (!onVerifyTicket) return;
    const remarks = verificationDrafts[ticketId]?.trim() || 'Verified and closed without additional remarks.';
    onVerifyTicket(ticketId, remarks);
    setVerificationDrafts(prev => {
      const next = { ...prev };
      delete next[ticketId];
      return next;
    });
  };

  const handleReopenTicketClick = (ticketId: string) => {
    if (!onReopenTicket) return;
    const reason = reopenDrafts[ticketId]?.trim();
    if (!reason) {
      showNotice('Reason Required', 'Explain what is still unresolved before reopening this ticket.');
      return;
    }
    onReopenTicket(ticketId, reason);
    setReopenDrafts(prev => {
      const next = { ...prev };
      delete next[ticketId];
      return next;
    });
    setActiveReopenBox(prev => ({ ...prev, [ticketId]: false }));
  };

  return (
    <div className="space-y-6">
      
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE ICP HUD & STATS BANNER                                       */}
      {/* ========================================================================= */}
      <div className="rounded-2xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-2xl p-5 sm:p-6 relative overflow-hidden transition-colors">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-aditya-gold via-amber-500 to-[#004B87]" />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          
          {/* Title & Accreditation */}
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-aditya-gold/20 via-amber-500/20 to-aditya-gold/30 border border-aditya-gold/50 flex items-center justify-center text-aditya-gold shadow-sm shrink-0">
              <ShieldAlert className="w-6 h-6 text-aditya-gold" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-[#003B73] dark:text-white uppercase tracking-tight font-sans">
                  Intensive Care Proctoring (ICP)
                </h2>
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30 font-mono animate-pulse">
                  HIGH PRIORITY INTERVENTION
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 font-medium">
                Aditya University • AIML Mentorship Remediation & Closed-Loop Faculty Escalation Protocol
              </p>
            </div>
          </div>

          {/* Top Right: Dual View Segmented Switcher */}
          <div className="self-stretch lg:self-auto flex items-center p-1 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setActiveTab('FACULTY')}
              className={`flex-1 lg:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                activeTab === 'FACULTY'
                  ? 'bg-white dark:bg-aditya-navy-800 text-[#004B87] dark:text-aditya-gold shadow-sm font-black'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Faculty View (Browse & Verify)</span>
              {awaitingVerificationTickets.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-aditya-navy-950 text-[10px] font-mono font-black animate-pulse">
                  {awaitingVerificationTickets.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('PROCTOR')}
              className={`flex-1 lg:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 relative ${
                activeTab === 'PROCTOR'
                  ? 'bg-[#004B87] text-white shadow-sm font-black'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Proctor Dashboard</span>
              {openTickets.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold animate-pulse">
                  {openTickets.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* 4 Stat Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
          {/* Stat 1: Total Enrolled */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800/80">
            <span className="text-[10px] font-mono uppercase font-bold text-slate-500 dark:text-slate-400 block">
              Enrolled AIML Students
            </span>
            <div className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white mt-0.5">
              {students.length.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-400 font-medium">2nd Year (IV Sem) & 3rd Year (VI Sem) Roster</span>
          </div>

          {/* Stat 2: Active Open Tickets */}
          <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase font-bold text-rose-700 dark:text-rose-400">
                Action Required
              </span>
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            </div>
            <div className="text-xl sm:text-2xl font-black font-mono text-rose-700 dark:text-rose-300 mt-0.5">
              {openTickets.length} Open
            </div>
            <span className="text-[10px] text-rose-600/80 dark:text-rose-400 font-medium">Escalated to Mentors</span>
          </div>

          {/* Stat 3: Awaiting Faculty Verification (New Closed-Loop Stage!) */}
          <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-800/60">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase font-bold text-amber-700 dark:text-amber-300">
                Awaiting Verification
              </span>
              {awaitingVerificationTickets.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              )}
            </div>
            <div className="text-xl sm:text-2xl font-black font-mono text-amber-800 dark:text-amber-200 mt-0.5">
              {awaitingVerificationTickets.length} Pending
            </div>
            <span className="text-[10px] text-amber-700 dark:text-amber-300 font-medium">Solved by Proctor • Needs Sign-Off</span>
          </div>

          {/* Stat 4: Formally Verified & Closed */}
          <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50">
            <span className="text-[10px] font-mono uppercase font-bold text-emerald-700 dark:text-emerald-400 block">
              Verified & Solved
            </span>
            <div className="text-xl sm:text-2xl font-black font-mono text-emerald-700 dark:text-emerald-300 mt-0.5">
              {verifiedTickets.length}
            </div>
            <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400 font-medium">Faculty Verified & Closed</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. TAB A: FACULTY VIEW (STUDENT DIRECTORY & FACULTY VERIFICATION DESK)     */}
      {/* ========================================================================= */}
      {activeTab === 'FACULTY' && (
        <div className="space-y-4">
          
          {/* Sub-View Switcher: Student Directory vs Faculty Verification Desk */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2 rounded-2xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setFacultySubView('DIRECTORY')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                  facultySubView === 'DIRECTORY'
                    ? 'bg-white dark:bg-aditya-navy-800 text-[#004B87] dark:text-aditya-gold shadow-sm font-black'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Users className="w-4 h-4 text-aditya-gold" />
                <span>Browse AIML Students ({students.length.toLocaleString()}) & Raise Escalations</span>
              </button>

              <button
                type="button"
                onClick={() => setFacultySubView('VERIFICATION')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all relative ${
                  facultySubView === 'VERIFICATION'
                    ? 'bg-[#004B87] text-white shadow-sm font-black'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <ClipboardCheck className="w-4 h-4 text-emerald-400" />
                <span>Faculty Verification Desk</span>
                {awaitingVerificationTickets.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500 text-aditya-navy-950 font-mono text-[10px] font-black animate-pulse shadow-xs">
                    {awaitingVerificationTickets.length} Awaiting Sign-off
                  </span>
                )}
              </button>
            </div>

            {awaitingVerificationTickets.length > 0 && facultySubView === 'DIRECTORY' && (
              <button
                type="button"
                onClick={() => setFacultySubView('VERIFICATION')}
                className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center justify-center gap-2 hover:bg-amber-100 transition-colors animate-pulse"
              >
                <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                <span>{awaitingVerificationTickets.length} Solved Tickets Awaiting Faculty Verification →</span>
              </button>
            )}
          </div>

          {/* SUB-VIEW 1: FACULTY VERIFICATION DESK */}
          {facultySubView === 'VERIFICATION' ? (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Desk Explainer & Filter Ribbon */}
              <div className="p-4 rounded-2xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider font-mono">
                      Faculty Verification & Complaint Sign-Off Desk
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Review proctor remediation notes, verify student compliance (records, attendance, conduct), and formally close cases
                  </p>
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                  <button
                    type="button"
                    onClick={() => setVerificationFilter('AWAITING')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                      verificationFilter === 'AWAITING'
                        ? 'bg-amber-500 text-aditya-navy-950 font-black shadow-xs'
                        : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
                    }`}
                  >
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Awaiting Verification ({awaitingVerificationTickets.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVerificationFilter('ALL')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                      verificationFilter === 'ALL'
                        ? 'bg-[#004B87] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    All Complaints ({tickets.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setVerificationFilter('OPEN')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                      verificationFilter === 'OPEN'
                        ? 'bg-rose-600 text-white shadow-xs font-black'
                        : 'bg-slate-100 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Under Proctor Action ({openTickets.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setVerificationFilter('VERIFIED')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                      verificationFilter === 'VERIFIED'
                        ? 'bg-emerald-600 text-white shadow-xs font-black'
                        : 'bg-slate-100 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Verified & Closed ({verifiedTickets.length})
                  </button>
                </div>
              </div>

              {/* Verification Tickets Cards */}
              <div className="space-y-4">
                {facultyDeskTickets.map((ticket) => {
                  const isOpen = ticket.status === 'OPEN';
                  const isAwaitingVerification = ticket.status === 'SOLVED' && !ticket.facultyVerified;
                  const isVerified = ticket.status === 'VERIFIED' || (ticket.status === 'SOLVED' && ticket.facultyVerified);
                  const vDraft = verificationDrafts[ticket.id] || '';
                  const rDraft = reopenDrafts[ticket.id] || '';
                  const isReopenOpen = activeReopenBox[ticket.id] || false;

                  return (
                    <div
                      key={ticket.id}
                      className={`rounded-2xl border p-5 transition-all shadow-xs ${
                        isAwaitingVerification
                          ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800 shadow-sm ring-1 ring-amber-400/30'
                          : isVerified
                          ? 'bg-emerald-50/30 dark:bg-emerald-950/15 border-emerald-300 dark:border-emerald-800/60'
                          : 'bg-white dark:bg-aditya-navy-900 border-rose-300 dark:border-rose-900/60'
                      }`}
                    >
                      {/* Top Bar: Ticket #, Status, Urgency, Timestamp */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-black px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-aditya-navy-950 text-[#004B87] dark:text-aditya-gold border border-slate-200 dark:border-slate-800">
                            #{ticket.ticketNumber}
                          </span>

                          {/* Dynamic Lifecycle Status Badge */}
                          {isAwaitingVerification ? (
                            <span className="flex items-center gap-1.5 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-500 text-aditya-navy-950 font-mono animate-pulse shadow-xs">
                              <AlertCircle className="w-3.5 h-3.5 text-aditya-navy-950" />
                              <span>PROCTOR SOLVED • AWAITING FACULTY VERIFICATION</span>
                            </span>
                          ) : isVerified ? (
                            <span className="flex items-center gap-1.5 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-mono shadow-xs">
                              <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                              <span>FACULTY VERIFIED & CASE CLOSED</span>
                            </span>
                          ) : (
                            <span className="flex items-center gap-1.5 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-mono">
                              <Clock className="w-3.5 h-3.5 text-white" />
                              <span>UNDER PROCTOR COUNSELING</span>
                            </span>
                          )}

                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md font-mono ${
                            ticket.urgency === 'URGENT'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300'
                              : ticket.urgency === 'MEDIUM'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                              : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300'
                          }`}>
                            {ticket.urgency === 'URGENT' ? '🔴 High Urgency' : ticket.urgency === 'MEDIUM' ? '🟡 Medium' : '🔵 Low'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Raised on: {ticket.timestamp}</span>
                        </div>
                      </div>

                      {/* Student & Reporting Context Split */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 py-3.5 border-b border-slate-200 dark:border-slate-800">
                        {/* Student Details */}
                        <div>
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                            Student Ward:
                          </span>
                          <h4 className="text-base font-black text-slate-900 dark:text-white leading-tight">
                            {ticket.studentName}
                          </h4>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                            Roll: <strong className="font-mono text-[#004B87] dark:text-aditya-gold">{ticket.studentRoll}</strong> • {ticket.studentSection} • {ticket.studentRoom}
                          </p>
                        </div>

                        {/* Faculty Complainant & Assigned Mentor */}
                        <div className="md:border-l md:border-slate-200 dark:md:border-slate-800 md:pl-3">
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-tight">
                            Complainant: <strong className="text-slate-900 dark:text-white">{ticket.facultyName}</strong> {ticket.facultyDesignation ? `(${ticket.facultyDesignation})` : ''}
                          </p>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-tight">
                            Assigned Proctor: <strong className="text-[#004B87] dark:text-aditya-gold">{ticket.proctorName}</strong>
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                            Cabin: {ticket.proctorCabin.split(',')[0]}
                          </p>
                        </div>
                      </div>

                      {/* Infraction Category & Original Complaint Description */}
                      <div className="py-3 space-y-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-mono font-bold uppercase text-slate-500 mr-1">Infraction:</span>
                          {ticket.categories.map((catKey) => {
                            const cat = ICP_CATEGORIES[catKey];
                            return (
                              <span
                                key={catKey}
                                className={`text-xs font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
                                  cat ? `${cat.bgClass} ${cat.colorClass} ${cat.borderClass}` : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                <span className="text-sm">{cat?.emoji || '⚠️'}</span>
                                <span>{cat?.label || catKey}</span>
                              </span>
                            );
                          })}
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs">
                          <span className="text-[10px] font-mono uppercase font-bold text-slate-500 dark:text-slate-400 block mb-0.5">
                            Faculty Incident Observation (Original Complaint):
                          </span>
                          <p className="text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                            &ldquo;{ticket.description}&rdquo;
                          </p>
                        </div>
                      </div>

                      {/* Proctor Action Display (when solved or verified) */}
                      {(isAwaitingVerification || isVerified) && (
                        <div className="p-3.5 rounded-xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-700/80 mb-3 text-xs">
                          <div className="flex items-center justify-between text-[#004B87] dark:text-aditya-gold font-bold mb-1">
                            <span className="flex items-center gap-1.5 font-mono">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              <span>Proctor Action & Resolution by {ticket.resolvedBy || ticket.proctorName}:</span>
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">
                              {ticket.resolvedAt || 'Resolved'}
                            </span>
                          </div>
                          <p className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed pl-5">
                            &ldquo;{ticket.resolutionRemarks || 'Counselled and remediated in proctor cabin.'}&rdquo;
                          </p>
                        </div>
                      )}

                      {/* Closed-Loop Faculty Verification Panel (When Awaiting Verification) */}
                      {isAwaitingVerification && !canVerifyTicket(ticket) && (
                        <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">
                          Awaiting sign-off from {ticket.facultyName} or the HOD.
                        </p>
                      )}
                      {isAwaitingVerification && canVerifyTicket(ticket) && (
                        <div className="mt-3 p-4 rounded-xl bg-gradient-to-r from-amber-50/80 via-white to-amber-50/80 dark:from-amber-950/40 dark:via-aditya-navy-900 dark:to-amber-950/40 border-2 border-amber-400 dark:border-amber-700 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <ClipboardCheck className="w-4 h-4 text-amber-600" />
                              <span className="text-xs font-black text-amber-950 dark:text-amber-200 uppercase tracking-wider font-mono">
                                Faculty Verification Required to Close Issue
                              </span>
                            </div>
                            <span className="text-[10px] font-mono text-amber-700 dark:text-amber-300 font-bold">
                              Step 2 of 2: Complainant Sign-Off
                            </span>
                          </div>

                          <p className="text-xs text-slate-700 dark:text-slate-300">
                            Did the student submit the lab record, regularize attendance, or remediate the concern to your satisfaction? Enter your sign-off remarks:
                          </p>

                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              placeholder="e.g. Verified lab record in today's class. Experiments signed off; case remediated."
                              value={vDraft}
                              onChange={(e) => setVerificationDrafts(prev => ({ ...prev, [ticket.id]: e.target.value }))}
                              className="flex-1 px-3 py-2 bg-white dark:bg-aditya-navy-950 border border-amber-300 dark:border-amber-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleVerifyTicketClick(ticket.id)}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all shrink-0 cursor-pointer"
                                title="Verify that problem is resolved and formally close this ticket"
                              >
                                <Check className="w-4 h-4 stroke-[3]" />
                                <span>✓ Verify & Formally Close</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setActiveReopenBox(prev => ({ ...prev, [ticket.id]: !prev[ticket.id] }))}
                                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-800 dark:hover:bg-aditya-navy-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all shrink-0 cursor-pointer"
                                title="If student still has not complied, send back to proctor"
                              >
                                <Undo2 className="w-3.5 h-3.5" />
                                <span>Not Resolved?</span>
                              </button>
                            </div>
                          </div>

                          {/* Quick Preset Chips for Faculty Sign-off */}
                          <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                            <span className="text-slate-400 font-mono">Quick Sign-Offs:</span>
                            <button
                              type="button"
                              onClick={() => setVerificationDrafts(prev => ({ ...prev, [ticket.id]: 'Observation & lab manual verified and signed off. Issue resolved.' }))}
                              className="px-2 py-0.5 rounded bg-white dark:bg-aditya-navy-950 hover:bg-slate-100 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 cursor-pointer"
                            >
                              + Record Verified & Signed
                            </button>
                            <button
                              type="button"
                              onClick={() => setVerificationDrafts(prev => ({ ...prev, [ticket.id]: 'Student attended makeup lab session; attendance regularized.' }))}
                              className="px-2 py-0.5 rounded bg-white dark:bg-aditya-navy-950 hover:bg-slate-100 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 cursor-pointer"
                            >
                              + Attendance Regularized
                            </button>
                            <button
                              type="button"
                              onClick={() => setVerificationDrafts(prev => ({ ...prev, [ticket.id]: 'Project sprint deliverable defended successfully with team.' }))}
                              className="px-2 py-0.5 rounded bg-white dark:bg-aditya-navy-950 hover:bg-slate-100 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 cursor-pointer"
                            >
                              + Milestone Defended
                            </button>
                            <button
                              type="button"
                              onClick={() => setVerificationDrafts(prev => ({ ...prev, [ticket.id]: 'Student apologized and signed conduct agreement in department office.' }))}
                              className="px-2 py-0.5 rounded bg-white dark:bg-aditya-navy-950 hover:bg-slate-100 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 cursor-pointer"
                            >
                              + Conduct Satisfactory
                            </button>
                          </div>

                          {/* Optional Reopen Prompt when student still hasn't complied */}
                          {isReopenOpen && (
                            <div className="pt-2 mt-2 border-t border-amber-300 dark:border-amber-700 animate-in fade-in">
                              <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300 block mb-1">
                                Explain why this issue is not yet resolved:
                              </span>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  placeholder="e.g. Student brought incomplete manual; Week 5 experiment still missing."
                                  value={rDraft}
                                  onChange={(e) => setReopenDrafts(prev => ({ ...prev, [ticket.id]: e.target.value }))}
                                  className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-aditya-navy-950 border border-rose-300 dark:border-rose-700 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleReopenTicketClick(ticket.id)}
                                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shrink-0 cursor-pointer"
                                >
                                  Reopen Ticket to Proctor
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Verified Audit Trail Box (When Formally Verified) */}
                      {isVerified && (
                        <div className="mt-3 p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 text-xs">
                          <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 font-bold mb-1">
                            <span className="flex items-center gap-1.5 font-mono">
                              <FileCheck className="w-4 h-4 text-emerald-600" />
                              <span>Verified & Signed Off by Faculty: {ticket.facultyVerifiedBy || ticket.facultyName}</span>
                            </span>
                            <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400">
                              {ticket.facultyVerifiedAt || 'Verified'}
                            </span>
                          </div>
                          <p className="text-emerald-900 dark:text-emerald-200 mt-0.5 leading-relaxed font-medium pl-5">
                            &ldquo;{ticket.facultyVerificationRemarks || 'Student compliance verified; case closed.'}&rdquo;
                          </p>
                        </div>
                      )}

                      {/* Open State Explainer */}
                      {isOpen && (
                        <div className="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-[#004B87] dark:text-aditya-gold shrink-0" />
                            <span className="text-slate-700 dark:text-slate-300">
                              This complaint is currently assigned to Proctor <strong>{ticket.proctorName}</strong>. You will be notified here once the proctor records remediation.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleWhatsAppProctor(ticket)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-bold text-[11px] shrink-0 flex items-center gap-1"
                          >
                            <MessageCircle className="w-3 h-3 text-emerald-600" />
                            <span>WhatsApp Proctor</span>
                          </button>
                        </div>
                      )}

                    </div>
                  );
                })}

                {facultyDeskTickets.length === 0 && (
                  <div className="p-12 text-center rounded-2xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 space-y-3">
                    <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                    <h4 className="text-base font-black text-slate-900 dark:text-white">
                      {verificationFilter === 'AWAITING'
                        ? 'No proctor solutions currently awaiting faculty verification!'
                        : 'No escalation tickets matching this filter.'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                      {verificationFilter === 'AWAITING'
                        ? 'Whenever a Proctor resolves an infraction, it will appear here for the complainant faculty to verify and close.'
                        : 'Use the filter pills above to review other tickets.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* SUB-VIEW 2: STUDENT DIRECTORY (BROWSE & RAISE) */
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Search & Filter Bar */}
              <div className="p-4 rounded-2xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                {/* Search Input */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search students by roll, name, section, proctor, or room (e.g. 24B11AI005, Pushpanjali, Room 304)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#004B87]"
                  />
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                  <button
                    onClick={() => setFilterMode('ALL')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                      filterMode === 'ALL'
                        ? 'bg-[#004B87] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    All ({students.length.toLocaleString()})
                  </button>

                  <button
                    onClick={() => setFilterMode('HAS_TICKETS')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                      filterMode === 'HAS_TICKETS'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Open Tickets ({openTickets.length})</span>
                  </button>

                  <button
                    onClick={() => setFilterMode('ATTENDANCE_SHORTAGE')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                      filterMode === 'ATTENDANCE_SHORTAGE'
                        ? 'bg-amber-500 text-aditya-navy-950 shadow-xs font-black'
                        : 'bg-slate-100 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    Attendance &lt;75%
                  </button>

                  <button
                    onClick={() => setFilterMode('SEM_IV')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                      filterMode === 'SEM_IV'
                        ? 'bg-[#004B87] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {semesterYearLabel('IV')}
                  </button>

                  <button
                    onClick={() => setFilterMode('SEM_VI')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                      filterMode === 'SEM_VI'
                        ? 'bg-[#004B87] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {semesterYearLabel('VI')}
                  </button>
                </div>
              </div>

              {/* Student Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredStudents.slice(0, 48).map((student) => {
                  const studentOpenTickets = getStudentOpenTickets(student.rollNo);
                  const isShortage = student.overallAttendance < 75;
                  const hasOpenTicket = studentOpenTickets.length > 0;

                  return (
                    <div
                      key={student.rollNo}
                      onClick={() => handleOpenStudentDrawer(student)}
                      className={`group rounded-2xl border p-4 transition-all duration-200 cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                        hasOpenTicket
                          ? 'bg-white dark:bg-aditya-navy-900 border-rose-300 dark:border-rose-900/60 shadow-sm hover:border-rose-500'
                          : 'bg-white dark:bg-aditya-navy-900 border-slate-200 dark:border-slate-800 hover:border-aditya-gold/70 hover:shadow-md'
                      }`}
                    >
                      {/* Top Accent Strip for students with open tickets */}
                      {hasOpenTicket && (
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 to-amber-500" />
                      )}

                      <div>
                        {/* Top: Student Header & Status Badges */}
                        <div className="flex items-start justify-between gap-2 mb-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 overflow-hidden font-bold text-xs text-[#004B87] dark:text-aditya-gold">
                              {student.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-xs font-black text-slate-900 dark:text-white truncate group-hover:text-[#004B87] dark:group-hover:text-aditya-gold transition-colors">
                                {student.name}
                              </h4>
                              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 font-bold block truncate">
                                {student.rollNo} • {student.section}
                              </span>
                            </div>
                          </div>

                          {/* Ticket Indicator Pill */}
                          {hasOpenTicket ? (
                            <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold shrink-0 animate-pulse">
                              🚨 {studentOpenTickets.length} Open
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800 text-[10px] font-mono font-bold shrink-0">
                              ✓ Clear
                            </span>
                          )}
                        </div>

                        {/* Mid Row: Room & Live Network Location */}
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 my-2 font-mono">
                          <Building className="w-3.5 h-3.5 text-aditya-gold shrink-0" />
                          <span className="truncate">Rm {student.assignedRoom} • {student.networkLocation.split('(')[0]}</span>
                        </div>

                        {/* Attendance & Standing */}
                        <div className="flex items-center justify-between text-xs py-2 px-2.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800/80 my-2">
                          <span className="text-slate-600 dark:text-slate-400 text-[11px]">
                            Attendance: <strong className={isShortage ? 'text-rose-600' : 'text-emerald-600'}>{student.overallAttendance}%</strong>
                          </span>
                          <span className="text-slate-600 dark:text-slate-400 text-[11px]">
                            CGPA: <strong className="font-mono text-aditya-gold-dark dark:text-aditya-gold">{student.cgpa}</strong>
                          </span>
                        </div>

                        {/* Mentor Allocation */}
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80 pt-2 flex items-center justify-between">
                          <span className="truncate font-medium">Proctor: <strong className="text-slate-700 dark:text-slate-300">{student.proctor.name.split(' ')[0]} {student.proctor.name.split(' ')[1] || ''}</strong></span>
                          <span className="text-[10px] font-mono text-aditya-gold shrink-0">{student.proctor.cabin.split(',')[0]}</span>
                        </div>
                      </div>

                      {/* Bottom Action Strip */}
                      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenRaiseTicketForStudent(student);
                          }}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors flex items-center justify-center gap-1 border border-rose-200 dark:border-rose-900/60"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Raise Ticket</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenStudentDrawer(student);
                          }}
                          className="py-1.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-950 dark:hover:bg-aditya-navy-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors flex items-center gap-1"
                        >
                          <span>History</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredStudents.length > 48 && (
                <div className="text-center p-3 text-xs text-slate-500 font-mono">
                  Showing top 48 of {filteredStudents.length} matching students. Use the search bar above to narrow down.
                </div>
              )}

              {filteredStudents.length === 0 && (
                <div className="p-8 text-center rounded-2xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 space-y-2">
                  <Search className="w-8 h-8 text-slate-400 mx-auto" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    No students match your query &ldquo;{searchQuery}&rdquo;
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Try searching by roll numbers like 24B11AI005 (Pushpanjali) or reset the filter pill.
                  </p>
                </div>
              )}
            </div>
          )}

        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. TAB B: PROCTOR DASHBOARD (REVIEW & RESOLVE TICKETS)                    */}
      {/* ========================================================================= */}
      {activeTab === 'PROCTOR' && (
        <div className="space-y-4">
          
          {/* Proctor Filter HUD & Status Controls */}
          <div className="p-4 rounded-2xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            
            {/* Proctor Selector Dropdown */}
            <div className="flex items-center gap-2 flex-1">
              <User className="w-4 h-4 text-[#004B87] dark:text-aditya-gold shrink-0" />
              <div className="flex-1">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500 dark:text-slate-400 block">
                  Filter by Proctor Mentor:
                </span>
                <select
                  value={selectedProctorFilter}
                  onChange={(e) => setSelectedProctorFilter(e.target.value)}
                  className="w-full mt-0.5 p-1.5 rounded-lg bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="ALL">All Proctors ({proctorList.length} Mentors)</option>
                  {proctorList.map(p => (
                    <option key={p.name} value={p.name}>
                      {p.name} ({p.cabin})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Status Filter Buttons */}
            <div className="flex items-center gap-2 self-stretch md:self-end">
              <button
                onClick={() => setProctorStatusFilter('OPEN')}
                className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  proctorStatusFilter === 'OPEN'
                    ? 'bg-rose-600 text-white shadow-xs font-black'
                    : 'bg-slate-100 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300'
                }`}
              >
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Open / Action Required ({openTickets.length})</span>
              </button>

              <button
                onClick={() => setProctorStatusFilter('SOLVED')}
                className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  proctorStatusFilter === 'SOLVED'
                    ? 'bg-emerald-600 text-white shadow-xs font-black'
                    : 'bg-slate-100 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Resolved Archive ({solvedTickets.length})</span>
              </button>

              <button
                onClick={() => setProctorStatusFilter('ALL')}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                  proctorStatusFilter === 'ALL'
                    ? 'bg-[#004B87] text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-aditya-navy-950 text-slate-700 dark:text-slate-300'
                }`}
              >
                All ({tickets.length})
              </button>
            </div>

          </div>

          {/* Tickets List */}
          <div className="space-y-3.5">
            {filteredTickets.map((ticket) => {
              const isOpen = ticket.status === 'OPEN';
              const isVerified = ticket.status === 'VERIFIED' || (ticket.status === 'SOLVED' && ticket.facultyVerified);
              const draftRemark = resolutionDrafts[ticket.id] || '';

              return (
                <div
                  key={ticket.id}
                  className={`rounded-2xl border p-5 transition-all shadow-xs ${
                    isOpen
                      ? 'bg-white dark:bg-aditya-navy-900 border-rose-300 dark:border-rose-900/60 shadow-sm'
                      : isVerified
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800'
                      : 'bg-slate-50/70 dark:bg-aditya-navy-950/70 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {/* Top Bar: Ticket Number, Urgency, Status, and Timestamp */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-black px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-aditya-navy-950 text-[#004B87] dark:text-aditya-gold border border-slate-200 dark:border-slate-800">
                        #{ticket.ticketNumber}
                      </span>

                      {isOpen ? (
                        <span className="flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-mono animate-pulse">
                          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                          <span>ACTION REQUIRED</span>
                        </span>
                      ) : isVerified ? (
                        <span className="flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-mono">
                          <CheckCircle2 className="w-3 h-3 text-white" />
                          <span>VERIFIED & CLOSED BY FACULTY</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-500 text-aditya-navy-950 font-mono">
                          <Clock className="w-3 h-3" />
                          <span>SOLVED • PENDING FACULTY SIGN-OFF</span>
                        </span>
                      )}

                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md font-mono ${
                        ticket.urgency === 'URGENT'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300'
                          : ticket.urgency === 'MEDIUM'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                          : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300'
                      }`}>
                        {ticket.urgency === 'URGENT' ? '🔴 High Urgency' : ticket.urgency === 'MEDIUM' ? '🟡 Medium' : '🔵 Low'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{ticket.timestamp}</span>
                    </div>
                  </div>

                  {/* Student & Proctor Identity Split */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 py-3.5 border-b border-slate-200 dark:border-slate-800">
                    {/* Student Info */}
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                        Affected Student Ward:
                      </span>
                      <h4 className="text-base font-black text-slate-900 dark:text-white leading-tight">
                        {ticket.studentName}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        Roll: <strong className="font-mono text-[#004B87] dark:text-aditya-gold">{ticket.studentRoll}</strong> • {ticket.studentSection} • {ticket.studentRoom}
                      </p>
                    </div>

                    {/* Proctor & Reporting Faculty */}
                    <div className="md:border-l md:border-slate-200 dark:md:border-slate-800 md:pl-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Assigned Mentor (Proctor):
                        </span>
                        <span className="text-[10px] font-mono text-[#004B87] dark:text-aditya-gold font-bold">
                          {ticket.proctorCabin.split(',')[0]}
                        </span>
                      </div>
                      <p className="text-xs font-black text-[#004B87] dark:text-aditya-gold-light mt-0.5">
                        {ticket.proctorName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        Escalated by: <strong className="text-slate-800 dark:text-slate-200">{ticket.facultyName}</strong> {ticket.facultyDesignation ? `(${ticket.facultyDesignation})` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Categories Tags */}
                  <div className="py-3">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">
                      Infraction Tags:
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {ticket.categories.map((catKey) => {
                        const cat = ICP_CATEGORIES[catKey];
                        return (
                          <span
                            key={catKey}
                            className={`text-xs font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
                              cat ? `${cat.bgClass} ${cat.colorClass} ${cat.borderClass}` : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            <span className="text-sm">{cat?.emoji || '⚠️'}</span>
                            <span>{cat?.label || catKey}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Faculty Remark / Description */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-xs">
                    <span className="text-[10px] font-mono uppercase font-bold text-slate-500 dark:text-slate-400 block mb-1">
                      Faculty Incident Observation:
                    </span>
                    <p className="text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                      &ldquo;{ticket.description}&rdquo;
                    </p>
                  </div>

                  {/* Resolution Flow for Open Tickets */}
                  {isOpen ? (
                    <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Proctor Action Taken / Resolution Remarks:</span>
                        </label>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                          Mandatory to resolve
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          placeholder="e.g. Counselled the student in Cabin 304; pending lab record verified and signed off on 23-09-2026..."
                          value={draftRemark}
                          onChange={(e) => setResolutionDrafts(prev => ({ ...prev, [ticket.id]: e.target.value }))}
                          className="flex-1 px-3 py-2 bg-slate-50 dark:bg-aditya-navy-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />

                        <button
                          type="button"
                          onClick={() => handleResolveTicketClick(ticket.id)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs shadow-xs flex items-center justify-center gap-1.5 transition-all shrink-0 cursor-pointer"
                          title="Mark this ticket as resolved and send to complaining faculty for verification"
                        >
                          <Check className="w-4 h-4 stroke-[3]" />
                          <span>✓ Mark Ticket Solved</span>
                        </button>
                      </div>

                      {/* Quick preset chips */}
                      <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                        <span className="text-slate-400 font-mono">Quick templates:</span>
                        <button
                          type="button"
                          onClick={() => setResolutionDrafts(prev => ({ ...prev, [ticket.id]: 'Counselled student in Cabin; record submitted and verified.' }))}
                          className="px-2 py-0.5 rounded bg-slate-100 dark:bg-aditya-navy-950 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 cursor-pointer"
                        >
                          + Record Verified
                        </button>
                        <button
                          type="button"
                          onClick={() => setResolutionDrafts(prev => ({ ...prev, [ticket.id]: 'Contacted parents; student attended mandatory remedial lecture.' }))}
                          className="px-2 py-0.5 rounded bg-slate-100 dark:bg-aditya-navy-950 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 cursor-pointer"
                        >
                          + Parents Contacted
                        </button>
                        <button
                          type="button"
                          onClick={() => setResolutionDrafts(prev => ({ ...prev, [ticket.id]: 'Warning issued regarding classroom conduct; behavioral agreement signed.' }))}
                          className="px-2 py-0.5 rounded bg-slate-100 dark:bg-aditya-navy-950 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 cursor-pointer"
                        >
                          + Conduct Agreement
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Resolved Archive Footprint */
                    <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 text-xs">
                        <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 font-bold mb-1">
                          <span className="flex items-center gap-1.5 font-mono">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>Proctor Action by {ticket.resolvedBy || ticket.proctorName}:</span>
                          </span>
                          <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400">
                            {ticket.resolvedAt || 'Resolved'}
                          </span>
                        </div>
                        <p className="text-emerald-900 dark:text-emerald-200 mt-0.5 leading-relaxed">
                          &ldquo;{ticket.resolutionRemarks || 'Remediated successfully.'}&rdquo;
                        </p>
                      </div>

                      {/* Verification Status for the Proctor */}
                      <div className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                        isVerified
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                          : 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                      }`}>
                        <div className="flex items-center gap-2">
                          {isVerified ? (
                            <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-4 h-4 text-amber-600 shrink-0 animate-pulse" />
                          )}
                          <div className="text-[11px] leading-tight">
                            {isVerified ? (
                              <span>
                                <strong>Verified & Closed by Faculty:</strong> {ticket.facultyVerifiedBy || ticket.facultyName} on {ticket.facultyVerifiedAt || 'Recently'}. Remarks: &ldquo;{ticket.facultyVerificationRemarks || 'Satisfactory'}&rdquo;
                              </span>
                            ) : (
                              <span>
                                <strong>Awaiting Faculty Verification:</strong> Dispatched to {ticket.facultyName} for final student compliance sign-off.
                              </span>
                            )}
                          </div>
                        </div>

                        {!isVerified && (
                          <span className="px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-100 font-mono text-[10px] font-bold shrink-0">
                            Pending Complainant Sign-Off
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              );
            })}

            {filteredTickets.length === 0 && (
              <div className="p-12 text-center rounded-2xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <h4 className="text-base font-black text-slate-900 dark:text-white">
                  All students under proctor care are in good standing!
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  {selectedProctorFilter === 'ALL'
                    ? 'No outstanding open escalation tickets in the Intensive Care Proctoring queue.'
                    : `No open tickets assigned to ${selectedProctorFilter}.`}
                </p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MODALS: STUDENT DETAIL DRAWER & RAISE TICKET FORM                      */}
      {/* ========================================================================= */}
      <IcpStudentDetailModal
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedStudentForDrawer(null);
        }}
        student={selectedStudentForDrawer}
        tickets={tickets}
        onOpenRaiseTicket={() => {
          setSelectedStudentForTicket(selectedStudentForDrawer);
          setIsDrawerOpen(false);
          setIsRaiseModalOpen(true);
        }}
        onVerifyTicket={onVerifyTicket}
      />

      <IcpRaiseTicketModal
        isOpen={isRaiseModalOpen}
        onClose={() => {
          setIsRaiseModalOpen(false);
          setSelectedStudentForTicket(null);
        }}
        student={selectedStudentForTicket}
        currentUser={currentUser}
        onSubmitTicket={onAddTicket}
      />

    </div>
  );
};
