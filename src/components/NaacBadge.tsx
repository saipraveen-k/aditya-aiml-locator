import React from 'react';

interface NaacBadgeProps {
  className?: string;
  size?: 'sm' | 'md';
}

export const NaacBadge: React.FC<NaacBadgeProps> = ({
  className = '',
  size = 'md',
}) => {
  const isSm = size === 'sm';

  return (
    <div className={`inline-flex flex-col items-start justify-center px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700/80 bg-white/95 dark:bg-aditya-navy-950/90 shadow-xs select-none ${className}`}>
      <span className="text-[7.5px] font-extrabold uppercase tracking-tight text-slate-500 dark:text-slate-400 font-sans leading-none">
        ACCREDITED BY
      </span>
      <div className="flex items-center gap-1 mt-1">
        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#004B87] text-white tracking-wider font-sans leading-none">
          NAAC
        </span>
        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-500 to-amber-600 text-white font-sans leading-none shadow-xs">
          A++ GRADE
        </span>
      </div>
    </div>
  );
};
