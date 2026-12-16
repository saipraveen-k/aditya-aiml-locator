'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  MessageCircle, 
  MessageSquare, 
  Mail, 
  Phone, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Copy, 
  ExternalLink, 
  Send, 
  User, 
  Clock, 
  Building, 
  GraduationCap, 
  Sparkles,
  Search,
  ChevronRight,
  Filter
} from 'lucide-react';
import { Student, UserAccount } from '@/types/institutional';
import { useInstitutionalData } from '@/context/InstitutionalDataContext';
import {
  formatWhatsAppUrl,
  formatSmsUrl,
  formatStudentEmailUrl,
  generateWardMentorshipMessage,
} from '@/lib/messaging';

interface ProctorStudentCommModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  currentUser: UserAccount;
  onSelectStudent?: (student: Student) => void;
}

type TemplateType = 'ATTENDANCE_DETENTION' | 'DISCREPANCY' | 'ACADEMIC_PROGRESS' | 'GENERAL_ADVISORY';

export default function ProctorStudentCommModal({
  isOpen,
  onClose,
  student,
  currentUser,
  onSelectStudent
}: ProctorStudentCommModalProps) {
  const { students, requestAuthorizedContact } = useInstitutionalData();
  const [activeStudent, setActiveStudent] = useState<Student | null>(student);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('ATTENDANCE_DETENTION');
  const [customSubject, setCustomSubject] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'ALL' | 'DETAINED' | 'DISCREPANCY'>('ALL');
  const [dispatchHistory, setDispatchHistory] = useState<Array<{
    channel: 'whatsapp' | 'sms' | 'email';
    timestamp: string;
    studentName: string;
    target: string;
  }>>([]);

  // Sync activeStudent when incoming prop changes
  useEffect(() => {
    if (student) {
      setActiveStudent(student);
    }
  }, [student]);

  const isProctorRole = currentUser.role === 'PROCTOR';
  const wardSet = useMemo(() => new Set(currentUser.assignedWardRollNos || []), [currentUser.assignedWardRollNos]);

  // Filter students for the switcher (scoped to assigned wards for Proctors)
  const filteredStudents = useMemo(() => {
    let list = isProctorRole ? students.filter((s) => wardSet.has(s.rollNo)) : students;
    if (filterMode === 'DETAINED') {
      list = list.filter(s => s.overallAttendance < 60);
    } else if (filterMode === 'DISCREPANCY') {
      list = list.filter(s => s.defaultStatus === 'ABSENT' || s.discrepancy.hasDiscrepancy);
    }

    if (!studentSearch.trim()) return list.slice(0, 100);
    const q = studentSearch.toLowerCase().trim();
    return list.filter(s => 
      s.name.toLowerCase().includes(q) ||
      s.rollNo.toLowerCase().includes(q) ||
      s.section.toLowerCase().includes(q) ||
      s.proctor.name.toLowerCase().includes(q)
    ).slice(0, 100);
  }, [students, isProctorRole, wardSet, studentSearch, filterMode]);

  const currentTarget = activeStudent || student || students[0];

  const studentPhone = currentTarget?.phone || '';
  const studentEmail = currentTarget?.email || '';
  const proctorName = currentTarget?.proctor?.name || 'Faculty Proctor';

  // Update default template based on student condition
  useEffect(() => {
    if (!currentTarget) return;

    if (currentTarget.overallAttendance < 60) {
      setSelectedTemplate('ATTENDANCE_DETENTION');
    } else if (currentTarget.discrepancy?.hasDiscrepancy) {
      setSelectedTemplate('DISCREPANCY');
    } else {
      setSelectedTemplate('ACADEMIC_PROGRESS');
    }
  }, [currentTarget?.rollNo]);

  // Update message when template or student changes
  useEffect(() => {
    if (!currentTarget) return;

    const msg = generateWardMentorshipMessage(
      currentTarget.name,
      currentTarget.rollNo,
      proctorName,
      selectedTemplate,
      {
        attendance: currentTarget.overallAttendance,
        room: currentTarget.assignedRoom,
        detectedLoc: currentTarget.discrepancy?.detectedLocation,
        subject: currentTarget.subjects?.[0]?.name || 'Current Lecture'
      }
    );

    setCustomMessage(msg);

    switch (selectedTemplate) {
      case 'ATTENDANCE_DETENTION':
        setCustomSubject(`URGENT: Proctorial Attendance Shortage Notice (<60%) - ${currentTarget.rollNo}`);
        break;
      case 'DISCREPANCY':
        setCustomSubject(`Campus Location & Lecture Attendance Discrepancy - ${currentTarget.rollNo}`);
        break;
      case 'ACADEMIC_PROGRESS':
        setCustomSubject(`Proctorial Academic Progress & Mentorship Review - ${currentTarget.rollNo}`);
        break;
      case 'GENERAL_ADVISORY':
      default:
        setCustomSubject(`Proctor Advisory Notice - Dept. of AIML, Aditya University`);
        break;
    }
  }, [selectedTemplate, currentTarget?.rollNo, proctorName]);

  if (!isOpen || !currentTarget) return null;

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleDispatch = async (channel: 'whatsapp' | 'sms' | 'email') => {
    const contact = await requestAuthorizedContact(
      'STUDENT',
      currentTarget.rollNo,
      channel.toUpperCase() as 'WHATSAPP' | 'SMS' | 'EMAIL'
    );
    if (!contact) return;

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const target = channel === 'email' ? (contact.email || studentEmail) : (contact.phone || studentPhone);

    setDispatchHistory(prev => [{
      channel,
      timestamp: now,
      studentName: currentTarget.name,
      target: target || 'Authorized Contact'
    }, ...prev]);

    if (channel === 'whatsapp' && contact.phone) {
      window.open(formatWhatsAppUrl(contact.phone, customMessage), '_blank', 'noopener,noreferrer');
    } else if (channel === 'sms' && contact.phone) {
      window.location.href = formatSmsUrl(contact.phone, customMessage);
    } else if (channel === 'email' && (contact.email || studentEmail)) {
      window.location.href = formatStudentEmailUrl(contact.email || studentEmail, customSubject, customMessage);
    }
  };

  const handleSelectStudentItem = (s: Student) => {
    setActiveStudent(s);
    if (onSelectStudent) onSelectStudent(s);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white dark:bg-aditya-navy-900 rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden my-auto max-h-[95vh] flex flex-col">
        
        {/* Header Ribbon */}
        <div className="bg-gradient-to-r from-[#004B87] via-[#003B73] to-[#002855] px-5 py-4 flex items-center justify-between text-white border-b border-blue-900/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-aditya-gold/20 border border-aditya-gold/40 flex items-center justify-center text-aditya-gold shadow-sm">
              <MessageCircle className="w-5 h-5 text-aditya-gold" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black uppercase tracking-wider">
                  Proctor ↔ Student Direct Communication Hub
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold">
                  {students.length.toLocaleString()} Institutional Records
                </span>
              </div>
              <p className="text-xs text-blue-100/80 font-medium mt-0.5">
                Official Aditya University AIML Mentorship Protocol • WhatsApp • SMS • Email
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Close Communication Hub"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Main Grid: Split Left (Student Directory / Selector) & Right (Communication Console) */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden min-h-0">
          
          {/* Left Column: Quick Student Directory (4 cols) */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-aditya-navy-950/50 flex flex-col max-h-[300px] lg:max-h-none overflow-hidden">
            {/* Search & Filter Header */}
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={`Search ${students.length} students...`}
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#004B87]"
                />
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setFilterMode('ALL')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                    filterMode === 'ALL'
                      ? 'bg-[#004B87] text-white'
                      : 'bg-white dark:bg-aditya-navy-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  All ({students.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('DETAINED')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                    filterMode === 'DETAINED'
                      ? 'bg-red-600 text-white'
                      : 'bg-white dark:bg-aditya-navy-900 text-red-600 dark:text-red-400 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  &lt;60% Detained
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('DISCREPANCY')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                    filterMode === 'DISCREPANCY'
                      ? 'bg-amber-500 text-slate-950 font-black'
                      : 'bg-white dark:bg-aditya-navy-900 text-amber-600 dark:text-amber-400 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  Discrepancy
                </button>
              </div>
            </div>

            {/* Scrollable Students List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 p-1">
              {filteredStudents.map((s) => {
                const isSelected = s.rollNo === currentTarget.rollNo;
                return (
                  <button
                    key={s.rollNo}
                    type="button"
                    onClick={() => handleSelectStudentItem(s)}
                    className={`w-full text-left p-2.5 rounded-xl transition-all flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#004B87] text-white shadow-sm'
                        : 'hover:bg-slate-100 dark:hover:bg-aditya-navy-800 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded ${
                          isSelected 
                            ? 'bg-white/20 text-white' 
                            : 'bg-slate-200 dark:bg-slate-800 text-[#004B87] dark:text-aditya-gold'
                        }`}>
                          {s.rollNo}
                        </span>
                        {s.overallAttendance < 60 && (
                          <span className={`text-[9px] font-bold px-1 rounded ${
                            isSelected ? 'bg-red-400 text-white' : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                          }`}>
                            &lt;60%
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-black truncate mt-0.5 leading-snug">
                        {s.name}
                      </p>
                      <p className={`text-[10px] truncate mt-0.5 font-mono ${
                        isSelected ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                      }`}>
                        {s.section} • Sem {s.semester}
                      </p>
                    </div>
                    <ChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Communication Console (8 cols) */}
          <div className="lg:col-span-8 p-4 sm:p-6 overflow-y-auto space-y-4 flex flex-col">
            
            {/* Identity & Mentorship Channel Ribbon */}
            <div className="rounded-xl bg-gradient-to-r from-blue-50/80 via-white to-amber-50/50 dark:from-aditya-navy-950 dark:via-aditya-navy-900 dark:to-aditya-navy-950 border border-slate-200 dark:border-slate-800 p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800">
                {/* Sender: Faculty Proctor */}
                <div>
                  <span className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1 mb-1">
                    <User className="w-3.5 h-3.5 text-[#004B87] dark:text-aditya-gold" />
                    <span>Authorized Sender (Faculty Proctor)</span>
                  </span>
                  <p className="text-sm font-black text-slate-900 dark:text-white">
                    {proctorName}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Cabin: <strong>{currentTarget.proctor.cabin} (Bhaskara Bhavan)</strong>
                  </p>
                  <p className="text-[11px] font-mono text-[#004B87] dark:text-aditya-gold font-bold">
                    Proctor Mobile: +91 {currentTarget.proctor.phone}
                  </p>
                </div>

                {/* Recipient: Student Ward */}
                <div>
                  <span className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1 mb-1">
                    <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Recipient (Student Ward)</span>
                  </span>
                  <p className="text-sm font-black text-slate-900 dark:text-white">
                    {currentTarget.name}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Roll: <strong className="font-mono text-[#004B87] dark:text-aditya-gold">{currentTarget.rollNo}</strong> • Sec {currentTarget.section} • Class {currentTarget.classCode}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono ${
                      currentTarget.overallAttendance < 60
                        ? 'bg-red-500/20 text-red-700 dark:text-red-400 border border-red-500/30'
                        : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                    }`}>
                      {currentTarget.overallAttendance}% Attendance
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Room {currentTarget.assignedRoom}, Bhaskara Bhavan
                    </span>
                  </div>
                </div>
              </div>

              {/* Verified Contact Details Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                <div className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="font-mono font-bold text-slate-900 dark:text-white">+91 {studentPhone}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(studentPhone, 'phone')}
                    className="text-[10px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center gap-0.5"
                  >
                    {copiedField === 'phone' ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedField === 'phone' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-aditya-navy-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 truncate mr-2">
                    <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="font-mono truncate">{studentEmail}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(studentEmail, 'email')}
                    className="text-[10px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white shrink-0 flex items-center gap-0.5"
                  >
                    {copiedField === 'email' ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedField === 'email' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Template Selector */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Select Proctorial Mentorship Template:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTemplate('ATTENDANCE_DETENTION')}
                  className={`p-2.5 rounded-xl text-left text-xs font-bold transition-all border flex flex-col justify-between ${
                    selectedTemplate === 'ATTENDANCE_DETENTION'
                      ? 'bg-red-50 dark:bg-red-950/40 border-red-400 dark:border-red-800 text-red-800 dark:text-red-300 shadow-xs'
                      : 'bg-white dark:bg-aditya-navy-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                    {currentTarget.overallAttendance < 60 && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-red-600 text-white font-mono">
                        Detained
                      </span>
                    )}
                  </div>
                  <span className="leading-tight text-xs">🚨 Attendance Warning (&lt;60%)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedTemplate('DISCREPANCY')}
                  className={`p-2.5 rounded-xl text-left text-xs font-bold transition-all border flex flex-col justify-between ${
                    selectedTemplate === 'DISCREPANCY'
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-800 text-amber-800 dark:text-amber-300 shadow-xs'
                      : 'bg-white dark:bg-aditya-navy-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Building className="w-4 h-4 text-amber-600" />
                  </div>
                  <span className="leading-tight text-xs">⚠️ Location Alert</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedTemplate('ACADEMIC_PROGRESS')}
                  className={`p-2.5 rounded-xl text-left text-xs font-bold transition-all border flex flex-col justify-between ${
                    selectedTemplate === 'ACADEMIC_PROGRESS'
                      ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-400 dark:border-blue-800 text-blue-800 dark:text-blue-300 shadow-xs'
                      : 'bg-white dark:bg-aditya-navy-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <GraduationCap className="w-4 h-4 text-blue-600" />
                  </div>
                  <span className="leading-tight text-xs">📈 Academic Review</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedTemplate('GENERAL_ADVISORY')}
                  className={`p-2.5 rounded-xl text-left text-xs font-bold transition-all border flex flex-col justify-between ${
                    selectedTemplate === 'GENERAL_ADVISORY'
                      ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-400 dark:border-purple-800 text-purple-800 dark:text-purple-300 shadow-xs'
                      : 'bg-white dark:bg-aditya-navy-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                  </div>
                  <span className="leading-tight text-xs">✍️ Custom Advisory</span>
                </button>
              </div>
            </div>

            {/* Email Subject Editor */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Email Subject Line:
              </label>
              <input
                type="text"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#004B87]"
              />
            </div>

            {/* Message Body Editor */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Official Message (Pre-Filled with Student & Proctor Variables):
                </label>
                <button
                  type="button"
                  onClick={() => handleCopy(customMessage, 'message')}
                  className="text-[11px] font-bold text-[#004B87] dark:text-aditya-gold flex items-center gap-1 hover:underline"
                >
                  {copiedField === 'message' ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedField === 'message' ? 'Text Copied!' : 'Copy Text'}</span>
                </button>
              </div>
              <textarea
                rows={4}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="w-full p-3 text-xs rounded-xl bg-slate-50 dark:bg-aditya-navy-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#004B87] leading-relaxed"
              />
              <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                <span>Variables automatically populated from verified departmental roster</span>
                <span>{customMessage.length} characters</span>
              </div>
            </div>

            {/* 1-Click Direct Action Triggers Grid */}
            <div className="pt-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2 flex items-center justify-between">
                <span>Dispatch Direct Communication:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Real 1-Click Launch</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* WhatsApp */}
                <button
                  type="button"
                  onClick={() => handleDispatch('whatsapp')}
                  className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 group cursor-pointer"
                  title={`Open WhatsApp to student mobile +91 ${studentPhone}`}
                >
                  <MessageCircle className="w-4 h-4 text-emerald-200 group-hover:scale-110 transition-transform" />
                  <span>Send WhatsApp</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </button>

                {/* SMS */}
                <button
                  type="button"
                  onClick={() => handleDispatch('sms')}
                  className="py-3 px-4 rounded-xl bg-blue-900 hover:bg-blue-800 active:scale-[0.99] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 group cursor-pointer"
                  title={`Open SMS client to student mobile +91 ${studentPhone}`}
                >
                  <MessageSquare className="w-4 h-4 text-blue-300 group-hover:scale-110 transition-transform" />
                  <span>Send SMS</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </button>

                {/* Email */}
                <button
                  type="button"
                  onClick={() => handleDispatch('email')}
                  className="py-3 px-4 rounded-xl bg-[#004B87] hover:bg-[#003B73] active:scale-[0.99] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 group cursor-pointer"
                  title={`Open Email client to student email ${studentEmail}`}
                >
                  <Mail className="w-4 h-4 text-sky-200 group-hover:scale-110 transition-transform" />
                  <span>Send Email</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </button>
              </div>
            </div>

            {/* Live Dispatch Audit Trail */}
            {dispatchHistory.length > 0 && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 space-y-1.5 animate-in fade-in duration-200">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Mentorship Dispatch Audit Log (Live Session):</span>
                </div>
                <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                  {dispatchHistory.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-[11px] text-emerald-900 dark:text-emerald-200 font-mono">
                      <span>
                        Dispatched to <strong>{item.studentName}</strong> ({item.target}) via {item.channel.toUpperCase()}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">{item.timestamp}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-aditya-navy-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Aditya Mentorship Protocol • NAAC A++ Autonomous Governance</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-colors"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
