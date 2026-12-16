# Institutional Data Pipeline & Quality Report

## 1. Source Workbooks & Integration Mapping (`src/data/`)

All nine institutional spreadsheets located in `src/data/` are parsed and normalized by [`scripts/import-institutional-data.py`](../scripts/import-institutional-data.py) into six canonical JSON datasets inside `src/data/institutional/`. No workbook or sheet is silently ignored.

| # | Source Workbook | Sheets Parsed | Extracted Entities & Normalization Role |
|---|---|---|---|
| 1 | `staff list.xlsx` | `Staff list Updated` | Authoritative faculty & programmer master (`Emp ID`, Name, Designation, Category, Mobile). Cross-checked for mobile shifts. |
| 2 | `AIML_INDIVIDUALS.xlsx` | `INDIVIDUALS`, `Sheet1`, `VI-T1..T6`, `IV-T1..T11` | Individual Monday–Saturday staff & programmer timetables (preserving `\n` multi-assignments & shaded lab-support cells), cross-referenced faculty contacts, and room/subject lookup matrices. |
| 3 | `Course allocation (1) (3).xls` | `Sheet1` | Legacy BIFF `.xls` faculty course & mathematics allocations (`411`, `2850`, etc.) merged into staff duties. |
| 4 | `AIML_IVSEM_TIMETABLE_07-12-26.xlsx` | `IV-T1`..`IV-T11` *(skips 2 legacy `III-TT1` sheets as INFO)* | Normalized IV Semester section timetables (`11` sections: `TT-1`..`TT-11`), merged multi-period blocks, classrooms, and course-to-faculty maps. |
| 5 | `AIML_VISEM_TIMETABLES_07-12-26.xlsx` | `VI-T1`..`VI-T6` | Normalized VI Semester section timetables (`6` sections: `TT-1`..`TT-6`, including `VI-T5 THUB` shifted `S5` lunch). |
| 6 | `AIML(IV&VI).xlsx` | `VI-SEM`, `IV-SEM(AIML)`, `IV-SEM(MS)` | Master student enrollment rosters (`2,006` students across Semesters `IV` & `VI`), home room/section mappings, and course-faculty allocations per roll number. |
| 7 | `IV sem proctoring list_final.xlsx` | `Sheet1`, `Sheet2` | Authoritative IV Semester Academic Proctor assignments (`63` total institutional proctors; flags conflicting mapping on `26B21AI163`). |
| 8 | `2026-27_VI sem Proctoring Mapping.xlsx` | Section / Proctor sheets | Authoritative VI Semester Academic Proctor assignments (`AIML-1`..`AIML-6`, `539` students). |
| 9 | `2026-27_IV_Microsoft_Google Cloud_Proctor mapping.xlsx` | `Microsoft`, `Google Cloud` | Industry certification cloud-program mentors (`cloudProgramProctor`) stored separately so they **never overwrite** `academicProctor`. |

---

## 2. Generated Datasets (`src/data/institutional/`)

| Output File | Count / Contents | Notes |
|---|---|---|
| `staffMaster.json` | **137 Staff** | `125` Emp-ID holders + `12` external timetable faculty (`EXT-*`). Merged via Emp ID + verified name aliases (e.g., `5054 BULUSU KAMESWARA SARMA`, `6974 SATYAVADA S LAKSHMI SRI HARINI`). |
| `studentsMaster.json` | **2,006 Students** | `1,467` IV Sem (`25B11AI...` / `26B21AI...`) + `539` VI Sem (`24B11AI...`), each carrying independent `academicProctor`, optional `cloudProgramProctor`, `proctorConflicts`, and `courseAllocations`. |
| `proctorsMaster.json` | **63 Proctors** | Linked by Emp ID with separated `academicWardsIV`, `academicWardsVI`, and `cloudWards`. |
| `timetablesMaster.json` | **17 Section Schedules** | 11 IV-Sem + 6 VI-Sem `AcademicSection` objects, using canonical 8-slot `S1`..`S8` IST bell timings (`W.E.F. 07-12-2026`). |
| `courseAllocations.json` | Course Allocation Index | Student-to-subject faculty mappings extracted from `AIML(IV&VI).xlsx`. |
| `dataQualityReport.json` | **404 Quality Issues** | Full machine-readable log of unresolved/conflicting institutional records. |

