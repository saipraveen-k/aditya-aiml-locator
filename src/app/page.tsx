'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Student, WeekdayKey } from '@/types/institutional';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import {
  detectSemesterStudentPeriod,
  getKolkataNowSnapshot,
} from '@/lib/timetable/engine';
import { findExactStaffMember, findStudentInRoster, searchStaffMembers } from '@/lib/search/institutionalSearch';
import { Header, WorkspaceId } from '@/components/Header';
import { SearchCommandCenter } from '@/components/SearchCommandCenter';
import { LocationCard } from '@/components/LocationCard';
import { AttendanceAnalytics } from '@/components/AttendanceAnalytics';
import { DiscrepancyCard } from '@/components/DiscrepancyCard';
import { NotifyProctorModal } from '@/components/NotifyProctorModal';
import { TimetableModal } from '@/components/TimetableModal';
import { ClassSnapshotModal } from '@/components/ClassSnapshotModal';
import { DossierModal } from '@/components/DossierModal';
import StaffDirectoryModal from '@/components/StaffDirectoryModal';
import DetentionAlertModal from '@/components/DetentionAlertModal';
import ProctorStudentCommModal from '@/components/ProctorStudentCommModal';
import { CustomCursor } from '@/components/CustomCursor';
import { LoginPage } from '@/components/LoginPage';
import { StaffLocatorWorkspace } from '@/components/staff/StaffLocatorWorkspace';
import { AttendanceIntelligenceWorkspace } from '@/components/shared/AttendanceIntelligenceWorkspace';
import { InstitutionalDirectoryWorkspace } from '@/components/shared/InstitutionalDirectoryWorkspace';
import { ShieldCheck, HeartPulse, LogOut, Loader2, Users } from 'lucide-react';
import { IcpWorkspace } from '@/components/icp/IcpWorkspace';
import { IcpToast, ToastMessage } from '@/components/icp/IcpToast';
import { RoleDashboardBanner } from '@/components/RoleDashboardBanner';
import {
  IcpTicket,
  loadIcpTickets,
  saveIcpTickets,
  generateNextTicketNumber,
  mapDbTicketToUiTicket,
} from '@/data/icpTickets';

