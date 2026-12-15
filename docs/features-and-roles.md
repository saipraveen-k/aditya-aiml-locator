# Features & Role Portals

This guide documents the functional workflows, user roles, workspaces, and interactive tools available in the portal.

---

## 1. User Roles & Access Model

Authentication is handled through [`LoginPage.tsx`](../src/components/LoginPage.tsx) and backed by `MOCK_USERS` in [`src/data/mockStudents.ts`](../src/data/mockStudents.ts).

| Role | Account Type | Scope & Capabilities |
| --- | --- | --- |
| `ADMIN` | HOD / Admin Portal (`Dr. Kovvuri Naga Bhargavi`, `hod_aiml@aditya.ac.in`, Emp ID `1330`) | Full access to all **538 students** across 6 sections, department-wide attendance & discrepancy metrics, Class Snapshot roster, Critical Detention List, Staff Directory, and ICP Faculty Verification Desk. |
| `PROCTOR` | Faculty Proctor (19 official proctors) | Scoped mentorship banner showing assigned wards (`assignedWardRollNos`), ward attendance standing counts (`good`, `warning`, `critical`), quick ward chips, direct student outreach, and ICP Proctor Resolution Desk. |

Users can switch between `ADMIN` and `PROCTOR` at any time via the role toggle action in the header or `RoleDashboardBanner` (`handleToggleRole` in `src/app/page.tsx`).

---

## 2. Student Locator & Spatial Presence (`LOCATOR` Workspace)

### Search Command Center (`SearchCommandCenter.tsx`)

- **Autocomplete Search**: Matches roll numbers, names, or section codes (`top 8` live results).
- **Section Filters**: Filter by `ALL` or any of the 6 academic tracks: `T1(NS)`, `T2(MAD)`, `T3(CA1)`, `T4(CA2)`, `T5(T-HUB)`, `T6(CA3)`.
- **Natural Language Mode**: Toggleable NLP-style search backed by `findStudent()` in `mockStudents.ts`.
- **Quick-Select Chips**: For `ADMIN`, displays representative students across all 6 tracks (including detained cases); for `PROCTOR`, displays assigned wards.

### Live / Simulated Timetable & Spatial Presence (`LocationCard.tsx`)

- **Auto Live Mode (`isLiveAutoMode`)**: Uses the browser's current day (`Mon`–`Sat`) and time (`09:30 AM`–`04:20 PM`) to highlight the active period (`P1`–`P7` or `LUNCH`).
- **Manual Day & Period Simulation**: Selecting any day (`Mon`–`Sat`) or period (`P1`–`P7`, `LUNCH`) switches out of live auto mode to preview scheduled classrooms, subjects, faculty in charge, and next period details.
- **Zero-Hardware Telemetry Panel**: Displays simulated Aruba Wi-Fi AP ID (`wifiApId`), AP location, RSSI (`signalStrengthDbm`), client MAC address, DHCP lease timestamp, ERP turnstile/roll-call timestamp, LMS activity status, and confidence score.
- **Interactive Campus Map (`CampusMapPreview.tsx`)**: Highlights the scheduled campus block and, when a discrepancy exists, visually distinguishes the scheduled room from the network-detected location across:
  - **Bhaskara Bhavan (`BB`)**
  - **Cotton Bhavan (`CB`)**
  - **Central Library (`LIB`)**
  - **Ramanujan Bhavan (`RB`)**
  - **Newton Bhavan (`NB`)**

### Live Discrepancy Detection (`DiscrepancyCard.tsx`)

Rendered automatically whenever `selectedStudent.defaultStatus === 'ABSENT'` or `selectedStudent.discrepancy.hasDiscrepancy` is `true`. Displays:

- Discrepancy classification (`SCHEDULED_ABSENT_BUT_CAMPUS_ONLINE`, `CLASS_ABSENT_NO_SIGNAL`, `WRONG_LOCATION`)
- Scheduled location vs. network-triangulated location and detection timestamp
- Recommended action, simulated device ping, and 1-click **Notify Proctor** modal trigger

---

## 3. Attendance Analytics & Detention Workflows

### Attendance & Standing (`AttendanceAnalytics.tsx` & `AttendanceChart.tsx`)

Evaluates `overallAttendance` against institutional thresholds:

