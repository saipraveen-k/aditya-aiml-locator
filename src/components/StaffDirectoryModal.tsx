'use client';

import React, { useState, useMemo } from 'react';
import { 
  X, 
  Search, 
  Phone, 
  MessageCircle, 
  MessageSquare, 
  Users, 
  Building2, 
  ShieldCheck, 
  Copy, 
  Check, 
  ExternalLink,
  GraduationCap,
  Sparkles
} from 'lucide-react';
import { 
  OFFICIAL_STAFF_LIST, 
  StaffMember, 
  formatWhatsAppUrl, 
  formatSmsUrl 
} from '@/data/officialStaffList';

interface StaffDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type CategoryFilter = 'ALL' | 'LEADERSHIP' | 'PROFESSOR' | 'ASSISTANT_PROFESSOR' | 'TEACHING_ASST' | 'PROGRAMMER';

export default function StaffDirectoryModal({ isOpen, onClose }: StaffDirectoryModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('ALL');
  const [copiedMobile, setCopiedMobile] = useState<string | null>(null);

  const filteredStaff = useMemo(() => {
    return OFFICIAL_STAFF_LIST.filter((member) => {
      // Category filter
      if (activeCategory === 'LEADERSHIP') {
        if (member.category !== 'LEADERSHIP') return false;
      } else if (activeCategory === 'PROFESSOR') {
        if (member.category !== 'PROFESSOR' && member.category !== 'ASSOCIATE_PROFESSOR') return false;
      } else if (activeCategory === 'ASSISTANT_PROFESSOR') {
        if (member.category !== 'ASSISTANT_PROFESSOR') return false;
      } else if (activeCategory === 'TEACHING_ASST') {
        if (member.category !== 'TEACHING_ASST') return false;
      } else if (activeCategory === 'PROGRAMMER') {
        if (member.category !== 'PROGRAMMER') return false;
      }

      // Search query
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        member.name.toLowerCase().includes(q) ||
        member.empId.toLowerCase().includes(q) ||
        member.mobile.includes(q) ||
        member.designation.toLowerCase().includes(q) ||
        (member.duties && member.duties.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, activeCategory]);

  const copyToClipboard = (mobile: string) => {
    navigator.clipboard.writeText(mobile);
    setCopiedMobile(mobile);
    setTimeout(() => setCopiedMobile(null), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-slate-50 via-white to-blue-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-blue-900 text-white shadow-md shadow-blue-900/20">
              <Users className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Official AIML Staff & Faculty Directory
                </h2>
                <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300 border border-blue-200 dark:border-blue-700">
                  90 Verified Members
                </span>
                <span className="hidden sm:inline-flex px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300">
                  Bhaskara Bhavan (BB)
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Department of Artificial Intelligence & Machine Learning • Aditya University • Real Employee IDs & Direct Contact
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Category Filter Toolbar */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Faculty Name, Employee ID (e.g. 1330, 2237), Designation, or Mobile..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-blue-500 shadow-sm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
              >
                Clear
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
            <button
              onClick={() => setActiveCategory('ALL')}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all ${
                activeCategory === 'ALL'
                  ? 'bg-blue-900 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              All Staff (90)
            </button>
            <button
              onClick={() => setActiveCategory('LEADERSHIP')}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all ${
                activeCategory === 'LEADERSHIP'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              👑 Leadership & HOD (1)
            </button>
            <button
              onClick={() => setActiveCategory('PROFESSOR')}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all ${
                activeCategory === 'PROFESSOR'
                  ? 'bg-blue-900 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              Professors & Assoc (11)
            </button>
            <button
              onClick={() => setActiveCategory('ASSISTANT_PROFESSOR')}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all ${
                activeCategory === 'ASSISTANT_PROFESSOR'
                  ? 'bg-blue-900 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              Assistant Professors (56)
            </button>
            <button
              onClick={() => setActiveCategory('TEACHING_ASST')}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all ${
                activeCategory === 'TEACHING_ASST'
                  ? 'bg-blue-900 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              Teaching Assts (6)
            </button>
            <button
              onClick={() => setActiveCategory('PROGRAMMER')}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all ${
                activeCategory === 'PROGRAMMER'
                  ? 'bg-indigo-900 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              Technical Programmers (16)
            </button>
          </div>
        </div>

        {/* Directory List / Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {filteredStaff.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-semibold text-base">No staff members found matching "{searchQuery}"</p>
              <p className="text-xs mt-1">Try searching by employee ID, first name, or designation.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredStaff.map((staff) => {
                const isLeadership = staff.category === 'LEADERSHIP';
                const isProgrammer = staff.category === 'PROGRAMMER';
                const whatsappMsg = `Respected ${staff.name}, greetings from the Department of AIML, Aditya University.`;
                const whatsappUrl = formatWhatsAppUrl(staff.mobile, whatsappMsg);
                const smsUrl = formatSmsUrl(staff.mobile, whatsappMsg);

                return (
                  <div
                    key={`${staff.empId}-${staff.sNo}`}
                    className={`relative p-4 rounded-xl border transition-all hover:shadow-md ${
                      isLeadership
                        ? 'bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border-amber-300 dark:border-amber-700/80 shadow-sm'
                        : isProgrammer
                        ? 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                        : 'bg-white dark:bg-slate-800/90 border-slate-200/90 dark:border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-sm ${
                            isLeadership
                              ? 'bg-amber-500 text-white ring-2 ring-amber-400'
                              : isProgrammer
                              ? 'bg-indigo-600 text-white'
                              : 'bg-blue-900 text-white'
                          }`}
                        >
                          {staff.name.replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.|Ms\.)\s*/i, '').charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                              {staff.name}
                            </h3>
                            {isLeadership && (
                              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-amber-500 text-white">
                                HOD
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                            {staff.designation}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 font-mono text-[10px] font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                              Emp ID: {staff.empId}
                            </span>
                            <span>•</span>
                            <span>S.No: #{staff.sNo}</span>
                            {staff.duties && (
                              <>
                                <span>•</span>
                                <span className="text-amber-700 dark:text-amber-400 font-medium truncate max-w-[130px]">
                                  {staff.duties}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Contact & Actions Row */}
                    <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200">
                          +91 {staff.mobile}
                        </span>
                        <button
                          onClick={() => copyToClipboard(staff.mobile)}
                          title="Copy Mobile Number"
                          className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                        >
                          {copiedMobile === staff.mobile ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      {/* Direct Action Triggers */}
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`tel:+91${staff.mobile}`}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 flex items-center gap-1 transition-colors"
                          title="Direct Call"
                        >
                          <Phone className="w-3 h-3 text-blue-600" />
                          <span className="hidden sm:inline">Call</span>
                        </a>
                        <a
                          href={smsUrl}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center gap-1 transition-colors"
                          title="Direct SMS"
                        >
                          <MessageSquare className="w-3 h-3 text-blue-600" />
                          <span>SMS</span>
                        </a>
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 shadow-sm transition-colors"
                          title="Open WhatsApp"
                        >
                          <MessageCircle className="w-3 h-3 text-white" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Showing {filteredStaff.length} of 90 registered AIML faculty & programmers</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold transition-colors"
          >
            Close Directory
          </button>
        </div>
      </div>
    </div>
  );
}
