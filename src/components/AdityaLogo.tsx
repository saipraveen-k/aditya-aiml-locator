import React from 'react';

interface AdityaLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
}

export const AdityaLogo: React.FC<AdityaLogoProps> = ({
  className = '',
  size = 48,
  showText = false,
}) => {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Official Aditya University Insignia */}
      <div 
        className="relative flex items-center justify-center shrink-0 rounded-full p-1 bg-gradient-to-br from-amber-500/10 via-aditya-gold/15 to-transparent border border-aditya-gold/40 shadow-md dark:shadow-gold-sm transition-transform hover:scale-105 backdrop-blur-sm"
        style={{ width: size, height: size }}
      >
        <img
          src="/aditya-cursor-gold.png"
          alt="Aditya University Insignia"
          className="w-full h-full object-contain filter drop-shadow-[0_0_8px_rgba(212,175,55,0.7)]"
          draggable={false}
        />
      </div>

      {showText && (
        <div className="flex flex-col">
          <span className="font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-aditya-gold-light via-aditya-gold-bright to-aditya-gold text-lg leading-tight uppercase font-sans">
            ADITYA UNIVERSITY
          </span>
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tracking-wide">
            Department of AIML
          </span>
        </div>
      )}
    </div>
  );
};
