'use client';

import React, { useState, useMemo } from 'react';
import { X, Search, MessageCircle, MessageSquare, Users, ShieldCheck, Lock, Eye } from 'lucide-react';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import { formatWhatsAppUrl, formatSmsUrl } from '@/lib/messaging';

interface StaffDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type CategoryFilter = 'ALL' | 'LEADERSHIP' | 'PROFESSOR' | 'ASSISTANT_PROFESSOR' | 'TEACHING_ASST' | 'PROGRAMMER';

export default function StaffDirectoryModal({ isOpen, onClose }: StaffDirectoryModalProps) {
  const { staffList, requestAuthorizedContact } = useInstitutionalData();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('ALL');
  const [revealedMobiles, setRevealedMobiles] = useState<Record<string, string>>({});

  const filteredStaff = useMemo(() => {
    return staffList.filter((member) => {
      if (activeCategory === 'LEADERSHIP' && member.category !== 'LEADERSHIP') return false;
      if (activeCategory === 'PROFESSOR' && member.category !== 'PROFESSOR' && member.category !== 'ASSOCIATE_PROFESSOR') return false;
      if (activeCategory === 'ASSISTANT_PROFESSOR' && member.category !== 'ASSISTANT_PROFESSOR') return false;
      if (activeCategory === 'TEACHING_ASST' && member.category !== 'TEACHING_ASST') return false;
      if (activeCategory === 'PROGRAMMER' && member.category !== 'PROGRAMMER') return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        member.name.toLowerCase().includes(q) ||
        member.empId.toLowerCase().includes(q) ||
        member.designation.toLowerCase().includes(q) ||
        member.department.toLowerCase().includes(q) ||
        member.teachingSubjects.some((sub) => sub.toLowerCase().includes(q)) ||
        (member.duties && member.duties.toLowerCase().includes(q))
      );
    });
  }, [staffList, searchQuery, activeCategory]);

  const handleAuthorizedContact = async (empId: string, name: string, channel: 'VIEW' | 'WHATSAPP' | 'SMS') => {
    const res = await requestAuthorizedContact('STAFF', empId, channel);
    if (!res?.mobile) return;
    setRevealedMobiles((prev) => ({ ...prev, [empId]: res.mobile! }));
    const msg = `Respected ${name}, greetings from the Department of AIML, Aditya University.`;
    if (channel === 'WHATSAPP') {
      window.open(formatWhatsAppUrl(res.mobile, msg), '_blank', 'noopener,noreferrer');
    } else if (channel === 'SMS') {
      window.location.href = formatSmsUrl(res.mobile, msg);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm">
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-blue-900 text-white">
              <Users className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Official AIML & Allied Staff Directory
                </h2>
                <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">
                  {staffList.length} Canonical Records
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Employee ID primary key • Protected contacts unlocked & audited on demand
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Name, Emp ID, Designation, Subject, or Department..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {(
              [
                ['ALL', `All Staff (${staffList.length})`],
                ['LEADERSHIP', 'Leadership'],
                ['PROFESSOR', 'Professors & Assoc'],
                ['ASSISTANT_PROFESSOR', 'Assistant Professors'],
                ['TEACHING_ASST', 'Teaching Assts'],
                ['PROGRAMMER', 'Programmers'],
              ] as Array<[CategoryFilter, string]>
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap ${
                  activeCategory === cat
                    ? 'bg-blue-900 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredStaff.map((staff) => (
              <div
                key={staff.empId}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 space-y-2.5"
              >
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">{staff.name}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{staff.designation} • {staff.department}</p>
                  <div className="text-[11px] font-mono text-slate-500 mt-1">
                    {staff.isSyntheticId ? 'ID Unassigned' : `Emp ID: ${staff.empId}`} • {staff.weeklyStats.totalAssignedPeriods}p/wk
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-mono">
                    <Lock className="w-3 h-3 text-slate-400" />
                    <span>{staff.hasContact ? revealedMobiles[staff.empId] || staff.mobile : 'No phone'}</span>
                    {staff.hasContact && !revealedMobiles[staff.empId] && (
                      <button
                        type="button"
                        onClick={() => handleAuthorizedContact(staff.empId, staff.name, 'VIEW')}
                        className="text-[10px] text-blue-600 dark:text-aditya-gold font-bold underline flex items-center gap-0.5"
                      >
                        <Eye className="w-3 h-3" /> Reveal
                      </button>
                    )}
                  </div>

                  {staff.hasContact && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAuthorizedContact(staff.empId, staff.name, 'SMS')}
                        className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center gap-1"
                      >
                        <MessageSquare className="w-3 h-3" /> SMS
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAuthorizedContact(staff.empId, staff.name, 'WHATSAPP')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
                      >
                        <MessageCircle className="w-3 h-3" /> WhatsApp
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Showing {filteredStaff.length} of {staffList.length} staff records</span>
          </div>
          <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 font-semibold">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
