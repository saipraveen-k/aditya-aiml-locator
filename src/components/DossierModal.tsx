import React from 'react';
import { Student } from '@/types/institutional';
import { AdityaLogo } from './AdityaLogo';
import { NaacBadge } from './NaacBadge';
import { X, Printer } from 'lucide-react';

interface DossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student;
  periodLabel: string;
}

export const DossierModal: React.FC<DossierModalProps> = ({
  isOpen,
  onClose,
  student,
  periodLabel,
}) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const isAbsent = student.defaultStatus === 'ABSENT' || student.discrepancy.hasDiscrepancy;

  return (
    <div className="print-root fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-3xl bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-colors">
        {/* Modal Top Bar */}
        <div className="no-print flex items-center justify-between px-6 py-3 border-b border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-aditya-navy-950">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#004B87] dark:text-aditya-gold font-mono">
              Academic Dossier Export
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-lg bg-[#004B87] dark:bg-aditya-gold text-white dark:text-aditya-navy-950 font-bold text-xs flex items-center gap-1.5 hover:brightness-110 shadow-sm transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Paper View */}
        <div className="p-8 overflow-y-auto bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans space-y-6 print:p-0 print:bg-white print:text-black">
          <p className="text-[11px] font-semibold px-3 py-2 rounded-lg border border-amber-400 bg-amber-50 text-amber-900">
            Location, confidence, CGPA and attendance figures below are simulated demonstration data, not official
            records. Identity, section and timetable come from the institutional master.
          </p>

          {/* Institution Header */}
          <div className="flex items-center justify-between border-b-2 border-aditya-gold/60 pb-4">
            <div className="flex items-center gap-4">
              <AdityaLogo size={56} />
              <NaacBadge />
              <div>
                <h1 className="text-lg font-black tracking-wider text-[#003B73] dark:text-aditya-gold-light uppercase font-sans">
                  ADITYA UNIVERSITY
                </h1>
                <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                  Department of Artificial Intelligence & Machine Learning
                </h2>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Aditya Knowledge City, Surampalem, Kakinada Dist, AP - 533437
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-aditya-gold/20 text-aditya-gold-dark dark:text-aditya-gold border border-aditya-gold/30">
                Demonstration Dossier
              </span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-1">
                Ref: AU/AIML/2026-TRK
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                Date: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </p>
            </div>
          </div>

          {/* Student Profile Block */}
          <div className="grid grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-aditya-navy-900/60 border border-slate-200 dark:border-slate-800">
            <div className="col-span-1 flex flex-col items-center">
              <img
                src={student.avatarUrl}
                alt={student.name}
                className="w-24 h-24 rounded-lg object-cover border-2 border-aditya-gold/40 shadow-md"
              />
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-2 uppercase font-mono ${
                isAbsent ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300' : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
              }`}>
                {isAbsent ? 'SIMULATED DISCREPANCY' : 'SIMULATED PRESENT'}
              </span>
            </div>

            <div className="col-span-3 grid grid-cols-2 gap-y-2 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Candidate Full Name</span>
                <strong className="text-[#003B73] dark:text-white text-sm">{student.name}</strong>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Roll Number (HT No)</span>
                <strong className="text-aditya-gold-dark dark:text-aditya-gold font-mono text-sm">{student.rollNo}</strong>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Program & Branch</span>
                <span className="text-slate-800 dark:text-slate-200 font-semibold">{student.degree} - AIML</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Year & Section</span>
                <span className="text-slate-800 dark:text-slate-200 font-semibold">{student.year} ({student.section} • Class {student.classCode})</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Cumulative GPA</span>
                <span className="text-slate-900 dark:text-slate-200 font-mono font-black">{student.cgpa} / 10.0</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Faculty Mentor / Proctor</span>
                <span className="text-slate-800 dark:text-slate-200 font-semibold">{student.proctor.name}</span>
              </div>
            </div>
          </div>

          {/* Real-time Location Snapshot */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-aditya-navy-900/60 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#004B87] dark:text-aditya-gold font-mono">
              Simulated Campus Location Snapshot ({periodLabel})
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-2.5 rounded bg-white dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 shadow-xs">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-bold">Assigned Home Room</span>
                <strong className="text-slate-900 dark:text-white font-black">{student.assignedRoom}</strong>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-medium">{student.building}</span>
              </div>
              <div className="p-2.5 rounded bg-white dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 shadow-xs">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-bold">Simulated Location</span>
                <strong className={isAbsent ? 'text-amber-600 dark:text-amber-400 font-black' : 'text-emerald-600 dark:text-emerald-400 font-black'}>
                  {student.discrepancy.detectedLocation}
                </strong>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Via Wi-Fi AP {student.telemetry.wifiApId}</span>
              </div>
              <div className="p-2.5 rounded bg-white dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 shadow-xs">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-bold">Simulated Confidence</span>
                <strong className="text-[#004B87] dark:text-aditya-gold font-mono font-black">{student.telemetry.confidenceScore}%</strong>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Signal: {student.telemetry.signalStrengthDbm} dBm</span>
              </div>
            </div>
          </div>

          {/* Subject Attendance Breakdown Table */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#004B87] dark:text-aditya-gold mb-2 font-mono">
              Course-Wise Attendance (Simulated)
            </h3>
            <table className="w-full text-xs text-left border-collapse border border-slate-200 dark:border-slate-800">
              <thead>
                <tr className="bg-slate-100 dark:bg-aditya-navy-900 text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                  <th className="border border-slate-200 dark:border-slate-800 px-3 py-2">Subject Code</th>
                  <th className="border border-slate-200 dark:border-slate-800 px-3 py-2">Subject Name</th>
                  <th className="border border-slate-200 dark:border-slate-800 px-3 py-2">Faculty</th>
                  <th className="border border-slate-200 dark:border-slate-800 px-3 py-2 text-center">Conducted</th>
                  <th className="border border-slate-200 dark:border-slate-800 px-3 py-2 text-center">Attended</th>
                  <th className="border border-slate-200 dark:border-slate-800 px-3 py-2 text-right">Percentage</th>
                </tr>
              </thead>
              <tbody>
                {student.subjects.map((s) => (
                  <tr key={s.code} className="border-b border-slate-200 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-900">
                    <td className="border border-slate-200 dark:border-slate-800 px-3 py-1.5 font-mono text-[#004B87] dark:text-aditya-gold font-bold">{s.code}</td>
                    <td className="border border-slate-200 dark:border-slate-800 px-3 py-1.5 font-bold text-slate-900 dark:text-white">{s.name}</td>
                    <td className="border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-slate-600 dark:text-slate-400 font-medium">{s.faculty}</td>
                    <td className="border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-center font-mono">{s.conducted}</td>
                    <td className="border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-center font-mono">{s.attended}</td>
                    <td className="border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-right font-mono font-bold">
                      <span className={s.percentage >= 75 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                        {s.percentage}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 dark:bg-aditya-navy-900/90 font-bold">
                  <td colSpan={3} className="border border-slate-200 dark:border-slate-800 px-3 py-2 text-right uppercase text-slate-700 dark:text-slate-300 text-[11px]">
                    Cumulative Aggregate Attendance
                  </td>
                  <td className="border border-slate-200 dark:border-slate-800 px-3 py-2 text-center font-mono">{student.totalClassesConducted}</td>
                  <td className="border border-slate-200 dark:border-slate-800 px-3 py-2 text-center font-mono">{student.totalClassesAttended}</td>
                  <td className="border border-slate-200 dark:border-slate-800 px-3 py-2 text-right font-mono text-[#004B87] dark:text-aditya-gold font-black text-sm">
                    {student.overallAttendance}%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Signatures & Seal */}
          <div className="pt-8 grid grid-cols-3 gap-8 text-center text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800">
            <div>
              <div className="h-10 border-b border-slate-300 dark:border-slate-700" />
              <span className="text-[10px] block mt-1 text-slate-800 dark:text-slate-300">{student.proctor.name}</span>
              <span className="text-[10px] uppercase font-bold block">Faculty Proctor Signature</span>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-full border-2 border-aditya-gold/50 flex items-center justify-center p-1 text-[8px] font-mono uppercase text-aditya-gold-dark dark:text-aditya-gold text-center leading-tight font-bold">
                Space for Seal
              </div>
              <span className="text-[10px] uppercase font-bold block mt-1">Department Seal</span>
            </div>

            <div>
              <div className="h-10 border-b border-slate-300 dark:border-slate-700" />
              <span className="text-[10px] block mt-1 text-slate-800 dark:text-slate-300">
                Dr. Kovvuri Naga Bhargavi, Ph.D.
              </span>
              <span className="text-[10px] uppercase font-bold block">HOD, Dept of AIML Signature</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
