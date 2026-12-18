# System Architecture

The Aditya University AIML Institutional Intelligence Platform runs on a server-backed **Next.js 14 App Router** and **MongoDB Atlas** hybrid architecture with clean separation between institutional master data, database operational persistence, validation schemas, domain logic, and client workspaces.

---

## High-Level Hybrid Architecture Diagram

```mermaid
flowchart TD
  subgraph SourceData["Source Layer (2026-27 Excel Workbooks in src/data/)"]
    X1["staff list.xlsx & Course allocation.xls"]
    X2["AIML Individuals 2026-27 (faculty, programmer & class timetables)"]
    X3["IV & VI Sem Room-Wise Allocations"]
    X4["AIML(IV&VI).xlsx & Proctor Mappings (3 files)"]
  end

  subgraph ETL["Offline Excel Normalization (scripts/import-institutional-data.py)"]
    P1["Deduplicate Staff (EmpID + Aliases)"]
    P2["Preserve Multi-Period Blocks & Parallel Slot Entries"]
    P3["Separate Academic Proctor vs Cloud Proctor & Log Conflicts"]
  end

  subgraph MasterJSON["Server-Only Master JSONs (src/data/institutional/)"]
    J1["staffMaster.json (137) • proctorsMaster.json (63)"]
    J2["studentsMaster.json (2006) • timetablesMaster.json (17)"]
    J3["courseAllocations.json • dataQualityReport.json (478 issues)"]
  end

  subgraph DBCluster["MongoDB Atlas / MongoDB 8.x (aditya_aiml_institutional)"]
    M1["users • students • staff • timetables"]
    M2["icp_tickets (Optimistic Locking + History) • audit_logs (Append-Only)"]
    M3["attendance_records • detention_notices • data_import_jobs"]
  end

  subgraph BackendLayer["Repositories, Services & Zod Validation (src/lib/)"]
    L1["db/mongodb.ts (Pool + Serverless Cache + ACID/Fallback Tx)"]
    L2["repositories/*Repository.ts (bulkWrite + Projections)"]
    L3["services/*Service.ts + validation/schemas.ts (Zod + RBAC)"]
  end

  subgraph APIRoutes["Next.js 14 Route Handlers (src/app/api/)"]
    A1["/api/auth/session • /api/institutional/bootstrap • /api/institutional/contact"]
    A2["/api/icp/tickets/* • /api/attendance • /api/detention-notices/* • /api/audit"]
    A3["/api/admin/health • /api/admin/users/* • /api/admin/imports"]
  end

  subgraph ClientUI["Institutional Command Center (React Context & 5 Workspaces)"]
    C1["InstitutionalDataContext.tsx"]
    W1["Student Locator • Staff Locator • ICP • Attendance • Directory"]
  end

  SourceData --> ETL --> MasterJSON
  MasterJSON -->|"Idempotent bulkWrite Migration (Strips Simulated Telemetry)"| DBCluster
  MasterJSON --> BackendLayer
  DBCluster <--> BackendLayer <--> APIRoutes <--> ClientUI
```

---

## Truthfulness Separation: Genuine vs Schedule-Derived vs Operational vs Simulated

| Data Tier | Source | Examples | Rules Enforced |
|---|---|---|---|
| **Genuine Institutional Master** | Excel Workbooks → `src/data/institutional/*.json` & MongoDB master mirrors | Student Roll Nos, Names, Sections, 63 Proctors, 137 Staff, Mon–Sat Timetables | Never invented; unmapped or conflicted records preserved and logged in `dataQualityReport.json` (`404` findings) |
| **Schedule-Derived Status** | `calculateStaffAvailability()` & `detectSemesterStudentPeriod()` (`Asia/Kolkata`) | Staff `IN_CLASS`, `FREE_HOUR`, `BREAK`, `SCHEDULE_UNKNOWN`, `OFF_DUTY` | Free Hours render **`LOCATION UNKNOWN`** (`isPhysicalLocationVerified: false`); missing timetable sheets classify as `SCHEDULE_UNKNOWN`, never `FREE_HOUR` |
| **Verified Operational Records** | MongoDB Atlas Collections (`icp_tickets`, `attendance_records`, `detention_notices`, `audit_logs`) | Faculty attendance submissions, detention notices, closed-loop ICP tickets, immutable audit events | Optimistic concurrency (`version`), Zod validation, RBAC enforcement, transaction/ordered commit |
| **Simulated Demo Telemetry** | `serverInstitutionalStore.ts` (`seededFloat`) | Demo student Wi-Fi AP/RSSI/MAC leases, demo ERP/LMS percentages | Explicitly flagged `isSimulated: true`; **stripped completely** before saving to MongoDB `students` |

---

## MongoDB Driver, Connection Reuse & Transaction Strategy

