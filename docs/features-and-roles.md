# Features & Role-Based Governance

## User Roles & Institutional Scope

| Feature / Capability | HOD / Executive Admin (`ADMIN`) | Faculty Proctor (`PROCTOR`) |
|---|---|---|
| **Authentication** | Institutional Admin identity (`hod_aiml@aditya.ac.in`, Emp `1330`) via `HttpOnly` HMAC cookie | Dynamic list of **63 Faculty Proctors** linked to official Employee IDs |
| **Student Locator** | Full search across all **2,006 students** (`IV` & `VI` semesters) | Full schedule lookup across semesters; **private student phone numbers & emails restricted strictly to assigned proctoring wards** |
| **Staff Locator & Free-Hour Intel** | Full **137-staff** live status, weekly timetables, free-hour discovery, and workload view | Full **137-staff** schedule availability & weekly timetables for academic coordination |
| **Contact Details & Outreach** | Audited unmasked phone/email lookup for staff & any student via `/api/institutional/contact` | Audited unmasked lookup allowed for staff & **assigned wards only** (`HTTP 403 Forbidden` + logged denial if non-ward attempted) |
| **Attendance & Detention Alerts** | Full IV + VI semester department analytics & detention notices | Scoped to assigned proctoring wards in Attendance Intelligence & Proctor Comm modal |
| **Intensive Care Proctoring (ICP)** | Department-wide escalation monitoring & ticket creation | Dedicated Proctor Resolution Queue for assigned wards + closed-loop verification tracking |
| **Directory & Data Quality** | Canonical 63 Proctors, **478 Data Quality findings**, and **Department-wide Audit Trail** | Canonical 63 Proctors, Data Quality Report, and own actor audit events |

> **Security Note:** Role permissions are enforced server-side inside [`serverInstitutionalStore.ts`](../src/lib/data-import/serverInstitutionalStore.ts) and the `/api/institutional/*` route handlers. Demo role switching invokes `POST /api/auth/session` to issue a freshly signed server session cookie rather than mutating client-only state.

---

## Workspace Breakdown

### 1. Student Locator (`LOCATOR`)
- **Multi-Semester Support:** Independent section resolution for **Semester IV (`1,467` students)** and **Semester VI (`539` students)** via `detectSemesterStudentPeriod()`.
- **Smart Search:** Supports exact roll numbers (`24B11AI001`, `25B11AI001`), partial suffixes, student names, section filters (`ALL`, `IV`, `VI`), and natural-language queries.
- **Dual Proctor Preservation:** Displays both **Academic Proctor** and **Cloud Program Proctor** (Microsoft / Google Cloud) side by side, plus any source conflict warnings (e.g., `26B21AI163`).
- **Simulated Telemetry Disclosure:** Student Wi-Fi AP, signal strength (`dBm`), ERP punch status, and LMS activity carry explicit `Simulated` notices (`isSimulated: true`), cleanly separated from verified Excel timetable records.
- **Modals:** Interactive Timetable (`Mon`–`Sat` per student semester/section), Class Snapshot (section roster & attendance), Printable Official Dossier, Staff Directory, Notify Proctor, and Proctor–Student Communication.

### 2. Staff Locator (`STAFF`) — New Workspace
- **Staff Intelligence Dashboard:** Live computed KPIs for Total Staff (`137`), In Class, Free Hour, On Break, Schedule Unknown (`31`), and Off Duty (`OFF_DUTY`).
- **Availability Filters:** One-click status pills (`ALL`, `FREE_HOUR`, `IN_CLASS`, `BREAK`, `IN_MEETING`, `ON_DUTY`, `SCHEDULE_UNKNOWN`, `OFF_DUTY`) plus filters by Department, Designation Category (`PROGRAMMER`, `ASSISTANT_PROFESSOR`, etc.), Semester (`IV`, `VI`), and Section.
- **Smart Staff Search:** Searches across Staff Name, Employee ID, Designation, Subject, Assigned Semester, Section, Classroom, Department, and Excel source aliases.
- **Staff Profile Modal (`StaffProfileModal.tsx`):**
  - Displays current period status, active classroom & building (or `LOCATION UNKNOWN` on free hours — never fabricated), next scheduled class, remaining free periods today, weekly teaching/lab-support/programmer load metrics, full Monday–Saturday timetable grid (supporting multiple parallel assignments per slot), and audited Reveal / WhatsApp / SMS / Email buttons.
- **Free-Hour Intelligence Tab:**
  - Dedicated view surfacing staff currently on a free hour, **Continuous Free Periods (`2+` hrs)**, **Free Now with Upcoming Class Later**, and breakdown charts by Department and Category.

### 3. Intensive Care Proctoring (`ICP`)
Closed-loop escalation lifecycle:
1. **`OPEN`** — Faculty creates an escalation ticket (`RECORD_PENDING`, `IRREGULAR_ATTENDANCE`, `PROJECT_NOT_COMPLETED`, `RASH_BEHAVIOUR`, `OTHER`) targeted at the student's Proctor.
2. **`SOLVED`** — Assigned Proctor logs counseling/remediation remarks (`Marks Ticket Solved`), transitioning it into **Pending Faculty Verification**.
3. **`VERIFIED` or Reopened (`OPEN`)** — Originating faculty verifies student compliance to archive the case, or reopens the ticket with feedback if unresolved.

### 4. Attendance Intelligence (`ATTENDANCE`)
- Semester (`ALL`, `IV`, `VI`) and Standing (`Good >= 75%`, `Warning 65-74%`, `Critical < 65%`) filters over the role-scoped cohort.
- Direct jump buttons to open any student inside Student Locator or trigger the Detention Notice workflow (`< 75%`).

### 5. Institutional Directory (`DIRECTORY`)
- **Canonical Proctor Matrix (`63` Proctors):** Displays separate counts for **VI Academic Wards**, **IV Academic Wards**, and **Microsoft / Google Cloud Program Wards**.
- **Data Quality Report Inspector:** Searchable/filterable table of all **478** anomalies extracted during Excel ingestion (`ERROR`, `WARNING`, `INFO`).
- **Audited Activity Trail:** Live server log of sign-ins, contact reveals, permission denials, and ICP state changes.
