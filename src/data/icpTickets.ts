// Intensive Care Proctoring (ICP) - Official Data Models & Persistent State Store
// Aditya University - Department of Artificial Intelligence & Machine Learning

export type IcpTicketCategory = 
  | 'RECORD_PENDING'
  | 'IRREGULAR_ATTENDANCE'
  | 'PROJECT_NOT_COMPLETED'
  | 'RASH_BEHAVIOUR'
  | 'OTHER';

export type IcpUrgency = 'LOW' | 'MEDIUM' | 'URGENT';
export type IcpStatus = 'OPEN' | 'SOLVED' | 'VERIFIED';

export interface IcpCategoryConfig {
  id: IcpTicketCategory;
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
  colorClass: string;
  bgClass: string;
  borderClass: string;
}

export const ICP_CATEGORIES: Record<IcpTicketCategory, IcpCategoryConfig> = {
  RECORD_PENDING: {
    id: 'RECORD_PENDING',
    label: 'Record Submission Pending',
    shortLabel: 'Record Pending',
    emoji: '📄',
    description: 'Laboratory observation or formal record book has not been submitted by the deadline.',
    colorClass: 'text-amber-800 dark:text-amber-300',
    bgClass: 'bg-amber-50 dark:bg-amber-950/40',
    borderClass: 'border-amber-300 dark:border-amber-800'
  },
  IRREGULAR_ATTENDANCE: {
    id: 'IRREGULAR_ATTENDANCE',
    label: 'Irregular Attending the Class (Habitual Absenteeism)',
    shortLabel: 'Irregular Attendance',
    emoji: '⚠️',
    description: 'Student is missing consecutive periods or falling below the 75% statutory threshold.',
    colorClass: 'text-rose-800 dark:text-rose-300',
    bgClass: 'bg-rose-50 dark:bg-rose-950/40',
    borderClass: 'border-rose-300 dark:border-rose-800'
  },
  PROJECT_NOT_COMPLETED: {
    id: 'PROJECT_NOT_COMPLETED',
    label: 'Project Review Not Completed',
    shortLabel: 'Project Incomplete',
    emoji: '💻',
    description: 'Milestone demonstration, sprint deliverables, or viva requirements are overdue.',
    colorClass: 'text-blue-800 dark:text-blue-300',
    bgClass: 'bg-blue-50 dark:bg-blue-950/40',
    borderClass: 'border-blue-300 dark:border-blue-800'
  },
  RASH_BEHAVIOUR: {
    id: 'RASH_BEHAVIOUR',
    label: 'Rash Behaviour / Disciplinary Concern',
    shortLabel: 'Disciplinary',
    emoji: '🚨',
    description: 'Insubordination, disruptive classroom conduct, dress code violation, or campus dispute.',
    colorClass: 'text-purple-800 dark:text-purple-300',
    bgClass: 'bg-purple-50 dark:bg-purple-950/40',
    borderClass: 'border-purple-300 dark:border-purple-800'
  },
  OTHER: {
    id: 'OTHER',
    label: 'Other Academic Infraction',
    shortLabel: 'Other Infraction',
    emoji: '⚙️',
    description: 'General academic irregularity, internal assessment anomaly, or remediation flag.',
    colorClass: 'text-slate-800 dark:text-slate-300',
    bgClass: 'bg-slate-100 dark:bg-slate-800/60',
    borderClass: 'border-slate-300 dark:border-slate-700'
  }
};

export interface IcpTicketHistoryUiItem {
  fromStatus: IcpStatus | null;
  toStatus: IcpStatus;
  actorName: string;
  reason: string;
  timestamp: string;
}

export interface IcpTicket {
  id: string;
  ticketNumber: string;
  studentRoll: string;
  studentName: string;
  studentSection: string;
  studentRoom: string;
  proctorName: string;
  proctorEmpId?: string;
  proctorCabin: string;
  proctorPhone: string;
  facultyName: string;
  createdByUserId?: string;
  facultyDesignation?: string;
  categories: IcpTicketCategory[];
  description: string;
  urgency: IcpUrgency;
  status: IcpStatus;
  timestamp: string;
  createdDate: string;
  version?: number;
  isSynced?: boolean;
  history?: IcpTicketHistoryUiItem[];
  resolutionRemarks?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  // Closed-loop faculty verification fields
  facultyVerified?: boolean;
  facultyVerifiedBy?: string;
  facultyVerifiedAt?: string;
  facultyVerificationRemarks?: string;
  reopenedAt?: string;
  reopenedBy?: string;
  reopenReason?: string;
}

/** "108" -> "Room 108"; blank or placeholder rooms -> "Room unassigned". */
export function formatRoom(room?: string): string {
  const value = (room || '').replace(/^room\s+/i, '').trim();
  return !value || /^unassigned$/i.test(value) ? 'Room unassigned' : `Room ${value}`;
}

