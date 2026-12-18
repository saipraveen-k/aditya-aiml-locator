'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Database,
  Users,
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  Info,
  Search,
  FileSpreadsheet,
  Lock,
  RefreshCw,
  Play,
  GraduationCap,
} from 'lucide-react';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import { StudentYearRoster } from '@/components/shared/StudentYearRoster';
import { Student } from '@/types/institutional';

export const InstitutionalDirectoryWorkspace: React.FC<{ onSelectStudent?: (student: Student) => void }> = ({
  onSelectStudent,
}) => {
  const { students, staffList, proctors, dataQualityReport, auditLogs, currentUser, dbConfigured, refreshAuditLogs } =
    useInstitutionalData();
  const [activeTab, setActiveTab] = useState<'STUDENTS' | 'PROCTORS' | 'DATA_QUALITY' | 'AUDIT' | 'DB_OPS'>('STUDENTS');
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'ERROR' | 'WARNING' | 'INFO'>('ALL');
  const [dbHealth, setDbHealth] = useState<{
    connected: boolean;
    configured: boolean;
    mode: string;
    dbName: string;
    latencyMs: number | null;
    indexesVerified?: number;
    collections?: Record<string, number> | null;
    error?: string;
  } | null>(null);
  const [importJobs, setImportJobs] = useState<
    Array<{
      importId: string;
      status: string;
      importedBy: string;
      startedAt: string;
      insertedCount: number;
      updatedCount: number;
      skippedCount: number;
      errorCount: number;
    }>
  >([]);
  const [importBusy, setImportBusy] = useState(false);
  const [importOutput, setImportOutput] = useState<string | null>(null);

  const loadAdminDbOps = React.useCallback(async () => {
    if (currentUser?.role !== 'ADMIN') return;
    try {
      const [hRes, iRes] = await Promise.all([
        fetch('/api/admin/health', { cache: 'no-store' }),
        fetch('/api/admin/imports?limit=15', { cache: 'no-store' }),
      ]);
      if (hRes.ok || hRes.status === 503) {
        setDbHealth(await hRes.json());
      }
      if (iRes.ok) {
        const iData = await iRes.json();
        setImportJobs(iData.items || []);
      }
    } catch {
      // ignore
    }
  }, [currentUser?.role]);

  useEffect(() => {
    if (activeTab === 'DB_OPS') {
      void loadAdminDbOps();
    }
  }, [activeTab, loadAdminDbOps]);

  const handleRunImport = async (dryRun: boolean) => {
    setImportBusy(true);
    setImportOutput(null);
    try {
      const res = await fetch('/api/admin/imports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dryRun, scope: 'ALL' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportOutput(data.error || 'Import request rejected.');
      } else {
        const r = data.report;
        const c = r.counts;
        // A dry run writes nothing, so report what it validated; a sync reports inserted/updated
        setImportOutput(
          dryRun
            ? `DRY RUN (${r.importId}): validated ${c.users.candidate} users, ${c.staff.candidate} staff, ${c.students.candidate} students, ${c.timetables.candidate} timetables • ${r.validationErrors.length} validation errors • nothing written`
            : `SYNC COMPLETED (${r.importId}): Users +${c.users.inserted} new / ${c.users.updated} updated, Staff +${c.staff.inserted} / ${c.staff.updated}, Students +${c.students.inserted} / ${c.students.updated}, Timetables +${c.timetables.inserted} / ${c.timetables.updated}, removed ${c.staff.removed + c.students.removed + c.timetables.removed} no longer in source`
        );
        void loadAdminDbOps();
        void refreshAuditLogs();
      }
    } catch {
      setImportOutput('Failed to communicate with import API.');
    } finally {
      setImportBusy(false);
    }
  };

  const filteredProctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return proctors.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.empId.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
      );
    });
  }, [proctors, search]);

  const filteredIssues = useMemo(() => {
    const issues = dataQualityReport?.issues || [];
    const q = search.trim().toLowerCase();
    return issues
      .filter((i) => {
        if (severityFilter !== 'ALL' && i.severity !== severityFilter) return false;
        if (!q) return true;
        return (
          i.entityId.toLowerCase().includes(q) ||
          i.message.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q)
        );
      })
      .slice(0, 120);
  }, [dataQualityReport, severityFilter, search]);

  const summary = dataQualityReport?.summary;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 p-5 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#004B87]/10 text-[#004B87] dark:bg-aditya-gold/15 dark:text-aditya-gold border border-[#004B87]/30 dark:border-aditya-gold/30">
            Institutional Directory & Governance
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-[#003B73] dark:text-white mt-1">
            Student Roster by Year, Proctor Allocations & Audit Logs
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Imported from the institutional Excel workbooks (2026-27 timetables updated 16-12-2026) • 2nd and 3rd years listed separately
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('STUDENTS')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              activeTab === 'STUDENTS'
                ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950'
                : 'bg-slate-100 dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Students by Year ({students.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('PROCTORS')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              activeTab === 'PROCTORS'
                ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950'
                : 'bg-slate-100 dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Proctor Mapping ({proctors.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('DATA_QUALITY')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              activeTab === 'DATA_QUALITY'
                ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950'
                : 'bg-slate-100 dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Data Quality Report ({summary?.totalIssues || 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('AUDIT')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              activeTab === 'AUDIT'
                ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950'
                : 'bg-slate-100 dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Audit Trail ({auditLogs.length})</span>
          </button>
          {currentUser?.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => setActiveTab('DB_OPS')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                activeTab === 'DB_OPS'
                  ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950'
                  : 'bg-slate-100 dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>MongoDB & Imports</span>
            </button>
          )}
        </div>
      </div>

      {activeTab === 'STUDENTS' && <StudentYearRoster onSelectStudent={onSelectStudent} />}

      {/* Search Bar */}
      {(activeTab === 'PROCTORS' || activeTab === 'DATA_QUALITY') && (
        <div className="relative">
          <Search className="w-4 h-4 text-aditya-gold absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeTab === 'PROCTORS'
                ? 'Search proctor by name or Emp ID...'
                : 'Search data quality issues by roll number, staff ID, or category...'
            }
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-aditya-gold"
          />
        </div>
      )}

      {activeTab === 'PROCTORS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProctors.map((p) => (
            <div
              key={`${p.empId}-${p.name}`}
              className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-[#003B73] dark:text-white">{p.name}</h3>
                  <p className="text-[11px] font-mono text-slate-500">
                    Emp ID: {p.empId || 'Unassigned'} • {p.designation}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-aditya-gold/15 text-aditya-gold-dark dark:text-aditya-gold text-xs font-mono font-bold">
                  {p.totalWards} Wards
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-700 dark:text-blue-300">
                  3rd Yr (VI): {p.academicWardsVI.length}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  2nd Yr (IV): {p.academicWardsIV.length}
                </span>
                {p.cloudWards.length > 0 && (
                  <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-700 dark:text-purple-300">
                    Cloud Program ({p.cloudWards[0]?.program}): {p.cloudWards.length}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'DATA_QUALITY' && summary && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            <div className="p-3.5 rounded-xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-mono uppercase text-slate-500 block">Unique Staff</span>
              <span className="text-xl font-black font-mono text-slate-900 dark:text-white">{summary.totalUniqueStaff}</span>
              <span className="text-[10px] text-slate-500 block">{summary.staffWithVerifiedTimetable} w/ Timetable</span>
            </div>
            <div className="p-3.5 rounded-xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-mono uppercase text-slate-500 block">Total Students</span>
              <span className="text-xl font-black font-mono text-slate-900 dark:text-white">{summary.totalStudents}</span>
              <span className="text-[10px] text-slate-500 block">IV: {summary.studentsBySemester.IV} • VI: {summary.studentsBySemester.VI}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
              <span className="text-[10px] font-mono uppercase text-rose-600 block">Conflicts / Errors</span>
              <span className="text-xl font-black font-mono text-rose-700 dark:text-rose-300">{summary.errorsCount}</span>
              <span className="text-[10px] text-rose-600 block">Proctor / ID Conflicts</span>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <span className="text-[10px] font-mono uppercase text-amber-600 block">Unmapped Proctors</span>
              <span className="text-xl font-black font-mono text-amber-700 dark:text-amber-300">{summary.unmappedAcademicProctorStudents}</span>
              <span className="text-[10px] text-amber-600 block">Need Academic Mapping</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-mono uppercase text-slate-500 block">Missing TT</span>
              <span className="text-xl font-black font-mono text-slate-800 dark:text-slate-200">{summary.missingTimetableStudents}</span>
              <span className="text-[10px] text-slate-500 block">Students w/o Section</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-mono uppercase text-slate-500 block">Unmatched Staff ID</span>
              <span className="text-xl font-black font-mono text-slate-800 dark:text-slate-200">{summary.unmatchedFacultyWithoutEmpId}</span>
              <span className="text-[10px] text-slate-500 block">External / Trainers</span>
            </div>
          </div>

          {/* Severity Filter */}
          <div className="flex gap-2">
            {(['ALL', 'ERROR', 'WARNING', 'INFO'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  severityFilter === sev
                    ? 'bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950'
                    : 'bg-white dark:bg-[#121317] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[450px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {filteredIssues.map((issue) => (
              <div key={issue.id} className="p-3.5 flex items-start gap-3 text-xs">
                {issue.severity === 'ERROR' ? (
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                ) : issue.severity === 'WARNING' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{issue.id}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-bold">
                      {issue.category}
                    </span>
                    <span className="font-mono text-[11px] text-aditya-gold-dark dark:text-aditya-gold">
                      {issue.entityType}:{issue.entityId}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 mt-0.5">{issue.message}</p>
                  {issue.source && <span className="text-[10px] text-slate-400">Source: {issue.source}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'AUDIT' && (
        <div className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-aditya-navy-900 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold font-mono text-slate-700 dark:text-slate-200">
              <Lock className="w-4 h-4 text-aditya-gold" />
              <span>Institutional Security & Sensitive Action Audit Trail</span>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              Role: {currentUser?.role} ({staffList.length} Staff Protected)
            </span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[450px] overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-[#004B87] dark:text-aditya-gold">{log.action}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px]">
                      {log.actorRole}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">{log.actorName}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                    Target: <strong>{log.target}</strong> — {log.details}
                  </p>
                </div>
                <span className="text-[10px] font-mono text-slate-400 shrink-0">
                  {new Date(log.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'DB_OPS' && currentUser?.role === 'ADMIN' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-[#003B73] dark:text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-aditya-gold" />
                  <span>MongoDB Atlas Health & Authorized Master Sync</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Database: <code>{dbHealth?.dbName || 'aditya_aiml_institutional'}</code> • Status:{' '}
                  <strong>{dbHealth?.mode || (dbConfigured ? 'CHECKING...' : 'MASTER_JSON_READ_ONLY')}</strong>
                  {dbHealth?.latencyMs !== null && dbHealth?.latencyMs !== undefined && ` (${dbHealth.latencyMs}ms)`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void loadAdminDbOps()}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-aditya-navy-900 text-xs font-bold flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Health</span>
                </button>
                <button
                  type="button"
                  disabled={importBusy}
                  onClick={() => void handleRunImport(true)}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Dry-Run Validation</span>
                </button>
                <button
                  type="button"
                  disabled={importBusy || !dbConfigured}
                  onClick={() => void handleRunImport(false)}
                  className="px-3 py-1.5 rounded-xl bg-[#004B87] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Sync to MongoDB</span>
                </button>
              </div>
            </div>

            {importOutput && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 font-mono text-xs text-[#004B87] dark:text-aditya-gold">
                {importOutput}
              </div>
            )}

            {dbHealth?.collections && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {Object.entries(dbHealth.collections).map(([colName, count]) => (
                  <div key={colName} className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/60 border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] font-mono text-slate-500 block">{colName}</span>
                    <span className="text-lg font-black font-mono text-slate-900 dark:text-white">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#121317] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-aditya-navy-900 text-xs font-bold font-mono">
              Recorded Data Import Jobs ({importJobs.length})
            </div>
            {importJobs.length === 0 ? (
              <div className="p-4 text-xs text-slate-500 font-mono">No MongoDB import jobs recorded yet.</div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[300px] overflow-y-auto">
                {importJobs.map((job) => (
                  <div key={job.importId} className="p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-[#004B87] dark:text-aditya-gold">{job.importId}</span>{' '}
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold">
                        {job.status}
                      </span>
                      <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                        +{job.insertedCount} inserted • {job.updatedCount} updated • {job.skippedCount} skipped • {job.errorCount} errors • By {job.importedBy}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      {new Date(job.startedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
