# Architecture Overview

The **Aditya University AIML Student Presence & Locator Portal** is implemented as a client-driven **Next.js 14 App Router** application. All application state, role switching, period resolution, search, and Intensive Care Proctoring (ICP) workflows run in the browser against typed datasets in `src/data/`, with client-side persistence in `localStorage`.

---

## High-Level Runtime Flow

```text
RootLayout (src/app/layout.tsx)
 └── ThemeProvider (src/context/ThemeContext.tsx)
      └── Home (src/app/page.tsx)
           ├── [currentUser === null] → CustomCursor + LoginPage
           └── [currentUser !== null]
                ├── CustomCursor
                ├── IcpToast
                ├── Header (Period/Day controls, Workspace switcher, Hubs menu)
                ├── RoleDashboardBanner (HOD vs. Proctor metrics & quick actions)
                ├── Workspace View:
                │    ├── activeWorkspace === 'LOCATOR'
                │    │    ├── ICP Quick-Access Hero Banner
                │    │    ├── SearchCommandCenter
                │    │    ├── DiscrepancyCard (conditional on absence/discrepancy)
                │    │    ├── LocationCard + CampusMapPreview
                │    │    └── AttendanceAnalytics + AttendanceChart
                │    └── activeWorkspace === 'ICP'
                │         └── IcpWorkspace
                │              ├── IcpRaiseTicketModal
                │              └── IcpStudentDetailModal
                ├── Floating Quick-Logout Badge
                └── Global Modals (NotifyProctor, Timetable, ClassSnapshot,
                                    Dossier, StaffDirectory, DetentionAlert,
                                    ProctorStudentComm)
```

---

## Core Modules

### 1. Application Entry & Layout (`src/app/`)

- [`src/app/layout.tsx`](../src/app/layout.tsx): Configures page metadata (`Aditya University • AIML Student Presence & Locator Portal`), loads global CSS (`globals.css`), defaults `<html className="light">`, and wraps the app in `ThemeProvider`.
- [`src/app/page.tsx`](../src/app/page.tsx): Acts as the central orchestrator (`'use client'`), managing:
  - **Authentication state**: `currentUser` (`UserAccount | null`), login/logout handlers, and instant `ADMIN` ↔ `PROCTOR` role toggling (`handleToggleRole`).
  - **Student & Timetable state**: `selectedStudent` (defaults to `MOCK_STUDENTS[0]` or the first assigned ward on proctor login), `selectedDay`, `currentPeriodId`, and `isLiveAutoMode`.
  - **Workspace state**: `activeWorkspace` (`'LOCATOR' | 'ICP'`).
  - **ICP ticket state**: `icpTickets` loaded from and saved to `localStorage`, plus `activeToast` notifications for ticket dispatch, resolution, verification, and reopening.
  - **Modal visibility state**: Controls 7 global modals across the locator and communication workflows.

### 2. Live Period Resolution (`src/data/officialTimetables.ts`)

`detectStudentCurrentPeriod(sectionCode, roomNo, options)` computes the active or simulated `RunningPeriodResult` for the selected student:

1. Maps `sectionCode` (`T1`–`T6`) and `roomNo` (for room-specific `T3`/`T4` schedules) via `getSectionTimetable`.
2. Resolves the target weekday (`Mon`–`Sat`, falling back to `Mon` on Sundays) unless `simulatedDay` is supplied.
3. Matches the current local time against `OFFICIAL_PERIOD_TIMINGS` (`09:30`–`16:20`, `P1`–`P7` + `LUNCH`) unless `simulatedPeriodId` is supplied, returning `isLiveRealTime`, `minutesRemaining`, `progressPercent`, and `nextSlot`.

### 3. Student Lookup Engine (`src/data/mockStudents.ts`)

`findStudent(query)` resolves queries in five prioritized stages:

1. Exact roll number match (case-insensitive)
2. Exact student name match (case-insensitive)
3. Roll number suffix match (`endsWith`) or substring match (`includes`)
4. Natural-language token parsing (strips stop words such as `where`, `is`, `locate`, `find`, `right`, `now`, `student`, `who`, then matches roll substrings or name word prefixes)
5. General name substring fallback

