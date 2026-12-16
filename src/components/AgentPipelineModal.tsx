import React, { useState, useEffect } from 'react';
import { Student } from '@/data/mockStudents';
import { Shield, CheckCircle2, Cpu, Radio, Clock, Database, Sparkles, X, ChevronRight } from 'lucide-react';

interface AgentPipelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student;
  periodLabel: string;
}

interface PipelineStep {
  title: string;
  source: string;
  status: 'pending' | 'processing' | 'done';
  description: string;
  telemetryData: string;
}

export const AgentPipelineModal: React.FC<AgentPipelineModalProps> = ({
  isOpen,
  onClose,
  student,
  periodLabel,
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  const steps: PipelineStep[] = [
    {
      title: 'Academic ERP Ingestion',
      source: 'Aditya University ERP Core (e-Pragathi)',
      status: currentStepIndex > 0 ? 'done' : currentStepIndex === 0 ? 'processing' : 'pending',
      description: `Resolving student master profile, branch (AIML), semester, section (${student.section}), and assigned proctor (${student.proctor.name}).`,
      telemetryData: `Roll: ${student.rollNo} • CGPA: ${student.cgpa} • Proctor Cabin: ${student.proctor.cabin}`,
    },
    {
      title: 'Digital Timetable Correlation',
      source: 'Dynamic Master Schedule Engine',
      status: currentStepIndex > 1 ? 'done' : currentStepIndex === 1 ? 'processing' : 'pending',
      description: `Cross-referencing live period (${periodLabel}) with Semester ${student.semester} syllabus calendar and room allocation matrix.`,
      telemetryData: `Slot: ${periodLabel} • Room: ${student.assignedRoom} • Building: ${student.building}`,
    },
    {
      title: 'Captive Wi-Fi Telemetry & Triangulation',
      source: 'Campus Aruba Wi-Fi 6 Controller & DHCP Lease Table',
      status: currentStepIndex > 2 ? 'done' : currentStepIndex === 2 ? 'processing' : 'pending',
      description: `Locating client MAC (${student.telemetry.macAddress}) across campus access points. Signal strength: ${student.telemetry.signalStrengthDbm} dBm.`,
      telemetryData: `AP ID: ${student.telemetry.wifiApId} • Physical AP: ${student.telemetry.wifiApLocation}`,
    },
    {
      title: 'LMS & Faculty Attendance Cross-Audit',
      source: 'LMS Platform & Faculty Roll-Call Feed',
      status: currentStepIndex > 3 ? 'done' : currentStepIndex === 3 ? 'processing' : 'pending',
      description: `Verifying faculty attendance submission and concurrent activity on Aditya JupyterHub / LMS cloud instances.`,
      telemetryData: `LMS Status: ${student.telemetry.lmsStatus} • Roll Call: ${student.telemetry.erpTimestamp}`,
    },
    {
      title: 'Agentic Synthesis & Anomaly Detection',
      source: 'Aditya University AIML Intelligence Agent',
      status: currentStepIndex > 4 ? 'done' : currentStepIndex === 4 ? 'processing' : 'pending',
      description: student.discrepancy.hasDiscrepancy
        ? `Anomaly Detected! ERP marked absent in scheduled hall, but Wi-Fi signals confirm student in Central Library.`
        : `All 4 telemetry feeds in total synchronization. Student presence verified with 99.4% confidence.`,
      telemetryData: `Confidence Score: ${student.telemetry.confidenceScore}% • Verification Mode: ZERO EXTERNAL HARDWARE`,
    },
  ];

  useEffect(() => {
    if (!isOpen) {
      setCurrentStepIndex(0);
      return;
    }

    const interval = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev < 4) return prev + 1;
        clearInterval(interval);
        return 5;
      });
    }, 700);

    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-aditya-navy-850 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/80 bg-aditya-navy-900">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-aditya-gold/20 border border-aditya-gold/40 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-aditya-gold animate-pulse" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                Agentic AI Telemetry Synthesis Pipeline
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-aditya-gold/15 text-aditya-gold-light border border-aditya-gold/30">
                  Zero-Hardware Mode
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Correlating ERP, Timetable, Captive Portal, and LMS feeds in real-time
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pipeline Step List */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {steps.map((step, idx) => {
            const isDone = currentStepIndex > idx;
            const isCurrent = currentStepIndex === idx;

            return (
              <div
                key={step.title}
                className={`p-4 rounded-xl border transition-all duration-300 ${
                  isCurrent
                    ? 'bg-aditya-navy-900 border-aditya-gold/70 shadow-gold-sm'
                    : isDone
                    ? 'bg-aditya-navy-900/60 border-slate-700/60'
                    : 'bg-aditya-navy-950/40 border-slate-800/40 opacity-40'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2.5">
                    {isDone ? (
                      <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      </div>
                    ) : isCurrent ? (
                      <div className="w-6 h-6 rounded-full bg-aditya-gold/20 border border-aditya-gold/50 flex items-center justify-center shrink-0">
                        <div className="w-3 h-3 border-2 border-aditya-gold border-t-transparent rounded-full animate-spin" />
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 text-[10px] text-slate-500 font-mono">
                        {idx + 1}
                      </div>
                    )}
                    <div>
                      <h4 className="text-xs font-bold text-slate-200">
                        {step.title}
                      </h4>
                      <span className="text-[10px] text-aditya-gold/80 font-mono">
                        Source: {step.source}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                      isDone
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : isCurrent
                        ? 'bg-aditya-gold/20 text-aditya-gold-light border border-aditya-gold/40 animate-pulse'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {isDone ? 'VERIFIED' : isCurrent ? 'EVALUATING' : 'QUEUED'}
                  </span>
                </div>

                <p className="text-xs text-slate-400 mt-1 pl-8">
                  {step.description}
                </p>

                {(isDone || isCurrent) && (
                  <div className="mt-2.5 ml-8 px-3 py-1.5 rounded-lg bg-aditya-navy-950 border border-slate-800 text-[11px] font-mono text-slate-300 flex items-center justify-between">
                    <span className="truncate">{step.telemetryData}</span>
                    <span className="text-[10px] text-emerald-400 shrink-0 ml-2">✓ OK</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-700/80 bg-aditya-navy-900">
          <div className="text-xs text-slate-400">
            Student: <strong className="text-white">{student.name}</strong> ({student.rollNo})
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-aditya-gold text-aditya-navy-950 font-bold text-xs hover:brightness-110 transition-all flex items-center gap-1.5"
          >
            {currentStepIndex >= 4 ? 'Close & View Live Dossier' : 'Skip Animation'}
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
