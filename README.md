# Aditya University AIML Institutional Intelligence Platform

> **Department of Artificial Intelligence & Machine Learning**  
> **Aditya University • Aditya Knowledge City, Surampalem, Andhra Pradesh**

An institutional command center built with **Next.js 14 (App Router)**, **React 18**, **TypeScript**, **Tailwind CSS**, **Zod**, and **MongoDB Atlas (Official Node.js Driver)** integrating departmental Excel records for **IV & VI Semester students (2,006)**, **137 staff**, **63 proctors**, period-wise timetable & **Free-Hour Intelligence** (`Asia/Kolkata`), **MongoDB-backed Intensive Care Proctoring (ICP)**, verified **Attendance Intelligence & Detention Notices**, and audited **Role-Based Access Control (RBAC)**.

---

## Core Workspaces

| # | Workspace | Capabilities |
|---|---|---|
| 1 | **Student Locator** (`LOCATOR`) | Semester-aware (`IV` & `VI`) student search (`Roll No`, Name, Section, natural language), live/simulated period (`S1`–`S8`) class lookup, independent **Academic Proctor** + **Cloud Program Proctor** (Microsoft / Google Cloud) cards, explicit simulated telemetry disclosure, printable dossier, and audited outreach. |
| 2 | **Staff Locator** (`STAFF`) | 7-state period-wise tracking (`IN_CLASS`, `FREE_HOUR`, `BREAK`, `IN_MEETING`, `ON_DUTY`, `SCHEDULE_UNKNOWN`, `OFF_DUTY`), smart multi-field search, Mon–Sat timetable profile modal with multi-assignment slots, `LOCATION UNKNOWN` on unverified free hours, and **Free-Hour Intelligence**. |
| 3 | **Intensive Care Proctoring** (`ICP`) | Closed-loop escalations (`OPEN` → `SOLVED` → `VERIFIED` or Reopened) stored in MongoDB `icp_tickets` with transition history, optimistic locking (`409` concurrency check), and atomic/transactional `audit_logs` recording. |
| 4 | **Attendance Intelligence** (`ATTENDANCE`) | Clearly separates demo-derived attendance metrics from verified MongoDB `attendance_records`, with faculty batch entry (`POST /api/attendance`) and official MongoDB `detention_notices` issuance (`POST /api/detention-notices`). |
| 5 | **Institutional Directory** (`DIRECTORY`) | **Students by Year**: separate 2nd-year (IV Sem, II B.Tech) and 3rd-year (VI Sem, III B.Tech) rosters with section filters and search; 63-proctor ward matrix, Data Quality Report viewer, paginated server `audit_logs`, and admin-only **MongoDB Health & Master Sync** console. |

---

## Environment Setup & MongoDB Configuration

1. Copy `.env.example` to `.env.local` *(never commit `.env.local`)*:
   ```bash
   cp .env.example .env.local
   ```
2. Configure environment variables:
   ```env
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB_NAME=aditya_aiml_institutional
   INSTITUTIONAL_SESSION_SECRET=<replace-with-strong-32-byte-secret>
   INSTITUTIONAL_PASSCODE=<shared-department-passcode>
   ```
      With `MONGODB_URI` set, the portal reads staff, students and timetables from MongoDB (cached for 30 seconds), so run `npm run db:migrate` once before first use; until then it serves the JSON master files.

   *(If `MONGODB_URI` is left blank in local dev, master JSON datasets still serve read-only Locator/Staff/Directory features cleanly, while operational DB write routes explicitly report `HTTP 503` without faking writes.)*

   > **Set `INSTITUTIONAL_PASSCODE` before deploying anywhere reachable by others.** While it is blank the portal runs in evaluation mode: anyone who opens it can sign in as the HOD with one click. Without `INSTITUTIONAL_SESSION_SECRET`, sessions end at every restart.

---

## Installation, Migration & Commands

