# Data Model & Scripts

This document describes the TypeScript data structures, static datasets in `src/data/`, and dataset build/verification scripts in `scripts/`.

---

## 1. Datasets in `src/data/`

| File | Primary Exports | Summary |
| --- | --- | --- |
| [`mockStudents.ts`](../src/data/mockStudents.ts) | `MOCK_STUDENTS`, `MOCK_USERS`, `PERIODS_CONFIG`, `findStudent` | **538** student records (B.Tech AIML V Semester), **19** official faculty proctors + `admin` (+ 2 legacy alias keys), 8 daily period slots, and search resolver. Contact fields (`phone`, `email`, `gender`) are synchronized at module load from `STUDENT_CONTACT_MAP`. |
| [`officialTimetables.ts`](../src/data/officialTimetables.ts) | `OFFICIAL_PERIOD_TIMINGS`, `SUBJECT_TITLES`, `TIMETABLE_T1`–`TIMETABLE_T6`, `getSectionTimetable`, `detectStudentCurrentPeriod` | Mon–Sat schedules (`09:30 AM`–`04:20 PM`) across all 6 tracks, room-specific `T3`/`T4` schedule resolvers, and real-time/simulated period detection engine. |
| [`officialStaffList.ts`](../src/data/officialStaffList.ts) | `OFFICIAL_STAFF_LIST`, `getFacultyMobile`, `getProctorMobile`, `formatWhatsAppUrl`, `formatSmsUrl`, `generateDetentionAlertMessage`, `generateFacultyScheduleMessage` | **91** staff records (`sNo` 1–91) across Leadership, Professors, Associate/Assistant Professors, Teaching Assistants, and Programmers, plus phone lookup and messaging helpers. |
| [`officialStudentContacts.ts`](../src/data/officialStudentContacts.ts) | `OFFICIAL_STUDENT_CONTACTS`, `STUDENT_CONTACT_MAP`, `getStudentContact`, WhatsApp/SMS/Email helpers | Verified student phone numbers, institutional emails, and gender metadata mapped by roll number. |
| [`icpTickets.ts`](../src/data/icpTickets.ts) | `ICP_CATEGORIES`, `INITIAL_ICP_TICKETS`, `loadIcpTickets`, `saveIcpTickets`, `generateNextTicketNumber` | 5 infraction category definitions, 4 pre-seeded tickets (`TK-2026-001` to `TK-2026-004`), and `localStorage` CRUD utilities. |
| [`realStudentRoster.json`](../src/data/realStudentRoster.json) | Raw JSON array | Source roster of **538** students used by dataset build and audit scripts. |

---

## 2. Section Breakdown (538 Students)

As verified in [`scripts/verify-all-data.js`](../scripts/verify-all-data.js):

| Section Code | Student Count |
| --- | ---: |
| `T1(NS)` | 59 |
| `T2(MAD)` | 63 |
| `T3(CA1)` | 138 |
| `T4(CA2)` | 123 |
| `T5(T-HUB)` | 94 |
| `T6(CA3)` | 61 |
| **Total** | **538** |

---

## 3. Key TypeScript Interfaces

### `Student` (`src/data/mockStudents.ts`)

```ts
export interface Student {
  rollNo: string;
  name: string;
  gender?: 'M' | 'F';
  branch: string;
  degree: string;
  year: string;
  semester: string;
  section: string;
  classCode: string;
  assignedRoom: string;
  building: string;
  floor: string;
  cgpa: number;
  email: string;
  phone: string;
  avatarUrl: string;
  proctor: ProctorInfo;
  overallAttendance: number;
  totalClassesConducted: number;
  totalClassesAttended: number;
  attendanceStatus: 'Good Standing' | 'Low Attendance Alert' | 'Critical Shortage';
  subjects: SubjectAttendance[];
  timetable: Record<string, TimetableSlot>;
  defaultStatus: 'PRESENT' | 'ABSENT';
  discrepancy: DiscrepancyInfo;
  networkLocation: string;
  networkTime: string;
  telemetry: DigitalTelemetry;
}
```

### `UserAccount` (`src/data/mockStudents.ts`)

```ts
export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'PROCTOR';
  title: string;
  department: string;
  cabin: string;
  avatarUrl: string;
  assignedWardRollNos?: string[];
  phone?: string;
  empId?: string;
}
```

### `IcpTicket` (`src/data/icpTickets.ts`)

```ts
export type IcpTicketCategory =
  | 'RECORD_PENDING'
  | 'IRREGULAR_ATTENDANCE'
  | 'PROJECT_NOT_COMPLETED'
  | 'RASH_BEHAVIOUR'
  | 'OTHER';

export type IcpUrgency = 'LOW' | 'MEDIUM' | 'URGENT';
export type IcpStatus = 'OPEN' | 'SOLVED' | 'VERIFIED';
```

Each `IcpTicket` captures student details, assigned proctor metadata, reporting faculty info, `categories[]`, `description`, `urgency`, `status`, resolution fields (`resolutionRemarks`, `resolvedAt`, `resolvedBy`), and closed-loop verification/reopen fields (`facultyVerified`, `facultyVerifiedBy`, `facultyVerifiedAt`, `facultyVerificationRemarks`, `reopenedAt`, `reopenedBy`, `reopenReason`).

---

## 4. Utility & Build Scripts (`scripts/`)

### Dataset Construction & Mapping

| Script | Purpose |
| --- | --- |
| `build-roster.js` | Builds initial student roster data from parsed timetable pages. |
| `build-complete-538-dataset.js` | Combines timetable selection lists (`TT_PAGES`) across all 6 sections into the complete 538-student dataset. |
| `build-full-database.js` | Reads `src/data/realStudentRoster.json`, maps the 19 official proctors, and deterministically generates student telemetry, attendance, and timetable fields. |
| `generate-mock-students.js` | Generates `src/data/mockStudents.ts` from `src/data/realStudentRoster.json` using seeded PRNG values. |
| `test-room-mapping.js` | Enriches `src/data/realStudentRoster.json` with `classCode`, `roomNo`, `floor`, and `building` mappings across all 6 tracks. |

### Verification & Asset Scripts

| Script | Purpose |
| --- | --- |
| `verify-all-data.js` | Audits `src/data/realStudentRoster.json` to assert 538 total students, exact section counts (`T1(NS)`–`T6(CA3)`), and 19 proctor assignments. |
| `process-cursor.js` | Pure Node.js PNG decoder/encoder (with CRC32 and `zlib`) for processing transparent cursor PNGs. |
| `generate-gold-cursor.js` | Generates metallic gold Aditya "A" cursor assets in `public/` from `public/aditya-cursor.png`. |