export function mapDbTicketToUiTicket(doc: {
  ticketId: string;
  studentRollNo: string;
  studentNameSnapshot: string;
  studentSectionSnapshot: string;
  studentRoomSnapshot: string;
  assignedProctorEmpId: string;
  assignedProctorName: string;
  assignedProctorCabin?: string;
  createdBy: { userId?: string; name: string; role: string };
  categories: string[];
  description: string;
  priority: IcpUrgency;
  status: IcpStatus;
  version: number;
  createdAt: string | Date;
  updatedAt?: string | Date;
  resolution?: { remarks: string; resolvedBy: string; resolvedAt: string | Date } | null;
  verification?: { remarks: string; verifiedBy: string; verifiedAt: string | Date } | null;
  reopen?: { reason: string; reopenedBy: string; reopenedAt: string | Date } | null;
  history?: Array<{
    fromStatus: IcpStatus | null;
    toStatus: IcpStatus;
    actorName: string;
    reason: string;
    timestamp: string | Date;
  }>;
}): IcpTicket {
  const fmt = (d?: string | Date | null) => {
    if (!d) return undefined;
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return String(d);
    return (
      date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) +
      ' ' +
      date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })
    );
  };

  return {
    id: doc.ticketId,
    ticketNumber: doc.ticketId,
    studentRoll: doc.studentRollNo,
    studentName: doc.studentNameSnapshot,
    studentSection: doc.studentSectionSnapshot,
    studentRoom: formatRoom(doc.studentRoomSnapshot),
    proctorName: doc.assignedProctorName,
    proctorEmpId: doc.assignedProctorEmpId,
    proctorCabin: doc.assignedProctorCabin || 'AIML Block',
    proctorPhone: '',
    facultyName: doc.createdBy?.name || 'Department Faculty',
    createdByUserId: doc.createdBy?.userId,
    categories: (doc.categories || ['OTHER']) as IcpTicketCategory[],
    description: doc.description,
    urgency: doc.priority,
    status: doc.status,
    timestamp: fmt(doc.createdAt) || '',
    createdDate: new Date(doc.createdAt).toISOString(),
    version: doc.version,
    isSynced: true,
    resolutionRemarks: doc.resolution?.remarks,
    resolvedAt: fmt(doc.resolution?.resolvedAt),
    resolvedBy: doc.resolution?.resolvedBy,
    facultyVerified: doc.status === 'VERIFIED',
    facultyVerifiedBy: doc.verification?.verifiedBy,
    facultyVerifiedAt: fmt(doc.verification?.verifiedAt),
    facultyVerificationRemarks: doc.verification?.remarks,
    reopenedAt: fmt(doc.reopen?.reopenedAt),
    reopenedBy: doc.reopen?.reopenedBy,
    reopenReason: doc.reopen?.reason,
    history: (doc.history || []).map((h) => ({
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      actorName: h.actorName,
      reason: h.reason,
      timestamp: fmt(h.timestamp) || '',
    })),
  };
}

