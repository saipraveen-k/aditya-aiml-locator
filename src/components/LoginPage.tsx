import React, { useState } from 'react';
import { AdityaLogo } from './AdityaLogo';
import { NaacBadge } from './NaacBadge';
import { MOCK_USERS, UserAccount } from '@/data/mockStudents';
import { ThemeToggle } from './ThemeToggle';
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
  Users,
  ChevronDown
} from 'lucide-react';

interface LoginPageProps {
  onLogin: (user: UserAccount) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [role, setRole] = useState<'ADMIN' | 'PROCTOR'>('ADMIN');
  const [selectedProctorKey, setSelectedProctorKey] = useState<string>('proctor_5394');
  const [email, setEmail] = useState('hod_aiml@aditya.ac.in');
  const [password, setPassword] = useState('aditya@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // List of all 19 real proctors from the official Counselling Report
  const proctorList = Object.entries(MOCK_USERS)
    .filter(([key, user]) => user.role === 'PROCTOR' && !key.includes('raman') && !key.includes('rajesh'))
    .map(([key, user]) => ({
      key,
      ...user,
      wardCount: user.assignedWardRollNos ? user.assignedWardRollNos.length : 0
    }))
    .sort((a, b) => b.wardCount - a.wardCount || a.name.localeCompare(b.name));

  const handleRoleSwitch = (selectedRole: 'ADMIN' | 'PROCTOR') => {
    setRole(selectedRole);
    if (selectedRole === 'ADMIN') {
      setEmail('hod_aiml@aditya.ac.in');
    } else {
      const activeProctor = MOCK_USERS[selectedProctorKey] || proctorList[0];
      setEmail(activeProctor.email);
    }
  };

  const handleProctorChange = (key: string) => {
    setSelectedProctorKey(key);
    const p = MOCK_USERS[key];
    if (p) {
      setEmail(p.email);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      if (role === 'ADMIN') {
        onLogin(MOCK_USERS.admin);
      } else {
        const found = Object.values(MOCK_USERS).find(u => u.email.toLowerCase() === email.toLowerCase());
        if (found) {
          onLogin(found);
        } else if (MOCK_USERS[selectedProctorKey]) {
          onLogin(MOCK_USERS[selectedProctorKey]);
        } else {
          onLogin(MOCK_USERS.proctor_5394);
        }
      }
    }, 450);
  };

