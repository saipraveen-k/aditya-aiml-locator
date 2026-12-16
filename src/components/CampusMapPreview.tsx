import React, { useState } from 'react';
import { Layers, Compass } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

interface CampusMapPreviewProps {
  currentBuilding: string;
  roomNo: string;
  floor: string;
  isAbsentOrDiscrepancy?: boolean;
  detectedBuilding?: string;
  detectedRoom?: string;
  isScheduledAssignmentOnly?: boolean;
  isLocationUnknown?: boolean;
}

interface BuildingInfo {
  id: string;
  name: string;
  code: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  floors: number;
  description: string;
}

export const CampusMapPreview: React.FC<CampusMapPreviewProps> = ({
  currentBuilding,
  roomNo,
  floor,
  isAbsentOrDiscrepancy = false,
  detectedBuilding,
  detectedRoom,
  isScheduledAssignmentOnly = false,
  isLocationUnknown = false,
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const buildings: BuildingInfo[] = [
    {
      id: 'BB',
      name: 'Bhaskara Bhavan',
      code: 'BB',
      type: 'AIML & CS Block',
      x: 35,
      y: 40,
      width: 140,
      height: 95,
      floors: 5,
      description: 'Department of AIML, GPU Research Labs 1 & 2',
    },
    {
      id: 'CB',
      name: 'Cotton Bhavan',
      code: 'CB',
      type: 'Engineering Block',
      x: 215,
      y: 40,
      width: 130,
      height: 90,
      floors: 4,
      description: 'IoT Labs, Core Engineering Departments',
    },
    {
      id: 'LIB',
      name: 'Central Library',
      code: 'LIB',
      type: 'Knowledge Center',
      x: 380,
      y: 45,
      width: 110,
      height: 85,
      floors: 3,
      description: '2nd Floor Digital Reading Hall, Wi-Fi AP Zone',
    },
    {
      id: 'RB',
      name: 'Ramanujan Bhavan',
      code: 'RB',
      type: 'Foundational Block',
      x: 45,
      y: 175,
      width: 130,
      height: 85,
      floors: 4,
      description: 'Rooms 201-215, Applied Math Seminar Rooms',
    },
    {
      id: 'NB',
      name: 'Newton Bhavan',
      code: 'NB',
      type: 'R&D Incubation',
      x: 215,
      y: 175,
      width: 130,
      height: 85,
      floors: 4,
      description: 'Seminar Hall 1, Startup Incubation Cell',
    },
    {
      id: 'SAC',
      name: 'Student Amenities Block',
      code: 'SAC',
      type: 'Dining & Recess',
      x: 380,
      y: 170,
      width: 110,
      height: 90,
      floors: 2,
      description: 'Central Food Court, Campus Dispensary',
    },
  ];

  const isBuildingMatch = (b: BuildingInfo, target: string) => {
    return (
      target.toLowerCase().includes(b.code.toLowerCase()) ||
      target.toLowerCase().includes(b.name.toLowerCase())
    );
  };

  const activeScheduledBuilding = isLocationUnknown
    ? undefined
    : buildings.find((b) => isBuildingMatch(b, currentBuilding)) || buildings[0];
  const actualLocationBuilding = isLocationUnknown
    ? undefined
    : detectedBuilding
    ? buildings.find((b) => isBuildingMatch(b, detectedBuilding))
    : activeScheduledBuilding;

  const targetBuilding = isLocationUnknown
    ? undefined
    : isAbsentOrDiscrepancy && actualLocationBuilding
    ? actualLocationBuilding
    : activeScheduledBuilding;

  return (
    <div className="rounded-xl bg-slate-50 dark:bg-aditya-navy-950/70 border border-slate-200 dark:border-slate-700/60 p-3.5 flex flex-col transition-colors">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-aditya-gold" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Aditya Campus Spatial Locator
          </span>
        </div>

        <span className="text-[10px] font-mono text-aditya-gold-dark dark:text-aditya-gold-light bg-aditya-gold/10 border border-aditya-gold/30 px-2 py-0.5 rounded-full flex items-center gap-1">
          <Compass className="w-3 h-3 text-aditya-gold animate-spin-slow" />
          {isLocationUnknown
            ? 'Presence Unverified'
            : isScheduledAssignmentOnly
            ? 'Timetable Scheduled Venue'
            : 'Simulated Telemetry Grid'}
        </span>
      </div>

      {/* SVG Floorplan Campus Grid */}
      <div className="relative w-full rounded-lg bg-slate-100 dark:bg-aditya-navy-950 border border-slate-300 dark:border-slate-800 overflow-hidden my-1 shadow-inner transition-colors">
        <svg
          viewBox="0 0 520 280"
          className="w-full h-auto select-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="campusGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke={isLight ? '#CBD5E1' : '#22242b'} strokeWidth="0.6" strokeOpacity="0.5" />
            </pattern>

            <filter id="beaconGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Blueprint Grid Background */}
          <rect width="520" height="280" fill={isLight ? '#F8FAFC' : '#101114'} />
          <rect width="520" height="280" fill="url(#campusGrid)" />

          {/* Central Campus Pathways */}
          <path
            d="M 10 148 L 510 148"
            stroke={isLight ? '#E2E8F0' : '#22242b'}
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d="M 10 148 L 510 148"
            stroke={isLight ? '#94A3B8' : '#32353e'}
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <path
            d="M 190 20 L 190 270 M 360 20 L 360 270"
            stroke={isLight ? '#E2E8F0' : '#22242b'}
            strokeWidth="12"
            strokeLinecap="round"
          />

          {/* Buildings */}
          {buildings.map((b) => {
            const isTarget = b.id === targetBuilding?.id;
            const isScheduled = b.id === activeScheduledBuilding?.id;
            const isDiscrepancyTarget = isAbsentOrDiscrepancy && b.id === actualLocationBuilding?.id;

            return (
              <g key={b.id} className="cursor-pointer transition-all duration-200">
                {/* Building Floor Box */}
                <rect
                  x={b.x}
                  y={b.y}
                  width={b.width}
                  height={b.height}
                  rx="6"
                  fill={
                    isDiscrepancyTarget
                      ? isLight ? '#FEE2E2' : '#7F1D1D'
                      : isTarget
                      ? isLight ? '#FEF3C7' : '#282a32'
                      : isLight ? '#FFFFFF' : '#16171b'
                  }
                  stroke={
                    isDiscrepancyTarget
                      ? '#EF4444'
                      : isTarget
                      ? '#D4AF37'
                      : isLight ? '#CBD5E1' : '#32353e'
                  }
                  strokeWidth={isTarget || isDiscrepancyTarget ? '2' : '1'}
                  filter={isTarget || isDiscrepancyTarget ? 'url(#beaconGlow)' : undefined}
                />

                {/* Building Code Badge */}
                <rect
                  x={b.x + 6}
                  y={b.y + 6}
                  width={34}
                  height={16}
                  rx="3"
                  fill={isLight ? '#F1F5F9' : '#1a1b20'}
                  stroke={isTarget ? '#D4AF37' : isLight ? '#94A3B8' : '#444754'}
                  strokeWidth="0.8"
                />
                <text
                  x={b.x + 23}
                  y={b.y + 18}
                  fill={isTarget ? (isLight ? '#B45309' : '#F3E5AB') : (isLight ? '#475569' : '#94A3B8')}
                  fontSize="9"
                  fontWeight="bold"
                  fontFamily="sans-serif"
                  textAnchor="middle"
                >
                  {b.code}
                </text>

                {/* Building Title */}
                <text
                  x={b.x + 8}
                  y={b.y + 36}
                  fill={isLight ? '#0F172A' : '#F1F5F9'}
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="sans-serif"
                >
                  {b.name}
                </text>

                {/* Building Subtitle / Type */}
                <text
                  x={b.x + 8}
                  y={b.y + 50}
                  fill={isLight ? '#64748B' : '#94A3B8'}
                  fontSize="8"
                  fontFamily="sans-serif"
                >
                  {b.type}
                </text>

                {/* Active Ping Beacon Marker */}
                {isTarget && (
                  <g transform={`translate(${b.x + b.width - 24}, ${b.y + 20})`}>
                    <circle cx="0" cy="0" r="12" fill={isDiscrepancyTarget ? '#EF4444' : '#10B981'} opacity="0.3">
                      <animate attributeName="r" values="6;16;6" dur="2s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.6;0.1;0.6" dur="2s" repeatCount="indefinite" />
                    </circle>
                    <circle cx="0" cy="0" r="6" fill={isDiscrepancyTarget ? '#F59E0B' : '#D4AF37'} stroke="#FFFFFF" strokeWidth="1.5" />
                  </g>
                )}

                {/* Scheduled indicator if student is not there */}
                {isAbsentOrDiscrepancy && isScheduled && !isDiscrepancyTarget && (
                  <g transform={`translate(${b.x + b.width - 24}, ${b.y + 20})`}>
                    <circle cx="0" cy="0" r="5" fill="#64748B" stroke="#94A3B8" strokeWidth="1" />
                    <text x="0" y="3" fill="#FFFFFF" fontSize="7" fontWeight="bold" textAnchor="middle">✕</text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Floating Locator Pill Over Map */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between bg-white/90 dark:bg-aditya-navy-950/90 backdrop-blur border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-1.5 text-xs shadow-md">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isLocationUnknown
                ? 'bg-slate-400'
                : isAbsentOrDiscrepancy
                ? 'bg-amber-500 animate-pulse'
                : 'bg-emerald-500 animate-pulse'
            }`} />
            <span className="text-slate-800 dark:text-slate-200 font-medium truncate">
              {isLocationUnknown ? (
                <span>
                  <strong className="text-slate-700 dark:text-slate-300">LOCATION UNKNOWN</strong> • No active class / physical presence unverified
                </span>
              ) : isAbsentOrDiscrepancy ? (
                <span>
                  <strong className="text-amber-600 dark:text-amber-400">Detected (Simulated):</strong> {detectedRoom || 'Central Library Digital Zone'} ({actualLocationBuilding?.name})
                </span>
              ) : (
                <span>
                  <strong className="text-aditya-gold-dark dark:text-aditya-gold-light">{roomNo}</strong>{floor ? ` • ${floor}` : ''} ({activeScheduledBuilding?.name || currentBuilding})
                </span>
              )}
            </span>
          </div>

          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0 ml-2">
            {isScheduledAssignmentOnly ? 'TIMETABLE' : 'SIM-TELEMETRY'}
          </span>
        </div>
      </div>

      {/* Building Details Footer */}
      <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
        <span>📍 Campus: Surampalem Hub</span>
        <span className="text-aditya-gold-dark dark:text-aditya-gold font-medium">
          {isLocationUnknown
            ? 'Physical Location Unknown (RTLS Not Connected)'
            : isScheduledAssignmentOnly
            ? 'Scheduled Timetable Location (Wi-Fi/RTLS Ready)'
            : 'Simulated Demo Telemetry (Not Live Hardware)'}
        </span>
      </div>
    </div>
  );
};
