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

## 3. Data Architecture Diagrams

### Entity-Relationship Diagram

```mermaid
erDiagram
    STUDENT_ROSTER ||--|| STUDENTS : "generates"
    STUDENT_CONTACTS ||--|| STUDENTS : "hydrates phone/email/gender"
    STAFF_DIRECTORY ||--o{ USER_ACCOUNTS : "maps staff empId"
    USER_ACCOUNTS ||--o{ STUDENTS : "assignedWardRollNos"
    PROCTORS ||--o{ STUDENTS : "mentors"
    STUDENTS ||--o{ SUBJECT_ATTENDANCE : "has"
    STUDENTS ||--|| DIGITAL_TELEMETRY : "reports"
    STUDENTS ||--|| ATTENDANCE_DISCREPANCIES : "audited by"
    STUDENTS ||--o{ ICP_TICKETS : "escalated in"
    STUDENTS }o--|| SECTION_TIMETABLES : "follows section"
    PERIOD_TIMINGS ||--o{ SECTION_TIMETABLES : "defines slots"

    STUDENT_ROSTER {
        number sNo
        string rollNo PK
        string name
        string timetableCode
        string facultyName
        string facultyId FK
        string classCode
        string roomNo
        string floor
        string building
    }

    STUDENTS {
        string rollNo PK
        string name
        enum gender
        string branch
        string degree
        string year
        string semester
        string section
        string classCode
        string assignedRoom
        string building
        string floor
        number cgpa
        string email
        string phone
        number overallAttendance
        number totalClassesConducted
        number totalClassesAttended
        enum attendanceStatus
        enum defaultStatus
        string networkLocation
        string networkTime
    }

    STUDENT_CONTACTS {
        number sNo
        string rollNo PK
        string name
        enum gender
        string phone
        string email
    }

    STAFF_DIRECTORY {
        number sNo
        string empId PK
        string name
        string designation
        string mobile
        enum category
        string department
        string duties
        string email
    }

    USER_ACCOUNTS {
        string id PK
        string empId FK
        string name
        string email
        enum role
        string title
        string department
        string cabin
        string phone
        array assignedWardRollNos
    }

    PROCTORS {
        string email PK
        string name
        string designation
        string department
        string cabin
        string phone
    }

    SUBJECT_ATTENDANCE {
        string rollNo FK
        string code
        string name
        string faculty
        number conducted
        number attended
        number percentage
        string color
    }

    PERIOD_TIMINGS {
        string id PK
        string label
        string timeRange
        string start
        string end
        boolean isBreak
    }

    SECTION_TIMETABLES {
        string section
        enum day
        string periodId FK
        string subjectCode
        string subjectName
        string facultyName
        string facultyCabin
        string roomNo
        string building
        string floor
        enum roomType
        boolean isBreak
        boolean isDoublePeriod
    }

    DIGITAL_TELEMETRY {
        string rollNo FK
        string wifiApId
        string wifiApLocation
        number signalStrengthDbm
        string macAddress
        string dhcpLeaseTime
        boolean erpAttendanceMarked
        string erpTimestamp
        enum lmsStatus
        string lmsLastActive
        number confidenceScore
    }

    ATTENDANCE_DISCREPANCIES {
        string rollNo FK
        boolean hasDiscrepancy
        enum type
        string title
        string description
        string detectedLocation
        string scheduledLocation
        string timeDetected
        string recommendedAction
    }

    ICP_TICKETS {
        string id PK
        string ticketNumber
        string studentRoll FK
        string studentName
        string studentSection
        string studentRoom
        string proctorName
        string facultyName
        array categories
        string description
        enum urgency
        enum status
        string createdDate
        string resolvedAt
        boolean facultyVerified
        string facultyVerifiedAt
        string reopenedAt
    }
```

### Data Build & Runtime Integration Flow

```mermaid
flowchart LR
    roster["realStudentRoster.json (538 students)"] --> scripts["scripts/build-full-database.js & generate-mock-students.js"]
    scripts --> mock["src/data/mockStudents.ts (MOCK_STUDENTS & MOCK_USERS)"]
    contacts["src/data/officialStudentContacts.ts (STUDENT_CONTACT_MAP)"] -->|Module-load sync| mock
    timetables["src/data/officialTimetables.ts (Mon-Sat T1-T6)"] --> periodEngine["detectStudentCurrentPeriod()"]
    mock --> app["src/app/page.tsx (Locator & Dashboards)"]
    periodEngine --> app
    staff["src/data/officialStaffList.ts (91 Staff)"] --> app
    icpSeed["src/data/icpTickets.ts (INITIAL_ICP_TICKETS)"] --> localStore["Browser localStorage (aditya_aiml_icp_tickets_v1)"]
    localStore <--> app
```

