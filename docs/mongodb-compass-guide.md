# MongoDB Compass Visual Inspection & Testing Guide

**Database Name:** `aditya_aiml_institutional`  
**Department:** Artificial Intelligence & Machine Learning — Aditya University  

This guide explains how to connect **MongoDB Compass** to your development, testing, or Atlas production cluster to inspect collections, verify indexes, validate data imports, and troubleshoot common connectivity issues.

---

## 1. Environment Separation (Dev vs Test vs Production)

Never share the same database name between test scripts and production data:

| Environment | `MONGODB_DB_NAME` | Notes |
|---|---|---|
| **Local Development** | `aditya_aiml_institutional_dev` | Local `mongod` (`mongodb://127.0.0.1:27017`) or dedicated dev Atlas cluster |
| **Automated Test Suite** | `aditya_aiml_institutional_test` | Used automatically by `verify-mongodb-integration.ts` (`db.dropDatabase()` guard checks for `test`) |
| **Production / Staging** | `aditya_aiml_institutional` | MongoDB Atlas M0/M10+ replica-set cluster with full ACID multi-document transaction support |

---

## 2. Connecting MongoDB Compass

### Connecting to MongoDB Atlas
1. In **MongoDB Atlas → Database → Connect → Compass**, copy your SRV connection string:
   ```text
   mongodb+srv://<db_user>:<db_password>@<cluster-host>.mongodb.net/aditya_aiml_institutional?retryWrites=true&w=majority
   ```
2. Open **MongoDB Compass → New Connection**.
3. Paste the connection string (URL-encode special characters in `<db_password>` if any) and click **Save & Connect**.
4. In the left sidebar, expand database **`aditya_aiml_institutional`**.

### Connecting to Local MongoDB (Development)
1. Use URI: `mongodb://127.0.0.1:27017/aditya_aiml_institutional_dev`
2. Click **Connect**.

---

## 3. Initial Collection Sync via UI or CLI

If collections have not been populated yet, run one of the following:
- **Via Command Line (after compiling TypeScript):**
  ```bash
  # Step 1: Preview validation counts without writing
  node scripts/migrate-institutional-data.ts --dry-run

  # Step 2: Run idempotent bulkWrite sync (batches of 200)
  node scripts/migrate-institutional-data.ts --scope=ALL --batch-size=200
  ```
- **Via Portal (HOD / Admin):**
  Open **Institutional Directory → MongoDB & Imports**, click **Dry-Run Validation**, then **Sync to MongoDB**.

> **Zero Simulated Telemetry Rule:** The migration script explicitly strips demo attendance percentages, simulated Wi-Fi RSSI/MAC telemetry, and discrepancy banners before writing to `students`. Real attendance belongs strictly in `attendance_records`.

---

## 4. Sample MongoDB Compass Validation Queries

Paste these filters into the **Filter** bar in MongoDB Compass for each collection:

### `users` (64 Initial Institutional Accounts)
- **Find HOD Admin account:**
  ```json
  { "role": "ADMIN" }
  ```
- **Find active Proctors managing VI Semester wards (`24B11AI...`):**
  ```json
  { "role": "PROCTOR", "isActive": true, "assignedWardRollNos": { "$regex": "^24B11AI" } }
  ```

### `students` (2,006 Verified IV & VI Semester Students)
- **Inspect Semester IV Cloud-Program students missing an Academic Proctor:**
  ```json
  { "semester": "IV", "cloudProgramProctor": { "$ne": null }, "academicProctor": null }
  ```
- **Inspect conflicted Academic Proctor row (`26B21AI163`):**
  ```json
  { "rollNo": "26B21AI163" }
  ```
- **Confirm zero simulated telemetry leaked into DB master (`should return 2006`):**
  ```json
  { "telemetry": { "$exists": false }, "overallAttendance": { "$exists": false } }
  ```

### `staff` (137 Canonical Staff Records)
- **Verify merged multi-assignment schedules in Wednesday Period 5 (`S5`):**
  ```json
  { "weeklySchedule.Wed.S5.1": { "$exists": true } }
  ```
