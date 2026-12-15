import React, { useState } from 'react';
import { SubjectAttendance } from '@/data/mockStudents';
import { PieChart, CircleDot } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

interface AttendanceChartProps {
  subjects: SubjectAttendance[];
  overallAttendance: number;
  studentName: string;
}

export const AttendanceChart: React.FC<AttendanceChartProps> = ({
  subjects,
  overallAttendance,
  studentName,
}) => {
  const { theme } = useTheme();
  const [chartType, setChartType] = useState<'donut' | 'pie'>('donut');
  const [activeSubject, setActiveSubject] = useState<SubjectAttendance | null>(null);

  const total = subjects.reduce((sum, s) => sum + s.percentage, 0);
  
  let accumulatedAngle = 0;
  const slices = subjects.map((subj) => {
    const angle = (subj.percentage / total) * 360;
    const startAngle = accumulatedAngle;
    const endAngle = accumulatedAngle + angle;
    accumulatedAngle += angle;

    return {
      ...subj,
      startAngle,
      endAngle,
      angle,
    };
  });

  const size = 260;
  const center = size / 2;
  const radius = 105;
  const innerRadius = chartType === 'donut' ? 68 : 0;

  const polarToCartesian = (centerX: number, centerY: number, r: number, angleInDegrees: number) => {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
      x: centerX + r * Math.cos(angleInRadians),
      y: centerY + r * Math.sin(angleInRadians),
    };
  };

  const describeArc = (
    x: number,
    y: number,
    outerR: number,
    innerR: number,
    startAngle: number,
    endAngle: number
  ) => {
    const adjustedEndAngle = endAngle - startAngle >= 359.99 ? startAngle + 359.99 : endAngle;
    
    const startOuter = polarToCartesian(x, y, outerR, adjustedEndAngle);
    const endOuter = polarToCartesian(x, y, outerR, startAngle);
    const largeArcFlag = adjustedEndAngle - startAngle <= 180 ? '0' : '1';

    if (innerR === 0) {
      return [
        'M', x, y,
        'L', endOuter.x, endOuter.y,
        'A', outerR, outerR, 0, largeArcFlag, 1, startOuter.x, startOuter.y,
        'Z',
      ].join(' ');
    }

    const startInner = polarToCartesian(x, y, innerR, adjustedEndAngle);
    const endInner = polarToCartesian(x, y, innerR, startAngle);

    return [
      'M', endOuter.x, endOuter.y,
      'A', outerR, outerR, 0, largeArcFlag, 1, startOuter.x, startOuter.y,
      'L', startInner.x, startInner.y,
      'A', innerR, innerR, 0, largeArcFlag, 0, endInner.x, endInner.y,
      'Z',
    ].join(' ');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header controls */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <PieChart className="w-4 h-4 text-aditya-gold" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Attendance Breakdown
          </span>
        </div>

        {/* View Switcher */}
        <div className="flex items-center bg-slate-100 dark:bg-aditya-navy-900 border border-slate-300 dark:border-slate-700/60 rounded-lg p-0.5 text-xs">
          <button
            onClick={() => setChartType('donut')}
            className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1 text-[11px] font-medium ${
              chartType === 'donut'
                ? 'bg-aditya-gold text-aditya-navy-950 font-bold shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <CircleDot className="w-3 h-3" />
            Donut
          </button>
          <button
            onClick={() => setChartType('pie')}
            className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1 text-[11px] font-medium ${
              chartType === 'pie'
                ? 'bg-aditya-gold text-aditya-navy-950 font-bold shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <PieChart className="w-3 h-3" />
            Pie
          </button>
        </div>
      </div>

      {/* Chart Canvas & Center HUD */}
      <div className="relative flex items-center justify-center my-auto py-2">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="transition-transform duration-300 filter drop-shadow-md"
        >
          {slices.map((slice) => {
            const isHovered = activeSubject?.code === slice.code;
            const currentRadius = isHovered ? radius + 5 : radius;
            const currentInnerRadius = chartType === 'donut' ? (isHovered ? innerRadius - 2 : innerRadius) : 0;
            const pathData = describeArc(
              center,
              center,
              currentRadius,
              currentInnerRadius,
              slice.startAngle,
              slice.endAngle
            );

            return (
              <path
                key={slice.code}
                d={pathData}
                fill={slice.color}
                stroke={theme === 'light' ? '#FFFFFF' : '#16171b'}
                strokeWidth={isHovered ? '2.5' : '1.5'}
                className="cursor-pointer transition-all duration-200"
                style={{
                  opacity: activeSubject ? (isHovered ? 1 : 0.45) : 0.92,
                }}
                onMouseEnter={() => setActiveSubject(slice)}
                onMouseLeave={() => setActiveSubject(null)}
              />
            );
          })}
        </svg>

        {/* Donut Center Display */}
        {chartType === 'donut' && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4"
            style={{ width: innerRadius * 2, height: innerRadius * 2, margin: 'auto' }}
          >
            {activeSubject ? (
              <div className="animate-fadeIn">
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 block truncate max-w-[110px]">
                  {activeSubject.code}
                </span>
                <span className="text-xl font-black text-slate-900 dark:text-white block tracking-tight">
                  {activeSubject.percentage}%
                </span>
                <span className="text-[10px] text-aditya-gold-dark dark:text-aditya-gold font-bold block leading-tight">
                  {activeSubject.attended}/{activeSubject.conducted}
                </span>
              </div>
            ) : (
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 dark:text-slate-400 block">
                  Aggregate
                </span>
                <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-transparent dark:bg-clip-text dark:bg-gradient-to-r dark:from-aditya-gold-light dark:via-aditya-gold-bright dark:to-aditya-gold block">
                  {overallAttendance}%
                </span>
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider inline-block mt-0.5 ${
                  overallAttendance >= 75 
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30' 
                    : 'bg-rose-500/20 text-rose-700 dark:text-rose-400 border border-rose-500/30'
                }`}>
                  {overallAttendance >= 75 ? 'Safe' : 'Alert'}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Legend with Percentage Pills */}
      <div className="grid grid-cols-1 gap-1.5 mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/60">
        {subjects.map((sub) => {
          const isSelected = activeSubject?.code === sub.code;
          return (
            <div
              key={sub.code}
              onMouseEnter={() => setActiveSubject(sub)}
              onMouseLeave={() => setActiveSubject(null)}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-all ${
                isSelected
                  ? 'bg-slate-200/80 dark:bg-aditya-navy-700 border border-aditya-gold/50 shadow-sm'
                  : 'bg-slate-100/70 hover:bg-slate-200/60 dark:bg-aditya-navy-900/60 dark:hover:bg-aditya-navy-800 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0 pr-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                  style={{ backgroundColor: sub.color }}
                />
                <div className="truncate">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block text-[11px]">
                    {sub.name}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                    {sub.code} • {sub.faculty}
                  </span>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className={`font-mono font-bold text-xs ${
                  sub.percentage >= 75 ? 'text-slate-800 dark:text-slate-100' : 'text-rose-600 dark:text-rose-400 font-extrabold'
                }`}>
                  {sub.percentage}%
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-mono">
                  {sub.attended}/{sub.conducted}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