---

## 3. Data Quality Report Summary (Latest Run)

| Metric | Value | Meaning / Resolution Handling |
|---|---|---|
| Total Unique Staff | `137` | Canonical profiles after Emp ID + alias deduplication |
| Staff With Verified Timetable | `106` | Active weekly grid in `AIML_INDIVIDUALS.xlsx` |
| Staff Without Timetable Sheet | `31` | Classified strictly as `SCHEDULE_UNKNOWN` (never `FREE_HOUR`) |
| Unmatched Faculty Without Emp ID | `12` | External/T-Hub instructors flagged `WARNING` (`EXT-*`) |
| Total Students (IV / VI) | `2,006` (`1,467` / `539`) | Zero duplicate roll numbers |
| Total Canonical Proctors | `63` | Academic & Cloud mappings kept cleanly separated |
| Unmapped Academic Proctor Students | `120` | `85` Microsoft + `35` Google Cloud students lacking an academic proctor row in `IV sem proctoring list_final.xlsx`; reported transparently |
| Missing Student Timetable Assignments | `164` | Cloud-track or unsectioned students with no section row in `AIML(IV&VI).xlsx`; flagged cleanly |
| Invalid or Missing Contacts | `24` | Includes shifted programmer mobile sequence (`5512`–`6528`) cross-checked between `staff list.xlsx` & `AIML_INDIVIDUALS.xlsx` (`CONFLICTING_CONTACT`) and missing numbers |
| Proctor Mapping Error (`ERROR`) | `1` | Roll `26B21AI163` mapped to `G.V.S. Srinivas` in `Sheet1` and `K. Naga Jyothi` in `Sheet2` of `IV sem proctoring list_final.xlsx` — preserved in `proctorConflicts` for manual HOD review |
| Skipped Legacy Sheets (`INFO`) | `2` | Legacy `III-TT1 (2)` and `III-TT1 (3)` (`W.E.F 29-06-2026`) inside `AIML_IVSEM_TIMETABLE_07-12-26.xlsx` logged & excluded from IV-sem resolution |

---

## 4. Re-Running Ingestion & Verification Scripts

### Re-Ingest Excel Workbooks
```bash
python -m pip install openpyxl xlrd
python scripts/import-institutional-data.py
```

### Verification & Test Suites
1. **Unit, Data Consistency & Availability Engine Suite** ([`scripts/verify-institutional-platform.ts`](../scripts/verify-institutional-platform.ts)):
   Covers all 9 workbooks consistency, proctor separation & conflict retention, session HMAC verification, RBAC contact masking & ward isolation, IV & VI semester timetable resolution (including `VI-T5` shifted lunch), staff search & profile, all 7 staff status classifications (`IN_CLASS`, `FREE_HOUR`, `BREAK`, `IN_MEETING`, `ON_DUTY`, `SCHEDULE_UNKNOWN`, `OFF_DUTY` Sunday & after-hours), multi-section & multiline multi-assignments, programmer schedules, Free-Hour Intelligence, and ICP ticket lifecycle.
2. **Live Server API & Security Integration Suite** ([`scripts/verify-api-and-security.mjs`](../scripts/verify-api-and-security.mjs)):
   Runs against `next start` to verify zero unauthenticated PII in SSR HTML, HTTP `401` gating on private endpoints, `HttpOnly` session cookies, audited `/api/institutional/contact` reveal, HTTP `403` Proctor non-ward contact isolation, and cookie cleanup on logout.
3. **Classroom / Building Mapping Test** ([`scripts/test-room-mapping.js`](../scripts/test-room-mapping.js)): Verifies campus building & floor mapping helpers.
