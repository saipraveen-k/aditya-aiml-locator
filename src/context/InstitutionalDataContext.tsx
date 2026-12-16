'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AcademicSection,
  AuditLogEntry,
  DataQualityReport,
  Proctor,
  Staff,
  Student,
  UserAccount,
} from '@/types/institutional';

export interface LoginCatalogItem {
  id: string;
  empId?: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'PROCTOR';
  title: string;
  cabin: string;
  avatarUrl: string;
  wardCount: number;
}

export interface InstitutionalBootStats {
  totalStudents: number;
  ivStudents: number;
  viStudents: number;
  totalStaff: number;
  totalProctors: number;
}

interface InstitutionalDataContextValue {
  currentUser: UserAccount | null;
  loginCatalog: LoginCatalogItem[];
  bootStats: InstitutionalBootStats | null;
  staffList: Staff[];
  students: Student[];
  proctors: Proctor[];
  sections: AcademicSection[];
  dataQualityReport: DataQualityReport | null;
  auditLogs: AuditLogEntry[];
  isLoadingAuth: boolean;
  isLoadingData: boolean;
  dbConfigured: boolean;
  authError: string | null;
  login: (params: {
    accountId?: string;
    email?: string;
    role?: 'ADMIN' | 'PROCTOR';
    passcode?: string;
    isRoleSwitch?: boolean;
  }) => Promise<boolean>;
  logout: () => Promise<void>;
  switchRole: (targetAccountId?: string) => Promise<boolean>;
  requestAuthorizedContact: (
    entityType: 'STAFF' | 'STUDENT',
    entityId: string,
    channel?: 'VIEW' | 'WHATSAPP' | 'SMS' | 'EMAIL' | 'COPY'
  ) => Promise<{ mobile?: string; phone?: string; email?: string; proctorPhone?: string } | null>;
  logAuditAction: (action: string, target: string, details: string) => Promise<void>;
  refreshAuditLogs: () => Promise<void>;
}

const InstitutionalDataContext = createContext<InstitutionalDataContextValue | undefined>(undefined);

export const InstitutionalDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [loginCatalog, setLoginCatalog] = useState<LoginCatalogItem[]>([]);
  const [bootStats, setBootStats] = useState<InstitutionalBootStats | null>(null);

  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [proctors, setProctors] = useState<Proctor[]>([]);
  const [sections, setSections] = useState<AcademicSection[]>([]);
  const [dataQualityReport, setDataQualityReport] = useState<DataQualityReport | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dbConfigured, setDbConfigured] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadBootstrap = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const res = await fetch('/api/institutional/bootstrap', { cache: 'no-store' });
      if (!res.ok) {
        if (res.status === 401) {
          setCurrentUser(null);
        }
        return false;
      }
      const data = await res.json();
      setCurrentUser(data.user);
      setStaffList(data.staff || []);
      setStudents(data.students || []);
      setProctors(data.proctors || []);
      setSections(data.sections || []);
      setDataQualityReport(data.dataQualityReport || null);
      setAuditLogs(data.auditLogs || []);
      return true;
    } catch {
      return false;
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        setLoginCatalog(data.loginCatalog || []);
        setBootStats(data.stats || null);
        setDbConfigured(Boolean(data.dbConfigured));
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
          await loadBootstrap();
        }
      } finally {
        if (mounted) setIsLoadingAuth(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadBootstrap]);

  const login = useCallback(
    async (params: {
      accountId?: string;
      email?: string;
      role?: 'ADMIN' | 'PROCTOR';
      passcode?: string;
      isRoleSwitch?: boolean;
    }) => {
      setAuthError(null);
      try {
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = await res.json();
        if (!res.ok) {
          setAuthError(data.error || 'Authentication failed.');
          return false;
        }
        setCurrentUser(data.user);
        await loadBootstrap();
        return true;
      } catch {
        setAuthError('Network error while authenticating.');
        return false;
      }
    },
    [loadBootstrap]
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/session', { method: 'DELETE' });
    } finally {
      setCurrentUser(null);
      setStaffList([]);
      setStudents([]);
      setProctors([]);
      setSections([]);
      setDataQualityReport(null);
      setAuditLogs([]);
    }
  }, []);

  const switchRole = useCallback(
    async (targetAccountId?: string) => {
      if (!currentUser) return false;
      if (targetAccountId && targetAccountId !== 'ADMIN' && targetAccountId !== 'PROCTOR') {
        return login({ accountId: targetAccountId, isRoleSwitch: true });
      }
      if (targetAccountId === 'PROCTOR' || (!targetAccountId && currentUser.role === 'ADMIN')) {
        const firstProctor = loginCatalog.find((a) => a.role === 'PROCTOR');
        if (!firstProctor) return false;
        return login({ accountId: firstProctor.id, isRoleSwitch: true });
      }
      return login({ accountId: 'usr_admin', isRoleSwitch: true });
    },
    [currentUser, login, loginCatalog]
  );

  const refreshAuditLogs = useCallback(async () => {
    try {
      const res = await fetch('/api/audit', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data.logs || []);
      }
    } catch {
      // ignore
    }
  }, []);

  const requestAuthorizedContact = useCallback(
    async (
      entityType: 'STAFF' | 'STUDENT',
      entityId: string,
      channel: 'VIEW' | 'WHATSAPP' | 'SMS' | 'EMAIL' | 'COPY' = 'VIEW'
    ) => {
      try {
        const res = await fetch('/api/institutional/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ entityType, entityId, channel }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        void refreshAuditLogs();
        return data;
      } catch {
        return null;
      }
    },
    [refreshAuditLogs]
  );

  const logAuditAction = useCallback(
    async (action: string, target: string, details: string) => {
      try {
        await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, target, details }),
        });
        void refreshAuditLogs();
      } catch {
        // ignore
      }
    },
    [refreshAuditLogs]
  );

  return (
    <InstitutionalDataContext.Provider
      value={{
        currentUser,
        loginCatalog,
        bootStats,
        staffList,
        students,
        proctors,
        sections,
        dataQualityReport,
        auditLogs,
        isLoadingAuth,
        isLoadingData,
        dbConfigured,
        authError,
        login,
        logout,
        switchRole,
        requestAuthorizedContact,
        logAuditAction,
        refreshAuditLogs,
      }}
    >
      {children}
    </InstitutionalDataContext.Provider>
  );
};

export function useInstitutionalData(): InstitutionalDataContextValue {
  const ctx = useContext(InstitutionalDataContext);
  if (!ctx) {
    throw new Error('useInstitutionalData must be used inside InstitutionalDataProvider');
  }
  return ctx;
}