### ICP Ticket Lifecycle (`IcpTicket.status`)

```mermaid
stateDiagram-v2
    [*] --> OPEN : Faculty raises ticket
    OPEN --> SOLVED : Proctor marks solved with remarks
    SOLVED --> VERIFIED : Faculty verifies & closes
    SOLVED --> OPEN : Faculty reopens with reason
    VERIFIED --> [*]
```

---

## 4. Tabular Schema Reference (Tables & Column Names)

### `student_roster` (`src/data/realStudentRoster.json`)

| Column Name | Type | Description |
| --- | --- | --- |
| `sNo` | `number` | Serial number |
| `rollNo` | `string` | Unique student roll number (e.g., `24B11AI005`) |
| `name` | `string` | Student full name |
| `timetableCode` | `string` | Section/track code (`T1(NS)`–`T6(CA3)`) |
| `facultyName` | `string` | Assigned faculty proctor name |
| `facultyId` | `string` | Assigned proctor employee ID |
| `classCode` | `string` | Class/batch code (e.g., `C1`) |
| `roomNo` | `string` | Assigned homeroom number |
| `floor` | `string` | Building floor |
| `building` | `string` | Campus building name |

### `student_contacts` (`StudentContact` in `src/data/officialStudentContacts.ts`)

| Column Name | Type | Description |
| --- | --- | --- |
| `sNo` | `number` | Serial number |
| `rollNo` | `string` | Student roll number (primary/foreign key) |
| `name` | `string` | Student full name |
| `gender` | `'M' \| 'F'` | Student gender |
| `phone` | `string` | 10-digit mobile number |
| `email` | `string` | Institutional or personal email address |

### `students` (`Student` in `src/data/mockStudents.ts`)

| Column Name | Type | Description |
| --- | --- | --- |
| `rollNo` | `string` | Primary key (unique roll number) |
| `name` | `string` | Student full name |
| `gender` | `'M' \| 'F'` (optional) | Student gender (synced from `STUDENT_CONTACT_MAP`) |
| `branch` | `string` | Department/branch |
| `degree` | `string` | Degree program |
| `year` | `string` | Academic year |
| `semester` | `string` | Current semester |
| `section` | `string` | Section / timetable track |
| `classCode` | `string` | Class code |
| `assignedRoom` | `string` | Default classroom number |
| `building` | `string` | Assigned campus building |
| `floor` | `string` | Assigned floor |
| `cgpa` | `number` | Cumulative GPA |
| `email` | `string` | Student email (synced from `STUDENT_CONTACT_MAP`) |
| `phone` | `string` | Student phone (synced from `STUDENT_CONTACT_MAP`) |
| `avatarUrl` | `string` | Profile image URL |
| `proctor` | `ProctorInfo` | Nested assigned proctor object |
| `overallAttendance` | `number` | Aggregate attendance percentage |
| `totalClassesConducted` | `number` | Total classes conducted |
| `totalClassesAttended` | `number` | Total classes attended |
| `attendanceStatus` | `'Good Standing' \| 'Low Attendance Alert' \| 'Critical Shortage'` | Attendance standing tier |
| `subjects` | `SubjectAttendance[]` | Per-subject attendance records |
| `timetable` | `Record<string, TimetableSlot>` | Student period slots |
| `defaultStatus` | `'PRESENT' \| 'ABSENT'` | Current presence state |
| `discrepancy` | `DiscrepancyInfo` | Scheduled vs. network discrepancy audit |
| `networkLocation` | `string` | Latest network-detected location |
| `networkTime` | `string` | Timestamp of latest network ping |
| `telemetry` | `DigitalTelemetry` | Wi-Fi AP, DHCP, ERP, and LMS telemetry |

### `staff_directory` (`StaffMember` in `src/data/officialStaffList.ts`)