  const handleQuickLogin = (userKey: string) => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      if (MOCK_USERS[userKey]) {
        onLogin(MOCK_USERS[userKey]);
      }
    }, 350);
  };

  const currentProctor = MOCK_USERS[selectedProctorKey] || proctorList[0];

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 relative overflow-hidden bg-slate-50 dark:bg-aditya-navy-950 transition-colors">
      {/* Top right theme toggle */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      {/* Background Radiant Glow Effects */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-aditya-gold/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-aditya-gold/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg relative z-10 animate-fadeIn my-6">
        {/* Brand & Crest Card Header */}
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
            Agentic AI Student Presence & Locator Portal • 538 Real Records
          </div>
        </div>

        {/* Login Surface Card */}
        <div className="rounded-2xl bg-white dark:bg-gradient-to-b dark:from-aditya-navy-800 dark:to-aditya-navy-900 border border-slate-200 dark:border-slate-700/80 shadow-xl dark:shadow-2xl p-6 sm:p-8 backdrop-blur-xl relative transition-colors">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-aditya-gold to-transparent" />

          {/* Role Switcher Tabs */}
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
              Faculty Proctor (19)
            </button>
          </div>

          {/* Role Explainer Badge */}
          <div className="mb-5 p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/70 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
            <UserCheck className="w-4 h-4 text-aditya-gold shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              {role === 'ADMIN' ? (
                <span>
                  <strong>HOD Privileges:</strong> Full campus-wide presence tracking, all 6 section rosters (538 students), discrepancy audits, and faculty proctor alert dispatching.
                </span>
              ) : (
                <span>
                  <strong>Proctor Privileges:</strong> Instant tracking of your officially assigned wards from the University Counselling Report, personal mentee attendance analytics, and intervention pings.
                </span>
              )}
            </div>
          </div>

          {/* Proctor Selector Dropdown when in Proctor mode */}
          {role === 'PROCTOR' && (
            <div className="mb-4">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5 flex items-center justify-between">
                <span>Select Faculty Proctor Profile (From PDF)</span>
                <span className="text-[10px] text-aditya-gold font-mono font-bold">
                  {currentProctor?.assignedWardRollNos?.length || 0} Wards Assigned
                </span>
              </label>
              <div className="relative">
                <select
                  value={selectedProctorKey}
                  onChange={(e) => handleProctorChange(e.target.value)}
                  className="w-full pl-3 pr-8 py-2.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-aditya-gold appearance-none cursor-pointer"
                >
                  {proctorList.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.name} • {p.wardCount} Wards (Cabin: {p.cabin.split(',')[0]})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Proctor preview badge */}
              {currentProctor && (
                <div className="mt-2.5 p-2 rounded-lg bg-aditya-gold/10 border border-aditya-gold/25 flex items-center gap-2.5">
                  <img
                    src={currentProctor.avatarUrl}
                    alt={currentProctor.name}
                    className="w-7 h-7 rounded-full object-cover border border-aditya-gold/40 shrink-0"
                  />
                  <div className="min-w-0 text-[11px]">
                    <span className="font-bold text-slate-900 dark:text-white block truncate">
                      {currentProctor.name}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate font-mono">
                      {currentProctor.title} • {currentProctor.cabin.split(',')[0]}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Login Form */}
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
                Faculty Passcode
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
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

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-300">
                <input
                  type="checkbox"
                  defaultChecked
                  className="rounded border-slate-300 dark:border-slate-700 text-aditya-gold focus:ring-0"
                />
                Remember my workstation
              </label>
              <span className="text-aditya-gold-dark dark:text-aditya-gold-light hover:underline cursor-pointer text-[11px] font-medium">
                Reset via IT Cell
              </span>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-aditya-gold-bright to-aditya-gold text-aditya-navy-950 font-black text-xs uppercase tracking-wider hover:brightness-110 shadow-gold-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-aditya-navy-950 border-t-transparent rounded-full animate-spin" />
                  Authenticating Credentials...
                </>
              ) : (
                <>
                  <span>Sign In to {role === 'ADMIN' ? 'HOD Gateway (All 538 Students)' : `Proctor Portal (${currentProctor?.assignedWardRollNos?.length || 0} Wards)`}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick 1-Click Evaluation Profiles */}
          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-700/60">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2 text-center">
              ⚡ 1-Click Instant Evaluation Logins
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-aditya-navy-950 dark:hover:bg-aditya-navy-750 border border-slate-200 dark:border-slate-700 hover:border-aditya-gold/50 text-left transition-all group"
              >
                <div className="flex items-center gap-2">
                  <img
                    src={MOCK_USERS.admin.avatarUrl}
                    alt={MOCK_USERS.admin.name}
                    className="w-8 h-8 rounded-full object-cover border border-aditya-gold/40 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-aditya-gold-dark dark:group-hover:text-aditya-gold-light block truncate">
                      {MOCK_USERS.admin.name}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate font-mono">
                      HOD AIML (All 538)
                    </span>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('proctor_5394')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-aditya-navy-950 dark:hover:bg-aditya-navy-750 border border-slate-200 dark:border-slate-700 hover:border-aditya-gold/50 text-left transition-all group"
              >
                <div className="flex items-center gap-2">
                  <img
                    src={MOCK_USERS.proctor_5394.avatarUrl}
                    alt="Prof. Khasimbee Shaik"
                    className="w-8 h-8 rounded-full object-cover border border-aditya-gold/40 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-aditya-gold-dark dark:group-hover:text-aditya-gold-light block truncate">
                      Prof. Khasimbee Shaik
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate font-mono">
                      Proctor 5394 (30 Wards)
                    </span>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('proctor_2237')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-aditya-navy-950 dark:hover:bg-aditya-navy-750 border border-slate-200 dark:border-slate-700 hover:border-aditya-gold/50 text-left transition-all group"
              >
                <div className="flex items-center gap-2">
                  <img
                    src={MOCK_USERS.proctor_2237.avatarUrl}
                    alt="Dr. Vinnakota Venkata Kumar"
                    className="w-8 h-8 rounded-full object-cover border border-aditya-gold/40 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-aditya-gold-dark dark:group-hover:text-aditya-gold-light block truncate">
                      Dr. Vinnakota Venkata Kumar
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate font-mono">
                      Dean 2237 (30 Wards)
                    </span>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('proctor_5225')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-aditya-navy-950 dark:hover:bg-aditya-navy-750 border border-slate-200 dark:border-slate-700 hover:border-aditya-gold/50 text-left transition-all group"
              >
                <div className="flex items-center gap-2">
                  <img
                    src={MOCK_USERS.proctor_5225.avatarUrl}
                    alt="Dr. Naladi Ram Babu"
                    className="w-8 h-8 rounded-full object-cover border border-aditya-gold/40 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-aditya-gold-dark dark:group-hover:text-aditya-gold-light block truncate">
                      Dr. Naladi Ram Babu
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate font-mono">
                      Proctor 5225 (30 Wards)
                    </span>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Accreditation Footer */}
        <div className="text-center mt-6 text-[11px] text-slate-500 font-mono space-x-3">
          <span>NAAC A++ Accredited</span>
          <span>•</span>
          <span>Autonomous Status</span>
          <span>•</span>
          <span>Zero-Hardware Security</span>
        </div>
      </div>
    </div>
  );
};