### `src/lib/db/mongodb.ts`
- **Driver:** Official `mongodb` Node.js driver v7 (`MongoClient`) with `maxPoolSize: 10`, `minPoolSize: 1`, `serverSelectionTimeoutMS: 5000`, `connectTimeoutMS: 5000`, `socketTimeoutMS: 15000`.
- **Serverless Connection Reuse:** Caches connected `MongoClient` & `clientPromise` on `globalThis.__adityaMongoCache` so hot-reloading Next.js dev servers and multi-invocation serverless functions reuse pools without connection leaks.
- **Environment Validation:** `getValidatedDatabaseEnv()` validates `MONGODB_URI` (`mongodb://` or `mongodb+srv://`) and `MONGODB_DB_NAME` via Zod, throwing `DatabaseConfigError` / `DatabaseUnavailableError` for graceful `HTTP 503` responses without ever pretending failed writes succeeded.
- **Transactions (`withTransactionSupport`):** Automatically runs real multi-document ACID transactions (`session.withTransaction`) on MongoDB Atlas replica sets and sharded clusters; cleanly detects single-node standalone topologies (`topology.description.type === 'Single'` or error code `20`) to run ordered conditional updates safely.

---

## MongoDB Collections & Indexes (`src/lib/db/collections.ts`)

| Collection | Primary Identifiers / Unique Indexes | Secondary Query Indexes |
|---|---|---|
| `users` | `empId` (unique), `normalizedEmail` (unique) | `{ role: 1, isActive: 1 }` |
| `students` | `rollNo` (unique) | Derived queries from master schema |
| `staff` | `empId` (unique) | — |
| `timetables` | `sectionKey` (unique) | `{ academicYear: 1, semester: 1, effectiveFrom: 1 }` |
| `icp_tickets` | `ticketId` (unique) | `{ status: 1, updatedAt: -1 }`, `{ assignedProctorEmpId: 1, status: 1 }`, `{ studentRollNo: 1, createdAt: -1 }` |
| `audit_logs` | Append-only (`auditId`) | `{ timestamp: -1 }`, `{ actorId: 1, timestamp: -1 }` |
| `attendance_records` | `{ studentRollNo: 1, date: 1, period: 1 }` (unique) | Verified attendance summaries |
| `detention_notices` | `noticeId` (unique) | `{ studentRollNo: 1, status: 1 }` |
| `data_import_jobs` | `importId` (unique) | `{ startedAt: -1 }` |

---

## Backup, Recovery & Cloud Deployment

1. **Master JSON Immutability:** Source Excel files (`src/data/*.xlsx/.xls`) and normalized master JSONs (`src/data/institutional/*.json`) remain versioned in Git and are never deleted or overwritten during database imports. Re-running `migrate-institutional-data` restores/updates `users`, `staff`, `students`, and `timetables` idempotently.
2. **Atlas Continuous Backups & Point-in-Time Recovery:** Enable Atlas Cloud Backups on M10+ clusters (or scheduled `mongodump --uri="$MONGODB_URI" --db=aditya_aiml_institutional` snapshots on M0/local instances) targeting operational collections (`icp_tickets`, `audit_logs`, `attendance_records`, `detention_notices`, `users`).
3. **Production Deployment (Vercel / Node.js):**
   - Set environment variables cleanly in your host secret manager (never commit `.env.local`):
     - `MONGODB_URI` (Atlas SRV URI with least-privilege DB user)
     - `MONGODB_DB_NAME=aditya_aiml_institutional`
     - `INSTITUTIONAL_SESSION_SECRET` (32+ random bytes for HMAC-SHA256 cookies)
   - After deploying, sign in as `ADMIN` and trigger `POST /api/admin/imports` (or run CLI migration) once, then verify all 18 indexes and collection counts on `/api/admin/health`.

---

## Institutional Bell Schedule & Staff Status Engine

All live period evaluations use `INSTITUTIONAL_TIMEZONE = 'Asia/Kolkata'`:
- **Slots:** `S1` (`09:30–10:20`), `S2` (`10:20–11:10`), `Morning Break` (`11:10–11:20`), `S3` (`11:20–12:10`), `S4` (`12:10–13:10` Lunch), `S5` (`13:10–14:00`), `S6` (`14:00–14:50`), `Afternoon Break` (`14:50–15:00`), `S7` (`15:00–15:50`), `S8` (`15:50–16:30`).
- **Monday–Saturday:** Active institutional academic days; **Sunday & outside `09:30–16:30 IST`** evaluate as `OFF_DUTY`.
- **Staff Status Precedence (`calculateStaffAvailability`):** `OFF_DUTY` → `SCHEDULE_UNKNOWN` (`!hasVerifiedTimetable`) → `ON_DUTY` → `IN_MEETING` → `IN_CLASS` → `BREAK` → `FREE_HOUR`.