- **List staff lacking individual timetable sheets (`SCHEDULE_UNKNOWN` cohort, 31 staff):**
  ```json
  { "hasVerifiedTimetable": false }
  ```

### `timetables` (17 Section Schedules: 11 IV-Sem + 6 VI-Sem)
- **Inspect `VI-T5` shifted lunch (`S5` Break):**
  ```json
  { "semester": "VI", "ttCode": "T5" }
  ```

### `icp_tickets` (Escalation Lifecycle Collection)
- **List all active unresolved `OPEN` Urgent escalations:**
  ```json
  { "status": "OPEN", "priority": "URGENT" }
  ```
  *Sort:* `{ "updatedAt": -1 }`
- **Inspect closed-loop tickets with state transition history >= 3 entries:**
  ```json
  { "history.2": { "$exists": true } }
  ```

### `audit_logs` (Append-Only Immutable Governance Trail)
- **Inspect recent contact reveals & unauthorized attempts:**
  ```json
  { "action": { "$regex": "CONTACT" } }
  ```
  *Sort:* `{ "timestamp": -1 }`

### `attendance_records` (Verified Institutional Attendance Only)
- **Check attendance records for a specific student & date:**
  ```json
  { "studentRollNo": "24B11AI001", "date": "2026-12-16" }
  ```

### `detention_notices`
- **Find active unacknowledged detention notices:**
  ```json
  { "status": "ISSUED", "shortage": { "$gt": 15 } }
  ```

### `data_import_jobs`
- **Inspect import batches and error summaries:**
  ```json
  {}
  ```
  *Sort:* `{ "startedAt": -1 }`

---

## 5. Verifying Indexes in Compass

Open each collection → **Indexes** tab to verify all 18 managed indexes:
- `users`: `idx_users_empId_unique` (`{ empId: 1 }` UNIQUE), `idx_users_email_unique` (`{ normalizedEmail: 1 }` UNIQUE), `idx_users_role_active`
- `students`: `idx_students_rollNo_unique` (`{ rollNo: 1 }` UNIQUE)
- `staff`: `idx_staff_empId_unique` (`{ empId: 1 }` UNIQUE)
- `timetables`: `idx_timetables_sectionKey_unique` (`{ sectionKey: 1 }` UNIQUE), `idx_timetables_year_sem_eff`
- `icp_tickets`: `idx_icp_ticketId_unique` (`{ ticketId: 1 }` UNIQUE), `idx_icp_status_updated`, `idx_icp_proctor_status`, `idx_icp_student_created`
- `audit_logs`: `idx_audit_timestamp_desc` (`{ timestamp: -1 }`), `idx_audit_actor_timestamp`
- `attendance_records`: `idx_att_roll_date_period_unique` (`{ studentRollNo: 1, date: 1, period: 1 }` UNIQUE)
- `detention_notices`: `idx_detention_noticeId_unique` (`{ noticeId: 1 }` UNIQUE), `idx_detention_roll_status`
- `data_import_jobs`: `idx_import_id_unique` (`{ importId: 1 }` UNIQUE), `idx_import_startedAt_desc`

---

## 6. Troubleshooting Common Issues

1. **Atlas Connection Timeout / `DB_UNAVAILABLE (503)`:**
   - Ensure your current IP (or `0.0.0.0/0` for dynamic serverless hosts like Vercel) is added under **Atlas → Network Access**.
   - Check that `<db_password>` contains no unescaped `@`, `:`, or `/` characters (`encodeURIComponent` them).
2. **`IllegalOperation: Transaction numbers are only allowed on a replica set member`:**
   - Occurs if you run `retryWrites=true` on a standalone single-node local `mongod`. Ensure standalone URIs omit `?retryWrites=true`. Application code handles both Atlas replica-set ACID transactions and standalone fallback automatically via `withTransactionSupport()`.
3. **Duplicate Key Error (`E11000`):**
   - Triggered intentionally when inserting duplicate `empId`, `normalizedEmail`, `rollNo`, `ticketId`, or `(studentRollNo, date, period)`. Re-run `migrate-institutional-data` rather than manually importing duplicate documents; the built-in `bulkWrite` upsert handles repeatable runs cleanly.