// Pre-seeded initial tickets reflecting realistic academic operations
export const INITIAL_ICP_TICKETS: IcpTicket[] = [
  {
    id: 'tk_2026_001',
    ticketNumber: 'TK-2026-001',
    studentRoll: '24B11AI005',
    studentName: 'AKULA PUSHPANJALI',
    studentSection: 'AIML-A',
    studentRoom: 'Room 304',
    proctorName: 'Prof. Rayavarapu Sri Divya',
    proctorCabin: 'BB-Room 304, Bhaskara Bhavan',
    proctorPhone: '9490234567',
    facultyName: 'Dr. Kovvuri Naga Bhargavi',
    facultyDesignation: 'Associate Professor & HOD',
    categories: ['RECORD_PENDING', 'IRREGULAR_ATTENDANCE'],
    description: 'Student missed 3 consecutive Machine Learning Lab sessions (Period 5-6). Week 4 and Week 5 laboratory observation records remain unsubmitted despite previous verbal reminders.',
    urgency: 'URGENT',
    status: 'OPEN',
    timestamp: '23-Sep-2026 09:15 AM',
    createdDate: '2026-09-23T09:15:00.000Z'
  },
  {
    id: 'tk_2026_002',
    ticketNumber: 'TK-2026-002',
    studentRoll: '24B11AI002',
    studentName: 'ADABALA VENKATA MANIKANTA SANTOSHKUMAR',
    studentSection: 'AIML-A',
    studentRoom: 'Room 304',
    proctorName: 'Dr. Vinnakota Venkata Kumar',
    proctorCabin: 'BB-Room 312, Bhaskara Bhavan',
    proctorPhone: '9490765432',
    facultyName: 'Dr. K. N. S. Lakshmana Kumar',
    facultyDesignation: 'Professor & Dean',
    categories: ['PROJECT_NOT_COMPLETED'],
    description: 'Sprint-2 progress presentation for Deep Learning Capstone Project was not defended. Team members reported lack of participation in GitHub repository commits.',
    urgency: 'MEDIUM',
    status: 'OPEN',
    timestamp: '22-Sep-2026 03:40 PM',
    createdDate: '2026-09-22T15:40:00.000Z'
  },
  {
    id: 'tk_2026_003',
    ticketNumber: 'TK-2026-003',
    studentRoll: '24B11AI104',
    studentName: 'ELUBANDI VASAVI VARA SAI SRI',
    studentSection: 'AIML-B',
    studentRoom: 'Room 305',
    proctorName: 'Prof. Rayavarapu Sri Divya',
    proctorCabin: 'BB-Room 304, Bhaskara Bhavan',
    proctorPhone: '9490234567',
    facultyName: 'Dr. Nekkanti Rajesh',
    facultyDesignation: 'Professor',
    categories: ['RECORD_PENDING'],
    description: 'Artificial Intelligence Algorithms lab manual experiment 4 pending sign-off. Student was advised to bring completed manual for verification.',
    urgency: 'LOW',
    status: 'SOLVED',
    timestamp: '21-Sep-2026 11:20 AM',
    createdDate: '2026-09-21T11:20:00.000Z',
    resolutionRemarks: 'Student met in Proctor Cabin BB-304. Verified completed experiment records and signed off with faculty instruction.',
    resolvedAt: '22-Sep-2026 02:15 PM',
    resolvedBy: 'Prof. Rayavarapu Sri Divya',
    facultyVerified: false
  },
  {
    id: 'tk_2026_004',
    ticketNumber: 'TK-2026-004',
    studentRoll: '24B11AI014',
    studentName: 'ANURAG NAYAK',
    studentSection: 'AIML-C',
    studentRoom: 'Room 306',
    proctorName: 'Dr. Naladi Ram Babu',
    proctorCabin: 'BB-Room 315, Bhaskara Bhavan',
    proctorPhone: '9490345678',
    facultyName: 'Dr. M. V. Rajesh',
    facultyDesignation: 'Associate Professor',
    categories: ['PROJECT_NOT_COMPLETED'],
    description: 'Sprint-1 code review repository missing required documentation and unit tests.',
    urgency: 'MEDIUM',
    status: 'VERIFIED',
    timestamp: '20-Sep-2026 10:00 AM',
    createdDate: '2026-09-20T10:00:00.000Z',
    resolutionRemarks: 'Student submitted updated repository pull request in proctor office with test cases verified.',
    resolvedAt: '21-Sep-2026 03:00 PM',
    resolvedBy: 'Dr. Naladi Ram Babu',
    facultyVerified: true,
    facultyVerifiedBy: 'Dr. M. V. Rajesh',
    facultyVerifiedAt: '22-Sep-2026 11:30 AM',
    facultyVerificationRemarks: 'Verified pull request code diff and unit test coverage. Satisfactory compliance.'
  }
];

const STORAGE_KEY = 'aditya_aiml_icp_tickets_v1';

// Load tickets from localStorage with fallback to INITIAL_ICP_TICKETS
export function loadIcpTickets(): IcpTicket[] {
  if (typeof window === 'undefined') return INITIAL_ICP_TICKETS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_ICP_TICKETS));
      return INITIAL_ICP_TICKETS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Ensure all tickets have backward compatible verification fields
      return parsed.map((t: IcpTicket) => ({
        ...t,
        facultyVerified: t.status === 'VERIFIED' ? true : t.facultyVerified || false
      }));
    }
    return INITIAL_ICP_TICKETS;
  } catch (err) {
    console.error('Error loading ICP tickets from storage:', err);
    return INITIAL_ICP_TICKETS;
  }
}

// Save tickets to localStorage
export function saveIcpTickets(tickets: IcpTicket[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
  } catch (err) {
    console.error('Error saving ICP tickets to storage:', err);
  }
}

// Generate next ticket number
export function generateNextTicketNumber(existing: IcpTicket[]): string {
  const currentYear = new Date().getFullYear();
  const prefix = `TK-${currentYear}-`;
  const highest = existing.reduce((max, t) => {
    const seq = t.ticketNumber.startsWith(prefix) ? parseInt(t.ticketNumber.slice(prefix.length), 10) : 0;
    return Number.isFinite(seq) ? Math.max(max, seq) : max;
  }, 0);
  return `${prefix}${String(highest + 1).padStart(3, '0')}`;
}