export default function Home() {
  const {
    currentUser,
    isLoadingAuth,
    isLoadingData,
    dbConfigured,
    students,
    staffList,
    sections,
    logout,
    switchRole,
    logAuditAction,
    refreshAuditLogs,
    dataError,
    reloadData,
    notice,
    dismissNotice,
  } = useInstitutionalData();

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [currentPeriodId, setCurrentPeriodId] = useState<string>('S1');
  const [selectedDay, setSelectedDay] = useState<WeekdayKey>('Mon');
  const [isLiveAutoMode, setIsLiveAutoMode] = useState<boolean>(true);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [staffQuery, setStaffQuery] = useState<string>('');
  // Advances in live mode so period, staff and countdown views follow the IST clock
  const [clockTick, setClockTick] = useState<number>(0);

  // Command Center Multi-Workspace State
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>('LOCATOR');
  const [icpTickets, setIcpTickets] = useState<IcpTicket[]>([]);
  const [activeToast, setActiveToast] = useState<ToastMessage | null>(null);

  // Modals State
  const [isNotifyModalOpen, setIsNotifyModalOpen] = useState(false);
  const [isTimetableModalOpen, setIsTimetableModalOpen] = useState(false);
  const [isClassSnapshotOpen, setIsClassSnapshotOpen] = useState(false);
  const [isDossierModalOpen, setIsDossierModalOpen] = useState(false);
  const [isStaffDirectoryOpen, setIsStaffDirectoryOpen] = useState(false);
  const [isDetentionModalOpen, setIsDetentionModalOpen] = useState(false);
  const [detentionTargetStudent, setDetentionTargetStudent] = useState<Student | null>(null);
  const [isProctorCommModalOpen, setIsProctorCommModalOpen] = useState(false);
  const [proctorCommTargetStudent, setProctorCommTargetStudent] = useState<Student | null>(null);

  const fetchSharedIcpTickets = React.useCallback(async () => {
    try {
      const tickets = new Map<string, IcpTicket>();
      let failure: string | null = null;
      for (let page = 1, totalPages = 1; page <= totalPages; page++) {
        const res = await fetch(`/api/icp/tickets?limit=100&page=${page}`, { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) {
          failure = data.error || 'Could not load shared ICP tickets from MongoDB.';
          break;
        }
        for (const item of data.items || []) {
          const ticket = mapDbTicketToUiTicket(item);
          tickets.set(ticket.id, ticket);
        }
        totalPages = data.totalPages || 1;
      }
      if (failure) {
        setActiveToast({
          id: `toast_${Date.now()}`,
          type: 'INFO',
          title: 'Shared ICP Database Unavailable',
          message: failure,
        });
        return;
      }
      setIcpTickets(Array.from(tickets.values()));
    } catch {
      setActiveToast({
        id: `toast_${Date.now()}`,
        type: 'INFO',
        title: 'ICP Sync Error',
        message: 'Network error communicating with MongoDB ICP endpoint.',
      });
    }
  }, []);

  // Only the most recent message is shown, whichever source it came from
  useEffect(() => {
    if (notice) setActiveToast(null);
  }, [notice]);
  useEffect(() => {
    if (activeToast) dismissNotice();
  }, [activeToast, dismissNotice]);

  // Hydrate ICP tickets from MongoDB when configured, or localStorage in read-only demo mode
  useEffect(() => {
    if (!currentUser) {
      setIcpTickets([]);
      return;
    }
    if (dbConfigured) {
      void fetchSharedIcpTickets();
    } else {
      setIcpTickets(loadIcpTickets());
    }
  }, [currentUser, dbConfigured, fetchSharedIcpTickets]);

  // Sync default selectedStudent & IST live snapshot
  useEffect(() => {
    const snap = getKolkataNowSnapshot();
    if (isLiveAutoMode) {
      setSelectedDay(snap.isSunday ? 'Mon' : snap.dayKey);
      if (snap.activeSlot) {
        setCurrentPeriodId(snap.activeSlot.id);
      }
    }
  }, [isLiveAutoMode, clockTick]);

  useEffect(() => {
    if (!isLiveAutoMode) return;
    const timer = setInterval(() => setClockTick((n) => n + 1), 30_000);
    return () => clearInterval(timer);
  }, [isLiveAutoMode]);

  useEffect(() => {
    if (!currentUser || students.length === 0) {
      setSelectedStudent(null);
      return;
    }

    if (currentUser.role === 'PROCTOR' && currentUser.assignedWardRollNos?.length) {
      const wardPool = students.filter((s) =>
        currentUser.assignedWardRollNos!.includes(s.rollNo)
      );
      if (wardPool.length > 0) {
        setSelectedStudent((prev) =>
          prev && wardPool.some((w) => w.rollNo === prev.rollNo) ? prev : wardPool[0]
        );
        return;
      }
    }

    setSelectedStudent((prev) =>
      prev && students.some((s) => s.rollNo === prev.rollNo)
        ? prev
        : // Open on a student whose schedule can be shown; some have no section assigned yet
          students.find((s) => sections.some((sec) => sec.semester === s.semester && sec.ttCode === s.ttCode)) ||
          students[0]
    );
  }, [currentUser, students, sections]);

  // Same rule and scope as the Critical Detention Hub: below 60%, own wards only for proctors
  const detainedCount = useMemo(() => {
    const wards = currentUser?.role === 'PROCTOR' ? new Set(currentUser.assignedWardRollNos || []) : null;
    return students.filter((s) => s.overallAttendance < 60 && (!wards || wards.has(s.rollNo))).length;
  }, [students, currentUser]);

  const openIcpTicketsCount = useMemo(
    () => icpTickets.filter((t) => t.status === 'OPEN').length,
    [icpTickets]
  );

  const handleLogout = async () => {
    await logout();
    setActiveToast(null);
    dismissNotice();
    setSelectedStudent(null);
    setActiveWorkspace('LOCATOR');
    setSearchError(null);
  };

  const handleToggleRole = async () => {
    if (!currentUser) return;
    const targetRole = currentUser.role === 'ADMIN' ? 'PROCTOR' : 'ADMIN';
    await switchRole(targetRole);
  };

  // ICP Ticket Dispatch & Resolution Handlers
  const handleAddIcpTicket = async (
    ticketData: Omit<IcpTicket, 'id' | 'ticketNumber' | 'timestamp' | 'createdDate' | 'status'>
  ) => {
    if (dbConfigured) {
      try {
        const res = await fetch('/api/icp/tickets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentRollNo: ticketData.studentRoll,
            categories: ticketData.categories,
            description: ticketData.description,
            priority: ticketData.urgency,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setActiveToast({
            id: `toast_${Date.now()}`,
            type: 'INFO',
            title: 'Ticket Creation Rejected',
            message: data.error || 'Database write rejected.',
          });
          return;
        }
        const saved = mapDbTicketToUiTicket(data.ticket);
        setIcpTickets((prev) => [saved, ...prev]);
        void refreshAuditLogs();
        setActiveToast({
          id: `toast_${Date.now()}`,
          type: 'DISPATCH',
          title: `Escalation Ticket #${saved.ticketNumber} Saved`,
          message: `Ticket #${saved.ticketNumber} committed to MongoDB (${data.transactional ? 'ACID transaction' : 'atomic write'}) for ${saved.studentName}.`,
          ticketNumber: saved.ticketNumber,
        });
      } catch {
        setActiveToast({
          id: `toast_${Date.now()}`,
          type: 'INFO',
          title: 'Database Write Failed',
          message: 'Failed to reach MongoDB server while creating ticket.',
        });
      }
      return;
    }

    const nextTicketNumber = generateNextTicketNumber(icpTickets);
    const now = new Date();
    const timestamp =
      now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' ' +
      now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    const newTicket: IcpTicket = {
      ...ticketData,
      id: `tk_${Date.now()}`,
      createdByUserId: currentUser?.id,
      ticketNumber: nextTicketNumber,
      status: 'OPEN',
      timestamp,
      createdDate: now.toISOString(),
    };

    const updated = [newTicket, ...icpTickets];
    setIcpTickets(updated);
    saveIcpTickets(updated);
    void logAuditAction(
      'ICP_TICKET_CREATED',
      newTicket.studentRoll,
      `Ticket #${nextTicketNumber} (${newTicket.categories.join(', ')})`
    );

    setActiveToast({
      id: `toast_${Date.now()}`,
      type: 'DISPATCH',
      title: `Escalation Ticket #${nextTicketNumber} Created`,
      message: `Ticket #${nextTicketNumber} dispatched to Proctor ${newTicket.proctorName} for student ${newTicket.studentName} (${newTicket.studentRoll}).`,
      ticketNumber: nextTicketNumber,
    });
  };

  const handleResolveIcpTicket = async (ticketId: string, resolutionRemarks: string) => {
    const existing = icpTickets.find((t) => t.id === ticketId);
    if (dbConfigured && existing) {
      try {
        const res = await fetch(`/api/icp/tickets/${encodeURIComponent(existing.ticketNumber)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'RESOLVE',
            expectedVersion: existing.version ?? 1,
            resolutionRemarks,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 409) void fetchSharedIcpTickets();
          setActiveToast({
            id: `toast_${Date.now()}`,
            type: 'INFO',
            title: res.status === 409 ? 'Concurrent Update Detected' : 'Resolution Failed',
            message: data.error || 'Could not resolve ticket in MongoDB.',
          });
          return;
        }
        const saved = mapDbTicketToUiTicket(data.ticket);
        setIcpTickets((prev) => prev.map((t) => (t.id === ticketId ? saved : t)));
        void refreshAuditLogs();
        setActiveToast({
          id: `toast_${Date.now()}`,
          type: 'RESOLVE',
          title: 'Proctor Resolution Committed',
          message: `Proctor resolution recorded in MongoDB for ${saved.studentName}. Awaiting faculty verification.`,
        });
      } catch {
        setActiveToast({
          id: `toast_${Date.now()}`,
          type: 'INFO',
          title: 'Database Write Failed',
          message: 'Network error saving resolution to MongoDB.',
        });
      }
      return;
    }

    const now = new Date();
    const resolvedAt =
      now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' ' +
      now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    let resolvedStudentName = '';
    let ticketNum = '';

    const updated = icpTickets.map((t) => {
      if (t.id === ticketId) {
        resolvedStudentName = t.studentName;
        ticketNum = t.ticketNumber;
        return {
          ...t,
          status: 'SOLVED' as const,
          resolutionRemarks,
          resolvedAt,
          resolvedBy: currentUser?.name || t.proctorName,
          facultyVerified: false,
        };
      }
      return t;
    });

    setIcpTickets(updated);
    saveIcpTickets(updated);
    void logAuditAction(
      'ICP_TICKET_RESOLVED',
      ticketNum || ticketId,
      `Resolved for ${resolvedStudentName}`
    );

    setActiveToast({
      id: `toast_${Date.now()}`,
      type: 'RESOLVE',
      title: 'Proctor Resolution Recorded',
      message: `Proctor resolution recorded for ${resolvedStudentName || 'student'}. Awaiting complaining faculty verification sign-off.`,
    });
  };

  const handleVerifyIcpTicket = async (ticketId: string, facultyVerificationRemarks: string) => {
    const existing = icpTickets.find((t) => t.id === ticketId);
    if (dbConfigured && existing) {
      try {
        const res = await fetch(`/api/icp/tickets/${encodeURIComponent(existing.ticketNumber)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'VERIFY',
            expectedVersion: existing.version ?? 1,
            verificationRemarks: facultyVerificationRemarks || 'Verified with satisfaction. Case closed.',
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 409) void fetchSharedIcpTickets();
          setActiveToast({
            id: `toast_${Date.now()}`,
            type: 'INFO',
            title: res.status === 409 ? 'Concurrent Update Detected' : 'Verification Failed',
            message: data.error || 'Could not verify ticket in MongoDB.',
          });
          return;
        }
        const saved = mapDbTicketToUiTicket(data.ticket);
        setIcpTickets((prev) => prev.map((t) => (t.id === ticketId ? saved : t)));
        void refreshAuditLogs();
        setActiveToast({
          id: `toast_${Date.now()}`,
          type: 'RESOLVE',
          title: `Ticket #${saved.ticketNumber} Verified & Closed`,
          message: `Faculty verification committed in MongoDB for ${saved.studentName}.`,
          ticketNumber: saved.ticketNumber,
        });
      } catch {
        setActiveToast({
          id: `toast_${Date.now()}`,
          type: 'INFO',
          title: 'Database Write Failed',
          message: 'Network error verifying ticket in MongoDB.',
        });
      }
      return;
    }

    const now = new Date();
    const verifiedAt =
      now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' ' +
      now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    let ticketNum = '';
    let studentName = '';

    const updated = icpTickets.map((t) => {
      if (t.id === ticketId) {
        ticketNum = t.ticketNumber;
        studentName = t.studentName;
        return {
          ...t,
          status: 'VERIFIED' as const,
          facultyVerified: true,
          facultyVerifiedBy: currentUser?.name || t.facultyName,
          facultyVerifiedAt: verifiedAt,
          facultyVerificationRemarks:
            facultyVerificationRemarks || 'Verified with satisfaction. Case closed.',
        };
      }
      return t;
    });

    setIcpTickets(updated);
    saveIcpTickets(updated);
    void logAuditAction(
      'ICP_TICKET_VERIFIED',
      ticketNum || ticketId,
      `Verified closed for ${studentName}`
    );

    setActiveToast({
      id: `toast_${Date.now()}`,
      type: 'RESOLVE',
      title: `Ticket #${ticketNum} Verified & Closed`,
      message: `Faculty verification complete for ${studentName}. The issue is formally confirmed solved and archived.`,
      ticketNumber: ticketNum,
    });
  };

  const handleReopenIcpTicket = async (ticketId: string, reopenReason: string) => {
    const existing = icpTickets.find((t) => t.id === ticketId);
    if (dbConfigured && existing) {
      try {
        const res = await fetch(`/api/icp/tickets/${encodeURIComponent(existing.ticketNumber)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'REOPEN',
            expectedVersion: existing.version ?? 1,
            reopenReason: reopenReason || 'Issue persists; student has not yet fulfilled requirements.',
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 409) void fetchSharedIcpTickets();
          setActiveToast({
            id: `toast_${Date.now()}`,
            type: 'INFO',
            title: res.status === 409 ? 'Concurrent Update Detected' : 'Reopen Failed',
            message: data.error || 'Could not reopen ticket in MongoDB.',
          });
          return;
        }
        const saved = mapDbTicketToUiTicket(data.ticket);
        setIcpTickets((prev) => prev.map((t) => (t.id === ticketId ? saved : t)));
        void refreshAuditLogs();
        setActiveToast({
          id: `toast_${Date.now()}`,
          type: 'DISPATCH',
          title: `Ticket #${saved.ticketNumber} Reopened`,
          message: `Ticket #${saved.ticketNumber} reopened in MongoDB and returned to Proctor ${saved.proctorName}.`,
          ticketNumber: saved.ticketNumber,
        });
      } catch {
        setActiveToast({
          id: `toast_${Date.now()}`,
          type: 'INFO',
          title: 'Database Write Failed',
          message: 'Network error reopening ticket in MongoDB.',
        });
      }
      return;
    }

    const now = new Date();
    const reopenedAt =
      now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' ' +
      now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    let ticketNum = '';
    let proctorName = '';

    const updated = icpTickets.map((t) => {
      if (t.id === ticketId) {
        ticketNum = t.ticketNumber;
        proctorName = t.proctorName;
        return {
          ...t,
          status: 'OPEN' as const,
          facultyVerified: false,
          reopenedAt,
          reopenedBy: currentUser?.name || t.facultyName,
          reopenReason:
            reopenReason || 'Issue persists; student has not yet fulfilled requirements.',
        };
      }
      return t;
    });

    setIcpTickets(updated);
    saveIcpTickets(updated);
    void logAuditAction(
      'ICP_TICKET_REOPENED',
      ticketNum || ticketId,
      `Reopened: ${reopenReason || 'Issue persists'}`
    );

    setActiveToast({
      id: `toast_${Date.now()}`,
      type: 'DISPATCH',
      title: `Ticket #${ticketNum} Reopened to Proctor`,
      message: `Ticket #${ticketNum} returned to Proctor ${proctorName} with feedback: "${reopenReason || 'Student has not fulfilled requirements'}"`,
      ticketNumber: ticketNum,
    });
  };

  // Search logic against dynamic normalized student master
  const handleSearch = (query: string) => {
    const match = findStudentInRoster(students, query);
    if (match) {
      setSelectedStudent(match);
      setSearchError(null);
      setActiveWorkspace('LOCATOR');
    } else {
      setSearchError(
        `No student record found for "${query}". Try a roll number (e.g., ${students[0]?.rollNo}), a student name, or a section (e.g., ${students[0]?.semester} ${students[0]?.section}).`
      );
    }
  };

  // Global Quick Search from Command Center Header (resolves Student OR jumps to Staff Locator)
  const handleGlobalQuickSearch = (query: string) => {
    if (findExactStaffMember(staffList, query)) {
      setStaffQuery(query.trim());
      setActiveWorkspace('STAFF');
      return;
    }

    const studentMatch = findStudentInRoster(students, query);
    if (studentMatch) {
      setSelectedStudent(studentMatch);
      setSearchError(null);
      setActiveWorkspace('LOCATOR');
      return;
    }

    const staffMatches = searchStaffMembers(staffList, query);
    if (staffMatches.length > 0) {
      setStaffQuery(query.trim());
      setActiveWorkspace('STAFF');
      return;
    }

    setActiveWorkspace('LOCATOR');
    setSearchError(
      `No institutional student or staff match found for "${query}".`
    );
  };

  // Loading auth state
  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-[#050608] text-slate-800 dark:text-slate-100 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#004B87] dark:text-aditya-gold" />
        <p className="text-xs font-mono uppercase tracking-widest text-slate-500">
          Verifying Institutional Session...
        </p>
      </div>
    );
  }

  // If user is logged out, show the Login Page
  if (!currentUser) {
    return (
      <>
        <CustomCursor />
        <LoginPage />
      </>
    );
  }

  if (dataError && students.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-[#050608] text-slate-800 dark:text-slate-100 gap-4 p-6 text-center">
        <p className="text-sm font-semibold max-w-md" role="alert">
          {dataError}
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => void reloadData()}
            className="px-4 py-2 rounded-xl bg-[#004B87] hover:bg-[#003B73] text-white text-xs font-bold"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  // Loading institutional datasets after authentication
  if (isLoadingData || !selectedStudent) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-[#050608] text-slate-800 dark:text-slate-100 gap-3 p-6 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#004B87] dark:text-aditya-gold" />
        <p className="text-xs font-mono uppercase tracking-widest text-slate-500">
          Hydrating Aditya AIML Institutional Data (IV & VI Semesters • Staff Schedules)...
        </p>
      </div>
    );
  }

  // Compute semester-aware period resolution for the selected student
  const livePeriod = detectSemesterStudentPeriod(
    sections,
    selectedStudent.semester,
    selectedStudent.ttCode,
    selectedStudent.classCode,
    selectedStudent.assignedRoom,
    {
      simulatedDay: isLiveAutoMode ? undefined : selectedDay,
      simulatedSlotId: isLiveAutoMode ? undefined : currentPeriodId,
    }
  );

  const currentPeriodLabel = livePeriod.isOffDuty
    ? 'Outside working hours'
    : `${livePeriod.periodLabel} (${livePeriod.timeRange} • ${livePeriod.dayName})`;

  const isAbsentOrDiscrepancy =
    selectedStudent.discrepancy.hasDiscrepancy ||
    selectedStudent.overallAttendance < 75;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#050608] text-slate-900 dark:text-slate-100 selection:bg-aditya-gold selection:text-aditya-navy-950 transition-colors duration-300">
      <CustomCursor />

      {/* ICP Notification Toast */}
      <IcpToast
        toast={notice ? { ...notice, type: 'INFO' } : activeToast}
        onDismiss={() => (notice ? dismissNotice() : setActiveToast(null))}
      />

      {/* Persistent Institutional Command Center Header */}
      <Header
        currentPeriodId={currentPeriodId}
        onPeriodChange={(pId) => {
          setCurrentPeriodId(pId);
          setIsLiveAutoMode(false);
        }}
        currentDay={selectedDay}
        onDayChange={(d) => {
          setSelectedDay(d);
          setIsLiveAutoMode(false);
        }}
        isLiveAuto={isLiveAutoMode}
        onToggleLiveAuto={() => setIsLiveAutoMode(!isLiveAutoMode)}
        onOpenClassSnapshot={() => setIsClassSnapshotOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenStaffDirectory={() => setIsStaffDirectoryOpen(true)}
        onOpenDetentionModal={() => {
          setDetentionTargetStudent(null);
          setIsDetentionModalOpen(true);
        }}
        detainedCount={detainedCount}
        onOpenProctorComm={() => {
          setProctorCommTargetStudent(selectedStudent);
          setIsProctorCommModalOpen(true);
        }}
        onToggleRole={handleToggleRole}
        activeWorkspace={activeWorkspace}
        onWorkspaceChange={(workspace) => {
          setStaffQuery('');
          setActiveWorkspace(workspace);
        }}
        openIcpTicketsCount={openIcpTicketsCount}
        onGlobalQuickSearch={handleGlobalQuickSearch}
      />

      {/* Main Content Dashboard */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Dedicated Role Governance Banner (HOD Admin vs Faculty Proctor) */}
        <RoleDashboardBanner
          currentUser={currentUser}
          onLogout={handleLogout}
          onToggleRole={handleToggleRole}
          onSelectStudent={(student) => {
            setSelectedStudent(student);
            setSearchError(null);
            setActiveWorkspace('LOCATOR');
          }}
          selectedStudentRollNo={selectedStudent.rollNo}
          onOpenClassSnapshot={() => setIsClassSnapshotOpen(true)}
          onOpenStaffDirectory={() => setIsStaffDirectoryOpen(true)}
          onOpenDetentionModal={() => {
            setDetentionTargetStudent(null);
            setIsDetentionModalOpen(true);
          }}
          onOpenProctorCommModal={(student) => {
            setProctorCommTargetStudent(student);
            setIsProctorCommModalOpen(true);
          }}
          onSwitchWorkspace={setActiveWorkspace}
          openIcpTicketsCount={openIcpTicketsCount}
        />

        {activeWorkspace === 'STAFF' ? (
          <StaffLocatorWorkspace
            key={staffQuery}
            initialQuery={staffQuery}
            clockTick={clockTick}
            selectedDay={selectedDay}
            selectedSlotId={currentPeriodId}
            isLiveAutoMode={isLiveAutoMode}
            onSelectDay={(d) => {
              setSelectedDay(d);
              setIsLiveAutoMode(false);
            }}
            onSelectSlotId={(slotId) => {
              setCurrentPeriodId(slotId);
              setIsLiveAutoMode(false);
            }}
            onToggleLiveAuto={() => setIsLiveAutoMode(!isLiveAutoMode)}
          />
        ) : activeWorkspace === 'ICP' ? (
          <IcpWorkspace
            currentUser={currentUser}
            tickets={icpTickets}
            onAddTicket={handleAddIcpTicket}
            onResolveTicket={handleResolveIcpTicket}
            onVerifyTicket={handleVerifyIcpTicket}
            onReopenTicket={handleReopenIcpTicket}
          />
        ) : activeWorkspace === 'ATTENDANCE' ? (
          <AttendanceIntelligenceWorkspace
            onSelectStudentInLocator={(student) => {
              setSelectedStudent(student);
              setActiveWorkspace('LOCATOR');
            }}
            onOpenDetentionModal={() => {
              setDetentionTargetStudent(null);
              setIsDetentionModalOpen(true);
            }}
          />
        ) : activeWorkspace === 'DIRECTORY' ? (
          <InstitutionalDirectoryWorkspace
            onSelectStudent={(student) => {
              setSelectedStudent(student);
              setSearchError(null);
              setActiveWorkspace('LOCATOR');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          /* Student Locator & Scheduled Presence Workspace */
          <>
            {/* Quick-Access Hero Strip: Staff Locator + ICP */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-gradient-to-r from-[#004B87]/10 via-sky-500/5 to-aditya-gold/10 border border-[#004B87]/25 dark:border-aditya-navy-700 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#004B87] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black uppercase tracking-wider text-[#004B87] dark:text-sky-300 font-mono">
                        Staff Locator & Free-Hour Intelligence
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {staffList.length} Faculty & Programmers • Period-Wise Tracking • Free-Hour Discovery
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveWorkspace('STAFF')}
                  className="self-stretch sm:self-auto px-4 py-2 rounded-xl bg-[#004B87] hover:bg-[#003B73] text-white font-black text-xs flex items-center justify-center gap-2 shrink-0 transition-all active:scale-95"
                >
                  <span>Open Staff Locator →</span>
                </button>
              </div>

              <div className="rounded-2xl bg-gradient-to-r from-rose-500/10 via-amber-500/10 to-[#004B87]/10 border border-rose-300 dark:border-rose-900/60 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <HeartPulse className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black uppercase tracking-wider text-rose-900 dark:text-rose-300 font-mono">
                        Intensive Care Proctoring (ICP)
                      </span>
                      {openIcpTicketsCount > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white font-mono animate-pulse">
                          {openIcpTicketsCount} Action Required
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Faculty Escalations • Lab Records • Mentor Resolution Hub
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveWorkspace('ICP')}
                  className="self-stretch sm:self-auto px-4 py-2 rounded-xl bg-gradient-to-r from-aditya-gold via-amber-500 to-aditya-gold hover:opacity-95 text-aditya-navy-950 font-black text-xs shadow-gold-sm flex items-center justify-center gap-2 shrink-0 transition-all active:scale-95"
                >
                  <span>Launch ICP Console →</span>
                </button>
              </div>
            </div>

            {/* Command & Search Center */}
            <SearchCommandCenter
              onSearch={handleSearch}
              onSelectStudent={(s) => {
                setSelectedStudent(s);
                setSearchError(null);
              }}
              activeRollNo={selectedStudent.rollNo}
              searchError={searchError}
              currentUser={currentUser}
            />

            {/* Simulated Telemetry Alert Banner */}
            {isAbsentOrDiscrepancy && (
              <div className="animate-fadeIn">
                <DiscrepancyCard
                  student={selectedStudent}
                  onOpenNotifyModal={() => setIsNotifyModalOpen(true)}
                />
              </div>
            )}

            {/* Streamlined Split Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Location & Scheduled Presence (7 cols) */}
              <div className="lg:col-span-7">
                <LocationCard
                  student={selectedStudent}
                  onOpenNotifyModal={() => setIsNotifyModalOpen(true)}
                  onOpenTimetableModal={() => setIsTimetableModalOpen(true)}
                  onOpenDossierModal={() => setIsDossierModalOpen(true)}
                  selectedDay={selectedDay}
                  onSelectDay={(d) => {
                    setSelectedDay(d);
                    setIsLiveAutoMode(false);
                  }}
                  selectedPeriodId={currentPeriodId}
                  onSelectPeriodId={(pId) => {
                    setCurrentPeriodId(pId);
                    setIsLiveAutoMode(false);
                  }}
                  isLiveAutoMode={isLiveAutoMode}
                  onToggleLiveAuto={() => setIsLiveAutoMode(!isLiveAutoMode)}
                  currentUser={currentUser}
                  onOpenProctorCommModal={(s) => {
                    setProctorCommTargetStudent(s);
                    setIsProctorCommModalOpen(true);
                  }}
                  onToggleRole={handleToggleRole}
                />
              </div>

              {/* Right Column: Attendance Analytics & Standing (5 cols) */}
              <div className="lg:col-span-5">
                <AttendanceAnalytics
                  student={selectedStudent}
                  onOpenDetentionModal={(s) => {
                    setDetentionTargetStudent(s);
                    setIsDetentionModalOpen(true);
                  }}
                  currentUser={currentUser}
                  onOpenProctorCommModal={(s) => {
                    setProctorCommTargetStudent(s);
                    setIsProctorCommModalOpen(true);
                  }}
                />
              </div>
            </div>

            {/* Institutional Architecture Transparency Stamp */}
            <div className="rounded-xl bg-white/80 dark:bg-aditya-navy-900/40 border border-slate-200 dark:border-slate-800/80 p-3.5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400 transition-colors shadow-sm">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-aditya-gold shrink-0" />
                <span className="font-semibold text-slate-800 dark:text-slate-300 text-[11px]">
                  Verified Institutional Timetable Engine ({students.length} Students • IV & VI Semesters) • Simulated Telemetry Explicitly Tagged
                </span>
              </div>

              <span className="text-[10px] font-mono text-aditya-gold-dark dark:text-aditya-gold-light">
                TZ: Asia/Kolkata (IST)
              </span>
            </div>
          </>
        )}
      </main>

      {/* Institutional Footer */}
      <footer className="w-full bg-white dark:bg-aditya-navy-950 border-t border-slate-200 dark:border-slate-800/80 py-4 text-center text-xs text-slate-500 transition-colors">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © 2026 <strong>Aditya University</strong> • Department of Artificial Intelligence & Machine Learning
          </span>
          <span className="text-[11px] text-aditya-gold-dark dark:text-aditya-gold font-mono">
            {currentUser.role === 'ADMIN' ? 'HOD Executive Console' : 'Proctor Mentorship Console'}
          </span>
        </div>
      </footer>

      {/* Persistent Floating On-Screen Quick-Logout Badge */}
      <div className="fixed bottom-4 right-4 z-40 flex items-center gap-3 p-2 pl-3.5 rounded-2xl bg-white dark:bg-[#121317] border border-slate-300 dark:border-slate-700 shadow-2xl transition-all">
        <div className="flex items-center gap-2.5">
          <img
            src={currentUser.avatarUrl}
            alt={currentUser.name}
            className="w-8 h-8 rounded-full object-cover border-2 border-aditya-gold shrink-0"
          />
          <div className="text-left leading-tight hidden sm:block">
            <span className="text-xs font-bold text-slate-900 dark:text-white block max-w-[180px] truncate">
              {currentUser.name}
            </span>
            <span className="text-[10px] font-mono text-aditya-gold-dark dark:text-aditya-gold font-bold">
              {currentUser.role === 'ADMIN' ? 'HOD Admin' : 'Faculty Proctor'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider transition-all shadow-sm active:scale-95 cursor-pointer shrink-0"
          title="Sign out of portal and return to login screen"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>

      {/* Interactive Modals */}
      <NotifyProctorModal
        key={selectedStudent.rollNo}
        isOpen={isNotifyModalOpen}
        onClose={() => setIsNotifyModalOpen(false)}
        student={selectedStudent}
        currentPeriodLabel={currentPeriodLabel}
      />

      <TimetableModal
        key={`${selectedStudent.rollNo}-${selectedDay}-${isTimetableModalOpen}`}
        isOpen={isTimetableModalOpen}
        onClose={() => setIsTimetableModalOpen(false)}
        student={selectedStudent}
        activePeriodId={currentPeriodId}
        initialDay={selectedDay}
      />

      <ClassSnapshotModal
        isOpen={isClassSnapshotOpen}
        onClose={() => setIsClassSnapshotOpen(false)}
        onSelectStudent={(student: Student) => {
          setSelectedStudent(student);
          setSearchError(null);
          setActiveWorkspace('LOCATOR');
        }}
        activePeriodLabel={currentPeriodLabel}
      />

      <DossierModal
        isOpen={isDossierModalOpen}
        onClose={() => setIsDossierModalOpen(false)}
        student={selectedStudent}
        periodLabel={currentPeriodLabel}
      />

      <StaffDirectoryModal
        isOpen={isStaffDirectoryOpen}
        onClose={() => setIsStaffDirectoryOpen(false)}
      />

      <DetentionAlertModal
        isOpen={isDetentionModalOpen}
        onClose={() => {
          setIsDetentionModalOpen(false);
          setDetentionTargetStudent(null);
        }}
        targetStudent={detentionTargetStudent}
      />

      <ProctorStudentCommModal
        isOpen={isProctorCommModalOpen}
        onClose={() => {
          setIsProctorCommModalOpen(false);
          setProctorCommTargetStudent(null);
        }}
        student={proctorCommTargetStudent || selectedStudent}
        currentUser={currentUser}
        onSelectStudent={(student) => {
          setSelectedStudent(student);
          setProctorCommTargetStudent(student);
        }}
      />
    </div>
  );
}