### 4. Client-Side Persistence (`localStorage`)

| Key | Module | Purpose |
| --- | --- | --- |
| `aditya-theme` | [`ThemeContext.tsx`](../src/context/ThemeContext.tsx) | Stores `'light'` or `'dark'` theme preference |
| `aditya_aiml_icp_tickets_v1` | [`icpTickets.ts`](../src/data/icpTickets.ts) | Persists `IcpTicket[]` state across reloads, seeded with `INITIAL_ICP_TICKETS` |

---

## Component Inventory

### Locator & Analytics Components (`src/components/`)

| Component | Responsibility |
| --- | --- |
| `LoginPage.tsx` | Role switcher (`ADMIN` / `PROCTOR`), 19-proctor selector, form login, 1-click evaluation profiles |
| `Header.tsx` | Live clock, `LOCATOR` / `ICP` workspace toggle, period/day selectors, Hubs menu, theme & logout controls |
| `RoleDashboardBanner.tsx` | Role-specific summary banner (department metrics for HOD vs. assigned ward roster & metrics for Proctors) |
| `SearchCommandCenter.tsx` | Live autocomplete (top 8), section filters (`T1(NS)`–`T6(CA3)`), natural-language mode, quick-select chips |
| `DiscrepancyCard.tsx` | Highlighted alert card when `defaultStatus === 'ABSENT'` or `discrepancy.hasDiscrepancy` is true |
| `LocationCard.tsx` | Scheduled vs. network-detected location, live/simulated period switcher, Wi-Fi/ERP/LMS telemetry, action triggers |
| `CampusMapPreview.tsx` | Interactive SVG campus map highlighting Bhaskara Bhavan, Cotton Bhavan, Central Library, Ramanujan Bhavan, and Newton Bhavan |
| `AttendanceAnalytics.tsx` | Overall & subject-wise attendance KPIs, statutory threshold badges, detention warning trigger |
| `AttendanceChart.tsx` | Interactive SVG Donut/Pie chart across student subjects |

### Modals & Utilities (`src/components/`)

| Component | Responsibility |
| --- | --- |
| `NotifyProctorModal.tsx` | Drafts and simulates multi-channel HOD escalation pings (ERP, Email, SMS, WhatsApp) to the student's proctor |
| `ProctorStudentCommModal.tsx` | Direct proctor-to-student outreach via WhatsApp, SMS, and Email with templated messages |
| `DetentionAlertModal.tsx` | Lists all students below `60%` attendance with single or batch WhatsApp/SMS proctor alerts |
| `TimetableModal.tsx` | Weekly (`Mon`–`Sat`) timetable modal with live slot highlight and faculty schedule dispatch |
| `ClassSnapshotModal.tsx` | Campus-wide filterable roster (`ALL`, `PRESENT`, `DISCREPANCY`, `DETAINED`) across all 6 sections |
| `StaffDirectoryModal.tsx` | Searchable directory of 91 AIML faculty, leadership, teaching assistants, and programmers |
| `DossierModal.tsx` | Print/PDF-formatted Official Academic Dossier export (`window.print()`) |
| `AgentPipelineModal.tsx` | 5-step animated simulation of ERP, Timetable, Aruba Wi-Fi 6, LMS, and Anomaly Synthesis |
| `AdityaLogo.tsx`, `NaacBadge.tsx`, `ThemeToggle.tsx`, `CustomCursor.tsx` | Branding emblems, theme toggle button, and custom desktop gold cursor |

### Intensive Care Proctoring Components (`src/components/icp/`)

| Component | Responsibility |
| --- | --- |
| `IcpWorkspace.tsx` | Dual-mode Faculty & Proctor escalation console, verification desk, filters, and resolution controls |
| `IcpRaiseTicketModal.tsx` | Form modal to raise multi-category, urgency-tagged escalation tickets against a student |
| `IcpStudentDetailModal.tsx` | Detailed student drawer inside the ICP workspace with ticket history and quick locator jump |
| `IcpToast.tsx` | Transient notification banner for ticket creation, resolution, verification, and reopening |
