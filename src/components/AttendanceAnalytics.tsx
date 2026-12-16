import { Student, UserAccount } from '@/data/mockStudents';
import { AttendanceChart } from './AttendanceChart';
import { 
  BarChart3, 
  CheckCircle2, 
  AlertTriangle, 
  AlertCircle, 
  TrendingUp,
  MessageCircle,
  Lock,
  ShieldCheck
} from 'lucide-react';

interface AttendanceAnalyticsProps {
  student: Student;
  onOpenDetentionModal?: (student: Student) => void;
  currentUser?: UserAccount;
  onOpenProctorCommModal?: (student: Student) => void;
}

export const AttendanceAnalytics: React.FC<AttendanceAnalyticsProps> = ({
  student,
  onOpenDetentionModal,
  currentUser,
  onOpenProctorCommModal,
}) => {
  const { overallAttendance, subjects, totalClassesConducted, totalClassesAttended } = student;
  const classesMissed = totalClassesConducted - totalClassesAttended;

  const isGoodStanding = overallAttendance >= 75;
  const isCondonation = overallAttendance >= 65 && overallAttendance < 75;
  const isDetained = overallAttendance < 65 && overallAttendance >= 60;
  const isCriticalDetention = overallAttendance < 60;

  return (
    <div className="space-y-4">
      {/* Attendance Hero Panel */}
      <div className="rounded-2xl bg-white dark:bg-gradient-to-b dark:from-aditya-navy-800 dark:to-aditya-navy-900 border border-slate-200 dark:border-slate-700/80 shadow-md dark:shadow-2xl p-5 sm:p-6 relative overflow-hidden backdrop-blur-md transition-colors">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-aditya-gold to-transparent opacity-80" />

        {/* Header & Overall Status */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-aditya-gold/20 border border-aditya-gold/40 flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-aditya-gold" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Attendance & Standing
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Semester {student.semester} • Threshold: 75.0%
              </p>
            </div>
          </div>

          <div>
            {isGoodStanding && (
              <span className="flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/40 font-mono">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Good Standing (≥75%)
              </span>
            )}
            {isCondonation && (
              <span className="flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/40 font-mono animate-pulse">
                <AlertTriangle className="w-3.5 h-3.5" />
                Condonation Alert (&lt;75%)
              </span>
            )}
            {isDetained && (
              <span className="flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/40 font-mono">
                <AlertCircle className="w-3.5 h-3.5" />
                Detention Shortage (&lt;65%)
              </span>
            )}
            {isCriticalDetention && (
              <span className="flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-rose-600 text-white shadow-xs font-mono animate-bounce">
                <AlertCircle className="w-3.5 h-3.5" />
                Critical Detention (&lt;60%)
              </span>
            )}
          </div>
        </div>

        {/* Critical Detention Alert Banner */}
        {isCriticalDetention && (
          <div className="mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 animate-pulse shrink-0" />
              <div className="text-xs">
                <span className="font-bold text-rose-800 dark:text-rose-200">
                  Critical Detention Shortage ({overallAttendance}%):
                </span>{' '}
                <span className="text-rose-700 dark:text-rose-300">
                  Attendance is below 60%. {currentUser?.role === 'PROCTOR' ? 'Direct mentor intervention required.' : `Assigned Proctor ${student.proctor.name} must be alerted.`}
                </span>
              </div>
            </div>

            {currentUser?.role === 'PROCTOR' ? (
              <button
                type="button"
                onClick={() => onOpenProctorCommModal ? onOpenProctorCommModal(student) : (onOpenDetentionModal && onOpenDetentionModal(student))}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
                title="Open Proctor Direct Mentorship Hub"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Message Ward (WhatsApp / SMS / Email)</span>
              </button>
            ) : (
              onOpenDetentionModal && (
                <button
                  type="button"
                  onClick={() => onOpenDetentionModal(student)}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
                  title="Alert assigned proctor regarding detained ward"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Alert Proctor ({student.proctor.name})</span>
                </button>
              )
            )}
          </div>
        )}

        {/* 4 Essential Metric Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-4">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/80 border border-slate-200 dark:border-slate-700/60 transition-colors">
            <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-mono font-bold block">
              Conducted
            </span>
            <div className="text-xl font-mono font-bold text-slate-900 dark:text-white mt-0.5">
              {totalClassesConducted}
            </div>
            <span className="text-[10px] text-slate-400 dark:text-slate-500">Total Periods</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/80 border border-slate-200 dark:border-slate-700/60 transition-colors">
            <span className="text-emerald-600 dark:text-emerald-400 text-[10px] uppercase font-mono font-bold block">
              Attended
            </span>
            <div className="text-xl font-mono font-bold text-emerald-600 dark:text-emerald-300 mt-0.5">
              {totalClassesAttended}
            </div>
            <span className="text-[10px] text-emerald-500/80">Verified Present</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/80 border border-slate-200 dark:border-slate-700/60 transition-colors">
            <span className="text-rose-600 dark:text-rose-400 text-[10px] uppercase font-mono font-bold block">
              Leaves
            </span>
            <div className="text-xl font-mono font-bold text-rose-600 dark:text-rose-300 mt-0.5">
              {classesMissed}
            </div>
            <span className="text-[10px] text-rose-500/80">Periods Missed</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/80 border border-slate-200 dark:border-slate-700/60 transition-colors">
            <span className="text-aditya-gold-dark dark:text-aditya-gold text-[10px] uppercase font-mono font-bold block">
              CGPA
            </span>
            <div className="text-xl font-mono font-bold text-aditya-gold-dark dark:text-aditya-gold-light mt-0.5">
              {student.cgpa}
            </div>
            <span className="text-[10px] text-aditya-gold-dark dark:text-aditya-gold/80">Grade Point Avg</span>
          </div>
        </div>

        {/* Interactive High-Resolution Donut/Pie Chart */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/70 border border-slate-200 dark:border-slate-700/70 transition-colors">
          <AttendanceChart
            subjects={subjects}
            overallAttendance={overallAttendance}
            studentName={student.name}
          />
        </div>

        {/* Clean Subject Progress Bars */}
        <div className="mt-4 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/70 border border-slate-200 dark:border-slate-700/70 p-4 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-aditya-gold" />
              Subject Breakdown & Safe Margin
            </span>
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
              Target: 75.0%
            </span>
          </div>

          <div className="space-y-3">
            {subjects.map((sub) => {
              const safeToBunk = Math.max(0, Math.floor(sub.attended / 0.75 - sub.conducted));
              const neededFor75 = Math.max(0, Math.ceil((0.75 * sub.conducted - sub.attended) / 0.25));

              return (
                <div key={sub.code} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: sub.color }}
                      />
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {sub.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 font-mono">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {sub.attended}/{sub.conducted}
                      </span>
                      <span className={`font-bold text-xs ${
                        sub.percentage >= 75 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}>
                        {sub.percentage}%
                      </span>
                    </div>
                  </div>

                  {/* Horizontal Progress Bar */}
                  <div className="w-full h-1.5 bg-slate-200 dark:bg-aditya-navy-900 rounded-full overflow-hidden border border-slate-300 dark:border-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, sub.percentage)}%`,
                        backgroundColor: sub.color,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 px-0.5">
                    <span>{sub.faculty}</span>
                    {sub.percentage >= 75 ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-mono">
                        Safe margin: {safeToBunk} classes
                      </span>
                    ) : (
                      <span className="text-rose-600 dark:text-rose-400 font-bold font-mono">
                        Needs {neededFor75} classes to hit 75%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