```bash
# 1. Install dependencies
npm install

# 2. Extract / update institutional master JSONs from the Excel workbooks in src/data (if workbooks change)
#    Timetables come from "AIML Individuals - 4th Semester + 6th Semester 2026-27.xlsx" (faculty,
#    programmer and class timetables) plus AIML_IV/VI_Sem_Room_Wise_Allocation.xlsx (class codes and
#    course/lab allocations). Without the combined workbook the older timetable files are used.
python scripts/import-institutional-data.py

# 2b. Load the updated JSONs into MongoDB (reads MONGODB_URI from .env.local)
npm run db:migrate

# 3. Preview idempotent MongoDB master sync (dry-run validation, 0 DB writes)
#    Or execute from Admin Portal -> Institutional Directory -> MongoDB & Imports
```
To run the migration from the command line (`npm run db:migrate -- --dry-run`):
- Supports `--dry-run`, `--scope=ALL|USERS|STAFF|STUDENTS|TIMETABLES`, and `--batch-size=200`.
- Uses deterministic identifiers (`empId`, `rollNo`, `sectionKey`) and `bulkWrite` upserts so repeating imports produces zero duplicates and **never imports demo attendance or simulated telemetry into `students`**.

```bash
# 4. Run development / build / lint
npm run dev          # Starts Next.js on http://localhost:3002
npm run lint         # ESLint check across Next.js App Router & components
npm run build        # Full TypeScript check & production build
npm run start        # Production server on http://localhost:3002

# 5. Tests
npm test                  # Data, timetable engine, search & RBAC checks (no database needed)
npm run test:integration  # API, MongoDB & access-control suites on a throwaway in-memory MongoDB (run a build first)
```

---

## Protected Backend API Routes (`src/app/api/`)

| Endpoint | Methods | Access Scope | Description |
|---|---|---|---|
| `/api/auth/session` | `GET`, `POST`, `DELETE` | Public (`GET`/`POST`), Session (`DELETE`) | Signed `HttpOnly` cookie sessions validated against MongoDB `users` & roster; rate-limited |
| `/api/institutional/bootstrap` | `GET` | Authenticated (`ADMIN` / `PROCTOR`) | Serves master datasets with masked bulk phone numbers & proctor ward filtering |
| `/api/institutional/contact` | `POST` | Authenticated (`ADMIN` / ward `PROCTOR`) | Audited single-record contact unmask (`403` & logged denial for non-ward student lookups) |
| `/api/icp/tickets` | `GET`, `POST` | Authenticated | Paginated/filtered ICP listing & transactional creation |
| `/api/icp/tickets/[ticketId]` | `PATCH` | `ADMIN` / authorized `PROCTOR` | Optimistic-locked (`expectedVersion`) `RESOLVE`, `VERIFY`, `REOPEN` state transitions |
| `/api/attendance` | `GET`, `POST` | `ADMIN` / ward `PROCTOR` | Verified `attendance_records` CRUD & aggregate counts |
| `/api/detention-notices` & `/[noticeId]` | `GET`, `POST`, `PATCH` | `ADMIN` / ward `PROCTOR` | Official detention notice issuance & acknowledgement (`REVOKED` is `ADMIN`-only) |
| `/api/audit` | `GET`, `POST` | Authenticated | Append-only immutable audit trail (`ADMIN` sees all; `PROCTOR` sees own actions) |
| `/api/admin/health` | `GET` | **`ADMIN` only (`403` otherwise)** | Live ping latency, mode, `aditya_aiml_institutional` collection counts & 18 verified indexes |
| `/api/admin/users` & `/[empId]` | `GET`, `POST`, `PATCH` | **`ADMIN` only (`403` otherwise)** | User account administration with optimistic version locking & duplicate checks |
| `/api/admin/imports` | `GET`, `POST` | **`ADMIN` only (`403` otherwise)** | Dry-run & batched master import execution + `data_import_jobs` history |

---

## Documentation Index

- **[MongoDB Compass Guide](docs/mongodb-compass-guide.md)** — Connecting Compass to Atlas/local DB, validating all 9 collections with sample queries, inspecting indexes, and troubleshooting
- **[System Architecture](docs/architecture.md)** — Hybrid JSON + MongoDB design, 18 indexes, transactions vs standalone safety, IST bell schedule, staff status rules, backup & deployment
- **[Features & Role Workflows](docs/features-and-roles.md)** — `ADMIN` vs `PROCTOR` governance, all 5 workspaces, ICP lifecycle
- **[Institutional Data & Scripts](docs/data-and-scripts.md)** — workbook mapping, ETL normalization rules, Data Quality Report (`478` findings), verification scripts
- **[UI & Theming](docs/ui-and-theming.md)** — Aditya Royal Blue & Sun Gold system, light/dark parity, responsive layouts
