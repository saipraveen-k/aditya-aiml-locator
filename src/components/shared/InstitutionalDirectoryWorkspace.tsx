'use client';

import React, { useMemo, useState } from 'react';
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
} from 'lucide-react';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';

export const InstitutionalDirectoryWorkspace: React.FC = () => {
  const { staffList, proctors, dataQualityReport, auditLogs, currentUser } = useInstitutionalData();
  const [activeTab, setActiveTab] = useState<'PROCTORS' | 'DATA_QUALITY' | 'AUDIT'>('PROCTORS');
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'ERROR' | 'WARNING' | 'INFO'>('ALL');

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
            Proctor Allocations, Data Quality Audit & Security Logs
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Extracted from 9 institutional Excel workbooks • Academic vs Microsoft/Google Cloud mappings preserved independently
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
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
        </div>
      </div>

      {/* Search Bar */}
      {activeTab !== 'AUDIT' && (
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
                  VI Sem: {p.academicWardsVI.length}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  IV Sem: {p.academicWardsIV.length}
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
    </div>
  );
};
