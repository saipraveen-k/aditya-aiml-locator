'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { MOCK_STUDENTS, MOCK_USERS, PERIODS_CONFIG, findStudent, Student, UserAccount, TimetableSlot } from '@/data/mockStudents';
import { detectStudentCurrentPeriod } from '@/data/officialTimetables';
import { Header } from '@/components/Header';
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
import { LoginPage } from '@/components/LoginPage';
import { CustomCursor } from '@/components/CustomCursor';
import { ShieldCheck, HeartPulse, LogOut } from 'lucide-react';
import { IcpWorkspace } from '@/components/icp/IcpWorkspace';
import { IcpToast, ToastMessage } from '@/components/icp/IcpToast';
import { RoleDashboardBanner } from '@/components/RoleDashboardBanner';
import { 
  IcpTicket, 
  loadIcpTickets, 
  saveIcpTickets, 
  generateNextTicketNumber 
} from '@/data/icpTickets';

export default function Home() {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student>(MOCK_STUDENTS[0]);
  const [selectedDay, setSelectedDay] = useState<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'>('Mon');
  const [currentPeriodId, setCurrentPeriodId] = useState<string>('P2');
  const [isLiveAutoMode, setIsLiveAutoMode] = useState<boolean>(true);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Primary Workspace: 'LOCATOR' or 'ICP' (Intensive Care Proctoring)
  const [activeWorkspace, setActiveWorkspace] = useState<'LOCATOR' | 'ICP'>('LOCATOR');
  const [icpTickets, setIcpTickets] = useState<IcpTicket[]>([]);
  const [activeToast, setActiveToast] = useState<ToastMessage | null>(null);

  // Load ICP tickets from localStorage on client mount
  useEffect(() => {
    setIcpTickets(loadIcpTickets());
  }, []);

  const openIcpTicketsCount = useMemo(() => {
    return icpTickets.filter(t => t.status === 'OPEN').length;
  }, [icpTickets]);

  // Modals
  const [isNotifyModalOpen, setIsNotifyModalOpen] = useState(false);
  const [isTimetableModalOpen, setIsTimetableModalOpen] = useState(false);
  const [isClassSnapshotOpen, setIsClassSnapshotOpen] = useState(false);
  const [isDossierModalOpen, setIsDossierModalOpen] = useState(false);
  const [isStaffDirectoryOpen, setIsStaffDirectoryOpen] = useState(false);
  const [isDetentionModalOpen, setIsDetentionModalOpen] = useState(false);
  const [detentionTargetStudent, setDetentionTargetStudent] = useState<Student | null>(null);
  const [isProctorCommModalOpen, setIsProctorCommModalOpen] = useState(false);
  const [proctorCommTargetStudent, setProctorCommTargetStudent] = useState<Student | null>(null);

  const detainedCount = useMemo(() => {
    return MOCK_STUDENTS.filter(s => s.overallAttendance < 60).length;
  }, []);

  // Handle user login
  const handleLogin = (user: UserAccount) => {
    setCurrentUser(user);
    if (user.role === 'PROCTOR') {
      if (user.assignedWardRollNos && user.assignedWardRollNos.length > 0) {
        const ward = MOCK_STUDENTS.find(s => s.rollNo === user.assignedWardRollNos![0]);
        if (ward) setSelectedStudent(ward);
      }
    } else {
      setSelectedStudent(MOCK_STUDENTS[0]);
    }
    setSearchError(null);
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  const handleToggleRole = () => {
    if (!currentUser) return;
    if (currentUser.role === 'ADMIN') {
      const proctor = Object.values(MOCK_USERS).find(u => u.role === 'PROCTOR' && u.name === selectedStudent.proctor.name) || MOCK_USERS.proctor_2248;
      setCurrentUser(proctor);
    } else {
      setCurrentUser(MOCK_USERS.admin);
    }
  };

  // ICP Ticket Dispatch & Resolution Handlers
  const handleAddIcpTicket = (ticketData: Omit<IcpTicket, 'id' | 'ticketNumber' | 'timestamp' | 'createdDate' | 'status'>) => {
    const nextTicketNumber = generateNextTicketNumber(icpTickets);
    const now = new Date();
    const timestamp = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' + now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    
    const newTicket: IcpTicket = {
      ...ticketData,
      id: `tk_${Date.now()}`,
      ticketNumber: nextTicketNumber,
      status: 'OPEN',
      timestamp,
      createdDate: now.toISOString()
    };

    const updated = [newTicket, ...icpTickets];
    setIcpTickets(updated);
    saveIcpTickets(updated);

    setActiveToast({
      id: `toast_${Date.now()}`,
      type: 'DISPATCH',
      title: `Escalation Ticket #${nextTicketNumber} Created`,
      message: `Ticket #${nextTicketNumber} dispatched successfully to Proctor ${newTicket.proctorName} for student ${newTicket.studentName} (${newTicket.studentRoll}).`,
      ticketNumber: nextTicketNumber
    });
  };

  const handleResolveIcpTicket = (ticketId: string, resolutionRemarks: string) => {
    const now = new Date();
    const resolvedAt = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' + now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    let resolvedStudentName = '';

    const updated = icpTickets.map(t => {
      if (t.id === ticketId) {
        resolvedStudentName = t.studentName;
        return {
          ...t,
          status: 'SOLVED' as const,
          resolutionRemarks,
          resolvedAt,
          resolvedBy: currentUser?.name || t.proctorName,
          facultyVerified: false
        };
      }
      return t;
    });

    setIcpTickets(updated);
    saveIcpTickets(updated);

    setActiveToast({
      id: `toast_${Date.now()}`,
      type: 'RESOLVE',
      title: 'Proctor Resolution Recorded',
      message: `Proctor resolution recorded for ${resolvedStudentName || 'student'}. Awaiting complaining faculty verification sign-off.`,
    });
  };

  const handleVerifyIcpTicket = (ticketId: string, facultyVerificationRemarks: string) => {
    const now = new Date();
    const verifiedAt = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' + now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    let ticketNum = '';
    let studentName = '';

    const updated = icpTickets.map(t => {
      if (t.id === ticketId) {
        ticketNum = t.ticketNumber;
        studentName = t.studentName;
        return {
          ...t,
          status: 'VERIFIED' as const,
          facultyVerified: true,
          facultyVerifiedBy: currentUser?.name || t.facultyName,
          facultyVerifiedAt: verifiedAt,
          facultyVerificationRemarks: facultyVerificationRemarks || 'Verified with satisfaction. Case closed.'
        };
      }
      return t;
    });

    setIcpTickets(updated);
    saveIcpTickets(updated);

    setActiveToast({
      id: `toast_${Date.now()}`,
      type: 'RESOLVE',
      title: `Ticket #${ticketNum} Verified & Closed`,
      message: `Faculty verification complete for ${studentName}. The issue is formally confirmed solved and archived.`,
      ticketNumber: ticketNum
    });
  };

  const handleReopenIcpTicket = (ticketId: string, reopenReason: string) => {
    const now = new Date();
    const reopenedAt = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' + now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    let ticketNum = '';
    let proctorName = '';

    const updated = icpTickets.map(t => {
      if (t.id === ticketId) {
        ticketNum = t.ticketNumber;
        proctorName = t.proctorName;
        return {
          ...t,
          status: 'OPEN' as const,
          facultyVerified: false,
          reopenedAt,
          reopenedBy: currentUser?.name || t.facultyName,
          reopenReason: reopenReason || 'Issue persists; student has not yet fulfilled requirements.'
        };
      }
      return t;
    });

    setIcpTickets(updated);
    saveIcpTickets(updated);

    setActiveToast({
      id: `toast_${Date.now()}`,
      type: 'DISPATCH',
      title: `Ticket #${ticketNum} Reopened to Proctor`,
      message: `Ticket #${ticketNum} returned to Proctor ${proctorName} with feedback: "${reopenReason || 'Student has not fulfilled requirements'}"`,
      ticketNumber: ticketNum
    });
  };

  // Search logic
  const handleSearch = (query: string) => {
    const student = findStudent(query);
    if (student) {
      setSelectedStudent(student);
      setSearchError(null);
    } else {
      setSearchError(
        `No student record found for "${query}". Try searching real roll numbers like 24B11AI005 (Pushpanjali), 24B11AI263 (Hanif), 24B11AI002 (Santoshkumar), or by student name.`
      );
    }
  };

  // If user is logged out, show the Login Page
  if (!currentUser) {
    return (
      <>
        <CustomCursor />
        <LoginPage onLogin={handleLogin} />
      </>
    );
  }

  // Dynamic Running Period Calculation from Official Timetables
  const livePeriod = detectStudentCurrentPeriod(selectedStudent.section, selectedStudent.assignedRoom, {
    simulatedDay: isLiveAutoMode ? undefined : selectedDay,
    simulatedPeriodId: isLiveAutoMode ? undefined : currentPeriodId,
  });

  const currentSlot: TimetableSlot = {
    periodId: livePeriod.periodId,
    periodNumber: livePeriod.periodLabel,
    timeRange: livePeriod.timeRange,
    subjectCode: livePeriod.subjectCode,
    subjectName: livePeriod.subjectName,
    roomNo: livePeriod.roomNo,
    building: livePeriod.building,
    floor: livePeriod.floor,
    roomType: 'Lecture Hall',
    facultyInCharge: livePeriod.facultyInCharge,
    facultyCabin: livePeriod.facultyCabin,
    isBreak: livePeriod.isBreak
  };

  const currentPeriodLabel = `${livePeriod.periodLabel} [${livePeriod.timeRange}] • ${livePeriod.dayName}`;

  const isAbsentOrDiscrepancy = selectedStudent.defaultStatus === 'ABSENT' || selectedStudent.discrepancy.hasDiscrepancy;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-aditya-navy-950 text-slate-900 dark:text-slate-100 relative transition-colors">
      {/* Aditya Golden Sunburst Custom Cursor */}
      <CustomCursor />

      {/* Real-time ICP In-App Notification Toast */}
      <IcpToast toast={activeToast} onDismiss={() => setActiveToast(null)} />

      {/* Institutional Navigation Header */}
      <Header
        currentPeriodId={currentPeriodId}
        onPeriodChange={(pId) => {
          setCurrentPeriodId(pId);
          setIsLiveAutoMode(false);
        }}
        currentDay={selectedDay}
        onDayChange={(day) => {
          setSelectedDay(day);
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
        onWorkspaceChange={setActiveWorkspace}
        openIcpTicketsCount={openIcpTicketsCount}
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

        {activeWorkspace === 'ICP' ? (
          /* Intensive Care Proctoring (ICP) Workspace */
          <IcpWorkspace
            currentUser={currentUser}
            tickets={icpTickets}
            onAddTicket={handleAddIcpTicket}
            onResolveTicket={handleResolveIcpTicket}
            onVerifyTicket={handleVerifyIcpTicket}
            onReopenTicket={handleReopenIcpTicket}
            onSelectStudentInLocator={(student) => {
              setSelectedStudent(student);
              setActiveWorkspace('LOCATOR');
            }}
          />
        ) : (
          /* Student Locator & Spatial Presence Workspace */
          <>
            {/* Intensive Care Proctoring (ICP) Quick-Access Hero Banner */}
            <div className="rounded-2xl bg-gradient-to-r from-rose-500/10 via-amber-500/10 to-[#004B87]/10 border border-rose-300 dark:border-rose-900/60 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <HeartPulse className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black uppercase tracking-wider text-rose-900 dark:text-rose-300 font-mono">
                      Intensive Care Proctoring (ICP) System Active
                    </span>
                    {openIcpTicketsCount > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white font-mono animate-pulse">
                        {openIcpTicketsCount} Action Required
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Faculty Infraction Escalations • Lab Records • Absenteeism • Mentor Resolution Hub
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

            {/* Live Discrepancy Alert Banner */}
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
              {/* Left Column: Location & Live Presence (7 cols) */}
              <div className="lg:col-span-7">
                <LocationCard
                  student={selectedStudent}
                  currentSlot={currentSlot}
                  currentPeriodLabel={currentPeriodLabel}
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

            {/* Zero-Hardware Verification Stamp */}
            <div className="rounded-xl bg-white/80 dark:bg-aditya-navy-900/40 border border-slate-200 dark:border-slate-800/80 p-3.5 flex items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400 transition-colors shadow-sm">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-aditya-gold" />
                <span className="font-semibold text-slate-800 dark:text-slate-300 text-[11px]">
                  Zero-Hardware Campus Locator Engine • Synchronizing ERP & Captive Wi-Fi Leases
                </span>
              </div>

              <span className="text-[10px] font-mono text-aditya-gold-dark dark:text-aditya-gold-light hidden sm:inline">
                Status: Fully Operational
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

      {/* Persistent Floating On-Screen Quick-Logout Badge (Guaranteed 100% Screen Visibility & Readability) */}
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
        isOpen={isTimetableModalOpen}
        onClose={() => setIsTimetableModalOpen(false)}
        student={selectedStudent}
        activePeriodId={currentPeriodId}
        initialDay={selectedDay}
      />

      <ClassSnapshotModal
        isOpen={isClassSnapshotOpen}
        onClose={() => setIsClassSnapshotOpen(false)}
        onSelectStudent={(student) => {
          setSelectedStudent(student);
          setSearchError(null);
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
