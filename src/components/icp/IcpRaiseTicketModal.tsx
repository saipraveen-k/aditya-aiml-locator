'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Send,
  ShieldAlert,
  User,
  GraduationCap,
  Check,
  AlertCircle,
} from 'lucide-react';
import { Student, UserAccount } from '@/types/institutional';
import { 
  IcpTicketCategory, 
  IcpUrgency, 
  ICP_CATEGORIES, 
  formatRoom,
  IcpTicket 
} from '@/data/icpTickets';

interface IcpRaiseTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  currentUser: UserAccount;
  onSubmitTicket: (ticketData: Omit<IcpTicket, 'id' | 'ticketNumber' | 'timestamp' | 'createdDate' | 'status'>) => void;
}

export const IcpRaiseTicketModal: React.FC<IcpRaiseTicketModalProps> = ({
  isOpen,
  onClose,
  student,
  currentUser,
  onSubmitTicket
}) => {
  const [selectedCategories, setSelectedCategories] = useState<IcpTicketCategory[]>(['RECORD_PENDING']);
  const [description, setDescription] = useState('');
  const [urgency, setUrgency] = useState<IcpUrgency>('MEDIUM');
  const [facultyName, setFacultyName] = useState(currentUser.name || 'Faculty Member');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset form when modal opens or when target student changes
  useEffect(() => {
    if (isOpen) {
      setSelectedCategories(['RECORD_PENDING']);
      setDescription('');
      setUrgency('MEDIUM');
      setFacultyName(currentUser.name || 'Faculty Member');
      setValidationError(null);
      setIsSubmitting(false);
    }
  }, [isOpen, student?.rollNo, currentUser.name]);

  if (!isOpen || !student) return null;

  const toggleCategory = (cat: IcpTicketCategory) => {
    setSelectedCategories(prev => {
      if (prev.includes(cat)) {
        if (prev.length === 1) return prev; // Keep at least one category
        return prev.filter(c => c !== cat);
      } else {
        return [...prev, cat];
      }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || description.trim().length < 15) {
      setValidationError('Please provide a specific description of the infraction (minimum 15 characters).');
      return;
    }
    if (selectedCategories.length === 0) {
      setValidationError('Please select at least one issue category.');
      return;
    }

    setValidationError(null);
    setIsSubmitting(true);

    setTimeout(() => {
      onSubmitTicket({
        studentRoll: student.rollNo,
        studentName: student.name,
        studentSection: student.section,
        studentRoom: formatRoom(student.assignedRoom),
        proctorName: student.proctor.name,
        proctorEmpId: student.proctor.empId,
        proctorCabin: student.proctor.cabin,
        proctorPhone: student.proctor.phone,
        facultyName: facultyName.trim() || currentUser.name,
        facultyDesignation: currentUser.title,
        categories: selectedCategories,
        description: description.trim(),
        urgency
      });
      setIsSubmitting(false);
      onClose();
      // Reset form
      setDescription('');
      setSelectedCategories(['RECORD_PENDING']);
      setUrgency('MEDIUM');
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white dark:bg-aditya-navy-900 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden my-auto max-h-[95vh] flex flex-col">
        
        {/* Header Ribbon */}
        <div className="bg-gradient-to-r from-[#004B87] via-[#003B73] to-aditya-navy-950 px-5 py-4 flex items-center justify-between text-white border-b border-blue-900/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-aditya-gold/20 border border-aditya-gold/40 flex items-center justify-center text-aditya-gold shadow-sm">
              <ShieldAlert className="w-5 h-5 text-aditya-gold" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black uppercase tracking-wider !text-white">
                  Raise Faculty Escalation Ticket
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-aditya-gold/20 text-aditya-gold border border-aditya-gold/30 font-bold">
                  ICP Console
                </span>
              </div>
              <p className="text-xs text-blue-100/80 font-medium">
                Intensive Care Proctoring Protocol • Dispatches directly to Assigned Mentor
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Cancel and close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 flex-1">
          
          {/* Section 1: Auto-Populated Student & Proctor Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800">
            {/* Student Info */}
            <div>
              <span className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1 mb-1">
                <GraduationCap className="w-3.5 h-3.5 text-aditya-gold" />
                <span>Affected Student</span>
              </span>
              <p className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                {student.name}
              </p>
              <div className="flex items-center gap-2 mt-1 text-xs text-slate-600 dark:text-slate-400 flex-wrap">
                <span className="font-mono font-bold text-[#004B87] dark:text-aditya-gold">
                  {student.rollNo}
                </span>
                <span>•</span>
                <span>{student.section}</span>
                <span>•</span>
                <span>Room {student.assignedRoom || 'Unassigned'}</span>
              </div>
            </div>

            {/* Assigned Proctor Info */}
            <div className="sm:border-l sm:border-slate-200 dark:sm:border-slate-800 sm:pl-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1 mb-1">
                <User className="w-3.5 h-3.5 text-emerald-600" />
                <span>Assigned Proctor (Recipient)</span>
              </span>
              <p className="text-sm font-black text-[#004B87] dark:text-aditya-gold-light leading-tight">
                {student.proctor.name}
              </p>
              <div className="flex items-center gap-2 mt-1 text-xs text-slate-600 dark:text-slate-400 flex-wrap">
                <span>Cabin: <strong>{student.proctor.cabin}</strong></span>
                <span>•</span>
                <span className="font-mono">Ph: {student.proctor.phone || 'Not on record'}</span>
              </div>
            </div>
          </div>

          {/* Section 2: Issue Category / Tag Multi-Selection */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
              Select Infraction Categories (Multi-Select): <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(ICP_CATEGORIES) as IcpTicketCategory[]).map((catKey) => {
                const cat = ICP_CATEGORIES[catKey];
                const isSelected = selectedCategories.includes(catKey);
                return (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => toggleCategory(catKey)}
                    className={`p-2.5 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                      isSelected
                        ? 'bg-aditya-gold/10 border-aditya-gold text-slate-900 dark:text-white shadow-xs font-bold'
                        : 'bg-white dark:bg-aditya-navy-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-base shrink-0 mt-0.5">{cat.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold leading-tight">{cat.label}</span>
                        <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ml-1.5 ${
                          isSelected ? 'bg-aditya-gold border-aditya-gold text-aditya-navy-950' : 'border-slate-300 dark:border-slate-700'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5 font-normal">
                        {cat.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Urgency Level */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
              Urgency Level:
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setUrgency('LOW')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  urgency === 'LOW'
                    ? 'bg-blue-500 text-white border-blue-600 shadow-xs'
                    : 'bg-white dark:bg-aditya-navy-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400'
                }`}
              >
                <span>🔵 Low (Advisory)</span>
              </button>

              <button
                type="button"
                onClick={() => setUrgency('MEDIUM')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  urgency === 'MEDIUM'
                    ? 'bg-amber-500 text-aditya-navy-950 border-amber-600 shadow-xs font-black'
                    : 'bg-white dark:bg-aditya-navy-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400'
                }`}
              >
                <span>🟡 Medium (Action Due)</span>
              </button>

              <button
                type="button"
                onClick={() => setUrgency('URGENT')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  urgency === 'URGENT'
                    ? 'bg-rose-600 text-white border-rose-700 shadow-xs font-black animate-pulse'
                    : 'bg-white dark:bg-aditya-navy-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400'
                }`}
              >
                <span>🔴 Urgent (Immediate)</span>
              </button>
            </div>
          </div>

          {/* Section 4: Incident Description Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Incident Description & Specific Observations: <span className="text-rose-500">*</span>
              </label>
              <span className={`text-[10px] font-mono ${description.length < 15 ? 'text-rose-500' : 'text-slate-400'}`}>
                {description.length} chars (min 15)
              </span>
            </div>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the specific observation, incident time, lab/room, or warning given to the student (e.g. Missed Week 4 Lab observation signoff in Room 304)..."
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#004B87] resize-none leading-relaxed"
            />
          </div>

          {/* Section 5: Submitting Faculty Attribution */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-aditya-navy-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[#004B87] dark:text-aditya-gold" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Escalating Faculty:
              </span>
            </div>
            <input
              type="text"
              value={facultyName}
              onChange={(e) => setFacultyName(e.target.value)}
              className="px-2.5 py-1 bg-white dark:bg-aditya-navy-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-white focus:outline-none max-w-[240px]"
              title="Faculty Name"
            />
          </div>

          {/* Validation Alert */}
          {validationError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-aditya-navy-800 dark:hover:bg-aditya-navy-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-aditya-gold via-amber-500 to-aditya-gold hover:opacity-95 active:scale-95 text-aditya-navy-950 font-black text-xs shadow-gold-sm flex items-center gap-2 transition-all disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? 'Dispatching...' : 'Submit & Dispatch to Proctor'}</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