| Threshold | Badge Status |
| --- | --- |
| `>= 75%` | **Good Standing** |
| `65% – 74.9%` | **Condonation Alert** |
| `60% – 64.9%` | **Detention Shortage** |
| `< 60%` | **Critical Detention** |

Includes an interactive SVG **Donut / Pie Chart** toggle hovering or selecting individual subjects to inspect `attended / conducted` ratios and subject percentages.

### Critical Detention Alert Modal (`DetentionAlertModal.tsx`)

- Filters all students in `MOCK_STUDENTS` with `overallAttendance < 60%`.
- Generates formatted detention warning messages via `generateDetentionAlertMessage()` (`src/data/officialStaffList.ts`) and opens pre-filled WhatsApp or SMS links to the assigned proctor, with support for individual or batch dispatch tracking.

---

## 4. Intensive Care Proctoring (`ICP` Workspace)

The **ICP** workspace (`src/components/icp/IcpWorkspace.tsx`) provides a closed-loop escalation system between complaining faculty/HOD and assigned proctors.

### Ticket Categories & Urgency (`src/data/icpTickets.ts`)

- **Categories**:
  - `RECORD_PENDING` — Lab observation / record submission pending
  - `IRREGULAR_ATTENDANCE` — Habitual absenteeism / `< 75%` threshold risk
  - `PROJECT_NOT_COMPLETED` — Milestone, sprint, or viva deliverables overdue
  - `RASH_BEHAVIOUR` — Classroom conduct or disciplinary concern
  - `OTHER` — General academic irregularity
- **Urgency Levels**: `LOW`, `MEDIUM`, `URGENT`

### Closed-Loop Ticket Lifecycle

```text
  [Faculty / HOD raises ticket via IcpRaiseTicketModal]
                          │
                          ▼
                       [OPEN]  ◄──────────────────────────────────┐
                          │                                       │
   (Proctor submits resolutionRemarks)             (Faculty reopens with
                          │                          reopenReason)
                          ▼                                       │
                      [SOLVED] ───────────────────────────────────┘
                          │
   (Faculty / HOD signs off on Verification Desk)
                          │
                          ▼
                     [VERIFIED]
```

- **Faculty Console (`activeTab === 'FACULTY'`)**:
  - **Student Directory (`DIRECTORY`)**: Search/filter students (`ALL`, `HAS_TICKETS`, `ATTENDANCE_SHORTAGE`, `SECTION_A`, `SECTION_B`), inspect student drawers (`IcpStudentDetailModal`), or raise new tickets (`IcpRaiseTicketModal`).
  - **Verification Desk (`VERIFICATION`)**: Review `SOLVED` tickets awaiting faculty verification (`AWAITING`), `OPEN` tickets, or closed `VERIFIED` tickets, and either approve closure or reopen to the proctor.
- **Proctor Desk (`activeTab === 'PROCTOR'`)**:
  - Filters tickets by assigned proctor and status (`ALL`, `OPEN`, `SOLVED`).
  - Allows proctors to enter resolution remarks and mark tickets `SOLVED`.

---

## 5. Additional Tools & Modals

- **Class Snapshot (`ClassSnapshotModal.tsx`)**: Filter all 538 students by presence/discrepancy/detention status and section (`T1(NS)`–`T6(CA3)`), and jump directly to any student in the locator.
- **Staff Directory (`StaffDirectoryModal.tsx`)**: Browse and search **91** AIML department personnel across `LEADERSHIP`, `PROFESSOR` / `ASSOCIATE_PROFESSOR`, `ASSISTANT_PROFESSOR`, `TEACHING_ASST`, and `PROGRAMMER` categories with copyable mobile numbers, WhatsApp, and SMS links.
- **Weekly Timetable (`TimetableModal.tsx`)**: Full Monday–Saturday schedule for the selected student's section with live slot highlighting and faculty dispatch notices.
- **Proctor–Student Communication (`ProctorStudentCommModal.tsx`)**: Multi-channel ward outreach (`WhatsApp`, `SMS`, `Email`) with templates for `ATTENDANCE_DETENTION`, `DISCREPANCY`, `ACADEMIC_PROGRESS`, and `GENERAL_ADVISORY`.
- **Official Academic Dossier (`DossierModal.tsx`)**: Print-optimized report (`window.print()`) containing student profile, attendance breakdown, telemetry status, and proctor details.
