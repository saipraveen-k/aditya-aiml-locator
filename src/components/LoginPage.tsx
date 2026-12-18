'use client';

import React, { useMemo, useState } from 'react';
import { AdityaLogo } from './AdityaLogo';
import { NaacBadge } from './NaacBadge';
import { ThemeToggle } from './ThemeToggle';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import {
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  UserCheck,
  GraduationCap,
  Sparkles,
  ChevronDown,
  AlertCircle,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { loginCatalog, bootStats, login, authError, passcodeRequired } = useInstitutionalData();
  const [role, setRole] = useState<'ADMIN' | 'PROCTOR'>('ADMIN');
  const [selectedProctorId, setSelectedProctorId] = useState<string>('');
  const [email, setEmail] = useState('hod_aiml@aditya.ac.in');
  const [passcode, setPasscode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const proctorList = useMemo(() => {
    return loginCatalog
      .filter((u) => u.role === 'PROCTOR')
      .sort((a, b) => b.wardCount - a.wardCount || a.name.localeCompare(b.name));
  }, [loginCatalog]);

  const adminAccount = useMemo(
    () => loginCatalog.find((u) => u.role === 'ADMIN'),
    [loginCatalog]
  );

  const activeProctor = useMemo(() => {
    if (selectedProctorId) {
      const hit = proctorList.find((p) => p.id === selectedProctorId);
      if (hit) return hit;
    }
    return proctorList[0] || null;
  }, [proctorList, selectedProctorId]);

  const handleRoleSwitch = (selectedRole: 'ADMIN' | 'PROCTOR') => {
    setRole(selectedRole);
    if (selectedRole === 'ADMIN') {
      setEmail(adminAccount?.email || 'hod_aiml@aditya.ac.in');
    } else if (activeProctor) {
      setSelectedProctorId(activeProctor.id);
      setEmail(activeProctor.email);
    }
  };

  const handleProctorChange = (id: string) => {
    setSelectedProctorId(id);
    const p = proctorList.find((item) => item.id === id);
    if (p) setEmail(p.email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const selected = role === 'ADMIN' ? adminAccount : activeProctor;
    setIsLoading(true);
    try {
      await login({
        // The typed email wins when it differs from the selected profile
        accountId:
          selected && selected.email.toLowerCase() === email.trim().toLowerCase() ? selected.id : undefined,
        email,
        role,
        passcode: passcode || undefined,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async (accountId: string) => {
    setIsLoading(true);
    try {
      await login({ accountId, passcode: passcode || undefined });
    } finally {
      setIsLoading(false);
    }
  };

  const totalStudentsLabel = bootStats ? bootStats.totalStudents.toLocaleString() : '2,006';
  const totalProctorsCount = bootStats ? bootStats.totalProctors : proctorList.length;

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 relative overflow-hidden bg-slate-50 dark:bg-aditya-navy-950 transition-colors">
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="absolute -top-40 -left-40 w-96 h-96 bg-aditya-gold/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-aditya-gold/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg relative z-10 animate-fadeIn my-6">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center gap-3 mb-3">
            <AdityaLogo size={64} />
            <NaacBadge />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-wider text-[#003B73] dark:text-transparent dark:bg-clip-text dark:bg-gradient-to-r dark:from-aditya-gold-light dark:via-aditya-gold-bright dark:to-aditya-gold uppercase font-sans">
            ADITYA UNIVERSITY
          </h1>
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300 tracking-wide uppercase mt-0.5">
            Department of Artificial Intelligence & Machine Learning
          </p>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-aditya-gold/15 border border-aditya-gold/35 mt-2 text-[11px] font-mono text-aditya-gold-dark dark:text-aditya-gold-light font-bold">
            <Sparkles className="w-3.5 h-3.5 text-aditya-gold" />
            Institutional Intelligence • {totalStudentsLabel} Students (IV & VI Sem) • {bootStats?.totalStaff ?? '—'} Staff
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-gradient-to-b dark:from-aditya-navy-800 dark:to-aditya-navy-900 border border-slate-200 dark:border-slate-700/80 shadow-xl dark:shadow-2xl p-6 sm:p-8 backdrop-blur-xl relative transition-colors">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-aditya-gold to-transparent" />

          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-xl bg-slate-100 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 mb-5">
            <button
              type="button"
              onClick={() => handleRoleSwitch('ADMIN')}
              className={`py-2 px-3 rounded-lg text-xs font-extrabold tracking-wide uppercase transition-all flex items-center justify-center gap-2 ${
                role === 'ADMIN'
                  ? 'bg-aditya-gold text-aditya-navy-950 shadow-gold-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              HOD / Admin Portal
            </button>
            <button
              type="button"
              onClick={() => handleRoleSwitch('PROCTOR')}
              className={`py-2 px-3 rounded-lg text-xs font-extrabold tracking-wide uppercase transition-all flex items-center justify-center gap-2 ${
                role === 'PROCTOR'
                  ? 'bg-aditya-gold text-aditya-navy-950 shadow-gold-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              Faculty Proctor ({totalProctorsCount})
            </button>
          </div>

          <div className="mb-5 p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/70 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
            <UserCheck className="w-4 h-4 text-aditya-gold shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              {role === 'ADMIN' ? (
                <span>
                  <strong>HOD Privileges:</strong> Full campus-wide oversight across all {totalStudentsLabel} IV & VI semester students, {bootStats?.totalStaff ?? 'all'} staff period tracking, data quality audit, and ICP verification.
                </span>
              ) : (
                <span>
                  <strong>Proctor Privileges:</strong> Server-scoped access to your officially assigned wards, staff schedule lookup, ward attendance analytics, and ICP resolution desk.
                </span>
              )}
            </div>
          </div>

          {role === 'PROCTOR' && proctorList.length > 0 && (
            <div className="mb-4">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5 flex items-center justify-between">
                <span>Select Faculty Proctor Profile</span>
                <span className="text-[10px] text-aditya-gold font-mono font-bold">
                  {activeProctor?.wardCount || 0} Wards Assigned
                </span>
              </label>
              <div className="relative">
                <select
                  value={activeProctor?.id || ''}
                  onChange={(e) => handleProctorChange(e.target.value)}
                  className="w-full pl-3 pr-8 py-2.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-aditya-gold appearance-none cursor-pointer"
                >
                  {proctorList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} • {p.wardCount} Wards
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          )}

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Institutional Email (Aditya Domain)
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@aditya.ac.in"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-aditya-gold"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Institutional Passcode{passcodeRequired ? '' : ' (Not required in evaluation mode)'}
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passcode}
                  required={passcodeRequired}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={passcodeRequired ? 'Enter the department passcode' : 'No passcode is configured on this server'}
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-aditya-gold"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-aditya-gold-bright to-aditya-gold text-aditya-navy-950 font-black text-xs uppercase tracking-wider hover:brightness-110 shadow-gold-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-aditya-navy-950 border-t-transparent rounded-full animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  <span>
                    Sign In to{' '}
                    {role === 'ADMIN'
                      ? `HOD Gateway (${totalStudentsLabel} Students)`
                      : `Proctor Portal (${activeProctor?.wardCount || 0} Wards)`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Evaluation Profiles */}
          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2 text-center">
              Quick Evaluation Logins (Signed HttpOnly Session)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {adminAccount && (
                <button
                  type="button"
                  onClick={() => handleQuickLogin(adminAccount.id)}
                  className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-aditya-navy-950 dark:hover:bg-aditya-navy-750 border border-slate-200 dark:border-slate-700 hover:border-aditya-gold/50 text-left transition-all group"
                >
                  <div className="flex items-center gap-2">
                    <img
                      src={adminAccount.avatarUrl}
                      alt={adminAccount.name}
                      className="w-8 h-8 rounded-full object-cover border border-aditya-gold/40 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-aditya-gold-dark dark:group-hover:text-aditya-gold-light block truncate">
                        {adminAccount.name}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate font-mono">
                        HOD AIML ({totalStudentsLabel})
                      </span>
                    </div>
                  </div>
                </button>
              )}

              {proctorList.slice(0, 3).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleQuickLogin(p.id)}
                  className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-aditya-navy-950 dark:hover:bg-aditya-navy-750 border border-slate-200 dark:border-slate-700 hover:border-aditya-gold/50 text-left transition-all group"
                >
                  <div className="flex items-center gap-2">
                    <img
                      src={p.avatarUrl}
                      alt={p.name}
                      className="w-8 h-8 rounded-full object-cover border border-aditya-gold/40 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-aditya-gold-dark dark:group-hover:text-aditya-gold-light block truncate">
                        {p.name}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate font-mono">
                        Proctor {p.empId} ({p.wardCount} Wards)
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="text-center mt-6 text-[11px] text-slate-500 font-mono space-x-3">
          <span>NAAC A++ Accredited</span>
          <span>•</span>
          <span>Asia/Kolkata Synced</span>
          <span>•</span>
          <span>Role-Scoped Data Protection</span>
        </div>
      </div>
    </div>
  );
};