| Column Name | Type | Description |
| --- | --- | --- |
| `sNo` | `number` | Serial number |
| `empId` | `string` | Unique employee ID |
| `name` | `string` | Staff member full name |
| `designation` | `string` | Academic/administrative title |
| `mobile` | `string` | Contact mobile number |
| `category` | `'LEADERSHIP' \| 'PROFESSOR' \| 'ASSOCIATE_PROFESSOR' \| 'ASSISTANT_PROFESSOR' \| 'TEACHING_ASST' \| 'PROGRAMMER'` | Staff role tier |
| `department` | `string` | Department name |
| `duties` | `string` (optional) | Special departmental duties |
| `email` | `string` (optional) | Staff email address |

### `user_accounts` (`UserAccount` in `src/data/mockStudents.ts`)

| Column Name | Type | Description |
| --- | --- | --- |
| `id` | `string` | Account ID (e.g., `usr_admin`, `usr_2237`) |
| `name` | `string` | Display name |
| `email` | `string` | Login email |
| `role` | `'ADMIN' \| 'PROCTOR'` | Portal access role |
| `title` | `string` | Official title |
| `department` | `string` | Department name |
| `cabin` | `string` | Faculty cabin location |
| `avatarUrl` | `string` | Avatar URL |
| `assignedWardRollNos` | `string[]` (optional) | Assigned student `rollNo` list |
| `phone` | `string` (optional) | Contact phone |
| `empId` | `string` (optional) | Employee ID |

### `proctors` (`ProctorInfo` in `src/data/mockStudents.ts`)

| Column Name | Type | Description |
| --- | --- | --- |
| `name` | `string` | Proctor name |
| `designation` | `string` | Proctor designation |
| `department` | `string` | Department |
| `cabin` | `string` | Cabin room & building |
| `phone` | `string` | Proctor phone |
| `email` | `string` | Proctor email |
| `avatarUrl` | `string` | Avatar URL |

### `subject_attendance` (`SubjectAttendance` in `src/data/mockStudents.ts`)

| Column Name | Type | Description |
| --- | --- | --- |
| `code` | `string` | Subject code (e.g., `CN`, `ML`, `OOAD`) |
| `name` | `string` | Full subject title |
| `faculty` | `string` | Teaching faculty name |
| `conducted` | `number` | Classes conducted |
| `attended` | `number` | Classes attended |
| `percentage` | `number` | Attendance percentage |
| `color` | `string` | UI color token/hex |

### `period_timings` (`OFFICIAL_PERIOD_TIMINGS` in `src/data/officialTimetables.ts`)

| Column Name | Type | Description |
| --- | --- | --- |
| `id` | `string` | Period ID (`P1`–`P7`, `LUNCH`) |
| `label` | `string` | Display label (`Period 1`, `Lunch Break`) |
| `timeRange` | `string` | Formatted interval (`09:30 AM - 10:20 AM`) |
| `start` | `string` | 24-hour start (`09:30`) |
| `end` | `string` | 24-hour end (`10:20`) |
| `isBreak` | `boolean` (optional) | Break indicator |

### `section_timetables` (`DaySchedule`, `OfficialPeriodSlot`, `TimetableSlot`)

| Column Name | Type | Description |
| --- | --- | --- |
| `day` | `'Mon' \| 'Tue' \| 'Wed' \| 'Thu' \| 'Fri' \| 'Sat'` | Day of week (`DaySchedule`) |
| `dayName` | `string` | Full day name (`DaySchedule`) |
| `periodId` | `string` | Period key (`P1`–`P7`, `LUNCH`) |
| `periodNumber` | `number \| string` | Numeric period or `'Break'` |
| `label` | `string` | Period display label (`OfficialPeriodSlot`) |
| `timeRange` | `string` | Formatted time window |
| `startTime` | `string` | Start time (`HH:MM`, `OfficialPeriodSlot`) |
| `endTime` | `string` | End time (`HH:MM`, `OfficialPeriodSlot`) |
| `subjectCode` | `string` | Subject code |
| `subjectName` | `string` | Subject title |
| `facultyName` / `facultyInCharge` | `string` | Assigned faculty name |
| `facultyCabin` | `string` | Faculty cabin location |
| `roomNo` | `string` | Classroom/lab number |
| `building` | `string` | Building name |
| `floor` | `string` | Floor |
| `roomType` | `'Lecture Hall' \| 'Computer Lab' \| 'Seminar Hall' \| 'Library' \| 'Cafeteria'` | Room classification (`TimetableSlot`) |
| `isBreak` | `boolean` (optional) | Break indicator |
| `isDoublePeriod` | `boolean` (optional) | Lab/double-period flag (`OfficialPeriodSlot`) |

