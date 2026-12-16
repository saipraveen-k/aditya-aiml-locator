// Institutional Messaging & URL Formatting Utilities (Aditya University AIML)

export function formatWhatsAppUrl(phone: string, text: string): string {
  const cleanPhone = (phone || '').replace(/\D/g, '');
  if (!cleanPhone) return '#';
  const finalPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  return `https://wa.me/${finalPhone}?text=${encodeURIComponent(text)}`;
}

export function formatSmsUrl(phone: string, text: string): string {
  const cleanPhone = (phone || '').replace(/\D/g, '');
  if (!cleanPhone) return '#';
  const finalPhone = cleanPhone.length === 10 ? `+91${cleanPhone}` : `+${cleanPhone}`;
  return `sms:${finalPhone}?body=${encodeURIComponent(text)}`;
}

export function formatStudentEmailUrl(email: string, subject: string, body: string): string {
  if (!email) return '#';
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function generateDetentionAlertMessage(
  studentName: string,
  rollNo: string,
  section: string,
  classCode: string,
  roomNo: string,
  attendancePct: number,
  proctorName: string
): string {
  return `*ADITYA UNIVERSITY — DEPARTMENT OF AIML*\n*OFFICIAL DETENTION LIST WARNING (<60% ATTENDANCE)*\n\nDear Proctor *${proctorName}*,\n\nThis is an urgent automated alert from the HOD Office. Your assigned ward has fallen into the *CRITICAL DETENTION LIST*:\n\n• *Student*: ${studentName}\n• *Roll No*: ${rollNo}\n• *Section*: ${section} (Class ${classCode || 'N/A'} • Room ${roomNo || 'N/A'})\n• *Current Attendance*: *${attendancePct.toFixed(1)}%* (Mandatory: 75.0%, Condonation Floor: 65.0%)\n• *Status*: *DETAINED SHORTAGE (<60%)*\n\n*Action Required*: Please contact the student and parents immediately for mandatory proctorial counselling.\n\n— *Dr. Kovvuri Naga Bhargavi*, Associate Professor & HOD\nDepartment of AIML, Aditya University`;
}

export function generateFacultyScheduleMessage(
  facultyName: string,
  periodLabel: string,
  timeRange: string,
  subjectName: string,
  subjectCode: string,
  roomNo: string,
  floor: string,
  section: string,
  classCode: string,
  building: string = 'Bhaskara Bhavan - BB'
): string {
  return `*ADITYA UNIVERSITY — DEPARTMENT OF AIML*\n*FACULTY TIMETABLE DISPATCH NOTICE*\n\nDear *${facultyName}*,\n\nYour scheduled class is *NOW RUNNING / UPCOMING* according to the official timetable:\n\n• *Period*: *${periodLabel}* (${timeRange})\n• *Subject*: *${subjectName}* [${subjectCode}]\n• *Venue*: *Room ${roomNo || 'TBA'}* (${floor || 'Campus'}), *${building}*\n• *Class*: Class ${classCode || 'N/A'} (${section})\n\nPlease report to the designated classroom promptly for academic instruction and student biometric/presence verification.\n\n— *HOD Office (Dr. Kovvuri Naga Bhargavi)*\nDepartment of AIML, Aditya University`;
}

export function generateWardMentorshipMessage(
  studentName: string,
  rollNo: string,
  proctorName: string,
  templateType: 'ATTENDANCE_DETENTION' | 'DISCREPANCY' | 'ACADEMIC_PROGRESS' | 'GENERAL_ADVISORY',
  details?: {
    attendance?: number;
    room?: string;
    detectedLoc?: string;
    subject?: string;
  }
): string {
  const firstName = studentName.split(' ')[0] || studentName;

  switch (templateType) {
    case 'ATTENDANCE_DETENTION':
      return `Dear ${firstName} (${rollNo}),\n\nThis is an urgent proctorial advisory from your Faculty Mentor, *${proctorName}* (Dept. of AIML, Aditya University).\n\nYour current overall attendance has dropped to *${details?.attendance?.toFixed(1) || '55.0'}%*, which is strictly below the mandatory 75% (and 60% detention floor). Please meet me in my faculty cabin immediately with your parents/guardian notification.\n\nRegards,\n${proctorName}`;
    case 'DISCREPANCY':
      return `Dear ${firstName} (${rollNo}),\n\nMy mentor alert system flagged an attendance discrepancy for *${details?.subject || 'your scheduled class'}* in *${details?.room || 'your classroom'}*.\n\nSimulated campus network telemetry shows activity near *${details?.detectedLoc || 'Campus'}* during class hours. Please ensure you attend scheduled lectures on time and verify your presence.\n\nRegards,\n${proctorName}`;
    case 'ACADEMIC_PROGRESS':
      return `Dear ${firstName} (${rollNo}),\n\nThis is a periodic academic review check-in from your Proctor Mentor, *${proctorName}* (Dept. of AIML, Aditya University). Please review your ongoing coursework, attendance (${details?.attendance?.toFixed(1) || '75.0'}%), and project milestones.\n\nRegards,\n${proctorName}`;
    case 'GENERAL_ADVISORY':
    default:
      return `Dear ${firstName} (${rollNo}),\n\nPlease check in at the AIML Department Proctor Cabin regarding departmental announcements and upcoming academic schedules.\n\nRegards,\n${proctorName}`;
  }
}
