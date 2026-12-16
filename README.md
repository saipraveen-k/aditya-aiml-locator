# Aditya University AIML Institutional Intelligence Platform

> **Department of Artificial Intelligence & Machine Learning**  
> **Aditya University • Aditya Knowledge City, Surampalem, Andhra Pradesh**

An institutional command center built with **Next.js 14 (App Router)**, **React 18**, **TypeScript**, and **Tailwind CSS** that integrates real departmental workbooks for **IV & VI Semester students (2,006 records)**, **137 staff members (faculty, leadership, and lab programmers)**, **63 academic/cloud proctors**, semester-aware class/staff timetable resolution (`Asia/Kolkata`), **Free-Hour Intelligence**, **Intensive Care Proctoring (ICP)**, **Attendance Intelligence**, and an audited **Institutional Directory & Data Quality** workspace.

---

## Core Workspaces

| # | Workspace | Purpose |
|---|---|---|
| 1 | **Student Locator** (`LOCATOR`) | Multi-semester (`IV` & `VI`) student search by Roll Number, Name, Section, or natural language (`where is ...`), live/simulated weekday & period (`S1`–`S8`) resolution, Academic + Cloud Program proctor badges, scheduled classroom locator, simulated telemetry disclosure, PDF dossier print, and notification modals. |
| 2 | **Staff Locator** (`STAFF`) | Real-time period-wise status classification (`IN_CLASS`, `FREE_HOUR`, `BREAK`, `IN_MEETING`, `ON_DUTY`, `SCHEDULE_UNKNOWN`, `OFF_DUTY`), smart search across Emp ID / name / designation / subject / section / room / department, dedicated Staff Profile & Monday–Saturday weekly timetable modal, and **Free-Hour Intelligence** (continuous free blocks, upcoming classes, workload distribution). |
| 3 | **Intensive Care Proctoring** (`ICP`) | Closed-loop escalation ticketing (`OPEN` → `SOLVED` by Proctor → `VERIFIED` or Reopened by Faculty) backed by local persistence and institutional audit logs. |
| 4 | **Attendance Intelligence** (`ATTENDANCE`) | Role-scoped attendance analytics across IV & VI semesters (full department for HOD/Admin, assigned proctoring wards for Faculty Proctors), standing filters (`Good`, `Low Attendance Alert`, `Critical Shortage`), and detention notice workflow. |
| 5 | **Institutional Directory** (`DIRECTORY`) | Canonical 63-Proctor ward matrix (separating Academic wards from Microsoft / Google Cloud program wards), Data Quality Report viewer (`404` tracked findings across source spreadsheets), and server Audit Trail. |

---

## Key Institutional Dataset Summary (Latest Extraction)

Extracted from all 9 institutional Excel workbooks in `src/data/` via [`scripts/import-institutional-data.py`](scripts/import-institutional-data.py):

- **Total Unique Staff:** `137` (`125` core/allied staff with verified Employee IDs + `12` external/allied timetable instructors without Employee IDs)
- **Staff Schedule Coverage:** `106` with verified weekly timetables (`AIML_INDIVIDUALS.xlsx`), `31` without a timetable sheet (`SCHEDULE_UNKNOWN` when active)
- **Total Students:** `2,006`
  - **IV Semester:** `1,467`
  - **VI Semester:** `539`
- **Total Proctors:** `63` (Academic + Microsoft / Google Cloud mappings preserved independently without overwrite)
- **Data Quality Report Findings:** `404` tracked records (`1` Error, `389` Warnings, `14` Info) — unresolved records, missing contacts, unmapped proctors (`120` cloud-program students without academic proctor), missing student timetables (`164`), and faculty conflicts are surfaced transparently without fabricating missing records.

---

## Quick Start & Commands

### Prerequisites
- **Node.js 18+** & **npm**
- **Python 3.10+** (only needed if re-running Excel ingestion: `pip install openpyxl xlrd`)

### Installation & Local Development
```bash
npm install
npm run dev          # Starts Next.js development server on http://localhost:3002
```

### Verification, Linting & Production Build
```bash
npm run lint         # ESLint check across Next.js App Router & components
npm run build        # TypeScript check + production build
npm run start        # Serves production build on http://localhost:3002
```

### Optional: Environment Variable for Session Signing
In production, configure a persistent HMAC secret in `.env.local`:
```bash
INSTITUTIONAL_SESSION_SECRET="replace-with-strong-32+-byte-random-secret"
```
If omitted in local development, an ephemeral per-process secret is generated automatically via Node `crypto`.

---

## Security & Data Truthfulness Architecture

- **No Bulk PII in Public Bundles:** Institutional student/staff JSON master files remain server-side (`src/data/institutional/*.json`), loaded exclusively inside API routes (`src/lib/data-import/serverInstitutionalStore.ts`). Unauthenticated HTML pages render only the Login Portal.
- **HMAC-Signed `HttpOnly` Sessions:** Authentication issues an `HttpOnly`, `SameSite=Lax` signed cookie (`aditya_aiml_session`) via `POST /api/auth/session`.
- **Contact Masking & Audited Reveal:** Bulk bootstrap payloads (`GET /api/institutional/bootstrap`) mask phone numbers and restrict private non-ward student contacts for Proctor accounts. Unmasked phone/email lookup requires an explicit `POST /api/institutional/contact` call that verifies RBAC ward/role scope and records an immutable audit event (`/api/audit`).
- **Scheduled Assignment vs. Physical Presence:** Staff Free Hours display `LOCATION UNKNOWN` (`isPhysicalLocationVerified: false`) rather than fabricating physical room occupancy. Simulated student Wi-Fi/ERP/attendance telemetry is explicitly flagged `isSimulated: true`.

---

## Documentation Index

- **[System Architecture](docs/architecture.md)** — Modules, API routes, timezone engine, and staff availability logic
- **[Features & Role Workflows](docs/features-and-roles.md)** — HOD/Admin & Proctor capabilities, 5 workspaces, ICP lifecycle, and security boundaries
- **[Institutional Data & Scripts](docs/data-and-scripts.md)** — Mapping of all 9 Excel sources, ETL normalization rules, Data Quality Report breakdown, and test commands
- **[UI & Theming](docs/ui-and-theming.md)** — Aditya Royal Blue & Sun Gold tokens, light/dark parity, responsive layouts, and interactive feedback