### `digital_telemetry` (`DigitalTelemetry` in `src/data/mockStudents.ts`)

| Column Name | Type | Description |
| --- | --- | --- |
| `wifiApId` | `string` | Aruba Wi-Fi Access Point ID |
| `wifiApLocation` | `string` | Physical AP location |
| `signalStrengthDbm` | `number` | Signal strength (dBm) |
| `macAddress` | `string` | Device MAC address |
| `dhcpLeaseTime` | `string` | DHCP lease timestamp/duration |
| `erpAttendanceMarked` | `boolean` | Whether ERP attendance is marked |
| `erpTimestamp` | `string` | ERP mark time |
| `lmsStatus` | `'Active Session' \| 'Idle' \| 'Logged Off'` | LMS session status |
| `lmsLastActive` | `string` | Last LMS activity timestamp |
| `confidenceScore` | `number` | Computed presence confidence score |

### `attendance_discrepancies` (`DiscrepancyInfo` in `src/data/mockStudents.ts`)

| Column Name | Type | Description |
| --- | --- | --- |
| `hasDiscrepancy` | `boolean` | Discrepancy flag |
| `type` | `'SCHEDULED_ABSENT_BUT_CAMPUS_ONLINE' \| 'CLASS_ABSENT_NO_SIGNAL' \| 'WRONG_LOCATION' \| 'NONE'` | Discrepancy classification |
| `title` | `string` | Short alert title |
| `description` | `string` | Detailed explanation |
| `detectedLocation` | `string` | Actual detected campus location |
| `scheduledLocation` | `string` | Expected classroom from timetable |
| `timeDetected` | `string` | Detection timestamp |
| `recommendedAction` | `string` | Suggested proctor/HOD action |

### `icp_tickets` (`IcpTicket` in `src/data/icpTickets.ts`)

| Column Name | Type | Description |
| --- | --- | --- |
| `id` | `string` | Internal ticket ID (e.g., `tk_2026_001`) |
| `ticketNumber` | `string` | Human-readable ticket number (`TK-2026-001`) |
| `studentRoll` | `string` | Student roll number |
| `studentName` | `string` | Student full name |
| `studentSection` | `string` | Student section |
| `studentRoom` | `string` | Student classroom |
| `proctorName` | `string` | Assigned proctor name |
| `proctorCabin` | `string` | Proctor cabin |
| `proctorPhone` | `string` | Proctor phone |
| `facultyName` | `string` | Reporting faculty name |
| `facultyDesignation` | `string` (optional) | Reporting faculty designation |
| `categories` | `IcpTicketCategory[]` | `'RECORD_PENDING' \| 'IRREGULAR_ATTENDANCE' \| 'PROJECT_NOT_COMPLETED' \| 'RASH_BEHAVIOUR' \| 'OTHER'` |
| `description` | `string` | Incident/infraction description |
| `urgency` | `'LOW' \| 'MEDIUM' \| 'URGENT'` | Escalation priority |
| `status` | `'OPEN' \| 'SOLVED' \| 'VERIFIED'` | Ticket workflow state |
| `timestamp` | `string` | Formatted display timestamp |
| `createdDate` | `string` | ISO creation timestamp |
| `resolutionRemarks` | `string` (optional) | Proctor resolution notes |
| `resolvedAt` | `string` (optional) | Resolution timestamp |
| `resolvedBy` | `string` (optional) | Resolver name |
| `facultyVerified` | `boolean` (optional) | Closed-loop faculty verification flag |
| `facultyVerifiedBy` | `string` (optional) | Verifying faculty name |
| `facultyVerifiedAt` | `string` (optional) | Verification timestamp |
| `facultyVerificationRemarks` | `string` (optional) | Verification notes |
| `reopenedAt` | `string` (optional) | Reopen timestamp |
| `reopenedBy` | `string` (optional) | Faculty who reopened the ticket |
| `reopenReason` | `string` (optional) | Reason for reopening |

---

## 5. Key TypeScript Interfaces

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

## 6. Utility & Build Scripts (`scripts/`)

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
