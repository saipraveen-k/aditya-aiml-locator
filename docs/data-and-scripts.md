# Institutional Data Pipeline & Quality Report

## 1. Source Workbooks & Integration Mapping (`src/data/`)

The 2026-27 spreadsheets in `src/data/` are parsed and normalized by [`scripts/import-institutional-data.py`](../scripts/import-institutional-data.py) into six JSON datasets inside `src/data/institutional/`. `npm run db:migrate` then loads them into MongoDB, which the portal reads at runtime.

| # | Source Workbook | Sheets Parsed | Role |
|---|---|---|---|
| 1 | `staff list.xlsx` | `Staff list Updated…`, `DevOpsTraining` | Faculty & programmer master (Emp ID, name, designation, mobile). |
| 2 | `Course allocation (1) (3).xls` | `Sheet1` | Mathematics / non-AIML faculty with Emp IDs and mobiles. |
| 3 | `AIML Individuals - 4th Semester + 6th Semester 2026-27.xlsx` | `Individual timetables`, `Programmers`, `IV-T1..IV-T11`, `VI-T1..VI-T6` | Every faculty and programmer weekly timetable plus every class timetable (dated 16-12-2026). Its mobile numbers win over the older staff list. |
| 4 | `AIML_IV_Sem_Room_Wise_Allocation.xlsx` | one sheet per timetable | IV Sem class codes per room and course allocation: lead faculty, lab sessions, 2nd faculty, programmer. |
| 5 | `AIML_VI_Sem_Room_Wise_Allocation.xlsx` | one sheet per timetable | The same for VI Sem. |
| 6 | `AIML(IV&VI).xlsx` | `VI-SEM`, `IV-SEM(AIML)`, `IV-SEM(MS)` | Student enrollment (2,006 students) and each student's timetable / room selection. |
| 7 | `IV sem proctoring list_final.xlsx` | `Sheet1`, `Sheet2` | IV Sem academic proctors (flags the conflicting mapping of `26B21AI163`). |
| 8 | `2026-27_VI sem Proctoring Mapping.xlsx` | `Student list` | VI Sem academic proctors (539 students). |
| 9 | `2026-27_IV_Microsoft_Google Cloud_Proctor mapping.xlsx` | `Microsoft`, `Google Cloud` | Cloud-program mentors (`cloudProgramProctor`), kept separate from `academicProctor`. |

---

## 2. Generated Datasets (`src/data/institutional/`)

| Output File | Contents | Notes |
|---|---|---|
| `staffMaster.json` | **137 staff** | 128 with Emp IDs + 9 external trainers (`EXT-*`), merged by Emp ID and verified name aliases. |
| `studentsMaster.json` | **2,006 students** | 1,467 IV Sem (2nd year) + 539 VI Sem (3rd year), each with `academicProctor`, optional `cloudProgramProctor` and `proctorConflicts`. |
| `proctorsMaster.json` | **63 proctors** | `academicWardsIV`, `academicWardsVI` and `cloudWards` kept separate. |
| `timetablesMaster.json` | **17 sections** | 11 IV Sem + 6 VI Sem, 8-slot `S1`..`S8` IST bell timings; each classroom carries its class code and course/lab allocation. |
| `courseAllocations.json` | Course allocation index | Student-to-subject faculty mappings from `AIML(IV&VI).xlsx`. |
| `dataQualityReport.json` | **478 issues** | Machine-readable log of unresolved or conflicting records (phone numbers masked). |

---

## 3. Data Quality Report Summary (Latest Run)

| Metric | Value | Meaning |
|---|---|---|
| Staff with a verified timetable | `121` of `137` | The other 16 are shown as `SCHEDULE_UNKNOWN`, never `FREE_HOUR`. |
| External trainers without Emp ID | `9` | `EXT-*` records, including the workbook's "TEMP FACULTY" placeholder. |
| Students without a timetable assignment | `236` | Cloud-track students with no section row, plus 74 VI Sem students listed in the proctoring sheet but absent from `AIML(IV&VI).xlsx`. |
| Students without an academic proctor | `120` | Microsoft / Google Cloud students missing from `IV sem proctoring list_final.xlsx`. |
| Invalid or conflicting contacts | `25` | Missing / malformed numbers and staff-list vs timetable-workbook mismatches. |
| Conflicting faculty schedules | `13` | Same person double-booked in one period. |
| Proctor mapping error (`ERROR`) | `1` | `26B21AI163` has different proctors in Sheet1 and Sheet2; kept in `proctorConflicts` for HOD review. |

---

## 4. Re-Running Ingestion & Verification Scripts

### Re-Ingest Excel Workbooks
```bash
python -m pip install openpyxl xlrd
python scripts/import-institutional-data.py
npm run db:migrate
```

### Verification & Test Suites
1. **Unit, Data Consistency & Availability Engine Suite** ([`scripts/verify-institutional-platform.ts`](../scripts/verify-institutional-platform.ts)):
   Covers dataset consistency, proctor separation & conflict retention, session HMAC verification, RBAC contact masking & ward isolation, IV & VI semester timetable resolution, staff search & profile, all 7 staff status classifications (`IN_CLASS`, `FREE_HOUR`, `BREAK`, `IN_MEETING`, `ON_DUTY`, `SCHEDULE_UNKNOWN`, `OFF_DUTY` Sunday & after-hours), multi-section & multiline multi-assignments, programmer schedules, Free-Hour Intelligence, and ICP ticket lifecycle.
2. **Live Server API & Security Integration Suite** ([`scripts/verify-api-and-security.mjs`](../scripts/verify-api-and-security.mjs)):
   Runs against `next start` to verify zero unauthenticated PII in SSR HTML, HTTP `401` gating on private endpoints, `HttpOnly` session cookies, audited `/api/institutional/contact` reveal, HTTP `403` Proctor non-ward contact isolation, and cookie cleanup on logout.
