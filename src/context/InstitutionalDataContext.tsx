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
import { formatSmsUrl, formatStudentEmailUrl, formatWhatsAppUrl } from '@/lib/messaging';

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

export interface PortalNotice {
  id: string;
  title: string;
  message: string;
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
  passcodeRequired: boolean;
  authError: string | null;
  dataError: string | null;
  reloadData: () => Promise<boolean>;
  notice: PortalNotice | null;
  showNotice: (title: string, message: string) => void;
  dismissNotice: () => void;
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
  /** Opens WhatsApp, SMS or email for an audited contact. Resolves to the address used, or null if none could open. */
  openContactChannel: (params: {
    entityType: 'STAFF' | 'STUDENT';
    entityId?: string;
    channel: 'WHATSAPP' | 'SMS' | 'EMAIL';
    message: string;
    subject?: string;
  }) => Promise<string | null>;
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
  const [passcodeRequired, setPasscodeRequired] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [notice, setNotice] = useState<PortalNotice | null>(null);

  const showNotice = useCallback((title: string, message: string) => {
    setNotice({ id: `notice_${Date.now()}`, title, message });
  }, []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  const loadBootstrap = useCallback(async () => {
    setIsLoadingData(true);
    setDataError(null);
    try {
      const res = await fetch('/api/institutional/bootstrap', { cache: 'no-store' });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        if (res.status === 401 || res.status === 403) {
          setCurrentUser(null);
          setAuthError(body?.error || 'Your session has ended. Please sign in again.');
        } else {
          setDataError(body?.error || 'Could not load institutional data.');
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
      setDataError('Network error while loading institutional data.');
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
        setPasscodeRequired(Boolean(data.passcodeRequired));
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
        return await loadBootstrap();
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
      const admin = loginCatalog.find((a) => a.role === 'ADMIN');
      return login({ accountId: admin?.id || 'usr_admin', isRoleSwitch: true });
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
        const data = await res.json();
        if (!res.ok) {
          showNotice('Contact Unavailable', data.error || 'This contact could not be retrieved.');
          return null;
        }
        void refreshAuditLogs();
        return data;
      } catch {
        showNotice('Contact Unavailable', 'Network error while retrieving the contact.');
        return null;
      }
    },
    [refreshAuditLogs, showNotice]
  );

  const openContactChannel = useCallback<InstitutionalDataContextValue['openContactChannel']>(
    async ({ entityType, entityId, channel, message, subject }) => {
      if (!entityId) {
        showNotice('No Contact on Record', 'No staff record is linked here, so there is nobody to message.');
        return null;
      }
      const contact = await requestAuthorizedContact(entityType, entityId, channel);
      if (!contact) return null;

      const target =
        channel === 'EMAIL' ? contact.email : entityType === 'STAFF' ? contact.mobile : contact.phone;
      const isUsable =
        channel === 'EMAIL' ? target?.includes('@') : /\d{10}/.test((target || '').replace(/\D/g, ''));
      if (!target || !isUsable) {
        showNotice(
          'No Contact on Record',
          `The institutional master has no ${channel === 'EMAIL' ? 'email address' : 'mobile number'} for this ${
            entityType === 'STAFF' ? 'staff member' : 'student'
          }, so nothing was opened.`
        );
        return null;
      }

      if (channel === 'WHATSAPP') {
        window.open(formatWhatsAppUrl(target, message), '_blank', 'noopener,noreferrer');
      } else if (channel === 'SMS') {
        window.location.href = formatSmsUrl(target, message);
      } else {
        window.location.href = formatStudentEmailUrl(target, subject || 'Department of AIML', message);
      }
      return target;
    },
    [requestAuthorizedContact, showNotice]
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
        passcodeRequired,
        authError,
        dataError,
        reloadData: loadBootstrap,
        notice,
        showNotice,
        dismissNotice,
        login,
        logout,
        switchRole,
        requestAuthorizedContact,
        openContactChannel,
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
